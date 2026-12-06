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
} from 'lucide-react';
import { GradeLevel, ImageCategory, SgkImageItem, SubFolderType } from '../types/gdtc';
import { getAppStateDB, setAppStateDB } from '../utils/db';
import {
  downloadHighQualityImage,
  downloadStandardLessonImage,
} from '../utils/hocLieuImageDownload';
import { HdDownloadLockedModal } from './HdDownloadLockedModal';
import { FeatureLockedNoticeModal } from './FeatureLockedNoticeModal';
import type { AppFeatureKey } from '../utils/featureAccess';

export const HOC_LIEU_GDTC_URL = 'https://x-ng-in-40-60-ng-t-c-ph-i-h-p.ai.studio/';
const HISTORY_DB_KEY = 'hoc_lieu_ai_history_v1';
const MAX_HISTORY_ITEMS = 40;

type StudioTab = 'ai' | 'extractor';
type StageView = 'detail' | 'history';
type EducationLevelKey = 'primary' | 'thcs' | 'thpt';
type GenerateMode = 'image' | 'video' | 'both';
type ImageStylePreset = 'sgk_vector' | 'photo_court' | 'sequence_4beat' | 'poster_print';
type VideoMotionPreset = 'standard_demo' | 'slow_motion' | 'school_practice' | 'front_side_clear';
type ImageAspectRatio = '4:3' | '1:1' | '16:9' | '3:4' | '9:16';
type ImageResolution = '1K' | '2K' | '4K';
type VideoAspectRatio = '16:9' | '9:16';
type VideoDuration = '5s' | '6s' | '8s' | '10s';
type VideoResolution = '720p' | '1080p';

interface ReferenceAnalysisDetails {
  title: string;
  suggestedTopic?: string;
  postureAnalysis: string;
  keyTeachingPoints: string;
  imagePrompt: string;
  videoPrompt: string;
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
}> = [
  {
    id: 'standard_demo',
    label: 'Thị phạm chuẩn nhịp',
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
    desc: 'Ánh sáng studio sạch, tập trung tối đa vào biên độ động tác',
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

async function rasterizeSvgUrlIfNeeded(url: string): Promise<string> {
  const lower = url.toLowerCase();
  const isSvg = lower.startsWith('data:image/svg+xml') || lower.split('?')[0].endsWith('.svg');
  if (!isSvg) {
    return url.split('?')[0].startsWith('/assets/') ? url.split('?')[0] : url;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.max(img.naturalWidth || 800, 600);
        const h = Math.max(img.naturalHeight || 600, 600);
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
        resolve(canvas.toDataURL('image/png'));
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
  onOpenContactUpgrade,
  onSaveToLibrary,
  onReplaceLibraryImage,
  onSaveAndAttachToLesson,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('ai');
  const [stageView, setStageView] = useState<StageView>('detail');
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

  const [videoMotion, setVideoMotion] = useState<VideoMotionPreset>('standard_demo');
  const [videoAspectRatio, setVideoAspectRatio] = useState<VideoAspectRatio>('16:9');
  const [videoDuration, setVideoDuration] = useState<VideoDuration>('6s');
  const [videoResolution, setVideoResolution] = useState<VideoResolution>('720p');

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
    };
  }, [stopVideoPolling]);

  // Load persistent AI image generation history from IndexedDB + backfill from libraryImages
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    (async () => {
      const savedHistory = await getAppStateDB<GeneratedImageAsset[]>(HISTORY_DB_KEY, []);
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
      caption: `${finalTitle} (Học liệu số GDTC AI · ${asset.resolution})${analysisSummary}`,
      selected: false,
      createdAt: now,
      updatedAt: Date.now(),
    };
  };

  // --- AI Reference Analysis ---
  const handleAnalyzeReference = async (overrideImgUrl?: string) => {
    if (!canCreateAiHd) {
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
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Không thể phân tích ảnh tham chiếu.');
      }
      if (!isMountedRef.current) return;

      const analysisObj: ReferenceAnalysisDetails = {
        title: data.title || aiTitle || 'Động tác GDTC',
        suggestedTopic: data.suggestedTopic || sportTopic,
        postureAnalysis: data.postureAnalysis || data.imagePrompt || '',
        keyTeachingPoints: data.keyTeachingPoints || '',
        imagePrompt: data.imagePrompt || '',
        videoPrompt: data.videoPrompt || '',
        analyzedAt: Date.now(),
      };

      setCurrentAnalysis(analysisObj);
      if (data.title) setAiTitle(data.title);
      if (data.suggestedTopic && SPORT_TOPICS.includes(data.suggestedTopic)) {
        setSportTopic(data.suggestedTopic);
      }
      if (data.imagePrompt) setImagePrompt(data.imagePrompt);
      if (data.videoPrompt) setVideoPrompt(data.videoPrompt);
      setStageView('detail');
      showToast?.('AI đã hoàn tất phân tích chi tiết động tác & điền sẵn mô tả GDTC!');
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
          sportTopic,
          aspectRatio: imageAspectRatio,
          imageSize: imageResolution,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success || !data.imageDataUrl) {
        throw new Error(data.error || 'Sinh hình ảnh học liệu GDTC thất bại.');
      }
      if (!isMountedRef.current) return null;

      const now = Date.now();
      const compactRefPreview = referenceToUse
        ? await createCompactReferencePreview(referenceToUse)
        : null;

      const generatedLibId = `hoclieu_ai_${now}_${Math.random().toString(36).slice(2, 7)}`;
      const assetTitle = aiTitle.trim() || `Học liệu GDTC ${sportTopic}`;

      const asset: GeneratedImageAsset = {
        id: `img_${now}_${Math.random().toString(36).slice(2, 6)}`,
        title: assetTitle,
        imageDataUrl: data.imageDataUrl,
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

  // --- AI Video Generation (async job + polling) ---
  const runVideoGeneration = async (referenceToUse: string | null, customPrompt?: string) => {
    stopVideoPolling();
    setIsGeneratingVideo(true);
    setVideoElapsedSec(1);
    setStageView('detail');

    try {
      const normalizedRef = referenceToUse ? await rasterizeSvgUrlIfNeeded(referenceToUse) : null;
      const finalPrompt =
        (customPrompt ?? videoPrompt).trim() || imagePrompt.trim() || aiTitle.trim();

      const startResp = await fetch('/api/hoc-lieu/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalizedRef,
          prompt: finalPrompt,
          motionPreset: videoMotion,
          educationLevel: aiLevel,
          sportTopic,
          aspectRatio: videoAspectRatio,
          duration: videoDuration,
          resolution: videoResolution,
        }),
      });
      const startData = await startResp.json();
      if (!startResp.ok || !startData.jobId) {
        throw new Error(startData.error || 'Không thể khởi tạo tác vụ dựng video GDTC.');
      }

      const jobId: string = startData.jobId;
      const requestedTitle = aiTitle.trim() || `Video thị phạm ${sportTopic}`;
      const requestedRes = videoResolution;
      const requestedRatio = videoAspectRatio;
      const requestedDur = videoDuration;
      const requestedMotion = videoMotion;

      const pollOnce = async () => {
        try {
          const pollResp = await fetch(`/api/hoc-lieu/video-job/${encodeURIComponent(jobId)}`);
          const pollData = await pollResp.json();
          if (!isMountedRef.current) {
            stopVideoPolling();
            return;
          }
          if (!pollResp.ok) {
            stopVideoPolling();
            setIsGeneratingVideo(false);
            setAiError(pollData.error || 'Không thể kiểm tra tiến độ dựng video.');
            return;
          }
          if (typeof pollData.elapsedSec === 'number') {
            setVideoElapsedSec(pollData.elapsedSec);
          }
          if (pollData.status === 'completed' && pollData.videoUrl) {
            stopVideoPolling();
            const vidAsset: GeneratedVideoAsset = {
              id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              jobId,
              title: requestedTitle,
              videoUrl: pollData.videoUrl,
              resolution: requestedRes,
              aspectRatio: requestedRatio,
              duration: requestedDur,
              motionPreset: requestedMotion,
              createdAt: Date.now(),
            };
            setGeneratedVideos((prev) => [vidAsset, ...prev].slice(0, 8));
            setActiveVideoId(vidAsset.id);
            setIsGeneratingVideo(false);
            showToast?.(`Đã hoàn tất Video thị phạm GDTC (${requestedRes} · ${requestedDur})!`);
          } else if (pollData.status === 'failed') {
            stopVideoPolling();
            setIsGeneratingVideo(false);
            setAiError(pollData.error || 'Dựng video thị phạm thất bại.');
          }
        } catch (pollErr: any) {
          stopVideoPolling();
          if (isMountedRef.current) {
            setIsGeneratingVideo(false);
            setAiError(pollErr?.message || 'Mất kết nối khi theo dõi tiến độ video.');
          }
        }
      };

      videoPollTimerRef.current = window.setInterval(pollOnce, 3000);
    } catch (err: any) {
      stopVideoPolling();
      if (isMountedRef.current) {
        setIsGeneratingVideo(false);
        setAiError(err?.message || 'Lỗi khi khởi tạo video thị phạm GDTC.');
      }
    }
  };

  const handleGeneratePrimary = async () => {
    if (!canCreateAiHd) {
      setLockedStudioFeature('ai_hd_create');
      return;
    }
    setAiError(null);
    const hasPrompt = Boolean(imagePrompt.trim() || videoPrompt.trim() || aiTitle.trim());
    if (!refImageUrl && !hasPrompt) {
      setAiError(
        'Vui lòng tải lên / chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC để bắt đầu.'
      );
      return;
    }

    if (generateMode === 'image') {
      await runImageGeneration(refImageUrl);
    } else if (generateMode === 'video') {
      await runVideoGeneration(refImageUrl);
    } else {
      await Promise.all([runImageGeneration(refImageUrl), runVideoGeneration(refImageUrl)]);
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
      caption: `${asset.title.trim() || sourceLibraryItem.title} (Tái tạo Học liệu số AI · ${asset.resolution})`,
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

  const handleHighQualityDownload = (imageUrl: string, title: string, resolutionTag = 'HD') => {
    if (!canDownloadHighQuality) {
      setLockedDownloadTarget({ imageUrl, title });
      return;
    }
    downloadHighQualityImage(imageUrl, title, resolutionTag);
    showToast?.(`Đã tải ảnh chất lượng cao "${title}" (${resolutionTag})!`);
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

          {/* 2-Tab Studio Switcher */}
          <div className="flex items-center bg-slate-950/45 p-1 rounded-xl border border-white/15">
            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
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
              onClick={() => {
                if (!canUseImageScan) {
                  setLockedStudioFeature('image_scan');
                  return;
                }
                setActiveTab('extractor');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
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
                        onClick={() => setSportTopic(topic)}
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
                    <div className="space-y-2 rounded-xl bg-indigo-50/60 border border-indigo-200/80 p-3">
                      <div className="flex items-center justify-between flex-wrap gap-1.5">
                        <span className="text-[11px] font-extrabold text-indigo-950 flex items-center gap-1">
                          <Clapperboard className="w-3.5 h-3.5 text-indigo-600" />
                          Thiết lập Video Thị Phạm
                        </span>
                        <div className="flex items-center gap-1">
                          <select
                            value={videoResolution}
                            onChange={(e) => setVideoResolution(e.target.value as VideoResolution)}
                            className="bg-white border border-indigo-200 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                            title="Độ phân giải video"
                          >
                            <option value="720p">720p HD</option>
                            <option value="1080p">1080p Full HD</option>
                          </select>
                          <select
                            value={videoDuration}
                            onChange={(e) => setVideoDuration(e.target.value as VideoDuration)}
                            className="bg-white border border-indigo-200 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-800"
                            title="Thời lượng video"
                          >
                            <option value="5s">5 giây</option>
                            <option value="6s">6 giây</option>
                            <option value="8s">8 giây</option>
                            <option value="10s">10 giây</option>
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

                      <div className="grid grid-cols-2 gap-1.5">
                        {VIDEO_MOTION_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setVideoMotion(preset.id)}
                            className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                              videoMotion === preset.id
                                ? 'bg-white border-indigo-600 ring-1 ring-indigo-500/30'
                                : 'bg-white/75 border-indigo-100 hover:border-indigo-300'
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
                        value={videoPrompt}
                        onChange={(e) => setVideoPrompt(e.target.value)}
                        placeholder={
                          refImageUrl
                            ? 'Mô tả trình tự chuyển động từ tư thế ảnh tham chiếu (hoặc để trống để AI tự diễn hoạt chuẩn nhịp)...'
                            : 'Mô tả nhịp điệu thực hiện động tác từ đầu đến cuối...'
                        }
                        className="w-full bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
                      />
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
                  disabled={isBusy}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isGeneratingImage && isGeneratingVideo
                          ? `Đang tạo Ảnh HD & Video (${videoElapsedSec}s)...`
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
                          ? `Tạo & Lưu Ảnh GDTC (${imageResolution})`
                          : generateMode === 'video'
                            ? `Tạo Video Thị Phạm (${videoResolution} · ${videoDuration})`
                            : `Tự Động Tạo Ảnh ${imageResolution} & Video ${videoResolution}`}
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
                    <span>Lịch sử đã tạo ({generatedImages.length})</span>
                  </button>
                </div>

                {activeImage?.savedToLibrary && stageView === 'detail' && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      Đã lưu Học liệu · Khối {activeImage.grade} · {getFolderLabel(activeImage.folder)}
                    </span>
                  </span>
                )}
              </div>

              {/* Stage Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                {stageView === 'history' ? (
                  /* ==================== FULL PERSISTENT HISTORY GALLERY VIEW ==================== */
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                          Lịch Sử Tạo Hình Ảnh Học Liệu Số GDTC ({generatedImages.length})
                        </h3>
                        <p className="text-xs text-slate-500">
                          Tất cả hình ảnh đã tạo và thông tin phân tích AI đều được lưu bền vững để thầy cô xem lại bất cứ lúc nào.
                        </p>
                      </div>
                      <div className="relative w-full sm:w-72">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={historySearch}
                          onChange={(e) => setHistorySearch(e.target.value)}
                          placeholder="Tìm theo tên động tác, chuyên đề, khối..."
                          className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {filteredHistoryImages.length === 0 ? (
                      <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
                        <History className="w-8 h-8 text-slate-300 mx-auto" />
                        <div className="text-sm font-bold text-slate-700">
                          {generatedImages.length === 0
                            ? 'Chưa có hình ảnh nào được tạo trong lịch sử.'
                            : 'Không tìm thấy ảnh phù hợp với từ khóa tìm kiếm.'}
                        </div>
                        <p className="text-xs text-slate-500">
                          Chọn ảnh mẫu từ Kho SGK bên trái và bấm Tạo Ảnh GDTC — hình ảnh sẽ tự động lưu tại đây và vào Học liệu.
                        </p>
                      </div>
                    ) : (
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
                                      item.resolution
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
                    )}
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
                        </div>
                      </section>
                    )}

                    {/* Empty Welcome Stage (ONLY when no history, no analysis, not busy) */}
                    {historyLoaded &&
                      !activeImage &&
                      !activeVideo &&
                      !currentAnalysis &&
                      !isGeneratingImage &&
                      !isGeneratingVideo && (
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
                                      activeImage.resolution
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
                                  disabled={isGeneratingVideo}
                                  onClick={() => {
                                    if (!canCreateAiHd) {
                                      setLockedStudioFeature('ai_hd_create');
                                      return;
                                    }
                                    setRefImageUrl(activeImage.imageDataUrl);
                                    setRefImageLabel(`${activeImage.title} (Ảnh AI vừa tạo)`);
                                    runVideoGeneration(activeImage.imageDataUrl, activeImage.videoPrompt);
                                  }}
                                  className="py-2 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 disabled:opacity-50 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                                  title={
                                    canCreateAiHd
                                      ? 'Dùng chính ảnh HD này để dựng Video thị phạm'
                                      : 'Dựng Video thị phạm AI đang tạm khóa với tài khoản trải nghiệm'
                                  }
                                >
                                  {canCreateAiHd ? (
                                    <Film className="w-3.5 h-3.5" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                                  )}
                                  <span>Dựng Video</span>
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

                    {/* ACTIVE GENERATED VIDEO CARD */}
                    {(activeVideo || isGeneratingVideo) && (
                      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-indigo-50/60">
                          <div className="flex items-center gap-2 min-w-0">
                            <Clapperboard className="w-4 h-4 text-indigo-600 shrink-0" />
                            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                              {activeVideo?.title || 'Đang dựng Video thị phạm GDTC...'}
                            </h3>
                          </div>
                          {activeVideo ? (
                            <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md shrink-0 tabular-nums">
                              {activeVideo.resolution} · {activeVideo.duration} · {activeVideo.aspectRatio}
                            </span>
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
                                  Đang dựng Video thị phạm HD... ({videoElapsedSec}s)
                                </div>
                                <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
                                  Video chất lượng cao ({videoResolution} · {videoDuration}) thường mất khoảng 30–90 giây để kết xuất mượt mà.
                                </p>
                              </div>
                            </div>
                          )}
                          {activeVideo && (
                            <video
                              key={activeVideo.videoUrl}
                              src={activeVideo.videoUrl}
                              controls
                              playsInline
                              className="w-full max-h-[420px] rounded-lg bg-black"
                            />
                          )}
                        </div>

                        {activeVideo && (
                          <div className="p-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white">
                            <span className="text-xs text-slate-600 font-medium">
                              Sẵn sàng chiếu trực tiếp trên TV lớp học hoặc tải về giáo án PowerPoint.
                            </span>
                            <a
                              href={activeVideo.videoUrl}
                              download={`${sanitizeFilename(activeVideo.title)}_${activeVideo.resolution}.mp4`}
                              className="py-2 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Tải Video MP4</span>
                            </a>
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
                              className={`w-32 shrink-0 rounded-xl border p-1.5 text-left transition cursor-pointer ${
                                activeVideo?.id === vid.id
                                  ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-500/30'
                                  : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                              }`}
                            >
                              <div className="h-20 w-full rounded-lg bg-slate-900 flex items-center justify-center text-indigo-300">
                                <Play className="w-6 h-6" />
                              </div>
                              <div className="mt-1 text-[10.5px] font-bold text-slate-900 truncate">
                                {vid.title}
                              </div>
                              <div className="text-[9.5px] text-indigo-600 font-semibold tabular-nums">
                                Video {vid.resolution} · {vid.duration}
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
