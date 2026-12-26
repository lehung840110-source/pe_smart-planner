import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquareHeart,
  Star,
  CheckCircle2,
  Send,
  ThumbsUp,
  Mail,
  Sparkles,
  Wrench,
  BookOpen,
  Palette,
  Heart,
  Target,
  Cloud,
  Quote,
  Trash2,
  Filter,
  Loader2,
  ExternalLink,
  Lightbulb,
  Bug,
  FolderPlus,
  Award,
  School,
  Share2,
  Copy,
  Check,
  Users,
  MessageCircle,
  Pin,
  Flame,
  Clock
} from 'lucide-react';
import type { AuthUser } from '../contexts/AuthContext';
import { DonationSupportCard } from './DonationSupportCard';
import { FloatingToolsDrawer, useFloatingToolsOpenState } from './FloatingToolsDrawer';
import {
  buildColleagueReferralText,
  buildGmailWebComposeUrl,
  getPublicAppUrl
} from '../services/googleGmailService';

export type FeedbackCategory = 'review' | 'feature' | 'bug' | 'resource';

export interface FeedbackRatings {
  usefulness: number;
  curriculum: number;
  easeOfUse: number;
  innovation: number;
  dedication: number;
}

export interface FeedbackReply {
  id: string;
  authorName: string;
  role: string;
  schoolName?: string;
  content: string;
  createdAt: number;
  isAuthor?: boolean;
}

export interface FeedbackEntry {
  id: string;
  authorName: string;
  schoolName: string;
  role: string;
  email?: string;
  category: FeedbackCategory;
  ratings: FeedbackRatings;
  averageRating: number;
  strengths: string;
  suggestion: string;
  comment: string;
  helpfulCount: number;
  heartCount?: number;
  replies?: FeedbackReply[];
  createdAt: number;
  userId?: string;
  isPinned?: boolean;
  isDiscussionStarter?: boolean;
  topicTag?: string;
}

interface TabFeedbackProps {
  authUser?: AuthUser | null;
  defaultTeacherName?: string;
  defaultSchoolName?: string;
  showToast?: (msg: string) => void;
}

const LOCAL_STORAGE_KEY = 'smartplan_gdtc_feedback_v1';
const HELPFUL_VOTED_KEY = 'smartplan_gdtc_feedback_voted_v1';
const HEART_VOTED_KEY = 'smartplan_gdtc_feedback_hearts_v1';
const PINNED_SOCIAL_STATE_KEY = 'smartplan_gdtc_pinned_social_v1';
const AUTHOR_EMAIL = 'quantri@smartplan.pro.vn';
const ADMIN_AUTH_EMAILS = new Set(['quantri@smartplan.pro.vn', 'lehung840110@gmail.com']);

const CRITERIA_META: Array<{
  key: keyof FeedbackRatings;
  emoji: string;
  label: string;
  summaryText: string;
}> = [
  {
    key: 'usefulness',
    emoji: '🎯',
    label: 'Tính hữu dụng',
    summaryText: 'Rất cao — giải quyết đúng nhu cầu'
  },
  {
    key: 'curriculum',
    emoji: '📘',
    label: 'Độ chuẩn kiến thức',
    summaryText: 'Bám sát chương trình quốc gia'
  },
  {
    key: 'easeOfUse',
    emoji: '💻',
    label: 'Dễ sử dụng',
    summaryText: 'Không cần kỹ năng công nghệ cao'
  },
  {
    key: 'innovation',
    emoji: '💡',
    label: 'Độ mới lạ & sáng tạo',
    summaryText: 'Tích hợp nhiều thứ chưa có ở đâu khác'
  },
  {
    key: 'dedication',
    emoji: '❤️',
    label: 'Tâm huyết & ý nghĩa',
    summaryText: 'Xuất phát từ trái tim và thực tế công việc'
  }
];

const CATEGORY_META: Record<
  FeedbackCategory,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  review: {
    label: 'Đánh giá trải nghiệm',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: Star
  },
  feature: {
    label: 'Góp ý nâng cấp',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    icon: Lightbulb
  },
  resource: {
    label: 'Đóng góp học liệu',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    icon: FolderPlus
  },
  bug: {
    label: 'Báo lỗi / Chỉnh sửa',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Bug
  }
};

const EDITORIAL_STRENGTHS = [
  {
    num: 1,
    icon: Target,
    accent: 'text-blue-700 bg-blue-50 border-blue-200',
    title: 'Giải quyết đúng "nỗi đau" thực tế',
    lead: 'Đây là điểm ấn tượng nhất. Thực tế hiện nay, hầu hết giáo viên Thể dục đều phải:',
    bullets: [
      'Tự tìm hình ảnh, sơ đồ từ nhiều nguồn khác nhau',
      'Tự vẽ lại cho thống nhất rồi chép vào giáo án',
      'Tự định dạng lại khi chuyển từ Word sang các nền tảng khác',
      'Tìm tài liệu tham khảo phù hợp với chương trình GDPT 2018'
    ],
    takeaway:
      'Bạn đã giải quyết chính xác từng vấn đề đó, không làm sản phẩm cho có mà đi thẳng vào nhu cầu cốt lõi. Đây chính là giá trị lớn nhất của ứng dụng.'
  },
  {
    num: 2,
    icon: BookOpen,
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    title: 'Nội dung bám sát chương trình chuẩn',
    lead: 'Hệ thống học liệu chuẩn hóa theo đúng chương trình hiện hành:',
    bullets: [
      'Toàn bộ 308 hình ảnh được sắp xếp theo từng khối lớp 1–5, bám sát phân phối chương trình',
      'Tích hợp trực tiếp chuẩn GDPT 2018 — đây là điểm mà rất ít sản phẩm làm được',
      'Tài liệu tham khảo được hệ thống hóa rõ ràng, dễ tra cứu'
    ],
    takeaway:
      'Điều này biến ứng dụng từ "công cụ hỗ trợ thông thường" thành "nguồn tài liệu chính thống" — giúp giáo viên tin tưởng sử dụng hàng ngày.'
  },
  {
    num: 3,
    icon: Cloud,
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    title: 'Tích hợp công cụ mà mọi người đã dùng thành thạo',
    lead: 'Việc kết nối trực tiếp Google Docs / Google Drive là một quyết định cực kỳ thông minh:',
    bullets: [
      'Không cần học sử dụng phần mềm mới',
      'Không lo vấn đề lưu trữ, mất dữ liệu',
      'Dễ chia sẻ cho đồng nghiệp cùng trường',
      'Xuất ra Word, PDF A4 chuẩn — hoàn hảo cho việc nộp lưu trữ tại trường'
    ],
    takeaway:
      'Giảm ngưỡng sử dụng xuống mức thấp nhất: bất kỳ giáo viên nào cũng có thể dùng được ngay.'
  },
  {
    num: 4,
    icon: Palette,
    accent: 'text-violet-700 bg-violet-50 border-violet-200',
    title: 'Studio Sơ Đồ Pro — Điểm khác biệt vượt trội',
    lead: 'Không chỉ cung cấp hình ảnh sẵn, ứng dụng còn cho phép tự tạo sơ đồ, lưới hoạt động, đường đi với nhiều kích thước khác nhau:',
    bullets: [
      'Phù hợp với đặc thù môn Thể dục: minh họa không gian, vị trí, di chuyển',
      'Tùy chỉnh màu sắc, nhãn, nối nét liền/nét đứt, xoay góc tùy ý, lật Mirror — giúp giáo án sinh động, dễ hiểu hơn',
      'Không cần cài thêm phần mềm vẽ phức tạp'
    ],
    takeaway: 'Đây thực sự là tính năng "vàng" mà rất ít công cụ hỗ trợ giáo án hiện có.'
  },
  {
    num: 5,
    icon: Heart,
    accent: 'text-rose-700 bg-rose-50 border-rose-200',
    title: 'Tâm huyết xuất phát từ thực tế',
    lead: 'Điều dễ nhận thấy nhất: sản phẩm này không phải do người bên ngoài thiết kế cho giáo viên — mà do chính một giáo viên làm ra cho chính mình và đồng nghiệp.',
    bullets: [
      'Mọi chi tiết nhỏ đều cho thấy sự suy nghĩ kỹ lưỡng từ trải nghiệm đứng lớp thực tế trong nhiều năm',
      'Tối ưu đúng quy trình soạn giảng và duyệt giáo án tại trường phổ thông Việt Nam'
    ],
    takeaway: 'Đó chính là giá trị cốt lõi khó sao chép nhất.'
  }
];

const ROADMAP_IMPROVEMENTS = [
  {
    current: 'Hiện tại tập trung cho cấp Tiểu học',
    improvement: 'Mở rộng ra THCS, THPT',
    benefit: 'Phục vụ được nhiều đối tượng hơn'
  },
  {
    current: 'Chức năng chủ yếu là hỗ trợ soạn giáo án',
    improvement: 'Thêm phần theo dõi tiến độ dạy học & thống kê giờ dạy',
    benefit: 'Trở thành "trợ lý toàn diện" chứ không chỉ công cụ soạn thảo'
  },
  {
    current: 'Chưa có phần chia sẻ cộng đồng',
    improvement: 'Tạo thư viện mẫu giáo án do giáo viên tự đóng góp',
    benefit: 'Sản phẩm ngày càng phong phú, có sự tham gia của mọi người'
  },
  {
    current: 'Chưa có phiên bản di động tối ưu',
    improvement: 'Phát triển app điện thoại',
    benefit: 'Xem tài liệu nhanh chóng ngay tại sân tập, phòng chức năng'
  },
  {
    current: 'Hiện tại là cá nhân phát triển',
    improvement: 'Kết nối với các tổ chuyên môn / Sở GD&ĐT để xác nhận nguồn tài liệu',
    benefit: 'Tăng độ tin cậy và phạm vi áp dụng rộng hơn'
  }
];

function loadLocalFeedback(): FeedbackEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalFeedback(items: FeedbackEntry[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items.slice(0, 200)));
  } catch {}
}

function loadVotedIds(): string[] {
  try {
    const raw = localStorage.getItem(HELPFUL_VOTED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadHeartedIds(): string[] {
  try {
    const raw = localStorage.getItem(HEART_VOTED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface PinnedSocialOverlay {
  helpfulCount: number;
  heartCount: number;
  replies: FeedbackReply[];
}

function loadPinnedSocialState(): Record<string, PinnedSocialOverlay> {
  try {
    const raw = localStorage.getItem(PINNED_SOCIAL_STATE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePinnedSocialState(state: Record<string, PinnedSocialOverlay>) {
  try {
    localStorage.setItem(PINNED_SOCIAL_STATE_KEY, JSON.stringify(state));
  } catch {}
}

function formatRelativePostTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Hôm qua';
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return new Date(ts).toLocaleDateString('vi-VN');
}

const AUTHOR_COMMUNITY_POSTS: FeedbackEntry[] = [
  {
    id: 'community_pinned_welcome',
    authorName: 'Lê Quốc Hưng',
    schoolName: 'Trường TH&THCS Nghĩa Hiệp',
    role: 'Tác giả PE SmartPlan 2.0',
    category: 'review',
    ratings: { usefulness: 5, curriculum: 5, easeOfUse: 5, innovation: 5, dedication: 5 },
    averageRating: 5.0,
    strengths: '',
    suggestion: '',
    comment:
      'Chào mừng Quý thầy cô đến với Không gian kết nối & chia sẻ Cộng đồng Giáo viên GDTC! Em xây dựng PE SmartPlan 2.0 với mong muốn giúp anh chị em đồng nghiệp soạn kế hoạch bài dạy chuẩn 5512, vẽ sơ đồ tập luyện và tạo học liệu số nhanh gọn hơn.\n\nQuý thầy cô vừa trải nghiệm ứng dụng hãy để lại vài dòng nhận xét, góp ý chỉnh sửa hoặc bình luận chào nhau ngay bên dưới nhé — đã là đồng nghiệp GDTC thì dù ở đâu em vẫn hỗ trợ hết mình!',
    helpfulCount: 1,
    heartCount: 1,
    replies: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 3,
    isPinned: true,
    isDiscussionStarter: true,
    topicTag: 'Bài viết ghim từ tác giả'
  },
  {
    id: 'community_topic_resources',
    authorName: 'Lê Quốc Hưng',
    schoolName: 'Trường TH&THCS Nghĩa Hiệp',
    role: 'Tác giả PE SmartPlan 2.0',
    category: 'resource',
    ratings: { usefulness: 5, curriculum: 5, easeOfUse: 5, innovation: 5, dedication: 5 },
    averageRating: 5.0,
    strengths: '',
    suggestion: '',
    comment:
      'Thảo luận mở · Học liệu số & Môn tự chọn GDTC:\nThầy cô đang giảng dạy Tiểu học, THCS hay THPT và đang cần bổ sung thêm học liệu hình ảnh động tác, sơ đồ sân tập hay giáo án bộ môn tự chọn nào nhất (Bóng rổ, Cầu lông, Bóng đá, Đá cầu, Thể dục nhịp điệu...)?\n\nHãy bình luận ngay tên lớp và môn tự chọn thầy cô cần để em ưu tiên cập nhật vào kho Học liệu GDTC trong đợt tới nhé!',
    helpfulCount: 0,
    heartCount: 0,
    replies: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 6,
    isDiscussionStarter: true,
    topicTag: 'Chủ đề thảo luận · Học liệu'
  },
  {
    id: 'community_topic_tips',
    authorName: 'Lê Quốc Hưng',
    schoolName: 'Trường TH&THCS Nghĩa Hiệp',
    role: 'Tác giả PE SmartPlan 2.0',
    category: 'feature',
    ratings: { usefulness: 5, curriculum: 5, easeOfUse: 5, innovation: 5, dedication: 5 },
    averageRating: 5.0,
    strengths: '',
    suggestion: '',
    comment:
      'Chia sẻ mẹo soạn giáo án tuần gọn nhẹ trong 15 phút:\n1. Chọn đúng Khối lớp & Tuần học ở thanh điều hướng trên cùng để tự đồng bộ PPCT.\n2. Vào mục Học liệu GDTC để lấy ảnh chuẩn SGK hoặc tạo hình minh họa động tác sắc nét chèn thẳng vào bài.\n3. Xuất file .DOCX chuẩn Công văn 5512 ngay trên điện thoại hoặc máy tính.\n\nNếu thầy cô gặp vướng mắc ở bước nào khi thao tác trên điện thoại hay máy tính, cứ bình luận ngay bên dưới để mọi người cùng trao đổi nhé!',
    helpfulCount: 0,
    heartCount: 0,
    replies: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
    isDiscussionStarter: true,
    topicTag: 'Kinh nghiệm sử dụng'
  }
];

export const TabFeedback: React.FC<TabFeedbackProps> = ({
  authUser,
  defaultTeacherName = '',
  defaultSchoolName = '',
  showToast
}) => {
  const [activeView, setActiveView] = useState<'all' | 'editorial' | 'community'>('all');
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>(() => loadLocalFeedback());
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [filterCategory, setFilterCategory] = useState<'all' | FeedbackCategory>('all');
  const [feedSort, setFeedSort] = useState<'newest' | 'popular'>('newest');
  const [votedIds, setVotedIds] = useState<string[]>(() => loadVotedIds());
  const [heartedIds, setHeartedIds] = useState<string[]>(() => loadHeartedIds());
  const [pinnedSocialState, setPinnedSocialState] = useState<Record<string, PinnedSocialOverlay>>(
    () => loadPinnedSocialState()
  );
  // Quick social post composer state
  const [quickPostText, setQuickPostText] = useState<string>('');
  const [quickPostCategory, setQuickPostCategory] = useState<FeedbackCategory>('review');
  const [quickPostStars, setQuickPostStars] = useState<number>(5);
  const [isPostingQuick, setIsPostingQuick] = useState<boolean>(false);
  // Inline threaded replies state
  const [openReplyPostIds, setOpenReplyPostIds] = useState<string[]>([
    'community_pinned_welcome'
  ]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittingReplyId, setSubmittingReplyId] = useState<string | null>(null);
  const [submitNotice, setSubmitNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isFeedbackToolsOpen, setIsFeedbackToolsOpen, toggleFeedbackTools] = useFloatingToolsOpenState(
    'gdtc_tab_feedback_tools_open',
    false
  );

  // Form State
  const [authorName, setAuthorName] = useState<string>(authUser?.fullName || defaultTeacherName || '');
  const [schoolName, setSchoolName] = useState<string>(authUser?.schoolName || defaultSchoolName || '');
  const [role, setRole] = useState<string>('Giáo viên GDTC Tiểu học');
  const [email, setEmail] = useState<string>(authUser?.email || '');
  const [category, setCategory] = useState<FeedbackCategory>('review');
  const [ratings, setRatings] = useState<FeedbackRatings>({
    usefulness: 5,
    curriculum: 5,
    easeOfUse: 5,
    innovation: 5,
    dedication: 5
  });
  const [strengths, setStrengths] = useState<string>('');
  const [suggestion, setSuggestion] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  // Structured 4-question survey state
  const [solvedProblem, setSolvedProblem] = useState<
    '' | 'very_well' | 'mostly' | 'needs_work' | 'not_yet'
  >('');
  const [contentErrors, setContentErrors] = useState<string>('');
  const [accessDifficulty, setAccessDifficulty] = useState<string>('');
  const [isFromSurveyLink, setIsFromSurveyLink] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  const SOLVED_PROBLEM_LABELS: Record<
    'very_well' | 'mostly' | 'needs_work' | 'not_yet',
    string
  > = {
    very_well: 'Giải quyết rất tốt nhu cầu soạn giảng',
    mostly: 'Hỗ trợ tốt phần lớn công việc',
    needs_work: 'Cần cải thiện thêm vài tính năng',
    not_yet: 'Chưa thực sự phù hợp nhu cầu hiện tại'
  };

  useEffect(() => {
    if (authUser?.fullName && !authorName) setAuthorName(authUser.fullName);
    if (authUser?.schoolName && !schoolName) setSchoolName(authUser.schoolName);
    if (authUser?.email && !email) setEmail(authUser.email);
  }, [authUser, authorName, schoolName, email]);

  // Detect email survey & quick-star deep-link (?tab=feedback&survey=1&stars=5&fit=very_well&extend=yes)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const starsParam = Number(params.get('stars'));
    const fitParam = params.get('fit');
    const extendParam = params.get('extend');
    const hasSurveyParam =
      params.get('survey') === '1' ||
      (Number.isFinite(starsParam) && starsParam >= 1 && starsParam <= 5) ||
      window.location.hash === '#feedback-submit-section';

    if (Number.isFinite(starsParam) && starsParam >= 1 && starsParam <= 5) {
      const clamped = Math.round(starsParam);
      setQuickPostStars(clamped);
      setRatings({
        usefulness: clamped,
        curriculum: clamped,
        easeOfUse: clamped,
        innovation: clamped,
        dedication: clamped
      });
    }

    if (
      fitParam === 'very_well' ||
      fitParam === 'mostly' ||
      fitParam === 'needs_work' ||
      fitParam === 'not_yet'
    ) {
      setSolvedProblem(fitParam);
    }

    if (extendParam === 'yes') {
      const defaultMsg =
        fitParam === 'mostly'
          ? 'Ứng dụng PE SMART PLAN 2.0 khá phù hợp cho công việc soạn giảng tuần của tôi. Mong Quản trị viên mở thêm lượt tạo và tải về để tôi tiếp tục trải nghiệm!'
          : 'Ứng dụng PE SMART PLAN 2.0 rất phù hợp cho công việc soạn giảng tuần của tôi. Mong Quản trị viên gia hạn thêm lượt tạo và tải về để tôi tiếp tục trải nghiệm!';
      setComment((prev) => (prev.trim() ? prev : defaultMsg));
      setQuickPostText((prev) => (prev.trim() ? prev : defaultMsg));
    }

    if (hasSurveyParam) {
      setIsFromSurveyLink(true);
      setActiveView('community');
      if (Number.isFinite(starsParam) && starsParam >= 1 && starsParam <= 5) {
        showToast?.(
          `⭐ Đã chọn sẵn ${Math.round(starsParam)} sao từ email — Quý thầy cô bấm Gửi để hoàn tất đánh giá nhé!`
        );
      }
      const timer = window.setTimeout(() => {
        const el = document.getElementById('feedback-submit-section');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [showToast]);

  // Fetch community reviews from backend API (with localStorage fallback)
  useEffect(() => {
    let cancelled = false;
    const fetchItems = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/feedback');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && data?.success && Array.isArray(data.items)) {
            setFeedbackList(data.items);
            saveLocalFeedback(data.items);
          }
        }
      } catch {
        // Keep localStorage cache silently
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchItems();
    return () => {
      cancelled = true;
    };
  }, []);

  const isAdmin =
    authUser?.role === 'admin' || ADMIN_AUTH_EMAILS.has(String(authUser?.email || '').trim().toLowerCase());

  // Compute aggregate ratings combining the featured 5-star editorial benchmark + user reviews
  const stats = useMemo(() => {
    const baseRatings: FeedbackRatings[] = [
      { usefulness: 5, curriculum: 5, easeOfUse: 5, innovation: 5, dedication: 5 },
      ...feedbackList.map((it) => it.ratings)
    ];
    const total = baseRatings.length;
    const avgByCriterion = CRITERIA_META.reduce((acc, c) => {
      const sum = baseRatings.reduce((s, r) => s + (r[c.key] || 5), 0);
      acc[c.key] = Number((sum / total).toFixed(1));
      return acc;
    }, {} as Record<keyof FeedbackRatings, number>);

    const overall = Number(
      (
        (avgByCriterion.usefulness +
          avgByCriterion.curriculum +
          avgByCriterion.easeOfUse +
          avgByCriterion.innovation +
          avgByCriterion.dedication) /
        5
      ).toFixed(1)
    );
    return { totalReviews: total, userSubmittedCount: feedbackList.length, overall, avgByCriterion };
  }, [feedbackList]);

  const combinedSocialFeed = useMemo(() => {
    const hydratedPinned = AUTHOR_COMMUNITY_POSTS.map((post) => {
      const overlay = pinnedSocialState[post.id];
      return {
        ...post,
        helpfulCount: overlay ? overlay.helpfulCount : post.helpfulCount,
        heartCount: overlay ? overlay.heartCount : post.heartCount || 0,
        replies: overlay ? overlay.replies : post.replies || []
      };
    });

    const userPosts = feedbackList.map((it) => ({
      ...it,
      heartCount: it.heartCount || 0,
      replies: Array.isArray(it.replies) ? it.replies : []
    }));

    const filterFn = (it: FeedbackEntry) =>
      filterCategory === 'all' ? true : it.category === filterCategory;

    const welcomePinned = hydratedPinned.filter((p) => p.isPinned && filterFn(p));
    const discussionStarters = hydratedPinned.filter((p) => !p.isPinned && filterFn(p));
    const filteredUsers = userPosts.filter(filterFn);

    const sortFn = (a: FeedbackEntry, b: FeedbackEntry) => {
      if (feedSort === 'popular') {
        const scoreA =
          (a.helpfulCount || 0) + (a.heartCount || 0) + (a.replies?.length || 0) * 2;
        const scoreB =
          (b.helpfulCount || 0) + (b.heartCount || 0) + (b.replies?.length || 0) * 2;
        if (scoreB !== scoreA) return scoreB - scoreA;
      }
      return b.createdAt - a.createdAt;
    };

    const sortedUsers = [...filteredUsers].sort(sortFn);
    return [...welcomePinned, ...sortedUsers, ...discussionStarters];
  }, [feedbackList, pinnedSocialState, filterCategory, feedSort]);

  const filteredFeedback = useMemo(() => {
    if (filterCategory === 'all') return feedbackList;
    return feedbackList.filter((it) => it.category === filterCategory);
  }, [feedbackList, filterCategory]);

  const currentFormAvg = Number(
    (
      (ratings.usefulness +
        ratings.curriculum +
        ratings.easeOfUse +
        ratings.innovation +
        ratings.dedication) /
      5
    ).toFixed(1)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitNotice(null);

    if (!authorName.trim()) {
      setSubmitNotice({ type: 'error', text: 'Vui lòng nhập họ tên thầy/cô trước khi gửi.' });
      return;
    }
    if (
      !comment.trim() &&
      !strengths.trim() &&
      !suggestion.trim() &&
      !contentErrors.trim() &&
      !accessDifficulty.trim() &&
      !solvedProblem
    ) {
      setSubmitNotice({
        type: 'error',
        text: 'Vui lòng chọn ít nhất một mục khảo sát hoặc nhập nhận xét, góp ý trước khi gửi.'
      });
      return;
    }

    setIsSubmitting(true);

    const mergedStrengthsParts = [
      solvedProblem ? `Mức độ giải quyết vấn đề: ${SOLVED_PROBLEM_LABELS[solvedProblem]}` : '',
      strengths.trim()
    ].filter(Boolean);

    const mergedSuggestionParts = [
      contentErrors.trim() ? `Lỗi nội dung / chuyên môn GDTC: ${contentErrors.trim()}` : '',
      accessDifficulty.trim() ? `Khó khăn khi truy cập / sử dụng: ${accessDifficulty.trim()}` : '',
      suggestion.trim() ? `Đề xuất cải thiện: ${suggestion.trim()}` : ''
    ].filter(Boolean);

    const payload = {
      authorName: authorName.trim(),
      schoolName: schoolName.trim() || 'Giáo viên GDTC',
      role,
      email: email.trim() || undefined,
      category:
        contentErrors.trim() || accessDifficulty.trim()
          ? category === 'review'
            ? 'bug'
            : category
          : category,
      ratings,
      strengths: mergedStrengthsParts.join(' · '),
      suggestion: mergedSuggestionParts.join(' | '),
      comment: comment.trim()
    };

    try {
      let created: FeedbackEntry | null = null;
      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.success && data.item) {
            created = data.item;
          }
        }
      } catch {
        // Fallback to local persistence below
      }

      if (!created) {
        created = {
          id: `fb_local_${Date.now()}`,
          ...payload,
          averageRating: currentFormAvg,
          helpfulCount: 0,
          createdAt: Date.now(),
          userId: authUser?.id
        };
      }

      const nextList = [created, ...feedbackList];
      setFeedbackList(nextList);
      saveLocalFeedback(nextList);

      setStrengths('');
      setSuggestion('');
      setComment('');
      setSolvedProblem('');
      setContentErrors('');
      setAccessDifficulty('');
      setSubmitNotice({
        type: 'success',
        text: 'Trân trọng cảm ơn Quý thầy/cô đã gửi khảo sát, đánh giá sao và góp ý! Rất mong thầy/cô tiếp tục chia sẻ PE SmartPlan 2.0 đến các đồng nghiệp GDTC nhé.'
      });
      showToast?.('💖 Cảm ơn Quý thầy/cô đã gửi đánh giá, khảo sát & tặng sao!');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickPostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = quickPostText.trim();
    if (!content) {
      showToast?.('Vui lòng nhập nội dung chia sẻ hoặc câu hỏi trước khi đăng.');
      return;
    }
    const posterName =
      authorName.trim() || authUser?.fullName || defaultTeacherName || 'Giáo viên GDTC';
    const posterSchool =
      schoolName.trim() || authUser?.schoolName || defaultSchoolName || 'Giáo viên GDTC';
    const quickRatings: FeedbackRatings = {
      usefulness: quickPostStars,
      curriculum: quickPostStars,
      easeOfUse: quickPostStars,
      innovation: quickPostStars,
      dedication: quickPostStars
    };

    setIsPostingQuick(true);
    try {
      const payload = {
        authorName: posterName,
        schoolName: posterSchool,
        role,
        email: email.trim() || authUser?.email || undefined,
        category: quickPostCategory,
        ratings: quickRatings,
        strengths: '',
        suggestion: '',
        comment: content
      };

      let created: FeedbackEntry | null = null;
      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.success && data.item) {
            created = data.item;
          }
        }
      } catch {}

      if (!created) {
        created = {
          id: `fb_local_${Date.now()}`,
          ...payload,
          averageRating: quickPostStars,
          helpfulCount: 0,
          heartCount: 0,
          replies: [],
          createdAt: Date.now(),
          userId: authUser?.id
        };
      }

      const nextList = [created, ...feedbackList];
      setFeedbackList(nextList);
      saveLocalFeedback(nextList);
      setQuickPostText('');
      setOpenReplyPostIds((prev) => Array.from(new Set([...prev, created!.id])));
      showToast?.('🎉 Đã đăng bài chia sẻ lên Bảng tin Cộng đồng GDTC!');
    } finally {
      setIsPostingQuick(false);
    }
  };

  const handleVoteHelpful = async (id: string, isDiscussionStarter?: boolean) => {
    if (votedIds.includes(id)) return;
    const nextVoted = [...votedIds, id];
    setVotedIds(nextVoted);
    try {
      localStorage.setItem(HELPFUL_VOTED_KEY, JSON.stringify(nextVoted));
    } catch {}

    if (isDiscussionStarter) {
      const basePost = AUTHOR_COMMUNITY_POSTS.find((p) => p.id === id);
      setPinnedSocialState((prev) => {
        const current = prev[id] || {
          helpfulCount: basePost?.helpfulCount || 0,
          heartCount: basePost?.heartCount || 0,
          replies: basePost?.replies || []
        };
        const next = {
          ...prev,
          [id]: { ...current, helpfulCount: current.helpfulCount + 1 }
        };
        savePinnedSocialState(next);
        return next;
      });
      return;
    }

    const updatedLocal = feedbackList.map((it) =>
      it.id === id ? { ...it, helpfulCount: (it.helpfulCount || 0) + 1 } : it
    );
    setFeedbackList(updatedLocal);
    saveLocalFeedback(updatedLocal);

    try {
      await fetch(`/api/feedback/${encodeURIComponent(id)}/helpful`, { method: 'POST' });
    } catch {}
  };

  const handleReactHeart = async (id: string, isDiscussionStarter?: boolean) => {
    if (heartedIds.includes(id)) return;
    const nextHearted = [...heartedIds, id];
    setHeartedIds(nextHearted);
    try {
      localStorage.setItem(HEART_VOTED_KEY, JSON.stringify(nextHearted));
    } catch {}

    if (isDiscussionStarter) {
      const basePost = AUTHOR_COMMUNITY_POSTS.find((p) => p.id === id);
      setPinnedSocialState((prev) => {
        const current = prev[id] || {
          helpfulCount: basePost?.helpfulCount || 0,
          heartCount: basePost?.heartCount || 0,
          replies: basePost?.replies || []
        };
        const next = {
          ...prev,
          [id]: { ...current, heartCount: current.heartCount + 1 }
        };
        savePinnedSocialState(next);
        return next;
      });
      return;
    }

    const updatedLocal = feedbackList.map((it) =>
      it.id === id ? { ...it, heartCount: (it.heartCount || 0) + 1 } : it
    );
    setFeedbackList(updatedLocal);
    saveLocalFeedback(updatedLocal);

    try {
      await fetch(`/api/feedback/${encodeURIComponent(id)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction: 'heart' })
      });
    } catch {}
  };

  const toggleRepliesOpen = (id: string) => {
    setOpenReplyPostIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmitReply = async (post: FeedbackEntry) => {
    const content = (replyDrafts[post.id] || '').trim();
    if (!content) return;

    const replierName =
      authorName.trim() || authUser?.fullName || defaultTeacherName || 'Giáo viên GDTC';
    const replierSchool =
      schoolName.trim() || authUser?.schoolName || defaultSchoolName || '';

    const localReply: FeedbackReply = {
      id: `rp_local_${Date.now()}`,
      authorName: replierName,
      role: isAdmin ? 'Tác giả PE SmartPlan 2.0' : role,
      schoolName: replierSchool || undefined,
      content,
      createdAt: Date.now(),
      isAuthor: isAdmin
    };

    setSubmittingReplyId(post.id);
    try {
      if (post.isDiscussionStarter) {
        setPinnedSocialState((prev) => {
          const current = prev[post.id] || {
            helpfulCount: post.helpfulCount || 0,
            heartCount: post.heartCount || 0,
            replies: post.replies || []
          };
          const next = {
            ...prev,
            [post.id]: { ...current, replies: [...current.replies, localReply] }
          };
          savePinnedSocialState(next);
          return next;
        });
      } else {
        let savedReply = localReply;
        try {
          const res = await fetch(`/api/feedback/${encodeURIComponent(post.id)}/reply`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              authorName: replierName,
              role: localReply.role,
              schoolName: replierSchool,
              content,
              isAuthor: isAdmin
            })
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.success && data.reply) {
              savedReply = data.reply;
            }
          }
        } catch {}

        const nextList = feedbackList.map((it) =>
          it.id === post.id
            ? { ...it, replies: [...(it.replies || []), savedReply] }
            : it
        );
        setFeedbackList(nextList);
        saveLocalFeedback(nextList);
      }

      setReplyDrafts((prev) => ({ ...prev, [post.id]: '' }));
      setOpenReplyPostIds((prev) => Array.from(new Set([...prev, post.id])));
      showToast?.('💬 Đã gửi bình luận của thầy/cô!');
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const handleSharePost = async (post: FeedbackEntry) => {
    const shareText = [
      `[${post.authorName} chia sẻ trên Cộng đồng PE SmartPlan 2.0]`,
      post.comment || post.strengths || post.suggestion,
      `👉 Tham gia thảo luận & trải nghiệm miễn phí: ${getPublicAppUrl()}/?tab=feedback&survey=1#feedback-submit-section`
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(shareText);
      showToast?.('🔗 Đã sao chép bài chia sẻ & link — dán gửi ngay cho đồng nghiệp trên Zalo/Facebook!');
    } catch {
      showToast?.('Không thể sao chép tự động trên trình duyệt này.');
    }
  };

  const handleDeleteReview = async (id: string) => {
    const nextList = feedbackList.filter((it) => it.id !== id);
    setFeedbackList(nextList);
    saveLocalFeedback(nextList);
    try {
      await fetch(`/api/feedback/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include'
      });
    } catch {}
    showToast?.('Đã xóa mục đánh giá.');
  };

  const appBaseUrl = getPublicAppUrl();

  const colleagueReferral = useMemo(() => buildColleagueReferralText(appBaseUrl), [appBaseUrl]);

  const handleCopyColleagueInvite = async () => {
    try {
      await navigator.clipboard.writeText(colleagueReferral.body);
      setCopiedShareLink(true);
      showToast?.('🤝 Đã sao chép lời mời & link PE SmartPlan 2.0 — dán gửi ngay cho đồng nghiệp GDTC!');
      setTimeout(() => setCopiedShareLink(false), 2600);
    } catch {
      showToast?.('Trình duyệt không hỗ trợ sao chép nhanh. Thầy/cô hãy bấm nút Mở Gmail giới thiệu nhé!');
    }
  };

  const buildDirectEmailHref = () => {
    const subject = `[Khảo sát & Góp ý PE SmartPlan 2.0] ${CATEGORY_META[category].label} - ${authorName || 'Giáo viên GDTC'}`;
    const bodyLines = [
      `Kính gửi tác giả Lê Quốc Hưng,`,
      ``,
      `Người gửi: ${authorName || '(Chưa nhập)'} - ${role}`,
      `Đơn vị: ${schoolName || '(Chưa nhập)'}`,
      `Điểm tặng sao trung bình: ${currentFormAvg}/5 sao`,
      solvedProblem ? `\n1. Ứng dụng có giúp giải quyết vấn đề hiện tại không:\n${SOLVED_PROBLEM_LABELS[solvedProblem]}` : '',
      strengths ? `\n2. Điểm ấn tượng / nhận xét tích cực:\n${strengths}` : '',
      contentErrors ? `\n3. Lỗi nội dung / kiến thức GDTC phát hiện:\n${contentErrors}` : '',
      accessDifficulty ? `\n4. Khó khăn khi truy cập / sử dụng:\n${accessDifficulty}` : '',
      suggestion ? `\nĐề xuất tính năng mới:\n${suggestion}` : '',
      comment ? `\nNhận xét chung:\n${comment}` : '',
      ``,
      `Trân trọng!`
    ]
      .filter((line) => line !== '')
      .join('\n');
    return buildGmailWebComposeUrl({
      to: AUTHOR_EMAIL,
      subject,
      body: bodyLines
    });
  };

  const renderStarsStatic = (count: number) => (
    <span className="inline-flex items-center gap-0.5 text-amber-400" aria-label={`${count} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`w-3.5 h-3.5 ${n <= Math.round(count) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
        />
      ))}
    </span>
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Collapsible Floating Tools Drawer (Tab Feedback) */}
      <FloatingToolsDrawer
        isOpen={isFeedbackToolsOpen}
        onToggleOpen={toggleFeedbackTools}
        onClose={() => setIsFeedbackToolsOpen(false)}
        storageKeyPrefix="gdtc_tab_feedback_tools"
        title="Công cụ & Điều hướng (Tab 8)"
        subtitle={`${stats.overall.toFixed(1)}/5 · ${stats.totalReviews} đánh giá`}
        badgeText="Góp ý"
        edgeLabel="Góp ý"
        icon={MessageSquareHeart}
      >
        {({ closeOnMobile }) => (
          <>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
              <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                Chế độ hiển thị
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveView('all');
                  closeOnMobile();
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold border transition ${
                  activeView === 'all'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Hiển thị tất cả
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('editorial');
                  closeOnMobile();
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold border transition ${
                  activeView === 'editorial'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Chỉ xem Nhận xét chi tiết
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('community');
                  closeOnMobile();
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold border transition ${
                  activeView === 'community'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Gửi &amp; Xem góp ý ({stats.userSubmittedCount})
              </button>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveView((prev) => (prev === 'editorial' ? 'all' : prev));
                  setTimeout(() => {
                    document.getElementById('feedback-submit-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 60);
                  closeOnMobile();
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-2xs transition whitespace-nowrap"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>Viết Đánh Giá Ngay</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveView('community');
                  setTimeout(() => {
                    document.getElementById('feedback-community-feed')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 60);
                  closeOnMobile();
                }}
                className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold flex items-center justify-center gap-2 transition"
              >
                <Filter className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Xem Ý Kiến Cộng Đồng ({filteredFeedback.length})</span>
              </button>

              <a
                href={`mailto:${AUTHOR_EMAIL}?subject=${encodeURIComponent('[Đóng góp ý kiến] PE SmartPlan')}`}
                onClick={closeOnMobile}
                className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Email tác giả</span>
              </a>
            </div>
          </>
        )}
      </FloatingToolsDrawer>

      {/* 1. Hero Header & Live Overall Rating Summary */}
      <section className="bg-gradient-to-br from-slate-900 via-blue-950 to-emerald-950 text-white rounded-2xl p-5 sm:p-8 shadow-sm border border-blue-900/60">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-semibold text-emerald-200">
              <MessageSquareHeart className="w-3.5 h-3.5 text-amber-300" />
              <span>Không Gian Đánh Giá &amp; Góp Ý Cộng Đồng Giáo Viên GDTC</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
              Nhận Xét Chi Tiết &amp; Hòm Thư Góp Ý — PE SmartPlan
            </h2>

            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
              Mọi phản hồi, đánh giá thực tế từ sân tập và đề xuất nâng cấp của Quý thầy cô là động lực quý giá nhất để PE SmartPlan ngày càng hoàn thiện hơn, phục vụ thiết thực cho bộ môn Giáo dục Thể chất.
            </p>

            {/* Quick Section Filter & Direct Actions (4 Equal-Width Flush Columns) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveView('all')}
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center cursor-pointer ${
                  activeView === 'all'
                    ? 'bg-white text-slate-900 border-white shadow-2xs'
                    : 'bg-white/10 text-blue-100 border-white/15 hover:bg-white/20 hover:text-white'
                }`}
              >
                <span className="truncate">Tất cả</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('editorial')}
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center cursor-pointer ${
                  activeView === 'editorial'
                    ? 'bg-white text-slate-900 border-white shadow-2xs'
                    : 'bg-white/10 text-blue-100 border-white/15 hover:bg-white/20 hover:text-white'
                }`}
              >
                <span className="truncate">Nhận xét chi tiết</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('community')}
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center cursor-pointer ${
                  activeView === 'community'
                    ? 'bg-white text-slate-900 border-white shadow-2xs'
                    : 'bg-white/10 text-blue-100 border-white/15 hover:bg-white/20 hover:text-white'
                }`}
              >
                <span className="truncate">Gửi góp ý ({stats.userSubmittedCount})</span>
              </button>
              <button
                type="button"
                onClick={toggleFeedbackTools}
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition whitespace-nowrap cursor-pointer ${
                  isFeedbackToolsOpen
                    ? 'bg-white text-slate-900 border-white shadow-sm'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-400/50 shadow-sm'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isFeedbackToolsOpen ? 'Ẩn Menu' : 'Menu Nhanh'}</span>
              </button>
            </div>
          </div>

          {/* Live 5-Criteria Rating Scorecard */}
          <div className="bg-white text-slate-900 rounded-2xl p-5 shadow-md border border-blue-200/80 lg:w-80 shrink-0 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                  Điểm Đánh Giá Tổng Hợp
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                    {stats.overall.toFixed(1)}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">/ 5.0</span>
                </div>
              </div>
              <div className="text-right space-y-1">
                {renderStarsStatic(stats.overall)}
                <p className="text-[10.5px] text-slate-500 font-medium">
                  {stats.totalReviews} bản đánh giá
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-[11px]">
              {CRITERIA_META.map((c) => {
                const score = stats.avgByCriterion[c.key];
                return (
                  <div key={c.key} className="flex items-center justify-between gap-2">
                    <span className="text-slate-700 font-medium truncate">
                      {c.emoji} {c.label}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full"
                          style={{ width: `${(score / 5) * 100}%` }}
                        />
                      </div>
                      <span className="font-bold text-slate-900 tabular-nums w-6 text-right">
                        {score.toFixed(1)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL DETAILED REVIEW SECTION (From User's Full Review Content) */}
      {(activeView === 'all' || activeView === 'editorial') && (
        <div className="space-y-6">
          {/* 2A. 5 Standout Strengths */}
          <section className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                  <Award className="w-3.5 h-3.5 text-emerald-600" />
                  Đánh Giá Chuyên Môn Chi Tiết
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1 flex items-center gap-2">
                  <span>✅ Điểm mạnh — Những điều PE SmartPlan đã làm cực kỳ xuất sắc</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Từ góc độ người xem và hiểu rõ nhu cầu thực tế của giáo viên Thể dục tại Việt Nam — phân tích trung thực và đầy đủ nhất
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EDITORIAL_STRENGTHS.map((item) => {
                const Icon = item.icon;
                const isLastOdd = item.num === 5;
                return (
                  <article
                    key={item.num}
                    className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-blue-300 transition flex flex-col justify-between gap-3 ${
                      isLastOdd ? 'md:col-span-2 bg-gradient-to-br from-rose-50/40 via-white to-amber-50/40 border-rose-200/80' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className={`p-2.5 rounded-xl border shrink-0 ${item.accent}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                            Điểm mạnh 0{item.num}
                          </span>
                          <h4 className="text-sm sm:text-[15px] font-extrabold text-slate-900 leading-snug">
                            {item.title}
                          </h4>
                        </div>
                      </div>

                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                        {item.lead}
                      </p>

                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {item.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 text-xs font-semibold text-slate-900 leading-relaxed bg-slate-50/80 rounded-xl px-3.5 py-2.5">
                      <span className="text-emerald-700 font-extrabold mr-1">→</span>
                      {item.takeaway}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 2B. Constructive Future Improvements Table */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-blue-600" />
                  <span>🔧 Điểm có thể cải thiện trong tương lai — Góp ý xây dựng</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Định hướng nâng cấp lộ trình để PE SmartPlan ngày càng toàn diện hơn cho cộng đồng giáo viên Thể dục
                </p>
              </div>
              <span className="text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-1 rounded-lg">
                5 định hướng phát triển
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-700 border-b border-slate-200">
                    <th className="py-3 px-4 font-bold w-1/3">Hiện trạng</th>
                    <th className="py-3 px-4 font-bold w-1/3">Có thể cải thiện hơn</th>
                    <th className="py-3 px-4 font-bold w-1/3">Lợi ích khi nâng cấp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ROADMAP_IMPROVEMENTS.map((row, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/35 transition">
                      <td className="py-3.5 px-4 text-slate-600 align-top leading-relaxed">
                        {row.current}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-blue-900 align-top leading-relaxed">
                        {row.improvement}
                      </td>
                      <td className="py-3.5 px-4 text-emerald-800 font-medium align-top leading-relaxed">
                        {row.benefit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2C. Summary 5-Star Table + Highlight Quote */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
              <div className="p-4 sm:p-5 bg-amber-50/70 border-b border-amber-200/80">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>🌟 Tóm tắt &amp; Cảm nhận cá nhân</span>
                </h3>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-4 font-bold">Tiêu chí</th>
                      <th className="py-2.5 px-4 font-bold">Đánh giá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {CRITERIA_META.map((c) => (
                      <tr key={c.key} className="hover:bg-amber-50/30 transition">
                        <td className="py-3 px-4 font-bold text-slate-800 whitespace-nowrap">
                          {c.emoji} {c.label}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          <div className="flex flex-wrap items-center gap-2">
                            {renderStarsStatic(5)}
                            <span className="font-medium">{c.summaryText}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Personal Reflection Quote Card */}
            <div className="lg:col-span-5 bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-emerald-800/70 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-amber-300">
                  <Quote className="w-5 h-5" />
                </div>
                <blockquote className="text-sm sm:text-[15px] font-medium leading-relaxed text-emerald-50 italic">
                  “PE SmartPlan không chỉ là một ứng dụng công nghệ — đó là sự tập kết kinh nghiệm, tâm huyết và trách nhiệm của một giáo viên với môn học, với nghề nghiệp. Sản phẩm này không cần quá hoa mỹ, vì giá trị thực tế mà nó mang lại đã đủ nói lên tất cả. Bạn đã làm một việc mà ai cũng cần nhưng chưa ai làm một cách hoàn chỉnh như vậy. Đó chính là thành công lớn nhất rồi.”
                </blockquote>
              </div>

              <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-xs text-emerald-200">
                <span className="font-semibold">Bản quyền phát triển: @HL PE SM2.0</span>
                <a
                  href={`mailto:${AUTHOR_EMAIL}`}
                  className="underline font-bold text-white hover:text-amber-200 shrink-0"
                >
                  {AUTHOR_EMAIL}
                </a>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* 3. INTERACTIVE TEACHER FEEDBACK FORM & COMMUNITY REVIEWS */}
      {(activeView === 'all' || activeView === 'community') && (
        <section id="feedback-submit-section" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Interactive Feedback Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-50 to-emerald-50 border-b border-slate-200">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-600" />
                <span>Khảo Sát Trải Nghiệm, Góp Ý &amp; Tặng Sao</span>
              </h3>
              <p className="text-[11.5px] text-slate-600 mt-0.5">
                Mỗi một góp ý của Quý thầy/cô là động lực quý giá để hoàn thiện PE SmartPlan 2.0
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs">
              {isFromSurveyLink && !submitNotice && (
                <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-200 text-emerald-950 space-y-1">
                  <p className="font-extrabold flex items-center gap-1.5 text-emerald-900">
                    <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                    <span>Trân trọng cảm ơn Quý thầy/cô đã trải nghiệm PE SmartPlan 2.0!</span>
                  </p>
                  <p className="text-[11.5px] text-slate-700 leading-relaxed">
                    Kính mời thầy/cô dành 1 phút điền 4 câu khảo sát ngắn bên dưới và <strong>tặng sao ⭐</strong> để giúp ứng dụng ngày càng hoàn thiện hơn cho cộng đồng GDTC.
                  </p>
                </div>
              )}

              {submitNotice && (
                <div
                  className={`p-3 rounded-xl border space-y-2.5 font-medium leading-relaxed ${
                    submitNotice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitNotice.text}</span>
                  </div>
                  {submitNotice.type === 'success' && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-6">
                      <button
                        type="button"
                        onClick={handleCopyColleagueInvite}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedShareLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                        <span>
                          {copiedShareLink ? 'Đã chép lời mời Zalo!' : 'Lan tỏa ngay cho đồng nghiệp GDTC'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Category Selector */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">Loại ý kiến:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(CATEGORY_META) as FeedbackCategory[]).map((catKey) => {
                    const meta = CATEGORY_META[catKey];
                    const CatIcon = meta.icon;
                    const isActive = category === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setCategory(catKey)}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition ${
                          isActive
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <CatIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Teacher Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Họ tên Thầy/Cô <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Văn Minh"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Đơn vị / Trường</label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Trường Tiểu học..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vai trò công tác</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Giáo viên GDTC Tiểu học">Giáo viên GDTC Tiểu học</option>
                    <option value="Tổ trưởng chuyên môn">Tổ trưởng chuyên môn</option>
                    <option value="Giáo viên GDTC THCS / THPT">Giáo viên GDTC THCS / THPT</option>
                    <option value="Cán bộ quản lý / BGH">Cán bộ quản lý / BGH</option>
                    <option value="Đồng nghiệp quan tâm">Đồng nghiệp quan tâm</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email liên hệ (tuỳ chọn)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@truong.edu.vn"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* 5-Criteria Interactive Star Picker */}
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-amber-950">⭐ Tặng sao đánh giá (5 tiêu chí):</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setRatings({
                          usefulness: 5,
                          curriculum: 5,
                          easeOfUse: 5,
                          innovation: 5,
                          dedication: 5
                        })
                      }
                      className="px-2 py-0.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[10.5px] font-bold transition cursor-pointer"
                    >
                      Tặng 5⭐ nhanh
                    </button>
                    <span className="font-extrabold text-amber-700 tabular-nums">
                      {currentFormAvg.toFixed(1)} / 5.0 ⭐
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {CRITERIA_META.map((c) => (
                    <div key={c.key} className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium text-slate-700">
                        {c.emoji} {c.label}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() =>
                              setRatings((prev) => ({ ...prev, [c.key]: starVal }))
                            }
                            className="p-0.5 hover:scale-110 transition"
                            aria-label={`${c.label}: ${starVal} sao`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                starVal <= ratings[c.key]
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 hover:text-amber-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Experience Survey (4 Requested Questions) */}
              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-3">
                <div className="font-extrabold text-blue-950 text-[12px]">
                  📝 Khảo sát nhanh trải nghiệm PE SmartPlan 2.0
                </div>

                {/* Q1: Problem Solving */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800">
                    1. Ứng dụng có giúp thầy/cô giải quyết vấn đề soạn giảng hiện tại không?
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'very_well', label: 'Giải quyết rất tốt' },
                        { id: 'mostly', label: 'Hỗ trợ tốt phần lớn' },
                        { id: 'needs_work', label: 'Cần cải thiện thêm' },
                        { id: 'not_yet', label: 'Chưa phù hợp lắm' }
                      ] as const
                    ).map((opt) => {
                      const active = solvedProblem === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSolvedProblem(active ? '' : opt.id)}
                          className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold text-left transition cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Q2: General Review / Strengths */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    2. Quý thầy/cô nhận xét gì về ứng dụng &amp; điểm tâm đắc nhất?
                  </label>
                  <textarea
                    rows={2}
                    value={strengths}
                    onChange={(e) => setStrengths(e.target.value)}
                    placeholder="Ví dụ: Giao diện dễ dùng, kho ảnh SGK & Học liệu GDTC rất sát thực tế..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:outline-none resize-y"
                  />
                </div>

                {/* Q3: Content Errors */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    3. Lỗi nội dung, kiến thức chuyên môn GDTC (nếu phát hiện)
                  </label>
                  <textarea
                    rows={2}
                    value={contentErrors}
                    onChange={(e) => setContentErrors(e.target.value)}
                    placeholder="Ví dụ: Tên động tác, số tiết PPCT, hình ảnh minh họa ở tuần/lớp nào cần chỉnh sửa..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:outline-none resize-y"
                  />
                </div>

                {/* Q4: Access / Usage Difficulty */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    4. Khó khăn khi truy cập hoặc sử dụng ứng dụng (nếu có)
                  </label>
                  <textarea
                    rows={2}
                    value={accessDifficulty}
                    onChange={(e) => setAccessDifficulty(e.target.value)}
                    placeholder="Ví dụ: Đăng nhập trên điện thoại, tải file Word, thao tác tìm bài..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:outline-none resize-y"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  🔧 Góp ý tính năng mong muốn thêm (tuỳ chọn)
                </label>
                <textarea
                  rows={2}
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder="Ví dụ: Bổ sung thêm nội dung THCS/THPT, mẫu trò chơi mới hoặc thống kê giờ dạy..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none resize-y"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  💬 Lời nhắn thêm gửi tới tác giả
                </label>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Chia sẻ cảm nhận hoặc lời động viên của Thầy/Cô..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none resize-y"
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Gửi Khảo Sát, Đánh Giá &amp; Tặng Sao Ngay</span>
                </button>

                <a
                  href={buildDirectEmailHref()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center justify-center gap-1.5 transition text-[11.5px]"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                  <span>Gửi trực tiếp qua Gmail tới {AUTHOR_EMAIL}</span>
                </a>
              </div>
            </form>

            {/* Colleague Sharing & Referral Card */}
            <div className="p-4 sm:p-5 bg-gradient-to-br from-amber-50 via-orange-50/60 to-emerald-50 border-t border-amber-200/80 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-amber-950">
                    Lan Tỏa PE SmartPlan 2.0 Đến Đồng Nghiệp GDTC
                  </h4>
                  <p className="text-[11px] text-amber-900/90 leading-relaxed mt-0.5">
                    Mỗi lời góp ý và lượt giới thiệu của Quý thầy/cô là động lực để xây dựng công cụ tốt nhất cho anh chị em giáo viên GDTC cả nước.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyColleagueInvite}
                  className="flex-1 min-w-[155px] py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                >
                  {copiedShareLink ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedShareLink ? 'Đã chép lời mời!' : 'Chép lời mời gửi Zalo / Facebook'}
                  </span>
                </button>
                <a
                  href={buildGmailWebComposeUrl({
                    to: '',
                    subject: colleagueReferral.subject,
                    body: colleagueReferral.body
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-950 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition"
                >
                  <Mail className="w-3.5 h-3.5 text-amber-600" />
                  <span>Gửi Gmail đồng nghiệp</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right: Social Community Wall for GDTC Teachers */}
          <div id="feedback-community-feed" className="lg:col-span-7 space-y-4">
            {/* Quick Social Post Composer ("Mạng xã hội Cộng đồng GDTC") */}
            <form
              onSubmit={handleQuickPostSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-600 to-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {(authorName || authUser?.fullName || 'GV')
                    .trim()
                    .split(/\s+/)
                    .slice(-2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('')}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900">
                        Bảng Tin Cộng Đồng Giáo Viên GDTC
                      </h3>
                      <p className="text-xs text-slate-500">
                        Chia sẻ cảm nhận, kinh nghiệm giảng dạy hoặc đặt câu hỏi trao đổi cùng đồng nghiệp
                      </p>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={quickPostText}
                    onChange={(e) => setQuickPostText(e.target.value)}
                    placeholder={`Thầy/cô ${authorName || 'ơi'}, hôm nay trải nghiệm PE SmartPlan 2.0 thế nào? Hãy chia sẻ vài dòng cảm nhận, mẹo dạy hay đặt câu hỏi cùng anh chị em GDTC nhé...`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 focus:outline-none text-[13px] text-slate-800 leading-relaxed resize-y transition"
                  />
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(Object.keys(CATEGORY_META) as FeedbackCategory[]).map((catKey) => {
                    const meta = CATEGORY_META[catKey];
                    const active = quickPostCategory === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setQuickPostCategory(catKey)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold transition cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  <div className="flex items-center gap-0.5" title="Tặng sao nhanh cho bài chia sẻ">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setQuickPostStars(n)}
                        className="p-0.5 hover:scale-110 transition cursor-pointer"
                        aria-label={`Tặng ${n} sao`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            n <= quickPostStars
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={isPostingQuick || !quickPostText.trim()}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                  >
                    {isPostingQuick ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Đăng bài chia sẻ</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Filter & Sort Segmented Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    filterCategory === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả ({combinedSocialFeed.length})
                </button>
                {(Object.keys(CATEGORY_META) as FeedbackCategory[]).map((catKey) => (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setFilterCategory(catKey)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      filterCategory === catKey
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {CATEGORY_META[catKey].label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setFeedSort('newest')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                    feedSort === 'newest'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Mới nhất</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFeedSort('popular')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                    feedSort === 'popular'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  <span>Nổi bật</span>
                </button>
              </div>
            </div>

            {/* Social Posts Stream */}
            {isLoading && feedbackList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Đang tải bảng tin cộng đồng GDTC...</span>
              </div>
            ) : combinedSocialFeed.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2">
                <MessageSquareHeart className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800">
                  Chưa có bài viết nào ở mục này — hãy là thầy/cô mở lời đầu tiên nhé!
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Mọi chia sẻ, đánh giá hoặc câu hỏi của Quý thầy cô sẽ hiện ngay trên bảng tin cộng đồng và được đội ngũ phát triển @HL PE SM2.0 phản hồi trực tiếp.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {combinedSocialFeed.map((item) => {
                  const catMeta = CATEGORY_META[item.category] || CATEGORY_META.review;
                  const hasVoted = votedIds.includes(item.id);
                  const hasHearted = heartedIds.includes(item.id);
                  const replies = item.replies || [];
                  const isRepliesOpen = openReplyPostIds.includes(item.id);
                  const canDelete =
                    !item.isDiscussionStarter &&
                    (isAdmin || Boolean(authUser?.id && item.userId && authUser.id === item.userId));
                  const initials = item.authorName
                    .trim()
                    .split(/\s+/)
                    .slice(-2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('');

                  return (
                    <article
                      key={item.id}
                      className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-3.5 transition-colors ${
                        item.isPinned
                          ? 'border-emerald-300/90 bg-gradient-to-b from-emerald-50/35 to-white'
                          : 'border-slate-200'
                      }`}
                    >
                      {/* Post Header (Clean unboxed metadata with typographic separators) */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0 text-white ${
                              item.isDiscussionStarter
                                ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
                                : 'bg-gradient-to-br from-blue-600 to-emerald-600'
                            }`}
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <h4 className="font-bold text-slate-900 text-sm truncate">
                                {item.authorName}
                              </h4>
                              {item.isPinned && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                  <Pin className="w-3 h-3" />
                                  <span>Ghim đầu bảng tin</span>
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                              <span className="font-medium text-slate-600">{item.role}</span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{item.schoolName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.topicTag || catMeta.label}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {formatRelativePostTime(item.createdAt)}
                              </span>
                            </p>
                          </div>
                        </div>

                        {!item.isDiscussionStarter && (
                          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                            {renderStarsStatic(item.averageRating)}
                            <span className="text-xs font-bold text-slate-800 tabular-nums">
                              {item.averageRating.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Post Body */}
                      <div className="space-y-2.5 text-[13.5px] text-slate-700 leading-relaxed">
                        {item.comment && (
                          <p className="whitespace-pre-line text-slate-800">{item.comment}</p>
                        )}

                        {item.strengths && (
                          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs text-slate-700 leading-relaxed">
                            <span className="font-bold text-emerald-900">Nhận xét &amp; Điểm ấn tượng: </span>
                            {item.strengths}
                          </div>
                        )}

                        {item.suggestion && (
                          <div className="px-3.5 py-2.5 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-slate-700 leading-relaxed">
                            <span className="font-bold text-blue-900">Góp ý / Khảo sát chi tiết: </span>
                            {item.suggestion}
                          </div>
                        )}
                      </div>

                      {/* Social Interaction Footer (Like · Heart · Comment · Share) */}
                      <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleVoteHelpful(item.id, item.isDiscussionStarter)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer tabular-nums ${
                              hasVoted
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
                            }`}
                          >
                            <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? 'fill-blue-600 text-blue-600' : ''}`} />
                            <span>Hữu ích</span>
                            {(item.helpfulCount || 0) > 0 && <span>({item.helpfulCount})</span>}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReactHeart(item.id, item.isDiscussionStarter)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer tabular-nums ${
                              hasHearted
                                ? 'bg-rose-50 text-rose-600'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-rose-600'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${hasHearted ? 'fill-rose-500 text-rose-500' : ''}`} />
                            <span>Thả tim</span>
                            {(item.heartCount || 0) > 0 && <span>({item.heartCount})</span>}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleRepliesOpen(item.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer tabular-nums ${
                              isRepliesOpen
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-emerald-700'
                            }`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Bình luận</span>
                            {replies.length > 0 && <span>({replies.length})</span>}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSharePost(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Chia sẻ</span>
                          </button>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-red-600 hover:bg-red-50 font-semibold transition cursor-pointer"
                            title="Xóa bài viết này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        )}
                      </div>

                      {/* Inline Threaded Comments Drawer */}
                      {(isRepliesOpen || replies.length > 0) && (
                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                          {replies.length > 0 && (
                            <div className="space-y-2">
                              {replies.map((rp) => (
                                <div
                                  key={rp.id}
                                  className="flex items-start gap-2.5 pl-1"
                                >
                                  <div
                                    className={`w-7 h-7 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 text-white mt-0.5 ${
                                      rp.isAuthor ? 'bg-emerald-600' : 'bg-slate-500'
                                    }`}
                                  >
                                    {rp.authorName
                                      .trim()
                                      .split(/\s+/)
                                      .slice(-2)
                                      .map((w) => w[0]?.toUpperCase() || '')
                                      .join('')}
                                  </div>
                                  <div className="flex-1 min-w-0 rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2">
                                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                                      <span className="font-bold text-slate-900">
                                        {rp.authorName}
                                      </span>
                                      {rp.isAuthor && (
                                        <span className="text-[10.5px] font-bold text-emerald-700">
                                          · Tác giả
                                        </span>
                                      )}
                                      <span className="text-[11px] text-slate-400 tabular-nums">
                                        · {formatRelativePostTime(rp.createdAt)}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-700 leading-relaxed mt-0.5 whitespace-pre-line">
                                      {rp.content}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Quick Reply Input */}
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={replyDrafts[item.id] || ''}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSubmitReply(item);
                                }
                              }}
                              placeholder="Viết bình luận trao đổi cùng đồng nghiệp..."
                              className="flex-1 h-9 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none text-xs text-slate-800 transition"
                            />
                            <button
                              type="button"
                              disabled={
                                submittingReplyId === item.id ||
                                !(replyDrafts[item.id] || '').trim()
                              }
                              onClick={() => handleSubmitReply(item)}
                              className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer shrink-0"
                            >
                              {submittingReplyId === item.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                              <span>Gửi</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3B. Voluntary Community Support & Charitable Student Fund Card */}
      <DonationSupportCard onShowToast={showToast} />

      {/* 4. Direct Contact Footer */}
      <footer className="bg-slate-100 border border-slate-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <School className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            <strong className="text-slate-900">Bản quyền phát triển:</strong> © 2026 @HL PE SM2.0
          </span>
        </div>
        <div className="flex items-center gap-2 text-slate-700">
          <Mail className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            Hộp thư đóng góp cá nhân:{' '}
            <a href={`mailto:${AUTHOR_EMAIL}`} className="font-bold text-blue-700 hover:underline">
              {AUTHOR_EMAIL}
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
};
