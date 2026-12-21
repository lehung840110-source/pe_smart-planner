import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { onAuthStateChanged } from 'firebase/auth';
import {
  X,
  Megaphone,
  Sparkles,
  CalendarClock,
  Users,
  Link2,
  Copy,
  Check,
  Send,
  Clock,
  Trash2,
  Plus,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Cloud,
  ChevronDown,
  ChevronUp,
  Hash,
  FileText,
  MessageSquare,
  Edit3,
  Loader2,
  BookOpen,
  Image as ImageIcon,
  Download,
  Upload,
  Palette,
  Sliders,
  Bell,
  CheckCheck,
  Wand2,
  Film,
  Play,
  Square,
  Volume2,
  HeartHandshake,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Layers,
  Lightbulb,
  Handshake,
  Radio,
  ArrowLeft,
} from 'lucide-react';
import type { AuthUser } from '../contexts/AuthContext';
import { isAdminUser } from '../services/usageStatsService';
import { auth, isFirebaseAdminUser, signInFirebaseAdminPopup } from '../firebase';
import {
  AdminMarketingPost,
  AdminTeacherGroup,
  FacebookServerStatus,
  MarketingEducationLevel,
  TeacherGroupCategory,
  VerifiedFacebookPage,
  analyzePostAndBuildPosterWithAI,
  analyzePostAndBuildVideoStoryboardWithAI,
  deleteAdminMarketingPost,
  deleteAdminTeacherGroup,
  fetchFacebookServerStatus,
  generateAutoWeeklyPlanWithAI,
  generateFreshPosterArtWithAI,
  generateMarketingPackWithAI,
  getQuickTeacherGoldenSlots,
  isTeacherGoldenHourVn,
  isValidFacebookGroupUrl,
  loadAdminMarketingPosts,
  loadAdminTeacherGroups,
  makeSafeDocId,
  normalizeFacebookGroupUrl,
  pickNextAvailableTeacherGoldenSlot,
  publishToFacebookFanpage,
  rewritePostToShortBilingualWithAI,
  sanitizeAttachLink,
  saveAdminMarketingPost,
  saveAdminTeacherGroup,
  verifyFacebookFanpageConnection,
  fetchTutorialMediaLibrary,
  pingIndexNowSearchEngines,
  type IndexNowPingHostResult,
  type MarketingIdeaCard,
  type TutorialMediaLibraryItem,
} from '../services/adminMarketingService';
import type { SgkImageItem } from '../types/gdtc';
import {
  MarketingPosterConfig,
  POSTER_LAYOUT_STYLE_META,
  POSTER_SCENE_ASSETS,
  PosterLayoutStyleId,
  PosterMotifId,
  PosterSceneMotifId,
  PosterThemeId,
  derivePosterDraftFromContent,
  renderMarketingPosterDataUrl,
} from '../utils/marketingPosterRenderer';
import {
  AppLibraryImageOption,
  PosterArtStyleId,
  RemovedPosterLibraryPrefs,
  SavedMarketingArtworkItem,
  deleteMarketingArtworkFromGallery,
  isPosterLibraryImageRemoved,
  loadAppLibraryImagesForPoster,
  loadMarketingArtGallery,
  loadRemovedPosterLibraryPrefs,
  removePosterLibraryImages,
  removePosterLibrarySourceGroup,
  resolveLibraryImageToDataUrl,
  restoreRemovedPosterLibraryImages,
  saveMarketingArtworkToGallery,
} from '../utils/marketingPosterArtLibrary';
import { MarketingPosterArtStudioControls } from './MarketingPosterArtStudioControls';
import {
  MarketingVideoConfig,
  RenderedMarketingVideo,
  VIDEO_MOTION_LABELS,
  VIDEO_MUSIC_MOOD_LABELS,
  VideoAccentTheme,
  VideoAspectRatio,
  VideoCameraMotion,
  VideoMusicMood,
  deriveVideoStoryboardFromContent,
  renderMarketingVideoBlob,
} from '../utils/marketingVideoRenderer';
import {
  MARKETING_POST_LIBRARY,
  MarketingLibraryPost,
  formatLibraryPostForCopy,
  getDisplayLibraryFirstComment,
  getDisplayLibraryTitle,
} from '../data/marketingPostLibrary';
import { MarketingPostLibraryPanel } from './MarketingPostLibraryPanel';
import {
  MarketingCinematicVideoPanel,
  type ReadyCinematicMarketingVideo,
} from './MarketingCinematicVideoPanel';
import { Marketing30DayPlanPanel } from './Marketing30DayPlanPanel';
import { MarketingExtendedCommentsPanel } from './MarketingExtendedCommentsPanel';
import { MarketingGroupEngagementPanel } from './MarketingGroupEngagementPanel';
import { InternationalPostingTimeWidget } from './InternationalPostingTimeWidget';
import {
  InternationalTargetRegionId,
  evaluatePoliteWindow,
  getInternationalRegionById,
} from '../data/internationalPostingTimes';
import { MarketingTutorialLibraryPanel } from './MarketingTutorialLibraryPanel';
import { MarketingIdeaAssistantPanel } from './MarketingIdeaAssistantPanel';
import { MarketingPartnerOutreachPanel } from './MarketingPartnerOutreachPanel';
import { MarketingFanpageInteractPanel } from './MarketingFanpageInteractPanel';
import { MarketingExternalBridgePanel } from './MarketingExternalBridgePanel';
import {
  applyLocalBundleSections,
  buildStandaloneMarketingUrl,
  loadExternalCompanionAppConfig,
  type ExternalCompanionAppConfig,
  type ParsedMarketingBundlePreview,
} from '../utils/marketingTransferBundle';
import {
  MARKETING_30DAY_UPDATED_EVENT,
  Marketing30DaySlot,
  ensure30DayMarketingPlan,
  getCategoryMetaById,
  getDueReviewSlots,
  getLibraryPostById,
  illustrationUrlToDataUrl,
} from '../utils/marketing30DayPlan';
import {
  PARTNER_OUTREACH_UPDATED_EVENT,
  getDuePartnerReminders,
  loadPartnerOutreachState,
} from '../utils/partnerOutreachPlan';
import {
  QUICK_ALL_SEA_COMBO_HASHTAGS,
  SEA_PE_HASHTAG_GROUPS,
  SeaPeHashtagGroupId,
  getAutoSeaSchoolHashtags,
  getSeaGroupIdForLevel,
  mergeHashtagList,
} from '../data/seaPeHashtags';

const VIDEO_ACCENT_SWATCHES: Array<{ id: VideoAccentTheme; label: string; color: string }> = [
  { id: 'golden', label: 'Nắng vàng', color: '#F59E0B' },
  { id: 'coral', label: 'Cam năng lượng', color: '#EA580C' },
  { id: 'twilight', label: 'Chiều ấm', color: '#D97706' },
  { id: 'indigo', label: 'Xanh AI', color: '#2563EB' },
  { id: 'emerald', label: 'Xanh sân tập', color: '#059669' },
];

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Không chuyển đổi được tệp video để tải lên.'));
    };
    reader.onerror = () => reject(new Error('Lỗi đọc dữ liệu video trên trình duyệt.'));
    reader.readAsDataURL(blob);
  });
}

interface AdminMarketingHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  authUser: AuthUser | null;
  authToken?: string | null;
  currentWeek: number;
  libraryImages?: SgkImageItem[];
  showToast?: (msg: string) => void;
  initialTab?: MarketingTabId;
  onPendingCountChange?: (count: number) => void;
  standaloneMode?: boolean;
  onExitStandalone?: () => void;
}

export type MarketingTabId = 'composer' | 'ideas' | 'partners' | 'library' | 'tutorials' | 'plan30' | 'calendar' | 'comments' | 'fanpage_feed' | 'engagement' | 'groups' | 'connect';

const VALID_MARKETING_TAB_IDS: ReadonlySet<MarketingTabId> = new Set([
  'composer',
  'ideas',
  'partners',
  'library',
  'tutorials',
  'plan30',
  'calendar',
  'comments',
  'fanpage_feed',
  'engagement',
  'groups',
  'connect',
]);

const LEVEL_LABELS: Record<MarketingEducationLevel, string> = {
  primary: 'Tiểu học (1–5)',
  thcs: 'THCS (6–9)',
  thpt: 'THPT (10–12)',
  all: 'Cả 3 cấp học',
};

const GROUP_CATEGORY_LABELS: Record<TeacherGroupCategory, string> = {
  gdtc: 'GV Giáo dục thể chất',
  tieu_hoc: 'GV Tiểu học',
  thcs: 'GV THCS',
  thpt: 'GV THPT',
  chung: 'Cộng đồng Giáo viên',
};

const GOAL_OPTIONS = [
  { id: 'ke_chuyen_nghe', label: 'Kể chuyện nghề giáo GDTC (chân thực, chạm cảm xúc)' },
  { id: 'kho_khan_met_moi', label: 'Đồng cảm khó khăn & nỗi mệt mỏi trong dạy học' },
  { id: 'giai_phap_ai', label: 'Giải pháp ứng dụng AI thực tế trong dạy học GDTC' },
  { id: 'tich_cuc_truyen_cam_hung', label: 'Năng lượng tích cực & truyền lửa yêu nghề' },
  { id: 'chia_se_gia_tri', label: 'Chia sẻ kinh nghiệm & mẹo soạn giảng cuối tuần' },
  { id: 'tang_giao_an_tuan', label: 'Tặng / mời trải nghiệm giáo án tuần miễn phí' },
  { id: 'gioi_thieu_tinh_nang', label: 'Giới thiệu tính năng nổi bật PE SmartPlan 2.0' },
  { id: 'hoi_tham_tuong_tac', label: 'Đặt câu hỏi thảo luận nghề nghiệp kéo bình luận' },
];

const TONE_OPTIONS = [
  { id: 'ke_chuyen_tam_su', label: 'Kể chuyện tâm sự, giàu cảm xúc nghề giáo' },
  { id: 'dong_cam_chan_thanh', label: 'Đồng cảm nỗi vất vả, nhẹ nhàng chia sẻ giải pháp' },
  { id: 'nang_luong_tich_cuc', label: 'Tích cực, tươi mới, truyền lửa yêu nghề' },
  { id: 'chuyen_gia_ai_giao_duc', label: 'Chuyên gia AI giáo dục dễ hiểu, thực tế' },
  { id: 'gan_gui_dong_nghiep', label: 'Gần gũi, chân thành như đồng nghiệp cùng trường' },
  { id: 'chuyen_nghiep_giao_duc', label: 'Chuyên nghiệp, chuẩn mực sư phạm' },
  { id: 'hai_huoc_nhe_nhang', label: 'Hài hước nhẹ nhàng, duyên dáng chuyện sân tập' },
];

function formatViDateTime(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) return 'Chưa có';
  try {
    const d = new Date(ms);
    const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const wd = weekdays[d.getDay()];
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const yy = d.getFullYear();
    return `${wd} · ${hh}:${mi} (${dd}/${mo}/${yy})`;
  } catch {
    return 'Chưa có';
  }
}

function toDatetimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getGroupCooldownInfo(group: AdminTeacherGroup): {
  ready: boolean;
  daysLeft: number;
  label: string;
} {
  if (!group.lastPostedAtMs) {
    return { ready: true, daysLeft: 0, label: 'Chưa đăng lần nào · Sẵn sàng' };
  }
  const waitMs = Math.max(1, group.cooldownDays) * 24 * 60 * 60 * 1000;
  const elapsed = Date.now() - group.lastPostedAtMs;
  if (elapsed >= waitMs) {
    const daysAgo = Math.floor(elapsed / (24 * 60 * 60 * 1000));
    return { ready: true, daysLeft: 0, label: `Sẵn sàng (lần cuối cách đây ${daysAgo} ngày)` };
  }
  const daysLeft = Math.max(1, Math.ceil((waitMs - elapsed) / (24 * 60 * 60 * 1000)));
  return { ready: false, daysLeft, label: `Chờ thêm ${daysLeft} ngày để tránh spam` };
}

function inferPostPillarGoal(post: Pick<AdminMarketingPost, 'topic' | 'title' | 'fanpageContent'>): string {
  const head = `${post.topic || ''} ${post.title || ''}`.toLowerCase();
  if (/\[kể chuyện nghề|kể chuyện nghề|chuyện nghề gdtc|nắng gió sân trường|sân trường nắng/.test(head)) {
    return 'ke_chuyen_nghe';
  }
  if (/\[đồng cảm|mệt mỏi|vất vả|áp lực|khó khăn|thức khuya|khản tiếng/.test(head)) {
    return 'kho_khan_met_moi';
  }
  if (/\[tích cực|năng lượng tích cực|cùng học cùng chơi|trò chơi khởi động|truyền cảm hứng/.test(head)) {
    return 'tich_cuc_truyen_cam_hung';
  }
  if (/\[hỏi thăm|kết nối đồng nghiệp/.test(head)) {
    return 'hoi_tham_tuong_tac';
  }
  if (/\[tặng mẫu|tặng mẫu giáo án|pe smartplan|smartplan/.test(head)) {
    return 'tang_giao_an_tuan';
  }
  if (/\[xử lý tình huống trời mưa|\[giải pháp ứng dụng ai|ứng dụng ai|giáo viên ảo/.test(head)) {
    return 'giai_phap_ai';
  }
  return '';
}

const PURE_STORY_GOALS = new Set([
  'ke_chuyen_nghe',
  'kho_khan_met_moi',
  'tich_cuc_truyen_cam_hung',
  'hoi_tham_tuong_tac',
]);

export const AdminMarketingHubModal: React.FC<AdminMarketingHubModalProps> = ({
  isOpen,
  onClose,
  authUser,
  authToken,
  currentWeek,
  libraryImages = [],
  showToast,
  initialTab,
  onPendingCountChange,
  standaloneMode = false,
  onExitStandalone,
}) => {
  const isAdmin = isAdminUser(authUser);
  const [activeTab, setActiveTab] = useState<MarketingTabId>(initialTab || 'composer');
  const [cloudConnected, setCloudConnected] = useState<boolean>(() => isFirebaseAdminUser(auth.currentUser));
  const [isConnectingCloud, setIsConnectingCloud] = useState(false);
  const [companionApp, setCompanionApp] = useState<ExternalCompanionAppConfig | null>(() =>
    loadExternalCompanionAppConfig()
  );

  // Accessibility: Fullscreen + Large Font Scale (default Fullscreen + Large for easy reading)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('pe_smartplan_marketing_fullscreen_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [fontScale, setFontScale] = useState<'md' | 'lg' | 'xl'>(() => {
    try {
      const saved = localStorage.getItem('pe_smartplan_marketing_font_scale_v1');
      if (saved === 'md' || saved === 'lg' || saved === 'xl') return saved;
    } catch {}
    return 'lg';
  });

  const handleToggleFullscreen = () => {
    setIsFullscreen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pe_smartplan_marketing_fullscreen_v1', String(next));
      } catch {}
      return next;
    });
  };

  const handleSetFontScale = (next: 'md' | 'lg' | 'xl') => {
    setFontScale(next);
    try {
      localStorage.setItem('pe_smartplan_marketing_font_scale_v1', next);
    } catch {}
  };

  const handleStepFontScale = (dir: -1 | 1) => {
    const order: Array<'md' | 'lg' | 'xl'> = ['md', 'lg', 'xl'];
    const idx = order.indexOf(fontScale);
    const nextIdx = Math.max(0, Math.min(order.length - 1, idx + dir));
    handleSetFontScale(order[nextIdx]);
  };

  // Saved Cloud/Local State
  const [posts, setPosts] = useState<AdminMarketingPost[]>([]);
  const [groups, setGroups] = useState<AdminTeacherGroup[]>([]);
  const [dataSource, setDataSource] = useState<'cloud' | 'local'>('local');
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );
  const [selectedPostIdForComments, setSelectedPostIdForComments] = useState<string | null>(null);

  // Composer State
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [topic, setTopic] = useState<string>(
    `Chia sẻ mẫu kế hoạch bài dạy GDTC Tuần ${currentWeek} chuẩn CV 2345 tự động gộp bảng và có sơ đồ đội hình`
  );
  const [educationLevel, setEducationLevel] = useState<MarketingEducationLevel>('primary');
  const [week, setWeek] = useState<number>(currentWeek);
  const [goal, setGoal] = useState<string>('chia_se_gia_tri');
  const [tone, setTone] = useState<string>('gan_gui_dong_nghiep');
  const [attachLink, setAttachLink] = useState<string>('https://pe-smart-planner.vercel.app/');
  const [includeLinkInPost, setIncludeLinkInPost] = useState<boolean>(false);
  const [autoFirstComment, setAutoFirstComment] = useState<boolean>(true);
  const [title, setTitle] = useState<string>('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [hashtags, setHashtags] = useState<string[]>(() => getAutoSeaSchoolHashtags('all'));
  const [seaHashtagTab, setSeaHashtagTab] = useState<SeaPeHashtagGroupId>('asean');
  const [autoAttachSeaHashtags, setAutoAttachSeaHashtags] = useState<boolean>(true);
  const [fanpageContent, setFanpageContent] = useState<string>('');
  const [firstCommentCta, setFirstCommentCta] = useState<string>('');
  const [groupVariants, setGroupVariants] = useState<string[]>([]);
  const [activeVariantIdx, setActiveVariantIdx] = useState<number>(0);
  const [scheduleDatetime, setScheduleDatetime] = useState<string>(() =>
    toDatetimeLocalValue(getQuickTeacherGoldenSlots()[0].timestampMs)
  );
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isRewritingBilingual, setIsRewritingBilingual] = useState<boolean>(false);
  const [convertingSavedPostId, setConvertingSavedPostId] = useState<string | null>(null);
  const [batchBilingualProgress, setBatchBilingualProgress] = useState<string>('');
  const [isSavingPost, setIsSavingPost] = useState<boolean>(false);
  const [isPublishingFb, setIsPublishingFb] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Pro Poster Studio State (0-VND High-Res Multi-Style Editorial & App Poster)
  const [posterConfig, setPosterConfig] = useState<MarketingPosterConfig>(() => ({
    layoutStyle: 'story_editorial',
    badge: `CHUYỆN NGHỀ GIÁO VIÊN GDTC · TUẦN ${currentWeek}`,
    headline: 'NẮNG VÀNG SÂN TẬP, TIẾNG CƯỜI ĐẦY NĂNG LƯỢNG',
    subheadline: 'Mỗi giờ học cùng vận động, cùng vui chơi với học trò là nguồn năng lượng đẹp nhất của nghề giáo.',
    highlights: [
      'Khởi động hào hứng giúp cả lớp bật năng lượng ngay 5 phút đầu',
      'Thầy cô cùng chơi, học trò thêm gắn kết và yêu vận động',
    ],
    cta: 'Chia sẻ kỷ niệm sân tập đáng nhớ của thầy cô ở bình luận nhé!',
    theme: 'golden_sunlight',
    visualMotif: 'sunny_playground',
    aspectRatio: '4:5',
    brandName: 'PE SMARTPLAN 2.0',
    websiteLabel: 'pe-smart-planner.vercel.app',
    customImageDataUrl: '',
  }));
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string>('');
  const [isRenderingPoster, setIsRenderingPoster] = useState<boolean>(false);
  const [isAnalyzingPoster, setIsAnalyzingPoster] = useState<boolean>(false);
  const [isGeneratingPosterArt, setIsGeneratingPosterArt] = useState<boolean>(false);
  const [selectedArtStyle, setSelectedArtStyle] = useState<PosterArtStyleId>('auto');
  const [customArtNote, setCustomArtNote] = useState<string>('');
  const [artVariationCounter, setArtVariationCounter] = useState<number>(1);
  const [appLibraryImages, setAppLibraryImages] = useState<AppLibraryImageOption[]>([]);
  const [aiArtGallery, setAiArtGallery] = useState<SavedMarketingArtworkItem[]>([]);
  const [tutorialMediaItems, setTutorialMediaItems] = useState<TutorialMediaLibraryItem[]>([]);
  const [removedLibraryPrefs, setRemovedLibraryPrefs] = useState<RemovedPosterLibraryPrefs>({
    ids: [],
    urls: [],
    hideSgkLibrary: false,
    hideHocLieuAi: false,
  });
  const appliedLibraryImageRef = useRef<{
    id: string;
    imageUrl: string;
    source: AppLibraryImageOption['source'];
  } | null>(null);
  const [posterNeedsAnalysis, setPosterNeedsAnalysis] = useState<boolean>(false);
  const [posterAnalysisNote, setPosterAnalysisNote] = useState<string>('');
  const posterStudioRef = useRef<HTMLDivElement | null>(null);
  const [attachPosterToFb, setAttachPosterToFb] = useState<boolean>(true);
  const [showPosterTextEditor, setShowPosterTextEditor] = useState<boolean>(false);

  // Load real images from Kho Học Liệu & SGK GDTC + persistent AI Poster Art Gallery + PE SmartPlan Tutorial Library
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    loadAppLibraryImagesForPoster(libraryImages)
      .then((list) => {
        if (!cancelled) setAppLibraryImages(list);
      })
      .catch(() => {});
    loadMarketingArtGallery()
      .then((gallery) => {
        if (!cancelled) setAiArtGallery(gallery);
      })
      .catch(() => {});
    loadRemovedPosterLibraryPrefs()
      .then((prefs) => {
        if (!cancelled) setRemovedLibraryPrefs(prefs);
      })
      .catch(() => {});
    fetchTutorialMediaLibrary(authToken)
      .then((list) => {
        if (!cancelled) setTutorialMediaItems(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, libraryImages, authToken]);

  const allPosterLibraryImages = useMemo<AppLibraryImageOption[]>(() => {
    const tutorialImgs: AppLibraryImageOption[] = tutorialMediaItems
      .filter((item) => item.mediaType === 'image')
      .map((item) => ({
        id: `tut_img_${item.id}`,
        title: item.title,
        subtitle: item.description ? item.description.slice(0, 70) : 'Ảnh tính năng PE SmartPlan',
        imageUrl: item.originalUrl,
        source: 'tutorial_library',
        createdAt: item.updatedAt || item.createdAt || Date.now(),
      }));
    return [...tutorialImgs, ...appLibraryImages];
  }, [tutorialMediaItems, appLibraryImages]);

  const combinedPosterLibraryImages = useMemo<AppLibraryImageOption[]>(() => {
    return allPosterLibraryImages.filter(
      (item) => !isPosterLibraryImageRemoved(item, removedLibraryPrefs)
    );
  }, [allPosterLibraryImages, removedLibraryPrefs]);

  const removedLibraryCount = Math.max(
    0,
    allPosterLibraryImages.length - combinedPosterLibraryImages.length
  );

  // 0-VND Video Reels & Fanpage Studio State
  const [mediaStudioMode, setMediaStudioMode] = useState<'poster' | 'video'>('poster');
  const [videoConfig, setVideoConfig] = useState<MarketingVideoConfig>(() =>
    deriveVideoStoryboardFromContent({
      title: 'Nắng vàng sân tập, tiếng cười đầy năng lượng',
      topic: '',
      fanpageContent: '',
      goal: 'ke_chuyen_nghe',
    })
  );
  const [isAnalyzingVideo, setIsAnalyzingVideo] = useState<boolean>(false);
  const [videoAnalysisNote, setVideoAnalysisNote] = useState<string>('');
  const [isRenderingVideo, setIsRenderingVideo] = useState<boolean>(false);
  const [videoRenderProgress, setVideoRenderProgress] = useState<number>(0);
  const [videoRenderLabel, setVideoRenderLabel] = useState<string>('');
  const [renderedVideo, setRenderedVideo] = useState<RenderedMarketingVideo | null>(null);
  const [videoEngineMode, setVideoEngineMode] = useState<'cinematic_ai' | 'slides_0d' | 'tutorial_lib'>('cinematic_ai');
  const [cinematicVideo, setCinematicVideo] = useState<ReadyCinematicMarketingVideo | null>(null);
  const [attachedTutorialVideo, setAttachedTutorialVideo] = useState<{
    itemId: string;
    title: string;
    videoUrl: string;
    durationSec?: number;
    hasVoiceover?: boolean;
  } | null>(null);
  const [attachVideoToFb, setAttachVideoToFb] = useState<boolean>(false);
  const videoAbortRef = useRef<AbortController | null>(null);
  const renderedVideoUrlRef = useRef<string>('');

  const hasReadyVideo = Boolean(
    videoEngineMode === 'tutorial_lib'
      ? attachedTutorialVideo
      : videoEngineMode === 'cinematic_ai'
        ? cinematicVideo
        : renderedVideo
  );

  const totalVideoDurationSec = useMemo(
    () => videoConfig.scenes.reduce((sum, s) => sum + (Number(s.durationSec) || 4), 0),
    [videoConfig.scenes]
  );

  // Calendar & Admin Approval Queue State
  const [calendarFilter, setCalendarFilter] = useState<'all' | 'pending_approval' | 'draft' | 'scheduled' | 'published'>('all');
  const [autoPlanCount, setAutoPlanCount] = useState<number>(5);
  const [isAutoPlanning, setIsAutoPlanning] = useState<boolean>(false);
  const [approvingPostId, setApprovingPostId] = useState<string | null>(null);
  const [batchApprovalProgress, setBatchApprovalProgress] = useState<string>('');
  const [browserNotifyGranted, setBrowserNotifyGranted] = useState<boolean>(() => {
    try {
      return typeof Notification !== 'undefined' && Notification.permission === 'granted';
    } catch {
      return false;
    }
  });

  // Groups State
  const [selectedCampaignIdForGroups, setSelectedCampaignIdForGroups] = useState<string>('');
  const [showAddGroupForm, setShowAddGroupForm] = useState<boolean>(false);
  const [newGroupName, setNewGroupName] = useState<string>('');
  const [newGroupUrl, setNewGroupUrl] = useState<string>('');
  const [newGroupCategory, setNewGroupCategory] = useState<TeacherGroupCategory>('gdtc');
  const [newGroupMembers, setNewGroupMembers] = useState<string>('');
  const [newGroupCooldown, setNewGroupCooldown] = useState<number>(5);
  const [newGroupNotes, setNewGroupNotes] = useState<string>('');
  const [isSavingGroup, setIsSavingGroup] = useState<boolean>(false);

  // Fanpage Connection State (STRICTLY in-memory only — NEVER persisted to localStorage or Firestore)
  const [serverStatus, setServerStatus] = useState<FacebookServerStatus | null>(null);
  const [sessionPageId, setSessionPageId] = useState<string>('');
  const [sessionPageToken, setSessionPageToken] = useState<string>('');
  const [showTokenText, setShowTokenText] = useState<boolean>(false);
  const [verifiedPage, setVerifiedPage] = useState<VerifiedFacebookPage | null>(null);
  const [discoveredPages, setDiscoveredPages] = useState<VerifiedFacebookPage[]>([]);
  const [verifiedSource, setVerifiedSource] = useState<'server_env' | 'session_input' | null>(null);
  const [isVerifyingPage, setIsVerifyingPage] = useState<boolean>(false);
  const [showSetupGuide, setShowSetupGuide] = useState<boolean>(true);
  const [fanpageUnansweredCount, setFanpageUnansweredCount] = useState<number>(0);
  const [internationalTimeRegion, setInternationalTimeRegion] =
    useState<InternationalTargetRegionId>('sea_plus8');
  const [isInternationalScheduleMode, setIsInternationalScheduleMode] = useState<boolean>(false);
  const [isPingingIndexNow, setIsPingingIndexNow] = useState<boolean>(false);
  const [indexNowResults, setIndexNowResults] = useState<IndexNowPingHostResult[] | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  useEffect(() => {
    setSeaHashtagTab(getSeaGroupIdForLevel(educationLevel));
  }, [educationLevel]);

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', text: string) => {
      setStatusMessage({ type, text });
      if (showToast && type !== 'error') {
        showToast(text);
      }
    },
    [showToast]
  );

  const copyTextWithFeedback = useCallback(
    async (text: string, key: string, successLabel: string) => {
      if (!text.trim()) return;
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
        if (showToast) showToast(successLabel);
      } catch {
        notify('error', 'Trình duyệt chặn copy tự động. Vui lòng bôi đen văn bản và nhấn Ctrl+C.');
      }
    },
    [showToast, notify]
  );

  const loadAllData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [postsRes, groupsRes] = await Promise.all([
        loadAdminMarketingPosts(),
        loadAdminTeacherGroups(),
      ]);
      setPosts(postsRes.posts);
      setGroups(groupsRes.groups);
      setDataSource(postsRes.source === 'cloud' || groupsRes.source === 'cloud' ? 'cloud' : 'local');
      if (postsRes.posts.length > 0) {
        setSelectedCampaignIdForGroups((prev) => prev || postsRes.posts[0].id);
      }
    } catch (err: any) {
      notify('error', `Không tải được dữ liệu truyền thông: ${String(err?.message || '').slice(0, 160)}`);
    } finally {
      setIsLoadingData(false);
    }
  }, [notify]);

  const loadServerStatus = useCallback(async () => {
    try {
      const st = await fetchFacebookServerStatus(authToken);
      setServerStatus(st);
    } catch {
      // Silent fallback if running static preview without backend
    }
  }, [authToken]);

  useEffect(() => {
    if (!isOpen || !isAdmin) return;
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      const connected = isFirebaseAdminUser(fbUser);
      setCloudConnected(connected);
      if (connected) {
        loadAllData();
      }
    });
    loadAllData();
    loadServerStatus();
    return unsub;
  }, [isOpen, isAdmin, loadAllData, loadServerStatus]);

  useEffect(() => {
    if (!isOpen || standaloneMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, standaloneMode, onClose]);

  const handleImportBundleData = useCallback(
    async (preview: ParsedMarketingBundlePreview) => {
      const localSummary = applyLocalBundleSections(preview);
      const existingPostIds = new Set(posts.map((p) => p.id));
      const existingGroupIds = new Set(groups.map((g) => g.id));

      let savedPosts = 0;
      for (const post of preview.posts) {
        try {
          await saveAdminMarketingPost(post, existingPostIds.has(post.id));
          savedPosts += 1;
        } catch {
          // Continue importing remaining items safely
        }
      }

      let savedGroups = 0;
      for (const grp of preview.groups) {
        try {
          await saveAdminTeacherGroup(grp, existingGroupIds.has(grp.id));
          savedGroups += 1;
        } catch {
          // Continue importing remaining items safely
        }
      }

      await loadAllData();
      return {
        savedPosts,
        savedGroups,
        ...localSummary,
      };
    },
    [posts, groups, loadAllData]
  );

  // Sync URL ?tab=... cleanly while running in standalone mode and support strictly origin-checked postMessage bridge
  useEffect(() => {
    if (!isOpen || !standaloneMode) return;
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('tab', activeTab);
      window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search);
    } catch {}
  }, [isOpen, standaloneMode, activeTab]);

  useEffect(() => {
    if (!isOpen || !standaloneMode || typeof window === 'undefined') return;
    const allowedOrigins = new Set<string>([window.location.origin]);
    if (companionApp?.url) {
      try {
        allowedOrigins.add(new URL(companionApp.url).origin);
      } catch {}
    }

    if (window.parent && window.parent !== window) {
      const payload = {
        type: 'pe_marketing_hub_status',
        activeTab,
        totalPosts: posts.length,
        pendingApprovalCount: posts.filter((p) => p.status === 'pending_approval').length,
        totalGroups: groups.length,
        cloudConnected,
      };
      allowedOrigins.forEach((origin) => {
        try {
          window.parent.postMessage(payload, origin);
        } catch {}
      });
    }

    const onMessage = (event: MessageEvent) => {
      if (!allowedOrigins.has(event.origin)) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object' || msg.type !== 'pe_marketing_hub_command') return;
      if (msg.action === 'switchTab' && VALID_MARKETING_TAB_IDS.has(msg.tab as MarketingTabId)) {
        setActiveTab(msg.tab as MarketingTabId);
      } else if (msg.action === 'refresh') {
        loadAllData();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isOpen, standaloneMode, activeTab, posts, groups, cloudConnected, companionApp, loadAllData]);

  // Live render high-res Poster PNG whenever posterConfig changes while modal is open
  useEffect(() => {
    if (!isOpen || !isAdmin) return;
    let cancelled = false;
    setIsRenderingPoster(true);
    const timer = window.setTimeout(async () => {
      try {
        const dataUrl = await renderMarketingPosterDataUrl({
          ...posterConfig,
          websiteLabel: sanitizeAttachLink(attachLink) || 'giaoan2018.vercel.app',
        });
        if (!cancelled && dataUrl) {
          setPosterPreviewUrl(dataUrl);
        }
      } catch {
        // Ignore transient canvas errors
      } finally {
        if (!cancelled) setIsRenderingPoster(false);
      }
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, isAdmin, posterConfig, attachLink]);

  useEffect(() => {
    if (!isOpen || !initialTab) return;
    setActiveTab(initialTab);
    if (initialTab === 'calendar') {
      setCalendarFilter('pending_approval');
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen && videoAbortRef.current) {
      videoAbortRef.current.abort();
      videoAbortRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (videoAbortRef.current) {
        videoAbortRef.current.abort();
        videoAbortRef.current = null;
      }
      if (renderedVideoUrlRef.current) {
        URL.revokeObjectURL(renderedVideoUrlRef.current);
        renderedVideoUrlRef.current = '';
      }
    };
  }, []);

  const pendingApprovalPosts = useMemo(
    () =>
      posts
        .filter((p) => p.status === 'pending_approval')
        .sort((a, b) => (a.scheduledAtMs || 0) - (b.scheduledAtMs || 0)),
    [posts]
  );

  const [due30DayReviewCount, setDue30DayReviewCount] = useState<number>(() => {
    try {
      return getDueReviewSlots(ensure30DayMarketingPlan()).length;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const syncDue = () => {
      try {
        setDue30DayReviewCount(getDueReviewSlots(ensure30DayMarketingPlan()).length);
      } catch {
        setDue30DayReviewCount(0);
      }
    };
    syncDue();
    window.addEventListener(MARKETING_30DAY_UPDATED_EVENT, syncDue);
    const interval = window.setInterval(syncDue, 30000);
    return () => {
      window.removeEventListener(MARKETING_30DAY_UPDATED_EVENT, syncDue);
      window.clearInterval(interval);
    };
  }, []);

  const [duePartnerOutreachCount, setDuePartnerOutreachCount] = useState<number>(() => {
    try {
      const st = loadPartnerOutreachState();
      if (!st.profile.remindersEnabled) return 0;
      return getDuePartnerReminders(st).dueTodayOrOverdue.length;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const syncPartnerDue = () => {
      try {
        const st = loadPartnerOutreachState();
        if (!st.profile.remindersEnabled) {
          setDuePartnerOutreachCount(0);
          return;
        }
        setDuePartnerOutreachCount(getDuePartnerReminders(st).dueTodayOrOverdue.length);
      } catch {
        setDuePartnerOutreachCount(0);
      }
    };
    syncPartnerDue();
    window.addEventListener(PARTNER_OUTREACH_UPDATED_EVENT, syncPartnerDue);
    const interval = window.setInterval(syncPartnerDue, 60000);
    return () => {
      window.removeEventListener(PARTNER_OUTREACH_UPDATED_EVENT, syncPartnerDue);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (onPendingCountChange) {
      onPendingCountChange(pendingApprovalPosts.length);
    }
  }, [pendingApprovalPosts.length, onPendingCountChange]);

  const occupiedScheduledTimestamps = useMemo(
    () =>
      posts
        .filter((p) => (p.status === 'scheduled' || p.status === 'pending_approval') && p.scheduledAtMs > 0)
        .map((p) => p.scheduledAtMs),
    [posts]
  );

  const goldenSlotOptions = useMemo(
    () => getQuickTeacherGoldenSlots(occupiedScheduledTimestamps),
    [isOpen, occupiedScheduledTimestamps]
  );

  const quickTopics = useMemo(
    () => [
      {
        tag: 'Kể chuyện nghề',
        goal: 'ke_chuyen_nghe',
        tone: 'ke_chuyen_tam_su',
        text: 'Tâm sự cuối ngày của thầy cô GDTC: Nắng gió ngoài sân không mệt bằng việc tối về vẫn thức khuya chỉnh bảng giáo án',
      },
      {
        tag: 'Khó khăn & Mệt mỏi',
        goal: 'kho_khan_met_moi',
        tone: 'dong_cam_chan_thanh',
        text: 'Nỗi mệt mỏi ít ai hiểu của giáo viên thể dục dạy cả 5 khối: khản tiếng trên sân, cuối tuần lại ngập hồ sơ sổ sách',
      },
      {
        tag: 'Giải pháp AI',
        goal: 'giai_phap_ai',
        tone: 'chuyen_gia_ai_giao_duc',
        text: `Ứng dụng AI vào soạn Kế hoạch bài dạy GDTC Tuần ${currentWeek}: tự động gộp bảng CV 2345/5512 & vẽ sơ đồ đội hình trong 1 phút`,
      },
      {
        tag: 'Tích cực dạy học',
        goal: 'tich_cuc_truyen_cam_hung',
        tone: 'nang_luong_tich_cuc',
        text: 'Năng lượng tích cực mỗi sáng lên sân: 3 trò chơi khởi động 5 phút khiến cả lớp hào hứng và giúp thầy cô giữ lửa yêu nghề',
      },
      {
        tag: 'Giải pháp ngày mưa',
        goal: 'giai_phap_ai',
        tone: 'dong_cam_chan_thanh',
        text: 'Trời mưa bất chợt không có nhà đa năng? Giải pháp Giáo viên Ảo chiếu thẳng lên TV lớp học giúp tiết GDTC vẫn cực kỳ sôi nổi',
      },
      {
        tag: 'Tặng mẫu tuần mới',
        goal: 'tang_giao_an_tuan',
        tone: 'gan_gui_dong_nghiep',
        text: `Chia sẻ miễn phí mẫu giáo án GDTC Tuần ${currentWeek} chuẩn GDPT 2018 đã gộp bảng sẵn kèm kho sơ đồ đội hình cho đồng nghiệp`,
      },
    ],
    [currentWeek]
  );

  const filteredPosts = useMemo(() => {
    if (calendarFilter === 'all') return posts;
    return posts.filter((p) => p.status === calendarFilter);
  }, [posts, calendarFilter]);

  const selectedCampaignForGroups = useMemo(() => {
    return posts.find((p) => p.id === selectedCampaignIdForGroups) || posts[0] || null;
  }, [posts, selectedCampaignIdForGroups]);

  const handleConnectCloudAdmin = async () => {
    setIsConnectingCloud(true);
    setStatusMessage(null);
    try {
      const fbUser = await signInFirebaseAdminPopup();
      if (isFirebaseAdminUser(fbUser)) {
        setCloudConnected(true);
        await loadAllData();
        notify('success', 'Đã kết nối Cloud Admin! Toàn bộ bài viết & danh sách hội nhóm sẽ đồng bộ giữa PC và Điện thoại.');
      } else {
        notify('error', 'Vui lòng chọn đúng tài khoản Google Quản trị viên để bật đồng bộ Cloud.');
      }
    } catch (err: any) {
      notify('error', String(err?.message || 'Chưa kết nối được Google Cloud Admin.'));
    } finally {
      setIsConnectingCloud(false);
    }
  };

  const handleGenerateAI = async () => {
    if (!topic.trim()) {
      notify('error', 'Vui lòng nhập chủ đề hoặc chọn nhanh 1 ý tưởng bên dưới.');
      return;
    }
    setIsGenerating(true);
    setStatusMessage(null);
    try {
      const pack = await generateMarketingPackWithAI(
        {
          topic: topic.trim(),
          educationLevel,
          week,
          goal,
          tone,
          attachLink: sanitizeAttachLink(attachLink) || 'https://pe-smart-planner.vercel.app/',
        },
        authToken
      );
      setEditingPostId(null);
      setTitle(pack.title);
      setKeywords(pack.keywords);
      setHashtags(pack.hashtags);
      setFanpageContent(pack.fanpageContent);
      setFirstCommentCta(pack.firstCommentCta);
      setGroupVariants(pack.groupVariants);
      setActiveVariantIdx(0);
      setPosterNeedsAnalysis(true);
      setPosterAnalysisNote('');
      setVideoAnalysisNote('');
      notify(
        'success',
        `Đã tạo xong bài Fanpage song ngữ ngắn (EN chính · VI dưới), bình luận #1 và ${pack.groupVariants.length} mẫu Hội nhóm!`
      );
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể sinh nội dung AI.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRewriteBilingualShort = async () => {
    if (!fanpageContent.trim() && !title.trim()) {
      notify('error', 'Vui lòng nhập hoặc chọn 1 bài viết trước khi rút gọn song ngữ.');
      return;
    }
    setIsRewritingBilingual(true);
    setStatusMessage(null);
    try {
      const result = await rewritePostToShortBilingualWithAI(
        {
          title: title.trim() || topic.trim(),
          fanpageContent: fanpageContent.trim() || title.trim(),
          attachLink: sanitizeAttachLink(attachLink) || 'https://pe-smart-planner.vercel.app/',
        },
        authToken
      );
      if (result.title) setTitle(result.title);
      if (result.fanpageContent) setFanpageContent(result.fanpageContent);
      if (result.firstCommentCta) setFirstCommentCta(result.firstCommentCta);
      if (result.hashtags.length > 0) setHashtags(result.hashtags);
      setPosterNeedsAnalysis(true);
      notify('success', 'Đã rút gọn sang chuẩn Song ngữ ngắn gọn (Tiếng Anh chính ở trên · Tiếng Việt súc tích ở dưới)!');
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể rút gọn song ngữ lúc này.'));
    } finally {
      setIsRewritingBilingual(false);
    }
  };

  const isAlreadyBilingualShort = (content: string): boolean => {
    const c = String(content || '').trim();
    return c.includes('🇻🇳') && c.length <= 950;
  };

  const handleConvertSavedPostToBilingual = async (targetPost: AdminMarketingPost) => {
    setConvertingSavedPostId(targetPost.id);
    setStatusMessage(null);
    try {
      const linkToUse = sanitizeAttachLink(targetPost.attachLink || attachLink) || 'https://pe-smart-planner.vercel.app/';
      const rewritten = await rewritePostToShortBilingualWithAI(
        {
          title: targetPost.title,
          fanpageContent: targetPost.fanpageContent || targetPost.title,
          attachLink: linkToUse,
        },
        authToken
      );
      const { post: saved } = await saveAdminMarketingPost(
        {
          id: targetPost.id,
          title: rewritten.title || targetPost.title,
          topic: targetPost.topic,
          educationLevel: targetPost.educationLevel,
          week: targetPost.week,
          targetChannel: targetPost.targetChannel,
          keywords: targetPost.keywords,
          hashtags: rewritten.hashtags.length > 0 ? rewritten.hashtags : targetPost.hashtags,
          fanpageContent: rewritten.fanpageContent || targetPost.fanpageContent,
          firstCommentCta: rewritten.firstCommentCta || targetPost.firstCommentCta,
          groupVariants: targetPost.groupVariants,
          attachLink: linkToUse,
          scheduledAtMs: targetPost.scheduledAtMs,
          status: targetPost.status,
          fbPostId: targetPost.fbPostId,
          fbPublishMode: targetPost.fbPublishMode,
          publishedAtMs: targetPost.publishedAtMs,
          lastError: targetPost.lastError,
          postedGroupIds: targetPost.postedGroupIds,
        },
        true
      );
      setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      notify('success', `Đã chuyển bài "${saved.title}" sang Song ngữ ngắn gọn (EN chính · VI dưới)!`);
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể chuyển bài sang song ngữ lúc này.'));
    } finally {
      setConvertingSavedPostId(null);
    }
  };

  const handleConvertAllUnpublishedToBilingual = async () => {
    const targets = posts.filter(
      (p) => p.status !== 'published' && !isAlreadyBilingualShort(p.fanpageContent)
    );
    if (targets.length === 0) {
      notify('info', 'Tất cả bài chưa đăng trong Kho bài đã ở định dạng Song ngữ ngắn gọn EN → VI!');
      return;
    }
    let converted = 0;
    for (let i = 0; i < targets.length; i++) {
      const targetPost = targets[i];
      setBatchBilingualProgress(`Đang chuyển ${i + 1}/${targets.length}...`);
      try {
        const linkToUse = sanitizeAttachLink(targetPost.attachLink || attachLink) || 'https://pe-smart-planner.vercel.app/';
        const rewritten = await rewritePostToShortBilingualWithAI(
          {
            title: targetPost.title,
            fanpageContent: targetPost.fanpageContent || targetPost.title,
            attachLink: linkToUse,
          },
          authToken
        );
        const { post: saved } = await saveAdminMarketingPost(
          {
            id: targetPost.id,
            title: rewritten.title || targetPost.title,
            topic: targetPost.topic,
            educationLevel: targetPost.educationLevel,
            week: targetPost.week,
            targetChannel: targetPost.targetChannel,
            keywords: targetPost.keywords,
            hashtags: rewritten.hashtags.length > 0 ? rewritten.hashtags : targetPost.hashtags,
            fanpageContent: rewritten.fanpageContent || targetPost.fanpageContent,
            firstCommentCta: rewritten.firstCommentCta || targetPost.firstCommentCta,
            groupVariants: targetPost.groupVariants,
            attachLink: linkToUse,
            scheduledAtMs: targetPost.scheduledAtMs,
            status: targetPost.status,
            fbPostId: targetPost.fbPostId,
            fbPublishMode: targetPost.fbPublishMode,
            publishedAtMs: targetPost.publishedAtMs,
            lastError: targetPost.lastError,
            postedGroupIds: targetPost.postedGroupIds,
          },
          true
        );
        setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        converted += 1;
      } catch {
        // continue converting remaining items
      }
    }
    setBatchBilingualProgress('');
    notify('success', `Đã chuyển đổi thành công ${converted}/${targets.length} bài trong Kho bài sang Song ngữ ngắn gọn (EN → VI)!`);
  };

  const effectiveHashtags = useMemo(
    () =>
      autoAttachSeaHashtags
        ? mergeHashtagList(hashtags, getAutoSeaSchoolHashtags(educationLevel), 15)
        : hashtags,
    [autoAttachSeaHashtags, hashtags, educationLevel]
  );

  const buildComposedFanpageMessage = () => {
    const body = fanpageContent.trim();
    if (!body) return '';
    const missingTags = effectiveHashtags.filter(
      (tag) => !body.toLowerCase().includes(tag.toLowerCase())
    );
    const tagsBlock = missingTags.length > 0 ? `\n\n${missingTags.join(' ')}` : '';
    return `${body}${tagsBlock}`.slice(0, 7800);
  };

  const handleSavePostToLibrary = async (override?: Partial<AdminMarketingPost>): Promise<AdminMarketingPost | null> => {
    if (!fanpageContent.trim() && groupVariants.length === 0) {
      notify('error', 'Hãy bấm "Sinh Bộ Nội Dung AI" hoặc nhập nội dung trước khi lưu.');
      return null;
    }
    setIsSavingPost(true);
    try {
      const existing = editingPostId ? posts.find((p) => p.id === editingPostId) : undefined;
      const docId = existing ? existing.id : makeSafeDocId('mkt');
      const payload = {
        id: docId,
        title: (override?.title ?? title) || topic.trim().slice(0, 140),
        topic: topic.trim() || title || 'Chiến dịch GDTC',
        educationLevel,
        week,
        targetChannel: (override?.targetChannel ?? 'both') as AdminMarketingPost['targetChannel'],
        keywords,
        hashtags: effectiveHashtags,
        fanpageContent,
        firstCommentCta,
        groupVariants,
        attachLink: sanitizeAttachLink(attachLink),
        scheduledAtMs: override?.scheduledAtMs ?? existing?.scheduledAtMs ?? 0,
        status: override?.status ?? existing?.status ?? 'draft',
        fbPostId: override?.fbPostId ?? existing?.fbPostId ?? '',
        fbPublishMode: override?.fbPublishMode ?? existing?.fbPublishMode ?? 'none',
        publishedAtMs: override?.publishedAtMs ?? existing?.publishedAtMs ?? 0,
        lastError: override?.lastError ?? '',
        postedGroupIds: override?.postedGroupIds ?? existing?.postedGroupIds ?? [],
      };
      const { post: saved, syncedCloud } = await saveAdminMarketingPost(payload, Boolean(existing));
      setEditingPostId(saved.id);
      setPosts((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
      });
      setSelectedCampaignIdForGroups((prev) => prev || saved.id);
      if (!override) {
        notify(
          'success',
          syncedCloud
            ? 'Đã lưu bài viết lên Cloud Admin (đồng bộ PC & Điện thoại).'
            : 'Đã lưu bản nháp trên thiết bị (kết nối Cloud Admin để đồng bộ sang máy khác).'
        );
      }
      return saved;
    } catch (err: any) {
      notify('error', `Không thể lưu bài viết: ${String(err?.message || '').slice(0, 180)}`);
      return null;
    } finally {
      setIsSavingPost(false);
    }
  };

  const hasAnyFbCredsReady = Boolean(
    serverStatus?.hasServerCredentials || sessionPageToken.trim()
  );

  const handlePublishToFanpage = async (mode: 'immediate' | 'fb_scheduled', targetPost?: AdminMarketingPost) => {
    const message = targetPost
      ? (() => {
          const base = targetPost.fanpageContent.trim();
          const mergedPostTags = autoAttachSeaHashtags
            ? mergeHashtagList(targetPost.hashtags, getAutoSeaSchoolHashtags(targetPost.educationLevel), 15)
            : targetPost.hashtags;
          const missing = mergedPostTags.filter((tag) => !base.toLowerCase().includes(tag.toLowerCase()));
          const tags = missing.length > 0 ? `\n\n${missing.join(' ')}` : '';
          return `${base}${tags}`.slice(0, 7800);
        })()
      : buildComposedFanpageMessage();

    if (!message) {
      notify('error', 'Chưa có nội dung bài viết để đăng lên Fanpage.');
      return;
    }

    if (!hasAnyFbCredsReady) {
      notify('error', 'Chưa kết nối Fanpage Facebook. Vui lòng mở tab "Kết nối Fanpage (0đ)" để nhập Page ID & Token.');
      setActiveTab('connect');
      return;
    }

    let scheduledAtMs = 0;
    let scheduleAutoAdjustedNote = '';
    if (mode === 'fb_scheduled') {
      const parsedMs = new Date(scheduleDatetime).getTime();
      if (!Number.isFinite(parsedMs) || parsedMs <= Date.now() + 11 * 60 * 1000) {
        notify('error', 'Giờ hẹn đăng tự động trên Facebook phải sau thời điểm hiện tại ít nhất 11 phút.');
        return;
      }
      if (isInternationalScheduleMode) {
        scheduledAtMs = parsedMs;
      } else {
        const existingScheduledOnly = posts
          .filter((p) => p.status === 'scheduled' && p.scheduledAtMs > 0 && p.id !== (targetPost?.id || editingPostId))
          .map((p) => p.scheduledAtMs);
        const picked = pickNextAvailableTeacherGoldenSlot(existingScheduledOnly, parsedMs, {
          minGapHours: 18,
          enforceGoldenWindow: true,
        });
        scheduledAtMs = picked.timestampMs;
        if (picked.adjusted) {
          setScheduleDatetime(toDatetimeLocalValue(scheduledAtMs));
          scheduleAutoAdjustedNote = ` (${picked.reason} → ${formatViDateTime(scheduledAtMs)})`;
        }
      }
    }

    setIsPublishingFb(true);
    setStatusMessage(null);
    try {
      if ((!authToken || authToken.startsWith('local_')) && !isFirebaseAdminUser(auth.currentUser)) {
        const fbUser = await signInFirebaseAdminPopup();
        if (isFirebaseAdminUser(fbUser)) {
          setCloudConnected(true);
        }
      }
      const firstComment =
        mode === 'immediate' && autoFirstComment
          ? (targetPost ? targetPost.firstCommentCta : firstCommentCta).trim()
          : '';
      const linkVal = sanitizeAttachLink(targetPost ? targetPost.attachLink : attachLink);
      const useTutorialVideo =
        !targetPost &&
        mediaStudioMode === 'video' &&
        videoEngineMode === 'tutorial_lib' &&
        attachVideoToFb &&
        Boolean(attachedTutorialVideo);
      const useCinematicAiVideo =
        !targetPost &&
        mediaStudioMode === 'video' &&
        videoEngineMode === 'cinematic_ai' &&
        attachVideoToFb &&
        Boolean(cinematicVideo);
      const useSlideVideo =
        !targetPost &&
        mediaStudioMode === 'video' &&
        videoEngineMode === 'slides_0d' &&
        attachVideoToFb &&
        Boolean(renderedVideo);
      const shouldAttachVideo = useTutorialVideo || useCinematicAiVideo || useSlideVideo;
      const shouldAttachPhoto =
        !targetPost && !shouldAttachVideo && attachPosterToFb && Boolean(posterPreviewUrl);

      let videoBase64: string | undefined;
      let marketingVideoJobId: string | undefined;
      let tutorialVideoUrl: string | undefined;
      if (useTutorialVideo && attachedTutorialVideo) {
        tutorialVideoUrl = attachedTutorialVideo.videoUrl;
      } else if (useCinematicAiVideo && cinematicVideo) {
        marketingVideoJobId = cinematicVideo.jobId;
      } else if (useSlideVideo && renderedVideo) {
        if (renderedVideo.sizeBytes > 23 * 1024 * 1024) {
          notify(
            'error',
            'Video vượt quá giới hạn 23MB để đẩy trực tiếp. Hãy rút ngắn bớt thời lượng mỗi cảnh hoặc tải về máy để đăng thủ công.'
          );
          setIsPublishingFb(false);
          return;
        }
        videoBase64 = await blobToDataUrl(renderedVideo.blob);
      }

      const res = await publishToFacebookFanpage(
        {
          pageId: sessionPageId.trim() || undefined,
          pageAccessToken: sessionPageToken.trim() || undefined,
          message,
          link: includeLinkInPost ? linkVal : undefined,
          includeLinkInPost,
          firstComment,
          scheduledAtMs,
          imageBase64: shouldAttachPhoto ? posterPreviewUrl : undefined,
          videoBase64,
          marketingVideoJobId,
          tutorialVideoUrl,
          videoTitle: shouldAttachVideo ? (title || topic || 'Video GDTC').trim().slice(0, 140) : undefined,
        },
        authToken
      );

      // Update saved record cleanly
      if (targetPost) {
        const updated = {
          ...targetPost,
          status: res.mode === 'fb_scheduled' ? ('scheduled' as const) : ('published' as const),
          fbPostId: res.fbPostId,
          fbPublishMode: res.mode,
          scheduledAtMs: res.mode === 'fb_scheduled' ? res.scheduledAtMs : targetPost.scheduledAtMs,
          publishedAtMs: res.mode === 'immediate' ? Date.now() : targetPost.publishedAtMs,
          lastError: res.firstCommentError || '',
        };
        const { post: saved } = await saveAdminMarketingPost(updated, true);
        setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      } else {
        await handleSavePostToLibrary({
          status: res.mode === 'fb_scheduled' ? 'scheduled' : 'published',
          fbPostId: res.fbPostId,
          fbPublishMode: res.mode,
          scheduledAtMs: res.mode === 'fb_scheduled' ? res.scheduledAtMs : 0,
          publishedAtMs: res.mode === 'immediate' ? Date.now() : 0,
          lastError: res.firstCommentError || '',
        });
      }

      const mediaLabel = res.hasVideo
        ? ' (kèm Video Reels HD)'
        : res.hasPhoto
          ? ' (kèm ảnh Poster chuyên nghiệp)'
          : '';
      if (res.mode === 'fb_scheduled') {
        notify(
          'success',
          `Đã hẹn giờ đăng tự động${mediaLabel} trực tiếp trên Fanpage Facebook (${formatViDateTime(res.scheduledAtMs)})${scheduleAutoAdjustedNote}! Facebook sẽ tự đăng đúng giờ ngay cả khi tắt máy.`
        );
      } else if (res.firstCommentPosted) {
        notify(
          'success',
          `Đã đăng thẳng lên Fanpage Facebook${mediaLabel} và tự động thêm Bình luận #1 gắn link thành công!`
        );
      } else if (res.firstCommentError) {
        notify(
          'info',
          `Đã đăng bài lên Fanpage${mediaLabel} thành công (ID: ${res.fbPostId}), nhưng chưa tự thêm được bình luận #1: ${res.firstCommentError}`
        );
      } else {
        notify('success', `Đã đăng thẳng lên Fanpage Facebook${mediaLabel} thành công (ID: ${res.fbPostId})!`);
      }
    } catch (err: any) {
      notify('error', String(err?.message || 'Đăng bài lên Fanpage thất bại.'));
    } finally {
      setIsPublishingFb(false);
    }
  };

  const handleRequestBrowserNotify = async () => {
    try {
      if (typeof Notification === 'undefined') {
        notify('info', 'Trình duyệt hiện tại chưa bật thông báo ngoài màn hình — bạn vẫn sẽ thấy thẻ báo đỏ ngay trên giao diện PE SmartPlan.');
        return;
      }
      const perm = await Notification.requestPermission();
      const ok = perm === 'granted';
      setBrowserNotifyGranted(ok);
      if (ok) {
        new Notification('PE SmartPlan · Đã bật nhắc Admin duyệt bài', {
          body: 'Hệ thống sẽ nhắc bạn mỗi khi có bài truyền thông mới chờ duyệt trước khung giờ vàng giáo viên.',
        });
        notify('success', 'Đã bật thông báo nhắc Admin duyệt bài trên trình duyệt!');
      } else {
        notify('info', 'Bạn chưa cấp quyền thông báo trình duyệt — hệ thống vẫn hiển thị chuông nhắc ngay trên thanh công cụ Admin.');
      }
    } catch {
      notify('info', 'Khung xem trước không hỗ trợ thông báo hệ điều hành — bạn vẫn thấy chuông nhắc ngay trên giao diện Admin.');
    }
  };

  const handleSendCurrentPostToApprovalQueue = async () => {
    if (!fanpageContent.trim()) {
      notify('error', 'Hãy tạo hoặc nhập nội dung bài viết trước khi đưa vào Hàng chờ Admin duyệt.');
      return;
    }
    const parsedMs = new Date(scheduleDatetime).getTime();
    let safeScheduledMs = parsedMs;
    let adjustedNote = '';
    if (isInternationalScheduleMode && Number.isFinite(parsedMs) && parsedMs > Date.now() + 11 * 60 * 1000) {
      safeScheduledMs = parsedMs;
    } else {
      const occupiedForQueue = posts
        .filter((p) => (p.status === 'scheduled' || p.status === 'pending_approval') && p.scheduledAtMs > 0 && p.id !== editingPostId)
        .map((p) => p.scheduledAtMs);
      const picked = pickNextAvailableTeacherGoldenSlot(occupiedForQueue, Number.isFinite(parsedMs) ? parsedMs : undefined, {
        minGapHours: 18,
        enforceGoldenWindow: true,
      });
      safeScheduledMs = picked.timestampMs;
      if (picked.adjusted) adjustedNote = ` (${picked.reason})`;
      setScheduleDatetime(toDatetimeLocalValue(safeScheduledMs));
    }

    const saved = await handleSavePostToLibrary({
      status: 'pending_approval',
      scheduledAtMs: safeScheduledMs,
    });
    if (saved) {
      setCalendarFilter('pending_approval');
      setActiveTab('calendar');
      notify(
        'success',
        `Đã đưa bài "${saved.title}" vào Hàng chờ duyệt cho khung giờ ${formatViDateTime(safeScheduledMs)}${adjustedNote}. Hãy kiểm tra và bấm Duyệt để lên lịch tự động trên Facebook!`
      );
    }
  };

  const handleAutoGenerateWeeklyPlan = async () => {
    setIsAutoPlanning(true);
    setStatusMessage(null);
    try {
      const existingOccupied = posts
        .filter((p) => (p.status === 'scheduled' || p.status === 'pending_approval') && p.scheduledAtMs > 0)
        .map((p) => p.scheduledAtMs);
      const safeLink = sanitizeAttachLink(attachLink) || 'https://giaoan2018.vercel.app';

      let items: Array<{
        title: string;
        topic: string;
        educationLevel: MarketingEducationLevel;
        week: number;
        keywords: string[];
        hashtags: string[];
        fanpageContent: string;
        firstCommentCta: string;
        groupVariants: string[];
        attachLink: string;
        scheduledAtMs?: number;
      }> = [];
      let usedLibraryFallback = false;

      try {
        items = await generateAutoWeeklyPlanWithAI(
          {
            count: autoPlanCount,
            educationLevel,
            week,
            attachLink: safeLink,
            occupiedTimestampsMs: existingOccupied,
          },
          authToken
        );
      } catch {
        // Resilient fallback: build a multi-topic golden-hour schedule from the curated 51-post library
        usedLibraryFallback = true;
        const existingTitles = new Set(posts.map((p) => p.title.trim().toLowerCase()));
        const unused = MARKETING_POST_LIBRARY.filter(
          (lp) => !existingTitles.has(lp.title.trim().toLowerCase())
        );
        const pool = unused.length >= autoPlanCount ? unused : [...MARKETING_POST_LIBRARY];

        const pickedLibPosts: typeof MARKETING_POST_LIBRARY = [];
        const usedCats = new Set<string>();
        // Pass 1: maximize topic diversity (1 post per distinct category)
        for (const lp of pool) {
          if (pickedLibPosts.length >= autoPlanCount) break;
          if (!usedCats.has(lp.category)) {
            usedCats.add(lp.category);
            pickedLibPosts.push(lp);
          }
        }
        // Pass 2: fill any remaining slots
        for (const lp of pool) {
          if (pickedLibPosts.length >= autoPlanCount) break;
          if (!pickedLibPosts.some((x) => x.id === lp.id)) {
            pickedLibPosts.push(lp);
          }
        }

        items = pickedLibPosts.map((lp) => {
          const catMeta = getCategoryMetaById(lp.category);
          return {
            title: lp.title,
            topic: `[${catMeta.shortLabel}] ${lp.title}`,
            educationLevel,
            week,
            keywords: [catMeta.shortLabel, 'PE SmartPlan', 'GDTC'],
            hashtags: lp.hashtags,
            fanpageContent: formatLibraryPostForCopy(lp, safeLink, false, true),
            firstCommentCta: lp.firstComment || `${lp.ctaText}\n${safeLink}`,
            groupVariants: [],
            attachLink: safeLink,
          };
        });
      }

      const reservedTracker = [...existingOccupied];
      const savedList: AdminMarketingPost[] = [];
      for (const item of items) {
        const picked = pickNextAvailableTeacherGoldenSlot(reservedTracker, item.scheduledAtMs, {
          minGapHours: 18,
          enforceGoldenWindow: true,
        });
        reservedTracker.push(picked.timestampMs);

        const docId = makeSafeDocId('mkt');
        const { post: saved } = await saveAdminMarketingPost(
          {
            id: docId,
            title: item.title,
            topic: item.topic,
            educationLevel: item.educationLevel,
            week: item.week,
            targetChannel: 'both',
            keywords: item.keywords,
            hashtags: item.hashtags,
            fanpageContent: item.fanpageContent,
            firstCommentCta: item.firstCommentCta,
            groupVariants: item.groupVariants,
            attachLink: item.attachLink,
            scheduledAtMs: picked.timestampMs,
            status: 'pending_approval',
            fbPostId: '',
            fbPublishMode: 'none',
            publishedAtMs: 0,
            lastError: '',
            postedGroupIds: [],
          },
          false
        );
        savedList.push(saved);
      }

      setPosts((prev) => [...savedList, ...prev]);
      setCalendarFilter('pending_approval');
      setActiveTab('calendar');

      if (browserNotifyGranted && typeof Notification !== 'undefined') {
        try {
          new Notification(`PE SmartPlan: Có ${savedList.length} bài mới chờ Admin duyệt!`, {
            body: `Đã tự động xếp lịch đa chủ đề cách nhau 1 ngày/bài vào khung giờ vàng giáo viên. Mở ứng dụng để duyệt trước khi đăng tự động.`,
          });
        } catch {}
      }

      notify(
        'success',
        usedLibraryFallback
          ? `Đã tự động xếp lịch ${savedList.length} bài đa chủ đề từ Thư viện mẫu chuẩn (kèm ảnh minh họa sẵn, giãn cách 18–24h đúng khung giờ vàng 06:45 / 11:50 / 20:00) vào Hàng chờ Admin duyệt!`
          : `AI đã tự động soạn & xếp lịch ${savedList.length} bài ngắn gọn đa chủ đề, mỗi bài cách nhau ít nhất 18–24 giờ đúng khung giờ vàng giáo viên (06:45 / 11:50 / 20:00) — tất cả đang CHỜ ADMIN DUYỆT!`
      );
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể tự động lập lịch chiến dịch.'));
    } finally {
      setIsAutoPlanning(false);
    }
  };

  const handleUpdatePendingPostSchedule = async (post: AdminMarketingPost, newScheduledMs: number) => {
    if (!Number.isFinite(newScheduledMs) || newScheduledMs < Date.now() + 11 * 60 * 1000) {
      notify('error', 'Giờ hẹn đăng phải cách thời điểm hiện tại ít nhất 11 phút.');
      return;
    }
    try {
      const { post: saved } = await saveAdminMarketingPost(
        {
          ...post,
          scheduledAtMs: newScheduledMs,
        },
        true
      );
      setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      if (showToast) showToast(`Đã đổi khung giờ bài "${saved.title}" sang ${formatViDateTime(newScheduledMs)}`);
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể cập nhật giờ hẹn đăng.'));
    }
  };

  const handleApproveAndSchedulePost = async (
    post: AdminMarketingPost,
    silent = false,
    extraReservedMs: number[] = []
  ): Promise<{ ok: boolean; scheduledAtMs?: number }> => {
    if (!hasAnyFbCredsReady) {
      notify('error', 'Chưa kết nối Fanpage Facebook. Vui lòng mở tab "Kết nối Fanpage (0đ)" trước khi duyệt hẹn giờ.');
      setActiveTab('connect');
      return { ok: false };
    }

    // Enforce Vietnam (UTC+7) teacher golden window & >= 4h spacing (supports 3 shifts/day: 06:45 / 11:50 / 20:00)
    const occupiedMs = [
      ...posts
        .filter((p) => p.status === 'scheduled' && p.scheduledAtMs > 0 && p.id !== post.id)
        .map((p) => p.scheduledAtMs),
      ...extraReservedMs,
    ];
    const slotPick = pickNextAvailableTeacherGoldenSlot(occupiedMs, post.scheduledAtMs, {
      minGapHours: 4,
      enforceGoldenWindow: true,
    });
    const targetMs = slotPick.timestampMs;

    setApprovingPostId(post.id);
    try {
      if ((!authToken || authToken.startsWith('local_')) && !isFirebaseAdminUser(auth.currentUser)) {
        const fbUser = await signInFirebaseAdminPopup();
        if (isFirebaseAdminUser(fbUser)) {
          setCloudConnected(true);
        }
      }
      const base = post.fanpageContent.trim();
      const tags = post.hashtags.length > 0 ? `\n\n${post.hashtags.join(' ')}` : '';
      const message = (post.hashtags.length > 0 && base.includes(post.hashtags[0]) ? base : `${base}${tags}`).slice(
        0,
        7800
      );

      // Prefer bespoke editorial illustration if this post comes from the curated library; otherwise generate AI story Poster
      let autoPosterDataUrl = '';
      const matchedLibPost = MARKETING_POST_LIBRARY.find(
        (lp) => lp.title.trim() === post.title.trim() && Boolean(lp.illustrationUrl)
      );
      if (matchedLibPost?.illustrationUrl) {
        try {
          autoPosterDataUrl = await illustrationUrlToDataUrl(matchedLibPost.illustrationUrl);
        } catch {}
      }

      if (!autoPosterDataUrl) {
        try {
          const inferredGoal = inferPostPillarGoal(post);
        let posterConfig = derivePosterDraftFromContent({
          title: post.title,
          topic: post.topic,
          fanpageContent: post.fanpageContent,
          week: post.week,
          educationLevel: post.educationLevel,
          goal: inferredGoal,
        });

        try {
          const analyzed = await analyzePostAndBuildPosterWithAI(
            {
              title: post.title,
              topic: post.topic,
              fanpageContent: post.fanpageContent,
              goal: inferredGoal,
              educationLevel: post.educationLevel,
              week: post.week,
            },
            authToken
          );
          const aiPoster = analyzed?.poster;
          // Guard: never let a pure teacher story get turned into an app_showcase poster
          if (aiPoster && !(PURE_STORY_GOALS.has(inferredGoal) && aiPoster.layoutStyle === 'app_showcase')) {
            posterConfig = {
              layoutStyle: (aiPoster.layoutStyle || posterConfig.layoutStyle) as PosterLayoutStyleId,
              badge: aiPoster.badge || posterConfig.badge,
              headline: aiPoster.headline || posterConfig.headline,
              subheadline: aiPoster.subheadline || posterConfig.subheadline,
              highlights: aiPoster.highlights?.length ? aiPoster.highlights : posterConfig.highlights,
              cta: aiPoster.cta || posterConfig.cta,
              theme: (aiPoster.theme || posterConfig.theme) as PosterThemeId,
              visualMotif: (aiPoster.visualMotif || posterConfig.visualMotif) as PosterMotifId,
            };
          }
        } catch {
          // Graceful fallback to improved pillar-aware heuristic posterConfig
        }

          autoPosterDataUrl = await renderMarketingPosterDataUrl({
            ...posterConfig,
            aspectRatio: '4:5',
            brandName: 'PE SMARTPLAN 2.0',
            websiteLabel: post.attachLink || 'giaoan2018.vercel.app',
          });
        } catch {}
      }

      const res = await publishToFacebookFanpage(
        {
          pageId: sessionPageId.trim() || undefined,
          pageAccessToken: sessionPageToken.trim() || undefined,
          message,
          scheduledAtMs: targetMs,
          imageBase64: autoPosterDataUrl || undefined,
        },
        authToken
      );

      const finalScheduledMs = res.scheduledAtMs || targetMs;
      const { post: saved } = await saveAdminMarketingPost(
        {
          ...post,
          status: 'scheduled',
          scheduledAtMs: finalScheduledMs,
          fbPostId: res.fbPostId,
          fbPublishMode: 'fb_scheduled',
          lastError: '',
        },
        true
      );
      setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      if (!silent) {
        notify(
          'success',
          `Admin đã duyệt & hẹn giờ tự động${res.hasPhoto ? ' (kèm ảnh đúng câu chuyện)' : ''} cho bài "${saved.title}" vào khung giờ vàng ${formatViDateTime(saved.scheduledAtMs)}${slotPick.adjusted ? ` (${slotPick.reason})` : ''}!`
        );
      }
      return { ok: true, scheduledAtMs: finalScheduledMs };
    } catch (err: any) {
      if (!silent) {
        notify('error', `Không thể duyệt hẹn giờ bài "${post.title}": ${String(err?.message || '')}`);
      }
      return { ok: false };
    } finally {
      setApprovingPostId(null);
    }
  };

  const handleApproveAllPendingPosts = async () => {
    if (pendingApprovalPosts.length === 0) return;
    if (!hasAnyFbCredsReady) {
      notify('error', 'Vui lòng kết nối Fanpage ở tab "Kết nối Fanpage (0đ)" trước khi duyệt hàng loạt.');
      setActiveTab('connect');
      return;
    }
    let okCount = 0;
    const list = [...pendingApprovalPosts];
    const batchReservedMs: number[] = [];
    for (let i = 0; i < list.length; i++) {
      setBatchApprovalProgress(`Đang phân tích câu chuyện, dựng ảnh phù hợp & hẹn khung giờ vàng bài ${i + 1}/${list.length}...`);
      const res = await handleApproveAndSchedulePost(list[i], true, batchReservedMs);
      if (res.ok) {
        okCount += 1;
        if (res.scheduledAtMs) batchReservedMs.push(res.scheduledAtMs);
      }
    }
    setBatchApprovalProgress('');
    if (okCount === list.length) {
      notify(
        'success',
        `Đã duyệt & hẹn giờ tự động thành công cả ${okCount} bài (kèm ảnh phân tích đúng câu chuyện, giãn cách ít nhất 18–24 giờ đúng khung giờ vàng giáo viên) lên Fanpage Facebook!`
      );
    } else {
      notify(
        'info',
        `Đã duyệt & hẹn giờ thành công ${okCount}/${list.length} bài. Vui lòng kiểm tra lại kết nối Fanpage hoặc giờ hẹn của các bài còn lại.`
      );
    }
  };

  const handleAnalyzePostAndBuildPoster = async (scrollToPoster = false) => {
    const contentToAnalyze = fanpageContent.trim();
    if (!contentToAnalyze && !title.trim() && !topic.trim()) {
      notify('error', 'Vui lòng tạo hoặc nhập nội dung bài viết trước khi phân tích tạo ảnh.');
      return;
    }
    setIsAnalyzingPoster(true);
    setStatusMessage(null);
    try {
      const analyzed = await analyzePostAndBuildPosterWithAI(
        {
          title: title.trim(),
          topic: topic.trim(),
          fanpageContent: contentToAnalyze,
          goal,
          educationLevel,
          week,
        },
        authToken
      );
      const fallback = derivePosterDraftFromContent({
        title: title.trim(),
        topic: topic.trim(),
        fanpageContent: contentToAnalyze,
        week,
        educationLevel,
        goal,
      });
      const resolvedStyle = analyzed.poster.layoutStyle || fallback.layoutStyle;
      setPosterConfig((prev) => ({
        ...prev,
        layoutStyle: resolvedStyle,
        badge: analyzed.poster.badge || fallback.badge,
        headline: analyzed.poster.headline || fallback.headline,
        subheadline: analyzed.poster.subheadline || fallback.subheadline,
        highlights: analyzed.poster.highlights.length > 0 ? analyzed.poster.highlights : fallback.highlights,
        cta: analyzed.poster.cta || fallback.cta,
        theme: analyzed.poster.theme || fallback.theme,
        visualMotif: analyzed.poster.visualMotif || fallback.visualMotif,
        customImageDataUrl: '',
      }));
      setPosterAnalysisNote(analyzed.analysisSummary);
      setPosterNeedsAnalysis(false);
      setAttachPosterToFb(true);
      setMediaStudioMode('poster');
      notify(
        'success',
        `AI đã phân tích bài viết và tạo bố cục theo phong cách "${POSTER_LAYOUT_STYLE_META[resolvedStyle].label}"!`
      );
      if (scrollToPoster && posterStudioRef.current) {
        posterStudioRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể phân tích bài viết để tạo ảnh lúc này.'));
    } finally {
      setIsAnalyzingPoster(false);
    }
  };

  const handleGenerateFreshPosterArt = async (forceNewVariation = false, scrollToPoster = false) => {
    const contentToAnalyze = fanpageContent.trim();
    if (!contentToAnalyze && !title.trim() && !topic.trim()) {
      notify('error', 'Vui lòng nhập hoặc chọn bài viết trước khi yêu cầu AI vẽ minh họa Poster mới.');
      return;
    }
    const nextSeed = forceNewVariation
      ? artVariationCounter + Math.floor(Math.random() * 900) + 7
      : artVariationCounter + 1;
    setArtVariationCounter(nextSeed);
    setIsGeneratingPosterArt(true);
    setStatusMessage(null);
    setMediaStudioMode('poster');
    if (scrollToPoster && posterStudioRef.current) {
      posterStudioRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    try {
      const generated = await generateFreshPosterArtWithAI(
        {
          title: title.trim(),
          topic: topic.trim(),
          fanpageContent: contentToAnalyze,
          goal,
          educationLevel,
          artStyle: selectedArtStyle,
          layoutStyle: 'auto',
          aspectRatio: posterConfig.aspectRatio,
          variationSeed: nextSeed,
          customArtNote: customArtNote.trim() || undefined,
        },
        authToken
      );

      setPosterConfig((prev) => ({
        ...prev,
        layoutStyle: generated.poster.layoutStyle,
        theme: generated.poster.theme,
        badge: generated.poster.badge || prev.badge,
        headline: generated.poster.headline || prev.headline,
        subheadline: generated.poster.subheadline || prev.subheadline,
        highlights: generated.poster.highlights.length > 0 ? generated.poster.highlights : prev.highlights,
        cta: generated.poster.cta || prev.cta,
        customImageDataUrl: generated.imageDataUrl,
      }));
      setPosterAnalysisNote(`[${generated.artStyleLabel}] ${generated.artConceptVi}`);
      setPosterNeedsAnalysis(false);
      setAttachPosterToFb(true);

      const updatedGallery = await saveMarketingArtworkToGallery({
        title: title.trim() || topic.trim() || 'Minh họa Poster AI',
        artStyle: generated.artStyle,
        artStyleLabel: generated.artStyleLabel,
        artConceptVi: generated.artConceptVi,
        imageDataUrl: generated.imageDataUrl,
      });
      setAiArtGallery(updatedGallery);

      notify(
        'success',
        `AI đã vẽ xong minh họa độc bản mới (${generated.artStyleLabel}) và dựng Poster hoàn chỉnh!`
      );
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể vẽ minh họa AI mới lúc này.'));
    } finally {
      setIsGeneratingPosterArt(false);
    }
  };

  const handleApplyLibraryImageToPoster = async (imageUrl: string, label: string) => {
    const safeDataUrl = await resolveLibraryImageToDataUrl(imageUrl);
    if (!safeDataUrl) return;
    const matchedLibItem = allPosterLibraryImages.find((item) => item.imageUrl === imageUrl);
    appliedLibraryImageRef.current = matchedLibItem
      ? {
          id: matchedLibItem.id,
          imageUrl: matchedLibItem.imageUrl,
          source: matchedLibItem.source,
        }
      : null;
    setPosterConfig((prev) => ({
      ...prev,
      customImageDataUrl: safeDataUrl,
      layoutStyle: prev.layoutStyle === 'app_showcase' ? 'story_editorial' : prev.layoutStyle,
    }));
    setPosterNeedsAnalysis(false);
    setPosterAnalysisNote(`Đang dùng ảnh từ thư viện: "${label}" kết hợp bố cục Poster chuyên nghiệp.`);
    setAttachPosterToFb(true);
    if (showToast) showToast(`Đã lồng ảnh "${label}" vào Poster!`);
  };

  const handleClearCurrentPosterImage = () => {
    appliedLibraryImageRef.current = null;
    setPosterConfig((prev) => ({
      ...prev,
      customImageDataUrl: '',
    }));
    setPosterAnalysisNote('Đã gỡ ảnh đính kèm khỏi Poster hiện tại.');
    if (showToast) showToast('Đã gỡ ảnh khỏi Poster bài đăng!');
  };

  const handleRemoveLibraryImage = async (item: AppLibraryImageOption) => {
    const nextPrefs = await removePosterLibraryImages([item]);
    setRemovedLibraryPrefs(nextPrefs);
    const active = appliedLibraryImageRef.current;
    if (
      (active && (active.id === item.id || active.imageUrl === item.imageUrl)) ||
      posterConfig.customImageDataUrl === item.imageUrl
    ) {
      appliedLibraryImageRef.current = null;
      setPosterConfig((prev) => ({ ...prev, customImageDataUrl: '' }));
    }
    if (showToast) {
      showToast(`Đã gỡ ảnh "${item.title}" khỏi Kho Ảnh Bài Đăng (ảnh gốc thư viện giáo viên vẫn giữ nguyên).`);
    }
  };

  const handleRemoveMultipleLibraryImages = async (items: AppLibraryImageOption[]) => {
    if (!items.length) return;
    const nextPrefs = await removePosterLibraryImages(items);
    setRemovedLibraryPrefs(nextPrefs);
    const removedIds = new Set(items.map((it) => it.id));
    const removedUrls = new Set(items.map((it) => it.imageUrl));
    const active = appliedLibraryImageRef.current;
    if (
      (active && (removedIds.has(active.id) || removedUrls.has(active.imageUrl))) ||
      removedUrls.has(posterConfig.customImageDataUrl || '')
    ) {
      appliedLibraryImageRef.current = null;
      setPosterConfig((prev) => ({ ...prev, customImageDataUrl: '' }));
    }
    notify(
      'success',
      `Đã gỡ ${items.length} ảnh không phù hợp khỏi Kho Ảnh Bài Đăng (có thể bấm Khôi phục bất cứ lúc nào).`
    );
  };

  const handleRemoveLibraryImageSet = async (group: 'sgk_library' | 'hoc_lieu_ai' | 'all') => {
    const nextPrefs = await removePosterLibrarySourceGroup(group, combinedPosterLibraryImages);
    setRemovedLibraryPrefs(nextPrefs);
    const active = appliedLibraryImageRef.current;
    if (
      active &&
      (group === 'all' || active.source === group)
    ) {
      appliedLibraryImageRef.current = null;
      setPosterConfig((prev) => ({ ...prev, customImageDataUrl: '' }));
    }
    const label =
      group === 'sgk_library'
        ? 'toàn bộ bộ ảnh SGK GDTC'
        : group === 'hoc_lieu_ai'
          ? 'toàn bộ bộ ảnh Học liệu AI'
          : 'toàn bộ Kho Ảnh Thư Viện bài đăng';
    notify(
      'success',
      `Admin đã gỡ ${label} khỏi Phòng Truyền Thông (dữ liệu thư viện gốc của giáo viên vẫn an toàn).`
    );
  };

  const handleRestoreRemovedLibraryImages = async () => {
    const nextPrefs = await restoreRemovedPosterLibraryImages();
    setRemovedLibraryPrefs(nextPrefs);
    notify('success', 'Đã khôi phục lại toàn bộ ảnh đã gỡ vào Kho Ảnh Thư Viện!');
  };

  const handleDeleteGalleryArtwork = async (id: string) => {
    const target = aiArtGallery.find((art) => art.id === id);
    const next = await deleteMarketingArtworkFromGallery(id);
    setAiArtGallery(next);
    if (target && posterConfig.customImageDataUrl === target.imageDataUrl) {
      appliedLibraryImageRef.current = null;
      setPosterConfig((prev) => ({ ...prev, customImageDataUrl: '' }));
    }
    if (showToast) showToast('Đã xóa tranh AI khỏi thư viện bài đăng.');
  };

  const handleDownloadPosterPng = () => {
    if (!posterPreviewUrl) return;
    const link = document.createElement('a');
    link.href = posterPreviewUrl;
    const slug = (title || topic || 'pe-smartplan-poster')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42);
    link.download = `poster-${slug || 'smartplan'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (showToast) showToast('Đã tải ảnh Poster chất lượng cao về máy!');
  };

  const handleUploadCustomPosterImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      notify('error', 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Ảnh tải lên tối đa 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        appliedLibraryImageRef.current = null;
        setPosterConfig((prev) => ({ ...prev, customImageDataUrl: result }));
        notify('success', 'Đã lồng ảnh thực tế vào khung Poster!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRenderMarketingVideo = async (overrideConfig?: MarketingVideoConfig) => {
    const cfg = overrideConfig || videoConfig;
    if (videoAbortRef.current) {
      videoAbortRef.current.abort();
    }
    const controller = new AbortController();
    videoAbortRef.current = controller;
    setIsRenderingVideo(true);
    setVideoRenderProgress(3);
    setVideoRenderLabel('Đang chuẩn bị khung hình HD & nhạc nền 0đ...');
    try {
      const result = await renderMarketingVideoBlob(
        cfg,
        (pct, label) => {
          setVideoRenderProgress(pct);
          setVideoRenderLabel(label);
        },
        controller.signal
      );
      if (renderedVideoUrlRef.current) {
        URL.revokeObjectURL(renderedVideoUrlRef.current);
      }
      renderedVideoUrlRef.current = result.objectUrl;
      setRenderedVideo(result);
      setAttachVideoToFb(true);
      const sizeMb = (result.sizeBytes / (1024 * 1024)).toFixed(1);
      notify(
        'success',
        `Đã xuất xong Video HD (${result.durationSec.toFixed(1)}s · ${sizeMb}MB · .${result.fileExt})! Bạn có thể xem trước, tải về hoặc đăng thẳng lên Fanpage.`
      );
    } catch (err: any) {
      if (!controller.signal.aborted) {
        notify('error', String(err?.message || 'Không thể xuất Video lúc này.'));
      }
    } finally {
      if (videoAbortRef.current === controller) {
        videoAbortRef.current = null;
      }
      setIsRenderingVideo(false);
    }
  };

  const handleCancelVideoRender = () => {
    if (videoAbortRef.current) {
      videoAbortRef.current.abort();
      videoAbortRef.current = null;
      setIsRenderingVideo(false);
      setVideoRenderProgress(0);
      setVideoRenderLabel('');
      notify('info', 'Đã hủy quá trình xuất video.');
    }
  };

  const handleAnalyzePostForVideo = async (autoRender = false, scrollToStudio = true) => {
    const contentToAnalyze = fanpageContent.trim() || topic.trim() || title.trim();
    if (!contentToAnalyze) {
      notify('error', 'Hãy tạo hoặc nhập nội dung bài viết trước khi đạo diễn kịch bản Video.');
      return;
    }
    setMediaStudioMode('video');
    if (scrollToStudio && posterStudioRef.current) {
      posterStudioRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    setIsAnalyzingVideo(true);
    setStatusMessage(null);
    try {
      const analyzed = await analyzePostAndBuildVideoStoryboardWithAI(
        {
          title: title.trim(),
          topic: topic.trim(),
          fanpageContent: contentToAnalyze,
          goal,
          educationLevel,
          week,
        },
        authToken
      );
      const nextConfig: MarketingVideoConfig = {
        aspectRatio: videoConfig.aspectRatio,
        musicMood: analyzed.musicMood,
        accentTheme: analyzed.accentTheme,
        footerLabel: analyzed.footerLabel,
        scenes: analyzed.scenes,
      };
      setVideoConfig(nextConfig);
      setVideoAnalysisNote(analyzed.analysisSummary);
      if (renderedVideoUrlRef.current) {
        URL.revokeObjectURL(renderedVideoUrlRef.current);
        renderedVideoUrlRef.current = '';
      }
      setRenderedVideo(null);
      setAttachVideoToFb(false);
      if (autoRender) {
        setIsAnalyzingVideo(false);
        await handleRenderMarketingVideo(nextConfig);
        return;
      }
      notify(
        'success',
        'AI đã đạo diễn xong kịch bản Video 4 cảnh khớp nội dung bài viết! Bạn có thể chỉnh lại chữ/ảnh từng cảnh hoặc bấm "Xuất Video HD (0đ)" ngay.'
      );
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể đạo diễn kịch bản Video lúc này.'));
    } finally {
      setIsAnalyzingVideo(false);
    }
  };

  const handleDownloadRenderedVideo = () => {
    if (!renderedVideo) return;
    const link = document.createElement('a');
    link.href = renderedVideo.objectUrl;
    const slug = (title || topic || 'pe-smartplan-reels')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42);
    link.download = `video-${slug || 'smartplan'}.${renderedVideo.fileExt}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (showToast) showToast(`Đã tải tệp Video (.${renderedVideo.fileExt}) về máy!`);
  };

  const handleUploadCustomScenePhoto = (sceneIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      notify('error', 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Ảnh tải lên tối đa 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setVideoConfig((prev) => ({
          ...prev,
          scenes: prev.scenes.map((sc, i) => (i === sceneIdx ? { ...sc, customImageDataUrl: result } : sc)),
        }));
        notify('success', `Đã gắn ảnh thực tế của trường vào Phân cảnh ${sceneIdx + 1}!`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadPostIntoComposer = (post: AdminMarketingPost) => {
    setEditingPostId(post.id);
    setTitle(post.title);
    setTopic(post.topic);
    setEducationLevel(post.educationLevel);
    setWeek(post.week);
    setKeywords(post.keywords);
    setHashtags(post.hashtags);
    setFanpageContent(post.fanpageContent);
    setFirstCommentCta(post.firstCommentCta);
    setGroupVariants(post.groupVariants);
    setAttachLink(post.attachLink || 'https://giaoan2018.vercel.app');
    setActiveVariantIdx(0);
    const derived = derivePosterDraftFromContent({
      title: post.title,
      topic: post.topic,
      fanpageContent: post.fanpageContent,
      week: post.week,
      educationLevel: post.educationLevel,
    });
    setPosterConfig((prev) => ({ ...prev, ...derived, customImageDataUrl: '' }));
    setPosterNeedsAnalysis(true);
    setPosterAnalysisNote('');
    setVideoConfig((prev) => ({
      ...deriveVideoStoryboardFromContent({
        title: post.title,
        topic: post.topic,
        fanpageContent: post.fanpageContent,
      }),
      aspectRatio: prev.aspectRatio,
    }));
    setVideoAnalysisNote('');
    if (post.scheduledAtMs > Date.now() + 15 * 60 * 1000) {
      setScheduleDatetime(toDatetimeLocalValue(post.scheduledAtMs));
    }
    setActiveTab('composer');
  };

  const handleLoadLibraryPostIntoComposer = (
    libPost: MarketingLibraryPost,
    ctaLink: string,
    scheduledAtMs?: number
  ) => {
    const displayTitle = getDisplayLibraryTitle(libPost, 'bilingual_short');
    const displayFirstComment = getDisplayLibraryFirstComment(libPost, ctaLink, 'bilingual_short');
    const fullText = formatLibraryPostForCopy(libPost, ctaLink, false, false, 'bilingual_short');
    setEditingPostId(null);
    setTitle(displayTitle);
    setTopic(displayTitle);
    setEducationLevel('all');
    setKeywords([]);
    setHashtags(['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#GDTC']);
    setFanpageContent(fullText);
    setFirstCommentCta(displayFirstComment);
    setGroupVariants([]);
    setAttachLink(ctaLink);
    setIncludeLinkInPost(true);
    if (scheduledAtMs && scheduledAtMs > 0) {
      setScheduleDatetime(toDatetimeLocalValue(scheduledAtMs));
    }
    setActiveVariantIdx(0);
    const derived = derivePosterDraftFromContent({
      title: libPost.title,
      topic: libPost.title,
      fanpageContent: fullText,
      week,
      educationLevel: 'all',
    });
    setPosterConfig((prev) => ({
      ...prev,
      ...derived,
      customImageDataUrl: '',
    }));
    setPosterNeedsAnalysis(true);
    setPosterAnalysisNote('');
    setVideoConfig((prev) => ({
      ...deriveVideoStoryboardFromContent({
        title: libPost.title,
        topic: libPost.title,
        fanpageContent: fullText,
      }),
      aspectRatio: prev.aspectRatio,
    }));
    setVideoAnalysisNote('');
    setActiveTab('composer');
    notify(
      'success',
      `Đã nạp bài "${libPost.title}" vào Trình soạn — bấm "Vẽ Minh Họa Mới & Dựng Poster" để AI tạo tranh độc bản cho bài này!`
    );
  };

  const handleLoadIdeaIntoComposer = (idea: MarketingIdeaCard) => {
    const ctaLink = attachLink || 'https://pe-smart-planner.vercel.app/';
    setEditingPostId(null);
    setTitle(idea.title);
    setTopic(idea.angleLabel ? `${idea.angleLabel}: ${idea.title}` : idea.title);
    setEducationLevel('all');
    setKeywords([]);
    setHashtags(
      idea.hashtags.length > 0
        ? idea.hashtags
        : ['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#GDTC']
    );
    setFanpageContent(idea.draftBilingual);
    setFirstCommentCta(
      idea.firstCommentCta ||
        `Try it free: ${ctaLink}\n🇻🇳 Trải nghiệm miễn phí: ${ctaLink}`
    );
    setGroupVariants([]);
    setAttachLink(ctaLink);
    setIncludeLinkInPost(true);
    setActiveVariantIdx(0);
    const derived = derivePosterDraftFromContent({
      title: idea.title,
      topic: idea.title,
      fanpageContent: idea.draftBilingual,
      week,
      educationLevel: 'all',
    });
    setPosterConfig((prev) => ({
      ...prev,
      ...derived,
      customImageDataUrl: '',
    }));
    setPosterNeedsAnalysis(true);
    setPosterAnalysisNote('');
    setVideoConfig((prev) => ({
      ...deriveVideoStoryboardFromContent({
        title: idea.title,
        topic: idea.title,
        fanpageContent: idea.draftBilingual,
      }),
      aspectRatio: prev.aspectRatio,
    }));
    setVideoAnalysisNote('');
    setActiveTab('composer');
    notify(
      'success',
      `Đã nạp ý tưởng "${idea.title}" vào Trình soạn!${idea.visualIdea ? ` Gợi ý ảnh/clip: ${idea.visualIdea}` : ''}`
    );
  };

  const handleUseTutorialInComposer = async (
    item: TutorialMediaLibraryItem,
    preferDubbed: boolean
  ) => {
    const stepSummary =
      Array.isArray(item.steps) && item.steps.length > 0
        ? item.steps
            .slice(0, 5)
            .map((s, idx) => `✅ Bước ${idx + 1}: ${s.stepTitle}${s.actionDetail ? ` — ${s.actionDetail}` : ''}`)
            .join('\n')
        : '';

    const generatedPost =
      item.suggestedFacebookPost?.trim() ||
      [
        `⚡ ${item.title} — try it in seconds with PE SmartPlan 2.0!`,
        'Open, tap, and get ready-to-teach K–12 PE lessons & visuals without complex setup.',
        '',
        `🇻🇳 ${item.title} — thao tác 1 chạm, trải nghiệm ngay trên PE SmartPlan 2.0!`,
        '#PESmartPlan #PETeacher #PhysicalEducation #GDTC',
      ].join('\n');

    setEditingPostId(null);
    setTitle(item.title);
    setTopic(item.title);
    setEducationLevel('all');
    setFanpageContent(generatedPost);
    if (!firstCommentCta.trim()) {
      const targetUrl = sanitizeAttachLink(attachLink) || 'https://pe-smart-planner.vercel.app/';
      setFirstCommentCta(
        `👉 Try PE SmartPlan 2.0 free here: ${targetUrl}\n🇻🇳 Trải nghiệm miễn phí ngay tại: ${targetUrl}`
      );
    }

    if (item.mediaType === 'video') {
      const targetUrl = preferDubbed && item.dubbedVideoUrl ? item.dubbedVideoUrl : item.originalUrl;
      setAttachedTutorialVideo({
        itemId: item.id,
        title: item.title,
        videoUrl: targetUrl,
        durationSec: item.durationSec,
        hasVoiceover: Boolean(preferDubbed && item.dubbedVideoUrl && item.hasVoiceover),
      });
      setMediaStudioMode('video');
      setVideoEngineMode('tutorial_lib');
      setAttachVideoToFb(true);
      setActiveTab('composer');
      notify(
        'success',
        preferDubbed && item.dubbedVideoUrl
          ? `Đã đưa Video đã lồng tiếng AI "${item.title}" và bài giới thiệu sang Trình soạn Fanpage!`
          : `Đã đưa Video hướng dẫn "${item.title}" và bài giới thiệu sang Trình soạn Fanpage!`
      );
    } else {
      let dataUrl = '';
      try {
        dataUrl = await resolveLibraryImageToDataUrl(item.originalUrl);
      } catch {
        dataUrl = '';
      }
      const derived = derivePosterDraftFromContent({
        title: item.title,
        topic: item.title,
        fanpageContent: generatedPost,
        week,
        educationLevel: 'all',
      });
      setPosterConfig((prev) => ({
        ...prev,
        ...derived,
        headline: item.title.slice(0, 70),
        highlights:
          Array.isArray(item.suggestedHighlights) && item.suggestedHighlights.length >= 2
            ? item.suggestedHighlights.slice(0, 3)
            : derived.highlights,
        customImageDataUrl: dataUrl || prev.customImageDataUrl,
      }));
      setMediaStudioMode('poster');
      setAttachPosterToFb(true);
      setActiveTab('composer');
      notify(
        'success',
        `Đã đưa ảnh giao diện "${item.title}" vào Poster Studio & nạp sẵn bài giới thiệu tính năng!`
      );
    }
  };

  const handlePush30DaySlotsToApprovalQueue = async (
    slots: Marketing30DaySlot[],
    ctaLink: string
  ): Promise<Record<string, string>> => {
    const linkedMap: Record<string, string> = {};
    const savedBatch: AdminMarketingPost[] = [];
    for (const slot of slots) {
      const libPost = getLibraryPostById(slot.postId);
      if (!libPost) continue;
      const catMeta = getCategoryMetaById(slot.category);
      const docId = slot.linkedMarketingPostId || makeSafeDocId(`plan30_${slot.slotId}`);
      const isExisting = Boolean(
        slot.linkedMarketingPostId && posts.some((p) => p.id === slot.linkedMarketingPostId)
      );
      const fullContent = formatLibraryPostForCopy(libPost, ctaLink, false, true, 'bilingual_short');
      const displayTitle = getDisplayLibraryTitle(libPost, 'bilingual_short');
      const displayFirstComment = getDisplayLibraryFirstComment(libPost, ctaLink, 'bilingual_short');
      try {
        const { post: saved } = await saveAdminMarketingPost(
          {
            id: docId,
            title: displayTitle,
            topic: `Kế hoạch 30N · N${slot.dayIndex} (${slot.shiftLabel}) · ${catMeta.shortLabel}`,
            educationLevel: 'all',
            week,
            targetChannel: 'both',
            keywords: [catMeta.shortLabel, slot.shiftLabel, `Ngày ${slot.dayIndex}`],
            hashtags: ['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#GDTC'],
            fanpageContent: fullContent,
            firstCommentCta: displayFirstComment,
            groupVariants: [],
            attachLink: sanitizeAttachLink(ctaLink),
            scheduledAtMs: slot.scheduledAtMs,
            status: 'pending_approval',
            fbPostId: '',
            fbPublishMode: 'none',
            publishedAtMs: 0,
            lastError: '',
            postedGroupIds: [],
          },
          isExisting
        );
        linkedMap[slot.slotId] = saved.id;
        savedBatch.push(saved);
      } catch {}
    }

    if (savedBatch.length > 0) {
      setPosts((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        for (const item of savedBatch) map.set(item.id, item);
        return Array.from(map.values()).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      });
      notify(
        'success',
        `Đã đẩy ${savedBatch.length} bài từ Kế hoạch 30 Ngày vào Hàng chờ duyệt (Chờ Duyệt & Lịch)!`
      );
    }
    return linkedMap;
  };

  const handleApprove30DaySlotDirect = async (
    slot: Marketing30DaySlot,
    ctaLink: string
  ): Promise<{ ok: boolean; linkedPostId?: string; fbPostId?: string; scheduledAtMs?: number }> => {
    const libPost = getLibraryPostById(slot.postId);
    if (!libPost) {
      notify('error', 'Không tìm thấy bài mẫu trong thư viện.');
      return { ok: false };
    }
    const catMeta = getCategoryMetaById(slot.category);
    const docId = slot.linkedMarketingPostId || makeSafeDocId(`plan30_${slot.slotId}`);
    const isExisting = Boolean(
      slot.linkedMarketingPostId && posts.some((p) => p.id === slot.linkedMarketingPostId)
    );
    const fullContent = formatLibraryPostForCopy(libPost, ctaLink, false, true, 'bilingual_short');
    const displayTitle = getDisplayLibraryTitle(libPost, 'bilingual_short');
    const displayFirstComment = getDisplayLibraryFirstComment(libPost, ctaLink, 'bilingual_short');

    const { post: savedPending } = await saveAdminMarketingPost(
      {
        id: docId,
        title: displayTitle,
        topic: `Kế hoạch 30N · N${slot.dayIndex} (${slot.shiftLabel}) · ${catMeta.shortLabel}`,
        educationLevel: 'all',
        week,
        targetChannel: 'both',
        keywords: [catMeta.shortLabel, slot.shiftLabel, `Ngày ${slot.dayIndex}`],
        hashtags: ['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#GDTC'],
        fanpageContent: fullContent,
        firstCommentCta: displayFirstComment,
        groupVariants: [],
        attachLink: sanitizeAttachLink(ctaLink),
        scheduledAtMs: slot.scheduledAtMs,
        status: 'pending_approval',
        fbPostId: '',
        fbPublishMode: 'none',
        publishedAtMs: 0,
        lastError: '',
        postedGroupIds: [],
      },
      isExisting
    );

    setPosts((prev) => {
      const exists = prev.some((p) => p.id === savedPending.id);
      return exists
        ? prev.map((p) => (p.id === savedPending.id ? savedPending : p))
        : [savedPending, ...prev];
    });

    if (!hasAnyFbCredsReady) {
      notify(
        'info',
        `Đã lưu bài Ngày ${slot.dayIndex} (${slot.shiftLabel}) vào Hàng chờ duyệt. Kết nối Fanpage ở tab "Kết nối Fanpage (0đ)" để hẹn đăng tự động lên Facebook, hoặc bấm "Chép" để đăng thủ công!`
      );
      return { ok: true, linkedPostId: savedPending.id, scheduledAtMs: savedPending.scheduledAtMs };
    }

    const res = await handleApproveAndSchedulePost(savedPending, false);
    if (res.ok) {
      return {
        ok: true,
        linkedPostId: savedPending.id,
        fbPostId: 'scheduled',
        scheduledAtMs: res.scheduledAtMs || slot.scheduledAtMs,
      };
    }
    return { ok: false, linkedPostId: savedPending.id };
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deleteAdminMarketingPost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (editingPostId === postId) setEditingPostId(null);
      notify('info', 'Đã xóa bài viết khỏi kho.');
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể xóa bài viết.'));
    }
  };

  const handleAddTeacherGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = newGroupName.trim();
    const normalizedUrl = normalizeFacebookGroupUrl(newGroupUrl);
    if (!cleanedName) {
      notify('error', 'Vui lòng nhập tên Hội nhóm Giáo viên.');
      return;
    }
    if (!isValidFacebookGroupUrl(normalizedUrl)) {
      notify('error', 'Link nhóm phải đúng định dạng https://www.facebook.com/groups/...');
      return;
    }
    setIsSavingGroup(true);
    try {
      const docId = makeSafeDocId('grp');
      const { group: saved } = await saveAdminTeacherGroup(
        {
          id: docId,
          name: cleanedName,
          url: normalizedUrl,
          category: newGroupCategory,
          memberCountLabel: newGroupMembers.trim(),
          cooldownDays: Math.max(1, Math.min(60, Number(newGroupCooldown) || 5)),
          lastPostedAtMs: 0,
          postCount: 0,
          lastVariantIndex: 0,
          notes: newGroupNotes.trim(),
        },
        false
      );
      setGroups((prev) => [saved, ...prev]);
      setNewGroupName('');
      setNewGroupUrl('');
      setNewGroupMembers('');
      setNewGroupNotes('');
      setShowAddGroupForm(false);
      notify('success', `Đã thêm hội nhóm "${saved.name}" vào danh sách đăng 1 chạm.`);
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể lưu hội nhóm.'));
    } finally {
      setIsSavingGroup(false);
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    try {
      await deleteAdminTeacherGroup(groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      notify('info', 'Đã xóa hội nhóm khỏi danh sách.');
    } catch (err: any) {
      notify('error', String(err?.message || 'Không thể xóa hội nhóm.'));
    }
  };

  const getNextVariantForGroup = (group: AdminTeacherGroup, campaign: AdminMarketingPost | null) => {
    const variants = campaign?.groupVariants || [];
    if (variants.length === 0) {
      return { idx: 0, text: campaign?.fanpageContent || '' };
    }
    const nextIdx = group.postCount === 0 ? 0 : (group.lastVariantIndex + 1) % variants.length;
    return { idx: nextIdx, text: variants[nextIdx] || variants[0] };
  };

  const handleCopyAndMarkGroupShared = async (group: AdminTeacherGroup) => {
    const campaign = selectedCampaignForGroups;
    if (!campaign) {
      notify('error', 'Hãy tạo và lưu ít nhất 1 bộ nội dung ở tab "Tạo Bài AI" trước.');
      return;
    }
    const { idx, text } = getNextVariantForGroup(group, campaign);
    if (!text.trim()) {
      notify('error', 'Chiến dịch đang chọn chưa có nội dung cho hội nhóm.');
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      notify('info', 'Đã đánh dấu nhóm — hãy copy thủ công mẫu bài nếu trình duyệt chặn Clipboard.');
    }

    setCopiedKey(`grp_${group.id}`);
    setTimeout(() => setCopiedKey((prev) => (prev === `grp_${group.id}` ? null : prev)), 2500);

    try {
      const updatedGroup = {
        ...group,
        lastPostedAtMs: Date.now(),
        postCount: group.postCount + 1,
        lastVariantIndex: idx,
      };
      const { group: savedGroup } = await saveAdminTeacherGroup(updatedGroup, true);
      setGroups((prev) => prev.map((g) => (g.id === savedGroup.id ? savedGroup : g)));

      if (!campaign.postedGroupIds.includes(group.id)) {
        const updatedPost = {
          ...campaign,
          postedGroupIds: [...campaign.postedGroupIds, group.id].slice(0, 60),
        };
        const { post: savedPost } = await saveAdminMarketingPost(updatedPost, true);
        setPosts((prev) => prev.map((p) => (p.id === savedPost.id ? savedPost : p)));
      }

      if (showToast) {
        showToast(`Đã copy Mẫu #${idx + 1} cho "${group.name}"! Bạn chỉ cần dán (Ctrl+V) vào khung đăng bài của nhóm.`);
      }
    } catch (err: any) {
      notify('error', String(err?.message || 'Đã copy bài nhưng chưa cập nhật được nhật ký nhóm.'));
    }
  };

  const handleVerifyFanpage = async (overridePageId?: string) => {
    setIsVerifyingPage(true);
    setStatusMessage(null);
    const chosenId = typeof overridePageId === 'string' ? overridePageId.trim() : sessionPageId.trim();
    try {
      if ((!authToken || authToken.startsWith('local_')) && !isFirebaseAdminUser(auth.currentUser)) {
        const fbUser = await signInFirebaseAdminPopup();
        if (isFirebaseAdminUser(fbUser)) {
          setCloudConnected(true);
        }
      }
      const res = await verifyFacebookFanpageConnection(
        {
          pageId: chosenId || undefined,
          pageAccessToken: sessionPageToken.trim() || undefined,
        },
        authToken
      );
      setVerifiedPage(res.page);
      setDiscoveredPages(res.discoveredPages);
      setVerifiedSource(res.source);
      if (res.page.id) {
        setSessionPageId(res.page.id);
      }
      notify(
        'success',
        res.notice
          ? `Kết nối thành công tới Fanpage "${res.page.name}"! ${res.notice}`
          : `Kết nối thành công tới Fanpage "${res.page.name}"! Bạn đã sẵn sàng đăng bài và hẹn giờ miễn phí.`
      );
    } catch (err: any) {
      setVerifiedPage(null);
      notify('error', String(err?.message || 'Không kết nối được tới Fanpage.'));
    } finally {
      setIsVerifyingPage(false);
    }
  };

  if (!isOpen || !isAdmin || typeof document === 'undefined') return null;

  const effectiveFullscreen = standaloneMode || isFullscreen;

  return createPortal(
    <div
      className={`fixed inset-0 z-[80] bg-slate-900/65 backdrop-blur-[2px] flex items-center justify-center no-print ${
        effectiveFullscreen ? 'p-0' : 'p-1.5 sm:p-3'
      }`}
      onClick={standaloneMode ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Phòng Truyền Thông Fanpage & Hội Nhóm Giáo Viên dành riêng cho Quản trị viên"
        data-font-scale={fontScale}
        className={`marketing-hub-dialog bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden transition-all duration-150 ${
          effectiveFullscreen
            ? 'w-screen h-[100dvh] rounded-none border-0'
            : 'w-[97vw] max-w-[1560px] h-[94dvh] rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-3.5 border-b border-slate-200 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-xl font-extrabold truncate">
                  Phòng Truyền Thông Facebook (0 Đồng)
                </h2>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wide shrink-0">
                  {standaloneMode ? 'App Độc Lập · Admin' : 'Chỉ Quản trị viên'}
                </span>
              </div>
              <p className="hidden sm:block text-xs text-blue-100 truncate">
                Tạo từ khóa AI · Viết bài Fanpage &amp; 4 biến thể Hội nhóm chống spam · Đăng thẳng &amp; Hẹn giờ Fanpage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
            {/* Large-print Font Size Control (for nearsightedness / easy reading) */}
            <div
              className="flex items-center rounded-xl bg-white/15 border border-white/25 p-0.5"
              role="group"
              aria-label="Điều chỉnh cỡ chữ Phòng Truyền Thông"
            >
              <button
                type="button"
                onClick={() => handleStepFontScale(-1)}
                disabled={fontScale === 'md'}
                className="min-h-[36px] px-2.5 py-1 rounded-lg hover:bg-white/20 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1 cursor-pointer transition"
                title="Giảm cỡ chữ"
              >
                <ZoomOut className="w-4 h-4" />
                <span>A-</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSetFontScale(fontScale === 'md' ? 'lg' : fontScale === 'lg' ? 'xl' : 'md')
                }
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white/20 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                title="Bấm để đổi nhanh cỡ chữ: Vừa (100%) · Lớn (120%) · Rất lớn (135%)"
              >
                {fontScale === 'xl' ? 'Chữ Rất Lớn' : fontScale === 'lg' ? 'Chữ Lớn' : 'Chữ Vừa'}
              </button>
              <button
                type="button"
                onClick={() => handleStepFontScale(1)}
                disabled={fontScale === 'xl'}
                className="min-h-[36px] px-2.5 py-1 rounded-lg hover:bg-white/20 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1 cursor-pointer transition"
                title="Tăng cỡ chữ to hơn nữa"
              >
                <ZoomIn className="w-4 h-4" />
                <span>A+</span>
              </button>
            </div>

            {/* External Companion App 1-Click Switcher (when configured) */}
            {companionApp?.url && (
              <a
                href={companionApp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition"
                title={`Mở ứng dụng quản trị ngoài: ${companionApp.name}`}
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline max-w-[140px] truncate">{companionApp.name}</span>
              </a>
            )}

            {/* Open as Standalone App in dedicated window/tab */}
            {!standaloneMode && (
              <a
                href={buildStandaloneMarketingUrl(activeTab)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-extrabold flex items-center gap-1.5 transition"
                title="Mở Phòng Truyền Thông thành ứng dụng riêng toàn màn hình (/truyen-thong)"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden xl:inline">Mở app riêng</span>
              </a>
            )}

            {/* Fullscreen toggle (only when opened as modal inside lesson planner) */}
            {!standaloneMode && (
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                title={isFullscreen ? 'Thu gọn khung cửa sổ' : 'Phóng to toàn màn hình'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                <span className="hidden md:inline">{isFullscreen ? 'Thu gọn' : 'Toàn màn hình'}</span>
              </button>
            )}

            {!cloudConnected ? (
              <button
                type="button"
                onClick={handleConnectCloudAdmin}
                disabled={isConnectingCloud}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                title="Kết nối Cloud Admin để đồng bộ bài viết & hội nhóm giữa PC và Điện thoại"
              >
                {isConnectingCloud ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                <span className="hidden lg:inline">Đồng bộ Cloud</span>
              </button>
            ) : (
              <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-300/40 text-emerald-100 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                Cloud Admin
              </span>
            )}

            {standaloneMode ? (
              <button
                type="button"
                onClick={onExitStandalone || onClose}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/25 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                title="Quay về Ứng dụng Soạn Giáo Án PE SmartPlan 2.0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Về Soạn Giáo Án</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng Phòng Truyền Thông"
                className="w-10 h-10 rounded-xl bg-white/15 hover:bg-rose-500/80 text-white flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs: single-row swipeable + quick dropdown on mobile so body ALWAYS stays visible; wraps cleanly on desktop */}
        {(() => {
          const navTabs = [
            { id: 'composer' as const, label: 'Tạo Bài & Poster AI', icon: Sparkles, badge: 0 },
            { id: 'ideas' as const, label: 'Trợ Lý Ý Tưởng AI', icon: Lightbulb, badge: 0 },
            {
              id: 'partners' as const,
              label: 'Tiếp Cận Đối Tác (N1 & N2)',
              icon: Handshake,
              badge: duePartnerOutreachCount,
              badgeLabel: 'gửi hôm nay',
              highlight: true,
            },
            {
              id: 'library' as const,
              label: `Thư viện Bài Mẫu (${MARKETING_POST_LIBRARY.length})`,
              icon: BookOpen,
              badge: 0,
            },
            {
              id: 'tutorials' as const,
              label: `Thư viện PE SmartPlan (${tutorialMediaItems.length})`,
              icon: Layers,
              badge: 0,
            },
            {
              id: 'plan30' as const,
              label: 'Kế hoạch 30 Ngày (90 bài)',
              icon: Bell,
              badge: due30DayReviewCount,
            },
            {
              id: 'calendar' as const,
              label: pendingApprovalPosts.length > 0 ? `Chờ Duyệt & Lịch (${posts.length})` : `Lịch & Kho Bài (${posts.length})`,
              icon: CalendarClock,
              badge: pendingApprovalPosts.length,
            },
            {
              id: 'comments' as const,
              label: 'Bình Luận Tương Tác',
              icon: MessageSquare,
              badge: 0,
            },
            {
              id: 'fanpage_feed' as const,
              label: 'Tương Tác Fanpage',
              icon: Radio,
              badge: fanpageUnansweredCount,
              badgeLabel: 'chưa trả lời',
              highlight: true,
            },
            {
              id: 'engagement' as const,
              label: 'Tương Tác FB & Zalo',
              icon: HeartHandshake,
              badge: 0,
            },
            { id: 'groups' as const, label: `Hội Nhóm GV (${groups.length})`, icon: Users, badge: 0 },
            {
              id: 'connect' as const,
              label:
                verifiedPage || serverStatus?.hasServerCredentials
                  ? 'Fanpage & Tách App · Đã kết nối'
                  : 'Kết Nối Fanpage & Tách App',
              icon: Link2,
              badge: 0,
            },
          ];

          return (
            <div className="border-b border-slate-200 bg-slate-50/95 shrink-0">
              {/* Mobile quick tab switcher so user can jump to any tab in 1 tap without scrolling */}
              <div className="sm:hidden px-3 pt-2 pb-1 flex items-center gap-2">
                <label htmlFor="marketing-mobile-tab-select" className="text-[11px] font-black text-slate-600 shrink-0">
                  Mục đang xem:
                </label>
                <select
                  id="marketing-mobile-tab-select"
                  value={activeTab}
                  onChange={(e) => {
                    setActiveTab(e.target.value as MarketingTabId);
                    setStatusMessage(null);
                  }}
                  className="flex-1 min-w-0 h-9 px-2.5 rounded-xl border border-blue-300 bg-white text-xs font-extrabold text-slate-900 shadow-sm"
                >
                  {navTabs.map((tab) => (
                    <option key={tab.id} value={tab.id}>
                      {tab.label}
                      {tab.badge > 0
                        ? ` (${tab.badge} ${'badgeLabel' in tab && tab.badgeLabel ? tab.badgeLabel : 'duyệt'})`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Swipeable horizontal strip on mobile/tablet; multi-row wrap on xl desktop */}
              <div className="px-3 sm:px-6 py-2 sm:py-2.5 flex flex-nowrap xl:flex-wrap items-center gap-2 overflow-x-auto xl:overflow-x-visible overscroll-x-contain">
                {navTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  const isHighlight = Boolean('highlight' in tab && tab.highlight);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setStatusMessage(null);
                      }}
                      className={`min-h-[38px] sm:min-h-[42px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 transition cursor-pointer ${
                        active
                          ? isHighlight
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-blue-600 text-white shadow-sm'
                          : isHighlight
                            ? 'bg-emerald-50 text-emerald-900 border border-emerald-400 hover:bg-emerald-100'
                            : 'bg-white text-slate-800 border border-slate-300 hover:bg-blue-50 hover:text-blue-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                      {isHighlight && !active && tab.badge === 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9.5px] font-black">
                          MỚI
                        </span>
                      )}
                      {tab.badge > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                          {tab.badge} {'badgeLabel' in tab && tab.badgeLabel ? tab.badgeLabel : 'duyệt'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Pending Admin Approval Alert Banner (always visible inside modal when > 0) */}
        {pendingApprovalPosts.length > 0 && activeTab !== 'calendar' && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-950 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Có <strong>{pendingApprovalPosts.length} bài viết khung giờ vàng giáo viên</strong> đang chờ Admin duyệt trước khi đẩy lên lịch đăng tự động!
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCalendarFilter('pending_approval');
                setActiveTab('calendar');
              }}
              className="min-h-[30px] px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-[11px] cursor-pointer shrink-0"
            >
              Mở duyệt ngay →
            </button>
          </div>
        )}

        {/* Inline Status Banner */}
        {statusMessage && (
          <div
            className={`px-4 py-2.5 border-b text-xs font-semibold flex items-center justify-between gap-2 shrink-0 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : statusMessage.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : statusMessage.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              )}
              <span className="leading-snug">{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="p-1 rounded-lg hover:bg-black/5 shrink-0 cursor-pointer"
              aria-label="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div
          ref={bodyScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-6 lg:px-8 space-y-5"
        >
          {/* ===================== TAB 1: AI COMPOSER ===================== */}
          {activeTab === 'composer' && (
            <div className="space-y-4">
              {/* Prompt Builder Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    1. Chọn chủ đề, kể chuyện nghề / AI / tích cực &amp; sinh bộ bài + Poster
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('calendar')}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Tự động lập lịch cả tuần (chờ duyệt)</span>
                    </button>
                    {editingPostId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPostId(null);
                          setTitle('');
                          setFanpageContent('');
                          setFirstCommentCta('');
                          setKeywords([]);
                          setHashtags([]);
                          setGroupVariants([]);
                        }}
                        className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        + Tạo chiến dịch mới
                      </button>
                    )}
                  </div>
                </div>

                {/* Diverse Categorized Quick Idea Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {quickTopics.map((idea, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setTopic(idea.text);
                        setGoal(idea.goal);
                        setTone(idea.tone);
                      }}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-700 hover:text-blue-900 text-left cursor-pointer transition inline-flex items-center gap-1.5"
                    >
                      <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-extrabold shrink-0">
                        {idea.tag}
                      </span>
                      <span>{idea.text.length > 56 ? `${idea.text.slice(0, 56)}…` : idea.text}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-12">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ý tưởng / Chủ đề bài viết
                    </label>
                    <input
                      type="text"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      maxLength={240}
                      placeholder="VD: Chia sẻ bộ giáo án GDTC Tuần 16 chuẩn CV 2345 tự động gộp bảng..."
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Cấp học</label>
                    <select
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value as MarketingEducationLevel)}
                      className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                    >
                      <option value="primary">Tiểu học (1–5 · CV 2345)</option>
                      <option value="thcs">THCS (6–9 · CV 5512)</option>
                      <option value="thpt">THPT (10–12 · CV 5512)</option>
                      <option value="all">Cả 3 cấp học GDTC</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tuần học</label>
                    <select
                      value={week}
                      onChange={(e) => setWeek(Number(e.target.value))}
                      className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                    >
                      <option value={0}>Tổng quát</option>
                      {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                        <option key={w} value={w}>
                          Tuần {w}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mục tiêu bài đăng</label>
                    <select
                      value={goal}
                      onChange={(e) => setGoal(e.target.value)}
                      className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                    >
                      {GOAL_OPTIONS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Văn phong</label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                    >
                      {TONE_OPTIONS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-8">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Đường dẫn ứng dụng (đưa vào Bình luận #1 để tránh Facebook bóp tương tác)
                    </label>
                    <input
                      type="url"
                      value={attachLink}
                      onChange={(e) => setAttachLink(e.target.value)}
                      maxLength={400}
                      placeholder="https://pe-smart-planner.vercel.app/"
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                    />
                  </div>

                  <div className="md:col-span-4 flex items-end">
                    <button
                      type="button"
                      onClick={handleGenerateAI}
                      disabled={isGenerating}
                      className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang viết bài song ngữ ngắn...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Sinh Bài Song Ngữ (EN → VI)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Generated / Editable Output */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left Column: Keywords, Fanpage Content & First Comment */}
                <div className="lg:col-span-7 space-y-3.5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span>Bài đăng Fanpage (EN chính → VI dưới)</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleRewriteBilingualShort}
                          disabled={isRewritingBilingual || (!fanpageContent.trim() && !title.trim())}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-40 transition"
                          title="Rút gọn ngắn gọn 50–100 từ: Tiếng Anh chính ở trên, Tiếng Việt súc tích ở dưới"
                        >
                          {isRewritingBilingual ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>{isRewritingBilingual ? 'Đang rút gọn...' : 'Rút gọn EN → VI'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyTextWithFeedback(
                              buildComposedFanpageMessage(),
                              'copy_fp',
                              'Đã sao chép bài đăng Fanpage song ngữ kèm Hashtag!'
                            )
                          }
                          disabled={!fanpageContent.trim()}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          {copiedKey === 'copy_fp' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>Copy bài</span>
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={180}
                      placeholder="Tiêu đề ngắn quản lý trong kho..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
                    />

                    <textarea
                      value={fanpageContent}
                      onChange={(e) => {
                        setFanpageContent(e.target.value);
                        if (e.target.value.trim()) setPosterNeedsAnalysis(true);
                      }}
                      rows={9}
                      maxLength={8000}
                      placeholder="Bấm 'Sinh Bộ Nội Dung AI' ở trên hoặc tự soạn bài đăng Fanpage tại đây..."
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    {/* Live Preview of Southeast Asia School PE Hashtags auto-attached at the bottom of the post */}
                    {effectiveHashtags.length > 0 && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="text-[10.5px] font-black text-blue-900 block">
                            🌏 Đang tự động đính kèm cuối bài ({effectiveHashtags.length} hashtag GV trường học Đông Nam Á):
                          </span>
                          <p className="text-[11px] font-bold text-blue-800 leading-snug break-words mt-0.5">
                            {effectiveHashtags.join(' ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const tagsLine = effectiveHashtags.join(' ');
                            setFanpageContent((prev) => {
                              const trimmed = prev.trim();
                              if (!trimmed) return tagsLine;
                              const missing = effectiveHashtags.filter(
                                (t) => !trimmed.toLowerCase().includes(t.toLowerCase())
                              );
                              return missing.length > 0 ? `${trimmed}\n\n${missing.join(' ')}` : prev;
                            });
                            notify('success', 'Đã chèn thẳng bộ Hashtag GV Đông Nam Á vào trong khung nội dung bài viết!');
                          }}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-extrabold cursor-pointer transition"
                        >
                          Chèn vào khung bài
                        </button>
                      </div>
                    )}

                    {/* Step 2 CTA right after post creation/editing: Analyze post to build matching Poster or Video Reels */}
                    <div
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition ${
                        posterNeedsAnalysis && fanpageContent.trim()
                          ? 'border-indigo-300 bg-indigo-50/90'
                          : 'border-slate-200 bg-slate-50/80'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-slate-900">
                          {posterNeedsAnalysis && fanpageContent.trim()
                            ? 'Bước tiếp theo: AI Vẽ Minh Họa Độc Bản Mới hoặc Dựng Phim AI cho bài này'
                            : 'Sáng tạo Poster Minh Họa Độc Bản hoặc Video Reels cho bài viết'}
                        </p>
                        <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                          AI tự đọc bài viết và vẽ tranh minh họa mới 100% theo 8 phong cách sáng tạo (không lặp ảnh cũ, không dùng giao diện app).
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleGenerateFreshPosterArt(false, true)}
                          disabled={isGeneratingPosterArt || !fanpageContent.trim()}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-45 transition"
                        >
                          {isGeneratingPosterArt ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Wand2 className="w-4 h-4" />
                          )}
                          <span>
                            {isGeneratingPosterArt ? 'AI đang vẽ tranh mới...' : 'AI Vẽ Minh Họa & Dựng Poster Mới'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAnalyzePostForVideo(false, true)}
                          disabled={isAnalyzingVideo || isRenderingVideo || !fanpageContent.trim()}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-45 transition"
                        >
                          {isAnalyzingVideo ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Film className="w-4 h-4" />
                          )}
                          <span>
                            {isAnalyzingVideo ? 'AI đang đạo diễn...' : 'Phân tích & Tạo Video Reels (0đ)'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* First Comment CTA */}
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                          Bình luận #1 gắn link (giữ tương tác tự nhiên cao)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            copyTextWithFeedback(firstCommentCta, 'copy_cmt', 'Đã sao chép mẫu Bình luận #1!')
                          }
                          disabled={!firstCommentCta.trim()}
                          className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          {copiedKey === 'copy_cmt' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          Copy bình luận
                        </button>
                      </div>
                      <textarea
                        value={firstCommentCta}
                        onChange={(e) => setFirstCommentCta(e.target.value)}
                        rows={2}
                        maxLength={2000}
                        placeholder="VD: Thầy cô có thể trải nghiệm miễn phí ngay tại: https://giaoan2018.vercel.app ..."
                        className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 text-xs text-slate-800 leading-relaxed"
                      />
                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={autoFirstComment}
                            onChange={(e) => setAutoFirstComment(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600"
                          />
                          <span>Tự đăng Bình luận #1 ngay sau khi đăng Fanpage</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={includeLinkInPost}
                            onChange={(e) => setIncludeLinkInPost(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600"
                          />
                          <span>Gắn link trực tiếp vào thân bài</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Keywords, Hashtags & 4 Group Variants */}
                <div className="lg:col-span-5 space-y-3.5">
                  {/* Keywords & Hashtags (with Southeast Asia PE Teacher Hashtag Packs) */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Hash className="w-4 h-4 text-indigo-600" />
                        Từ khóa SEO &amp; Hashtag ({effectiveHashtags.length})
                      </span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            copyTextWithFeedback(
                              effectiveHashtags.join(' '),
                              'copy_only_hashtags',
                              'Đã sao chép bộ Hashtag GV trường học Đông Nam Á!'
                            )
                          }
                          disabled={effectiveHashtags.length === 0}
                          className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          {copiedKey === 'copy_only_hashtags' ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Copy Hashtag
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyTextWithFeedback(
                              [keywords.join(', '), effectiveHashtags.join(' ')].filter(Boolean).join('\n'),
                              'copy_tags',
                              'Đã sao chép Từ khóa & Hashtag!'
                            )
                          }
                          disabled={keywords.length === 0 && effectiveHashtags.length === 0}
                          className="text-[11px] font-bold text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          {copiedKey === 'copy_tags' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          Copy tất cả
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-950 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoAttachSeaHashtags}
                        onChange={(e) => setAutoAttachSeaHashtags(e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-emerald-400 text-emerald-600"
                      />
                      <span>Tự động đính kèm bộ Hashtag GV trường học Đông Nam Á vào mọi bài đăng</span>
                    </label>

                    {keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {keywords.map((kw, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px] font-semibold border border-slate-200"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Attached Hashtags (click X to remove) */}
                    {effectiveHashtags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
                        {effectiveHashtags.map((tag, idx) => (
                          <button
                            key={`${tag}_${idx}`}
                            type="button"
                            onClick={() => {
                              setAutoAttachSeaHashtags(false);
                              setHashtags(effectiveHashtags.filter((_, i) => i !== idx));
                            }}
                            title="Bấm để gỡ hashtag này khỏi bài đăng"
                            className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-rose-50 text-blue-800 hover:text-rose-700 text-[11px] font-bold border border-blue-200 hover:border-rose-300 transition flex items-center gap-1 cursor-pointer"
                          >
                            <span>{tag}</span>
                            <X className="w-3 h-3 opacity-70" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Chưa gắn hashtag nào — bật tùy chọn tự động đính kèm hoặc chọn nhanh bộ Hashtag GV Thể dục Đông Nam Á bên dưới.
                      </p>
                    )}

                    {/* Southeast Asia PE Teacher Hashtag Picker (Primary / THCS / THPT / ASEAN) */}
                    {(() => {
                      const activeGroup =
                        SEA_PE_HASHTAG_GROUPS.find((g) => g.id === seaHashtagTab) || SEA_PE_HASHTAG_GROUPS[3];
                      const activeLowerSet = new Set(effectiveHashtags.map((h) => h.toLowerCase()));
                      return (
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-[11px] font-black text-indigo-950">
                              🌏 Hashtag tìm GV Thể dục Đông Nam Á
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setHashtags((prev) => mergeHashtagList(prev, QUICK_ALL_SEA_COMBO_HASHTAGS, 15));
                                notify('success', 'Đã gắn bộ Hashtag 3 cấp (Tiểu học · THCS · THPT) Đông Nam Á vào bài!');
                              }}
                              className="px-2 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-extrabold cursor-pointer transition"
                            >
                              + Gắn nhanh 3 cấp ĐNÁ
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {SEA_PE_HASHTAG_GROUPS.map((g) => {
                              const selected = g.id === seaHashtagTab;
                              return (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => setSeaHashtagTab(g.id)}
                                  className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold transition cursor-pointer ${
                                    selected
                                      ? 'bg-blue-600 text-white shadow-xs'
                                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50'
                                  }`}
                                >
                                  {g.shortLabel}
                                </button>
                              );
                            })}
                          </div>

                          <p className="text-[10.5px] text-slate-600 leading-snug">{activeGroup.description}</p>

                          <div className="flex flex-wrap gap-1">
                            {activeGroup.hashtags.map((tag) => {
                              const isAdded = activeLowerSet.has(tag.toLowerCase());
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => {
                                    if (isAdded) {
                                      setAutoAttachSeaHashtags(false);
                                      setHashtags(
                                        effectiveHashtags.filter((h) => h.toLowerCase() !== tag.toLowerCase())
                                      );
                                    } else {
                                      setHashtags((prev) => mergeHashtagList(prev, [tag], 15));
                                    }
                                  }}
                                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition cursor-pointer ${
                                    isAdded
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white text-indigo-900 border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50'
                                  }`}
                                >
                                  {isAdded ? '✓ ' : '+ '}
                                  {tag}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-indigo-100">
                            <button
                              type="button"
                              onClick={() => {
                                setHashtags((prev) => mergeHashtagList(prev, activeGroup.hashtags, 15));
                                notify('success', `Đã gắn bộ Hashtag "${activeGroup.shortLabel}" vào bài đăng!`);
                              }}
                              className="text-[11px] font-extrabold text-emerald-700 hover:underline cursor-pointer"
                            >
                              + Gắn cả nhóm "{activeGroup.shortLabel}" vào bài
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                copyTextWithFeedback(
                                  activeGroup.hashtags.join(' '),
                                  `copy_sea_${activeGroup.id}`,
                                  `Đã copy bộ Hashtag ${activeGroup.shortLabel}!`
                                )
                              }
                              className="text-[11px] font-bold text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              {copiedKey === `copy_sea_${activeGroup.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              Copy nhóm này
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* 4 Anti-Spam Teacher Group Variants */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600" />
                        4 Phiên Bản Hội Nhóm (Chống Spam)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyTextWithFeedback(
                            groupVariants[activeVariantIdx] || '',
                            'copy_var',
                            `Đã sao chép Mẫu Hội nhóm #${activeVariantIdx + 1}!`
                          )
                        }
                        disabled={!groupVariants[activeVariantIdx]}
                        className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        {copiedKey === 'copy_var' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        Copy mẫu này
                      </button>
                    </div>

                    {groupVariants.length > 0 ? (
                      <>
                        <div className="grid grid-cols-4 gap-1.5">
                          {groupVariants.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setActiveVariantIdx(idx)}
                              className={`min-h-[32px] rounded-lg text-xs font-extrabold cursor-pointer transition ${
                                activeVariantIdx === idx
                                  ? 'bg-emerald-600 text-white shadow-2xs'
                                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                              }`}
                            >
                              Mẫu #{idx + 1}
                            </button>
                          ))}
                        </div>
                        <textarea
                          value={groupVariants[activeVariantIdx] || ''}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setGroupVariants((prev) =>
                              prev.map((item, i) => (i === activeVariantIdx ? nextVal : item))
                            );
                          }}
                          rows={7}
                          maxLength={6000}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 leading-relaxed"
                        />
                      </>
                    ) : (
                      <p className="text-xs text-slate-500 leading-relaxed">
                        AI sẽ tự động tạo 4 cách viết hoàn toàn khác nhau để khi chia sẻ vào nhiều Hội nhóm Giáo viên không bị Facebook đánh dấu trùng lặp.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Media Studio: 0-VND Poster Studio & HD Video Reels Studio */}
              <div
                ref={posterStudioRef}
                className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 p-4 space-y-3.5"
              >
                {/* Segmented Mode Switcher: Poster vs Video Reels */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-indigo-100">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0 ${
                        mediaStudioMode === 'video' ? 'bg-rose-600' : 'bg-indigo-600'
                      }`}
                    >
                      {mediaStudioMode === 'video' ? (
                        <Film className="w-4 h-4" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {mediaStudioMode === 'video'
                          ? 'Studio Phim AI Điện Ảnh 15s & Video Reels Fanpage'
                          : 'Ảnh Minh Họa & Poster Bài Viết (Phân tích AI · 0đ)'}
                      </h3>
                      <p className="text-[11px] text-slate-600">
                        {mediaStudioMode === 'video'
                          ? 'Tự sinh kịch bản điện ảnh 15s chuyển động máy quay mượt mà có câu chuyện + giọng bình tiếng Việt, xuất chuẩn MP4 đăng thẳng Fanpage.'
                          : 'Đọc nội dung bài viết để chọn đúng phong cách ảnh · Đính kèm đăng thẳng & hẹn giờ lên Fanpage hoặc tải về đăng Hội nhóm.'}
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center rounded-xl bg-slate-200/80 p-1 gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMediaStudioMode('poster')}
                      className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                        mediaStudioMode === 'poster'
                          ? 'bg-white text-indigo-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Ảnh Poster (0đ)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaStudioMode('video')}
                      className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                        mediaStudioMode === 'video'
                          ? 'bg-white text-rose-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Video Reels & Phim AI</span>
                      {(cinematicVideo || renderedVideo) && (
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-500"
                          title="Đã sẵn sàng Video MP4 chuẩn Facebook"
                        />
                      )}
                    </button>
                  </div>
                </div>

                {mediaStudioMode === 'poster' ? (
                  <>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleAnalyzePostAndBuildPoster(false)}
                    disabled={isAnalyzingPoster || isGeneratingPosterArt || (!fanpageContent.trim() && !title.trim())}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    title="Chỉ phân tích lại tiêu đề, ý chính và bố cục chữ cho Poster (không vẽ lại ảnh)"
                  >
                    {isAnalyzingPoster ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    )}
                    <span>{isAnalyzingPoster ? 'Đang tóm tắt chữ...' : 'Chỉ phân tích lại chữ Poster'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPosterPng}
                    disabled={!posterPreviewUrl}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải ảnh Poster</span>
                  </button>
                </div>

                {/* Fresh Artwork Prompt Banner for Newly Loaded Posts */}
                {posterNeedsAnalysis && fanpageContent.trim() && !isGeneratingPosterArt && !isAnalyzingPoster && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-amber-950">
                      Bài viết mới chưa có hình minh họa độc bản — bấm <strong>Vẽ Minh Họa Mới &amp; Dựng Poster</strong> để AI sáng tác ảnh hoàn toàn mới (hoặc chọn ảnh từ Kho Thư Viện bên dưới).
                    </span>
                    <button
                      type="button"
                      onClick={() => handleGenerateFreshPosterArt(false, false)}
                      className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] cursor-pointer shrink-0"
                    >
                      Vẽ Minh Họa Độc Bản Ngay
                    </button>
                  </div>
                )}

                {posterAnalysisNote && !posterNeedsAnalysis && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-950 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="leading-relaxed">
                      <span className="font-extrabold">Ý tưởng Mỹ thuật Poster: </span>
                      <span>{posterAnalysisNote}</span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Live Poster Preview */}
                  <div className="lg:col-span-5 flex flex-col items-center gap-2">
                    <div className="w-full max-w-[350px] rounded-2xl border border-slate-200 bg-slate-900/5 p-2 shadow-sm relative overflow-hidden">
                      {posterPreviewUrl ? (
                        <img
                          src={posterPreviewUrl}
                          alt="Xem trước Poster bài viết Facebook"
                          referrerPolicy="no-referrer"
                          className="w-full h-auto rounded-xl block shadow-md"
                        />
                      ) : (
                        <div className="aspect-[4/5] w-full rounded-xl bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-500">
                          Đang dựng Poster...
                        </div>
                      )}
                      {(isRenderingPoster || isAnalyzingPoster || isGeneratingPosterArt) && (
                        <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 rounded-2xl text-white px-4 text-center">
                          <Loader2 className="w-7 h-7 animate-spin text-amber-300" />
                          <span className="text-xs font-extrabold">
                            {isGeneratingPosterArt
                              ? 'AI đang sáng tác minh họa độc bản & thiết kế Poster mới...'
                              : isAnalyzingPoster
                                ? 'AI đang tóm tắt tiêu đề & bố cục Poster...'
                                : 'Đang dựng ảnh Poster sắc nét...'}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-extrabold text-indigo-900 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl cursor-pointer">
                        <input
                          type="checkbox"
                          checked={attachPosterToFb}
                          onChange={(e) => setAttachPosterToFb(e.target.checked)}
                          className="rounded border-indigo-300 text-indigo-600"
                        />
                        <span>Đính kèm Poster này khi Đăng / Hẹn giờ Fanpage</span>
                      </label>
                      {posterConfig.customImageDataUrl && (
                        <button
                          type="button"
                          onClick={handleClearCurrentPosterImage}
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-xl transition-colors"
                          title="Gỡ ảnh đang lồng trên Poster này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Gỡ ảnh khỏi Poster</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Upgraded Pro Art Director & App Library Controls */}
                  <div className="lg:col-span-7 space-y-3">
                    <MarketingPosterArtStudioControls
                      posterConfig={posterConfig}
                      onChangePosterConfig={setPosterConfig}
                      selectedArtStyle={selectedArtStyle}
                      onSelectArtStyle={setSelectedArtStyle}
                      customArtNote={customArtNote}
                      onChangeCustomArtNote={setCustomArtNote}
                      isGeneratingArt={isGeneratingPosterArt}
                      canGenerate={Boolean(fanpageContent.trim() || title.trim() || topic.trim())}
                      onGenerateFreshArt={(forceNew) => handleGenerateFreshPosterArt(forceNew, false)}
                      appLibraryImages={combinedPosterLibraryImages}
                      removedLibraryCount={removedLibraryCount}
                      aiArtGallery={aiArtGallery}
                      onApplyLibraryImage={handleApplyLibraryImageToPoster}
                      onRemoveLibraryImage={handleRemoveLibraryImage}
                      onRemoveMultipleLibraryImages={handleRemoveMultipleLibraryImages}
                      onRemoveLibraryImageSet={handleRemoveLibraryImageSet}
                      onRestoreRemovedLibraryImages={handleRestoreRemovedLibraryImages}
                      onClearCurrentPosterImage={handleClearCurrentPosterImage}
                      onDeleteGalleryArtwork={handleDeleteGalleryArtwork}
                      onUploadCustomImage={handleUploadCustomPosterImage}
                      showPosterTextEditor={showPosterTextEditor}
                      onTogglePosterTextEditor={() => setShowPosterTextEditor((v) => !v)}
                    />

                    {/* Quick Poster Copy Editor */}
                    {showPosterTextEditor && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Nhãn đầu Poster</label>
                            <input
                              type="text"
                              maxLength={44}
                              value={posterConfig.badge}
                              onChange={(e) => setPosterConfig((prev) => ({ ...prev, badge: e.target.value }))}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Nút kêu gọi cuối Poster (CTA)</label>
                            <input
                              type="text"
                              maxLength={48}
                              value={posterConfig.cta}
                              onChange={(e) => setPosterConfig((prev) => ({ ...prev, cta: e.target.value }))}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Tiêu đề chính lớn trên Poster</label>
                          <input
                            type="text"
                            maxLength={68}
                            value={posterConfig.headline}
                            onChange={(e) => setPosterConfig((prev) => ({ ...prev, headline: e.target.value }))}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-extrabold text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Câu phụ đề dưới tiêu đề</label>
                          <input
                            type="text"
                            maxLength={110}
                            value={posterConfig.subheadline}
                            onChange={(e) => setPosterConfig((prev) => ({ ...prev, subheadline: e.target.value }))}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-slate-700">3 điểm nổi bật trên Poster</label>
                          {[0, 1, 2].map((idx) => (
                            <input
                              key={idx}
                              type="text"
                              maxLength={64}
                              value={posterConfig.highlights[idx] || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPosterConfig((prev) => {
                                  const next = [...prev.highlights];
                                  while (next.length < 3) next.push('');
                                  next[idx] = val;
                                  return { ...prev, highlights: next };
                                });
                              }}
                              placeholder={`Điểm nổi bật #${idx + 1}...`}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                  </>
                ) : (
                  /* ===================== VIDEO REELS STUDIO: CINEMATIC 15S AI FILM + 0-VND SLIDES ===================== */
                  <div className="space-y-3.5">
                    {/* Video Engine Mode Switcher */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                      <div className="inline-flex flex-wrap items-center rounded-xl bg-slate-100 p-1 gap-1 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setVideoEngineMode('cinematic_ai')}
                          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                            videoEngineMode === 'cinematic_ai'
                              ? 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white shadow-xs'
                              : 'text-slate-700 hover:text-slate-950'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Phim AI Điện Ảnh 15s (Chuyển động thật)</span>
                          {cinematicVideo && <span className="w-2 h-2 rounded-full bg-emerald-300" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideoEngineMode('slides_0d')}
                          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                            videoEngineMode === 'slides_0d'
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'text-slate-700 hover:text-slate-950'
                          }`}
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>Slide 4 Cảnh Nhanh (0đ)</span>
                          {renderedVideo && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideoEngineMode('tutorial_lib')}
                          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                            videoEngineMode === 'tutorial_lib'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-700 hover:text-slate-950'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Video Hướng Dẫn PE SmartPlan</span>
                          {attachedTutorialVideo && <span className="w-2 h-2 rounded-full bg-amber-300" />}
                        </button>
                      </div>
                    </div>

                    {videoEngineMode === 'tutorial_lib' ? (
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-extrabold text-emerald-950">
                              Video Hướng Dẫn Sử Dụng Từ Thư Viện PE SmartPlan
                            </div>
                            <p className="text-[11px] text-slate-600">
                              Chọn trực tiếp video hướng dẫn đã lồng tiếng AI hoặc video gốc từ Thư viện PE SmartPlan để đăng thẳng lên Fanpage.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('tutorials')}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            Mở Thư Viện & Lồng Tiếng AI
                          </button>
                        </div>

                        {tutorialMediaItems.filter((t) => t.mediaType === 'video').length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {tutorialMediaItems
                              .filter((t) => t.mediaType === 'video')
                              .map((vid) => {
                                const bestUrl = vid.dubbedVideoUrl || vid.originalUrl;
                                const isSelected = attachedTutorialVideo?.itemId === vid.id;
                                return (
                                  <button
                                    key={vid.id}
                                    type="button"
                                    onClick={() => {
                                      setAttachedTutorialVideo({
                                        itemId: vid.id,
                                        title: vid.title,
                                        videoUrl: bestUrl,
                                        durationSec: vid.durationSec,
                                        hasVoiceover: Boolean(vid.dubbedVideoUrl && vid.hasVoiceover),
                                      });
                                      setAttachVideoToFb(true);
                                    }}
                                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold text-left transition cursor-pointer ${
                                      isSelected
                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-400'
                                    }`}
                                  >
                                    <span>{vid.title}</span>
                                    {vid.dubbedVideoUrl ? (
                                      <span className="ml-1.5 text-[10px] opacity-90">(Đã lồng tiếng AI)</span>
                                    ) : null}
                                  </button>
                                );
                              })}
                          </div>
                        ) : null}

                        {attachedTutorialVideo ? (
                          <div className="space-y-2.5">
                            <div className="rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center">
                              <video
                                key={attachedTutorialVideo.videoUrl}
                                src={attachedTutorialVideo.videoUrl}
                                controls
                                playsInline
                                className="w-full max-h-[300px]"
                              />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="inline-flex items-center gap-2 text-xs font-bold text-emerald-900 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={attachVideoToFb}
                                  onChange={(e) => setAttachVideoToFb(e.target.checked)}
                                  className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                                />
                                Đính kèm Video hướng dẫn "{attachedTutorialVideo.title}" khi Đăng / Hẹn giờ Fanpage
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setAttachedTutorialVideo(null);
                                  setAttachVideoToFb(false);
                                }}
                                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Gỡ Video đính kèm
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-emerald-300 bg-white p-4 text-center text-xs text-slate-500">
                            Chưa chọn Video hướng dẫn nào. Hãy bấm chọn một video ở trên hoặc mở tab <strong>Thư viện PE SmartPlan</strong> để tải lên & lồng tiếng AI.
                          </div>
                        )}
                      </div>
                    ) : videoEngineMode === 'cinematic_ai' ? (
                      <MarketingCinematicVideoPanel
                        title={title}
                        topic={topic}
                        fanpageContent={fanpageContent}
                        goal={goal}
                        educationLevel={educationLevel}
                        authToken={authToken}
                        activeVideo={cinematicVideo}
                        attachVideoToFb={attachVideoToFb}
                        onAttachVideoChange={setAttachVideoToFb}
                        onVideoReady={(vid) => setCinematicVideo(vid)}
                        onNotify={notify}
                      />
                    ) : (
                    <>
                    {/* Top Action Toolbar (0-VND 4-Scene Slide Mode) */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAnalyzePostForVideo(false, false)}
                          disabled={isAnalyzingVideo || isRenderingVideo || (!fanpageContent.trim() && !title.trim())}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-2xs"
                        >
                          {isAnalyzingVideo ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isAnalyzingVideo ? 'AI đang chia 4 cảnh...' : 'AI Đạo Diễn 4 Cảnh Từ Bài Viết'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRenderMarketingVideo()}
                          disabled={isRenderingVideo || isAnalyzingVideo}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-2xs"
                        >
                          {isRenderingVideo ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          )}
                          <span>
                            {isRenderingVideo
                              ? `Đang xuất Video (${videoRenderProgress}%)...`
                              : `Xuất Video HD (${totalVideoDurationSec.toFixed(1)}s · 30fps)`}
                          </span>
                        </button>

                        {isRenderingVideo && (
                          <button
                            type="button"
                            onClick={handleCancelVideoRender}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <Square className="w-3 h-3 fill-current" />
                            <span>Hủy</span>
                          </button>
                        )}
                      </div>

                      {renderedVideo && (
                        <button
                          type="button"
                          onClick={handleDownloadRenderedVideo}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Tải Video (.{renderedVideo.fileExt.toUpperCase()})</span>
                        </button>
                      )}
                    </div>

                    {videoAnalysisNote && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/85 px-3.5 py-2.5 text-xs text-emerald-950 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="leading-relaxed">
                          <span className="font-extrabold">Ý đồ đạo diễn AI: </span>
                          <span>{videoAnalysisNote}</span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                      {/* Left Column: Live Video Player / Scene 1 Preview + Attach Checkbox */}
                      <div className="lg:col-span-5 flex flex-col items-center gap-2.5">
                        <div
                          className={`w-full rounded-2xl border border-slate-200 bg-slate-950 p-2 shadow-md relative overflow-hidden ${
                            videoConfig.aspectRatio === '9:16'
                              ? 'max-w-[260px]'
                              : videoConfig.aspectRatio === '1:1'
                                ? 'max-w-[330px]'
                                : 'max-w-[420px]'
                          }`}
                        >
                          {renderedVideo && !isRenderingVideo ? (
                            <video
                              key={renderedVideo.objectUrl}
                              src={renderedVideo.objectUrl}
                              controls
                              playsInline
                              className="w-full h-auto rounded-xl block bg-black"
                            />
                          ) : (
                            (() => {
                              const firstScene = videoConfig.scenes[0];
                              const previewSrc =
                                firstScene?.customImageDataUrl ||
                                POSTER_SCENE_ASSETS[firstScene?.sceneMotif || 'sunny_playground']?.src ||
                                POSTER_SCENE_ASSETS.sunny_playground.src;
                              const aspectClass =
                                videoConfig.aspectRatio === '9:16'
                                  ? 'aspect-[9/16]'
                                  : videoConfig.aspectRatio === '1:1'
                                    ? 'aspect-square'
                                    : 'aspect-video';
                              return (
                                <div className={`${aspectClass} w-full rounded-xl relative overflow-hidden bg-slate-900`}>
                                  <img
                                    src={previewSrc}
                                    alt="Khung mở đầu Video Reels"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover object-top opacity-85"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/35 to-slate-950/30 p-3.5 flex flex-col justify-between">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wide">
                                        {firstScene?.tag || 'CẢNH 1'}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-bold">
                                        {totalVideoDurationSec.toFixed(1)}s · {videoConfig.scenes.length} cảnh
                                      </span>
                                    </div>
                                    <div className="my-auto flex justify-center">
                                      <button
                                        type="button"
                                        onClick={() => handleRenderMarketingVideo()}
                                        disabled={isRenderingVideo || isAnalyzingVideo}
                                        className="w-14 h-14 rounded-full bg-rose-600/95 hover:bg-rose-500 text-white shadow-xl flex items-center justify-center cursor-pointer transition hover:scale-105 disabled:opacity-50"
                                        title="Bấm để xuất Video HD 30fps ngay"
                                      >
                                        <Play className="w-6 h-6 fill-current ml-0.5" />
                                      </button>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-sm font-black text-white leading-snug line-clamp-2 drop-shadow">
                                        {firstScene?.headline || 'Bấm Xuất Video HD để xem thành phẩm'}
                                      </p>
                                      <p className="text-[11px] text-slate-200 leading-snug line-clamp-2">
                                        {firstScene?.caption || ''}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()
                          )}

                          {(isRenderingVideo || isAnalyzingVideo) && (
                            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2.5 p-4 text-center text-white rounded-2xl">
                              <Loader2 className="w-7 h-7 animate-spin text-rose-400" />
                              <div className="text-xs font-extrabold">
                                {isAnalyzingVideo
                                  ? 'AI đang đọc bài viết & chia kịch bản 4 phân cảnh...'
                                  : videoRenderLabel || 'Đang dựng Video HD 30fps...'}
                              </div>
                              {isRenderingVideo && (
                                <>
                                  <div className="w-full max-w-[200px] h-2 rounded-full bg-white/20 overflow-hidden">
                                    <div
                                      className="h-full bg-rose-500 transition-all duration-200"
                                      style={{ width: `${Math.max(4, videoRenderProgress)}%` }}
                                    />
                                  </div>
                                  <span className="text-[11px] font-bold text-slate-200">
                                    {videoRenderProgress}% · Giữ nguyên tab này trong vài giây
                                  </span>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {renderedVideo && (
                          <div className="text-[11px] font-bold text-slate-600">
                            Video HD 30fps · {renderedVideo.durationSec.toFixed(1)}s ·{' '}
                            {(renderedVideo.sizeBytes / (1024 * 1024)).toFixed(1)} MB ·{' '}
                            {renderedVideo.fileExt.toUpperCase()}
                          </div>
                        )}

                        <label
                          className={`inline-flex items-center gap-2 text-xs font-extrabold px-3 py-1.5 rounded-xl border ${
                            renderedVideo
                              ? 'text-rose-900 bg-rose-50 border-rose-200 cursor-pointer'
                              : 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={attachVideoToFb && Boolean(renderedVideo)}
                            disabled={!renderedVideo}
                            onChange={(e) => setAttachVideoToFb(e.target.checked)}
                            className="rounded border-rose-300 text-rose-600"
                          />
                          <span>Đính kèm Video này khi Đăng / Hẹn giờ Fanpage</span>
                        </label>
                      </div>

                      {/* Right Column: Aspect Ratio, Music, Accent & 4 Editable Scenes */}
                      <div className="lg:col-span-7 space-y-3">
                        {/* Aspect Ratio & Accent Theme */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <span className="block text-[11px] font-extrabold text-slate-700 mb-1.5">
                              Tỷ lệ Video (Reels / Fanpage)
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { id: '9:16', label: '9:16 Reels' },
                                  { id: '1:1', label: '1:1 Vuông' },
                                  { id: '16:9', label: '16:9 Ngang' },
                                ] as { id: VideoAspectRatio; label: string }[]
                              ).map((ar) => (
                                <button
                                  key={ar.id}
                                  type="button"
                                  onClick={() => setVideoConfig((prev) => ({ ...prev, aspectRatio: ar.id }))}
                                  className={`min-h-[34px] rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                                    videoConfig.aspectRatio === ar.id
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  {ar.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="block text-[11px] font-extrabold text-slate-700 mb-1.5">
                              Tông màu nhãn &amp; chữ nổi bật
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {VIDEO_ACCENT_SWATCHES.map((sw) => {
                                const active = videoConfig.accentTheme === sw.id;
                                return (
                                  <button
                                    key={sw.id}
                                    type="button"
                                    onClick={() => setVideoConfig((prev) => ({ ...prev, accentTheme: sw.id }))}
                                    className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${
                                      active
                                        ? 'border-rose-600 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                    }`}
                                  >
                                    <span
                                      className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                                      style={{ background: sw.color }}
                                    />
                                    <span>{sw.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Background Music Mood (0-VND Copyright-Free) */}
                        <div>
                          <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1 mb-1.5">
                            <Volume2 className="w-3.5 h-3.5 text-rose-600" />
                            Nhạc nền hòa âm 0đ (không lo bản quyền Facebook)
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            {(Object.keys(VIDEO_MUSIC_MOOD_LABELS) as VideoMusicMood[]).map((mid) => {
                              const item = VIDEO_MUSIC_MOOD_LABELS[mid];
                              const active = videoConfig.musicMood === mid;
                              return (
                                <button
                                  key={mid}
                                  type="button"
                                  onClick={() => setVideoConfig((prev) => ({ ...prev, musicMood: mid }))}
                                  className={`p-2 rounded-xl border text-left cursor-pointer transition ${
                                    active
                                      ? 'border-rose-600 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
                                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                  }`}
                                >
                                  <div className="text-[11px] font-extrabold leading-tight truncate">{item.label}</div>
                                  <div className="text-[9.5px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                                    {item.desc}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Footer Brand Line */}
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                            Dòng chữ chân khung Video
                          </label>
                          <input
                            type="text"
                            maxLength={64}
                            value={videoConfig.footerLabel}
                            onChange={(e) => setVideoConfig((prev) => ({ ...prev, footerLabel: e.target.value }))}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                          />
                        </div>

                        {/* 4 Editable Storyboard Scenes */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold text-slate-800">
                              Kịch bản 4 phân cảnh (tùy chỉnh ảnh, chuyển động &amp; phụ đề từng cảnh)
                            </span>
                            <span className="text-[11px] font-bold text-slate-500">
                              Tổng: {totalVideoDurationSec.toFixed(1)} giây
                            </span>
                          </div>

                          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                            {videoConfig.scenes.map((scene, idx) => (
                              <div
                                key={scene.id || idx}
                                className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-extrabold shrink-0">
                                      Cảnh {idx + 1}
                                    </span>
                                    <input
                                      type="text"
                                      maxLength={32}
                                      value={scene.tag}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setVideoConfig((prev) => ({
                                          ...prev,
                                          scenes: prev.scenes.map((sc, i) => (i === idx ? { ...sc, tag: val } : sc)),
                                        }));
                                      }}
                                      placeholder="Nhãn phân cảnh..."
                                      className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-800"
                                    />
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <select
                                      value={scene.motion}
                                      onChange={(e) => {
                                        const val = e.target.value as VideoCameraMotion;
                                        setVideoConfig((prev) => ({
                                          ...prev,
                                          scenes: prev.scenes.map((sc, i) => (i === idx ? { ...sc, motion: val } : sc)),
                                        }));
                                      }}
                                      className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                                      aria-label={`Chuyển động cảnh ${idx + 1}`}
                                    >
                                      {(Object.keys(VIDEO_MOTION_LABELS) as VideoCameraMotion[]).map((m) => (
                                        <option key={m} value={m}>
                                          {VIDEO_MOTION_LABELS[m]}
                                        </option>
                                      ))}
                                    </select>

                                    <select
                                      value={String(scene.durationSec)}
                                      onChange={(e) => {
                                        const val = Number(e.target.value) || 4;
                                        setVideoConfig((prev) => ({
                                          ...prev,
                                          scenes: prev.scenes.map((sc, i) =>
                                            i === idx ? { ...sc, durationSec: val } : sc
                                          ),
                                        }));
                                      }}
                                      className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                                      aria-label={`Thời lượng cảnh ${idx + 1}`}
                                    >
                                      {[3, 3.5, 4, 4.5, 5].map((sec) => (
                                        <option key={sec} value={String(sec)}>
                                          {sec}s
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  <input
                                    type="text"
                                    maxLength={58}
                                    value={scene.headline}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setVideoConfig((prev) => ({
                                        ...prev,
                                        scenes: prev.scenes.map((sc, i) =>
                                          i === idx ? { ...sc, headline: val } : sc
                                        ),
                                      }));
                                    }}
                                    placeholder="Tiêu đề chính hiển thị lớn..."
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-extrabold text-slate-900"
                                  />
                                  <input
                                    type="text"
                                    maxLength={105}
                                    value={scene.caption}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setVideoConfig((prev) => ({
                                        ...prev,
                                        scenes: prev.scenes.map((sc, i) =>
                                          i === idx ? { ...sc, caption: val } : sc
                                        ),
                                      }));
                                    }}
                                    placeholder="Phụ đề ngắn dưới tiêu đề..."
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                                  />
                                </div>

                                {/* Per-scene Photo Strip + Custom Upload */}
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {(Object.keys(POSTER_SCENE_ASSETS) as PosterSceneMotifId[]).map((sceneId) => {
                                    const asset = POSTER_SCENE_ASSETS[sceneId];
                                    const active = !scene.customImageDataUrl && scene.sceneMotif === sceneId;
                                    return (
                                      <button
                                        key={sceneId}
                                        type="button"
                                        onClick={() =>
                                          setVideoConfig((prev) => ({
                                            ...prev,
                                            scenes: prev.scenes.map((sc, i) =>
                                              i === idx
                                                ? { ...sc, sceneMotif: sceneId, customImageDataUrl: '' }
                                                : sc
                                            ),
                                          }))
                                        }
                                        className={`w-11 h-8 rounded-lg overflow-hidden border cursor-pointer transition ${
                                          active
                                            ? 'border-rose-500 ring-2 ring-rose-200'
                                            : 'border-slate-200 opacity-75 hover:opacity-100'
                                        }`}
                                        title={asset.label}
                                      >
                                        <img
                                          src={asset.src}
                                          alt={asset.shortLabel}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-cover object-top"
                                        />
                                      </button>
                                    );
                                  })}

                                  <label className="min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-slate-700 hover:text-blue-800 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                                    <Upload className="w-3 h-3" />
                                    <span>{scene.customImageDataUrl ? 'Đổi ảnh riêng' : 'Ảnh trường'}</span>
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      onChange={(e) => handleUploadCustomScenePhoto(idx, e)}
                                      className="hidden"
                                    />
                                  </label>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    </>
                    )}
                  </div>
                )}
              </div>

              {/* Publish & Schedule Action Bar with Teacher Golden Time Slots */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2.5">
                {/* Quick Teacher Golden Hours (Vietnam) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-indigo-900 mr-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    Khung giờ vàng GV Việt Nam:
                  </span>
                  {goldenSlotOptions.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setIsInternationalScheduleMode(false);
                        setScheduleDatetime(toDatetimeLocalValue(slot.timestampMs));
                      }}
                      className="min-h-[28px] px-2.5 py-0.5 rounded-lg bg-white hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-[11px] font-bold cursor-pointer transition"
                      title={slot.fullLabel}
                    >
                      {slot.shortLabel}
                    </button>
                  ))}
                  {isInternationalScheduleMode && (
                    <span className="px-2 py-0.5 rounded-md bg-teal-600 text-white text-[10px] font-extrabold">
                      Đang giữ giờ quốc tế ({getInternationalRegionById(internationalTimeRegion).shortLabel})
                    </span>
                  )}
                </div>

                {/* International Polite Posting Hours (Converted to Vietnam Time) */}
                <InternationalPostingTimeWidget
                  selectedRegion={internationalTimeRegion}
                  onChangeRegion={(reg) => setInternationalTimeRegion(reg)}
                  scheduledDatetimeLocal={scheduleDatetime}
                  onPickScheduleTimestamp={(tsMs, summaryLabel) => {
                    setScheduleDatetime(toDatetimeLocalValue(tsMs));
                    setIsInternationalScheduleMode(true);
                    notify(
                      'success',
                      `Đã đặt khung giờ lịch sự quốc tế: ${summaryLabel}. Bấm "Hẹn giờ Fanpage" để Facebook tự đăng đúng giờ!`
                    );
                  }}
                />

                {evaluatePoliteWindow(new Date(), internationalTimeRegion).level === 'quiet_night' && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>
                      Nếu bài này dành cho giáo viên {getInternationalRegionById(internationalTimeRegion).label}, hiện bên đó đang là đêm khuya — khuyên chọn 1 khung giờ vàng bên trên rồi bấm <strong>Hẹn giờ Fanpage</strong> thay vì đăng ngay để tránh làm phiền.
                    </span>
                  </div>
                )}

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSavePostToLibrary()}
                      disabled={isSavingPost}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {isSavingPost ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5 text-blue-600" />}
                      <span>{editingPostId ? 'Cập nhật bài' : 'Lưu nháp'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSendCurrentPostToApprovalQueue}
                      disabled={isSavingPost || !fanpageContent.trim()}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      title="Lưu vào Hàng chờ Admin duyệt cho khung giờ đã chọn trước khi đẩy sang lịch đăng tự động Facebook"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Đưa vào Hàng chờ duyệt</span>
                    </button>

                    <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <input
                        type="datetime-local"
                        value={scheduleDatetime}
                        onChange={(e) => setScheduleDatetime(e.target.value)}
                        className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none min-h-[30px]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePublishToFanpage('fb_scheduled')}
                      disabled={isPublishingFb || !fanpageContent.trim()}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      title="Gửi lịch đăng thẳng lên Facebook Fanpage (miễn phí, Facebook tự đăng đúng giờ kể cả khi tắt máy)"
                    >
                      {isPublishingFb ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarClock className="w-3.5 h-3.5" />}
                      <span>
                        {mediaStudioMode === 'video' && attachVideoToFb && hasReadyVideo
                          ? 'Hẹn giờ kèm Video'
                          : attachPosterToFb && posterPreviewUrl
                            ? 'Hẹn giờ kèm Poster'
                            : 'Hẹn giờ Fanpage'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePublishToFanpage('immediate')}
                    disabled={isPublishingFb || !fanpageContent.trim()}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isPublishingFb ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>
                      {mediaStudioMode === 'video' && attachVideoToFb && hasReadyVideo
                        ? 'Đăng kèm Video lên Fanpage ngay'
                        : attachPosterToFb && posterPreviewUrl
                          ? 'Đăng kèm Poster lên Fanpage ngay'
                          : 'Đăng thẳng Fanpage ngay'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB 1.2: AI MARKETING IDEA ASSISTANT ===================== */}
          {activeTab === 'ideas' && (
            <MarketingIdeaAssistantPanel
              authToken={authToken}
              defaultAttachLink={attachLink || 'https://pe-smart-planner.vercel.app/'}
              recentPostTitles={posts.slice(0, 10).map((p) => p.title)}
              onLoadIdeaIntoComposer={handleLoadIdeaIntoComposer}
              onNotify={notify}
            />
          )}

          {/* ===================== TAB 1.3: PARTNER OUTREACH PLANNER (GROUP 1 & GROUP 2) ===================== */}
          {activeTab === 'partners' && (
            <MarketingPartnerOutreachPanel
              defaultAppUrl={attachLink || 'https://pe-smart-planner.vercel.app/'}
              onNotify={notify}
            />
          )}

          {/* ===================== TAB 1.5: CURATED MARKETING POST LIBRARY ===================== */}
          {activeTab === 'library' && (
            <MarketingPostLibraryPanel
              onLoadIntoComposer={handleLoadLibraryPostIntoComposer}
              onNotify={notify}
            />
          )}

          {/* ===================== TAB 1.6: PE SMARTPLAN TUTORIAL MEDIA LIBRARY ===================== */}
          {activeTab === 'tutorials' && (
            <MarketingTutorialLibraryPanel
              authToken={authToken}
              items={tutorialMediaItems}
              onItemsChange={setTutorialMediaItems}
              onUseTutorialInComposer={handleUseTutorialInComposer}
              onNotify={(msg) => notify('success', msg)}
              onError={(err) => notify('error', err)}
            />
          )}

          {/* ===================== TAB 1.8: 30-DAY PLAN & REVIEW NOTIFICATIONS ===================== */}
          {activeTab === 'plan30' && (
            <Marketing30DayPlanPanel
              browserNotifyGranted={browserNotifyGranted}
              hasAnyFbCredsReady={hasAnyFbCredsReady}
              onRequestBrowserNotify={handleRequestBrowserNotify}
              onLoadIntoComposer={handleLoadLibraryPostIntoComposer}
              onPushSlotsToApprovalQueue={handlePush30DaySlotsToApprovalQueue}
              onApproveAndAutoScheduleSlot={handleApprove30DaySlotDirect}
              onNotify={notify}
            />
          )}

          {/* ===================== TAB 2: ADMIN APPROVAL QUEUE & AUTO-SCHEDULE ===================== */}
          {activeTab === 'calendar' && (
            <div className="space-y-4">
              {/* AI Automatic Weekly Campaign Planner (Generates diverse stories & golden-hour schedule for Admin approval) */}
              <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-blue-50/70 to-amber-50/50 p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                      <Wand2 className="w-4 h-4 text-indigo-600" />
                      AI Tự Động Lập Lịch Đa Chủ Đề Theo Khung Giờ Vàng Giáo Viên (Chờ Admin Duyệt)
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Tự động tạo chuỗi bài xen kẽ: <strong>Kể chuyện nghề</strong> · <strong>Đồng cảm mệt mỏi</strong> · <strong>Giải pháp AI dạy học</strong> · <strong>Tích cực yêu nghề</strong> · <strong>Tặng mẫu tuần</strong>, tự chọn khung giờ <strong>06:45 / 11:50 / 20:00</strong> và gửi <strong>Thông báo Admin duyệt</strong> trước khi đẩy lên lịch tự động Facebook.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={autoPlanCount}
                      onChange={(e) => setAutoPlanCount(Number(e.target.value) || 5)}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-extrabold text-indigo-950"
                      aria-label="Số lượng bài tự động lập lịch"
                    >
                      <option value={3}>3 bài (3 ngày)</option>
                      <option value={5}>5 bài (5 ngày)</option>
                      <option value={7}>7 bài (cả tuần)</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAutoGenerateWeeklyPlan}
                      disabled={isAutoPlanning}
                      className="min-h-[38px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {isAutoPlanning ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>AI đang soạn {autoPlanCount} bài...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Tạo lịch {autoPlanCount} bài chờ duyệt</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Admin Approval Notification Banner & Batch Approve */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-200/70">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Bell className={`w-4 h-4 ${pendingApprovalPosts.length > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
                    {pendingApprovalPosts.length > 0 ? (
                      <span>
                        Đang có <strong className="text-amber-700">{pendingApprovalPosts.length} bài chờ Admin duyệt</strong> trước khi lên lịch tự động trên Facebook.
                      </span>
                    ) : (
                      <span>Chưa có bài nào đang chờ duyệt. Bấm tạo lịch ở trên để AI chuẩn bị sẵn cho cả tuần.</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRequestBrowserNotify}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5 text-amber-600" />
                      <span>{browserNotifyGranted ? 'Đã bật nhắc duyệt' : 'Bật nhắc duyệt'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleConvertAllUnpublishedToBilingual}
                      disabled={Boolean(batchBilingualProgress) || Boolean(convertingSavedPostId)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Chuyển tất cả bài cũ chưa đăng trong Kho bài sang Song ngữ ngắn gọn (EN chính · VI dưới)"
                    >
                      {batchBilingualProgress ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{batchBilingualProgress || 'Chuyển bài cũ → Song ngữ EN/VI'}</span>
                    </button>

                    {pendingApprovalPosts.length > 0 && (
                      <button
                        type="button"
                        onClick={handleApproveAllPendingPosts}
                        disabled={Boolean(batchApprovalProgress) || Boolean(approvingPostId)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {batchApprovalProgress ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{batchApprovalProgress}</span>
                          </>
                        ) : (
                          <>
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Duyệt &amp; Hẹn giờ tất cả ({pendingApprovalPosts.length} bài kèm Poster)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    {
                      id: 'pending_approval' as const,
                      label: `Chờ Admin duyệt (${pendingApprovalPosts.length})`,
                      highlight: pendingApprovalPosts.length > 0,
                    },
                    { id: 'all' as const, label: `Tất cả (${posts.length})`, highlight: false },
                    {
                      id: 'scheduled' as const,
                      label: `Đã hẹn giờ FB (${posts.filter((p) => p.status === 'scheduled').length})`,
                      highlight: false,
                    },
                    {
                      id: 'published' as const,
                      label: `Đã đăng (${posts.filter((p) => p.status === 'published').length})`,
                      highlight: false,
                    },
                    {
                      id: 'draft' as const,
                      label: `Nháp (${posts.filter((p) => p.status === 'draft').length})`,
                      highlight: false,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCalendarFilter(f.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition ${
                        calendarFilter === f.id
                          ? f.id === 'pending_approval'
                            ? 'bg-amber-500 text-slate-950 font-extrabold'
                            : 'bg-slate-900 text-white'
                          : f.highlight
                            ? 'bg-amber-100 text-amber-950 border border-amber-300 hover:bg-amber-200'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Nguồn: {dataSource === 'cloud' ? 'Cloud Firestore' : 'Bộ nhớ máy'}
                  </span>
                  <button
                    type="button"
                    onClick={loadAllData}
                    disabled={isLoadingData}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
                    Làm mới
                  </button>
                </div>
              </div>

              {filteredPosts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
                  <CalendarClock className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-extrabold text-slate-800">Chưa có bài viết nào trong mục này</p>
                  <p className="text-xs text-slate-600">
                    Bấm <strong>Tạo lịch 5 bài chờ duyệt</strong> ở phía trên hoặc mở tab <strong>Tạo Bài &amp; Poster AI</strong> để soạn bài lẻ.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('composer')}
                    className="mt-2 min-h-[38px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    + Tạo bài viết AI ngay
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredPosts.map((post) => {
                    const isPending = post.status === 'pending_approval';
                    const isApprovingThis = approvingPostId === post.id;
                    const statusBadge =
                      post.status === 'published'
                        ? { cls: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Đã đăng Fanpage' }
                        : post.status === 'pending_approval'
                          ? { cls: 'bg-amber-100 text-amber-950 border-amber-300', label: 'Chờ Admin duyệt' }
                          : post.status === 'scheduled'
                            ? { cls: 'bg-indigo-100 text-indigo-800 border-indigo-200', label: 'Đã hẹn giờ Facebook' }
                            : post.status === 'failed'
                              ? { cls: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Lỗi đăng' }
                              : { cls: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Bản nháp' };

                    return (
                      <div
                        key={post.id}
                        className={`rounded-2xl border p-3.5 sm:p-4 space-y-2.5 shadow-2xs ${
                          isPending ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${statusBadge.cls}`}
                              >
                                {statusBadge.label}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 text-[11px] font-bold">
                                {LEVEL_LABELS[post.educationLevel]}
                              </span>
                              {post.week > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-900 text-[11px] font-bold">
                                  Tuần {post.week}
                                </span>
                              )}
                              <span className="text-[11px] text-slate-500 font-semibold">
                                Đã chia sẻ {post.postedGroupIds.length} nhóm
                              </span>
                            </div>
                            <h4 className="text-sm font-extrabold text-slate-900 leading-snug">{post.title}</h4>
                            <p className={`text-xs text-slate-700 mt-1 whitespace-pre-line ${isPending ? 'line-clamp-4' : 'line-clamp-2'}`}>
                              {post.fanpageContent}
                            </p>
                          </div>

                          <div className="text-right text-[11px] text-slate-500 shrink-0 space-y-0.5">
                            {(post.status === 'scheduled' || isPending) && post.scheduledAtMs > 0 && (
                              <p className={`font-extrabold ${isPending ? 'text-amber-800' : 'text-indigo-700'}`}>
                                {isPending ? 'Dự kiến: ' : 'Lịch tự động: '}
                                {formatViDateTime(post.scheduledAtMs)}
                              </p>
                            )}
                            {isPending && post.scheduledAtMs > 0 && !isTeacherGoldenHourVn(post.scheduledAtMs) && (
                              <p className="text-[10px] font-bold text-rose-700">
                                Ngoài giờ vàng · Khi duyệt sẽ tự dời về 06:45 / 11:50 / 20:00
                              </p>
                            )}
                            {post.status === 'published' && post.publishedAtMs > 0 && (
                              <p className="font-bold text-emerald-700">Đăng lúc: {formatViDateTime(post.publishedAtMs)}</p>
                            )}
                            <p>Cập nhật: {formatViDateTime(post.updatedAtMs)}</p>
                          </div>
                        </div>

                        {/* Quick Golden Time Slot Adjuster for Pending Posts */}
                        {isPending && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-amber-200/70">
                            <span className="text-[11px] font-extrabold text-amber-950">Đổi khung giờ vàng:</span>
                            {goldenSlotOptions.slice(0, 3).map((slot) => (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => handleUpdatePendingPostSchedule(post, slot.timestampMs)}
                                className="px-2 py-0.5 rounded-md bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 text-[11px] font-bold cursor-pointer"
                              >
                                {slot.shortLabel}
                              </button>
                            ))}
                            <input
                              type="datetime-local"
                              value={toDatetimeLocalValue(post.scheduledAtMs || goldenSlotOptions[0]?.timestampMs || Date.now() + 2 * 60 * 60 * 1000)}
                              onChange={(e) => {
                                const ms = new Date(e.target.value).getTime();
                                if (Number.isFinite(ms)) handleUpdatePendingPostSchedule(post, ms);
                              }}
                              className="px-2 py-0.5 rounded-md bg-white border border-amber-300 text-[11px] font-bold text-slate-800"
                              aria-label="Chọn giờ đăng dự kiến"
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isPending && (
                              <button
                                type="button"
                                onClick={() => handleApproveAndSchedulePost(post)}
                                disabled={isApprovingThis || Boolean(batchApprovalProgress)}
                                className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                {isApprovingThis ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCheck className="w-3.5 h-3.5" />
                                )}
                                <span>Duyệt &amp; Hẹn giờ tự động (kèm Poster)</span>
                              </button>
                            )}
                            {post.status !== 'published' && !isAlreadyBilingualShort(post.fanpageContent) && (
                              <button
                                type="button"
                                onClick={() => handleConvertSavedPostToBilingual(post)}
                                disabled={convertingSavedPostId === post.id || Boolean(batchBilingualProgress)}
                                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                {convertingSavedPostId === post.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5" />
                                )}
                                <span>Song ngữ EN → VI</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleLoadPostIntoComposer(post)}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Sửa bài &amp; Poster</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPostIdForComments(post.id);
                                setActiveTab('comments');
                                setStatusMessage(null);
                              }}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Bình luận mở rộng
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCampaignIdForGroups(post.id);
                                setActiveTab('groups');
                              }}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" />
                              Hội nhóm ({post.groupVariants.length} mẫu)
                            </button>
                            {post.status !== 'published' && (
                              <button
                                type="button"
                                onClick={() => handlePublishToFanpage('immediate', post)}
                                disabled={isPublishingFb || isApprovingThis}
                                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Send className="w-3.5 h-3.5" />
                                Đăng ngay
                              </button>
                            )}
                            {post.fbPostId && /^[0-9_]+$/.test(post.fbPostId) && (
                              <a
                                href={`https://www.facebook.com/${post.fbPostId}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold flex items-center gap-1"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Xem trên Facebook
                              </a>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isPending ? 'Từ chối / Xóa' : 'Xóa'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB 2.5: EXTENDED INTERACTIVE COMMENTS (Q&A & SEEDING) ===================== */}
          {activeTab === 'comments' && (
            <MarketingExtendedCommentsPanel
              posts={posts}
              initialPostId={selectedPostIdForComments}
              authToken={authToken}
              hasAnyFbCredsReady={hasAnyFbCredsReady}
              sessionPageId={sessionPageId}
              sessionPageToken={sessionPageToken}
              onEnsureCloudAdminAuth={async () => {
                if ((!authToken || authToken.startsWith('local_')) && !isFirebaseAdminUser(auth.currentUser)) {
                  const fbUser = await signInFirebaseAdminPopup();
                  if (isFirebaseAdminUser(fbUser)) {
                    setCloudConnected(true);
                  }
                }
              }}
              onOpenConnectTab={() => setActiveTab('connect')}
              onNotify={notify}
            />
          )}

          {/* ===================== TAB 2.6: FANPAGE POSTS & DIRECT INTERACTION ===================== */}
          {activeTab === 'fanpage_feed' && (
            <MarketingFanpageInteractPanel
              authToken={authToken}
              hasAnyFbCredsReady={hasAnyFbCredsReady}
              sessionPageId={sessionPageId}
              sessionPageToken={sessionPageToken}
              verifiedPage={verifiedPage}
              onEnsureCloudAdminAuth={async () => {
                if ((!authToken || authToken.startsWith('local_')) && !isFirebaseAdminUser(auth.currentUser)) {
                  const fbUser = await signInFirebaseAdminPopup();
                  if (isFirebaseAdminUser(fbUser)) {
                    setCloudConnected(true);
                  }
                }
              }}
              onOpenConnectTab={() => setActiveTab('connect')}
              onNotify={notify}
              onUnansweredCountChange={setFanpageUnansweredCount}
            />
          )}

          {/* ===================== TAB 2.75: FACEBOOK & ZALO GROUP ENGAGEMENT HUB ===================== */}
          {activeTab === 'engagement' && (
            <MarketingGroupEngagementPanel
              authToken={authToken}
              verifiedPageLink={verifiedPage?.link || ''}
              selectedIntlRegion={internationalTimeRegion}
              onChangeIntlRegion={setInternationalTimeRegion}
              onScheduleInternationalSlot={(tsMs, summaryLabel) => {
                setScheduleDatetime(toDatetimeLocalValue(tsMs));
                setIsInternationalScheduleMode(true);
                setActiveTab('composer');
                notify(
                  'success',
                  `Đã hẹn sẵn khung giờ lịch sự quốc tế (${summaryLabel}) trong trình soạn Fanpage!`
                );
              }}
              onEnsureCloudAdminAuth={async () => {
                if ((!authToken || authToken.startsWith('local_')) && !isFirebaseAdminUser(auth.currentUser)) {
                  const fbUser = await signInFirebaseAdminPopup();
                  if (isFirebaseAdminUser(fbUser)) {
                    setCloudConnected(true);
                  }
                }
              }}
              onLoadIntoComposer={(payload) => {
                setEditingPostId(null);
                setTitle(payload.title);
                setTopic(payload.title);
                setEducationLevel('all');
                setKeywords([]);
                setHashtags(payload.hashtags);
                setFanpageContent(payload.fanpageContent);
                setFirstCommentCta(payload.firstCommentCta);
                setGroupVariants([]);
                setAttachLink(payload.attachLink);
                setIncludeLinkInPost(true);
                setActiveVariantIdx(0);
                const derived = derivePosterDraftFromContent({
                  title: payload.title,
                  topic: payload.title,
                  fanpageContent: payload.fanpageContent,
                  week,
                  educationLevel: 'all',
                });
                setPosterConfig((prev) => ({ ...prev, ...derived, customImageDataUrl: '' }));
                setPosterNeedsAnalysis(true);
                setPosterAnalysisNote('');
                setVideoConfig((prev) => ({
                  ...deriveVideoStoryboardFromContent({
                    title: payload.title,
                    topic: payload.title,
                    fanpageContent: payload.fanpageContent,
                  }),
                  aspectRatio: prev.aspectRatio,
                }));
                setVideoAnalysisNote('');
                setActiveTab('composer');
                notify('success', `Đã nạp bài "${payload.title}" vào tab Tạo Bài & Poster AI!`);
              }}
              onNotify={notify}
            />
          )}

          {/* ===================== TAB 3: TEACHER GROUPS 1-TAP ROTATION ===================== */}
          {activeTab === 'groups' && (
            <div className="space-y-4">
              {/* Anti-spam Safety Guidance */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950 leading-relaxed space-y-1">
                  <p className="font-extrabold">
                    Cơ chế Đăng Hội Nhóm Giáo Viên 1 Chạm (0 Đồng · An toàn tuyệt đối cho tài khoản Facebook)
                  </p>
                  <p>
                    Mỗi lần bấm <strong>Copy mẫu mới &amp; Mở nhóm</strong>, hệ thống tự xoay sang 1 phiên bản bài viết khác (Mẫu #1 → #4), ghi nhớ ngày đăng và nhắc chờ đủ chu kỳ (mặc định 5 ngày) để tránh bị Facebook đánh dấu spam hay chặn duyệt bài.
                  </p>
                </div>
              </div>

              {/* Campaign Picker + Add Group Trigger */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    Chọn chiến dịch bài viết đang dùng để chia sẻ sang các Hội nhóm:
                  </label>
                  {posts.length > 0 ? (
                    <select
                      value={selectedCampaignForGroups?.id || ''}
                      onChange={(e) => setSelectedCampaignIdForGroups(e.target.value)}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900"
                    >
                      {posts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.groupVariants.length} mẫu chống spam)
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-amber-800 font-semibold">
                      Chưa có bài viết đã lưu — hãy tạo và lưu 1 bài ở tab <strong>Tạo Bài AI</strong> trước.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {selectedCampaignForGroups?.firstCommentCta && (
                    <button
                      type="button"
                      onClick={() =>
                        copyTextWithFeedback(
                          selectedCampaignForGroups.firstCommentCta,
                          'grp_cmt_cta',
                          'Đã sao chép Bình luận #1 gắn link app!'
                        )
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedKey === 'grp_cmt_cta' ? <Check className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5" />}
                      Copy bình luận link
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowAddGroupForm((v) => !v)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm Hội Nhóm</span>
                  </button>
                </div>
              </div>

              {/* Add Group Form */}
              {showAddGroupForm && (
                <form
                  onSubmit={handleAddTeacherGroup}
                  className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3"
                >
                  <h4 className="text-xs font-extrabold text-slate-900">Thêm Hội Nhóm Giáo Viên Facebook</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Tên Hội nhóm *</label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        placeholder="VD: Cộng đồng Giáo viên GDTC Việt Nam"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Link Hội nhóm Facebook (https://www.facebook.com/groups/...) *
                      </label>
                      <input
                        type="url"
                        required
                        maxLength={320}
                        value={newGroupUrl}
                        onChange={(e) => setNewGroupUrl(e.target.value)}
                        placeholder="https://www.facebook.com/groups/giaoviengdtc"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Phân loại</label>
                      <select
                        value={newGroupCategory}
                        onChange={(e) => setNewGroupCategory(e.target.value as TeacherGroupCategory)}
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                      >
                        {Object.entries(GROUP_CATEGORY_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Quy mô (tùy chọn)</label>
                      <input
                        type="text"
                        maxLength={40}
                        value={newGroupMembers}
                        onChange={(e) => setNewGroupMembers(e.target.value)}
                        placeholder="VD: 28K thành viên"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Chờ (ngày)</label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={newGroupCooldown}
                        onChange={(e) => setNewGroupCooldown(Number(e.target.value) || 5)}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Ghi chú nhóm</label>
                      <input
                        type="text"
                        maxLength={300}
                        value={newGroupNotes}
                        onChange={(e) => setNewGroupNotes(e.target.value)}
                        placeholder="VD: Không gắn link trên bài"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddGroupForm(false)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingGroup}
                      className="min-h-[36px] px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {isSavingGroup ? 'Đang lưu...' : 'Lưu Hội nhóm'}
                    </button>
                  </div>
                </form>
              )}

              {/* Groups List */}
              {groups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
                  <Users className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-extrabold text-slate-800">Chưa có Hội nhóm Giáo viên nào được lưu</p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Bấm <strong>+ Thêm Hội Nhóm</strong> để lưu sẵn đường dẫn các nhóm Giáo viên GDTC, Tiểu học, THCS, THPT bạn đang tham gia — sau đó mỗi tuần chỉ mất vài giây để copy biến thể mới &amp; chia sẻ an toàn.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {groups.map((group) => {
                    const cooldown = getGroupCooldownInfo(group);
                    const nextVar = getNextVariantForGroup(group, selectedCampaignForGroups);
                    const alreadySharedThis = Boolean(
                      selectedCampaignForGroups?.postedGroupIds.includes(group.id)
                    );
                    const safeHref = isValidFacebookGroupUrl(group.url) ? group.url : '#';

                    return (
                      <div
                        key={group.id}
                        className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 shadow-2xs flex flex-col justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="text-sm font-extrabold text-slate-900 truncate">{group.name}</h4>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 text-[10.5px] font-bold">
                                  {GROUP_CATEGORY_LABELS[group.category]}
                                </span>
                                {group.memberCountLabel && (
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    {group.memberCountLabel}
                                  </span>
                                )}
                                <span className="text-[11px] text-slate-500">· Đã đăng {group.postCount} lần</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteGroup(group.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                              title="Xóa hội nhóm"
                              aria-label={`Xóa hội nhóm ${group.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-between gap-2 ${
                              cooldown.ready
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}
                          >
                            <span>{cooldown.label}</span>
                            {alreadySharedThis && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]">
                                Đã đăng bài này
                              </span>
                            )}
                          </div>

                          {group.notes && <p className="text-[11px] text-slate-600 italic">Ghi chú: {group.notes}</p>}

                          {selectedCampaignForGroups && (
                            <p className="text-[11px] text-slate-600">
                              Gợi ý xoay vòng tiếp theo: <strong>Mẫu #{nextVar.idx + 1}</strong>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              handleCopyAndMarkGroupShared(group);
                            }}
                            className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition ${
                              selectedCampaignForGroups
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                                : 'bg-slate-200 text-slate-500 pointer-events-none'
                            }`}
                          >
                            {copiedKey === `grp_${group.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Đã copy Mẫu #{nextVar.idx + 1}!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Mẫu #{nextVar.idx + 1} &amp; Mở nhóm</span>
                                <ExternalLink className="w-3 h-3" />
                              </>
                            )}
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB 4: CROSS-APP BRIDGE & FREE FANPAGE CONNECTION ===================== */}
          {activeTab === 'connect' && (
            <div className="space-y-4">
              {/* Standalone Dedicated App, Cloud Firestore 2-Way Bridge & JSON Export/Import */}
              <MarketingExternalBridgePanel
                posts={posts}
                groups={groups}
                authToken={authToken}
                cloudConnected={cloudConnected}
                onConnectCloud={handleConnectCloudAdmin}
                onImportBundleData={handleImportBundleData}
                onCompanionAppChange={setCompanionApp}
                onNotify={(msg, tone) => notify(tone || 'info', msg)}
              />

              {/* Current Connection Status */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Link2 className="w-4 h-4 text-blue-600" />
                      Kết Nối Fanpage Facebook Miễn Phí (Meta Graph API)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Đăng thẳng &amp; hẹn giờ tự động lên chính Fanpage bạn quản trị với chi phí 0 đồng.
                    </p>
                  </div>
                  {serverStatus?.hasServerCredentials && (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
                      Đã cấu hình bí mật trên máy chủ ({serverStatus.maskedPageId})
                    </span>
                  )}
                </div>

                {verifiedPage && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-emerald-950 truncate">{verifiedPage.name}</p>
                        <p className="text-xs text-emerald-800">
                          Page ID: <span className="font-mono font-bold">{verifiedPage.id}</span>
                          {verifiedPage.followersCount !== null &&
                            ` · ${verifiedPage.followersCount.toLocaleString('vi-VN')} người theo dõi`}
                          {verifiedSource === 'server_env' ? ' · Nguồn: Settings > Secrets' : ' · Phiên thử nghiệm hiện tại'}
                        </p>
                      </div>
                    </div>
                    <a
                      href={verifiedPage.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-bold inline-flex items-center gap-1"
                    >
                      Mở Fanpage
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {discoveredPages.length > 1 && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 space-y-2">
                    <p className="text-xs font-extrabold text-blue-950">
                      Tìm thấy {discoveredPages.length} Fanpage bạn quản trị — bấm chọn Fanpage muốn đăng bài:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {discoveredPages.map((p) => {
                        const isSelected = verifiedPage?.id === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleVerifyFanpage(p.id)}
                            disabled={isVerifyingPage}
                            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                              isSelected
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-slate-800 border-blue-200 hover:border-blue-400'
                            }`}
                          >
                            {p.name} ({p.id})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Session-only test form (never persisted in browser storage or Firestore) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Facebook Page ID (tự động nhận từ Token)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={sessionPageId}
                      onChange={(e) => setSessionPageId(e.target.value.replace(/[^0-9]/g, '').slice(0, 32))}
                      placeholder="Có thể để trống — hệ thống tự nhận"
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-8">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Page Access Token (chỉ giữ tạm trong phiên làm việc này, không lưu vào trình duyệt)
                    </label>
                    <div className="relative">
                      <input
                        type={showTokenText ? 'text' : 'password'}
                        value={sessionPageToken}
                        onChange={(e) => setSessionPageToken(e.target.value.trim())}
                        autoComplete="off"
                        placeholder={
                          serverStatus?.hasServerCredentials
                            ? 'Đang dùng Token cố định trong Settings > Secrets'
                            : 'Dán Page Access Token lấy từ Meta Graph API Explorer...'
                        }
                        className="w-full min-h-[40px] pl-3 pr-10 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTokenText((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                        aria-label={showTokenText ? 'Ẩn token' : 'Hiện token'}
                      >
                        {showTokenText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] text-slate-600 max-w-xl">
                    <strong>Mẹo bảo mật &amp; tiện lợi:</strong> Bạn không cần dùng web ngoài tìm ID — chỉ cần dán đúng Token rồi bấm kiểm tra để hệ thống tự lấy đúng Page ID thật từ Facebook. Khi đã ổn định, lưu vào <code className="px-1 py-0.5 bg-slate-100 rounded font-mono">FACEBOOK_PAGE_ID</code> và <code className="px-1 py-0.5 bg-slate-100 rounded font-mono">FACEBOOK_PAGE_ACCESS_TOKEN</code> trong <strong>Settings &gt; Secrets</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleVerifyFanpage()}
                    disabled={isVerifyingPage || !hasAnyFbCredsReady}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isVerifyingPage ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    <span>Kiểm tra kết nối Fanpage</span>
                  </button>
                </div>
              </div>

              {/* 3-Minute Free Setup Guide */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowSetupGuide((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-indigo-50/80"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-indigo-950">
                    Hướng dẫn 4 bước lấy Page ID &amp; Page Access Token miễn phí trong 3 phút
                  </span>
                  {showSetupGuide ? (
                    <ChevronUp className="w-4 h-4 text-indigo-700 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-indigo-700 shrink-0" />
                  )}
                </button>

                {showSetupGuide && (
                  <div className="px-4 pb-4 space-y-2.5 text-xs text-slate-800 leading-relaxed border-t border-indigo-100 pt-3">
                    <ol className="list-decimal pl-5 space-y-2">
                      <li>
                        Mở{' '}
                        <a
                          href="https://developers.facebook.com/apps/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-700 font-bold underline inline-flex items-center gap-0.5"
                        >
                          developers.facebook.com/apps
                          <ExternalLink className="w-3 h-3" />
                        </a>{' '}
                        → bấm <strong>Create App (Tạo ứng dụng)</strong> → chọn loại <strong>Other / Business (Doanh nghiệp)</strong> → đặt tên bất kỳ (VD: <em>PE SmartPlan Fanpage</em>). Hoàn toàn miễn phí và <strong>không cần gửi duyệt công khai</strong> khi chỉ đăng lên Fanpage của chính bạn.
                      </li>
                      <li>
                        Mở công cụ{' '}
                        <a
                          href="https://developers.facebook.com/tools/explorer/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-700 font-bold underline inline-flex items-center gap-0.5"
                        >
                          Graph API Explorer
                          <ExternalLink className="w-3 h-3" />
                        </a>{' '}
                        → ở cột phải chọn <strong>Meta App</strong> vừa tạo → mục <strong>User or Page</strong> chọn <strong>Get Page Access Token</strong> → cấp đủ 3 quyền: <code className="px-1 bg-white rounded border border-indigo-200 font-mono">pages_manage_posts</code>, <code className="px-1 bg-white rounded border border-indigo-200 font-mono">pages_read_engagement</code> và <code className="px-1 bg-white rounded border border-indigo-200 font-mono">pages_manage_engagement</code> (để đăng &amp; trả lời bình luận tự động).
                      </li>
                      <li>
                        Chọn đúng <strong>Fanpage PE SmartPlan</strong> của bạn trong danh sách thả xuống <strong>User or Page</strong> → sao chép chuỗi <strong>Access Token</strong>. (Muốn Token dùng lâu dài 60 ngày/không hết hạn, mở{' '}
                        <a
                          href="https://developers.facebook.com/tools/debug/accesstoken/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-700 font-bold underline"
                        >
                          Access Token Debugger
                        </a>{' '}
                        và bấm <strong>Extend Access Token</strong>).
                      </li>
                      <li>
                        Lấy <strong>Page ID</strong> (dãy số của Fanpage trong phần <em>Giới thiệu → Tính minh bạch của Trang</em> trên Facebook) rồi dán vào ô phía trên và bấm <strong>Kiểm tra kết nối Fanpage</strong> để dùng thử ngay!
                      </li>
                    </ol>
                  </div>
                )}
              </div>

              {/* Multi-Search-Engine Indexing (Bing, DuckDuckGo, Yahoo, Yandex, Cốc Cốc, Google) */}
              <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/60 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
                      <Radio className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Đẩy lập chỉ mục đa công cụ tìm kiếm (Bing · DuckDuckGo · Yahoo · Yandex · Cốc Cốc)</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Google và Bing dùng hai hệ thống lập chỉ mục riêng. Bấm <strong>Gửi IndexNow ngay</strong> sau khi cập nhật lên Vercel để thông báo tức thì cho <strong>Bing, DuckDuckGo, Yahoo, Ecosia, Yandex, Naver &amp; ChatGPT Search</strong> quét cả 2 tên miền.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isPingingIndexNow}
                    onClick={async () => {
                      setIsPingingIndexNow(true);
                      try {
                        const resp = await pingIndexNowSearchEngines(authToken);
                        setIndexNowResults(resp.results);
                        notify(resp.success ? 'success' : 'info', resp.message);
                      } catch (err: any) {
                        notify('error', String(err?.message || 'Không thể gửi IndexNow lúc này.'));
                      } finally {
                        setIsPingingIndexNow(false);
                      }
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isPingingIndexNow ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Gửi IndexNow ngay</span>
                  </button>
                </div>

                {indexNowResults && indexNowResults.length > 0 && (
                  <div className="space-y-1.5">
                    {indexNowResults.map((item) => (
                      <div
                        key={item.host}
                        className={`rounded-xl border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                          item.ok
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : 'bg-amber-50 border-amber-200 text-amber-950'
                        }`}
                      >
                        <div className="font-bold">
                          {item.ok ? '✓' : '⚠️'} {item.host}
                        </div>
                        <div className="text-[11px] opacity-90">{item.message}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-100 text-[11px]">
                  <span className="font-bold text-slate-700">Cổng gửi Sitemap nhanh:</span>
                  <a
                    href="https://www.bing.com/webmasters"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 text-slate-800 font-bold inline-flex items-center gap-1"
                  >
                    <span>Bing Webmaster (Nhập 1 chạm từ Google)</span>
                    <ExternalLink className="w-3 h-3 text-emerald-600" />
                  </a>
                  <a
                    href="https://search.google.com/search-console"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-slate-800 font-bold inline-flex items-center gap-1"
                  >
                    <span>Google Search Console</span>
                    <ExternalLink className="w-3 h-3 text-blue-600" />
                  </a>
                  <a
                    href="https://webmaster.coccoc.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-green-400 text-slate-800 font-bold inline-flex items-center gap-1"
                  >
                    <span>Cốc Cốc Webmaster</span>
                    <ExternalLink className="w-3 h-3 text-green-600" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
