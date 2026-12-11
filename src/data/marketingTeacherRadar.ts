export type TeacherPostClassification =
  | 'real_teacher_life'
  | 'real_teacher_pro'
  | 'seller_spam'
  | 'uncertain';

export interface AnalyzedTeacherFeedItem {
  id: string;
  authorName: string;
  schoolOrGroupHint: string;
  postUrl: string;
  rawContent: string;
  classification: TeacherPostClassification;
  teacherConfidence: number; // 0..100
  signals: string[];
  topicTag: string;
  thankYouReply: string;
  deepenRelationReply: string;
  // Guided interaction checklist (100% safe human-in-the-loop)
  likedHeart: boolean;
  followedAuthor: boolean;
  commentedThanks: boolean;
  sharedPost: boolean;
  createdAtMs: number;
}

export type TeacherWarmthStage = 'new_contact' | 'warm_colleague' | 'trusted_friend';

export interface SavedRealTeacherContact {
  id: string;
  name: string;
  schoolOrRole: string;
  profileOrGroupUrl: string;
  platform: 'facebook' | 'zalo';
  topicInterest: string;
  warmthStage: TeacherWarmthStage;
  heartsGiven: number;
  commentsGiven: number;
  sharesGiven: number;
  lastInteractedAtMs: number;
  notes: string;
}

const RADAR_ITEMS_STORAGE_KEY = 'pe_smartplan_teacher_radar_items_v1';
const TEACHER_CONTACTS_STORAGE_KEY = 'pe_smartplan_real_teacher_contacts_v1';
const RADAR_PREFS_STORAGE_KEY = 'pe_smartplan_teacher_radar_prefs_v1';

export interface TeacherRadarPrefs {
  autoHideSellers: boolean;
  guidedFollowMode: boolean;
  autoCheckOnCopy: boolean;
  dailyThankGoal: number;
}

export const DEFAULT_RADAR_PREFS: TeacherRadarPrefs = {
  autoHideSellers: true,
  guidedFollowMode: true,
  autoCheckOnCopy: true,
  dailyThankGoal: 8,
};

// Keywords indicating authentic PE teacher life & school work
const TEACHER_LIFE_KEYWORDS = [
  'sân tập',
  'sân trường',
  'học sinh',
  'các con',
  'các em',
  'tiết dạy',
  'đứng lớp',
  'đứng nắng',
  'hội khỏe phù đổng',
  'hkpd',
  'hội thao',
  'tổ chuyên môn',
  'trường tiểu học',
  'trường thcs',
  'trường thpt',
  'giáo viên thể dục',
  'gv gdtc',
  'thể dục buổi sáng',
  'giữa giờ',
  'đồng diễn',
  'bụi phấn',
  'còi',
  'chấm thi',
  'dự giờ',
  'thao giảng',
  'chủ nhiệm',
  'nhà đa năng',
  'trời mưa',
  'tiết 5',
  'tiết 1',
  'phụ huynh',
  'bgh',
  'ban giám hiệu',
];

// Keywords indicating professional PE pedagogy & curriculum questions
const TEACHER_PRO_KEYWORDS = [
  'giáo án',
  'kế hoạch bài dạy',
  'khbd',
  'cv 2345',
  'cv 5512',
  'công văn 2345',
  'công văn 5512',
  'gdpt 2018',
  'sgk',
  'sách giáo khoa',
  'kết nối tri thức',
  'chân trời sáng tạo',
  'cánh diều',
  'sơ đồ đội hình',
  'khởi động',
  'trò chơi vận động',
  'đánh giá học sinh',
  'tt 27',
  'tt 22',
  'thông tư 27',
  'thông tư 22',
  'năng lực đặc thù',
  'nhảy dây',
  'bật xa',
  'chạy cự ly ngắn',
  'đá cầu',
  'bóng rổ',
  'bóng chuyền',
  'cầu lông',
  'đội hình đội ngũ',
  'thể dục nhịp điệu',
  'bài tập phát triển chung',
  'thi giáo viên dạy giỏi',
  'gvdg',
  'sáng kiến kinh nghiệm',
  'skkn',
  'phân phối chương trình',
  'ppct',
];

// Strong seller / spam / broker indicators inside teacher groups
const SELLER_SPAM_KEYWORDS = [
  'inbox giá',
  'ib giá',
  'ib em',
  'ship cod',
  'freeship',
  'miễn phí ship',
  'chốt đơn',
  'xả kho',
  'giá sỉ',
  'giá lẻ',
  'tuyển ctv',
  'tuyển cộng tác viên',
  'thu nhập thụ động',
  'việc làm tại nhà',
  'hoa hồng cao',
  'vay vốn',
  'giải ngân',
  'lãi suất thấp',
  'bảo hiểm nhân thọ',
  'đặt hàng ngay',
  'ưu đãi sốc',
  'sale sập sàn',
  'bán sỉ',
  'liên hệ zalo mua',
  'nhận làm hộ',
  'làm bằng',
  'chứng chỉ lấy nhanh',
  'bao đậu',
  'nhận viết thuê',
  'thanh lý lô',
  'kem trộn',
  'giảm cân',
  'sim số đẹp',
  'bất động sản',
  'mở bán căn hộ',
];

export const SAMPLE_MIXED_GROUP_POSTS = `Thầy Minh Tuấn (TH Nguyễn Trãi) | https://www.facebook.com/groups/gdtc
Sáng nay mưa lất phất mà các con lớp 4A vẫn hào hứng tập bài đồng diễn giữa giờ dưới mái che. Tuy hơi khản giọng nhưng nhìn tụi nhỏ cười rạng rỡ lại thấy yêu nghề giáo viên thể dục vô cùng các thầy cô ạ!
---
Shop Thể Thao Giá Sỉ Toàn Quốc
XẢ KHO 500 bộ quần áo thể thao + còi inox giá sỉ tận xưởng, ship COD toàn quốc, freeship từ 3 bộ! Tuyển CTV chiết khấu 30%, anh chị cần hàng inbox giá ngay nhé!
---
Cô Thu Hà - GV GDTC THCS
Thầy cô cho em hỏi chút ạ: khi dạy nội dung Chạy cự ly ngắn lớp 7 theo CV 5512, thầy cô thường bố trí đội hình thế nào cho sân trường nhỏ khoảng 45 học sinh mà vẫn đảm bảo lượng vận động và an toàn ạ? Em cảm ơn quý thầy cô nhiều!
---
Tài Chính Nhanh 24h
Hỗ trợ vay vốn tiêu dùng cho giáo viên, công chức giải ngân trong ngày không cần thế chấp, lãi suất thấp. Liên hệ Zalo ngay!
---
Thầy Quang Huy (THPT Lê Lợi)
Vừa kết thúc 3 ngày dẫn đội tuyển học sinh đi thi Hội khỏe Phù Đổng cấp tỉnh môn Điền kinh. Các em đạt 1 giải Nhì bật xa và 1 giải Ba chạy tiếp sức 4x100m, cả thầy và trò ôm nhau mừng rơi nước mắt. Chia sẻ chút niềm vui nghề với anh em đồng nghiệp!`;

function normalizeOptionalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    return u.toString();
  } catch {
    return '';
  }
}

/**
 * Splits a multi-post paste (separated by `---` or double blank lines) into structured draft items.
 * Supports optional header line format: "Tên Thầy/Cô | https://link-bai-viet"
 */
export function parseRawGroupPostsInput(rawInput: string): Array<{
  authorName: string;
  schoolOrGroupHint: string;
  postUrl: string;
  rawContent: string;
}> {
  const normalized = rawInput.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const blocks = normalized.includes('\n---')
    ? normalized.split(/\n-{3,}\n/g)
    : normalized.split(/\n{3,}/g);

  const results: Array<{
    authorName: string;
    schoolOrGroupHint: string;
    postUrl: string;
    rawContent: string;
  }> = [];

  blocks.forEach((block, idx) => {
    const clean = block.trim();
    if (clean.length < 12) return;

    const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
    let authorName = `Thành viên #${idx + 1}`;
    let schoolOrGroupHint = '';
    let postUrl = '';
    let contentLines = lines;

    // Detect if first line looks like an author header (short, or contains "|" with URL, or starts with Thầy/Cô/Shop)
    if (lines.length >= 2) {
      const first = lines[0];
      const urlMatch = first.match(/https?:\/\/\S+/i);
      if (urlMatch) {
        postUrl = normalizeOptionalUrl(urlMatch[0]);
      }
      const headerWithoutUrl = first
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/\|/g, ' ')
        .trim();

      if (
        headerWithoutUrl.length > 0 &&
        headerWithoutUrl.length <= 75 &&
        (first.includes('|') ||
          /^(thầy|cô|gv|giáo viên|shop|tài chính|tuyển|nhà thuốc|admin)/i.test(headerWithoutUrl) ||
          lines[0].length <= 45)
      ) {
        const parenMatch = headerWithoutUrl.match(/^(.+?)\s*[\(\-–]\s*(.+?)\)?$/);
        if (parenMatch) {
          authorName = parenMatch[1].trim();
          schoolOrGroupHint = parenMatch[2].trim();
        } else {
          authorName = headerWithoutUrl;
        }
        contentLines = lines.slice(1);
      }
    }

    // Also inspect content for standalone URL if postUrl is still empty
    if (!postUrl) {
      const bodyUrl = contentLines.join(' ').match(/https?:\/\/(?:www\.|m\.)?(?:facebook\.com|fb\.com|zalo\.me)\S+/i);
      if (bodyUrl) {
        postUrl = normalizeOptionalUrl(bodyUrl[0]);
      }
    }

    const rawContent = contentLines.join('\n').trim();
    if (!rawContent) return;

    results.push({
      authorName: authorName.slice(0, 80),
      schoolOrGroupHint: schoolOrGroupHint.slice(0, 80),
      postUrl,
      rawContent: rawContent.slice(0, 2200),
    });
  });

  return results.slice(0, 15);
}

/**
 * Fast, deterministic local heuristic classifier so users get instant filtering even offline
 * or as a graceful fallback if AI quota is busy.
 */
export function classifyGroupPostHeuristic(draft: {
  authorName: string;
  schoolOrGroupHint: string;
  postUrl: string;
  rawContent: string;
}): AnalyzedTeacherFeedItem {
  const combined = `${draft.authorName} ${draft.schoolOrGroupHint} ${draft.rawContent}`.toLowerCase();

  const lifeHits = TEACHER_LIFE_KEYWORDS.filter((k) => combined.includes(k));
  const proHits = TEACHER_PRO_KEYWORDS.filter((k) => combined.includes(k));
  const spamHits = SELLER_SPAM_KEYWORDS.filter((k) => combined.includes(k));

  const hasPhoneLike = /(?:09|08|07|05|03)\d{8}/.test(combined.replace(/[\.\-\s]/g, ''));
  const hasPriceTag = /\b\d{2,3}k\b|\b\d{1,3}\.\d{3}đ|\bgiá\s+\d+/i.test(combined);
  const sellerScore = spamHits.length * 32 + (hasPhoneLike ? 20 : 0) + (hasPriceTag ? 18 : 0);
  const teacherScore = lifeHits.length * 18 + proHits.length * 20;

  let classification: TeacherPostClassification = 'uncertain';
  let teacherConfidence = 50;
  let topicTag = 'Trao đổi trong nhóm';
  const signals: string[] = [];

  if (sellerScore >= 32 && sellerScore > teacherScore) {
    classification = 'seller_spam';
    teacherConfidence = Math.max(4, Math.min(22, 25 - Math.floor(sellerScore / 4)));
    topicTag = 'Bán hàng / Quảng cáo';
    if (spamHits.length > 0) {
      signals.push(`Dấu hiệu bán hàng: ${spamHits.slice(0, 3).join(', ')}`);
    }
    if (hasPhoneLike) signals.push('Chứa số điện thoại chốt đơn');
    if (hasPriceTag) signals.push('Có niêm yết giá bán');
  } else if (proHits.length > 0 && proHits.length >= lifeHits.length) {
    classification = 'real_teacher_pro';
    teacherConfidence = Math.min(98, 68 + proHits.length * 8 + lifeHits.length * 4);
    topicTag = 'Chuyên môn & Nghề nghiệp GDTC';
    signals.push(`Thuật ngữ chuyên môn: ${proHits.slice(0, 3).join(', ')}`);
    if (lifeHits.length > 0) signals.push(`Bối cảnh trường học: ${lifeHits.slice(0, 2).join(', ')}`);
  } else if (lifeHits.length > 0) {
    classification = 'real_teacher_life';
    teacherConfidence = Math.min(98, 66 + lifeHits.length * 8);
    topicTag = 'Đời sống GV GDTC tại trường';
    signals.push(`Câu chuyện trường lớp: ${lifeHits.slice(0, 3).join(', ')}`);
  } else {
    classification = 'uncertain';
    teacherConfidence = 45;
    signals.push('Chưa rõ ngữ cảnh trường học hay bán hàng — nên xem nhanh trước khi tương tác');
  }

  const displayAddress = /^(thầy|cô)/i.test(draft.authorName)
    ? draft.authorName.split('(')[0].trim()
    : 'thầy/cô';

  let thankYouReply = '';
  let deepenRelationReply = '';

  if (classification === 'real_teacher_life') {
    thankYouReply = `Cảm ơn ${displayAddress} đã chia sẻ khoảnh khắc rất thật và ấm lòng của nghề GDTC mình ạ! Đọc bài của ${displayAddress} mà em thấy có thêm nhiều năng lượng tích cực cho những tiết đứng sân sắp tới. Chúc ${displayAddress} và các con luôn nhiều sức khỏe, niềm vui nhé! ❤️`;
    deepenRelationReply = `Tuyệt vời quá ${displayAddress} ơi! Ở trường ${displayAddress} hiện tại các con thích nhất nội dung hay hoạt động thể thao nào ạ? Em xin phép theo dõi bài viết của ${displayAddress} để anh em đồng nghiệp học hỏi thêm kinh nghiệm tổ chức sân tập nhé!`;
  } else if (classification === 'real_teacher_pro') {
    thankYouReply = `Cảm ơn ${displayAddress} đã đặt câu hỏi/chia sẻ chủ đề chuyên môn rất thiết thực cho anh em GDTC mình ạ! Đây cũng là tình huống nhiều thầy cô đứng lớp hay gặp thực tế. Em thả tim ủng hộ bài viết để nhiều thầy cô cùng vào góp ý hay hơn nhé! 🙏`;
    deepenRelationReply = `Chủ đề này hay quá ${displayAddress} ơi! Khi triển khai thực tế ở sân trường, ${displayAddress} đang chia thành mấy nhóm tập luyện để vừa đảm bảo an toàn vừa đủ lượng vận động vậy ạ? Rất mong được kết nối trao đổi chuyên môn thêm cùng ${displayAddress}!`;
  } else if (classification === 'seller_spam') {
    thankYouReply = '';
    deepenRelationReply = '';
  } else {
    thankYouReply = `Cảm ơn ${displayAddress} đã chia sẻ cùng mọi người trong nhóm ạ! Chúc ${displayAddress} một tuần công tác thật nhiều sức khỏe và niềm vui trên sân tập nhé!`;
    deepenRelationReply = `Bài chia sẻ rất gần gũi ạ, không biết ${displayAddress} hiện đang công tác ở cấp Tiểu học, THCS hay THPT vậy ạ? Rất vui được giao lưu cùng đồng nghiệp!`;
  }

  return {
    id: `rad_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    authorName: draft.authorName,
    schoolOrGroupHint: draft.schoolOrGroupHint,
    postUrl: draft.postUrl,
    rawContent: draft.rawContent,
    classification,
    teacherConfidence,
    signals,
    topicTag,
    thankYouReply,
    deepenRelationReply,
    likedHeart: false,
    followedAuthor: false,
    commentedThanks: false,
    sharedPost: false,
    createdAtMs: Date.now(),
  };
}

export function loadTeacherRadarItems(): AnalyzedTeacherFeedItem[] {
  try {
    const raw = localStorage.getItem(RADAR_ITEMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTeacherRadarItems(items: AnalyzedTeacherFeedItem[]): void {
  try {
    localStorage.setItem(RADAR_ITEMS_STORAGE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {}
}

export function loadRealTeacherContacts(): SavedRealTeacherContact[] {
  try {
    const raw = localStorage.getItem(TEACHER_CONTACTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRealTeacherContacts(contacts: SavedRealTeacherContact[]): void {
  try {
    localStorage.setItem(TEACHER_CONTACTS_STORAGE_KEY, JSON.stringify(contacts.slice(0, 150)));
  } catch {}
}

export function loadTeacherRadarPrefs(): TeacherRadarPrefs {
  try {
    const raw = localStorage.getItem(RADAR_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_RADAR_PREFS;
    const parsed = JSON.parse(raw);
    return {
      autoHideSellers: typeof parsed?.autoHideSellers === 'boolean' ? parsed.autoHideSellers : true,
      guidedFollowMode: typeof parsed?.guidedFollowMode === 'boolean' ? parsed.guidedFollowMode : true,
      autoCheckOnCopy: typeof parsed?.autoCheckOnCopy === 'boolean' ? parsed.autoCheckOnCopy : true,
      dailyThankGoal: Math.max(3, Math.min(30, Number(parsed?.dailyThankGoal) || 8)),
    };
  } catch {
    return DEFAULT_RADAR_PREFS;
  }
}

export function saveTeacherRadarPrefs(prefs: TeacherRadarPrefs): void {
  try {
    localStorage.setItem(RADAR_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}
