import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  Image as ImageIcon,
  Film,
  Wand2,
  Upload,
  Download,
  Loader2,
  AlertCircle,
  Check,
  Save,
  Volume2,
  Music,
  History,
  Trash2,
  Plus,
  Layers,
  BookOpen,
  Lock,
  Play
} from 'lucide-react';
import { GradeLevel, SgkImageItem } from '../types/gdtc';
import { getAppStateDB, setAppStateDB } from '../utils/db';
import { renderFreePeStoryboardVideo } from '../utils/freePeVideoRenderer';
import {
  deleteHocLieuVideoFromDB,
  formatVideoFileSize,
  loadSavedHocLieuVideos,
  saveHocLieuVideoToDB
} from '../utils/hocLieuVideoStore';
import { useAppConfig } from '../contexts/AppConfigContext';

const HOC_LIEU_TIER_STORAGE_KEY = 'pe_smartplan_hoclieu_tier_mode_v1';
const VIDEO_HISTORY_EN_DB_KEY = 'hoc_lieu_ai_video_history_en_v1';
const MAX_EN_SAVED_VIDEOS = 12;

type EducationLevelKey = 'primary' | 'thcs' | 'thpt';
type GenerateMode = 'image' | 'video' | 'both';
type ImageStylePreset = 'sgk_vector' | 'photo_court' | 'sequence_4beat' | 'poster_print';
type VideoMotionPreset = 'standard_demo' | 'slow_motion' | 'school_practice' | 'front_side_clear';
type ImageAspectRatio = '4:3' | '1:1' | '16:9' | '3:4' | '9:16';
type ImageResolution = '1K' | '2K' | '4K';
type VideoAspectRatio = '16:9' | '9:16';
type VideoDuration = '6s' | '8s' | '10s' | '15s';
type VideoResolution = '720p' | '1080p';
type TeacherVoiceGender = 'female' | 'male' | 'none';
type PePerformerType = 'hoc_sinh' | 'thay_giao' | 'co_giao' | 'ca_lop';
type PeBgmMood = 'featured_remix' | 'upbeat_primary' | 'energetic_sport' | 'none';

interface GeneratedImageRecord {
  id: string;
  title: string;
  imageDataUrl: string;
  resolution: ImageResolution;
  aspectRatio: ImageAspectRatio;
  stylePreset: ImageStylePreset;
  sportTopic: string;
  createdAt: number;
  savedToLibrary?: boolean;
}

interface GeneratedVideoRecord {
  id: string;
  jobId: string;
  title: string;
  videoUrl: string;
  resolution: VideoResolution;
  aspectRatio: VideoAspectRatio;
  duration: VideoDuration;
  savedToLocalDb?: boolean;
  mimeType?: string;
  sizeBytes?: number;
  remoteVideoUrl?: string;
  createdAt: number;
}

interface QuickStarterPreset {
  id: string;
  label: string;
  topic: string;
  level: EducationLevelKey;
  category: 'technique' | 'game';
  title: string;
  imagePrompt: string;
  videoPrompt: string;
  voiceScript: string;
}

const ENGLISH_QUICK_STARTERS: QuickStarterPreset[] = [
  {
    id: 'warmup_stretch',
    label: 'Morning Warm-Up Stretch',
    topic: 'Calisthenics & Posture',
    level: 'primary',
    category: 'technique',
    title: 'Overhead Reach & Shoulder Warm-Up',
    imagePrompt:
      'Elementary PE student demonstrating clean overhead arm-extension warm-up stretch with feet shoulder-width apart, straight posture, palms facing inward, crisp textbook illustration.',
    videoPrompt:
      'Wide stable outdoor school court view. A primary student begins in standing attention stance for 2 seconds, then smoothly performs synchronized overhead arm raises and shoulder circles on a steady 2x8 beat.',
    voiceScript: 'Feet shoulder-width apart! Inhale deeply, reach both arms tall overhead, hold two counts, and lower smoothly. Great posture!'
  },
  {
    id: 'cone_relay',
    label: 'Agility Cone Relay Game',
    topic: 'Active PE Games',
    level: 'primary',
    category: 'game',
    title: '4-Lane Agility Cone Shuttle Relay',
    imagePrompt:
      'Four parallel PE relay lanes marked with clean white start lines and bright orange turnaround cones 10 meters ahead, primary students sprinting energetically around cones and tagging teammates.',
    videoPrompt:
      'Wide panoramic sunlit school sports court with 4 parallel relay lanes and cones 10 meters ahead. On the whistle, primary students sprint swiftly from the start line, loop cleanly around the cone, and sprint back to tag the next teammate at real athletic speed.',
    voiceScript: 'Teams behind the start line! Eyes forward, ready on the whistle — go! Sprint around your cone and tag your teammate cleanly!'
  },
  {
    id: 'jump_rope_4step',
    label: '4-Step Jump Rope Technique',
    topic: 'Agility & Balance',
    level: 'primary',
    category: 'technique',
    title: 'Two-Foot Jump Rope — 4-Step Progression',
    imagePrompt:
      'Clean 4-step left-to-right movement breakdown showing proper two-foot jump rope technique: ready grip, overhead rope swing, soft ball-of-foot takeoff, and cushioned landing with elbows tucked.',
    videoPrompt:
      'Clear front-angle PE demonstration on a bright school court. Student holds jump rope handles lightly with elbows close to ribs, swings from the wrists, and performs crisp rhythmic two-foot jumps with soft knees.',
    voiceScript: 'Keep elbows tucked close to your ribs, turn the rope with your wrists, and land softly on the balls of your feet!'
  },
  {
    id: 'basketball_chest_pass',
    label: 'Basketball Chest Pass',
    topic: 'Basketball',
    level: 'thcs',
    category: 'technique',
    title: 'Two-Hand Basketball Chest Pass',
    imagePrompt:
      'Two middle school students facing each other across a clean basketball court demonstrating crisp two-hand chest pass: athletic stance, stepping forward into the pass, thumbs rotating downward on release.',
    videoPrompt:
      'Stable side-angle view on an outdoor basketball court. Middle school student holds basketball at chest level, steps forward with one foot, extends arms crisply into a flat chest pass to a partner, finishing with thumbs pointing down.',
    voiceScript: 'Athletic stance, ball at chest height! Step toward your target, extend both arms sharply, and snap thumbs down on release!'
  },
  {
    id: 'soccer_inside_pass',
    label: 'Soccer Inside-Foot Pass',
    topic: 'Soccer',
    level: 'thcs',
    category: 'technique',
    title: 'Soccer Inside-of-Foot Ground Pass',
    imagePrompt:
      'Middle school PE student demonstrating accurate soccer inside-of-foot ground pass on a green school field, non-kicking plant foot beside the ball pointing at target, ankle locked firm.',
    videoPrompt:
      'Wide clear ground-level camera on a school grass pitch. Student plants supporting foot beside the soccer ball pointing toward target, swings kicking leg smoothly with ankle locked, striking the center of the ball cleanly along the grass.',
    voiceScript: 'Plant your standing foot right beside the ball pointing at your partner, lock your ankle, and strike smoothly with the inside of your foot!'
  },
  {
    id: 'sprint_start',
    label: 'Track Crouch Sprint Start',
    topic: 'Track & Field',
    level: 'thpt',
    category: 'technique',
    title: 'Track & Field Crouch Sprint Start',
    imagePrompt:
      'High school PE student on a clean running track lane demonstrating the crouch sprint start: fingers arched behind white start line, hips raised slightly above shoulders in the Set position, explosive forward drive.',
    videoPrompt:
      'Side-profile camera on an outdoor red running track. High school athlete moves smoothly from On Your Marks into the Set position with hips lifted, then explodes forward with powerful arm drive and low acceleration angle.',
    voiceScript: 'On your marks — fingers behind the line! Set — lift hips slightly higher than shoulders! Go — drive forward low and fast!'
  },
  {
    id: 'volleyball_bump',
    label: 'Volleyball Forearm Pass',
    topic: 'Volleyball',
    level: 'thcs',
    category: 'technique',
    title: 'Volleyball Forearm Pass (Bump) Platform',
    imagePrompt:
      'Middle school student demonstrating proper volleyball forearm pass platform: knees bent low, arms straight and locked together with flat thumbs, shoulders angled cleanly toward target.',
    videoPrompt:
      'Clear front-diagonal view on an indoor school gym court. Student drops into low ready stance, locks hands together creating a flat forearm platform, and absorbs a tossed volleyball with smooth leg extension.',
    voiceScript: 'Stay low in your ready stance, lock your elbows straight to build a flat forearm platform, and lift smoothly with your legs!'
  },
  {
    id: 'balance_pose',
    label: 'Single-Leg Balance Pose',
    topic: 'Gymnastics & Balance',
    level: 'primary',
    category: 'technique',
    title: 'Single-Leg Airplane Balance Hold',
    imagePrompt:
      'Primary school student performing a crisp single-leg balance pose on a school gym mat with arms extended horizontally like airplane wings, focused eyes forward, straight supporting leg.',
    videoPrompt:
      'Bright indoor school gymnasium on a blue safety mat. Primary student extends arms wide for balance, lifts one leg smoothly behind into a steady 5-second hold with calm control, then returns smoothly to standing.',
    voiceScript: 'Eyes fixed on a quiet spot ahead! Open your arms wide like airplane wings, tighten your core, and hold steady for five counts!'
  }
];

const ENGLISH_SPORT_TOPICS = [
  'Calisthenics & Posture',
  'Formations & Marching',
  'Agility & Balance',
  'Active PE Games',
  'Track & Field',
  'Soccer',
  'Basketball',
  'Volleyball',
  'Badminton',
  'Gymnastics & Balance'
];

const HISTORY_EN_DB_KEY = 'hoc_lieu_ai_history_en_v1';

interface EnglishPeAiStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultGrade?: GradeLevel | number;
  educationLevel?: EducationLevelKey;
  libraryImages?: SgkImageItem[];
  initialReferenceImage?: SgkImageItem | null;
  onSaveToLibrary?: (newImg: SgkImageItem) => void;
  onInsertImageIntoEnglishPlan?: (imgUrl: string, caption: string) => void;
  showToast?: (msg: string) => void;
}

async function parseJsonSafely(resp: Response): Promise<any> {
  const txt = await resp.text();
  try {
    return txt ? JSON.parse(txt) : {};
  } catch {
    return { error: txt || `Server error (${resp.status})` };
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image data.'));
    reader.readAsDataURL(blob);
  });
}

async function rasterizeImageUrlToPngDataUrl(url: string): Promise<string> {
  if (!url) return '';
  if (url.startsWith('data:image/png') || url.startsWith('data:image/jpeg') || url.startsWith('data:image/webp')) {
    return url;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.min(1280, img.naturalWidth || 800);
        const h = Math.round(((img.naturalHeight || 600) / (img.naturalWidth || 800)) * w);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(url);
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

export const EnglishPeAiStudioModal: React.FC<
  EnglishPeAiStudioModalProps & {
    canCreateAiHd?: boolean;
    isAdminOwner?: boolean;
    authToken?: string | null;
    onOpenContactUpgrade?: () => void;
  }
> = ({
  isOpen,
  onClose,
  defaultGrade = 1,
  educationLevel = 'primary',
  libraryImages = [],
  initialReferenceImage = null,
  canCreateAiHd = true,
  isAdminOwner = false,
  authToken = null,
  onOpenContactUpgrade,
  onSaveToLibrary,
  onInsertImageIntoEnglishPlan,
  showToast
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
      // ignore
    }
    return appConfig.enableFreeAiMediaMode !== false ? 'free' : 'paid';
  });

  const [mode, setMode] = useState<GenerateMode>('both');
  const [aiLevel, setAiLevel] = useState<EducationLevelKey>(educationLevel);
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(
    ([1, 2, 3, 4, 5].includes(Number(defaultGrade)) ? Number(defaultGrade) : 1) as GradeLevel
  );
  const [performerType, setPerformerType] = useState<PePerformerType>('hoc_sinh');
  const [sportTopic, setSportTopic] = useState<string>('Calisthenics & Posture');
  const [contentCategory, setContentCategory] = useState<'technique' | 'game'>('technique');

  const [title, setTitle] = useState<string>(ENGLISH_QUICK_STARTERS[0].title);
  const [imagePrompt, setImagePrompt] = useState<string>(ENGLISH_QUICK_STARTERS[0].imagePrompt);
  const [videoPrompt, setVideoPrompt] = useState<string>(ENGLISH_QUICK_STARTERS[0].videoPrompt);
  const [teacherScript, setTeacherScript] = useState<string>(ENGLISH_QUICK_STARTERS[0].voiceScript);

  const [imageStyle, setImageStyle] = useState<ImageStylePreset>('sgk_vector');
  const [imageRatio, setImageRatio] = useState<ImageAspectRatio>('4:3');
  const [imageResolution, setImageResolution] = useState<ImageResolution>('2K');
  const [imageEngine, setImageEngine] = useState<'free_vector' | 'lite_image'>(() =>
    hocLieuMode === 'paid' && isPaidModeEnabledByAdmin ? 'lite_image' : 'free_vector'
  );
  const [videoEngine, setVideoEngine] = useState<'free_anim' | 'omni_pro'>(() =>
    hocLieuMode === 'paid' && isPaidModeEnabledByAdmin ? 'omni_pro' : 'free_anim'
  );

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
      showToast?.('Administrator has paused Free ($0) media mode.');
      return;
    }
    if (nextMode === 'paid' && !isPaidModeEnabledByAdmin) {
      showToast?.('Administrator has paused Paid (Pro) media mode.');
      return;
    }
    setHocLieuMode(nextMode);
    setImageEngine(nextMode === 'free' ? 'free_vector' : 'lite_image');
    setVideoEngine(nextMode === 'free' ? 'free_anim' : 'omni_pro');
    try {
      localStorage.setItem(HOC_LIEU_TIER_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
    showToast?.(
      nextMode === 'free'
        ? 'Switched to Free ($0) mode: Textbook Vectors & 4-Step Animated Video.'
        : 'Switched to Paid (Pro) mode: Flash Lite AI Images & Cinematic Omni Pro Video.'
    );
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
          target === 'enableFreeAiMediaMode' ? 'Free ($0) Media Mode' : 'Paid (Pro) Media Mode';
        showToast?.(`${nextVal ? 'Enabled' : 'Disabled'} globally: ${label}`);
      }
    } finally {
      setIsUpdatingAdminMediaMode(false);
    }
  };

  const [videoMotion, setVideoMotion] = useState<VideoMotionPreset>('standard_demo');
  const [videoRatio, setVideoRatio] = useState<VideoAspectRatio>('16:9');
  const [videoDuration, setVideoDuration] = useState<VideoDuration>('8s');
  const [videoResolution, setVideoResolution] = useState<VideoResolution>('720p');
  const [teacherVoice, setTeacherVoice] = useState<TeacherVoiceGender>('female');
  const [bgmMood, setBgmMood] = useState<PeBgmMood>('upbeat_primary');

  const [refImageUrl, setRefImageUrl] = useState<string | null>(null);
  const [refImageLabel, setRefImageLabel] = useState<string>('');
  const [showLibraryPicker, setShowLibraryPicker] = useState<boolean>(false);
  const [analysisSummary, setAnalysisSummary] = useState<{
    postureAnalysis?: string;
    keyTeachingPoints?: string;
  } | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState<boolean>(false);
  const [isPreviewingVoice, setIsPreviewingVoice] = useState<boolean>(false);
  const [videoElapsedSec, setVideoElapsedSec] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [generatedImages, setGeneratedImages] = useState<GeneratedImageRecord[]>([]);
  const [generatedVideos, setGeneratedVideos] = useState<GeneratedVideoRecord[]>([]);
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [stageTab, setStageTab] = useState<'preview' | 'history'>('preview');

  const isMountedRef = useRef<boolean>(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      previewAudioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setAiLevel(educationLevel);
    Promise.all([
      getAppStateDB<GeneratedImageRecord[]>(HISTORY_EN_DB_KEY, []),
      loadSavedHocLieuVideos<GeneratedVideoRecord>(VIDEO_HISTORY_EN_DB_KEY)
    ])
      .then(([savedImages, savedVideos]) => {
        if (!isMountedRef.current) return;
        if (Array.isArray(savedImages) && savedImages.length > 0) {
          setGeneratedImages(savedImages);
          setActiveImageId((curr) => curr || savedImages[0].id);
        }
        if (Array.isArray(savedVideos) && savedVideos.length > 0) {
          const sorted = [...savedVideos]
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .slice(0, MAX_EN_SAVED_VIDEOS);
          setGeneratedVideos((prev) => {
            const map = new Map<string, GeneratedVideoRecord>();
            for (const item of [...prev, ...sorted]) {
              if (!map.has(item.id)) map.set(item.id, item);
            }
            return Array.from(map.values())
              .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
              .slice(0, MAX_EN_SAVED_VIDEOS);
          });
          setActiveVideoId((curr) => curr || sorted[0].id);
        }
      })
      .catch(() => {});
  }, [isOpen, educationLevel]);

  useEffect(() => {
    if (isOpen && initialReferenceImage?.imgUrl) {
      setRefImageUrl(initialReferenceImage.imgUrl);
      setRefImageLabel(initialReferenceImage.title || 'Selected Visual');
    }
  }, [isOpen, initialReferenceImage]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const persistHistory = (items: GeneratedImageRecord[]) => {
    setAppStateDB(HISTORY_EN_DB_KEY, items.slice(0, 24)).catch(() => {});
  };

  const persistAndPrependVideo = async (
    vid: GeneratedVideoRecord,
    prebuiltBlob?: Blob | null
  ): Promise<GeneratedVideoRecord> => {
    setGeneratedVideos((prev) =>
      [vid, ...prev.filter((v) => v.id !== vid.id)].slice(0, MAX_EN_SAVED_VIDEOS)
    );
    setActiveVideoId(vid.id);
    try {
      const saved = await saveHocLieuVideoToDB<GeneratedVideoRecord>(
        VIDEO_HISTORY_EN_DB_KEY,
        vid,
        { blob: prebuiltBlob, maxItems: MAX_EN_SAVED_VIDEOS }
      );
      const finalized: GeneratedVideoRecord = {
        ...vid,
        videoUrl: saved.resolvedVideoUrl || vid.videoUrl,
        savedToLocalDb: saved.savedBlob || saved.savedMetadata,
        sizeBytes: saved.sizeBytes ?? vid.sizeBytes,
        mimeType: saved.mimeType ?? vid.mimeType
      };
      if (isMountedRef.current) {
        setGeneratedVideos((prev) => prev.map((v) => (v.id === vid.id ? finalized : v)));
      }
      return finalized;
    } catch {
      return vid;
    }
  };

  const handleDeleteSavedVideo = (videoId: string) => {
    setGeneratedVideos((prev) => {
      const next = prev.filter((v) => v.id !== videoId);
      if (activeVideoId === videoId) {
        setActiveVideoId(next[0]?.id || null);
      }
      return next;
    });
    deleteHocLieuVideoFromDB<GeneratedVideoRecord>(VIDEO_HISTORY_EN_DB_KEY, videoId).catch(() => {});
    showToast?.('Removed video from saved history.');
  };

  const applyStarterPreset = (preset: QuickStarterPreset) => {
    setTitle(preset.title);
    setSportTopic(preset.topic);
    setAiLevel(preset.level);
    setContentCategory(preset.category);
    setImagePrompt(preset.imagePrompt);
    setVideoPrompt(preset.videoPrompt);
    setTeacherScript(preset.voiceScript);
    setErrorMsg(null);
    showToast?.(`Loaded ready-made PE template: "${preset.label}"!`);
  };

  const handleUploadReference = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRefImageUrl(reader.result);
        setRefImageLabel(file.name);
        setAnalysisSummary(null);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAnalyzeReference = async () => {
    if (!refImageUrl) {
      setErrorMsg('Please upload or pick a reference photo first.');
      return;
    }
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const normalized = await rasterizeImageUrlToPngDataUrl(refImageUrl);
      const resp = await fetch('/api/hoc-lieu/analyze-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalized,
          educationLevel: aiLevel,
          sportTopic,
          language: 'en'
        })
      });
      const data = await parseJsonSafely(resp);
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Could not analyze the reference image.');
      }
      if (!isMountedRef.current) return;
      if (data.title) setTitle(data.title);
      if (data.suggestedTopic && ENGLISH_SPORT_TOPICS.includes(data.suggestedTopic)) {
        setSportTopic(data.suggestedTopic);
      }
      if (data.contentCategory === 'game' || data.contentCategory === 'technique') {
        setContentCategory(data.contentCategory);
      }
      if (data.imagePrompt) setImagePrompt(data.imagePrompt);
      if (data.videoPrompt) setVideoPrompt(data.videoPrompt);
      if (data.teacherCommandScript) setTeacherScript(data.teacherCommandScript);
      setAnalysisSummary({
        postureAnalysis: data.postureAnalysis,
        keyTeachingPoints: data.keyTeachingPoints
      });
      showToast?.('AI analyzed the movement and filled your English image & video prompts!');
    } catch (err: any) {
      if (isMountedRef.current) {
        setErrorMsg(err?.message || 'Error analyzing reference photo.');
      }
    } finally {
      if (isMountedRef.current) setIsAnalyzing(false);
    }
  };

  const handlePreviewVoice = async () => {
    if (teacherVoice === 'none') {
      showToast?.('Choose Female or Male PE Coach voice to preview audio.');
      return;
    }
    const textToSpeak = teacherScript.trim();
    if (!textToSpeak) {
      setErrorMsg('Enter a short coaching script before previewing voice.');
      return;
    }
    setIsPreviewingVoice(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/hoc-lieu/preview-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          teacherVoice,
          educationLevel: aiLevel
        })
      });
      const data = await parseJsonSafely(resp);
      if (!resp.ok || !data.audioDataUrl) {
        throw new Error(data.error || 'Could not synthesize voice preview right now.');
      }
      previewAudioRef.current?.pause();
      const audio = new Audio(data.audioDataUrl);
      previewAudioRef.current = audio;
      await audio.play();
      showToast?.(`Playing ${teacherVoice === 'male' ? 'Male' : 'Female'} PE Coach voice preview!`);
    } catch (err: any) {
      if (isMountedRef.current) setErrorMsg(err?.message || 'Voice preview failed.');
    } finally {
      if (isMountedRef.current) setIsPreviewingVoice(false);
    }
  };

  const runImageGeneration = async (): Promise<GeneratedImageRecord | null> => {
    setIsGeneratingImage(true);
    setStageTab('preview');
    try {
      const normalizedRef = refImageUrl ? await rasterizeImageUrlToPngDataUrl(refImageUrl) : null;
      const resp = await fetch('/api/hoc-lieu/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalizedRef,
          prompt: imagePrompt.trim() || title.trim(),
          stylePreset: imageStyle,
          educationLevel: aiLevel,
          performerType,
          sportTopic,
          aspectRatio: imageRatio,
          imageSize: imageResolution,
          imageEngine,
          language: 'en'
        })
      });
      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      let imageDataUrl = '';
      if (resp.ok && (ct.startsWith('image/') || resp.headers.get('x-hoclieu-binary') === '1')) {
        imageDataUrl = await blobToDataUrl(await resp.blob());
      } else {
        const data = await parseJsonSafely(resp);
        if (!resp.ok || !data.imageDataUrl) {
          throw new Error(data.error || 'AI image generation failed.');
        }
        imageDataUrl = data.imageDataUrl;
      }
      if (!isMountedRef.current) return null;
      if (imageDataUrl.startsWith('data:image/svg+xml')) {
        imageDataUrl = await rasterizeImageUrlToPngDataUrl(imageDataUrl);
        if (!isMountedRef.current) return null;
      }

      const record: GeneratedImageRecord = {
        id: `en_img_${Date.now()}`,
        title: title.trim() || `${sportTopic} Visual`,
        imageDataUrl,
        resolution: imageResolution,
        aspectRatio: imageRatio,
        stylePreset: imageStyle,
        sportTopic,
        createdAt: Date.now(),
        savedToLibrary: false
      };

      setGeneratedImages((prev) => {
        const next = [record, ...prev].slice(0, 24);
        persistHistory(next);
        return next;
      });
      setActiveImageId(record.id);
      showToast?.(`Created PE visual "${record.title}" (${record.resolution})!`);
      return record;
    } catch (err: any) {
      if (isMountedRef.current) {
        setErrorMsg(err?.message || 'Failed to generate PE image.');
      }
      return null;
    } finally {
      if (isMountedRef.current) setIsGeneratingImage(false);
    }
  };

  const runVideoGeneration = async (anchorDataUrl?: string | null) => {
    setIsGeneratingVideo(true);
    setVideoElapsedSec(1);
    setStageTab('preview');
    try {
      const sourceRef = anchorDataUrl || refImageUrl;
      const normalizedRef = sourceRef ? await rasterizeImageUrlToPngDataUrl(sourceRef) : null;

      if (videoEngine === 'free_anim') {
        const freeResp = await fetch('/api/hoc-lieu/generate-free-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            referenceImage: normalizedRef,
            prompt: videoPrompt.trim() || imagePrompt.trim() || title.trim(),
            title: title.trim() || `${sportTopic} Demo Video`,
            educationLevel: aiLevel,
            performerType,
            sportTopic,
            aspectRatio: videoRatio,
            duration: videoDuration,
            language: 'en'
          })
        });
        const freeData = await parseJsonSafely(freeResp);
        if (!freeResp.ok || !freeData.success || !Array.isArray(freeData.frames) || freeData.frames.length === 0) {
          throw new Error(freeData.error || 'Could not generate free preview video frames.');
        }

        const rendered = await renderFreePeStoryboardVideo({
          title: freeData.videoTitle || title.trim() || `${sportTopic} Demo Video`,
          frames: freeData.frames,
          aspectRatio: videoRatio,
          durationSec: freeData.durationSec || 10,
          language: 'en',
          audioUrl: bgmMood !== 'none' ? '/audio/pe_bgm_featured_remix.mp3' : null,
          onProgress: (pct) => {
            if (isMountedRef.current) setVideoElapsedSec(Math.max(1, Math.round(pct / 10)));
          }
        });

        if (!isMountedRef.current) return;
        const vid: GeneratedVideoRecord = {
          id: `en_vid_free_${Date.now()}`,
          jobId: `free_anim_${Date.now()}`,
          title: `${freeData.videoTitle || title.trim() || `${sportTopic} Demo`} (Free 4-Step)`,
          videoUrl: rendered.videoUrl,
          resolution: '720p',
          aspectRatio: videoRatio,
          duration: `${rendered.durationSec}s` as VideoDuration,
          mimeType: rendered.mimeType,
          sizeBytes: rendered.blob.size,
          createdAt: Date.now()
        };
        const savedVid = await persistAndPrependVideo(vid, rendered.blob);
        showToast?.(
          `Free PE preview video "${vid.title}" is ready${savedVid.savedToLocalDb ? ' & auto-saved to History!' : ' to play & download!'}`
        );
        return;
      }

      const startResp = await fetch('/api/hoc-lieu/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: normalizedRef,
          prompt: videoPrompt.trim() || imagePrompt.trim() || title.trim(),
          motionPreset: videoMotion,
          educationLevel: aiLevel,
          performerType,
          sportTopic,
          aspectRatio: videoRatio,
          duration: videoDuration,
          resolution: videoResolution,
          teacherVoice,
          teacherScript: teacherVoice === 'none' ? '' : teacherScript.trim(),
          bgmMood,
          sceneRole: 'single',
          contentCategory
        })
      });
      const startData = await parseJsonSafely(startResp);
      if (!startResp.ok || !startData.jobId) {
        throw new Error(startData.error || 'Could not start AI video generation.');
      }

      const jobId: string = startData.jobId;
      const startedAt = Date.now();
      while (isMountedRef.current) {
        await new Promise((r) => setTimeout(r, 2600));
        if (!isMountedRef.current) return;
        const pollResp = await fetch(`/api/hoc-lieu/video-job/${encodeURIComponent(jobId)}`);
        const pollData = await parseJsonSafely(pollResp);
        if (!pollResp.ok) {
          throw new Error(pollData.error || 'Could not check video render status.');
        }
        setVideoElapsedSec(
          typeof pollData.elapsedSec === 'number'
            ? pollData.elapsedSec
            : Math.max(1, Math.round((Date.now() - startedAt) / 1000))
        );
        if (pollData.status === 'completed' && pollData.videoUrl) {
          const vid: GeneratedVideoRecord = {
            id: `en_vid_${Date.now()}`,
            jobId,
            title: title.trim() || `${sportTopic} Demo Video`,
            videoUrl: pollData.videoUrl,
            resolution: videoResolution,
            aspectRatio: videoRatio,
            duration: videoDuration,
            createdAt: Date.now()
          };
          const savedVid = await persistAndPrependVideo(vid);
          showToast?.(
            `PE demo video "${vid.title}" is ready${savedVid.savedToLocalDb ? ' & auto-saved to History!' : ' to play & download!'}`
          );
          return;
        }
        if (pollData.status === 'failed') {
          throw new Error(pollData.error || 'AI video rendering failed.');
        }
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        setErrorMsg(err?.message || 'Failed to generate PE demonstration video.');
      }
    } finally {
      if (isMountedRef.current) setIsGeneratingVideo(false);
    }
  };

  const handleGenerateClick = async () => {
    if (!isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin) {
      setErrorMsg('The administrator has temporarily paused AI image & video generation.');
      return;
    }
    const needsPaidImage = (mode === 'image' || mode === 'both') && imageEngine === 'lite_image';
    const needsPaidVideo = (mode === 'video' || mode === 'both') && videoEngine === 'omni_pro';
    const needsFreeImage = (mode === 'image' || mode === 'both') && imageEngine === 'free_vector';
    const needsFreeVideo = (mode === 'video' || mode === 'both') && videoEngine === 'free_anim';

    if ((needsPaidImage || needsPaidVideo) && !isPaidModeEnabledByAdmin) {
      setErrorMsg('Paid (Pro) mode is currently turned off by the administrator. Please switch to Free ($0).');
      return;
    }
    if ((needsFreeImage || needsFreeVideo) && !isFreeModeEnabledByAdmin) {
      setErrorMsg('Free ($0) mode is currently turned off by the administrator. Please switch to Paid (Pro).');
      return;
    }
    if ((needsPaidImage || needsPaidVideo) && !canCreateAiHd) {
      setErrorMsg('Paid (Pro) mode requires an upgraded account. Switch to Free ($0) to try immediately!');
      onOpenContactUpgrade?.();
      return;
    }
    setErrorMsg(null);
    if (mode === 'image') {
      await runImageGeneration();
    } else if (mode === 'video') {
      await runVideoGeneration();
    } else {
      const img = await runImageGeneration();
      await runVideoGeneration(img?.imageDataUrl || refImageUrl);
    }
  };

  const handleSaveAssetToLibrary = (asset: GeneratedImageRecord) => {
    if (!onSaveToLibrary) return;
    const item: SgkImageItem = {
      id: `en_ai_${asset.id}`,
      title: asset.title,
      grade: String(selectedGrade),
      category: 'dong_tac',
      folder: 'kyThuat',
      imgUrl: asset.imageDataUrl,
      caption: `${asset.title} (${asset.sportTopic})`,
      createdAt: asset.createdAt
    };
    onSaveToLibrary(item);
    setGeneratedImages((prev) => {
      const next = prev.map((it) => (it.id === asset.id ? { ...it, savedToLibrary: true } : it));
      persistHistory(next);
      return next;
    });
    showToast?.(`Saved "${asset.title}" to your PE Visuals Bank!`);
  };

  const handleDownloadImage = (asset: GeneratedImageRecord) => {
    const a = document.createElement('a');
    a.href = asset.imageDataUrl;
    a.download = `${asset.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast?.(`Downloaded "${asset.title}.png"!`);
  };

  const activeImage = generatedImages.find((g) => g.id === activeImageId) || generatedImages[0] || null;
  const activeVideo = generatedVideos.find((v) => v.id === activeVideoId) || generatedVideos[0] || null;
  const isBusy = isGeneratingImage || isGeneratingVideo;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[94vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-700 via-blue-700 to-emerald-700 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-amber-200" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-extrabold leading-tight">
                PE Media &amp; AI Image / Video Studio
              </h2>
              <p className="text-xs text-blue-100 truncate">
                No prompt expertise needed — pick a ready-made PE preset or reference photo to create crisp visuals &amp; demo videos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Master Free ($0) <-> Paid (Pro) Mode Switch */}
            <div
              className="flex items-center bg-slate-950/30 border border-white/20 rounded-xl p-0.5"
              role="group"
              aria-label="Switch Free or Paid AI Media Mode"
            >
              <button
                type="button"
                disabled={!isFreeModeEnabledByAdmin}
                onClick={() => handleSwitchHocLieuMode('free')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  hocLieuMode === 'free' && isFreeModeEnabledByAdmin
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                {!isFreeModeEnabledByAdmin && <Lock className="w-3 h-3" />}
                <span>Free ($0)</span>
              </button>
              <button
                type="button"
                disabled={!isPaidModeEnabledByAdmin}
                onClick={() => handleSwitchHocLieuMode('paid')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  hocLieuMode === 'paid' && isPaidModeEnabledByAdmin
                    ? 'bg-indigo-500 text-white shadow-xs'
                    : 'text-indigo-100 hover:bg-white/10'
                }`}
              >
                {(!isPaidModeEnabledByAdmin || !canCreateAiHd) && <Lock className="w-3 h-3" />}
                <span>Paid (Pro)</span>
              </button>
            </div>

            {isAdminOwner && (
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
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold border border-white/25 cursor-pointer ${
                    isFreeModeEnabledByAdmin ? 'bg-emerald-600 text-white' : 'bg-slate-600 text-white'
                  }`}
                >
                  Admin Free: {isFreeModeEnabledByAdmin ? 'ON' : 'OFF'}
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
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold border border-white/25 cursor-pointer ${
                    isPaidModeEnabledByAdmin ? 'bg-indigo-600 text-white' : 'bg-amber-600 text-white'
                  }`}
                >
                  Admin Pro: {isPaidModeEnabledByAdmin ? 'ON' : 'OFF'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setStageTab(stageTab === 'preview' ? 'history' : 'preview')}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-4 h-4" />
              <span>
                History ({generatedImages.length}
                {generatedVideos.length > 0 ? ` · ${generatedVideos.length} vid` : ''})
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              aria-label="Close PE AI Studio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* One-Click PE Starter Packs Strip (Zero ChatGPT skills needed!) */}
        <div className="px-5 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center gap-2 overflow-x-auto shrink-0">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800 whitespace-nowrap flex items-center gap-1 shrink-0">
            <Wand2 className="w-3.5 h-3.5" /> 1-Click PE Presets:
          </span>
          {ENGLISH_QUICK_STARTERS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyStarterPreset(preset)}
              className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer shrink-0 ${
                title === preset.title
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-white text-slate-700 border-indigo-200 hover:bg-indigo-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT: Controls */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 sm:p-5 space-y-4 bg-slate-50/60">
            {/* Output Mode */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                1. What would you like to create?
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'image', label: 'AI Image', icon: ImageIcon },
                    { id: 'video', label: 'AI Video', icon: Film },
                    { id: 'both', label: 'Image + Video', icon: Sparkles }
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        mode === m.id
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Reference Photo + AI Auto-Analyze */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800">
                  Reference Photo (Optional — Recreate or Animate)
                </span>
                {refImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setRefImageUrl(null);
                      setRefImageLabel('');
                      setAnalysisSummary(null);
                    }}
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {refImageUrl ? (
                <div className="flex items-center gap-3">
                  <img
                    src={refImageUrl}
                    alt={refImageLabel || 'Reference'}
                    className="w-16 h-16 rounded-xl object-contain bg-slate-100 border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="text-xs font-bold text-slate-800 truncate">{refImageLabel || 'Reference image'}</div>
                    <button
                      type="button"
                      onClick={handleAnalyzeReference}
                      disabled={isAnalyzing}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                      <span>{isAnalyzing ? 'Analyzing Posture...' : 'AI Auto-Write Prompts'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 bg-slate-50 hover:bg-blue-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600" /> Upload Photo
                  </button>
                  {libraryImages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowLibraryPicker((v) => !v)}
                      className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-emerald-600" /> Pick from Visuals
                    </button>
                  )}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadReference}
              />

              {showLibraryPicker && libraryImages.length > 0 && (
                <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pt-2 border-t border-slate-100">
                  {libraryImages.slice(0, 24).map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        setRefImageUrl(img.imgUrl);
                        setRefImageLabel(`Grade ${img.grade} Visual`);
                        setShowLibraryPicker(false);
                      }}
                      className="rounded-lg border border-slate-200 hover:border-blue-500 bg-white p-1 cursor-pointer"
                    >
                      <img src={img.imgUrl} alt="" className="w-full h-12 object-contain" />
                    </button>
                  ))}
                </div>
              )}

              {analysisSummary?.postureAnalysis && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-[11px] text-emerald-950 space-y-1">
                  <div className="font-extrabold">AI Movement Breakdown:</div>
                  <p>{analysisSummary.postureAnalysis}</p>
                  {analysisSummary.keyTeachingPoints && (
                    <p className="text-emerald-800">
                      <strong>Coaching Cues:</strong> {analysisSummary.keyTeachingPoints}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Grade, Topic & Performer */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">School Level</label>
                <select
                  value={aiLevel}
                  onChange={(e) => setAiLevel(e.target.value as EducationLevelKey)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="primary">Primary (Grades 1–5)</option>
                  <option value="thcs">Middle (Grades 6–9)</option>
                  <option value="thpt">High School (Grades 10–12)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Sport / PE Topic</label>
                <select
                  value={sportTopic}
                  onChange={(e) => setSportTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-semibold"
                >
                  {ENGLISH_SPORT_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Performer</label>
                <select
                  value={performerType}
                  onChange={(e) => setPerformerType(e.target.value as PePerformerType)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="hoc_sinh">Student Model</option>
                  <option value="co_giao">Female PE Teacher</option>
                  <option value="thay_giao">Male PE Teacher</option>
                  <option value="ca_lop">Whole Class Formation</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Save Under Grade</label>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(Number(e.target.value) as GradeLevel)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-semibold"
                >
                  {[1, 2, 3, 4, 5].map((g) => (
                    <option key={g} value={g}>
                      Grade {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Title & Easy Prompts */}
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Visual / Video Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Two-Hand Basketball Chest Pass"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold focus:border-blue-500 focus:outline-none"
                />
              </div>

              {(mode === 'image' || mode === 'both') && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!isFreeModeEnabledByAdmin}
                      onClick={() => {
                        if (!isFreeModeEnabledByAdmin) return;
                        setImageEngine('free_vector');
                        if (videoEngine === 'free_anim') setHocLieuMode('free');
                      }}
                      className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        imageEngine === 'free_vector' && isFreeModeEnabledByAdmin
                          ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500/30'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold text-emerald-900">
                        Free Tier · Textbook Vector
                      </div>
                      <div className="text-[10px] text-emerald-700 mt-0.5">
                        {isFreeModeEnabledByAdmin
                          ? 'Gemini 4 Hydrogen · Crisp 2K/4K, $0'
                          : 'Disabled by administrator'}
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
                      className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        imageEngine === 'lite_image' && isPaidModeEnabledByAdmin
                          ? 'bg-blue-50 border-blue-600 ring-1 ring-blue-500/30'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold text-blue-900">
                        AI Raster (Flash Lite)
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {isPaidModeEnabledByAdmin
                          ? 'Full-color image · Paid Pro'
                          : 'Disabled by administrator'}
                      </div>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Image Style</label>
                      <select
                        value={imageStyle}
                        onChange={(e) => setImageStyle(e.target.value as ImageStylePreset)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 font-semibold"
                      >
                        <option value="sgk_vector">Textbook Vector</option>
                        <option value="photo_court">Court Photo</option>
                        <option value="sequence_4beat">4-Step Sheet</option>
                        <option value="poster_print">Wall Poster</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Aspect Ratio</label>
                      <select
                        value={imageRatio}
                        onChange={(e) => setImageRatio(e.target.value as ImageAspectRatio)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 font-semibold"
                      >
                        <option value="4:3">4:3 Standard</option>
                        <option value="16:9">16:9 Wide</option>
                        <option value="1:1">1:1 Square</option>
                        <option value="3:4">3:4 Portrait</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Quality</label>
                      <select
                        value={imageResolution}
                        onChange={(e) => setImageResolution(e.target.value as ImageResolution)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 font-semibold"
                      >
                        <option value="1K">1K Fast</option>
                        <option value="2K">2K Crisp HD</option>
                        <option value="4K">4K Print Poster</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Image Description (editable or auto-filled by preset)
                    </label>
                    <textarea
                      rows={2}
                      value={imagePrompt}
                      onChange={(e) => setImagePrompt(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {(mode === 'video' || mode === 'both') && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-3 space-y-2.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5" /> AI Demo Video Settings
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!isFreeModeEnabledByAdmin}
                      onClick={() => {
                        if (!isFreeModeEnabledByAdmin) return;
                        setVideoEngine('free_anim');
                        if (imageEngine === 'free_vector') setHocLieuMode('free');
                      }}
                      className={`px-2.5 py-1.5 rounded-xl border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        videoEngine === 'free_anim' && isFreeModeEnabledByAdmin
                          ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500/30'
                          : 'bg-white border-blue-100 hover:border-blue-300'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold text-emerald-900">
                        Free Tier · 4-Step Animated ($0)
                      </div>
                      <div className="text-[10px] text-emerald-700 mt-0.5">
                        {isFreeModeEnabledByAdmin
                          ? 'Try instantly with captions & music'
                          : 'Disabled by administrator'}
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
                      className={`px-2.5 py-1.5 rounded-xl border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        videoEngine === 'omni_pro' && isPaidModeEnabledByAdmin
                          ? 'bg-indigo-50 border-indigo-600 ring-1 ring-indigo-500/30'
                          : 'bg-white border-blue-100 hover:border-blue-300'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold text-indigo-950">
                        Cinematic AI Video (Omni Pro)
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {isPaidModeEnabledByAdmin
                          ? 'Full-motion realistic video (paid)'
                          : 'Disabled by administrator'}
                      </div>
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Motion</label>
                      <select
                        value={videoMotion}
                        onChange={(e) => setVideoMotion(e.target.value as VideoMotionPreset)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
                      >
                        <option value="standard_demo">Standard Demo</option>
                        <option value="slow_motion">Slow-Motion</option>
                        <option value="school_practice">Class Practice</option>
                        <option value="front_side_clear">Front &amp; Side</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Duration</label>
                      <select
                        value={videoDuration}
                        onChange={(e) => setVideoDuration(e.target.value as VideoDuration)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
                      >
                        <option value="6s">6 sec</option>
                        <option value="8s">8 sec</option>
                        <option value="10s">10 sec</option>
                        <option value="15s">15 sec</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Format</label>
                      <select
                        value={`${videoRatio}_${videoResolution}`}
                        onChange={(e) => {
                          const [r, res] = e.target.value.split('_');
                          setVideoRatio(r as VideoAspectRatio);
                          setVideoResolution(res as VideoResolution);
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
                      >
                        <option value="16:9_720p">16:9 · 720p</option>
                        <option value="16:9_1080p">16:9 · 1080p</option>
                        <option value="9:16_720p">9:16 · Mobile</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Coach Voiceover</label>
                      <select
                        value={teacherVoice}
                        onChange={(e) => setTeacherVoice(e.target.value as TeacherVoiceGender)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
                      >
                        <option value="female">Female PE Coach</option>
                        <option value="male">Male PE Coach</option>
                        <option value="none">No Voiceover</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                        <Music className="w-3 h-3 text-emerald-600" /> Background Music
                      </label>
                      <select
                        value={bgmMood}
                        onChange={(e) => setBgmMood(e.target.value as PeBgmMood)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
                      >
                        <option value="upbeat_primary">Upbeat PE Rhythm</option>
                        <option value="energetic_sport">Energetic Sports</option>
                        <option value="featured_remix">Signature Chill Mix</option>
                        <option value="none">No Music</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Video Motion Description</label>
                    <textarea
                      rows={2}
                      value={videoPrompt}
                      onChange={(e) => setVideoPrompt(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  {teacherVoice !== 'none' && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-slate-700">Spoken Coaching Cue</label>
                        <button
                          type="button"
                          onClick={handlePreviewVoice}
                          disabled={isPreviewingVoice}
                          className="text-[11px] font-extrabold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isPreviewingVoice ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Volume2 className="w-3 h-3" />
                          )}
                          <span>Preview Voice</span>
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={teacherScript}
                        onChange={(e) => setTeacherScript(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGenerateClick}
              disabled={isBusy || (!isFreeModeEnabledByAdmin && !isPaidModeEnabledByAdmin)}
              className={`w-full min-h-[48px] px-4 py-3 rounded-2xl hover:opacity-95 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer ${
                hocLieuMode === 'free'
                  ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600'
              }`}
            >
              {isBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {isGeneratingImage
                      ? 'Generating HD PE Visual...'
                      : `Rendering AI Demo Video (${videoElapsedSec}s)...`}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>
                    {mode === 'image'
                      ? 'Create AI PE Image Now'
                      : mode === 'video'
                        ? 'Create AI Demo Video Now'
                        : 'Create AI Image + Demo Video'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* RIGHT: Live Preview & History Stage */}
          <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col gap-4 bg-white">
            {stageTab === 'history' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Your Generated PE Media ({generatedImages.length} images · {generatedVideos.length} videos)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStageTab('preview')}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Back to Live Preview
                  </button>
                </div>

                {generatedVideos.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-indigo-900 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Auto-Saved PE Demo Videos ({generatedVideos.length})</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {generatedVideos.map((vid) => {
                        const dlExt = vid.mimeType && /webm/i.test(vid.mimeType) ? 'webm' : 'mp4';
                        return (
                          <div
                            key={vid.id}
                            className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveVideoId(vid.id);
                                setStageTab('preview');
                              }}
                              className="h-32 bg-slate-950 relative flex items-center justify-center cursor-pointer group overflow-hidden"
                            >
                              <video
                                src={vid.videoUrl}
                                preload="metadata"
                                muted
                                playsInline
                                className="h-full w-full object-contain"
                              />
                              <span className="absolute inset-0 bg-slate-950/25 group-hover:bg-slate-950/10 flex items-center justify-center transition">
                                <span className="w-9 h-9 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow">
                                  <Play className="w-4 h-4 ml-0.5" />
                                </span>
                              </span>
                              {vid.savedToLocalDb && (
                                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-0.5">
                                  <Check className="w-2.5 h-2.5" /> Saved
                                </span>
                              )}
                            </button>
                            <div className="p-2.5 flex items-center justify-between gap-1.5 text-[11px]">
                              <div className="min-w-0">
                                <div className="font-bold text-slate-800 truncate">{vid.title}</div>
                                <div className="text-[10px] text-slate-500">
                                  {vid.duration} · {vid.resolution}
                                  {vid.sizeBytes ? ` · ${formatVideoFileSize(vid.sizeBytes)}` : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <a
                                  href={vid.videoUrl}
                                  download={`${vid.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.${dlExt}`}
                                  className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                                  title="Download video"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSavedVideo(vid.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                                  aria-label="Delete saved video"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {generatedImages.length === 0 && generatedVideos.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
                    No AI visuals or videos generated yet. Pick any preset on the left and click Create!
                  </div>
                ) : generatedImages.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {generatedImages.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveImageId(item.id);
                            setStageTab('preview');
                          }}
                          className="bg-slate-50 p-2 cursor-pointer"
                        >
                          <img src={item.imageDataUrl} alt={item.title} className="w-full h-28 object-contain" />
                        </button>
                        <div className="p-2.5 flex items-center justify-between gap-1 text-[11px]">
                          <span className="font-bold text-slate-800 truncate">{item.title}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setGeneratedImages((prev) => {
                                const next = prev.filter((x) => x.id !== item.id);
                                persistHistory(next);
                                return next;
                              });
                            }}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                            aria-label="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                {/* Generated Image Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                      <ImageIcon className="w-4 h-4 text-blue-600" />
                      <span>AI Generated PE Visual</span>
                    </div>
                    {activeImage && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10.5px] font-bold">
                        {activeImage.resolution} · {activeImage.aspectRatio}
                      </span>
                    )}
                  </div>

                  {isGeneratingImage ? (
                    <div className="h-60 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center gap-2 text-xs text-slate-600">
                      <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                      <span className="font-bold">Drawing crisp PE teaching illustration...</span>
                    </div>
                  ) : activeImage ? (
                    <>
                      <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-center">
                        <img
                          src={activeImage.imageDataUrl}
                          alt={activeImage.title}
                          className="max-h-72 w-auto object-contain rounded-lg"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-extrabold text-slate-900">{activeImage.title}</div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownloadImage(activeImage)}
                            className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-600" /> Download PNG
                          </button>
                          {onSaveToLibrary && (
                            <button
                              type="button"
                              onClick={() => handleSaveAssetToLibrary(activeImage)}
                              disabled={activeImage.savedToLibrary}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-100 disabled:text-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {activeImage.savedToLibrary ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> Saved to Visuals
                                </>
                              ) : (
                                <>
                                  <Save className="w-3.5 h-3.5" /> Save to Visuals
                                </>
                              )}
                            </button>
                          )}
                          {onInsertImageIntoEnglishPlan && (
                            <button
                              type="button"
                              onClick={() => {
                                onInsertImageIntoEnglishPlan(activeImage.imageDataUrl, activeImage.title);
                                onClose();
                              }}
                              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" /> Insert Into Lesson
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-52 rounded-xl bg-white border border-dashed border-slate-300 flex flex-col items-center justify-center p-6 text-center space-y-2">
                      <BookOpen className="w-9 h-9 text-indigo-400" />
                      <div className="text-sm font-extrabold text-slate-800">
                        Ready to generate your PE illustration
                      </div>
                      <p className="text-xs text-slate-500 max-w-sm">
                        Choose any 1-Click PE Preset above — or upload a photo — then click Create. No AI prompt writing skills required.
                      </p>
                    </div>
                  )}
                </div>

                {/* Generated Video Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                      <Film className="w-4 h-4 text-indigo-600" />
                      <span>AI PE Demonstration Video</span>
                    </div>
                    {activeVideo && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {activeVideo.savedToLocalDb && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10.5px] font-bold inline-flex items-center gap-1">
                            <Check className="w-3 h-3" /> Auto-saved
                            {activeVideo.sizeBytes ? ` · ${formatVideoFileSize(activeVideo.sizeBytes)}` : ''}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10.5px] font-bold">
                          {activeVideo.duration} · {activeVideo.resolution}
                        </span>
                      </div>
                    )}
                  </div>

                  {isGeneratingVideo ? (
                    <div className="h-52 rounded-xl bg-slate-900 text-white flex flex-col items-center justify-center gap-2.5 text-xs p-5 text-center">
                      <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                      <div className="font-extrabold text-sm">
                        Rendering AI PE Movement Video ({videoElapsedSec}s)...
                      </div>
                      <p className="text-slate-300 max-w-sm">
                        Synthesizing smooth athletic motion, coach voiceover, and upbeat PE background rhythm. Typically completes in 30–60 seconds.
                      </p>
                    </div>
                  ) : activeVideo ? (
                    <>
                      <video
                        key={activeVideo.videoUrl}
                        src={activeVideo.videoUrl}
                        controls
                        playsInline
                        className="w-full max-h-72 rounded-xl bg-black border border-slate-200"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-extrabold text-slate-900">{activeVideo.title}</div>
                        <div className="flex items-center gap-1.5">
                          <a
                            href={activeVideo.videoUrl}
                            download={`${activeVideo.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.${
                              activeVideo.mimeType && /webm/i.test(activeVideo.mimeType) ? 'webm' : 'mp4'
                            }`}
                            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" /> Download Video
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedVideo(activeVideo.id)}
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer"
                            title="Delete saved video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-36 rounded-xl bg-white border border-dashed border-slate-300 flex flex-col items-center justify-center p-5 text-center space-y-1.5">
                      <Film className="w-7 h-7 text-indigo-400" />
                      <div className="text-xs font-extrabold text-slate-800">
                        Project-ready PE demo videos with voiceover &amp; music
                      </div>
                      <p className="text-[11px] text-slate-500 max-w-md">
                        Select <strong>AI Video</strong> or <strong>Image + Video</strong> to generate a ready-to-play movement clip for your classroom screen.
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
