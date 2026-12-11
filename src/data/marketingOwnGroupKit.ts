export const OWN_GROUP_DEFAULTS = {
  id: '1439037848220116',
  name: 'GV GDTC chuyện đời - chuyện nghề',
  url: 'https://www.facebook.com/groups/1439037848220116',
  tagline: 'Ngôi nhà chung ấm áp của Giáo viên Giáo dục Thể chất Tiểu học · THCS · THPT',
  brandFooter: 'Cộng đồng kết nối bởi PE SmartPlan 2.0 · 100% Sạch · Không bán hàng',
};

export interface OwnGroupConfig {
  name: string;
  url: string;
  tagline: string;
  coverTheme: 'emerald_track' | 'sunset_field' | 'royal_stadium';
}

export interface OwnGroupRuleItem {
  id: string;
  title: string;
  description: string;
}

export interface OwnGroupSeedPost {
  id: string;
  dayLabel: string;
  categoryLabel: string;
  title: string;
  content: string;
  firstComment: string;
  hashtags: string[];
}

const OWN_GROUP_CONFIG_STORAGE_KEY = 'pe_smartplan_own_fb_group_config_v1';
const OWN_GROUP_CHECKLIST_STORAGE_KEY = 'pe_smartplan_own_fb_group_checklist_v1';

export function loadOwnGroupConfig(): OwnGroupConfig {
  try {
    const raw = localStorage.getItem(OWN_GROUP_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: String(parsed?.name || OWN_GROUP_DEFAULTS.name),
        url: String(parsed?.url || OWN_GROUP_DEFAULTS.url),
        tagline: String(parsed?.tagline || OWN_GROUP_DEFAULTS.tagline),
        coverTheme:
          parsed?.coverTheme === 'sunset_field' || parsed?.coverTheme === 'royal_stadium'
            ? parsed.coverTheme
            : 'emerald_track',
      };
    }
  } catch {}
  return {
    name: OWN_GROUP_DEFAULTS.name,
    url: OWN_GROUP_DEFAULTS.url,
    tagline: OWN_GROUP_DEFAULTS.tagline,
    coverTheme: 'emerald_track',
  };
}

export function saveOwnGroupConfig(cfg: OwnGroupConfig): void {
  try {
    localStorage.setItem(OWN_GROUP_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {}
}

export function loadOwnGroupChecklist(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(OWN_GROUP_CHECKLIST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

export function saveOwnGroupChecklist(state: Record<string, boolean>): void {
  try {
    localStorage.setItem(OWN_GROUP_CHECKLIST_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function getOwnGroupAboutText(groupName: string): string {
  return `Chào mừng Quý thầy cô đến với "${groupName}"! 🏃‍♂️⚽

Đây là ngôi nhà chung chân thành dành riêng cho các thầy cô Giáo viên Giáo dục Thể chất đang công tác tại các trường Tiểu học, THCS và THPT trên toàn quốc:
🌿 Chuyện đời sân tập: Chia sẻ những khoảnh khắc vui buồn, nắng mưa cùng học sinh, Hội khỏe Phù Đổng, hội thao trường học.
📘 Chuyện nghề & Chuyên môn: Trao đổi kinh nghiệm đứng lớp, giáo án chuẩn GDPT 2018 (CV 2345 / CV 5512), sơ đồ đội hình, trò chơi khởi động, đánh giá học sinh.
🤝 Kết nối đồng nghiệp sạch 100%: Nhóm KIÊN QUYẾT NÓI KHÔNG với bài bán hàng, quảng cáo, vay vốn, tuyển CTV hay spam link rác để giữ không gian thực sự bình yên và hữu ích cho thầy cô!`;
}

export const OWN_GROUP_MEMBERSHIP_QUESTIONS: Array<{ id: string; label: string; question: string }> = [
  {
    id: 'q1',
    label: 'Câu hỏi 1 (Xác thực giáo viên đang công tác)',
    question:
      'Thầy/Cô hiện đang công tác tại trường học / cấp học nào (Tiểu học, THCS hay THPT) và ở tỉnh/thành phố nào ạ?',
  },
  {
    id: 'q2',
    label: 'Câu hỏi 2 (Nắm nhu cầu thực tế)',
    question:
      'Thầy/Cô mong muốn tìm thấy điều gì nhất trong nhóm (tâm sự chuyện nghề, kinh nghiệm đứng sân, giáo án/sơ đồ GDPT 2018 hay trò chơi vận động)?',
  },
  {
    id: 'q3',
    label: 'Câu hỏi 3 (Chặn người bán hàng ngay từ cổng vào)',
    question:
      'Nhóm là không gian sạch dành riêng cho Giáo viên GDTC, KHÔNG đăng bán hàng/quảng cáo/vay vốn/tuyển CTV. Thầy/Cô đồng ý cùng giữ gìn quy tắc này chứ ạ?',
  },
];

export const OWN_GROUP_RULES: OwnGroupRuleItem[] = [
  {
    id: 'r1',
    title: '1. Không gian sạch — Nói KHÔNG với bán hàng & quảng cáo',
    description:
      'Nhóm không duyệt các bài bán quần áo, dụng cụ, giá sỉ/lẻ, ship COD, tuyển CTV, vay vốn, bảo hiểm hay làm bằng/viết thuê. Mục tiêu là giữ nhóm thật sự chất lượng cho giáo viên GDTC.',
  },
  {
    id: 'r2',
    title: '2. Tôn trọng, đồng cảm và giữ chuẩn mực sư phạm',
    description:
      'Mỗi vùng miền, mỗi ngôi trường có điều kiện sân bãi khác nhau. Mong thầy cô luôn góp ý chân thành, động viên lẫn nhau và giữ tinh thần đoàn kết của anh em nghề thể thao học đường.',
  },
  {
    id: 'r3',
    title: '3. Chia sẻ chuyên môn thật, rõ ràng và có ích',
    description:
      'Khuyến khích thầy cô chia sẻ khoảnh khắc đẹp trên sân tập, mẹo khởi động, cách xử lý tình huống trời mưa, sơ đồ đội hình hay kinh nghiệm giảng dạy thực tế.',
  },
  {
    id: 'r4',
    title: '4. Không dẫn link rác hoặc bình luận spam hàng loạt',
    description:
      'Các tài nguyên hữu ích miễn phí cho giáo viên nên được mô tả rõ lợi ích. Các bình luận sao chép spam hàng loạt hoặc lôi kéo sang nhóm không liên quan sẽ bị gỡ bỏ.',
  },
];

export const OWN_GROUP_ADMIN_ASSIST_BLOCK_KEYWORDS =
  'ship cod, freeship, xả kho, giá sỉ, inbox giá, ib giá, chốt đơn, tuyển ctv, tuyển cộng tác viên, thu nhập thụ động, vay vốn, giải ngân, lãi suất thấp, bảo hiểm nhân thọ, làm bằng, chứng chỉ lấy nhanh, viết thuê, thanh lý lô, sim số đẹp, mở bán căn hộ, kem trộn';

export function getOwnGroupPinnedWelcomePost(groupName: string): string {
  return `🎉 CHÀO MỪNG QUÝ THẦY CÔ ĐẾN VỚI "${groupName.toUpperCase()}"!

Cảm ơn thầy cô đã ghé vào ngôi nhà nhỏ này giữa những ngày đứng sân đầy nắng gió.

Nhóm được lập ra với một mong muốn rất giản dị: tạo một nơi thật SẠCH (không tin bán hàng, không spam quảng cáo) để anh em Giáo viên GDTC 3 cấp học có thể:
✅ Tâm sự chuyện đời – chuyện nghề, khoe những khoảnh khắc dễ thương của học sinh trên sân tập.
✅ Hỏi đáp gỡ rối chuyên môn: tổ chức đội hình sân hẹp, dạy ngày mưa, trò chơi khởi động, giáo án CV 2345 / 5512.
✅ Kết bạn, động viên và tiếp thêm năng lượng tích cực cho nhau mỗi tuần.

👇 Thầy cô mới vào nhóm hãy để lại 1 bình luận điểm danh bên dưới nhé:
👉 [Tỉnh/Thành] + [Cấp học đang dạy] + [1 điều thầy cô thấy vui nhất trong nghề GDTC]!

Chúc toàn thể quý thầy cô luôn khỏe giọng, bền sức và giữ mãi ngọn lửa yêu nghề! ❤️🏃‍♂️`;
}

export const OWN_GROUP_SEED_POSTS: OwnGroupSeedPost[] = [
  {
    id: 'seed_day1_checkin',
    dayLabel: 'Bài mở bát #1 (Ngày 1)',
    categoryLabel: 'Điểm danh kết nối · 0% bán hàng',
    title: 'Điểm danh đồng nghiệp GDTC 3 miền về nhà chung',
    content: `Chào buổi sáng các thầy cô GDTC nhà mình! ☀️

Để anh em mình dễ làm quen và hỗ trợ nhau theo đúng điều kiện từng vùng miền, thầy cô comment điểm danh nhẹ bên dưới nhé:
1️⃣ Thầy/Cô đang công tác ở tỉnh/thành nào?
2️⃣ Đang dạy Tiểu học, THCS hay THPT?
3️⃣ Tuần này trường thầy/cô thời tiết nắng đẹp hay mưa gió rồi ạ?

Admin xin điểm danh đầu tiên luôn! Rất mong được làm quen và học hỏi từ quý thầy cô trên khắp mọi miền! 🤝❤️`,
    firstComment: `Cảm ơn quý thầy cô đã tham gia nhóm "${OWN_GROUP_DEFAULTS.name}"! Thầy cô có thể mời thêm đồng nghiệp trong tổ chuyên môn vào cùng sinh hoạt cho vui nhé!`,
    hashtags: ['#GVGDTC', '#ChuyenDoiChuyenNghe', '#GiaoDucTheChat'],
  },
  {
    id: 'seed_day2_field_story',
    dayLabel: 'Bài mở bát #2 (Ngày 2)',
    categoryLabel: 'Chuyện đời sân tập · Tạo cảm xúc',
    title: 'Khoảnh khắc dễ thương nhất của học sinh trên sân thể dục',
    content: `Nghề Giáo viên Thể dục mình vất vả nắng gió, khản giọng thì ai cũng biết — nhưng có những khoảnh khắc nhỏ xíu của học sinh lại làm tan biến hết mệt mỏi phải không thầy cô? 😊

Có hôm trời nắng gắt tiết 4, vừa thổi còi cho nghỉ giải lao là mấy bạn nhỏ chạy lại quạt phành phạch rồi hỏi: "Thầy ơi thầy có mệt không, con chia thầy nửa chai nước nè!". Nghe mà ấm lòng cả ngày luôn.

Còn ở trường thầy cô, có kỷ niệm hay câu nói ngây ngô nào của học sinh trên sân tập khiến thầy cô nhớ mãi không? Kể lại bên dưới để cả nhóm cùng mỉm cười cuối ngày nhé! 💬❤️`,
    firstComment: `Đọc chuyện nghề của các thầy cô thấy thương và tự hào nghề GDTC mình quá! Thầy cô nào đi ngang thả ❤️ cổ vũ tinh thần đồng nghiệp nha!`,
    hashtags: ['#ChuyenNgheGiaoVien', '#GVGDTC', '#SanTapHocDuong'],
  },
  {
    id: 'seed_day3_rainy_tips',
    dayLabel: 'Bài mở bát #3 (Ngày 3)',
    categoryLabel: 'Chuyên môn thực tế · Gỡ rối ngày mưa',
    title: 'Trời mưa không có nhà đa năng — Thầy cô cho học sinh tập gì trong lớp?',
    content: `Góc hỏi kinh nghiệm thực tế anh em GDTC mình ơi! 🌧️

Nhiều trường mình chưa có nhà đa năng, cứ đến tiết thể dục mà trời đổ mưa bất chợt là phải đưa các con vào lớp học. 

Mình hay áp dụng 3 hoạt động ngắn trong lớp rất vui mà vẫn an toàn:
1. Khởi động khớp tại chỗ theo nhịp đếm ngược vui nhộn (3 phút).
2. Trò chơi phản xạ "Làm theo lời nói – không làm theo tay thầy" (5 phút — cả lớp cười rần rần).
3. Thi đố vui nhanh về luật thể thao & tư thế vận động đúng giữa các tổ.

Thầy cô ở các trường khác có "tuyệt chiêu" ngày mưa nào hay nữa không? Chia sẻ thêm bên dưới để anh em lưu lại dùng dần mùa mưa nhé! 👇`,
    firstComment: `Cảm ơn các thầy cô đã chia sẻ nhiều ý tưởng cực hay! Bài này rất hữu ích, thầy cô lưu lại hoặc chia sẻ về trang cá nhân để lúc trời mưa lấy ra dùng ngay nhé.`,
    hashtags: ['#KinhNghiemGDTC', '#DayHocNgayMua', '#TroChoiVanDong'],
  },
  {
    id: 'seed_day4_word_tips',
    dayLabel: 'Bài mở bát #4 (Ngày 4)',
    categoryLabel: 'Mẹo văn phòng cho GV · Giá trị cao',
    title: '3 mẹo sửa giáo án Word không bị vỡ bảng, nhảy trang lúc đêm muộn',
    content: `Chắc nhiều thầy cô GDTC mình từng thức đến 11h đêm chỉ để kéo lại mấy đường kẻ bảng giáo án trên Word mà càng kéo nó càng nhảy trang 😅

Mình chia sẻ nhanh 3 mẹo nhỏ cứu cánh cực hiệu quả:
✅ Bước 1: Bôi đen cả bảng → chuột phải chọn Table Properties → tab Row → BỎ tích "Specify height" và TÍCH "Allow row to break across pages".
✅ Bước 2: Vào tab Layout → AutoFit → chọn "Fixed Column Width" để khóa cố định độ rộng cột Hoạt động GV – HS.
✅ Bước 3: Chèn ảnh động tác hay sơ đồ đội hình thì chọn Wrap Text là "In Line with Text" để ảnh không bao giờ chạy lung tung.

Thầy cô nào hay bị Word "hành" nhớ lưu lại 3 bước này nhé! Nếu thầy cô nào muốn có bộ công cụ soạn trực tiếp không lo vỡ bảng luôn thì nhắn bên dưới mình gửi link dùng thử miễn phí 120 ngày ạ! 👇`,
    firstComment: `Gửi tặng quý thầy cô nào đang cần soạn nhanh Kế hoạch bài dạy CV 2345 / 5512 & vẽ sơ đồ đội hình không vỡ bảng (đang tặng 120 ngày miễn phí trải nghiệm): {{APP_LINK}}`,
    hashtags: ['#MeoSoanGiaoAn', '#GVGDTC', '#GDPT2018'],
  },
  {
    id: 'seed_day5_gift_resource',
    dayLabel: 'Bài mở bát #5 (Ngày 5)',
    categoryLabel: 'Quà tặng cộng đồng · Gắn link lợi ích',
    title: 'Tặng đồng nghiệp trong nhóm bộ công cụ soạn giáo án & sơ đồ GDTC miễn phí 120 ngày',
    content: `Chào cuối tuần quý thầy cô trong nhà chung "${OWN_GROUP_DEFAULTS.name}"! 🎁

Thấu hiểu nỗi vất vả vừa đứng sân nắng gió vừa thức khuya soạn bài, tìm hình động tác SGK mờ nhòe hay vẽ sơ đồ đội hình bằng tay, mình xin gửi tặng riêng anh em trong nhóm quyền trải nghiệm miễn phí trọn vẹn 120 ngày bộ công cụ **PE SmartPlan 2.0**:
📌 Soạn nhanh Kế hoạch bài dạy GDTC cả 3 cấp học chuẩn CV 2345 / 5512, xuất file Word .docx gọn đẹp không vỡ bảng.
📌 Kho hình ảnh động tác SGK sắc nét 2K–4K & Xưởng vẽ sơ đồ đội hình kéo-thả (xuất được cả Video chuyển động chiếu cho học sinh xem).
📌 Hỗ trợ tìm kiếm & lưu trữ học liệu cực gọn cho cả tuần học.

Mình để link trải nghiệm miễn phí ở ngay Bình luận #1 bên dưới để bài không bị Facebook giảm hiển thị. Thầy cô dùng thử thấy điểm nào cần cải tiến cứ góp ý thẳng trong nhóm để cùng hoàn thiện cho anh em nghề mình nhé! ❤️`,
    firstComment: `👉 Link trải nghiệm miễn phí 120 ngày dành tặng thầy cô trong nhóm: {{APP_LINK}}\nThầy cô cần hỗ trợ tạo giáo án tuần nào cứ comment bên dưới, mình hỗ trợ nhiệt tình ạ!`,
    hashtags: ['#PESmartPlan20', '#QuaTangGVGDTC', '#TraLaiNgayChuNhatThanhThoi'],
  },
];

export function getInviteToOwnGroupMessage(groupName: string, groupUrl: string, appLink: string): string {
  return `Chào thầy/cô ạ! 👋

Mình vừa lập một không gian sinh hoạt chung rất sạch (tuyệt đối KHÔNG bài bán hàng, KHÔNG spam quảng cáo) dành riêng cho anh em Giáo viên Giáo dục Thể chất đang công tác tại trường học:
👉 Nhóm: "${groupName}"
🔗 Tham gia tại đây: ${groupUrl}

Trong nhóm thầy cô mình cùng tâm sự chuyện đời – chuyện nghề sân tập, trao đổi kinh nghiệm đứng lớp GDPT 2018, mẹo trò chơi khởi động, xử lý ngày mưa và nhận quà tặng tài nguyên soạn giáo án / sơ đồ đội hình miễn phí 120 ngày (${appLink}).

Rất vui nếu có thêm thầy/cô về chung nhà giao lưu cho ấm áp tình đồng nghiệp ạ! ❤️🏃‍♂️`;
}

/**
 * Renders a crisp, publication-grade 1640×856px PNG Facebook Group Cover directly in browser canvas.
 * Safe zone centered so mobile & desktop crops both look balanced and legible.
 */
export function renderOwnGroupCoverDataUrl(config: OwnGroupConfig): string {
  const width = 1640;
  const height = 856;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Palette per theme
  const themes = {
    emerald_track: {
      bg1: '#064e3b',
      bg2: '#047857',
      bg3: '#0f766e',
      accent: '#fbbf24',
      accentSoft: 'rgba(251, 191, 36, 0.16)',
      lineColor: 'rgba(255, 255, 255, 0.11)',
      pillBg: 'rgba(255, 255, 255, 0.14)',
      pillBorder: 'rgba(255, 255, 255, 0.28)',
    },
    sunset_field: {
      bg1: '#7c2d12',
      bg2: '#c2410c',
      bg3: '#b45309',
      accent: '#fef08a',
      accentSoft: 'rgba(254, 240, 138, 0.16)',
      lineColor: 'rgba(255, 255, 255, 0.12)',
      pillBg: 'rgba(255, 255, 255, 0.15)',
      pillBorder: 'rgba(255, 255, 255, 0.3)',
    },
    royal_stadium: {
      bg1: '#0f172a',
      bg2: '#1e3a8a',
      bg3: '#0369a1',
      accent: '#38bdf8',
      accentSoft: 'rgba(56, 189, 248, 0.18)',
      lineColor: 'rgba(255, 255, 255, 0.1)',
      pillBg: 'rgba(255, 255, 255, 0.14)',
      pillBorder: 'rgba(255, 255, 255, 0.28)',
    },
  };

  const t = themes[config.coverTheme] || themes.emerald_track;

  // 1. Rich athletic gradient background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, t.bg1);
  grad.addColorStop(0.55, t.bg2);
  grad.addColorStop(1, t.bg3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle running track arcs & field lines on right/left
  ctx.save();
  ctx.strokeStyle = t.lineColor;
  ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(width + 120, height / 2, 460 + i * 54, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-140, height / 2, 340 + i * 52, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
  }

  // Soft radiant spotlight behind center typography
  const glow = ctx.createRadialGradient(width / 2, height * 0.44, 40, width / 2, height * 0.44, 620);
  glow.addColorStop(0, t.accentSoft);
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Helper rounded rect
  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // 3. Top community badge
  ctx.save();
  const topLabel = 'CỘNG ĐỒNG GIÁO VIÊN GIÁO DỤC THỂ CHẤT VIỆT NAM';
  ctx.font = '800 24px "Be Vietnam Pro", Arial, sans-serif';
  const topW = ctx.measureText(topLabel).width + 64;
  const topX = (width - topW) / 2;
  drawRoundRect(topX, 152, topW, 54, 27);
  ctx.fillStyle = t.accent;
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLabel, width / 2, 180);
  ctx.restore();

  // 4. Main Group Title (auto-fit font size)
  ctx.save();
  const mainTitle = (config.name || OWN_GROUP_DEFAULTS.name).trim().toUpperCase();
  let titleSize = 78;
  ctx.font = `900 ${titleSize}px "Plus Jakarta Sans", "Be Vietnam Pro", Arial, sans-serif`;
  while (ctx.measureText(mainTitle).width > width - 220 && titleSize > 44) {
    titleSize -= 4;
    ctx.font = `900 ${titleSize}px "Plus Jakarta Sans", "Be Vietnam Pro", Arial, sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(mainTitle, width / 2, 310);
  ctx.restore();

  // Gold underline accent bar
  ctx.save();
  drawRoundRect(width / 2 - 140, 382, 280, 8, 4);
  ctx.fillStyle = t.accent;
  ctx.fill();
  ctx.restore();

  // 5. Subtitle / Tagline
  ctx.save();
  const sub = (config.tagline || OWN_GROUP_DEFAULTS.tagline).trim();
  ctx.font = '600 32px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sub, width / 2, 456, width - 240);
  ctx.restore();

  // 6. Three Value Pillars
  const pills = ['Tâm sự chuyện nghề sân tập', 'Gỡ rối chuyên môn GDPT 2018', '100% Sạch · Không bán hàng'];
  ctx.save();
  ctx.font = '700 25px "Be Vietnam Pro", Arial, sans-serif';
  const pillHeights = 60;
  const pillGap = 24;
  const pillWidths = pills.map((p) => ctx.measureText(p).width + 54);
  const totalW = pillWidths.reduce((a, b) => a + b, 0) + pillGap * (pills.length - 1);
  let curX = (width - totalW) / 2;
  const pillY = 532;

  pills.forEach((label, idx) => {
    const pw = pillWidths[idx];
    drawRoundRect(curX, pillY, pw, pillHeights, 16);
    ctx.fillStyle = t.pillBg;
    ctx.fill();
    ctx.strokeStyle = t.pillBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, curX + pw / 2, pillY + pillHeights / 2 + 1);
    curX += pw + pillGap;
  });
  ctx.restore();

  // 7. Bottom subtle footer credit inside safe area
  ctx.save();
  ctx.font = '700 22px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(OWN_GROUP_DEFAULTS.brandFooter, width / 2, 680);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
