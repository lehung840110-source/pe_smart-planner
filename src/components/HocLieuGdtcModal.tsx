import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  RefreshCw,
  ExternalLink,
  BookOpen,
  PanelRightOpen,
  PanelRightClose,
  Upload,
  ClipboardPaste,
  Save,
  FilePlus2,
  Trash2,
  CheckCircle2,
  Image as ImageIcon,
  Sparkles,
  Film,
  Wand2,
  Download,
  Loader2,
  AlertCircle,
  Search,
  Layers,
  Clapperboard,
  FolderOpen,
  ArrowRight,
  Play,
  History,
  FileText,
  Clock,
  Check,
  Eye,
  Lock,
  Volume2,
  Music,
  Plus,
  ChevronUp,
  ChevronDown,
  Mic,
  Scissors,
  Activity,
  Square,
  Users,
} from 'lucide-react';
import { GradeLevel, ImageCategory, SgkImageItem, SubFolderType } from '../types/gdtc';
import { getAppStateDB, setAppStateDB } from '../utils/db';
import {
  downloadHighQualityImage,
  downloadStandardLessonImage,
} from '../utils/hocLieuImageDownload';
import {
  applySmartPlanImageWatermark,
  downloadVideoWithWatermarkFallback,
} from '../utils/smartPlanWatermark';
import { HdDownloadLockedModal } from './HdDownloadLockedModal';
import { FeatureLockedNoticeModal } from './FeatureLockedNoticeModal';
import type { AppFeatureKey } from '../utils/featureAccess';
import {
  TeacherVoiceInputControl,
  type TeacherCustomAudioClip,
} from './TeacherVoiceInputControl';
import { TacticalMotionDiagramStudio } from './TacticalMotionDiagramStudio';
import { renderFreePeStoryboardVideo } from '../utils/freePeVideoRenderer';
import {
  deleteHocLieuVideoFromDB,
  formatVideoFileSize,
  loadSavedHocLieuVideos,
  saveHocLieuVideoToDB,
} from '../utils/hocLieuVideoStore';
import { useAppConfig } from '../contexts/AppConfigContext';

const HOC_LIEU_TIER_STORAGE_KEY = 'pe_smartplan_hoclieu_tier_mode_v1';

export const HOC_LIEU_GDTC_URL = 'https://x-ng-in-40-60-ng-t-c-ph-i-h-p.ai.studio/';
const HISTORY_DB_KEY = 'hoc_lieu_ai_history_v1';
const VIDEO_HISTORY_DB_KEY = 'hoc_lieu_ai_video_history_v1';
const MAX_HISTORY_ITEMS = 40;
const MAX_VIDEO_HISTORY_ITEMS = 12;

type StudioTab = 'ai' | 'motion_diagram' | 'extractor';
type StageView = 'detail' | 'history';
type EducationLevelKey = 'primary' | 'thcs' | 'thpt';
type GenerateMode = 'image' | 'video' | 'both';
type ImageStylePreset = 'sgk_vector' | 'photo_court' | 'sequence_4beat' | 'poster_print';
type VideoMotionPreset =
  | 'step_hold_3s'
  | 'standard_demo'
  | 'slow_motion'
  | 'school_practice'
  | 'front_side_clear';
type ImageAspectRatio = '4:3' | '1:1' | '16:9' | '3:4' | '9:16';
type ImageResolution = '1K' | '2K' | '4K';
type VideoAspectRatio = '16:9' | '9:16';
type VideoDuration = '5s' | '6s' | '8s' | '10s' | '12s' | '15s' | '20s' | '25s' | '30s';
type SceneDuration = '5s' | '6s' | '8s' | '10s' | '12s' | '15s';
type VideoResolution = '720p' | '1080p' | '4k';
type TeacherVoiceGender = 'female' | 'male' | 'custom' | 'none';
type PePerformerType = 'hoc_sinh' | 'thay_giao' | 'co_giao' | 'ca_lop';
type PeBgmMood = 'featured_remix' | 'upbeat_primary' | 'energetic_sport' | 'custom_file' | 'none';
type VideoWorkflowMode = 'single' | 'storyboard';
type PeContentCategory = 'technique' | 'game';
type PeCourtDistancePreset = 'auto' | 'compact' | 'standard_8m' | 'wide_12m';

interface UploadedBgmTrack {
  id: string;
  name: string;
  sizeBytes: number;
  durationSec?: number;
  dataUrl: string;
  mimeType: string;
}

const FEATURED_PE_BGM_URL = '/audio/pe_bgm_featured_remix.mp3';

const PERFORMER_OPTIONS: Array<{
  id: PePerformerType;
  label: string;
  badge: string;
  desc: string;
}> = [
  {
    id: 'hoc_sinh',
    label: 'Học sinh',
    badge: '',
    desc: '1 học sinh làm mẫu chuẩn đồng phục GDTC theo cấp học đã chọn.',
  },
  {
    id: 'thay_giao',
    label: 'Thầy giáo',
    badge: 'Thầy giáo thị phạm',
    desc: 'Thầy giáo GDTC Việt Nam mặc đồ thể thao, còi đeo cổ trực tiếp thị phạm chuẩn kỹ thuật.',
  },
  {
    id: 'co_giao',
    label: 'Cô giáo',
    badge: 'Cô giáo thị phạm',
    desc: 'Cô giáo GDTC Việt Nam trang phục thể thao gọn gàng trực tiếp làm mẫu trên sân trường.',
  },
  {
    id: 'ca_lop',
    label: 'Tập cả lớp',
    badge: 'Tập cả lớp',
    desc: 'Góc quay rộng toàn đội hình 3 hàng ngang (12–16 học sinh) cùng thầy/cô hô nhịp tập đồng loạt.',
  },
];
type VideoSceneRole =
  | 'slow_breakdown'
  | 'realtime_flow'
  | 'game_setup'
  | 'game_action'
  | 'game_finish'
  | 'intro_ready'
  | 'main_technique'
  | 'return_finish';

interface PeSceneBible {
  contentCategory: PeContentCategory;
  settingDescription?: string;
  allowedEquipment?: string[];
  forbiddenElements?: string[];
  charactersAndFormation?: string;
  physicsAndTempo?: string;
}

interface StoryboardSceneTemplate {
  title: string;
  role: VideoSceneRole;
  duration: SceneDuration;
  visualPrompt: string;
  teacherScript: string;
}

interface StoryboardSceneItem extends StoryboardSceneTemplate {
  id: string;
  status: 'idle' | 'generating' | 'completed' | 'failed';
  jobId?: string;
  videoUrl?: string;
  elapsedSec?: number;
  error?: string;
  customAudio?: TeacherCustomAudioClip | null;
}

interface ReferenceAnalysisDetails {
  contentCategory?: PeContentCategory;
  title: string;
  suggestedTopic?: string;
  postureAnalysis: string;
  keyTeachingPoints: string;
  sgkTechnicalGuide?: string;
  teacherCommandScript?: string;
  imagePrompt: string;
  videoPrompt: string;
  sceneBible?: PeSceneBible;
  storyboardScenes?: StoryboardSceneTemplate[];
  analyzedAt: number;
}

interface GeneratedImageAsset {
  id: string;
  title: string;
  imageDataUrl: string;
  resolution: ImageResolution;
  aspectRatio: ImageAspectRatio;
  stylePreset: ImageStylePreset;
  educationLevel: EducationLevelKey;
  sportTopic: string;
  grade: GradeLevel;
  folder: SubFolderType;
  createdAt: number;
  savedToLibrary?: boolean;
  savedAuto?: boolean;
  savedLibraryId?: string;
  watermarked?: boolean;
  referenceImageUrl?: string | null;
  referenceLabel?: string;
  imagePrompt?: string;
  videoPrompt?: string;
  analysisDetails?: ReferenceAnalysisDetails | null;
  modelNotes?: string;
}

interface GeneratedVideoAsset {
  id: string;
  jobId: string;
  title: string;
  videoUrl: string;
  resolution: VideoResolution;
  aspectRatio: VideoAspectRatio;
  duration: VideoDuration;
  motionPreset: VideoMotionPreset;
  watermarked?: boolean;
  hasVoiceover?: boolean;
  hasBgm?: boolean;
  sceneCount?: number;
  durationSec?: number;
  canExtend?: boolean;
  voiceLabel?: string;
  savedToLocalDb?: boolean;
  mimeType?: string;
  sizeBytes?: number;
  remoteVideoUrl?: string;
  createdAt: number;
}

interface HocLieuGdtcModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultGrade?: GradeLevel | number;
  educationLevel?: EducationLevelKey;
  libraryImages?: SgkImageItem[];
  initialReferenceImage?: SgkImageItem | null;
  canDownloadHighQuality?: boolean;
  canCreateAiHd?: boolean;
  canUseImageScan?: boolean;
  isAdminOwner?: boolean;
  authToken?: string | null;
  onOpenContactUpgrade?: () => void;
  onSaveToLibrary?: (newImg: SgkImageItem) => void;
  onReplaceLibraryImage?: (oldId: string, updatedImg: SgkImageItem) => void;
  onSaveAndAttachToLesson?: (newImg: SgkImageItem) => void;
  showToast?: (msg: string) => void;
}

const FOLDER_OPTIONS: Array<{
  folder: SubFolderType;
  category: ImageCategory;
  label: string;
}> = [
  { folder: 'kyThuat', category: 'dong_tac', label: 'Kỹ thuật động tác' },
  { folder: 'khoiDong', category: 'khoi_dong', label: 'Khởi động chung' },
  { folder: 'troChoiKhoiDong', category: 'tro_choi_khoi_dong', label: 'Trò chơi khởi động' },
  { folder: 'luyenTap', category: 'tap_luyen', label: 'Luyện tập' },
  { folder: 'troChoi', category: 'tro_choi', label: 'Trò chơi vận động' },
  { folder: 'vanDung', category: 'van_dung', label: 'Vận dụng & Câu hỏi' },
];

const EDUCATION_LEVELS: Array<{ key: EducationLevelKey; label: string; short: string }> = [
  { key: 'primary', label: 'Tiểu học (Lớp 1–5)', short: 'Tiểu học' },
  { key: 'thcs', label: 'THCS (Lớp 6–9)', short: 'THCS' },
  { key: 'thpt', label: 'THPT (Lớp 10–12)', short: 'THPT' },
];

const SPORT_TOPICS: string[] = [
  'Bài thể dục',
  'Đội hình đội ngũ',
  'Điền kinh',
  'Bóng đá',
  'Bóng chuyền',
  'Bóng rổ',
  'Cầu lông',
  'Đá cầu',
  'Trò chơi vận động',
];

const IMAGE_STYLE_PRESETS: Array<{
  id: ImageStylePreset;
  label: string;
  desc: string;
}> = [
  {
    id: 'sgk_vector',
    label: 'Tranh SGK nền trắng',
    desc: 'Nét mực sắc nét, nền trắng tinh, chuẩn tranh GDPT 2018',
  },
  {
    id: 'photo_court',
    label: 'Ảnh sân tập thực tế',
    desc: 'Ảnh chụp chân thực ngoài sân tập trường học Việt Nam',
  },
  {
    id: 'sequence_4beat',
    label: 'Chuỗi động tác 4 nhịp',
    desc: 'Tách 4 tư thế liên tiếp kèm mũi tên hướng chuyển động',
  },
  {
    id: 'poster_print',
    label: 'Tranh in khổ lớn 300 DPI',
    desc: 'Độ tương phản cao, phù hợp in tranh treo 40×60 cm',
  },
];

const VIDEO_MOTION_PRESETS: Array<{
  id: VideoMotionPreset;
  label: string;
  desc: string;
  featured?: boolean;
}> = [
  {
    id: 'step_hold_3s',
    label: 'Tách từng cử động · Dừng giữ 3s (Chuẩn SGK)',
    desc: 'Chuyển dứt khoát từng nhịp rồi dừng đứng yên giữ tư thế 3s, 2 chân trụ chắc không di chuyển thừa',
    featured: true,
  },
  {
    id: 'standard_demo',
    label: 'Thị phạm liền nhịp',
    desc: 'Chuyển động đều, máy cố định rõ toàn thân để học sinh tập theo',
  },
  {
    id: 'slow_motion',
    label: 'Quay chậm kỹ thuật',
    desc: 'Phân tích chậm góc khớp, bước chân và điểm tiếp xúc',
  },
  {
    id: 'school_practice',
    label: 'Sân tập thực tế',
    desc: 'Không gian sân thể dục trường học sáng tự nhiên, sinh động',
  },
  {
    id: 'front_side_clear',
    label: 'Góc quay rõ tư thế',
    desc: 'Ánh sáng rõ sạch, tập trung tối đa vào biên độ động tác',
  },
];

const QUICK_SAMPLE_PROMPTS: Array<{
  title: string;
  sport: string;
  imagePrompt: string;
  videoPrompt: string;
}> = [
  {
    title: 'Động tác vươn thở bài thể dục',
    sport: 'Bài thể dục',
    imagePrompt:
      'Học sinh đứng chân trái bước sang ngang rộng bằng vai, hai tay đưa lên cao hình chữ V, lòng bàn tay hướng vào nhau, ngực ưỡn nhẹ, mắt nhìn theo tay, tư thế ngay ngắn đúng kỹ thuật.',
    videoPrompt:
      'Học sinh từ tư thế nghiêm bước chân trái sang ngang đồng thời đưa hai tay lên cao chữ V hít vào chậm rãi, sau đó hạ tay bắt chéo trước bụng cúi nhẹ đầu thở ra, thực hiện nhịp nhàng 2 lần.',
  },
  {
    title: 'Kỹ thuật xuất phát thấp chạy cự ly ngắn',
    sport: 'Điền kinh',
    imagePrompt:
      'Tư thế sẵn sàng xuất phát thấp trên đường chạy sân trường, hai bàn tay chống sau vạch xuất phát hình chữ V ngược, gối chân sau nhấc khỏi mặt sân, hông nâng cao hơn vai, mắt nhìn chếch trước.',
    videoPrompt:
      'Từ tư thế vào chỗ chuyển sang sẵn sàng nâng hông ổn định rồi đạp mạnh hai chân lao người ra trước, đánh tay tích cực trong 4 bước chạy lao đầu tiên.',
  },
  {
    title: 'Kỹ thuật đệm bóng thấp tay (Bóng chuyền)',
    sport: 'Bóng chuyền',
    imagePrompt:
      'Tư thế đệm bóng bằng hai tay trước thân, hai chân đứng rộng hơn vai khuỵu gối hạ thấp trọng tâm, hai cánh tay duỗi thẳng khép sát nhau tạo mặt phẳng cẳng tay tiếp xúc bóng.',
    videoPrompt:
      'Học sinh hạ thấp trọng tâm khuỵu gối, khóa thẳng hai khuỷu tay ghép cẳng tay đón và đẩy bóng chuyền lên cao phía trước một cách êm ái, giữ thăng bằng tốt.',
  },
];

function detectPeContentCategoryClient(
  sportTopic: string,
  titleOrPrompt: string,
  explicit?: PeContentCategory
): PeContentCategory {
  if (explicit === 'game' || explicit === 'technique') return explicit;
  const combined = `${sportTopic || ''} ${titleOrPrompt || ''}`.toLowerCase();
  if (
    combined.includes('trò chơi') ||
    combined.includes('tro choi') ||
    combined.includes('cướp cờ') ||
    combined.includes('cuop co') ||
    combined.includes('mèo đuổi chuột') ||
    combined.includes('nhảy ô') ||
    combined.includes('tiếp sức') ||
    combined.includes('kéo co') ||
    combined.includes('ném bóng trúng đích')
  ) {
    return 'game';
  }
  return 'technique';
}

function syncTeacherPronounInText(text: string, voiceGender: TeacherVoiceGender): string {
  if (!text || voiceGender === 'none' || voiceGender === 'custom') return text;
  if (voiceGender === 'male') {
    return text
      .replace(/\bHôm nay cô\b/g, 'Hôm nay thầy')
      .replace(/\bhôm nay cô\b/g, 'hôm nay thầy')
      .replace(/\bCô hướng dẫn\b/g, 'Thầy hướng dẫn')
      .replace(/\bcô hướng dẫn\b/g, 'thầy hướng dẫn')
      .replace(/\btheo cô\b/g, 'theo thầy')
      .replace(/\bnghe cô\b/g, 'nghe thầy');
  }
  return text
    .replace(/\bHôm nay thầy\b/g, 'Hôm nay cô')
    .replace(/\bhôm nay thầy\b/g, 'hôm nay cô')
    .replace(/\bThầy hướng dẫn\b/g, 'Cô hướng dẫn')
    .replace(/\bthầy hướng dẫn\b/g, 'cô hướng dẫn')
    .replace(/\btheo thầy\b/g, 'theo cô')
    .replace(/\bnghe thầy\b/g, 'nghe cô');
}

function estimateViSpeechSec(text: string): { words: number; approxSec: number } {
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const approxSec = words > 0 ? Math.max(1, Math.round((words / 3.1) * 10) / 10) : 0;
  return { words, approxSec };
}

function buildDefaultTeacherScript(
  title: string,
  sportTopic: string,
  voiceGender: TeacherVoiceGender,
  category?: PeContentCategory
): string {
  const pronoun = voiceGender === 'male' ? 'thầy' : 'cô';
  const name = title.trim() || sportTopic || 'bài tập thể dục';
  const resolvedCat = detectPeContentCategoryClient(sportTopic, name, category);
  if (resolvedCat === 'game') {
    return `Các em chú ý! Hôm nay ${pronoun} tổ chức ${name}. Hai đội vào vị trí, sẵn sàng... Bắt đầu! Nhanh nhẹn, quan sát tốt và thi đấu đúng luật nhé!`;
  }
  return `Các em chú ý! Hôm nay ${pronoun} hướng dẫn ${name}. Vào vị trí... Bắt đầu! Lần một thực hiện chậm rõ từng nhịp, lần hai nối liền mạch nhịp nhàng chuẩn kỹ thuật.`;
}

function buildDefaultStoryboardScenes(
  title: string,
  sportTopic: string,
  voiceGender: TeacherVoiceGender,
  baseVideoPrompt = '',
  explicitCategory?: PeContentCategory
): StoryboardSceneItem[] {
  const pronoun = voiceGender === 'male' ? 'thầy' : 'cô';
  const name = title.trim() || sportTopic || 'bài tập GDTC';
  const resolvedCat = detectPeContentCategoryClient(sportTopic, `${name} ${baseVideoPrompt}`, explicitCategory);
  const detailHint = baseVideoPrompt.trim() ? ` ${baseVideoPrompt.trim()}` : '';
  const ts = Date.now();

  if (resolvedCat === 'game') {
    return [
      {
        id: `sc_${ts}_1`,
        title: 'Cảnh 1: Đội hình chuẩn bị & Hiệu lệnh bắt đầu',
        role: 'game_setup',
        duration: '5s',
        visualPrompt: `Đúng bố trí sân chơi và đội hình theo Sách giáo viên cho ${name} trên sân trường thoáng sạch (chỉ vẽ đúng vạch kẻ và dụng cụ của trò chơi, không thêm khung thành hay cọc nấm thừa). Học sinh đứng sẵn sàng tư thế chuẩn bị, nghe hiệu lệnh liền lao người xuất phát nhanh nhẹn.`,
        teacherScript: `Các em chú ý! Hôm nay ${pronoun} tổ chức ${name}. Hai đội vào vị trí... Bắt đầu!`,
        status: 'idle',
      },
      {
        id: `sc_${ts}_2`,
        title: 'Cảnh 2: Diễn biến lượt chơi thực tế (Nhanh, chính xác)',
        role: 'game_action',
        duration: '8s',
        visualPrompt: `Tiếp nối liền mạch trên cùng sân chơi và đội hình Cảnh 1: học sinh thi đấu ở TỐC ĐỘ THẬT nhanh nhẹn, phản xạ linh hoạt, chạy bứt tốc chính xác theo đúng luật chơi SGV của ${name} (tuyệt đối không đi bộ chậm rãi, không thêm vật cản lạ).${detailHint}`,
        teacherScript: `Chạy nhanh, phản xạ linh hoạt, quan sát đối thủ và thực hiện thật chuẩn luật chơi nhé!`,
        status: 'idle',
      },
      {
        id: `sc_${ts}_3`,
        title: 'Cảnh 3: Ghi điểm & Kết thúc lượt chơi đúng luật',
        role: 'game_finish',
        duration: '5s',
        visualPrompt: `Tiếp nối trực tiếp trên cùng sân chơi và góc máy Cảnh 2: học sinh hoàn thành lượt chơi hợp lệ về vạch an toàn của đội mình, các bạn trong đội vỗ tay cổ vũ hào hứng (giữ nguyên sân, tuyệt đối không đổi bối cảnh hay thêm cọc nấm thừa).`,
        teacherScript: `Xuất sắc! Ghi điểm hợp lệ, cả lớp vỗ tay khen ngợi hai đội nào!`,
        status: 'idle',
      },
    ];
  }

  return [
    {
      id: `sc_${ts}_1`,
      title: 'Cảnh 1: Thị phạm chậm & Phân tích kỹ thuật chuẩn SGV',
      role: 'slow_breakdown',
      duration: '6s',
      visualPrompt: `Học sinh thị phạm mẫu trên sân trường thoáng sạch (chỉ có đúng vạch kẻ và dụng cụ thuộc bài ${name}, không có khung thành hay đồ vật thừa). Từ tư thế chuẩn bị chuẩn SGV, học sinh thực hiện CHẬM RÃI, tách rõ từng pha kỹ thuật để học sinh quan sát rõ góc khớp và tư thế.${detailHint}`,
      teacherScript: `Các em chú ý! ${pronoun === 'thầy' ? 'Thầy' : 'Cô'} hướng dẫn ${name}. Lần một, quan sát thật kỹ từng pha động tác chậm nhé!`,
      status: 'idle',
    },
    {
      id: `sc_${ts}_2`,
      title: 'Cảnh 2: Thực hiện liền mạch nhịp nhàng (Tốc độ thực tế)',
      role: 'realtime_flow',
      duration: '8s',
      visualPrompt: `Tiếp nối liền mạch trên CÙNG sân tập, học sinh và góc máy Cảnh 1: học sinh thực hiện lại toàn bộ kỹ thuật ${name} liền mạch, nhịp nhàng, dứt khoát đúng tốc độ và nhịp điệu thực tế ngoài sân tập rồi kết thúc cân bằng chuẩn SGV.`,
      teacherScript: `Lần hai, cả lớp quan sát động tác nối liền mạch, nhịp nhàng đúng tốc độ thực tế... Tốt lắm!`,
      status: 'idle',
    },
  ];
}

function parseGrade(val?: GradeLevel | number): GradeLevel {
  const n = Number(val);
  if (n === 1 || n === 2 || n === 3 || n === 4 || n === 5) return n;
  return 1;
}

function getFolderLabel(folder?: SubFolderType): string {
  return FOLDER_OPTIONS.find((f) => f.folder === folder)?.label || 'Kỹ thuật động tác';
}

function getStyleLabel(style?: ImageStylePreset): string {
  return IMAGE_STYLE_PRESETS.find((s) => s.id === style)?.label || 'Tranh SGK nền trắng';
}

function getLevelLabel(level?: EducationLevelKey): string {
  return EDUCATION_LEVELS.find((l) => l.key === level)?.label || 'Tiểu học (Lớp 1–5)';
}

function formatDateTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function inferSportTopicFromItem(item: SgkImageItem): string {
  const text = `${item.title || ''} ${item.caption || ''} ${item.folder || ''} ${item.category || ''}`.toLowerCase();
  if (item.folder === 'troChoi' || item.folder === 'troChoiKhoiDong' || text.includes('trò chơi')) {
    return 'Trò chơi vận động';
  }
  if (text.includes('bóng đá')) return 'Bóng đá';
  if (text.includes('bóng chuyền')) return 'Bóng chuyền';
  if (text.includes('bóng rổ')) return 'Bóng rổ';
  if (text.includes('cầu lông')) return 'Cầu lông';
  if (text.includes('đá cầu')) return 'Đá cầu';
  if (text.includes('chạy') || text.includes('bật nhảy') || text.includes('ném') || text.includes('xuất phát')) {
    return 'Điền kinh';
  }
  if (
    text.includes('đội hình') ||
    text.includes('đứng nghiêm') ||
    text.includes('đứng nghỉ') ||
    text.includes('tập hợp') ||
    text.includes('quay phải') ||
    text.includes('quay trái') ||
    text.includes('đi đều')
  ) {
    return 'Đội hình đội ngũ';
  }
  return 'Bài thể dục';
}

function sanitizeFilename(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'hoc_lieu_gdtc'
  );
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Không đọc được dữ liệu hình ảnh trả về.'));
    };
    reader.onerror = () => reject(new Error('Lỗi đọc dữ liệu hình ảnh trên trình duyệt.'));
    reader.readAsDataURL(blob);
  });
}

async function parseJsonResponseSafely<T = any>(resp: Response): Promise<T> {
  const rawText = await resp.text();
  try {
    return JSON.parse(rawText) as T;
  } catch {
    if (resp.status === 404) {
      throw new Error(
        'Máy chủ chưa có đường dẫn API Học Liệu GDTC (404). Hãy push bản cập nhật mới nhất lên Vercel rồi thử lại.'
      );
    }
    if (resp.status === 413) {
      throw new Error('Dung lượng ảnh gửi lên vượt quá giới hạn 4.5MB của Vercel. Vui lòng chọn ảnh nhẹ hơn.');
    }
    if (resp.status === 504 || resp.status === 502) {
      throw new Error(
        'Quá thời gian xử lý của máy chủ Vercel (60 giây). Hãy thử chọn độ phân giải 1K/2K hoặc bật Fluid Compute (tối đa 300 giây) trong cài đặt Vercel.'
      );
    }
    const snippet = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    throw new Error(snippet || `Máy chủ trả về phản hồi không hợp lệ (HTTP ${resp.status}).`);
  }
}

async function rasterizeSvgUrlIfNeeded(url: string): Promise<string> {
  const MAX_SIDE = 1440;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 800;
        const natH = img.naturalHeight || 600;
        const scale = Math.min(1, MAX_SIDE / Math.max(natW, natH));
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        // Compact JPEG keeps every reference image (including 309 Kho SGK images & 10MB phone photos) well under Vercel's 4.5MB limit
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        resolve(compressed.length > 3_600_000 ? canvas.toDataURL('image/jpeg', 0.72) : compressed);
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

async function createCompactReferencePreview(url: string): Promise<string> {
  if (!url) return '';
  if (url.startsWith('/assets/')) return url;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 360;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 300) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 300) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

function buildHistoryFromLibraryFallback(libraryImages: SgkImageItem[]): GeneratedImageAsset[] {
  return libraryImages
    .filter((item) => {
      const id = String(item.id || '');
      const cap = String(item.caption || '');
      return (
        id.startsWith('hoclieu_ai_') ||
        id.startsWith('hoclieu_') ||
        cap.includes('Học liệu số GDTC AI') ||
        cap.includes('Tái tạo Học liệu số AI') ||
        cap.includes('Học liệu GDTC · Chuẩn in 300 DPI')
      );
    })
    .map((item) => ({
      id: `lib_${item.id}`,
      title: item.title,
      imageDataUrl: item.imgUrl,
      resolution: (item.caption?.includes('4K') ? '4K' : item.caption?.includes('1K') ? '1K' : '2K') as ImageResolution,
      aspectRatio: '4:3' as ImageAspectRatio,
      stylePreset: 'sgk_vector' as ImageStylePreset,
      educationLevel: 'primary' as EducationLevelKey,
      sportTopic: inferSportTopicFromItem(item),
      grade: parseGrade(Number(item.grade)),
      folder: (item.folder || 'kyThuat') as SubFolderType,
      createdAt: item.createdAt || item.updatedAt || Date.now(),
      savedToLibrary: true,
      savedAuto: true,
      savedLibraryId: item.id,
      imagePrompt: item.caption || '',
      analysisDetails: null,
    }));
}

export const HocLieuGdtcModal: React.FC<HocLieuGdtcModalProps> = ({
  isOpen,
  onClose,
  defaultGrade = 1,
  educationLevel: initialEducationLevel = 'primary',
  libraryImages = [],
  initialReferenceImage = null,
  canDownloadHighQuality = false,
  canCreateAiHd = true,
  canUseImageScan = true,
  isAdminOwner = false,
  authToken = null,
  onOpenContactUpgrade,
  onSaveToLibrary,
  onReplaceLibraryImage,
  onSaveAndAttachToLesson,
  showToast,
}) => {
  const { appConfig, updateAppConfig } = useAppConfig();
  const isFreeModeEnabledByAdmin = appConfig.enableFreeAiMediaMode !== false;
  const isPaidModeEnabledByAdmin = appConfig.enablePaidAiMediaMode !== false;
  const [isUpdatingAdminMediaMode, setIsUpdatingAdminMediaMode] = useState<boolean>(false);
  const [hocLieuMode, setHocLieuMode] = useState<'free' | 'paid'>(() => {
    try {
      const saved = localStorage.getItem(HOC_LIEU_TIER_STORAGE_KEY);
      if (saved === 'paid' && appConfig.enablePaidAiMediaMode !== false) return 'paid';
      if (saved === 'free' && appConfig.enableFreeAiMediaMode !== false) return 'free';
    } catch {
      // ignore storage errors
    }
    if (appConfig.enableFreeAiMediaMode !== false) return 'free';
    return 'paid';
  });

  const [activeTab, setActiveTab] = useState<StudioTab>('ai');
  const [stageView, setStageView] = useState<StageView>('detail');
  const [showPaidDemoVideo, setShowPaidDemoVideo] = useState<boolean>(false);
  const [lockedDownloadTarget, setLockedDownloadTarget] = useState<{
    imageUrl: string;
    title: string;
  } | null>(null);
  const [lockedStudioFeature, setLockedStudioFeature] = useState<AppFeatureKey | null>(null);

  // --- Tab 2 (Embedded Extractor) states ---
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const [isSaveDockOpen, setIsSaveDockOpen] = useState<boolean>(false);
  const [isDockDragOver, setIsDockDragOver] = useState<boolean>(false);
  const [stagedDataUrl, setStagedDataUrl] = useState<string | null>(null);
  const [stagedDimensions, setStagedDimensions] = useState<{ w: number; h: number } | null>(null);
  const [dockTitle, setDockTitle] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(() => parseGrade(defaultGrade));
  const [imgFolder, setImgFolder] = useState<SubFolderType>('kyThuat');
  const [recentSaved, setRecentSaved] = useState<SgkImageItem[]>([]);
  const dockFileInputRef = useRef<HTMLInputElement | null>(null);

  // --- Tab 1 (AI Image & Video Studio) states ---
  const [aiLevel, setAiLevel] = useState<EducationLevelKey>(initialEducationLevel);
  const [sportTopic, setSportTopic] = useState<string>('Bài thể dục');
  const [generateMode, setGenerateMode] = useState<GenerateMode>('image');
  const [autoSaveToLibrary, setAutoSaveToLibrary] = useState<boolean>(true);

  const [sourceLibraryItem, setSourceLibraryItem] = useState<SgkImageItem | null>(null);
  const [refImageUrl, setRefImageUrl] = useState<string | null>(null);
  const [refImageLabel, setRefImageLabel] = useState<string>('');
  const [isRefDragOver, setIsRefDragOver] = useState<boolean>(false);
  const [showSgkPicker, setShowSgkPicker] = useState<boolean>(false);
  const [sgkSearch, setSgkSearch] = useState<string>('');
  const [sgkGradeFilter, setSgkGradeFilter] = useState<string>('all');
  const [sgkFolderFilter, setSgkFolderFilter] = useState<string>('all');
  const [sgkVisibleLimit, setSgkVisibleLimit] = useState<number>(48);
  const refFileInputRef = useRef<HTMLInputElement | null>(null);

  const [aiTitle, setAiTitle] = useState<string>('');
  const [imagePrompt, setImagePrompt] = useState<string>('');
  const [videoPrompt, setVideoPrompt] = useState<string>('');
  const [currentAnalysis, setCurrentAnalysis] = useState<ReferenceAnalysisDetails | null>(null);

  const [imageStyle, setImageStyle] = useState<ImageStylePreset>('sgk_vector');
  const [imageAspectRatio, setImageAspectRatio] = useState<ImageAspectRatio>('4:3');
  const [imageResolution, setImageResolution] = useState<ImageResolution>('2K');
  const [imageEngine, setImageEngine] = useState<'free_vector' | 'lite_image'>(() =>
    hocLieuMode === 'paid' && isPaidModeEnabledByAdmin ? 'lite_image' : 'free_vector'
  );
  const [videoEngine, setVideoEngine] = useState<'free_anim' | 'omni_pro'>(() =>
    hocLieuMode === 'paid' && isPaidModeEnabledByAdmin ? 'omni_pro' : 'free_anim'
  );

  // Synchronize active engines when Admin globally toggles Free or Paid mode
  useEffect(() => {
    if (!isFreeModeEnabledByAdmin && isPaidModeEnabledByAdmin) {
      setHocLieuMode('paid');
      setImageEngine('lite_image');
      setVideoEngine('omni_pro');
    } else if (!isPaidModeEnabledByAdmin && isFreeModeEnabledByAdmin) {
      setHocLieuMode('free');
      setImageEngine('free_vector');
      setVideoEngine('free_anim');
    }
  }, [isFreeModeEnabledByAdmin, isPaidModeEnabledByAdmin]);

  const handleSwitchHocLieuMode = (nextMode: 'free' | 'paid') => {
    if (nextMode === 'free' && !isFreeModeEnabledByAdmin) {
      showToast?.('Quản trị viên hiện tạm tắt chế độ tạo Học liệu Miễn phí (0đ).');
      return;
    }
    if (nextMode === 'paid' && !isPaidModeEnabledByAdmin) {
      showToast?.('Quản trị viên hiện tạm tắt chế độ Chất lượng cao Có trả phí (Pro).');
      return;
    }
    setHocLieuMode(nextMode);
    setImageEngine(nextMode === 'free' ? 'free_vector' : 'lite_image');
    setVideoEngine(nextMode === 'free' ? 'free_anim' : 'omni_pro');
    try {
      localStorage.setItem(HOC_LIEU_TIER_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
    if (nextMode === 'free') {
      showToast?.('Đã chuyển sang chế độ Miễn phí (0đ): Ảnh Vector SGK & Video 4 nhịp.');
    } else {
      showToast?.(
        canCreateAiHd
          ? 'Đã chuyển sang chế độ Chất lượng cao Trả phí (Pro): Ảnh AI Flash Lite & Video Omni Pro.'
          : 'Đã bật chế độ Trả phí (Pro) — cần tài khoản bản quyền để xuất Ảnh/Video Pro (có thể chuyển lại Miễn phí 0đ bất cứ lúc nào).'
      );
    }
  };

  const handleAdminToggleGlobalMediaMode = async (
    target: 'enableFreeAiMediaMode' | 'enablePaidAiMediaMode',
    nextVal: boolean
  ) => {
    if (!isAdminOwner || isUpdatingAdminMediaMode) return;
    setIsUpdatingAdminMediaMode(true);
    try {
      const res = await updateAppConfig({ [target]: nextVal }, authToken);
      if (res.success) {
        const label =
          target === 'enableFreeAiMediaMode'
            ? 'Chế độ Miễn phí (0đ)'
            : 'Chế độ Chất lượng cao Trả phí (Pro)';
        showToast?.(`${nextVal ? 'Đã BẬT' : 'Đã TẮT'} toàn hệ thống: ${label}`);
      } else {
        showToast?.(res.error || 'Không thể lưu cấu hình quản trị lúc này.');
      }
    } finally {
      setIsUpdatingAdminMediaMode(false);
    }
  };

  const [videoMotion, setVideoMotion] = useState<VideoMotionPreset>('step_hold_3s');
  const [stepHoldSeconds, setStepHoldSeconds] = useState<number>(3);
  const [videoAspectRatio, setVideoAspectRatio] = useState<VideoAspectRatio>('16:9');
  const [videoDuration, setVideoDuration] = useState<VideoDuration>('15s');
  const [videoResolution, setVideoResolution] = useState<VideoResolution>('720p');
  const [videoCourtDistance, setVideoCourtDistance] = useState<PeCourtDistancePreset>('auto');
  const [videoFullCourseReturn, setVideoFullCourseReturn] = useState<boolean>(false);
  const [videoContentCategory, setVideoContentCategory] = useState<PeContentCategory>('technique');
  const [lockedSceneBible, setLockedSceneBible] = useState<PeSceneBible | null>(null);
  const [chainSceneContinuity, setChainSceneContinuity] = useState<boolean>(true);
  const [performerType, setPerformerType] = useState<PePerformerType>('hoc_sinh');
  const [videoWorkflowMode, setVideoWorkflowMode] = useState<VideoWorkflowMode>('single');
  const [teacherVoice, setTeacherVoice] = useState<TeacherVoiceGender>('female');
  const [bgmMood, setBgmMood] = useState<PeBgmMood>('featured_remix');
  const [uploadedBgmTracks, setUploadedBgmTracks] = useState<UploadedBgmTrack[]>([]);
  const [selectedBgmTrackId, setSelectedBgmTrackId] = useState<string>('');
  const [bgmStartSec, setBgmStartSec] = useState<number>(0);
  const [bgmVolumePct, setBgmVolumePct] = useState<number>(50);
  const [playingBgmPreviewId, setPlayingBgmPreviewId] = useState<string | null>(null);
  const bgmUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [teacherScript, setTeacherScript] = useState<string>('');
  const [singleCustomAudio, setSingleCustomAudio] = useState<TeacherCustomAudioClip | null>(null);
  const [isRemasteringAudio, setIsRemasteringAudio] = useState<boolean>(false);
  const [storyboardScenes, setStoryboardScenes] = useState<StoryboardSceneItem[]>(() =>
    buildDefaultStoryboardScenes('', 'Bài thể dục', 'female', '', 'technique')
  );
  const [videoProgressLabel, setVideoProgressLabel] = useState<string>('');
  const [isComposingStoryboard, setIsComposingStoryboard] = useState<boolean>(false);
  const [isExtendingVideo, setIsExtendingVideo] = useState<boolean>(false);
  const [extendPromptText, setExtendPromptText] = useState<string>('');
  const [extendTeacherText, setExtendTeacherText] = useState<string>('');
  const [isPreviewingVoice, setIsPreviewingVoice] = useState<boolean>(false);
  const [isDownloadingVideo, setIsDownloadingVideo] = useState<boolean>(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const selectedBgmTrack = useMemo(
    () =>
      uploadedBgmTracks.find((t) => t.id === selectedBgmTrackId) ||
      uploadedBgmTracks[0] ||
      null,
    [uploadedBgmTracks, selectedBgmTrackId]
  );

  const getActiveBgmPayload = useCallback(() => {
    const effectiveMood: PeBgmMood =
      bgmMood === 'custom_file' && !selectedBgmTrack ? 'featured_remix' : bgmMood;
    const rawVol = Math.max(0.08, Math.min(0.95, bgmVolumePct / 100));
    const effectiveVolume =
      teacherVoice === 'none'
        ? rawVol
        : Math.max(0.08, Math.min(0.45, rawVol * 0.45));
    return {
      bgmMood: effectiveMood,
      customBgmAudio:
        effectiveMood === 'custom_file' && selectedBgmTrack
          ? {
              dataUrl: selectedBgmTrack.dataUrl,
              mimeType: selectedBgmTrack.mimeType,
              fileName: selectedBgmTrack.name,
            }
          : null,
      bgmStartSec: Math.max(0, Number(bgmStartSec) || 0),
      bgmVolume: Number(effectiveVolume.toFixed(2)),
    };
  }, [bgmMood, selectedBgmTrack, bgmStartSec, bgmVolumePct, teacherVoice]);

  const handleTogglePreviewBgm = useCallback(
    (trackId: string, srcUrl: string) => {
      if (playingBgmPreviewId === trackId && previewAudioRef.current) {
        previewAudioRef.current.pause();
        setPlayingBgmPreviewId(null);
        return;
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      const audio = new Audio(srcUrl);
      const startOffset = Math.max(0, Number(bgmStartSec) || 0);
      audio.onloadedmetadata = () => {
        if (startOffset > 0 && Number.isFinite(audio.duration) && startOffset < audio.duration - 1) {
          audio.currentTime = startOffset;
        }
      };
      audio.onended = () => setPlayingBgmPreviewId(null);
      audio.onerror = () => {
        setPlayingBgmPreviewId(null);
        setAiError('Không thể phát thử tệp âm thanh này trên trình duyệt.');
      };
      previewAudioRef.current = audio;
      setPlayingBgmPreviewId(trackId);
      audio.play().catch(() => {
        setPlayingBgmPreviewId(null);
      });
    },
    [playingBgmPreviewId, bgmStartSec]
  );

  const handleUploadBgmFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const files = Array.from(fileList);
      const added: UploadedBgmTrack[] = [];
      for (const file of files) {
        if (file.size > 25 * 1024 * 1024) {
          setAiError(`Tệp âm thanh "${file.name}" vượt quá 25MB. Vui lòng chọn tệp gọn hơn.`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
        if (!dataUrl.startsWith('data:')) continue;
        const durationSec = await new Promise<number | undefined>((resolve) => {
          const probe = new Audio(dataUrl);
          probe.onloadedmetadata = () =>
            resolve(Number.isFinite(probe.duration) ? Math.round(probe.duration) : undefined);
          probe.onerror = () => resolve(undefined);
        });
        added.push({
          id: `bgm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          sizeBytes: file.size,
          durationSec,
          dataUrl,
          mimeType: file.type || 'audio/mpeg',
        });
      }
      if (added.length > 0) {
        setUploadedBgmTracks((prev) => [...added, ...prev].slice(0, 12));
        setSelectedBgmTrackId(added[0].id);
        setBgmMood('custom_file');
        setAiError(null);
        showToast?.(
          added.length === 1
            ? `Đã thêm file nhạc "${added[0].name}" để lồng vào video!`
            : `Đã thêm ${added.length} file âm thanh từ máy tính vào danh sách lồng nhạc!`
        );
      }
      if (bgmUploadInputRef.current) bgmUploadInputRef.current.value = '';
    },
    [showToast]
  );

  const handleRemoveBgmTrack = useCallback(
    (trackId: string) => {
      if (playingBgmPreviewId === trackId && previewAudioRef.current) {
        previewAudioRef.current.pause();
        setPlayingBgmPreviewId(null);
      }
      setUploadedBgmTracks((prev) => {
        const next = prev.filter((t) => t.id !== trackId);
        if (selectedBgmTrackId === trackId) {
          setSelectedBgmTrackId(next[0]?.id || '');
          if (next.length === 0 && bgmMood === 'custom_file') {
            setBgmMood('featured_remix');
          }
        }
        return next;
      });
    },
    [playingBgmPreviewId, selectedBgmTrackId, bgmMood]
  );

  const handleSelectTeacherVoice = (nextVoice: TeacherVoiceGender) => {
    setTeacherVoice(nextVoice);
    if (nextVoice === 'male' || nextVoice === 'female') {
      setTeacherScript((prev) => syncTeacherPronounInText(prev, nextVoice));
      setStoryboardScenes((prev) =>
        prev.map((sc) => ({
          ...sc,
          teacherScript: syncTeacherPronounInText(sc.teacherScript, nextVoice),
        }))
      );
    }
  };

  const [isAnalyzingRef, setIsAnalyzingRef] = useState<boolean>(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState<boolean>(false);
  const [videoElapsedSec, setVideoElapsedSec] = useState<number>(0);
  const [aiError, setAiError] = useState<string | null>(null);

  const [generatedImages, setGeneratedImages] = useState<GeneratedImageAsset[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState<boolean>(false);
  const [historySearch, setHistorySearch] = useState<string>('');
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [generatedVideos, setGeneratedVideos] = useState<GeneratedVideoAsset[]>([]);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  const videoPollTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const stopVideoPolling = useCallback(() => {
    if (videoPollTimerRef.current !== null) {
      window.clearInterval(videoPollTimerRef.current);
      videoPollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopVideoPolling();
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, [stopVideoPolling]);

  // Load persistent AI image & video generation history from IndexedDB + backfill images from libraryImages
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    (async () => {
      const [savedHistory, savedVideos] = await Promise.all([
        getAppStateDB<GeneratedImageAsset[]>(HISTORY_DB_KEY, []),
        loadSavedHocLieuVideos<GeneratedVideoAsset>(VIDEO_HISTORY_DB_KEY),
      ]);
      if (cancelled) return;
      const safeSaved = Array.isArray(savedHistory) ? savedHistory : [];
      const existingLibIds = new Set(
        safeSaved.map((h) => h.savedLibraryId).filter((v): v is string => Boolean(v))
      );
      const existingDataUrls = new Set(safeSaved.map((h) => h.imageDataUrl));

      const libFallback = buildHistoryFromLibraryFallback(libraryImages).filter(
        (item) =>
          (!item.savedLibraryId || !existingLibIds.has(item.savedLibraryId)) &&
          !existingDataUrls.has(item.imageDataUrl)
      );

      const merged = [...safeSaved, ...libFallback]
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, MAX_HISTORY_ITEMS);

      setGeneratedImages(merged);
      setActiveImageId((prev) => prev || merged[0]?.id || null);

      const safeVideos = Array.isArray(savedVideos)
        ? savedVideos
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .slice(0, MAX_VIDEO_HISTORY_ITEMS)
        : [];
      setGeneratedVideos((prev) => {
        if (safeVideos.length === 0) return prev;
        const map = new Map<string, GeneratedVideoAsset>();
        for (const item of [...prev, ...safeVideos]) {
          if (!map.has(item.id)) map.set(item.id, item);
        }
        return Array.from(map.values())
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
          .slice(0, MAX_VIDEO_HISTORY_ITEMS);
      });
      if (safeVideos.length > 0) {
        setActiveVideoId((prev) => prev || safeVideos[0]?.id || null);
      }
      setHistoryLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, libraryImages]);

  const persistHistory = useCallback((items: GeneratedImageAsset[]) => {
    const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
    setAppStateDB(HISTORY_DB_KEY, trimmed).catch(() => {});
  }, []);

  const persistAndPrependGeneratedVideo = useCallback(
    async (asset: GeneratedVideoAsset, prebuiltBlob?: Blob | null): Promise<GeneratedVideoAsset> => {
      setGeneratedVideos((prev) =>
        [asset, ...prev.filter((v) => v.id !== asset.id)].slice(0, MAX_VIDEO_HISTORY_ITEMS)
      );
      setActiveVideoId(asset.id);

      try {
        const saved = await saveHocLieuVideoToDB<GeneratedVideoAsset>(
          VIDEO_HISTORY_DB_KEY,
          asset,
          {
            blob: prebuiltBlob,
            maxItems: MAX_VIDEO_HISTORY_ITEMS,
          }
        );
        const finalized: GeneratedVideoAsset = {
          ...asset,
          videoUrl: saved.resolvedVideoUrl || asset.videoUrl,
          savedToLocalDb: saved.savedBlob || saved.savedMetadata,
          sizeBytes: saved.sizeBytes ?? asset.sizeBytes,
          mimeType: saved.mimeType ?? asset.mimeType,
        };
        if (isMountedRef.current) {
          setGeneratedVideos((prev) =>
            prev.map((v) => (v.id === asset.id ? finalized : v))
          );
        }
        return finalized;
      } catch (err) {
        console.warn('Auto-save video to IndexedDB failed:', err);
        return asset;
      }
    },
    []
  );

  const handleDeleteGeneratedVideo = useCallback(
    (videoId: string) => {
      setGeneratedVideos((prev) => {
        const next = prev.filter((item) => item.id !== videoId);
        if (activeVideoId === videoId) {
          setActiveVideoId(next[0]?.id || null);
        }
        return next;
      });
      deleteHocLieuVideoFromDB<GeneratedVideoAsset>(VIDEO_HISTORY_DB_KEY, videoId).catch(() => {});
      showToast?.('Đã xóa video khỏi Lịch sử Học liệu.');
    },
    [activeVideoId, showToast]
  );

  const selectLibraryImageAsReference = useCallback(
    (item: SgkImageItem, notify = false) => {
      setSourceLibraryItem(item);
      setRefImageUrl(item.imgUrl);
      setRefImageLabel(`${item.title} (Thư viện Khối ${item.grade})`);
      setAiTitle(item.title);
      setSelectedGrade(parseGrade(Number(item.grade)));
      if (item.folder) {
        setImgFolder(item.folder);
      }
      setSportTopic(inferSportTopicFromItem(item));
      setImagePrompt('');
      setVideoPrompt('');
      setCurrentAnalysis(null);
      setShowSgkPicker(false);
      setActiveTab('ai');
      setStageView('detail');
      setAiError(null);
      if (notify) {
        showToast?.(`Đã đưa "${item.title}" từ Thư viện ảnh vào trình tái tạo AI!`);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (isOpen && initialReferenceImage) {
      selectLibraryImageAsReference(initialReferenceImage, false);
    }
  }, [isOpen, initialReferenceImage, selectLibraryImageAsReference]);

  useEffect(() => {
    setSelectedGrade(parseGrade(defaultGrade));
  }, [defaultGrade]);

  useEffect(() => {
    setAiLevel(initialEducationLevel);
  }, [initialEducationLevel]);

  useEffect(() => {
    if (!isOpen) {
      stopVideoPolling();
      return;
    }
    setIsIframeLoading(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, stopVideoPolling]);

  const loadReferenceFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast?.('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : null;
        if (!dataUrl) return;
        setSourceLibraryItem(null);
        setRefImageUrl(dataUrl);
        const cleanName = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        setRefImageLabel(cleanName || 'Ảnh tham chiếu tải lên');
        setAiTitle((prev) => prev.trim() || cleanName || '');
        setCurrentAnalysis(null);
        setShowSgkPicker(false);
        setAiError(null);
      };
      reader.readAsDataURL(file);
    },
    [showToast]
  );

  const loadDockFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast?.('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : null;
        if (!dataUrl) return;
        setStagedDataUrl(dataUrl);
        const cleanName = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        setDockTitle((prev) => prev.trim() || cleanName || 'Học liệu động tác GDTC');

        const probe = new Image();
        probe.onload = () => {
          setStagedDimensions({ w: probe.naturalWidth, h: probe.naturalHeight });
        };
        probe.src = dataUrl;
        setIsSaveDockOpen(true);
      };
      reader.readAsDataURL(file);
    },
    [showToast]
  );

  // Global Ctrl+V image paste routed intelligently to the active tab
  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            if (activeTab === 'ai') {
              loadReferenceFile(file);
              showToast?.('Đã dán ảnh tham chiếu vào xưởng AI GDTC!');
            } else if (onSaveToLibrary) {
              loadDockFile(file);
              showToast?.('Đã dán ảnh vào khung lưu Học liệu GDTC!');
            }
          }
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, activeTab, onSaveToLibrary, loadReferenceFile, loadDockFile, showToast]);

  const filteredSgkImages = useMemo(() => {
    const q = sgkSearch.trim().toLowerCase();
    return libraryImages.filter((item) => {
      if (sgkGradeFilter !== 'all' && String(item.grade) !== sgkGradeFilter) return false;
      if (sgkFolderFilter !== 'all' && item.folder !== sgkFolderFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.caption || '').toLowerCase().includes(q) ||
        String(item.grade).includes(q)
      );
    });
  }, [libraryImages, sgkSearch, sgkGradeFilter, sgkFolderFilter]);

  const filteredHistoryImages = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return generatedImages;
    return generatedImages.filter((item) => {
      return (
        item.title.toLowerCase().includes(q) ||
        item.sportTopic.toLowerCase().includes(q) ||
        (item.imagePrompt || '').toLowerCase().includes(q) ||
        (item.analysisDetails?.postureAnalysis || '').toLowerCase().includes(q) ||
        `khối ${item.grade}`.includes(q)
      );
    });
  }, [generatedImages, historySearch]);

  const filteredHistoryVideos = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return generatedVideos;
    return generatedVideos.filter((vid) => {
      return (
        vid.title.toLowerCase().includes(q) ||
        vid.resolution.toLowerCase().includes(q) ||
        (vid.voiceLabel || '').toLowerCase().includes(q)
      );
    });
  }, [generatedVideos, historySearch]);

  const activeImage = useMemo(
    () => generatedImages.find((g) => g.id === activeImageId) || generatedImages[0] || null,
    [generatedImages, activeImageId]
  );

  const activeVideo = useMemo(
    () => generatedVideos.find((v) => v.id === activeVideoId) || generatedVideos[0] || null,
    [generatedVideos, activeVideoId]
  );

  if (!isOpen) return null;

  // --- Helper to build SgkImageItem for Smart Plan Library ---
  const buildAiImageRecord = (
    asset: GeneratedImageAsset,
    overrideGrade?: GradeLevel,
    overrideFolder?: SubFolderType
  ): SgkImageItem => {
    const useGrade = overrideGrade ?? asset.grade ?? selectedGrade;
    const useFolder = overrideFolder ?? asset.folder ?? imgFolder;
    const folderMeta = FOLDER_OPTIONS.find((f) => f.folder === useFolder) || FOLDER_OPTIONS[0];
    const finalTitle = asset.title.trim() || `Học liệu GDTC Lớp ${useGrade}`;
    const now = asset.createdAt || Date.now();
    const analysisSummary = asset.analysisDetails?.postureAnalysis
      ? ` · ${asset.analysisDetails.postureAnalysis}`
      : '';
    return {
      id: asset.savedLibraryId || `hoclieu_ai_${now}_${Math.random().toString(36).slice(2, 7)}`,
      title: finalTitle,
      grade: String(useGrade),
      folder: folderMeta.folder,
      category: folderMeta.category,
      imgUrl: asset.imageDataUrl,
      caption: `${finalTitle} (Học liệu số GDTC AI · ${asset.resolution} · © PE SmartPlan)${analysisSummary}`,
      selected: false,
      createdAt: now,
      updatedAt: Date.now(),
    };
  };

  // --- AI Reference Analysis ---
  const handleAnalyzeReference = async (overrideImgUrl?: string) => {
    const canAnalyzeInFreeMode = isFreeModeEnabledByAdmin && hocLieuMode === 'free';
    if (!canCreateAiHd && !canAnalyzeInFreeMode) {
      setLockedStudioFeature('ai_hd_create');
      return;
    }
    const targetImg = overrideImgUrl || refImageUrl;
    if (!targetImg) {
      setAiError('Vui lòng tải lên hoặc chọn một ảnh tham chiếu trước khi phân tích.');
      return;
    }
    setAiError(null);
    setIsAnalyzingRef(true);
    try {
      const normalizedRef = await rasterizeSvgUrlIfNeeded(targetImg);
      const resp = await fetch('/api/hoc-lieu/analyze-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalizedRef,
          educationLevel: aiLevel,
          sportTopic,
        }),
      });
      const data = await parseJsonResponseSafely(resp);
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Không thể phân tích ảnh tham chiếu.');
      }
      if (!isMountedRef.current) return;

      const detectedCategory = detectPeContentCategoryClient(
        data.suggestedTopic || sportTopic,
        `${data.title || aiTitle} ${data.postureAnalysis || ''}`,
        data.contentCategory === 'game' || data.contentCategory === 'technique'
          ? data.contentCategory
          : undefined
      );
      const parsedBible: PeSceneBible | undefined =
        data.sceneBible && typeof data.sceneBible === 'object'
          ? {
              contentCategory: detectedCategory,
              settingDescription: String(data.sceneBible.settingDescription || '').trim(),
              allowedEquipment: Array.isArray(data.sceneBible.allowedEquipment)
                ? data.sceneBible.allowedEquipment
                : [],
              forbiddenElements: Array.isArray(data.sceneBible.forbiddenElements)
                ? data.sceneBible.forbiddenElements
                : [],
              charactersAndFormation: String(data.sceneBible.charactersAndFormation || '').trim(),
              physicsAndTempo: String(data.sceneBible.physicsAndTempo || '').trim(),
            }
          : undefined;

      const analysisObj: ReferenceAnalysisDetails = {
        contentCategory: detectedCategory,
        title: data.title || aiTitle || 'Động tác GDTC',
        suggestedTopic: data.suggestedTopic || sportTopic,
        postureAnalysis: data.postureAnalysis || data.imagePrompt || '',
        keyTeachingPoints: data.keyTeachingPoints || '',
        sgkTechnicalGuide: data.sgkTechnicalGuide || '',
        teacherCommandScript: data.teacherCommandScript || '',
        imagePrompt: data.imagePrompt || '',
        videoPrompt: data.videoPrompt || '',
        sceneBible: parsedBible,
        storyboardScenes: Array.isArray(data.storyboardScenes) ? data.storyboardScenes : [],
        analyzedAt: Date.now(),
      };

      setCurrentAnalysis(analysisObj);
      setVideoContentCategory(detectedCategory);
      setLockedSceneBible(parsedBible || null);
      if (detectedCategory === 'game') {
        setVideoMotion('standard_demo');
        setVideoDuration((prev) =>
          prev === '20s' || prev === '25s' || prev === '30s' ? prev : '15s'
        );
        setVideoCourtDistance((prev) => (prev === 'auto' ? 'standard_8m' : prev));
      } else {
        setVideoMotion('step_hold_3s');
      }
      if (data.title) setAiTitle(data.title);
      if (data.suggestedTopic && SPORT_TOPICS.includes(data.suggestedTopic)) {
        setSportTopic(data.suggestedTopic);
      }
      if (data.imagePrompt) setImagePrompt(data.imagePrompt);
      if (data.videoPrompt) setVideoPrompt(data.videoPrompt);
      const resolvedScript = syncTeacherPronounInText(
        data.teacherCommandScript ||
          buildDefaultTeacherScript(
            data.title || aiTitle,
            data.suggestedTopic || sportTopic,
            teacherVoice,
            detectedCategory
          ),
        teacherVoice
      );
      setTeacherScript(resolvedScript);

      if (Array.isArray(data.storyboardScenes) && data.storyboardScenes.length > 0) {
        const ts = Date.now();
        const validRoles = new Set<VideoSceneRole>([
          'slow_breakdown',
          'realtime_flow',
          'game_setup',
          'game_action',
          'game_finish',
          'intro_ready',
          'main_technique',
          'return_finish',
        ]);
        setStoryboardScenes(
          data.storyboardScenes.map((sc: any, idx: number) => ({
            id: `sc_${ts}_${idx + 1}`,
            title: sc.title || `Phân cảnh ${idx + 1}`,
            role: validRoles.has(sc.role)
              ? sc.role
              : detectedCategory === 'game'
                ? idx === 0
                  ? 'game_setup'
                  : idx === 1
                    ? 'game_action'
                    : 'game_finish'
                : idx === 0
                  ? 'slow_breakdown'
                  : 'realtime_flow',
            duration:
              sc.duration === '5s' ||
              sc.duration === '6s' ||
              sc.duration === '8s' ||
              sc.duration === '10s' ||
              sc.duration === '12s' ||
              sc.duration === '15s'
                ? sc.duration
                : idx === 1
                  ? '10s'
                  : '8s',
            visualPrompt: sc.visualPrompt || '',
            teacherScript: syncTeacherPronounInText(sc.teacherScript || '', teacherVoice),
            status: 'idle',
          }))
        );
      } else {
        setStoryboardScenes(
          buildDefaultStoryboardScenes(
            data.title || aiTitle,
            data.suggestedTopic || sportTopic,
            teacherVoice,
            data.videoPrompt || '',
            detectedCategory
          )
        );
      }

      setStageView('detail');
      showToast?.(
        detectedCategory === 'game'
          ? 'AI đã nhận diện TRÒ CHƠI VẬN ĐỘNG chuẩn SGV, khóa bối cảnh & lập sẵn phân cảnh tốc độ thật!'
          : 'AI đã phân tích KỸ THUẬT chuẩn SGV (Chậm phân tích → Liền mạch thực tế) & khóa danh mục dụng cụ!'
      );
    } catch (err: any) {
      if (!isMountedRef.current) return;
      setAiError(err?.message || 'Lỗi khi phân tích ảnh tham chiếu.');
    } finally {
      if (isMountedRef.current) setIsAnalyzingRef(false);
    }
  };

  // --- AI Image Generation + Auto-save to Học liệu + Persistent IndexedDB History ---
  const runImageGeneration = async (
    referenceToUse: string | null,
    customPrompt?: string
  ): Promise<GeneratedImageAsset | null> => {
    setIsGeneratingImage(true);
    setStageView('detail');
    try {
      const normalizedRef = referenceToUse ? await rasterizeSvgUrlIfNeeded(referenceToUse) : null;
      const finalPrompt = (customPrompt ?? imagePrompt).trim() || aiTitle.trim();
      const resp = await fetch('/api/hoc-lieu/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalizedRef,
          prompt: finalPrompt,
          stylePreset: imageStyle,
          educationLevel: aiLevel,
          performerType,
          sportTopic,
          aspectRatio: imageAspectRatio,
          imageSize: imageResolution,
          imageEngine,
        }),
      });
      const contentType = (resp.headers.get('content-type') || '').toLowerCase();
      let data: any;
      if (resp.ok && (contentType.startsWith('image/') || resp.headers.get('x-hoclieu-binary') === '1')) {
        const imgBlob = await resp.blob();
        const imageDataUrl = await blobToDataUrl(imgBlob);
        data = {
          success: true,
          imageDataUrl,
          resolution: resp.headers.get('x-hoclieu-resolution') || imageResolution,
          aspectRatio: resp.headers.get('x-hoclieu-aspectratio') || imageAspectRatio,
          model: resp.headers.get('x-hoclieu-model') || (imageEngine === 'free_vector' ? 'gemini-4-hydrogen (Miễn phí)' : 'gemini-3.1-flash-lite-image'),
          notes: '',
        };
      } else {
        data = await parseJsonResponseSafely(resp);
      }
      if (!resp.ok || !data.success || !data.imageDataUrl) {
        throw new Error(data.error || 'Sinh hình ảnh học liệu GDTC thất bại.');
      }
      if (!isMountedRef.current) return null;

      const now = Date.now();
      const watermarkedImageUrl = await applySmartPlanImageWatermark(data.imageDataUrl);
      if (!isMountedRef.current) return null;

      const compactRefPreview = referenceToUse
        ? await createCompactReferencePreview(referenceToUse)
        : null;

      const generatedLibId = `hoclieu_ai_${now}_${Math.random().toString(36).slice(2, 7)}`;
      const performerMeta = PERFORMER_OPTIONS.find((p) => p.id === performerType);
      const baseAssetTitle = aiTitle.trim() || `Học liệu GDTC ${sportTopic}`;
      const assetTitle =
        performerMeta && performerMeta.badge && !baseAssetTitle.includes(performerMeta.badge)
          ? `${baseAssetTitle} (${performerMeta.badge})`
          : baseAssetTitle;

      const asset: GeneratedImageAsset = {
        id: `img_${now}_${Math.random().toString(36).slice(2, 6)}`,
        title: assetTitle,
        imageDataUrl: watermarkedImageUrl,
        resolution: (data.resolution || imageResolution) as ImageResolution,
        aspectRatio: (data.aspectRatio || imageAspectRatio) as ImageAspectRatio,
        stylePreset: imageStyle,
        educationLevel: aiLevel,
        sportTopic,
        grade: selectedGrade,
        folder: imgFolder,
        createdAt: now,
        savedToLibrary: false,
        savedAuto: false,
        savedLibraryId: generatedLibId,
        watermarked: true,
        referenceImageUrl: compactRefPreview,
        referenceLabel: refImageLabel || (sourceLibraryItem ? sourceLibraryItem.title : ''),
        imagePrompt: finalPrompt,
        videoPrompt: videoPrompt.trim(),
        analysisDetails: currentAnalysis,
        modelNotes: data.notes || '',
      };

      // Automatically save to Smart Plan Học liệu (Library) when autoSaveToLibrary is ON
      if (autoSaveToLibrary && onSaveToLibrary) {
        const libRecord = buildAiImageRecord(asset, selectedGrade, imgFolder);
        onSaveToLibrary(libRecord);
        asset.savedToLibrary = true;
        asset.savedAuto = true;
        asset.savedLibraryId = libRecord.id;
        setRecentSaved((prev) => [libRecord, ...prev].slice(0, 6));
      }

      setGeneratedImages((prev) => {
        const next = [asset, ...prev].slice(0, MAX_HISTORY_ITEMS);
        persistHistory(next);
        return next;
      });
      setActiveImageId(asset.id);
      setStageView('detail');

      if (asset.savedToLibrary) {
        showToast?.(
          `Đã tạo & tự động lưu "${asset.title}" vào Học liệu (Khối ${asset.grade} · ${getFolderLabel(asset.folder)})!`
        );
      } else {
        showToast?.(`Đã tạo ảnh học liệu GDTC (${asset.resolution})!`);
      }
      return asset;
    } catch (err: any) {
      if (isMountedRef.current) {
        setAiError(err?.message || 'Lỗi khi tạo ảnh học liệu GDTC.');
      }
      return null;
    } finally {
      if (isMountedRef.current) setIsGeneratingImage(false);
    }
  };

  // --- Helper: Poll a server video job until completed or failed ---
  const pollVideoJobUntilDone = async (
    jobId: string,
    onProgress?: (elapsedSec: number, progressLabel?: string) => void
  ): Promise<any> => {
    const startTs = Date.now();
    while (isMountedRef.current) {
      await new Promise((r) => setTimeout(r, 1800));
      if (!isMountedRef.current) throw new Error('Đã hủy tiến trình.');
      const pollResp = await fetch(`/api/hoc-lieu/video-job/${encodeURIComponent(jobId)}`);
      const pollData = await parseJsonResponseSafely(pollResp);
      if (!pollResp.ok) {
        throw new Error(pollData.error || 'Không thể kiểm tra tiến độ dựng video.');
      }
      const elapsed =
        typeof pollData.elapsedSec === 'number'
          ? pollData.elapsedSec
          : Math.max(1, Math.round((Date.now() - startTs) / 1000));
      onProgress?.(elapsed, pollData.progressLabel);
      if (pollData.status === 'completed' && pollData.videoUrl) {
        return pollData;
      }
      if (pollData.status === 'failed') {
        throw new Error(pollData.error || 'Dựng video thị phạm thất bại.');
      }
    }
    throw new Error('Đã dừng theo dõi tiến trình video.');
  };

  // --- Preview Vietnamese Teacher Voiceover (Thầy / Cô) ---
  const handlePreviewTeacherVoice = async (overrideText?: string) => {
    if (teacherVoice === 'none' || teacherVoice === 'custom') {
      showToast?.(
        teacherVoice === 'custom'
          ? 'Bạn đang dùng chế độ Giọng thật Thầy/Cô — hãy bấm nút phát ngay trên thanh âm thanh vừa thu/tải lên.'
          : 'Hãy chọn Giọng Cô giáo hoặc Giọng Thầy giáo để nghe thử.'
      );
      return;
    }
    const textToSpeak = (
      overrideText ??
      (teacherScript.trim() || buildDefaultTeacherScript(aiTitle, sportTopic, teacherVoice))
    ).trim();
    if (!textToSpeak) return;

    setIsPreviewingVoice(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/hoc-lieu/preview-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          teacherVoice,
          educationLevel: aiLevel,
        }),
      });
      const data = await parseJsonResponseSafely(resp);
      if (!resp.ok || !data.audioDataUrl) {
        throw new Error(data.error || 'Không tạo được giọng đọc mẫu.');
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      const audio = new Audio(data.audioDataUrl);
      previewAudioRef.current = audio;
      await audio.play();
      showToast?.(
        `Đang phát giọng ${teacherVoice === 'male' ? 'Thầy giáo' : 'Cô giáo'} GDTC!`
      );
    } catch (err: any) {
      if (isMountedRef.current) {
        setAiError(err?.message || 'Không thể nghe thử giọng Giáo viên lúc này.');
      }
    } finally {
      if (isMountedRef.current) setIsPreviewingVoice(false);
    }
  };

  // --- AI Video Generation (Single Scene with Teacher Voice + Upbeat PE BGM + Copyright Logo) ---
  const runVideoGeneration = async (referenceToUse: string | null, customPrompt?: string) => {
    stopVideoPolling();
    setIsGeneratingVideo(true);
    setVideoElapsedSec(1);
    setVideoProgressLabel('Đang dựng hình ảnh thị phạm chuẩn kỹ thuật SGK...');
    setStageView('detail');

    try {
      const normalizedRef = referenceToUse ? await rasterizeSvgUrlIfNeeded(referenceToUse) : null;
      const finalPrompt =
        (customPrompt ?? videoPrompt).trim() || imagePrompt.trim() || aiTitle.trim();
      const effectiveCategory = detectPeContentCategoryClient(
        sportTopic,
        `${aiTitle} ${finalPrompt}`,
        videoContentCategory
      );

      // FREE-TIER ANIMATED VIDEO MODE (0đ · Gemini 4 Hydrogen + Client Canvas HD Renderer)
      if (videoEngine === 'free_anim') {
        setVideoProgressLabel('Đang vẽ 4 nhịp chuyển động bằng AI Miễn phí (0đ)...');
        const freeResp = await fetch('/api/hoc-lieu/generate-free-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            referenceImage: normalizedRef,
            prompt: finalPrompt,
            title: aiTitle.trim() || `Video thị phạm ${sportTopic}`,
            educationLevel: aiLevel,
            performerType,
            sportTopic,
            aspectRatio: videoAspectRatio,
            duration: videoDuration,
            language: 'vi',
          }),
        });
        const freeData = await parseJsonResponseSafely(freeResp);
        if (!freeResp.ok || !freeData.success || !Array.isArray(freeData.frames) || freeData.frames.length === 0) {
          throw new Error(freeData.error || 'Không thể khởi tạo khung hình Video miễn phí.');
        }

        const selectedCustomBgmUrl =
          uploadedBgmTracks.find((t) => t.id === selectedBgmTrackId)?.dataUrl ||
          uploadedBgmTracks[0]?.dataUrl ||
          null;
        const audioUrlToMix =
          teacherVoice === 'custom' && singleCustomAudio?.dataUrl
            ? singleCustomAudio.dataUrl
            : bgmMood === 'custom_file' && selectedCustomBgmUrl
              ? selectedCustomBgmUrl
              : bgmMood !== 'none'
                ? FEATURED_PE_BGM_URL
                : null;

        const rendered = await renderFreePeStoryboardVideo({
          title: freeData.videoTitle || aiTitle.trim() || `Video thị phạm ${sportTopic}`,
          frames: freeData.frames,
          aspectRatio: videoAspectRatio,
          durationSec: freeData.durationSec || 10,
          language: 'vi',
          audioUrl: audioUrlToMix,
          onProgress: (pct, label) => {
            if (!isMountedRef.current) return;
            setVideoElapsedSec(Math.max(1, Math.round(pct / 10)));
            setVideoProgressLabel(label);
          },
        });

        if (!isMountedRef.current) return;
        const vidAsset: GeneratedVideoAsset = {
          id: `vid_free_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          jobId: `free_anim_${Date.now()}`,
          title: `${freeData.videoTitle || aiTitle.trim() || `Video thị phạm ${sportTopic}`} (Miễn phí · 4 nhịp)`,
          videoUrl: rendered.videoUrl,
          resolution: '720p',
          aspectRatio: videoAspectRatio,
          duration: `${rendered.durationSec}s` as VideoDuration,
          motionPreset: videoMotion,
          watermarked: true,
          hasVoiceover: Boolean(teacherVoice === 'custom' && singleCustomAudio?.dataUrl),
          hasBgm: Boolean(rendered.hasAudio && bgmMood !== 'none'),
          sceneCount: freeData.frames.length,
          durationSec: rendered.durationSec,
          canExtend: false,
          voiceLabel:
            teacherVoice === 'custom' && singleCustomAudio?.dataUrl
              ? 'Giọng thật GV'
              : rendered.hasAudio
                ? 'Nhạc nền GDTC'
                : undefined,
          mimeType: rendered.mimeType,
          sizeBytes: rendered.blob.size,
          createdAt: Date.now(),
        };
        const savedVid = await persistAndPrependGeneratedVideo(vidAsset, rendered.blob);
        setIsGeneratingVideo(false);
        setVideoProgressLabel('');
        showToast?.(
          `Đã tạo xong Video trải nghiệm Miễn phí (${rendered.durationSec}s · 4 nhịp)${savedVid.savedToLocalDb ? ' và tự động lưu vào Lịch sử Học liệu!' : '!'}`
        );
        return;
      }

      const effectiveTeacherScript =
        teacherVoice === 'none'
          ? ''
          : syncTeacherPronounInText(
              teacherScript.trim() ||
                buildDefaultTeacherScript(aiTitle, sportTopic, teacherVoice, effectiveCategory),
              teacherVoice
            );

      const bgmPayload = getActiveBgmPayload();
      const startResp = await fetch('/api/hoc-lieu/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalizedRef,
          prompt: finalPrompt,
          motionPreset: videoMotion,
          stepHoldSeconds,
          educationLevel: aiLevel,
          performerType,
          sportTopic,
          aspectRatio: videoAspectRatio,
          duration: videoDuration,
          resolution: videoResolution,
          fullCourseReturn: videoFullCourseReturn,
          teacherVoice,
          teacherScript: effectiveTeacherScript,
          customVoiceAudio:
            teacherVoice !== 'none' && singleCustomAudio ? singleCustomAudio.dataUrl : null,
          ...bgmPayload,
          sceneRole: 'single',
          contentCategory: effectiveCategory,
          sceneBible: lockedSceneBible,
          courtDistance: videoCourtDistance,
        }),
      });
      const startData = await parseJsonResponseSafely(startResp);
      if (!startResp.ok || !startData.jobId) {
        throw new Error(startData.error || 'Không thể khởi tạo tác vụ dựng video GDTC.');
      }

      const jobId: string = startData.jobId;
      const performerMeta = PERFORMER_OPTIONS.find((p) => p.id === performerType);
      const baseVidTitle = aiTitle.trim() || `Video thị phạm ${sportTopic}`;
      const requestedTitle =
        performerMeta && performerMeta.badge && !baseVidTitle.includes(performerMeta.badge)
          ? `${baseVidTitle} (${performerMeta.badge})`
          : baseVidTitle;
      const requestedRes = videoResolution;
      const requestedRatio = videoAspectRatio;
      const requestedDur = videoDuration;
      const requestedMotion = videoMotion;
      const requestedVoiceLabel =
        teacherVoice === 'custom' || (teacherVoice !== 'none' && singleCustomAudio)
          ? 'Giọng thật GV'
          : teacherVoice === 'male'
            ? 'Giọng Thầy'
            : teacherVoice === 'female'
              ? 'Giọng Cô'
              : undefined;

      const pollData = await pollVideoJobUntilDone(jobId, (elapsed, label) => {
        setVideoElapsedSec(elapsed);
        if (label) setVideoProgressLabel(label);
      });

      if (!isMountedRef.current) return;
      const vidAsset: GeneratedVideoAsset = {
        id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        jobId,
        title: requestedTitle,
        videoUrl: pollData.videoUrl,
        resolution: (pollData.resolution || requestedRes) as VideoResolution,
        aspectRatio: requestedRatio,
        duration: requestedDur,
        motionPreset: requestedMotion,
        watermarked: Boolean(pollData.watermarked),
        hasVoiceover: Boolean(pollData.hasVoiceover),
        hasBgm: Boolean(pollData.hasBgm),
        sceneCount: pollData.sceneCount || 1,
        durationSec: pollData.durationSec,
        canExtend: Boolean(pollData.canExtend),
        voiceLabel: pollData.hasVoiceover ? requestedVoiceLabel : undefined,
        createdAt: Date.now(),
      };
      const savedVid = await persistAndPrependGeneratedVideo(vidAsset);
      setIsGeneratingVideo(false);
      setVideoProgressLabel('');
      showToast?.(
        `Đã hoàn tất Video thị phạm GDTC (${requestedRes.toUpperCase()} · ${pollData.durationSec ? `${pollData.durationSec}s` : requestedDur})${pollData.hasVoiceover ? ` kèm ${requestedVoiceLabel}` : ''}${savedVid.savedToLocalDb ? ' và tự động lưu vào Lịch sử Học liệu!' : ' & logo bản quyền PE SmartPlan!'}`
      );
    } catch (err: any) {
      stopVideoPolling();
      if (isMountedRef.current) {
        setIsGeneratingVideo(false);
        setVideoProgressLabel('');
        setAiError(err?.message || 'Lỗi khi khởi tạo video thị phạm GDTC.');
      }
    }
  };

  // --- Seamless Native Multi-Turn Video Extension (+10s, up to 30s single continuous video) ---
  const handleExtendActiveVideo = async (video: GeneratedVideoAsset) => {
    if (!isPaidModeEnabledByAdmin) {
      setAiError('Quản trị viên hiện tạm tắt chế độ Video Chất lượng cao Trả phí (Pro).');
      return;
    }
    if (!canCreateAiHd) {
      setLockedStudioFeature('ai_hd_create');
      return;
    }
    if (!video.jobId || isGeneratingVideo || isExtendingVideo) return;
    setAiError(null);
    setIsGeneratingVideo(true);
    setIsExtendingVideo(true);
    setVideoElapsedSec(1);
    setVideoProgressLabel('Đang nối dài liền mạch thêm +10 giây chuẩn học liệu...');

    try {
      const resp = await fetch('/api/hoc-lieu/extend-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceJobId: video.jobId,
          extendDuration: '10s',
          continuationPrompt: extendPromptText.trim(),
          teacherScript: syncTeacherPronounInText(extendTeacherText.trim(), teacherVoice),
          teacherVoice,
          ...getActiveBgmPayload(),
          educationLevel: aiLevel,
        }),
      });
      const startData = await parseJsonResponseSafely(resp);
      if (!resp.ok || !startData.jobId) {
        throw new Error(startData.error || 'Không thể nối dài video lúc này.');
      }

      const pollData = await pollVideoJobUntilDone(startData.jobId, (elapsed, label) => {
        setVideoElapsedSec(elapsed);
        if (label) setVideoProgressLabel(label);
      });
      if (!isMountedRef.current) return;

      const nextDurSec = pollData.durationSec || (video.durationSec || parseInt(video.duration, 10)) + 10;
      const requestedVoiceLabel =
        teacherVoice === 'male' ? 'Giọng Thầy' : teacherVoice === 'female' ? 'Giọng Cô' : undefined;

      const extendedAsset: GeneratedVideoAsset = {
        id: `vid_ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        jobId: startData.jobId,
        title: video.title.includes('(Nối dài')
          ? video.title.replace(/\(Nối dài[^)]*\)/, `(Nối dài ${Math.round(nextDurSec)}s)`)
          : `${video.title} (Nối dài ${Math.round(nextDurSec)}s)`,
        videoUrl: pollData.videoUrl,
        resolution: (pollData.resolution || video.resolution) as VideoResolution,
        aspectRatio: video.aspectRatio,
        duration: `${Math.round(nextDurSec)}s` as VideoDuration,
        motionPreset: video.motionPreset,
        watermarked: Boolean(pollData.watermarked),
        hasVoiceover: Boolean(pollData.hasVoiceover),
        hasBgm: Boolean(pollData.hasBgm),
        sceneCount: 1,
        durationSec: pollData.durationSec,
        canExtend: Boolean(pollData.canExtend),
        voiceLabel: pollData.hasVoiceover ? requestedVoiceLabel || video.voiceLabel : undefined,
        createdAt: Date.now(),
      };
      const savedExt = await persistAndPrependGeneratedVideo(extendedAsset);
      setExtendPromptText('');
      setExtendTeacherText('');
      showToast?.(
        `Đã nối dài liền mạch video lên ${Math.round(nextDurSec)} giây (${extendedAsset.resolution.toUpperCase()})${savedExt.savedToLocalDb ? ' và tự động lưu vào Lịch sử!' : '!'}`
      );
    } catch (err: any) {
      if (isMountedRef.current) {
        setAiError(err?.message || 'Lỗi khi nối dài video thị phạm.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingVideo(false);
        setIsExtendingVideo(false);
        setVideoProgressLabel('');
      }
    }
  };

  // --- Multi-Scene Storyboard: Generate One Scene Clip (with automatic last-frame continuity chaining) ---
  const runGenerateStoryboardScene = async (
    scene: StoryboardSceneItem,
    normalizedRef: string | null,
    prevCompletedJobId?: string
  ): Promise<StoryboardSceneItem> => {
    setStoryboardScenes((prev) =>
      prev.map((s) =>
        s.id === scene.id
          ? { ...s, status: 'generating', error: undefined, elapsedSec: 1 }
          : s
      )
    );
    try {
      const effectiveCategory = detectPeContentCategoryClient(
        sportTopic,
        `${aiTitle} ${scene.visualPrompt}`,
        videoContentCategory
      );
      const startResp = await fetch('/api/hoc-lieu/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalizedRef,
          continueFromJobId: chainSceneContinuity ? prevCompletedJobId || '' : '',
          prompt: scene.visualPrompt.trim() || videoPrompt.trim() || aiTitle.trim(),
          motionPreset: videoMotion,
          stepHoldSeconds,
          educationLevel: aiLevel,
          performerType,
          sportTopic,
          aspectRatio: videoAspectRatio,
          duration: scene.duration,
          resolution: videoResolution,
          fullCourseReturn: scene.role === 'return_finish',
          sceneRole: scene.role,
          contentCategory: effectiveCategory,
          sceneBible: lockedSceneBible,
          courtDistance: videoCourtDistance,
          skipAudioMix: true,
        }),
      });
      const startData = await parseJsonResponseSafely(startResp);
      if (!startResp.ok || !startData.jobId) {
        throw new Error(startData.error || `Không tạo được ${scene.title}.`);
      }

      const pollData = await pollVideoJobUntilDone(startData.jobId, (elapsed, label) => {
        setVideoElapsedSec(elapsed);
        if (label) setVideoProgressLabel(`${scene.title}: ${label}`);
        setStoryboardScenes((prev) =>
          prev.map((s) => (s.id === scene.id ? { ...s, elapsedSec: elapsed } : s))
        );
      });

      const updated: StoryboardSceneItem = {
        ...scene,
        status: 'completed',
        jobId: startData.jobId,
        videoUrl: pollData.videoUrl,
        error: undefined,
      };
      setStoryboardScenes((prev) => prev.map((s) => (s.id === scene.id ? updated : s)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || `Lỗi dựng ${scene.title}`;
      const failed: StoryboardSceneItem = { ...scene, status: 'failed', error: msg };
      setStoryboardScenes((prev) => prev.map((s) => (s.id === scene.id ? failed : s)));
      throw err;
    }
  };

  const handleGenerateSingleStoryboardScene = async (sceneId: string) => {
    if (!isPaidModeEnabledByAdmin) {
      setAiError('Quản trị viên hiện tạm tắt chế độ Video Chất lượng cao Trả phí (Pro).');
      return;
    }
    if (!canCreateAiHd) {
      setLockedStudioFeature('ai_hd_create');
      return;
    }
    const targetIdx = storyboardScenes.findIndex((s) => s.id === sceneId);
    const target = targetIdx >= 0 ? storyboardScenes[targetIdx] : null;
    if (!target) return;
    const prevScene = targetIdx > 0 ? storyboardScenes[targetIdx - 1] : null;
    const prevJobId =
      chainSceneContinuity && prevScene?.status === 'completed' && prevScene.jobId
        ? prevScene.jobId
        : undefined;

    setAiError(null);
    setIsGeneratingVideo(true);
    setVideoProgressLabel(
      prevJobId
        ? `Đang dựng ${target.title} (nối tiếp khung hình cuối Cảnh ${targetIdx})...`
        : `Đang dựng ${target.title}...`
    );
    try {
      const normalizedRef = refImageUrl ? await rasterizeSvgUrlIfNeeded(refImageUrl) : null;
      await runGenerateStoryboardScene(target, normalizedRef, prevJobId);
      showToast?.(`Đã dựng xong "${target.title}"!`);
    } catch (err: any) {
      if (isMountedRef.current) {
        setAiError(err?.message || 'Lỗi tạo phân cảnh video.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingVideo(false);
        setVideoProgressLabel('');
      }
    }
  };

  // --- Multi-Scene Storyboard: Generate Pending Scenes (optional) & Stitch Smooth Master Video ---
  const handleComposeStoryboardMaster = async (autoGenerateMissing = false) => {
    if (!isPaidModeEnabledByAdmin) {
      setAiError('Quản trị viên hiện tạm tắt chế độ Video Chất lượng cao Trả phí (Pro).');
      return;
    }
    if (!canCreateAiHd) {
      setLockedStudioFeature('ai_hd_create');
      return;
    }
    if (storyboardScenes.length === 0) {
      setAiError('Vui lòng thêm ít nhất 1 phân cảnh để dựng video.');
      return;
    }
    setAiError(null);
    setIsGeneratingVideo(true);
    setIsComposingStoryboard(true);
    setStageView('detail');

    try {
      const normalizedRef = refImageUrl ? await rasterizeSvgUrlIfNeeded(refImageUrl) : null;
      const workingScenes: StoryboardSceneItem[] = [...storyboardScenes];

      for (let i = 0; i < workingScenes.length; i++) {
        const sc = workingScenes[i];
        if (sc.status === 'completed' && sc.jobId) continue;
        if (!autoGenerateMissing) {
          throw new Error(
            `Phân cảnh ${i + 1} ("${sc.title}") chưa được tạo. Hãy bấm "Tạo toàn bộ & Ghép Video" hoặc tạo từng cảnh trước.`
          );
        }
        if (i > 0) {
          setVideoProgressLabel(
            `Đang giãn nhịp 4 giây trước khi dựng Cảnh ${i + 1}/${workingScenes.length} (tránh vượt giới hạn lượt/phút)...`
          );
          await new Promise((r) => setTimeout(r, 4000));
          if (!isMountedRef.current) return;
        }
        const prevCompletedJobId =
          chainSceneContinuity && i > 0 && workingScenes[i - 1]?.status === 'completed'
            ? workingScenes[i - 1].jobId
            : undefined;
        setVideoProgressLabel(
          prevCompletedJobId
            ? `Đang dựng Cảnh ${i + 1}/${workingScenes.length} (nối tiếp khung hình cuối Cảnh ${i})...`
            : `Đang dựng phân cảnh ${i + 1}/${workingScenes.length}: ${sc.title}...`
        );
        workingScenes[i] = await runGenerateStoryboardScene(sc, normalizedRef, prevCompletedJobId);
      }

      const sceneJobIds = workingScenes.map((s) => s.jobId).filter((v): v is string => Boolean(v));
      const sceneScripts = workingScenes.map((s) =>
        syncTeacherPronounInText(s.teacherScript.trim(), teacherVoice)
      );
      const sceneCustomAudios = workingScenes.map((s) =>
        teacherVoice !== 'none' && s.customAudio?.dataUrl ? s.customAudio.dataUrl : null
      );
      const hasAnyCustomSceneAudio = sceneCustomAudios.some(Boolean);

      setVideoProgressLabel(
        hasAnyCustomSceneAudio
          ? `Đang ghép mượt ${sceneJobIds.length} phân cảnh với giọng thu âm của Thầy/Cô & nhạc nền...`
          : `Đang ghép mượt ${sceneJobIds.length} phân cảnh, thu âm giọng GV & lồng nhạc nền...`
      );
      const compResp = await fetch('/api/hoc-lieu/compose-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneJobIds,
          sceneScripts,
          sceneCustomAudios,
          teacherVoice,
          ...getActiveBgmPayload(),
          educationLevel: aiLevel,
          aspectRatio: videoAspectRatio,
          resolution: videoResolution,
        }),
      });
      const compData = await parseJsonResponseSafely(compResp);
      if (!compResp.ok || !compData.jobId) {
        throw new Error(compData.error || 'Không thể ghép video hoàn chỉnh.');
      }

      const masterPoll = await pollVideoJobUntilDone(compData.jobId, (elapsed, label) => {
        setVideoElapsedSec(elapsed);
        if (label) setVideoProgressLabel(label);
      });

      if (!isMountedRef.current) return;
      const totalSec = masterPoll.durationSec || workingScenes.reduce((acc, s) => acc + parseInt(s.duration, 10), 0);
      const requestedVoiceLabel = hasAnyCustomSceneAudio
        ? 'Giọng thật GV'
        : teacherVoice === 'male'
          ? 'Giọng Thầy'
          : teacherVoice === 'female'
            ? 'Giọng Cô'
            : undefined;

      const masterAsset: GeneratedVideoAsset = {
        id: `vid_master_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        jobId: compData.jobId,
        title: `${aiTitle.trim() || sportTopic} (Ghép ${sceneJobIds.length} phân cảnh)`,
        videoUrl: masterPoll.videoUrl,
        resolution: videoResolution,
        aspectRatio: videoAspectRatio,
        duration: `${Math.round(totalSec)}s` as VideoDuration,
        motionPreset: videoMotion,
        watermarked: Boolean(masterPoll.watermarked),
        hasVoiceover: Boolean(masterPoll.hasVoiceover),
        hasBgm: Boolean(masterPoll.hasBgm),
        sceneCount: sceneJobIds.length,
        durationSec: masterPoll.durationSec,
        voiceLabel: masterPoll.hasVoiceover ? requestedVoiceLabel : undefined,
        createdAt: Date.now(),
      };
      const savedMaster = await persistAndPrependGeneratedVideo(masterAsset);
      showToast?.(
        `Đã ghép mượt ${sceneJobIds.length} phân cảnh (${Math.round(totalSec)}s) thành Video hoàn chỉnh${masterPoll.hasVoiceover ? ` kèm ${requestedVoiceLabel}` : ''}${savedMaster.savedToLocalDb ? ' và tự động lưu vào Lịch sử Học liệu!' : '!'}`
      );
    } catch (err: any) {
      if (isMountedRef.current) {
        setAiError(err?.message || 'Lỗi trong quá trình dựng & ghép đa phân cảnh.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingVideo(false);
        setIsComposingStoryboard(false);
        setVideoProgressLabel('');
      }
    }
  };

  const handleUpdateStoryboardScene = (
    sceneId: string,
    patch: Partial<StoryboardSceneItem>
  ) => {
    setStoryboardScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, ...patch } : s))
    );
  };

  const handleRemasterActiveVideoAudio = async (video: GeneratedVideoAsset) => {
    if (!video.jobId) {
      setAiError('Video này không còn tệp gốc trong phiên hiện tại. Thầy/cô hãy tạo video mới hoặc ghép lại từ danh sách phân cảnh.');
      return;
    }
    if (teacherVoice === 'custom' && !singleCustomAudio) {
      setAiError('Thầy/cô hãy bấm "Thu âm giọng GV" hoặc "Tải file âm thanh" ở bảng bên trái trước khi lồng lại âm thanh nhé.');
      return;
    }
    if (bgmMood === 'custom_file' && !selectedBgmTrack) {
      setAiError('Thầy/cô hãy bấm "Tải file âm thanh từ máy" để chọn bài nhạc trước khi lồng vào video nhé.');
      return;
    }
    setAiError(null);
    setIsRemasteringAudio(true);
    setIsGeneratingVideo(true);
    setVideoProgressLabel('Đang lồng lại giọng Thầy/Cô & ghép nhạc mới vào video (không cần tạo lại hình ảnh)...');
    try {
      const resp = await fetch('/api/hoc-lieu/remaster-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceJobId: video.jobId,
          teacherVoice,
          teacherScript: syncTeacherPronounInText(teacherScript.trim(), teacherVoice),
          customVoiceAudio:
            teacherVoice !== 'none' && singleCustomAudio ? singleCustomAudio.dataUrl : null,
          ...getActiveBgmPayload(),
          educationLevel: aiLevel,
        }),
      });
      const startData = await parseJsonResponseSafely(resp);
      if (!resp.ok || !startData.jobId) {
        throw new Error(startData.error || 'Không thể lồng lại âm thanh cho video này.');
      }
      const pollData = await pollVideoJobUntilDone(startData.jobId, (elapsed, label) => {
        setVideoElapsedSec(elapsed);
        if (label) setVideoProgressLabel(label);
      });
      if (!isMountedRef.current) return;
      const voiceLabel =
        teacherVoice === 'custom' || (teacherVoice !== 'none' && singleCustomAudio)
          ? 'Giọng thật GV'
          : teacherVoice === 'male'
            ? 'Giọng Thầy'
            : teacherVoice === 'female'
              ? 'Giọng Cô'
              : undefined;
      const updatedAsset: GeneratedVideoAsset = {
        ...video,
        id: `vid_aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        jobId: startData.jobId,
        videoUrl: pollData.videoUrl,
        hasVoiceover: Boolean(pollData.hasVoiceover),
        hasBgm: Boolean(pollData.hasBgm),
        durationSec: pollData.durationSec || video.durationSec,
        voiceLabel: pollData.hasVoiceover ? voiceLabel : undefined,
        createdAt: Date.now(),
      };
      const savedAud = await persistAndPrependGeneratedVideo(updatedAsset);
      showToast?.(
        `Đã lồng lại giọng nói & nhạc nền mới vào video thành công${savedAud.savedToLocalDb ? ' và tự động lưu vào Lịch sử!' : '!'}`
      );
    } catch (err: any) {
      if (isMountedRef.current) {
        setAiError(err?.message || 'Lỗi khi lồng lại âm thanh.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsRemasteringAudio(false);
        setIsGeneratingVideo(false);
        setVideoProgressLabel('');
      }
    }
  };

  const handleAddStoryboardScene = () => {
    if (storyboardScenes.length >= 8) {
      showToast?.('Tối đa 8 phân cảnh trong 1 video học liệu GDTC (lên đến 120 giây).');
      return;
    }
    const idx = storyboardScenes.length + 1;
    const isGame = videoContentCategory === 'game';
    setStoryboardScenes((prev) => [
      ...prev,
      {
        id: `sc_${Date.now()}_${idx}`,
        title: isGame
          ? `Cảnh ${idx}: Lượt chơi / Diễn biến tiếp nối`
          : `Cảnh ${idx}: Phân cảnh kỹ thuật tiếp nối`,
        role: isGame ? 'game_action' : 'realtime_flow',
        duration: '10s',
        visualPrompt: isGame
          ? `Tiếp nối liền mạch trên cùng sân chơi và đội hình: học sinh thực hiện nhanh nhẹn, chính xác theo đúng luật chơi SGV của ${aiTitle.trim() || sportTopic}.`
          : `Tiếp nối liền mạch trên cùng sân tập và góc máy: học sinh thực hiện nhịp nhàng, đúng tốc độ thực tế động tác ${aiTitle.trim() || sportTopic} chuẩn SGV.`,
        teacherScript: isGame
          ? `Nhanh nhẹn, quan sát thật tốt và thi đấu đúng luật nhé!`
          : `Thực hiện liền mạch, nhịp nhàng và giữ đúng tư thế chuẩn kỹ thuật.`,
        status: 'idle',
        customAudio: null,
      },
    ]);
  };

  const handleCreateBlankCustomStoryboard = () => {
    const ts = Date.now();
    const label = aiTitle.trim() || sportTopic || 'Bài học GDTC';
    setStoryboardScenes([
      {
        id: `sc_${ts}_1`,
        title: `Cảnh 1: Giới thiệu đội hình & Khẩu lệnh chuẩn bị`,
        role: videoContentCategory === 'game' ? 'game_setup' : 'slow_breakdown',
        duration: '10s',
        visualPrompt: `Nhập kịch bản hình ảnh riêng cho Cảnh 1 của bài ${label} (đội hình, sân bãi, cự ly, tư thế chuẩn bị)...`,
        teacherScript: `Các em chú ý! Hôm nay chúng ta thực hiện ${label}. Vào vị trí chuẩn bị!`,
        status: 'idle',
        customAudio: null,
      },
      {
        id: `sc_${ts}_2`,
        title: `Cảnh 2: Diễn biến chính / Thực hiện động tác`,
        role: videoContentCategory === 'game' ? 'game_action' : 'realtime_flow',
        duration: '12s',
        visualPrompt: `Nhập kịch bản hình ảnh riêng cho Cảnh 2 của bài ${label} (tốc độ thực hiện, chuyển động chính)...`,
        teacherScript: `Bắt đầu! Quan sát kỹ động tác và thực hiện đúng kỹ thuật nhé!`,
        status: 'idle',
        customAudio: null,
      },
      {
        id: `sc_${ts}_3`,
        title: `Cảnh 3: Kết thúc & Tổng kết lượt thực hiện`,
        role: videoContentCategory === 'game' ? 'game_finish' : 'return_finish',
        duration: '8s',
        visualPrompt: `Nhập kịch bản hình ảnh riêng cho Cảnh 3 của bài ${label} (về vị trí kết thúc, vỗ tay tuyên dương)...`,
        teacherScript: `Rất tốt! Các em về vị trí tập hợp và giữ trật tự nhé.`,
        status: 'idle',
        customAudio: null,
      },
    ]);
    showToast?.('Đã khởi tạo khung 3 phân cảnh tự soạn — Thầy/cô có thể sửa kịch bản, thu âm từng cảnh hoặc thêm tới 8 cảnh!');
  };

  const handleMoveStoryboardScene = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= storyboardScenes.length) return;
    setStoryboardScenes((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleRemoveStoryboardScene = (sceneId: string) => {
    if (storyboardScenes.length <= 1) return;
    setStoryboardScenes((prev) => prev.filter((s) => s.id !== sceneId));
  };

  const handleGeneratePrimary = async () => {
    if (!isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin) {
      setAiError('Quản trị viên hiện đang tạm tắt cả chế độ tạo Ảnh & Video AI miễn phí và trả phí.');
      return;
    }
    const needsPaidImage =
      (generateMode === 'image' || generateMode === 'both') && imageEngine === 'lite_image';
    const needsPaidVideo =
      (generateMode === 'video' || generateMode === 'both') && videoEngine === 'omni_pro';
    const needsFreeImage =
      (generateMode === 'image' || generateMode === 'both') && imageEngine === 'free_vector';
    const needsFreeVideo =
      (generateMode === 'video' || generateMode === 'both') && videoEngine === 'free_anim';

    if ((needsPaidImage || needsPaidVideo) && !isPaidModeEnabledByAdmin) {
      setAiError(
        'Quản trị viên hiện tạm tắt chế độ Chất lượng cao Trả phí (Pro). Vui lòng chuyển sang chế độ Miễn phí (0đ).'
      );
      return;
    }
    if ((needsFreeImage || needsFreeVideo) && !isFreeModeEnabledByAdmin) {
      setAiError(
        'Quản trị viên hiện tạm tắt chế độ Miễn phí (0đ). Vui lòng chuyển sang chế độ Chất lượng cao Trả phí (Pro).'
      );
      return;
    }
    if (!canCreateAiHd && (needsPaidImage || needsPaidVideo)) {
      setLockedStudioFeature('ai_hd_create');
      return;
    }
    setAiError(null);
    const hasStoryboardPrompt =
      videoWorkflowMode === 'storyboard' &&
      storyboardScenes.some((s) => Boolean(s.visualPrompt.trim()));
    const hasPrompt = Boolean(
      imagePrompt.trim() || videoPrompt.trim() || aiTitle.trim() || hasStoryboardPrompt
    );
    if (!refImageUrl && !hasPrompt) {
      setAiError(
        'Vui lòng tải lên / chọn ảnh tham chiếu hoặc nhập kịch bản mô tả động tác GDTC để bắt đầu.'
      );
      return;
    }

    if (generateMode === 'image') {
      await runImageGeneration(refImageUrl);
    } else if (generateMode === 'video') {
      if (videoEngine === 'free_anim' || videoWorkflowMode !== 'storyboard') {
        await runVideoGeneration(refImageUrl);
      } else {
        await handleComposeStoryboardMaster(true);
      }
    } else {
      if (videoEngine === 'free_anim' || videoWorkflowMode !== 'storyboard') {
        await Promise.all([runImageGeneration(refImageUrl), runVideoGeneration(refImageUrl)]);
      } else {
        await Promise.all([runImageGeneration(refImageUrl), handleComposeStoryboardMaster(true)]);
      }
    }
  };

  // --- Save / Update / Delete Generated AI Image ---
  const handleSaveAiImageCopy = (asset: GeneratedImageAsset) => {
    if (!onSaveToLibrary) return;
    const freshAsset: GeneratedImageAsset = {
      ...asset,
      savedLibraryId: `hoclieu_ai_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    const record = buildAiImageRecord(freshAsset, selectedGrade, imgFolder);
    onSaveToLibrary(record);
    setGeneratedImages((prev) => {
      const next = prev.map((item) =>
        item.id === asset.id
          ? { ...item, savedToLibrary: true, savedLibraryId: record.id, grade: selectedGrade, folder: imgFolder }
          : item
      );
      persistHistory(next);
      return next;
    });
    setRecentSaved((prev) => [record, ...prev].slice(0, 6));
    showToast?.(`Đã lưu "${record.title}" vào Học liệu (Khối ${record.grade} · ${getFolderLabel(imgFolder)})!`);
  };

  const handleReplaceOriginalImage = (asset: GeneratedImageAsset) => {
    if (!sourceLibraryItem || !onReplaceLibraryImage) return;
    const folderMeta = FOLDER_OPTIONS.find((f) => f.folder === imgFolder) || FOLDER_OPTIONS[0];
    const updatedRecord: SgkImageItem = {
      ...sourceLibraryItem,
      title: asset.title.trim() || sourceLibraryItem.title,
      grade: String(selectedGrade),
      folder: folderMeta.folder,
      category: folderMeta.category,
      imgUrl: asset.imageDataUrl,
      caption: `${asset.title.trim() || sourceLibraryItem.title} (Tái tạo Học liệu số AI · ${asset.resolution} · © PE SmartPlan)`,
      updatedAt: Date.now(),
    };
    onReplaceLibraryImage(sourceLibraryItem.id, updatedRecord);
    setSourceLibraryItem(updatedRecord);
    setRefImageUrl(updatedRecord.imgUrl);
    setGeneratedImages((prev) => {
      const next = prev.map((item) =>
        item.id === asset.id ? { ...item, savedToLibrary: true } : item
      );
      persistHistory(next);
      return next;
    });
    setRecentSaved((prev) => [updatedRecord, ...prev].slice(0, 6));
    showToast?.(`Đã cập nhật ảnh mới thay thế ảnh gốc "${updatedRecord.title}" trong Thư viện!`);
  };

  const handleSaveAndAttachAiImage = (asset: GeneratedImageAsset) => {
    const record = buildAiImageRecord(asset, selectedGrade, imgFolder);
    setGeneratedImages((prev) => {
      const next = prev.map((item) =>
        item.id === asset.id ? { ...item, savedToLibrary: true, savedLibraryId: record.id } : item
      );
      persistHistory(next);
      return next;
    });
    setRecentSaved((prev) => [record, ...prev].slice(0, 6));
    if (onSaveAndAttachToLesson) {
      onSaveAndAttachToLesson(record);
      onClose();
    } else if (onSaveToLibrary) {
      onSaveToLibrary(record);
      showToast?.(`Đã lưu "${record.title}" vào Học liệu Smart Plan!`);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setGeneratedImages((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistHistory(next);
      if (activeImageId === id) {
        setActiveImageId(next[0]?.id || null);
      }
      return next;
    });
    showToast?.('Đã xóa mục này khỏi lịch sử tạo ảnh.');
  };

  const handleUseHistoryAsReference = (asset: GeneratedImageAsset) => {
    setSourceLibraryItem(null);
    setRefImageUrl(asset.imageDataUrl);
    setRefImageLabel(`${asset.title} (Từ lịch sử AI)`);
    setAiTitle(asset.title);
    setSportTopic(asset.sportTopic);
    setAiLevel(asset.educationLevel);
    setSelectedGrade(asset.grade);
    setImgFolder(asset.folder);
    if (asset.imagePrompt) setImagePrompt(asset.imagePrompt);
    if (asset.videoPrompt) setVideoPrompt(asset.videoPrompt);
    if (asset.analysisDetails) setCurrentAnalysis(asset.analysisDetails);
    setStageView('detail');
    showToast?.(`Đã nạp "${asset.title}" làm ảnh tham chiếu để tái tạo tiếp hoặc dựng video!`);
  };

  const handleStandardDownload = async (imageUrl: string, title: string) => {
    await downloadStandardLessonImage(imageUrl, title);
    showToast?.(`Đã tải phiên bản ảnh thường "${title}" (dùng để chèn vào giáo án)!`);
  };

  const handleHighQualityDownload = async (
    imageUrl: string,
    title: string,
    resolutionTag = 'HD',
    alreadyWatermarked = false
  ) => {
    if (!canDownloadHighQuality) {
      setLockedDownloadTarget({ imageUrl, title });
      return;
    }
    const finalUrl = alreadyWatermarked
      ? imageUrl
      : await applySmartPlanImageWatermark(imageUrl);
    downloadHighQualityImage(finalUrl, title, resolutionTag);
    showToast?.(`Đã tải ảnh chất lượng cao "${title}" (${resolutionTag}) kèm logo bản quyền PE SmartPlan!`);
  };

  const handleDownloadGeneratedVideo = async (video: GeneratedVideoAsset) => {
    if (isDownloadingVideo) return;
    setIsDownloadingVideo(true);
    try {
      const filenameBase = `${sanitizeFilename(video.title)}_${video.resolution}_PE_SmartPlan`;
      await downloadVideoWithWatermarkFallback(
        video.videoUrl,
        filenameBase,
        Boolean(video.watermarked),
        video.mimeType
      );
      showToast?.(`Đã tải Video thị phạm "${video.title}" kèm logo bản quyền PE SmartPlan!`);
    } finally {
      if (isMountedRef.current) setIsDownloadingVideo(false);
    }
  };

  // --- Tab 2 Save Dock handlers ---
  const buildDockImageRecord = (): SgkImageItem | null => {
    if (!stagedDataUrl) return null;
    const folderMeta = FOLDER_OPTIONS.find((f) => f.folder === imgFolder) || FOLDER_OPTIONS[0];
    const finalTitle = dockTitle.trim() || `Học liệu GDTC Lớp ${selectedGrade}`;
    const now = Date.now();
    return {
      id: `hoclieu_${now}_${Math.random().toString(36).slice(2, 7)}`,
      title: finalTitle,
      grade: String(selectedGrade),
      folder: folderMeta.folder,
      category: folderMeta.category,
      imgUrl: stagedDataUrl,
      caption: `${finalTitle} (Học liệu GDTC · Chuẩn in 300 DPI)`,
      selected: false,
      createdAt: now,
      updatedAt: now,
    };
  };

  const handleDockSaveOnly = () => {
    const record = buildDockImageRecord();
    if (!record || !onSaveToLibrary) return;
    onSaveToLibrary(record);
    setRecentSaved((prev) => [record, ...prev].slice(0, 6));
    setStagedDataUrl(null);
    setStagedDimensions(null);
    setDockTitle('');
    showToast?.(`Đã lưu "${record.title}" vào Học liệu Smart Plan (Lớp ${record.grade})!`);
  };

  const handleDockSaveAndAttach = () => {
    const record = buildDockImageRecord();
    if (!record) return;
    setRecentSaved((prev) => [record, ...prev].slice(0, 6));
    setStagedDataUrl(null);
    setStagedDimensions(null);
    setDockTitle('');
    if (onSaveAndAttachToLesson) {
      onSaveAndAttachToLesson(record);
      onClose();
    } else if (onSaveToLibrary) {
      onSaveToLibrary(record);
      showToast?.(`Đã lưu "${record.title}" vào Học liệu Smart Plan!`);
    }
  };

  const handleSendDockImageToAi = () => {
    if (!stagedDataUrl) return;
    setSourceLibraryItem(null);
    setRefImageUrl(stagedDataUrl);
    setRefImageLabel(dockTitle.trim() || 'Ảnh từ Xưởng bóc tách 300 DPI');
    if (dockTitle.trim()) setAiTitle(dockTitle.trim());
    setCurrentAnalysis(null);
    setActiveTab('ai');
    setStageView('detail');
    setAiError(null);
    showToast?.('Đã chuyển ảnh sang Xưởng AI để tạo Ảnh HD & Video thị phạm!');
  };

  const isBusy = isGeneratingImage || isGeneratingVideo;
  const activeAnalysisToShow = activeImage?.analysisDetails || currentAnalysis;

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-1.5 sm:p-3 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-[1640px] h-[95vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-white px-4 py-2.5 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                Học Liệu GDTC
              </h2>
              <p className="text-[11px] text-sky-200 truncate hidden sm:block">
                Sinh ảnh 2K/4K &amp; video thị phạm · Tự động lưu Học liệu &amp; xem lại lịch sử phân tích
              </p>
            </div>
          </div>

          {/* 3-Tab Studio Switcher */}
          <div className="flex items-center bg-slate-950/45 p-1 rounded-xl border border-white/15 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                activeTab === 'ai'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-sky-100 hover:text-white hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Sinh Ảnh &amp; Video AI</span>
              {generatedImages.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-md bg-blue-100 text-blue-800 text-[10px] font-extrabold tabular-nums">
                  {generatedImages.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('motion_diagram')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                activeTab === 'motion_diagram'
                  ? 'bg-emerald-400 text-slate-950 shadow-xs font-extrabold'
                  : 'text-emerald-200 hover:text-white hover:bg-white/10'
              }`}
              title="Tạo Video Sơ Đồ Chuyển Động Pro (Broadcast HUD) & xem Video Mẫu Đã Lưu"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Video Sơ Đồ Chuyển Động Pro</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!canUseImageScan) {
                  setLockedStudioFeature('image_scan');
                  return;
                }
                setActiveTab('extractor');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                activeTab === 'extractor'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-sky-100 hover:text-white hover:bg-white/10'
              }`}
              title={
                canUseImageScan
                  ? 'Mở Xưởng Bóc Tách & Quét ảnh SGK 300 DPI'
                  : 'Xưởng Bóc Tách 300 DPI đang tạm khóa với tài khoản trải nghiệm'
              }
            >
              {canUseImageScan ? (
                <Layers className="w-3.5 h-3.5 text-sky-500" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>Xưởng Bóc Tách 300 DPI</span>
            </button>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Master Free (0đ) <-> Paid (Pro) Mode Switcher */}
            {activeTab === 'ai' && (
              <div
                className="flex items-center bg-slate-950/35 border border-white/15 rounded-xl p-0.5 shrink-0"
                role="group"
                aria-label="Chuyển chế độ học liệu miễn phí và trả phí"
              >
                <button
                  type="button"
                  disabled={!isFreeModeEnabledByAdmin}
                  onClick={() => handleSwitchHocLieuMode('free')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    hocLieuMode === 'free' && isFreeModeEnabledByAdmin
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                  title={
                    isFreeModeEnabledByAdmin
                      ? 'Chế độ Miễn phí 0đ — Ảnh Vector SGK 2K/4K & Video 4 nhịp không tốn phí'
                      : 'Quản trị viên hiện đang tạm tắt chế độ Miễn phí (0đ)'
                  }
                >
                  {!isFreeModeEnabledByAdmin && <Lock className="w-3 h-3" />}
                  <span>Miễn phí (0đ)</span>
                </button>
                <button
                  type="button"
                  disabled={!isPaidModeEnabledByAdmin}
                  onClick={() => handleSwitchHocLieuMode('paid')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    hocLieuMode === 'paid' && isPaidModeEnabledByAdmin
                      ? 'bg-indigo-500 text-white shadow-xs'
                      : 'text-indigo-100 hover:bg-white/10'
                  }`}
                  title={
                    isPaidModeEnabledByAdmin
                      ? 'Chế độ Chất lượng cao Trả phí (Pro) — Ảnh màu AI Flash Lite & Video Điện Ảnh Omni Pro'
                      : 'Quản trị viên hiện đang tạm tắt chế độ Trả phí (Pro)'
                  }
                >
                  {(!isPaidModeEnabledByAdmin || !canCreateAiHd) && <Lock className="w-3 h-3" />}
                  <span>Trả phí (Pro)</span>
                </button>
              </div>
            )}

            {activeTab === 'extractor' && onSaveToLibrary && (
              <button
                type="button"
                onClick={() => setIsSaveDockOpen((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  isSaveDockOpen
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                }`}
                title="Mở/ẩn khung lưu nhanh ảnh đã tách vào Học liệu & Giáo án Smart Plan"
              >
                {isSaveDockOpen ? (
                  <PanelRightClose className="w-3.5 h-3.5" />
                ) : (
                  <PanelRightOpen className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {isSaveDockOpen ? 'Ẩn khung lưu ảnh' : 'Lưu ảnh vào SmartPlan'}
                </span>
              </button>
            )}

            {activeTab === 'extractor' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsIframeLoading(true);
                    setIframeKey((k) => k + 1);
                  }}
                  className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
                  title="Tải lại Xưởng Bóc Tách"
                  aria-label="Tải lại Xưởng Bóc Tách"
                >
                  <RefreshCw className={`w-4 h-4 ${isIframeLoading ? 'animate-spin' : ''}`} />
                </button>

                <a
                  href={HOC_LIEU_GDTC_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1 transition"
                  title="Mở Xưởng Bóc Tách ở tab trình duyệt riêng"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Tab mới</span>
                </a>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white/15 hover:bg-rose-500 text-white transition cursor-pointer"
              title="Đóng Học Liệu GDTC"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================================================================
            TAB 1: AI IMAGE & VIDEO GENERATOR + PERSISTENT HISTORY & ANALYSIS
           ================================================================ */}
        {activeTab === 'ai' ? (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-slate-50">
            {/* LEFT CONTROL PANEL */}
            <aside className="w-full lg:w-[435px] xl:w-[465px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col min-h-0 shrink-0">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Active Usage Mode Strip (Free 0đ <-> Paid Pro) + Quick Admin Global Controls */}
                <div
                  className={`rounded-xl border p-2.5 space-y-2 ${
                    !isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin
                      ? 'bg-rose-50 border-rose-200'
                      : hocLieuMode === 'free'
                        ? 'bg-emerald-50/80 border-emerald-200'
                        : 'bg-indigo-50/80 border-indigo-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-slate-900 leading-tight">
                        {!isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin
                          ? 'Quản trị viên hiện tạm tắt tạo Ảnh & Video AI'
                          : hocLieuMode === 'free'
                            ? 'Đang bật: Chế độ Miễn phí (0đ)'
                            : 'Đang bật: Chế độ Chất lượng cao Trả phí (Pro)'}
                      </div>
                      <div className="text-[10px] text-slate-600 leading-tight mt-0.5">
                        {!isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin
                          ? 'Vui lòng liên hệ quản trị viên hoặc chờ mở lại chế độ tạo học liệu.'
                          : hocLieuMode === 'free'
                            ? 'Tạo ảnh Vector SGK 2K/4K & Video 4 nhịp trải nghiệm miễn phí.'
                            : canCreateAiHd
                              ? 'Tạo ảnh màu AI Flash Lite & Video Điện Ảnh Omni Pro, ghép phân cảnh.'
                              : 'Cần mở gói bản quyền để xuất Ảnh/Video Pro (bấm Miễn phí 0đ để dùng ngay).'}
                      </div>
                    </div>
                    {isFreeModeEnabledByAdmin && isPaidModeEnabledByAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSwitchHocLieuMode(hocLieuMode === 'free' ? 'paid' : 'free')
                        }
                        className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold border shrink-0 transition cursor-pointer ${
                          hocLieuMode === 'free'
                            ? 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                            : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                        }`}
                      >
                        {hocLieuMode === 'free' ? 'Đổi sang Trả phí' : 'Đổi sang Miễn phí'}
                      </button>
                    )}
                  </div>

                  <div className="pt-1.5 border-t border-slate-200/70 space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowPaidDemoVideo((v) => !v)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100/90 border border-amber-200/90 text-amber-950 text-[11px] font-extrabold transition cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 min-w-0 truncate">
                        <Film className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">
                          Video mẫu Phiên bản Trả phí (Pro): Tạo ảnh 1K &amp; Kịch bản Video
                        </span>
                      </span>
                      <span className="text-[10px] font-bold text-amber-700 shrink-0">
                        {showPaidDemoVideo ? 'Ẩn video' : 'Xem demo'}
                      </span>
                    </button>
                    {showPaidDemoVideo && (
                      <div className="rounded-lg overflow-hidden border border-amber-300 bg-black shadow-sm">
                        <video
                          src="/assets/aistudio/TAO_ANH_CLC_2b3acd23.mp4"
                          controls
                          controlsList="nodownload noremoteplayback"
                          disablePictureInPicture
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          playsInline
                          preload="metadata"
                          className="w-full aspect-video object-contain bg-black block select-none"
                        />
                        <div className="px-2.5 py-1.5 bg-slate-900 text-[10px] text-amber-200 font-semibold leading-snug">
                          Đây là một tính năng của Phiên bản Trả phí (Pro): tạo ảnh sân tập chất lượng cao 1K/2K, sinh kịch bản video thị phạm &amp; chèn trực tiếp vào giáo án.
                        </div>
                      </div>
                    )}
                  </div>

                  {isAdminOwner && (
                    <div className="pt-1.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wide">
                        Quản trị toàn hệ thống:
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isUpdatingAdminMediaMode}
                          onClick={() =>
                            handleAdminToggleGlobalMediaMode(
                              'enableFreeAiMediaMode',
                              !isFreeModeEnabledByAdmin
                            )
                          }
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition cursor-pointer disabled:opacity-50 ${
                            isFreeModeEnabledByAdmin
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-slate-400 hover:bg-slate-500 text-white'
                          }`}
                          title="Quản trị viên bật/tắt chế độ Miễn phí (0đ) cho tất cả người dùng"
                        >
                          Miễn phí: {isFreeModeEnabledByAdmin ? 'BẬT' : 'TẮT'}
                        </button>
                        <button
                          type="button"
                          disabled={isUpdatingAdminMediaMode}
                          onClick={() =>
                            handleAdminToggleGlobalMediaMode(
                              'enablePaidAiMediaMode',
                              !isPaidModeEnabledByAdmin
                            )
                          }
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition cursor-pointer disabled:opacity-50 ${
                            isPaidModeEnabledByAdmin
                              ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                              : 'bg-amber-600 hover:bg-amber-700 text-white'
                          }`}
                          title="Quản trị viên bật/tắt chế độ Chất lượng cao Trả phí (Pro) cho tất cả người dùng"
                        >
                          Trả phí Pro: {isPaidModeEnabledByAdmin ? 'BẬT' : 'TẮT'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 1. Reference Image Input */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                      <span>1. Ảnh tham chiếu động tác GDTC</span>
                    </label>
                    {libraryImages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowSgkPicker((v) => !v)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 transition cursor-pointer ${
                          showSgkPicker
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>
                          {showSgkPicker ? 'Đóng Kho SGK' : `Chọn từ Kho SGK (${libraryImages.length})`}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Mini SGK Library Picker Drawer */}
                  {showSgkPicker && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-2.5 space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={sgkSearch}
                          onChange={(e) => {
                            setSgkSearch(e.target.value);
                            setSgkVisibleLimit(48);
                          }}
                          placeholder="Tìm trong thư viện ảnh SGK (vd: vươn thở, trò chơi, chạy)..."
                          className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={sgkGradeFilter}
                          onChange={(e) => {
                            setSgkGradeFilter(e.target.value);
                            setSgkVisibleLimit(48);
                          }}
                          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          <option value="all">Tất cả khối ({libraryImages.length})</option>
                          {['1', '2', '3', '4', '5'].map((g) => (
                            <option key={g} value={g}>
                              Khối {g}
                            </option>
                          ))}
                        </select>
                        <select
                          value={sgkFolderFilter}
                          onChange={(e) => {
                            setSgkFolderFilter(e.target.value);
                            setSgkVisibleLimit(48);
                          }}
                          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          <option value="all">Tất cả thư mục</option>
                          {FOLDER_OPTIONS.map((opt) => (
                            <option key={opt.folder} value={opt.folder}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                        {filteredSgkImages.slice(0, sgkVisibleLimit).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectLibraryImageAsReference(item, true)}
                            className={`group rounded-lg border bg-white hover:border-blue-500 p-1 text-left transition cursor-pointer flex flex-col ${
                              sourceLibraryItem?.id === item.id
                                ? 'border-blue-600 ring-1 ring-blue-500/40'
                                : 'border-slate-200'
                            }`}
                          >
                            <div className="h-16 w-full bg-slate-50 rounded flex items-center justify-center overflow-hidden">
                              <img
                                src={item.imgUrl}
                                alt={item.title}
                                className="max-h-full max-w-full object-contain group-hover:scale-105 transition"
                                loading="lazy"
                              />
                            </div>
                            <span className="mt-1 text-[10px] font-semibold text-slate-700 line-clamp-1">
                              {item.title}
                            </span>
                            <span className="text-[9px] text-slate-400">Khối {item.grade}</span>
                          </button>
                        ))}
                        {filteredSgkImages.length === 0 && (
                          <div className="col-span-3 py-4 text-center text-xs text-slate-500">
                            Không tìm thấy ảnh phù hợp trong thư viện.
                          </div>
                        )}
                      </div>

                      {sgkVisibleLimit < filteredSgkImages.length && (
                        <button
                          type="button"
                          onClick={() => setSgkVisibleLimit((v) => v + 48)}
                          className="w-full py-1.5 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-[11px] font-bold text-blue-700 transition cursor-pointer"
                        >
                          Xem thêm ({filteredSgkImages.length - sgkVisibleLimit} ảnh còn lại)
                        </button>
                      )}
                    </div>
                  )}

                  {/* Reference Dropzone or Preview */}
                  {!refImageUrl ? (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsRefDragOver(true);
                      }}
                      onDragLeave={() => setIsRefDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsRefDragOver(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) loadReferenceFile(file);
                      }}
                      onClick={() => refFileInputRef.current?.click()}
                      className={`rounded-xl border-2 border-dashed p-4 text-center transition cursor-pointer space-y-1.5 ${
                        isRefDragOver
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
                      }`}
                    >
                      <input
                        ref={refFileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) loadReferenceFile(file);
                          e.target.value = '';
                        }}
                      />
                      <div className="w-9 h-9 mx-auto rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                        <Upload className="w-4 h-4" />
                      </div>
                      <div className="text-xs font-bold text-slate-800">
                        Tải ảnh tham chiếu lên hoặc kéo thả vào đây
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                        <ClipboardPaste className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Hỗ trợ dán nhanh Ctrl + V từ ảnh chụp SGK / sân tập</span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 flex items-center gap-3">
                      <div className="w-20 h-20 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={refImageUrl}
                          alt="Ảnh tham chiếu GDTC"
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-1.5">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {refImageLabel || 'Ảnh tham chiếu GDTC'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSourceLibraryItem(null);
                              setRefImageUrl(null);
                              setRefImageLabel('');
                              setCurrentAnalysis(null);
                            }}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                            title="Gỡ ảnh tham chiếu"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAnalyzeReference()}
                          disabled={isAnalyzingRef || isBusy}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          {isAnalyzingRef ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Đang phân tích tư thế...</span>
                            </>
                          ) : (
                            <>
                              <Wand2 className="w-3.5 h-3.5" />
                              <span>AI tự phân tích &amp; viết mô tả chuẩn GDTC</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </section>

                {/* 2. Cấp học & Chuyên đề GDTC */}
                <section className="space-y-2.5 pt-1 border-t border-slate-100">
                  <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wide block">
                    2. Cấp học &amp; Chuyên đề bộ môn
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {EDUCATION_LEVELS.map((lvl) => (
                      <button
                        key={lvl.key}
                        type="button"
                        onClick={() => setAiLevel(lvl.key)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          aiLevel === lvl.key
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {lvl.short}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SPORT_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => {
                          setSportTopic(topic);
                          const nextCat: PeContentCategory =
                            topic === 'Trò chơi vận động' ? 'game' : 'technique';
                          setVideoContentCategory(nextCat);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                          sportTopic === topic
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400 hover:text-blue-700'
                        }`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>

                  {/* Đối tượng thị phạm: Học sinh / Thầy giáo / Cô giáo / Tập cả lớp */}
                  <div className="pt-1.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-slate-800 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Phiên bản thị phạm (Ảnh &amp; Video):</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {PERFORMER_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPerformerType(opt.id)}
                          className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            performerType === opt.id
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:text-indigo-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10.5px] text-slate-500 leading-snug">
                      {PERFORMER_OPTIONS.find((p) => p.id === performerType)?.desc}
                    </p>
                  </div>
                </section>

                {/* 3. Generation Mode */}
                <section className="space-y-2 pt-1 border-t border-slate-100">
                  <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wide block">
                    3. Định dạng học liệu cần tạo
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGenerateMode('image')}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition cursor-pointer ${
                        generateMode === 'image'
                          ? 'bg-blue-50 border-blue-600 text-blue-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>Ảnh HD</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGenerateMode('video')}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition cursor-pointer ${
                        generateMode === 'video'
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Film className="w-4 h-4" />
                      <span>Video Thị Phạm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGenerateMode('both')}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition cursor-pointer ${
                        generateMode === 'both'
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Cả Ảnh + Video</span>
                    </button>
                  </div>
                </section>

                {/* 4. Movement Title & Prompts */}
                <section className="space-y-2.5 pt-1 border-t border-slate-100">
                  <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wide block">
                    4. Tên động tác &amp; Mô tả kỹ thuật
                  </label>
                  <input
                    type="text"
                    value={aiTitle}
                    onChange={(e) => setAiTitle(e.target.value)}
                    placeholder="Tên động tác (vd: Động tác tay, Đệm bóng thấp tay...)"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                  />

                  {(generateMode === 'image' || generateMode === 'both') && (
                    <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-blue-900 flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                          Thiết lập Ảnh HD
                        </span>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={imageResolution}
                            onChange={(e) => setImageResolution(e.target.value as ImageResolution)}
                            className="bg-white border border-slate-300 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                            title="Độ phân giải ảnh"
                          >
                            <option value="1K">1K (Nhanh)</option>
                            <option value="2K">2K (Sắc nét)</option>
                            <option value="4K">4K (In khổ lớn)</option>
                          </select>
                          <select
                            value={imageAspectRatio}
                            onChange={(e) => setImageAspectRatio(e.target.value as ImageAspectRatio)}
                            className="bg-white border border-slate-300 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                            title="Tỉ lệ khung hình ảnh"
                          >
                            <option value="4:3">4:3 (SGK)</option>
                            <option value="1:1">1:1 (Vuông)</option>
                            <option value="16:9">16:9 (Trình chiếu)</option>
                            <option value="3:4">3:4 (Dọc in)</option>
                            <option value="9:16">9:16 (Dọc cao)</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!isFreeModeEnabledByAdmin}
                          onClick={() => {
                            if (!isFreeModeEnabledByAdmin) return;
                            setImageEngine('free_vector');
                            if (videoEngine === 'free_anim') setHocLieuMode('free');
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            imageEngine === 'free_vector' && isFreeModeEnabledByAdmin
                              ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500/30'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold text-emerald-900 leading-tight">
                            Miễn phí 0đ · Vector SGK
                          </div>
                          <div className="text-[9.5px] text-emerald-700 leading-tight mt-0.5">
                            {isFreeModeEnabledByAdmin
                              ? 'Gemini 4 Hydrogen · Ổn định, nét 2K/4K'
                              : 'Quản trị viên đang tạm tắt'}
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={!isPaidModeEnabledByAdmin}
                          onClick={() => {
                            if (!isPaidModeEnabledByAdmin) return;
                            setImageEngine('lite_image');
                            setHocLieuMode('paid');
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            imageEngine === 'lite_image' && isPaidModeEnabledByAdmin
                              ? 'bg-blue-50 border-blue-600 ring-1 ring-blue-500/30'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold text-blue-900 leading-tight">
                            AI Ảnh nhẹ (Flash Lite)
                          </div>
                          <div className="text-[9.5px] text-slate-500 leading-tight mt-0.5">
                            {isPaidModeEnabledByAdmin
                              ? 'Ảnh màu/sân thực tế · Bản trả phí'
                              : 'Quản trị viên đang tạm tắt'}
                          </div>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {IMAGE_STYLE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setImageStyle(preset.id)}
                            className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                              imageStyle === preset.id
                                ? 'bg-white border-blue-600 ring-1 ring-blue-500/30'
                                : 'bg-white/70 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="text-[11px] font-bold text-slate-900 leading-snug">
                              {preset.label}
                            </div>
                            <div className="text-[10px] text-slate-500 leading-tight mt-0.5 line-clamp-2">
                              {preset.desc}
                            </div>
                          </button>
                        ))}
                      </div>

                      <textarea
                        rows={2}
                        value={imagePrompt}
                        onChange={(e) => setImagePrompt(e.target.value)}
                        placeholder={
                          refImageUrl
                            ? 'Để trống nếu muốn giữ nguyên tư thế ảnh tham chiếu, hoặc ghi thêm yêu cầu chi tiết...'
                            : 'Mô tả chi tiết tư thế tay, chân, góc nhìn và điểm kỹ thuật...'
                        }
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 resize-none"
                      />
                    </div>
                  )}

                  {(generateMode === 'video' || generateMode === 'both') && (
                    <div className="space-y-2.5 rounded-xl bg-indigo-50/60 border border-indigo-200/80 p-3">
                      <div className="flex items-center justify-between flex-wrap gap-1.5">
                        <span className="text-[11px] font-extrabold text-indigo-950 flex items-center gap-1">
                          <Clapperboard className="w-3.5 h-3.5 text-indigo-600" />
                          Thiết lập Video Thị Phạm Chuẩn SGK
                        </span>
                        <div className="flex items-center gap-1 flex-wrap">
                          <select
                            value={videoResolution}
                            onChange={(e) => setVideoResolution(e.target.value as VideoResolution)}
                            className="bg-white border border-indigo-200 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                            title="Chất lượng độ phân giải video học liệu"
                          >
                            <option value="720p">720p HD (Nhanh ~2× · Khuyên dùng)</option>
                            <option value="1080p">1080p Full HD (Nét hơn · Chậm hơn)</option>
                            <option value="4k">4K Ultra HD (Siêu nét · Rất lâu)</option>
                          </select>
                          {videoWorkflowMode === 'single' && (
                            <select
                              value={videoDuration}
                              onChange={(e) => setVideoDuration(e.target.value as VideoDuration)}
                              className="bg-white border border-indigo-200 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                              title="Thời lượng video học liệu"
                            >
                              <option value="5s">5 giây</option>
                              <option value="6s">6 giây</option>
                              <option value="8s">8 giây</option>
                              <option value="10s">10 giây (Nhanh)</option>
                              <option value="12s">12 giây</option>
                              <option value="15s">15 giây (Chuẩn 1 lượt)</option>
                              <option value="20s">20 giây (Nối dài tự động)</option>
                              <option value="25s">25 giây (Nối dài tự động)</option>
                              <option value="30s">30 giây (Đủ 8 nhịp dừng 3s)</option>
                            </select>
                          )}
                          <select
                            value={videoCourtDistance}
                            onChange={(e) =>
                              setVideoCourtDistance(e.target.value as PeCourtDistancePreset)
                            }
                            className="bg-white border border-indigo-200 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                            title="Cự ly sân bãi thực tế (chống nén khoảng cách theo tranh SGK)"
                          >
                            <option value="auto">Cự ly chuẩn SGV</option>
                            <option value="standard_8m">Sân 6–10m (Tiếp sức/TC)</option>
                            <option value="wide_12m">Sân rộng 10–15m (Chạy dài)</option>
                            <option value="compact">Tại chỗ / 2–4m</option>
                          </select>
                          <select
                            value={videoAspectRatio}
                            onChange={(e) => setVideoAspectRatio(e.target.value as VideoAspectRatio)}
                            className="bg-white border border-indigo-200 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                            title="Khung hình video"
                          >
                            <option value="16:9">16:9 (TV/Chiếu)</option>
                            <option value="9:16">9:16 (Dọc)</option>
                          </select>
                        </div>
                      </div>
                      {(videoResolution === '1080p' ||
                        videoResolution === '4k' ||
                        (videoWorkflowMode === 'single' &&
                          (videoDuration === '20s' ||
                            videoDuration === '25s' ||
                            videoDuration === '30s'))) && (
                        <div className="rounded-md bg-amber-50/90 border border-amber-200 px-2 py-1 text-[10px] text-amber-900 leading-snug">
                          <strong>Lưu ý tốc độ tạo video:</strong>{' '}
                          {videoResolution === '4k'
                            ? 'Xuất 4K Ultra HD mất nhiều thời gian gấp 3–4 lần so với 720p. '
                            : videoResolution === '1080p'
                              ? 'Chọn 720p HD sẽ tạo video 15s nhanh hơn gần gấp đôi mà vẫn rất nét khi chiếu lớp học. '
                              : ''}
                          {videoWorkflowMode === 'single' &&
                          (videoDuration === '20s' ||
                            videoDuration === '25s' ||
                            videoDuration === '30s')
                            ? `Chế độ ${videoDuration} tự động nối dài liền mạch nhiều lượt trên cùng 1 bối cảnh.`
                            : ''}
                        </div>
                      )}

                      {/* Video Engine Selector: Free 0đ Experience vs Paid Omni Pro */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!isFreeModeEnabledByAdmin}
                          onClick={() => {
                            if (!isFreeModeEnabledByAdmin) return;
                            setVideoEngine('free_anim');
                            if (imageEngine === 'free_vector') setHocLieuMode('free');
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            videoEngine === 'free_anim' && isFreeModeEnabledByAdmin
                              ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500/30'
                              : 'bg-white border-indigo-100 hover:border-indigo-300'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold text-emerald-900 leading-tight">
                            Miễn phí 0đ · Video 4 Nhịp
                          </div>
                          <div className="text-[9.5px] text-emerald-700 leading-tight mt-0.5">
                            {isFreeModeEnabledByAdmin
                              ? 'Trải nghiệm ngay · Phụ đề & nhạc nền'
                              : 'Quản trị viên đang tạm tắt'}
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={!isPaidModeEnabledByAdmin}
                          onClick={() => {
                            if (!isPaidModeEnabledByAdmin) return;
                            setVideoEngine('omni_pro');
                            setHocLieuMode('paid');
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            videoEngine === 'omni_pro' && isPaidModeEnabledByAdmin
                              ? 'bg-indigo-50 border-indigo-600 ring-1 ring-indigo-500/30'
                              : 'bg-white border-indigo-100 hover:border-indigo-300'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold text-indigo-950 leading-tight">
                            Video Điện Ảnh (Omni Pro)
                          </div>
                          <div className="text-[9.5px] text-slate-500 leading-tight mt-0.5">
                            {isPaidModeEnabledByAdmin
                              ? 'Chuyển động thật · Bản trả phí'
                              : 'Quản trị viên đang tạm tắt'}
                          </div>
                        </button>
                      </div>

                      {/* Single Scene vs Multi-Scene Storyboard Stitch Mode */}
                      <div className="grid grid-cols-2 gap-1.5 bg-white/80 p-1 rounded-lg border border-indigo-200">
                        <button
                          type="button"
                          onClick={() => setVideoWorkflowMode('single')}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                            videoWorkflowMode === 'single'
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-700 hover:bg-indigo-50'
                          }`}
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>1 cảnh đơn (Nhanh)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setVideoWorkflowMode('storyboard');
                            setStageView('detail');
                          }}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                            videoWorkflowMode === 'storyboard'
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-700 hover:bg-indigo-50'
                          }`}
                        >
                          <Scissors className="w-3.5 h-3.5" />
                          <span>Ghép phân cảnh ({storyboardScenes.length})</span>
                        </button>
                      </div>

                      {/* Teacher Voice (Giọng thật GV / Cô AI / Thầy AI) & Energetic PE Background Music */}
                      <div className="rounded-lg bg-white border border-indigo-200/90 p-2.5 space-y-2">
                        <div className="space-y-1">
                          <span className="text-[10.5px] font-extrabold text-indigo-950 flex items-center gap-1">
                            <Mic className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Âm thanh giọng GV &amp; kịch bản lời thoại</span>
                          </span>
                          <div className="grid grid-cols-2 gap-1">
                            {(
                              [
                                { id: 'custom', label: 'Giọng thật Thầy/Cô' },
                                { id: 'female', label: 'Giọng Cô giáo (AI)' },
                                { id: 'male', label: 'Giọng Thầy giáo (AI)' },
                                { id: 'none', label: 'Tắt giọng đọc' },
                              ] as Array<{ id: TeacherVoiceGender; label: string }>
                            ).map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => handleSelectTeacherVoice(v.id)}
                                className={`py-1 px-1.5 rounded-md text-[10.5px] font-bold border transition cursor-pointer ${
                                  teacherVoice === v.id
                                    ? v.id === 'custom'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                                }`}
                              >
                                {v.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2 pt-1.5 border-t border-slate-100">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[10.5px] font-extrabold text-slate-800 flex items-center gap-1 shrink-0">
                              <Music className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Nhạc nền &amp; File âm thanh:</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => bgmUploadInputRef.current?.click()}
                              className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
                              title="Tải một hoặc nhiều file nhạc MP3, WAV, M4A từ máy tính để lồng vào video"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Tải nhạc từ máy</span>
                            </button>
                            <input
                              ref={bgmUploadInputRef}
                              type="file"
                              accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.webm"
                              multiple
                              className="hidden"
                              onChange={(e) => handleUploadBgmFiles(e.target.files)}
                            />
                          </div>

                          <div className="flex items-center gap-1.5">
                            <select
                              value={bgmMood}
                              onChange={(e) => {
                                const nextMood = e.target.value as PeBgmMood;
                                setBgmMood(nextMood);
                                if (nextMood === 'custom_file' && uploadedBgmTracks.length === 0) {
                                  bgmUploadInputRef.current?.click();
                                }
                              }}
                              className="flex-1 bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-[10.5px] font-bold text-slate-800"
                            >
                              <option value="featured_remix">
                                Nhạc mẫu sôi động (Tích hợp sẵn từ video)
                              </option>
                              <option value="custom_file">
                                {selectedBgmTrack
                                  ? `File từ máy: ${selectedBgmTrack.name}`
                                  : 'File âm thanh tải từ máy tính (MP3/WAV)...'}
                              </option>
                              <option value="upbeat_primary">Sôi nổi, vui tươi (Tiểu học)</option>
                              <option value="energetic_sport">Năng động thể thao (THCS/THPT)</option>
                              <option value="none">Không lồng nhạc nền</option>
                            </select>

                            {bgmMood === 'featured_remix' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleTogglePreviewBgm('featured_remix', FEATURED_PE_BGM_URL)
                                }
                                className={`px-2 py-1 rounded-md border text-[10px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                                  playingBgmPreviewId === 'featured_remix'
                                    ? 'bg-rose-50 border-rose-300 text-rose-700'
                                    : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                                }`}
                                title="Nghe thử đoạn nhạc mẫu tích hợp sẵn"
                              >
                                {playingBgmPreviewId === 'featured_remix' ? (
                                  <>
                                    <Square className="w-2.5 h-2.5 fill-current" />
                                    <span>Dừng</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-2.5 h-2.5 fill-current" />
                                    <span>Nghe thử</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {/* Danh sách file âm thanh đã tải từ máy tính */}
                          {uploadedBgmTracks.length > 0 && (
                            <div className="space-y-1 rounded-lg bg-emerald-50/60 border border-emerald-200/80 p-1.5">
                              <div className="text-[10px] font-bold text-emerald-900 px-1 flex items-center justify-between">
                                <span>Kho nhạc từ máy tính ({uploadedBgmTracks.length} file):</span>
                                <span className="font-normal text-emerald-700">Bấm chọn để lồng</span>
                              </div>
                              <div className="space-y-1 max-h-28 overflow-y-auto">
                                {uploadedBgmTracks.map((track) => {
                                  const isSelected =
                                    bgmMood === 'custom_file' &&
                                    selectedBgmTrack?.id === track.id;
                                  const isPlaying = playingBgmPreviewId === track.id;
                                  return (
                                    <div
                                      key={track.id}
                                      onClick={() => {
                                        setSelectedBgmTrackId(track.id);
                                        setBgmMood('custom_file');
                                      }}
                                      className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-md border text-[10.5px] cursor-pointer transition ${
                                        isSelected
                                          ? 'bg-white border-emerald-500 text-emerald-950 font-bold shadow-2xs'
                                          : 'bg-white/70 border-slate-200 text-slate-700 hover:border-emerald-300'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleTogglePreviewBgm(track.id, track.dataUrl);
                                          }}
                                          className={`p-1 rounded shrink-0 ${
                                            isPlaying
                                              ? 'bg-rose-100 text-rose-700'
                                              : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                          }`}
                                          title={isPlaying ? 'Dừng nghe thử' : 'Nghe thử bài nhạc này'}
                                        >
                                          {isPlaying ? (
                                            <Square className="w-2.5 h-2.5 fill-current" />
                                          ) : (
                                            <Play className="w-2.5 h-2.5 fill-current" />
                                          )}
                                        </button>
                                        <span className="truncate">{track.name}</span>
                                        {track.durationSec ? (
                                          <span className="text-[9.5px] text-slate-400 shrink-0">
                                            ({track.durationSec}s)
                                          </span>
                                        ) : null}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRemoveBgmTrack(track.id);
                                        }}
                                        className="p-0.5 text-slate-400 hover:text-rose-600 shrink-0"
                                        title="Xóa file nhạc này"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Cắt đoạn bắt đầu & Âm lượng nhạc nền */}
                          {bgmMood !== 'none' && (
                            <div className="flex items-center gap-2 text-[10px] text-slate-600 bg-slate-50 rounded-md px-2 py-1 border border-slate-200/80">
                              <label className="flex items-center gap-1 shrink-0 font-semibold">
                                <span>Từ giây:</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={300}
                                  step={1}
                                  value={bgmStartSec}
                                  onChange={(e) =>
                                    setBgmStartSec(Math.max(0, Number(e.target.value) || 0))
                                  }
                                  className="w-12 bg-white border border-slate-300 rounded px-1 py-0.5 text-[10px] font-bold text-slate-800 text-center"
                                  title="Chọn giây bắt đầu cắt nhạc cho khớp nhịp tập"
                                />
                                <span>s</span>
                              </label>
                              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                <span className="font-semibold shrink-0">
                                  Âm lượng: <strong>{bgmVolumePct}%</strong>
                                </span>
                                <input
                                  type="range"
                                  min={15}
                                  max={90}
                                  step={5}
                                  value={bgmVolumePct}
                                  onChange={(e) => setBgmVolumePct(Number(e.target.value))}
                                  className="flex-1 accent-emerald-600 min-w-[60px]"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {teacherVoice !== 'none' && videoWorkflowMode === 'single' && (
                          <div className="space-y-1.5 pt-1.5 border-t border-slate-100">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[10.5px] font-extrabold text-indigo-950">
                                Kịch bản âm thanh (chỉnh sửa trước khi tạo):
                              </span>
                              <div className="flex items-center gap-1.5">
                                {(() => {
                                  const est = estimateViSpeechSec(teacherScript);
                                  const targetSec = parseInt(videoDuration, 10) || 15;
                                  return est.words > 0 ? (
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                        est.approxSec > targetSec + 1.5
                                          ? 'bg-amber-100 text-amber-900'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {est.words} từ · ~{est.approxSec}s/{targetSec}s
                                    </span>
                                  ) : null;
                                })()}
                                {(teacherVoice === 'male' || teacherVoice === 'female') && (
                                  <button
                                    type="button"
                                    disabled={isPreviewingVoice}
                                    onClick={() => handlePreviewTeacherVoice()}
                                    className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                  >
                                    {isPreviewingVoice ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Volume2 className="w-3 h-3" />
                                    )}
                                    <span>Nghe thử AI</span>
                                  </button>
                                )}
                              </div>
                            </div>
                            <textarea
                              rows={3}
                              value={teacherScript}
                              onChange={(e) => setTeacherScript(e.target.value)}
                              placeholder={`Chỉnh sửa lời thoại / khẩu lệnh của Thầy/Cô trước khi thu âm hoặc tạo video... VD: Các em chú ý! Bài tập ${aiTitle || sportTopic}. Vào vị trí... Sẵn sàng... Bắt đầu!`}
                              className="w-full bg-slate-50 border border-indigo-200 rounded-md px-2 py-1.5 text-[11px] text-slate-800 focus:outline-none focus:border-indigo-500 resize-y"
                            />
                            <TeacherVoiceInputControl
                              value={singleCustomAudio}
                              onChange={(clip) => {
                                setSingleCustomAudio(clip);
                                if (clip && teacherVoice !== 'custom') {
                                  setTeacherVoice('custom');
                                }
                              }}
                              targetDurationSec={parseInt(videoDuration, 10) || 15}
                              disabled={isBusy}
                              compact
                              label={
                                teacherVoice === 'custom'
                                  ? 'Đưa giọng thật của Thầy/Cô vào video (đọc theo kịch bản trên):'
                                  : 'Hoặc thu âm / tải file giọng thật Thầy/Cô thay giọng AI:'
                              }
                            />
                          </div>
                        )}

                        {teacherVoice !== 'none' && videoWorkflowMode === 'storyboard' && (
                          <div className="rounded-md bg-emerald-50/80 border border-emerald-200 px-2 py-1.5 text-[10.5px] text-emerald-950 leading-snug">
                            <strong>Âm thanh theo từng phân cảnh:</strong> Thầy/cô chỉnh sửa kịch bản lời thoại &amp; bấm <strong>Thu âm giọng GV / Tải file âm thanh</strong> riêng ngay trên từng thẻ phân cảnh ở bên phải trước khi tạo hoặc ghép!
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {VIDEO_MOTION_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setVideoMotion(preset.id)}
                            className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                              preset.featured ? 'col-span-2' : ''
                            } ${
                              videoMotion === preset.id
                                ? preset.featured
                                  ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500/30'
                                  : 'bg-white border-indigo-600 ring-1 ring-indigo-500/30'
                                : 'bg-white/75 border-indigo-100 hover:border-indigo-300'
                            }`}
                          >
                            <div className="text-[11px] font-bold text-slate-900 leading-snug flex items-center justify-between gap-1">
                              <span>{preset.label}</span>
                              {preset.featured && (
                                <span className="text-[9.5px] font-extrabold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded shrink-0">
                                  Khuyên dùng
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-600 leading-tight mt-0.5 line-clamp-2">
                              {preset.desc}
                            </div>
                          </button>
                        ))}
                      </div>

                      {videoMotion === 'step_hold_3s' && videoContentCategory !== 'game' && (
                        <div className="rounded-lg bg-emerald-50/90 border border-emerald-200 px-2.5 py-2 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[10.5px] font-extrabold text-emerald-950">
                              Thời gian dừng giữ tư thế cuối mỗi cử động:
                            </span>
                            <div className="flex items-center gap-1">
                              {[2, 3, 4].map((sec) => (
                                <button
                                  key={sec}
                                  type="button"
                                  onClick={() => setStepHoldSeconds(sec)}
                                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold border transition cursor-pointer ${
                                    stepHoldSeconds === sec
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white text-emerald-900 border-emerald-200 hover:border-emerald-400'
                                  }`}
                                >
                                  {sec}s{sec === 3 ? ' (Chuẩn)' : ''}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="text-[10px] text-emerald-800 leading-snug">
                            Mỗi nhịp chuyển dứt khoát rồi khóa tĩnh 2 chân &amp; tay đúng{' '}
                            <strong>{stepHoldSeconds} giây</strong> (không nhấp chân thừa).{' '}
                            {videoWorkflowMode === 'single' && (
                              <>
                                Khung <strong>{videoDuration}</strong> hiển thị rõ khoảng{' '}
                                <strong>
                                  {Math.max(
                                    2,
                                    Math.min(
                                      8,
                                      Math.floor(
                                        Math.max(3, (parseInt(videoDuration, 10) || 15) - 1) /
                                          (stepHoldSeconds + 0.7)
                                      )
                                    )
                                  )}{' '}
                                  cử động
                                </strong>
                                {parseInt(videoDuration, 10) <= 15
                                  ? ' (muốn đủ 8 nhịp dừng 3s có thể chọn 30s hoặc bấm Nối dài sau khi tạo).'
                                  : '.'}
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {/* SGV Pedagogical Nature: Technique Demo vs Movement Game */}
                      <div className="rounded-lg bg-white/95 border border-indigo-200 p-2 space-y-1.5">
                        <span className="text-[10.5px] font-extrabold text-indigo-950 block">
                          Bản chất bài học SGV (Quy luật tốc độ &amp; không gian):
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setVideoContentCategory('technique');
                              setVideoMotion('step_hold_3s');
                              setStoryboardScenes(
                                buildDefaultStoryboardScenes(
                                  aiTitle,
                                  sportTopic,
                                  teacherVoice,
                                  videoPrompt,
                                  'technique'
                                )
                              );
                            }}
                            className={`p-1.5 rounded-md border text-left transition cursor-pointer ${
                              videoContentCategory === 'technique'
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                            }`}
                          >
                            <div className="text-[10.5px] font-extrabold leading-tight">
                              Thị phạm kỹ thuật
                            </div>
                            <div
                              className={`text-[9.5px] leading-tight mt-0.5 ${
                                videoContentCategory === 'technique'
                                  ? 'text-indigo-100'
                                  : 'text-slate-500'
                              }`}
                            >
                              Tách dứt khoát từng nhịp · Dừng giữ 3s rõ tư thế
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVideoContentCategory('game');
                              if (videoMotion === 'step_hold_3s') {
                                setVideoMotion('standard_demo');
                              }
                              setStoryboardScenes(
                                buildDefaultStoryboardScenes(
                                  aiTitle,
                                  sportTopic,
                                  teacherVoice,
                                  videoPrompt,
                                  'game'
                                )
                              );
                            }}
                            className={`p-1.5 rounded-md border text-left transition cursor-pointer ${
                              videoContentCategory === 'game'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                            }`}
                          >
                            <div className="text-[10.5px] font-extrabold leading-tight">
                              Trò chơi vận động
                            </div>
                            <div
                              className={`text-[9.5px] leading-tight mt-0.5 ${
                                videoContentCategory === 'game'
                                  ? 'text-emerald-100'
                                  : 'text-slate-500'
                              }`}
                            >
                              Tốc độ thật nhanh nhạy · Đúng luật &amp; đội hình SGV
                            </div>
                          </button>
                        </div>
                      </div>

                      {videoWorkflowMode === 'single' ? (
                        <textarea
                          rows={2}
                          value={videoPrompt}
                          onChange={(e) => setVideoPrompt(e.target.value)}
                          placeholder={
                            videoContentCategory === 'game'
                              ? 'Mô tả đúng luật chơi SGV (tốc độ nhanh, đội hình, dụng cụ thực tế — không thêm đồ vật thừa)...'
                              : 'Mô tả đúng trình tự kỹ thuật chuẩn SGV (góc khớp, nhịp điệu, không thêm bước ngoài SGV)...'
                          }
                          className="w-full bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
                        />
                      ) : (
                        <div className="rounded-lg bg-indigo-100/70 border border-indigo-200 px-2.5 py-2 text-[11px] text-indigo-950 leading-snug">
                          Chế độ <strong>Ghép phân cảnh ({storyboardScenes.length} cảnh)</strong> đang mở bên phải. Cảnh sau tự động nối tiếp khung hình cuối cảnh trước để giữ nguyên 1 sân &amp; đội hình!
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>

              {/* Sticky Auto-Save & Primary Action Footer */}
              <div className="p-3.5 border-t border-slate-200 bg-white space-y-2.5 shrink-0">
                {onSaveToLibrary && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 space-y-1.5">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="text-[11.5px] font-extrabold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Tự động lưu vào Học liệu khi tạo xong</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={autoSaveToLibrary}
                        onChange={(e) => setAutoSaveToLibrary(e.target.checked)}
                        className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={selectedGrade}
                        onChange={(e) => setSelectedGrade(parseGrade(Number(e.target.value)))}
                        className="bg-white border border-emerald-200 rounded-md px-2 py-1 text-[11px] font-bold text-slate-800"
                      >
                        {[1, 2, 3, 4, 5].map((g) => (
                          <option key={g} value={g}>
                            Khối {g}
                          </option>
                        ))}
                      </select>
                      <select
                        value={imgFolder}
                        onChange={(e) => setImgFolder(e.target.value as SubFolderType)}
                        className="bg-white border border-emerald-200 rounded-md px-2 py-1 text-[11px] font-bold text-slate-800"
                      >
                        {FOLDER_OPTIONS.map((opt) => (
                          <option key={opt.folder} value={opt.folder}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {aiError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">{aiError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGeneratePrimary}
                  disabled={isBusy || (!isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin)}
                  className={`w-full py-2.5 px-4 rounded-xl disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer ${
                    hocLieuMode === 'free'
                      ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800'
                      : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800'
                  }`}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isGeneratingImage && isGeneratingVideo
                          ? `Đang tạo Ảnh & Video (${videoElapsedSec}s)...`
                          : isGeneratingImage
                            ? 'Đang tạo & lưu Ảnh học liệu GDTC...'
                            : `Đang dựng Video thị phạm (${videoElapsedSec}s)...`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>
                        {generateMode === 'image'
                          ? imageEngine === 'free_vector'
                            ? `Tạo Ảnh Miễn Phí 0đ (${imageResolution})`
                            : `Tạo Ảnh Pro Trả Phí (${imageResolution})`
                          : generateMode === 'video'
                            ? videoEngine === 'free_anim'
                              ? 'Tạo Video 4 Nhịp Miễn Phí (0đ)'
                              : videoWorkflowMode === 'storyboard'
                                ? `Tạo & Ghép ${storyboardScenes.length} Phân Cảnh Pro (${videoResolution.toUpperCase()} · ~${storyboardScenes.reduce((s, sc) => s + parseInt(sc.duration, 10), 0)}s)`
                                : `Tạo Video Omni Pro (${videoResolution.toUpperCase()} · ${videoDuration})`
                            : hocLieuMode === 'free'
                              ? `Tạo Ảnh ${imageResolution} & Video Miễn Phí (0đ)`
                              : `Tạo Ảnh ${imageResolution} & Video Pro (${videoResolution.toUpperCase()})`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </aside>

            {/* RIGHT OUTPUT STAGE: GENERATED IMAGES + DETAILED ANALYSIS + PERSISTENT HISTORY */}
            <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-slate-50">
              {/* Stage Sub-Header Bar */}
              <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap shrink-0">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStageView('detail')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      stageView === 'detail'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Hình ảnh &amp; Chi tiết phân tích</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageView('history')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      stageView === 'history'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>
                      Lịch sử đã tạo ({generatedImages.length} ảnh
                      {generatedVideos.length > 0 ? ` · ${generatedVideos.length} video` : ''})
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {activeImage?.savedToLibrary && stageView === 'detail' && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        Đã lưu Học liệu · Khối {activeImage.grade} · {getFolderLabel(activeImage.folder)}
                      </span>
                    </span>
                  )}
                  {activeVideo?.savedToLocalDb && stageView === 'detail' && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg">
                      <Check className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Video đã tự lưu ({generatedVideos.length})</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Stage Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                {stageView === 'history' ? (
                  /* ==================== FULL PERSISTENT HISTORY GALLERY VIEW ==================== */
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                          Lịch Sử Học Liệu Số GDTC Đã Tạo ({generatedImages.length} ảnh · {generatedVideos.length} video)
                        </h3>
                        <p className="text-xs text-slate-500">
                          Tất cả hình ảnh và video học liệu sau khi tạo đều được tự động lưu bền vững trên máy để thầy cô xem lại hoặc tải về bất cứ lúc nào.
                        </p>
                      </div>
                      <div className="relative w-full sm:w-72">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={historySearch}
                          onChange={(e) => setHistorySearch(e.target.value)}
                          placeholder="Tìm theo tên động tác, video, chuyên đề, khối..."
                          className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* SAVED VIDEOS SECTION IN HISTORY */}
                    {filteredHistoryVideos.length > 0 && (
                      <section className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                            <Clapperboard className="w-4 h-4 text-indigo-600" />
                            <span>Video Học Liệu Đã Tự Lưu ({filteredHistoryVideos.length})</span>
                          </h4>
                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            Tự động lưu tối đa {MAX_VIDEO_HISTORY_ITEMS} video gần nhất
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                          {filteredHistoryVideos.map((vid) => (
                            <div
                              key={vid.id}
                              className={`rounded-2xl bg-white border shadow-2xs overflow-hidden flex flex-col transition ${
                                activeVideo?.id === vid.id
                                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                                  : 'border-slate-200 hover:border-indigo-300'
                              }`}
                            >
                              <div
                                onClick={() => {
                                  setActiveVideoId(vid.id);
                                  setStageView('detail');
                                }}
                                className="h-44 bg-slate-950 flex items-center justify-center relative cursor-pointer group overflow-hidden"
                              >
                                <video
                                  src={vid.videoUrl}
                                  preload="metadata"
                                  muted
                                  playsInline
                                  className="h-full w-full object-contain group-hover:scale-[1.02] transition"
                                />
                                <div className="absolute inset-0 bg-slate-950/25 group-hover:bg-slate-950/10 flex items-center justify-center transition">
                                  <span className="w-10 h-10 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow-md">
                                    <Play className="w-4 h-4 ml-0.5" />
                                  </span>
                                </div>
                                <span className="absolute top-2 left-2 text-[10px] font-extrabold bg-slate-900/85 text-white px-2 py-0.5 rounded-md tabular-nums">
                                  {vid.resolution.toUpperCase()} · {vid.durationSec ? `${vid.durationSec}s` : vid.duration} · {vid.aspectRatio}
                                </span>
                                {vid.savedToLocalDb && (
                                  <span className="absolute top-2 right-2 text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    Đã tự lưu
                                  </span>
                                )}
                              </div>

                              <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                                <div className="space-y-1">
                                  <h4 className="text-xs font-extrabold text-slate-900 line-clamp-1">
                                    {vid.title}
                                  </h4>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500">
                                    {vid.voiceLabel && (
                                      <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                        {vid.voiceLabel}
                                      </span>
                                    )}
                                    {vid.sizeBytes ? (
                                      <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded tabular-nums">
                                        {formatVideoFileSize(vid.sizeBytes)}
                                      </span>
                                    ) : null}
                                    <span className="inline-flex items-center gap-0.5">
                                      <Clock className="w-3 h-3" />
                                      {formatDateTime(vid.createdAt)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveVideoId(vid.id);
                                      setStageView('detail');
                                    }}
                                    className="flex-1 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <Play className="w-3 h-3" />
                                    <span>Xem &amp; Phát</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDownloadingVideo}
                                    onClick={() => handleDownloadGeneratedVideo(vid)}
                                    className="py-1.5 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                                    title="Tải video học liệu về máy"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Tải</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGeneratedVideo(vid.id)}
                                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                                    title="Xóa video khỏi lịch sử"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* SAVED IMAGES SECTION IN HISTORY */}
                    {filteredHistoryImages.length === 0 && filteredHistoryVideos.length === 0 ? (
                      <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
                        <History className="w-8 h-8 text-slate-300 mx-auto" />
                        <div className="text-sm font-bold text-slate-700">
                          {generatedImages.length === 0 && generatedVideos.length === 0
                            ? 'Chưa có hình ảnh hoặc video nào được tạo trong lịch sử.'
                            : 'Không tìm thấy học liệu phù hợp với từ khóa tìm kiếm.'}
                        </div>
                        <p className="text-xs text-slate-500">
                          Chọn ảnh mẫu từ Kho SGK bên trái và bấm Tạo Ảnh hoặc Tạo Video GDTC — học liệu sẽ tự động lưu tại đây.
                        </p>
                      </div>
                    ) : filteredHistoryImages.length > 0 ? (
                      <section className="space-y-3">
                        {filteredHistoryVideos.length > 0 && (
                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                            <ImageIcon className="w-4 h-4 text-blue-600" />
                            <span>Hình Ảnh Học Liệu Đã Tạo ({filteredHistoryImages.length})</span>
                          </h4>
                        )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filteredHistoryImages.map((item) => (
                          <div
                            key={item.id}
                            className={`rounded-2xl bg-white border shadow-2xs overflow-hidden flex flex-col transition ${
                              activeImage?.id === item.id
                                ? 'border-blue-500 ring-2 ring-blue-500/20'
                                : 'border-slate-200 hover:border-blue-300'
                            }`}
                          >
                            <div
                              onClick={() => {
                                setActiveImageId(item.id);
                                setStageView('detail');
                              }}
                              className="h-48 bg-slate-100/80 p-3 flex items-center justify-center relative cursor-pointer group"
                            >
                              <img
                                src={item.imageDataUrl}
                                alt={item.title}
                                className="max-h-full max-w-full object-contain rounded-lg group-hover:scale-[1.02] transition"
                              />
                              <span className="absolute top-2 left-2 text-[10px] font-extrabold bg-slate-900/80 text-white px-2 py-0.5 rounded-md tabular-nums">
                                {item.resolution} · {item.aspectRatio}
                              </span>
                              {item.savedToLibrary && (
                                <span className="absolute top-2 right-2 text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-md flex items-center gap-1">
                                  <Check className="w-3 h-3" />
                                  Đã lưu Học liệu
                                </span>
                              )}
                            </div>

                            <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                              <div className="space-y-1">
                                <h4 className="text-xs font-extrabold text-slate-900 line-clamp-1">
                                  {item.title}
                                </h4>
                                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500">
                                  <span className="font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                    {item.sportTopic}
                                  </span>
                                  <span>Khối {item.grade}</span>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-0.5">
                                    <Clock className="w-3 h-3" />
                                    {formatDateTime(item.createdAt)}
                                  </span>
                                </div>
                                {(item.analysisDetails?.postureAnalysis || item.imagePrompt) && (
                                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed pt-0.5">
                                    {item.analysisDetails?.postureAnalysis || item.imagePrompt}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveImageId(item.id);
                                    setStageView('detail');
                                  }}
                                  className="flex-1 py-1.5 px-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Xem chi tiết</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUseHistoryAsReference(item)}
                                  className="py-1.5 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer"
                                  title="Nạp làm ảnh tham chiếu để tái tạo tiếp hoặc dựng video"
                                >
                                  Dùng lại
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStandardDownload(item.imageDataUrl, item.title)}
                                  className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                                  title="Tải phiên bản ảnh thường (chèn vào giáo án)"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleHighQualityDownload(
                                      item.imageDataUrl,
                                      item.title,
                                      item.resolution,
                                      Boolean(item.watermarked)
                                    )
                                  }
                                  className={`p-1.5 rounded-lg border cursor-pointer ${
                                    canDownloadHighQuality
                                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                                      : 'bg-slate-100 hover:bg-amber-50 text-slate-600 border-slate-200'
                                  }`}
                                  title={
                                    canDownloadHighQuality
                                      ? `Tải ảnh chất lượng cao (${item.resolution})`
                                      : 'Tải ảnh chất lượng cao (Tạm khóa với tài khoản trải nghiệm)'
                                  }
                                >
                                  {canDownloadHighQuality ? (
                                    <Sparkles className="w-3.5 h-3.5" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteHistoryItem(item.id)}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 cursor-pointer"
                                  title="Xóa khỏi lịch sử"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      </section>
                    ) : null}
                  </div>
                ) : (
                  /* ==================== ACTIVE DETAIL VIEW: IMAGE + ANALYSIS + QUICK HISTORY ==================== */
                  <>
                    {/* Live AI Analysis Card (when user ran analysis before generating a new image) */}
                    {currentAnalysis && (!activeImage || activeImage.analysisDetails !== currentAnalysis) && (
                      <section className="rounded-2xl bg-white border border-indigo-200 shadow-xs overflow-hidden">
                        <div className="px-4 py-2.5 bg-indigo-50/80 border-b border-indigo-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-indigo-600" />
                            <h3 className="text-xs sm:text-sm font-extrabold text-indigo-950">
                              Kết quả AI phân tích ảnh tham chiếu: {currentAnalysis.title}
                            </h3>
                          </div>
                          {currentAnalysis.suggestedTopic && (
                            <span className="text-[11px] font-bold text-indigo-700 bg-white border border-indigo-200 px-2 py-0.5 rounded-md">
                              {currentAnalysis.suggestedTopic}
                            </span>
                          )}
                        </div>
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                            <div className="font-extrabold text-slate-900">
                              Phân tích tư thế &amp; giải phẫu kỹ thuật
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {currentAnalysis.postureAnalysis}
                            </p>
                          </div>
                          <div className="rounded-xl bg-amber-50/60 border border-amber-200/80 p-3 space-y-1">
                            <div className="font-extrabold text-amber-950">
                              Trọng tâm sư phạm &amp; lỗi sai cần tránh
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {currentAnalysis.keyTeachingPoints || 'Giữ đúng biên độ khớp, nhịp điệu đều và tư thế an toàn cho học sinh.'}
                            </p>
                          </div>
                          {currentAnalysis.sgkTechnicalGuide && (
                            <div className="md:col-span-2 rounded-xl bg-emerald-50/60 border border-emerald-200/80 p-3 space-y-1">
                              <div className="font-extrabold text-emerald-950">
                                Trình tự hướng dẫn kỹ thuật chuẩn Sách giáo khoa GDTC
                              </div>
                              <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                                {currentAnalysis.sgkTechnicalGuide}
                              </p>
                            </div>
                          )}
                        </div>
                      </section>
                    )}

                    {/* Empty Welcome Stage (ONLY when no history, no analysis, not busy, not in storyboard studio) */}
                    {historyLoaded &&
                      !activeImage &&
                      !activeVideo &&
                      !currentAnalysis &&
                      !isGeneratingImage &&
                      !isGeneratingVideo &&
                      !(videoWorkflowMode === 'storyboard' && (generateMode === 'video' || generateMode === 'both')) && (
                        <div className="max-w-3xl mx-auto py-3 space-y-6">
                          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
                            <div className="flex items-start gap-3.5">
                              <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                                <Sparkles className="w-5 h-5" />
                              </div>
                              <div className="space-y-1">
                                <h3 className="text-base font-extrabold text-slate-900">
                                  Xưởng Tạo Học Liệu Số GDTC Từ Ảnh Tham Chiếu
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                  Chọn ảnh từ <strong>Kho SGK</strong> hoặc tải ảnh lên ở cột trái.
                                  Mọi hình ảnh tạo ra sẽ <strong>hiển thị ngay tại đây</strong>, đi kèm{' '}
                                  <strong>thông tin chi tiết AI đã phân tích</strong> và{' '}
                                  <strong>tự động lưu vào Học liệu</strong> + Lịch sử để xem lại bất kỳ lúc nào.
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                                <div className="text-xs font-extrabold text-slate-900">
                                  Bước 1 · Chọn ảnh mẫu
                                </div>
                                <p className="text-[11px] text-slate-600 mt-1">
                                  Chọn từ Kho SGK, kéo thả hoặc dán <kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">Ctrl+V</kbd>.
                                </p>
                              </div>
                              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                                <div className="text-xs font-extrabold text-slate-900">
                                  Bước 2 · AI phân tích sâu
                                </div>
                                <p className="text-[11px] text-slate-600 mt-1">
                                  Bấm <strong>AI tự phân tích</strong> để đọc tư thế giải phẫu &amp; điểm trọng tâm sư phạm.
                                </p>
                              </div>
                              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                                <div className="text-xs font-extrabold text-slate-900">
                                  Bước 3 · Tạo &amp; Tự động lưu
                                </div>
                                <p className="text-[11px] text-slate-600 mt-1">
                                  Ảnh 2K/4K tự động lưu vào Học liệu và Lịch sử để chèn bài bất cứ lúc nào.
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Quick-Start GDTC Prompts */}
                          <div className="space-y-2.5">
                            <p className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">
                              Gợi ý nhanh theo chương trình GDTC phổ thông
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              {QUICK_SAMPLE_PROMPTS.map((sample) => (
                                <button
                                  key={sample.title}
                                  type="button"
                                  onClick={() => {
                                    setSportTopic(sample.sport);
                                    setAiTitle(sample.title);
                                    setImagePrompt(sample.imagePrompt);
                                    setVideoPrompt(sample.videoPrompt);
                                    showToast?.(`Đã điền mẫu "${sample.title}"`);
                                  }}
                                  className="text-left rounded-xl bg-white border border-slate-200 hover:border-blue-500 p-3.5 shadow-2xs transition cursor-pointer group space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10.5px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                                      {sample.sport}
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition" />
                                  </div>
                                  <div className="text-xs font-extrabold text-slate-900 leading-snug">
                                    {sample.title}
                                  </div>
                                  <p className="text-[11px] text-slate-500 line-clamp-3 leading-relaxed">
                                    {sample.imagePrompt}
                                  </p>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                    {/* ACTIVE GENERATED IMAGE + DETAILED ANALYSIS PANEL */}
                    {(activeImage || isGeneratingImage) && (
                      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                        {/* Image Viewer Card (7 cols) */}
                        <div className="xl:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
                            <div className="flex items-center gap-2 min-w-0">
                              <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
                              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                {activeImage?.title || 'Đang sinh ảnh học liệu GDTC...'}
                              </h3>
                            </div>
                            {activeImage && (
                              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md shrink-0 tabular-nums">
                                {activeImage.resolution} · {activeImage.aspectRatio}
                              </span>
                            )}
                          </div>

                          <div className="p-4 bg-slate-100/70 flex items-center justify-center min-h-[320px] relative">
                            {isGeneratingImage && (
                              <div className="absolute inset-0 z-10 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5 p-4 text-center">
                                <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
                                <div className="text-xs font-extrabold text-slate-900">
                                  Đang kiến tạo Ảnh Học Liệu GDTC ({imageResolution})...
                                </div>
                                <p className="text-[11px] text-slate-500 max-w-xs">
                                  Ảnh tạo xong sẽ hiển thị ngay tại đây và tự động lưu vào Học liệu + Lịch sử.
                                </p>
                              </div>
                            )}
                            {activeImage && (
                              <img
                                src={activeImage.imageDataUrl}
                                alt={activeImage.title}
                                className="max-h-[440px] max-w-full object-contain rounded-lg shadow-xs bg-white"
                              />
                            )}
                          </div>

                          {activeImage && (
                            <div className="p-4 border-t border-slate-100 space-y-2.5 bg-white">
                              <div className="flex flex-wrap items-center gap-2">
                                {onSaveAndAttachToLesson && (
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAndAttachAiImage(activeImage)}
                                    className="flex-1 min-w-[140px] py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                  >
                                    <FilePlus2 className="w-3.5 h-3.5" />
                                    <span>Chèn vào Giáo Án</span>
                                  </button>
                                )}

                                {onSaveToLibrary && (
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAiImageCopy(activeImage)}
                                    className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                    title="Lưu thêm một bản vào Học liệu theo Khối & Thư mục đang chọn"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>
                                      {activeImage.savedToLibrary ? 'Lưu bản sao' : 'Lưu vào Học liệu'}
                                    </span>
                                  </button>
                                )}

                                {sourceLibraryItem && onReplaceLibraryImage && (
                                  <button
                                    type="button"
                                    onClick={() => handleReplaceOriginalImage(activeImage)}
                                    className="py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                    title={`Cập nhật thay thế trực tiếp ảnh "${sourceLibraryItem.title}" trong Thư viện`}
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    <span>Cập nhật ảnh gốc</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStandardDownload(activeImage.imageDataUrl, activeImage.title)
                                  }
                                  className="py-2 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                                  title="Tải phiên bản ảnh thường bằng trình duyệt để chèn vào giáo án"
                                >
                                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Tải ảnh thường (Giáo án)</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleHighQualityDownload(
                                      activeImage.imageDataUrl,
                                      activeImage.title,
                                      activeImage.resolution,
                                      Boolean(activeImage.watermarked)
                                    )
                                  }
                                  className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                                    canDownloadHighQuality
                                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-xs'
                                      : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300'
                                  }`}
                                  title={
                                    canDownloadHighQuality
                                      ? `Tải ảnh chất lượng cao (${activeImage.resolution}) bản gốc`
                                      : 'Tải ảnh chất lượng cao (Tạm khóa đối với tài khoản trải nghiệm)'
                                  }
                                >
                                  {canDownloadHighQuality ? (
                                    <Download className="w-3.5 h-3.5" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                                  )}
                                  <span>Tải ảnh chất lượng cao ({activeImage.resolution})</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={
                                    isGeneratingVideo ||
                                    (!isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin)
                                  }
                                  onClick={() => {
                                    const canBuildFreeVideo =
                                      isFreeModeEnabledByAdmin && videoEngine === 'free_anim';
                                    if (!canBuildFreeVideo && !isPaidModeEnabledByAdmin) {
                                      setAiError(
                                        'Quản trị viên hiện tạm tắt chế độ Video Chất lượng cao Trả phí (Pro).'
                                      );
                                      return;
                                    }
                                    if (!canBuildFreeVideo && !canCreateAiHd) {
                                      setLockedStudioFeature('ai_hd_create');
                                      return;
                                    }
                                    setRefImageUrl(activeImage.imageDataUrl);
                                    setRefImageLabel(`${activeImage.title} (Ảnh AI vừa tạo)`);
                                    runVideoGeneration(activeImage.imageDataUrl, activeImage.videoPrompt);
                                  }}
                                  className="py-2 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 disabled:opacity-50 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                                  title={
                                    isFreeModeEnabledByAdmin && videoEngine === 'free_anim'
                                      ? 'Dùng chính ảnh này để dựng Video 4 nhịp miễn phí (0đ)'
                                      : canCreateAiHd && isPaidModeEnabledByAdmin
                                        ? 'Dùng chính ảnh HD này để dựng Video thị phạm Pro'
                                        : 'Dựng Video thị phạm Pro đang tạm khóa'
                                  }
                                >
                                  {(isFreeModeEnabledByAdmin && videoEngine === 'free_anim') ||
                                  (canCreateAiHd && isPaidModeEnabledByAdmin) ? (
                                    <Film className="w-3.5 h-3.5" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                                  )}
                                  <span>
                                    {videoEngine === 'free_anim' ? 'Dựng Video 0đ' : 'Dựng Video Pro'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Detailed Analysis & Metadata Card (5 cols) */}
                        {activeImage && (
                          <div className="xl:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                                <FileText className="w-4 h-4 text-indigo-600" />
                                <span>Thông tin chi tiết đã phân tích</span>
                              </h4>
                              <span className="text-[10.5px] text-slate-500 inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDateTime(activeImage.createdAt)}
                              </span>
                            </div>

                            <div className="p-4 space-y-3 text-xs">
                              {/* Quick Metadata Grid */}
                              <div className="grid grid-cols-2 gap-2">
                                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                                  <div className="text-[10px] font-semibold text-slate-500">Cấp học &amp; Chuyên đề</div>
                                  <div className="font-bold text-slate-900 truncate">
                                    {getLevelLabel(activeImage.educationLevel)} · {activeImage.sportTopic}
                                  </div>
                                </div>
                                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                                  <div className="text-[10px] font-semibold text-slate-500">Phong cách &amp; Lưu trữ</div>
                                  <div className="font-bold text-slate-900 truncate">
                                    {getStyleLabel(activeImage.stylePreset)}
                                  </div>
                                </div>
                              </div>

                              {/* Reference Image Comparison Mini-Card */}
                              {activeImage.referenceImageUrl && (
                                <div className="rounded-xl bg-blue-50/50 border border-blue-200/80 p-2.5 flex items-center gap-3">
                                  <img
                                    src={activeImage.referenceImageUrl}
                                    alt="Ảnh tham chiếu gốc"
                                    className="w-16 h-16 rounded-lg bg-white border border-slate-200 object-contain shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[10.5px] font-extrabold text-blue-900">
                                      Ảnh tham chiếu gốc
                                    </div>
                                    <div className="text-[11px] text-slate-700 truncate">
                                      {activeImage.referenceLabel || activeImage.title}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleUseHistoryAsReference(activeImage)}
                                      className="mt-1 text-[10.5px] font-bold text-indigo-700 hover:underline cursor-pointer"
                                    >
                                      Nạp ảnh AI này để tái tạo tiếp →
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Posture & Biomechanical Analysis */}
                              {activeAnalysisToShow?.postureAnalysis && (
                                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                                  <div className="text-[11px] font-extrabold text-slate-900">
                                    Phân tích tư thế &amp; giải phẫu vận động
                                  </div>
                                  <p className="text-[11.5px] text-slate-700 leading-relaxed">
                                    {activeAnalysisToShow.postureAnalysis}
                                  </p>
                                </div>
                              )}

                              {/* Key Teaching Points */}
                              {activeAnalysisToShow?.keyTeachingPoints && (
                                <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-1">
                                  <div className="text-[11px] font-extrabold text-amber-950">
                                    Trọng tâm sư phạm &amp; lỗi sai cần tránh
                                  </div>
                                  <p className="text-[11.5px] text-slate-700 leading-relaxed">
                                    {activeAnalysisToShow.keyTeachingPoints}
                                  </p>
                                </div>
                              )}

                              {/* SGK Technical Breakdown */}
                              {activeAnalysisToShow?.sgkTechnicalGuide && (
                                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 space-y-1">
                                  <div className="text-[11px] font-extrabold text-emerald-950">
                                    Hướng dẫn kỹ thuật chuẩn SGK GDTC
                                  </div>
                                  <p className="text-[11.5px] text-slate-700 leading-relaxed whitespace-pre-line">
                                    {activeAnalysisToShow.sgkTechnicalGuide}
                                  </p>
                                </div>
                              )}

                              {/* Prompt Used for Image Generation */}
                              <div className="rounded-xl bg-indigo-50/50 border border-indigo-100 p-3 space-y-1">
                                <div className="text-[11px] font-extrabold text-indigo-950">
                                  Mô tả kỹ thuật tạo hình ảnh
                                </div>
                                <p className="text-[11.5px] text-slate-700 leading-relaxed">
                                  {activeImage.imagePrompt ||
                                    'Giữ nguyên tư thế chuẩn từ ảnh tham chiếu và nâng cấp sắc nét chuẩn học liệu GDTC.'}
                                </p>
                              </div>

                              {activeImage.videoPrompt && (
                                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                                  <div className="text-[11px] font-extrabold text-slate-800">
                                    Kịch bản chuyển động Video thị phạm
                                  </div>
                                  <p className="text-[11.5px] text-slate-700 leading-relaxed">
                                    {activeImage.videoPrompt}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* MULTI-SCENE STORYBOARD STUDIO (visible when videoWorkflowMode === 'storyboard' & video/both mode) */}
                    {(generateMode === 'video' || generateMode === 'both') &&
                      videoWorkflowMode === 'storyboard' && (
                        <section className="rounded-2xl bg-white border border-indigo-200 shadow-xs overflow-hidden">
                          <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 to-blue-50 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Scissors className="w-4 h-4 text-indigo-600 shrink-0" />
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-xs sm:text-sm font-extrabold text-indigo-950">
                                    Xưởng Phân Cảnh &amp; Ghép Video Chuẩn SGV
                                  </h3>
                                  <span
                                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                                      videoContentCategory === 'game'
                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                                        : 'bg-indigo-100 text-indigo-900 border border-indigo-200'
                                    }`}
                                  >
                                    {videoContentCategory === 'game'
                                      ? 'Trò chơi vận động · Tốc độ thật'
                                      : 'Thị phạm kỹ thuật · Chậm → Thực tế'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-600">
                                  Cảnh sau tự động kế thừa khung hình cuối cảnh trước để khóa cứng 1 sân tập, 1 đội hình &amp; chỉ vẽ đúng dụng cụ SGV.
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 text-emerald-900 text-[10.5px] font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={chainSceneContinuity}
                                  onChange={(e) => setChainSceneContinuity(e.target.checked)}
                                  className="w-3.5 h-3.5 accent-emerald-600 rounded cursor-pointer"
                                />
                                <span>Nối tiếp khung hình cuối</span>
                              </label>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setStoryboardScenes(
                                    buildDefaultStoryboardScenes(
                                      aiTitle,
                                      sportTopic,
                                      teacherVoice,
                                      videoPrompt,
                                      videoContentCategory
                                    )
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-indigo-200 text-indigo-800 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                              >
                                {videoContentCategory === 'game'
                                  ? 'Nạp mẫu Trò chơi SGV'
                                  : 'Nạp mẫu Chậm → Thực tế'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={handleCreateBlankCustomStoryboard}
                                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                                title="Khởi tạo khung phân cảnh tự soạn theo kịch bản riêng của thầy/cô"
                              >
                                Tự soạn kịch bản riêng
                              </button>
                              <button
                                type="button"
                                disabled={isBusy || storyboardScenes.length >= 8}
                                onClick={handleAddStoryboardScene}
                                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                title="Thêm phân cảnh (tối đa 8 cảnh, tổng thời lượng lên đến 120 giây)"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Thêm cảnh ({storyboardScenes.length}/8)</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleComposeStoryboardMaster(true)}
                                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold flex items-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
                              >
                                {isComposingStoryboard ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                )}
                                <span>
                                  {storyboardScenes.every((s) => s.status === 'completed' && s.jobId)
                                    ? 'Ghép lại Video dài (Âm thanh mới)'
                                    : 'Tạo từng cảnh & Ghép Video dài'}
                                </span>
                              </button>
                            </div>
                          </div>

                          {/* Locked Master Scene Bible Strip (Anti-Hallucination & Continuity Guard) */}
                          {lockedSceneBible &&
                            (lockedSceneBible.allowedEquipment?.length ||
                              lockedSceneBible.forbiddenElements?.length ||
                              lockedSceneBible.physicsAndTempo) && (
                              <div className="px-4 py-2.5 bg-emerald-50/50 border-b border-emerald-100 grid grid-cols-1 md:grid-cols-3 gap-2 text-[10.5px]">
                                {lockedSceneBible.allowedEquipment &&
                                  lockedSceneBible.allowedEquipment.length > 0 && (
                                    <div>
                                      <span className="font-extrabold text-emerald-950 block">
                                        Dụng cụ &amp; vạch sân SGV được phép:
                                      </span>
                                      <span className="text-slate-700">
                                        {lockedSceneBible.allowedEquipment.join(', ')}
                                      </span>
                                    </div>
                                  )}
                                {lockedSceneBible.forbiddenElements &&
                                  lockedSceneBible.forbiddenElements.length > 0 && (
                                    <div>
                                      <span className="font-extrabold text-rose-900 block">
                                        Cấm bịa đặt ngoài SGV:
                                      </span>
                                      <span className="text-slate-700">
                                        {lockedSceneBible.forbiddenElements.join(', ')}
                                      </span>
                                    </div>
                                  )}
                                {lockedSceneBible.physicsAndTempo && (
                                  <div>
                                    <span className="font-extrabold text-indigo-950 block">
                                      Quy luật tốc độ &amp; không gian:
                                    </span>
                                    <span className="text-slate-700">
                                      {lockedSceneBible.physicsAndTempo}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}

                          <div
                            className={`p-4 grid grid-cols-1 gap-3 ${
                              storyboardScenes.length === 2
                                ? 'lg:grid-cols-2'
                                : 'lg:grid-cols-3'
                            }`}
                          >
                            {storyboardScenes.map((scene, idx) => (
                              <div
                                key={scene.id}
                                className={`rounded-xl border p-3 flex flex-col gap-2 transition ${
                                  scene.status === 'completed'
                                    ? 'bg-emerald-50/35 border-emerald-200'
                                    : scene.status === 'generating'
                                      ? 'bg-indigo-50/60 border-indigo-400 ring-1 ring-indigo-400/30'
                                      : scene.status === 'failed'
                                        ? 'bg-rose-50/40 border-rose-200'
                                        : 'bg-slate-50/70 border-slate-200'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[10.5px] font-extrabold px-2 py-0.5 rounded-md bg-indigo-600 text-white shrink-0">
                                    Cảnh {idx + 1}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <select
                                      value={scene.duration}
                                      onChange={(e) =>
                                        handleUpdateStoryboardScene(scene.id, {
                                          duration: e.target.value as SceneDuration,
                                        })
                                      }
                                      className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-[10.5px] font-bold text-slate-800"
                                    >
                                      <option value="5s">5s</option>
                                      <option value="6s">6s</option>
                                      <option value="8s">8s</option>
                                      <option value="10s">10s</option>
                                      <option value="12s">12s</option>
                                      <option value="15s">15s</option>
                                    </select>
                                    <button
                                      type="button"
                                      disabled={idx === 0 || isBusy}
                                      onClick={() => handleMoveStoryboardScene(idx, -1)}
                                      className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                                      title="Đưa lên trước"
                                    >
                                      <ChevronUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === storyboardScenes.length - 1 || isBusy}
                                      onClick={() => handleMoveStoryboardScene(idx, 1)}
                                      className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                                      title="Đưa xuống sau"
                                    >
                                      <ChevronDown className="w-3 h-3" />
                                    </button>
                                    {storyboardScenes.length > 1 && (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleRemoveStoryboardScene(scene.id)}
                                        className="p-1 rounded bg-white border border-slate-200 text-slate-400 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                                        title="Xóa phân cảnh"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={scene.title}
                                    onChange={(e) =>
                                      handleUpdateStoryboardScene(scene.id, { title: e.target.value })
                                    }
                                    className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11.5px] font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                                  />
                                  <select
                                    value={scene.role}
                                    onChange={(e) =>
                                      handleUpdateStoryboardScene(scene.id, {
                                        role: e.target.value as VideoSceneRole,
                                      })
                                    }
                                    title="Vai trò sư phạm của phân cảnh"
                                    className="bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-700 max-w-[118px]"
                                  >
                                    <option value="slow_breakdown">Thị phạm chậm</option>
                                    <option value="realtime_flow">Thực hiện thực tế</option>
                                    <option value="game_setup">Đội hình &amp; Hiệu lệnh</option>
                                    <option value="game_action">Diễn biến trò chơi</option>
                                    <option value="game_finish">Ghi điểm &amp; Kết thúc</option>
                                    <option value="return_finish">Hoàn tất / Về đích</option>
                                  </select>
                                </div>

                                {scene.videoUrl && (
                                  <video
                                    key={scene.videoUrl}
                                    src={scene.videoUrl}
                                    controls
                                    playsInline
                                    className="w-full h-32 rounded-lg bg-black object-contain"
                                  />
                                )}

                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-slate-600">
                                    Kịch bản hình ảnh &amp; động tác riêng của cảnh {idx + 1}:
                                  </span>
                                  <textarea
                                    rows={3}
                                    value={scene.visualPrompt}
                                    onChange={(e) =>
                                      handleUpdateStoryboardScene(scene.id, {
                                        visualPrompt: e.target.value,
                                      })
                                    }
                                    className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-indigo-500 resize-y"
                                  />
                                </div>

                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-1 flex-wrap">
                                    <span className="text-[10px] font-extrabold text-indigo-900">
                                      Kịch bản âm thanh / Lời thoại GV (sửa trước khi tạo):
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {(() => {
                                        const est = estimateViSpeechSec(scene.teacherScript);
                                        const sceneSec = parseInt(scene.duration, 10) || 8;
                                        return est.words > 0 ? (
                                          <span
                                            className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                                              est.approxSec > sceneSec + 1.5
                                                ? 'bg-amber-100 text-amber-900'
                                                : 'bg-slate-100 text-slate-600'
                                            }`}
                                          >
                                            {est.words} từ · ~{est.approxSec}s/{sceneSec}s
                                          </span>
                                        ) : null;
                                      })()}
                                      {(teacherVoice === 'male' || teacherVoice === 'female') &&
                                        scene.teacherScript.trim() && (
                                          <button
                                            type="button"
                                            disabled={isPreviewingVoice}
                                            onClick={() =>
                                              handlePreviewTeacherVoice(scene.teacherScript)
                                            }
                                            className="text-[10px] font-bold text-emerald-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                                          >
                                            <Volume2 className="w-3 h-3" />
                                            <span>Nghe AI</span>
                                          </button>
                                        )}
                                    </div>
                                  </div>
                                  <textarea
                                    rows={2}
                                    value={scene.teacherScript}
                                    onChange={(e) =>
                                      handleUpdateStoryboardScene(scene.id, {
                                        teacherScript: e.target.value,
                                      })
                                    }
                                    placeholder="Chỉnh sửa lời thuyết minh / khẩu lệnh riêng cho cảnh này..."
                                    className="w-full bg-white border border-indigo-200 rounded-lg px-2 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-indigo-500 resize-y"
                                  />
                                  {teacherVoice !== 'none' && (
                                    <TeacherVoiceInputControl
                                      value={scene.customAudio || null}
                                      onChange={(clip) =>
                                        handleUpdateStoryboardScene(scene.id, { customAudio: clip })
                                      }
                                      targetDurationSec={parseInt(scene.duration, 10) || 8}
                                      disabled={isBusy}
                                      compact
                                    />
                                  )}
                                </div>

                                {scene.error && (
                                  <p className="text-[10.5px] text-rose-600 leading-snug">
                                    {scene.error}
                                  </p>
                                )}

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleGenerateSingleStoryboardScene(scene.id)}
                                  className={`mt-auto w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-55 ${
                                    scene.status === 'completed'
                                      ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300'
                                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                  }`}
                                >
                                  {scene.status === 'generating' ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      <span>Đang dựng ({scene.elapsedSec || 1}s)...</span>
                                    </>
                                  ) : scene.status === 'completed' ? (
                                    <>
                                      <RefreshCw className="w-3.5 h-3.5" />
                                      <span>Đã xong · Tạo lại cảnh này</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="w-3.5 h-3.5" />
                                      <span>Tạo phân cảnh {idx + 1}</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                    {/* ACTIVE GENERATED VIDEO CARD */}
                    {(activeVideo || isGeneratingVideo) && (
                      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-indigo-50/60 flex-wrap">
                          <div className="flex items-center gap-2 min-w-0">
                            <Clapperboard className="w-4 h-4 text-indigo-600 shrink-0" />
                            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                              {activeVideo?.title || 'Đang dựng Video thị phạm GDTC chuẩn SGK...'}
                            </h3>
                          </div>
                          {activeVideo ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {activeVideo.savedToLocalDb && (
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>
                                    Đã tự lưu{activeVideo.sizeBytes ? ` · ${formatVideoFileSize(activeVideo.sizeBytes)}` : ''}
                                  </span>
                                </span>
                              )}
                              {activeVideo.voiceLabel && (
                                <span className="text-[10.5px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                  {activeVideo.voiceLabel}
                                </span>
                              )}
                              {activeVideo.hasBgm && (
                                <span className="text-[10.5px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                  Nhạc nền
                                </span>
                              )}
                              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md shrink-0 tabular-nums">
                                {activeVideo.resolution === '4k'
                                  ? '4K Ultra HD'
                                  : activeVideo.resolution === '1080p'
                                    ? '1080p Full HD'
                                    : '720p HD'}{' '}
                                ·{' '}
                                {activeVideo.durationSec
                                  ? `${activeVideo.durationSec}s`
                                  : activeVideo.duration}{' '}
                                · {activeVideo.aspectRatio}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[11px] font-bold text-indigo-700 tabular-nums">
                              {videoElapsedSec}s
                            </span>
                          )}
                        </div>

                        <div className="p-4 bg-slate-950 flex items-center justify-center min-h-[290px] relative">
                          {isGeneratingVideo && (
                            <div className="absolute inset-0 z-10 bg-slate-950/90 flex flex-col items-center justify-center gap-3 p-5 text-center">
                              <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
                                <Loader2 className="w-6 h-6 text-indigo-300 animate-spin" />
                              </div>
                              <div className="space-y-1">
                                <div className="text-sm font-extrabold text-white tabular-nums">
                                  {videoProgressLabel || 'Đang dựng Video thị phạm HD...'} ({videoElapsedSec}s)
                                </div>
                                <p className="text-xs text-slate-300 max-w-sm leading-relaxed">
                                  Hệ thống đang kết xuất động tác chuẩn mực SGK (không xuyên vật cản), thu âm giọng GV, hòa nhạc nền và gắn logo bản quyền PE SmartPlan 2.0.
                                </p>
                              </div>
                            </div>
                          )}
                          {activeVideo && (
                            <div className="relative w-full flex items-center justify-center">
                              <video
                                key={activeVideo.videoUrl}
                                src={activeVideo.videoUrl}
                                controls
                                playsInline
                                className="w-full max-h-[420px] rounded-lg bg-black"
                              />
                              {!activeVideo.watermarked && (
                                <img
                                  src="/assets/smartplan-watermark.png"
                                  alt="© Bản quyền PE SmartPlan 2.0"
                                  className="pointer-events-none select-none absolute bottom-12 right-3 h-7 sm:h-8 w-auto opacity-95 drop-shadow-md"
                                />
                              )}
                            </div>
                          )}
                        </div>

                        {activeVideo && (
                          <div className="p-4 border-t border-slate-100 space-y-3 bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs text-slate-600 font-medium">
                                {activeVideo.savedToLocalDb
                                  ? 'Đã tự động lưu vào Lịch sử Học liệu · '
                                  : ''}
                                Đã gắn logo bản quyền <strong>PE SmartPlan 2.0</strong>
                                {activeVideo.hasVoiceover ? ' · Có khẩu lệnh & giọng GV' : ''}
                                {activeVideo.hasBgm ? ' · Có nhạc nền thể thao' : ''} · Sẵn sàng chiếu TV hoặc PowerPoint.
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                {activeVideo.jobId && !activeVideo.jobId.startsWith('free_anim_') && !isGeneratingVideo && (
                                    <button
                                      type="button"
                                      disabled={isRemasteringAudio || isGeneratingVideo}
                                      onClick={() => handleRemasterActiveVideoAudio(activeVideo)}
                                      className="py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 disabled:opacity-60 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                                      title="Cập nhật lại giọng thu âm, lời thoại hoặc file nhạc mới ở bảng bên trái vào video này mà không cần tạo lại hình ảnh"
                                    >
                                      {isRemasteringAudio ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Music className="w-3.5 h-3.5" />
                                      )}
                                      <span>Lồng giọng &amp; Ghép nhạc mới</span>
                                    </button>
                                  )}
                                <button
                                  type="button"
                                  disabled={isDownloadingVideo}
                                  onClick={() => handleDownloadGeneratedVideo(activeVideo)}
                                  className="py-2 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                                >
                                  {isDownloadingVideo ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      <span>Đang gắn logo &amp; xuất video...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Download className="w-3.5 h-3.5" />
                                      <span>Tải Video về máy</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteGeneratedVideo(activeVideo.id)}
                                  className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition cursor-pointer"
                                  title="Xóa video này khỏi Lịch sử Học liệu"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {activeVideo.canExtend && !isGeneratingVideo && (
                              <div className="rounded-xl bg-indigo-50/75 border border-indigo-200 p-3 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] font-extrabold text-indigo-950 flex items-center gap-1.5">
                                    <Plus className="w-3.5 h-3.5 text-indigo-600" />
                                    <span>
                                      Nối dài liền mạch thêm +10 giây trên cùng bối cảnh (tối đa 30s)
                                    </span>
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isExtendingVideo || isGeneratingVideo}
                                    onClick={() => handleExtendActiveVideo(activeVideo)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                                  >
                                    {isExtendingVideo ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                    )}
                                    <span>Kéo dài +10s</span>
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={extendPromptText}
                                    onChange={(e) => setExtendPromptText(e.target.value)}
                                    placeholder="Tùy chọn: Diễn biến nối tiếp 10s sau (để trống để AI tự nối mượt)..."
                                    className="bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-800 focus:outline-none focus:border-indigo-500"
                                  />
                                  <input
                                    type="text"
                                    value={extendTeacherText}
                                    onChange={(e) => setExtendTeacherText(e.target.value)}
                                    placeholder="Tùy chọn: Lời thuyết minh / khẩu lệnh GV thêm cho 10s nối dài..."
                                    className="bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-800 focus:outline-none focus:border-indigo-500"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* PERSISTENT HISTORY STRIP (ALWAYS VISIBLE WHEN >= 1 IMAGE GENERATED) */}
                    {(generatedImages.length > 0 || generatedVideos.length > 0) && (
                      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                            <History className="w-3.5 h-3.5 text-blue-600" />
                            <span>
                              Lịch sử hình ảnh đã tạo ({generatedImages.length} ảnh
                              {generatedVideos.length > 0 ? ` · ${generatedVideos.length} video` : ''})
                            </span>
                          </h4>
                          <button
                            type="button"
                            onClick={() => setStageView('history')}
                            className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                          >
                            Mở lưới toàn bộ lịch sử →
                          </button>
                        </div>

                        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                          {generatedImages.map((img) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => setActiveImageId(img.id)}
                              className={`w-32 shrink-0 rounded-xl border p-1.5 text-left transition cursor-pointer ${
                                activeImage?.id === img.id
                                  ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-500/30'
                                  : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                              }`}
                            >
                              <div className="h-20 w-full rounded-lg bg-white flex items-center justify-center overflow-hidden relative">
                                <img
                                  src={img.imageDataUrl}
                                  alt={img.title}
                                  className="max-h-full max-w-full object-contain"
                                />
                                {img.savedToLibrary && (
                                  <span
                                    className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center"
                                    title="Đã lưu vào Học liệu"
                                  >
                                    <Check className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-[10.5px] font-bold text-slate-900 truncate">
                                {img.title}
                              </div>
                              <div className="text-[9.5px] text-slate-500 tabular-nums truncate">
                                {img.resolution} · Khối {img.grade}
                              </div>
                            </button>
                          ))}

                          {generatedVideos.map((vid) => (
                            <button
                              key={vid.id}
                              type="button"
                              onClick={() => setActiveVideoId(vid.id)}
                              className={`w-36 shrink-0 rounded-xl border p-1.5 text-left transition cursor-pointer ${
                                activeVideo?.id === vid.id
                                  ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-500/30'
                                  : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                              }`}
                            >
                              <div className="h-20 w-full rounded-lg bg-slate-900 flex items-center justify-center text-indigo-300 relative overflow-hidden">
                                <video
                                  src={vid.videoUrl}
                                  preload="metadata"
                                  muted
                                  playsInline
                                  className="h-full w-full object-cover opacity-80"
                                />
                                <span className="absolute inset-0 flex items-center justify-center">
                                  <span className="w-7 h-7 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow">
                                    <Play className="w-3.5 h-3.5 ml-0.5" />
                                  </span>
                                </span>
                                {vid.savedToLocalDb && (
                                  <span
                                    className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center"
                                    title="Video đã tự động lưu vào Lịch sử Học liệu"
                                  >
                                    <Check className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-[10.5px] font-bold text-slate-900 truncate">
                                {vid.title}
                              </div>
                              <div className="text-[9.5px] text-indigo-600 font-semibold tabular-nums truncate">
                                Video {vid.resolution} · {vid.durationSec ? `${vid.durationSec}s` : vid.duration}
                              </div>
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>
            </main>
          </div>
        ) : activeTab === 'motion_diagram' ? (
          /* ================================================================
             TAB 1.5: PRO BROADCAST TACTICAL MOTION DIAGRAM VIDEO STUDIO
             ================================================================ */
          <div className="flex-1 min-h-0 overflow-hidden">
            <TacticalMotionDiagramStudio
              showToast={showToast}
              onSaveSnapshotToLibrary={
                onSaveToLibrary
                  ? (dataUrl, title) => {
                      const newImg: SgkImageItem = {
                        id: `motion_snap_${Date.now()}`,
                        title,
                        grade: String(defaultGrade),
                        folder: 'luyenTap',
                        category: 'tap_luyen',
                        imgUrl: dataUrl,
                        caption: `${title} · Video Sơ Đồ Chuyển Động Pro`,
                        matchKeywords: ['sơ đồ chuyển động', 'video sơ đồ', title.toLowerCase()],
                      };
                      onSaveToLibrary(newImg);
                    }
                  : undefined
              }
            />
          </div>
        ) : (
          /* ================================================================
             TAB 2: EMBEDDED 300 DPI EXTRACTOR + QUICK SAVE DOCK
             ================================================================ */
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-slate-100">
            <div className="flex-1 relative min-h-[320px] bg-white overflow-hidden">
              {isIframeLoading && (
                <div className="absolute inset-0 z-10 bg-white/90 flex flex-col items-center justify-center gap-2.5 pointer-events-none">
                  <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                  <p className="text-xs font-bold text-slate-700">Đang tải Xưởng Bóc Tách 300 DPI...</p>
                </div>
              )}
              <iframe
                key={iframeKey}
                src={HOC_LIEU_GDTC_URL}
                title="Học Liệu GDTC - Xưởng Bóc Tách 300 DPI"
                className="w-full h-full border-0 bg-white"
                allow="clipboard-read; clipboard-write; fullscreen"
                onLoad={() => setIsIframeLoading(false)}
              />
            </div>

            {isSaveDockOpen && onSaveToLibrary && (
              <aside className="w-full lg:w-[340px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col shrink-0 max-h-[45vh] lg:max-h-none overflow-y-auto p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Lưu Ảnh Về Smart Plan</span>
                  </h3>
                  {recentSaved.length > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      +{recentSaved.length} đã lưu
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Sau khi bóc tách &amp; tải ảnh từ <strong>Xưởng 300 DPI</strong>, kéo thả ảnh vào đây
                  (hoặc nhấn <strong>Ctrl + V</strong>) để lưu vào Học liệu hoặc chuyển sang sinh Ảnh HD / Video AI.
                </p>

                {!stagedDataUrl ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDockDragOver(true);
                    }}
                    onDragLeave={() => setIsDockDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDockDragOver(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) loadDockFile(file);
                    }}
                    onClick={() => dockFileInputRef.current?.click()}
                    className={`rounded-xl border-2 border-dashed p-5 text-center transition cursor-pointer space-y-2 ${
                      isDockDragOver
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
                    }`}
                  >
                    <input
                      ref={dockFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) loadDockFile(file);
                        e.target.value = '';
                      }}
                    />
                    <div className="w-10 h-10 mx-auto rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      Kéo thả ảnh hoặc bấm chọn tệp
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                      <ClipboardPaste className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Hỗ trợ dán nhanh Ctrl + V</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 bg-slate-50 rounded-xl border border-slate-200 p-3">
                    <div className="relative rounded-lg border border-slate-200 bg-white p-2 flex items-center justify-center">
                      <img
                        src={stagedDataUrl}
                        alt="Ảnh học liệu GDTC"
                        className="max-h-40 max-w-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setStagedDataUrl(null);
                          setStagedDimensions(null);
                        }}
                        className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/75 hover:bg-rose-600 text-white cursor-pointer"
                        title="Gỡ ảnh này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {stagedDimensions && (
                      <p className="text-[10.5px] text-slate-500 text-center tabular-nums">
                        Kích thước: {stagedDimensions.w} × {stagedDimensions.h} px
                      </p>
                    )}

                    <input
                      type="text"
                      value={dockTitle}
                      onChange={(e) => setDockTitle(e.target.value)}
                      placeholder="Tên động tác / tranh minh họa..."
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />

                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={selectedGrade}
                        onChange={(e) => setSelectedGrade(parseGrade(Number(e.target.value)))}
                        className="bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                      >
                        {[1, 2, 3, 4, 5].map((g) => (
                          <option key={g} value={g}>
                            Khối {g}
                          </option>
                        ))}
                      </select>
                      <select
                        value={imgFolder}
                        onChange={(e) => setImgFolder(e.target.value as SubFolderType)}
                        className="bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900"
                      >
                        {FOLDER_OPTIONS.map((opt) => (
                          <option key={opt.folder} value={opt.folder}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={handleSendDockImageToAi}
                        className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Dùng làm ảnh tham chiếu AI</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDockSaveOnly}
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Lưu vào Học liệu</span>
                      </button>
                      {onSaveAndAttachToLesson && (
                        <button
                          type="button"
                          onClick={handleDockSaveAndAttach}
                          className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          <span>Lưu &amp; Chèn vào Giáo Án</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {recentSaved.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-bold text-slate-600">Vừa lưu vào Học liệu:</p>
                    <div className="space-y-1">
                      {recentSaved.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-[11px] text-emerald-900 font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{item.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </div>

      {/* Trial Lock Modal for High-Quality Image Downloads */}
      <HdDownloadLockedModal
        isOpen={Boolean(lockedDownloadTarget)}
        onClose={() => setLockedDownloadTarget(null)}
        imageTitle={lockedDownloadTarget?.title}
        onDownloadStandard={
          lockedDownloadTarget
            ? () => {
                handleStandardDownload(lockedDownloadTarget.imageUrl, lockedDownloadTarget.title);
              }
            : undefined
        }
        onOpenContactUpgrade={onOpenContactUpgrade}
      />

      {/* Trial Lock Modal for AI HD Creation / 300 DPI Extractor */}
      <FeatureLockedNoticeModal
        featureKey={lockedStudioFeature}
        onClose={() => setLockedStudioFeature(null)}
        onOpenContactUpgrade={onOpenContactUpgrade}
      />
    </div>
  );
};
