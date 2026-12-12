import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mic,
  Music,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  analyzeTutorialMediaItemWithAI,
  deleteTutorialMediaItemApi,
  fetchTutorialMediaLibrary,
  pollTutorialVideoDubJob,
  startTutorialVideoDubJob,
  updateTutorialMediaMeta,
  uploadTutorialMediaFile,
  type TutorialFeatureCategory,
  type TutorialMediaLibraryItem,
  type TutorialOperationStep,
} from '../services/adminMarketingService';

export const TUTORIAL_CATEGORY_OPTIONS: Array<{ id: TutorialFeatureCategory; label: string }> = [
  { id: 'tong_quan', label: 'Tổng quan giao diện' },
  { id: 'soan_giao_an', label: 'Soạn Giáo án AI' },
  { id: 'kho_anh_sgk', label: 'Kho ảnh SGK & Bóc tách' },
  { id: 'so_do_doi_hinh', label: 'Sơ đồ đội hình & Trò chơi' },
  { id: 'hoc_lieu_ai', label: 'Học liệu & Trình chiếu' },
  { id: 'xuat_word', label: 'Xuất Word CV 2345 / 5512' },
  { id: 'truyen_thong', label: 'Phòng Truyền Thông AI' },
];

function getCategoryLabel(cat: TutorialFeatureCategory): string {
  return TUTORIAL_CATEGORY_OPTIONS.find((c) => c.id === cat)?.label || 'Tổng quan giao diện';
}

function formatDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec)) return '--:--';
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface MarketingTutorialLibraryPanelProps {
  authToken?: string | null;
  items: TutorialMediaLibraryItem[];
  onItemsChange: (items: TutorialMediaLibraryItem[]) => void;
  onUseTutorialInComposer: (item: TutorialMediaLibraryItem, preferDubbed: boolean) => void;
  onNotify: (msg: string) => void;
  onError: (err: string) => void;
}

export const MarketingTutorialLibraryPanel: React.FC<MarketingTutorialLibraryPanelProps> = ({
  authToken,
  items,
  onItemsChange,
  onUseTutorialInComposer,
  onNotify,
  onError,
}) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'video' | 'image' | 'dubbed'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadCategory, setUploadCategory] = useState<TutorialFeatureCategory>('tong_quan');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Selected item editable state
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<TutorialFeatureCategory>('tong_quan');
  const [editDescription, setEditDescription] = useState('');
  const [editSteps, setEditSteps] = useState<TutorialOperationStep[]>([]);
  const [editScriptVi, setEditScriptVi] = useState('');
  const [editFbPost, setEditFbPost] = useState('');
  const [userAnalyzeNote, setUserAnalyzeNote] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);

  // Video player & version switch
  const [previewVersion, setPreviewVersion] = useState<'dubbed' | 'original'>('dubbed');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customAudioInputRef = useRef<HTMLInputElement | null>(null);

  // Audio dubbing controls
  const [syncMode, setSyncMode] = useState<'synced_steps' | 'continuous'>('synced_steps');
  const [voiceGender, setVoiceGender] = useState<'female' | 'male' | 'custom' | 'none'>('female');
  const [bgmMood, setBgmMood] = useState<
    'featured_remix' | 'upbeat_primary' | 'energetic_sport' | 'custom_file' | 'none'
  >('featured_remix');
  const [bgmVolumePct, setBgmVolumePct] = useState<number>(18);
  const [keepOriginalAudio, setKeepOriginalAudio] = useState<boolean>(false);
  const [customAudioDataUrl, setCustomAudioDataUrl] = useState<string>('');
  const [customAudioLabel, setCustomAudioLabel] = useState<string>('');
  const [customBgmDataUrl, setCustomBgmDataUrl] = useState<string>('');
  const [customBgmLabel, setCustomBgmLabel] = useState<string>('');
  const [isPlayingFeaturedBgm, setIsPlayingFeaturedBgm] = useState<boolean>(false);
  const customBgmInputRef = useRef<HTMLInputElement | null>(null);
  const bgmPreviewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [micRecordSec, setMicRecordSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const micChunksRef = useRef<Blob[]>([]);
  const micTimerRef = useRef<number | null>(null);

  // Dubbing job state
  const [isDubbing, setIsDubbing] = useState(false);
  const [dubProgressPct, setDubProgressPct] = useState(0);
  const [dubProgressLabel, setDubProgressLabel] = useState('');
  const dubPollTimerRef = useRef<number | null>(null);

  // Keep selectedId valid
  useEffect(() => {
    if (items.length === 0) {
      setSelectedId('');
      return;
    }
    if (!selectedId || !items.some((x) => x.id === selectedId)) {
      setSelectedId(items[0].id);
    }
  }, [items, selectedId]);

  const selectedItem = useMemo(
    () => items.find((x) => x.id === selectedId) || null,
    [items, selectedId]
  );

  // Sync inspector fields when selected item changes
  useEffect(() => {
    if (!selectedItem) return;
    setEditTitle(selectedItem.title || '');
    setEditCategory(selectedItem.featureCategory || 'tong_quan');
    setEditDescription(selectedItem.description || '');
    setEditSteps(Array.isArray(selectedItem.steps) ? selectedItem.steps : []);
    setEditScriptVi(selectedItem.fullVoiceoverScriptVi || '');
    setEditFbPost(selectedItem.suggestedFacebookPost || '');
    setPreviewVersion(selectedItem.dubbedVideoUrl ? 'dubbed' : 'original');
    setSyncMode(
      Array.isArray(selectedItem.steps) && selectedItem.steps.length > 0
        ? 'synced_steps'
        : 'continuous'
    );
  }, [selectedItem?.id, selectedItem?.updatedAt]);

  useEffect(() => {
    return () => {
      if (dubPollTimerRef.current) window.clearTimeout(dubPollTimerRef.current);
      if (micTimerRef.current) window.clearInterval(micTimerRef.current);
      if (bgmPreviewAudioRef.current) {
        bgmPreviewAudioRef.current.pause();
        bgmPreviewAudioRef.current = null;
      }
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (mediaFilter === 'video' && item.mediaType !== 'video') return false;
      if (mediaFilter === 'image' && item.mediaType !== 'image') return false;
      if (mediaFilter === 'dubbed' && !item.dubbedVideoUrl) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.description} ${getCategoryLabel(item.featureCategory)} ${item.fileName}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, mediaFilter, searchTerm]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const fresh = await fetchTutorialMediaLibrary(authToken);
      onItemsChange(fresh);
    } catch (err: any) {
      onError(err?.message || 'Không thể tải lại thư viện tư liệu.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setIsUploading(true);
    let uploadedItems: TutorialMediaLibraryItem[] = [...items];
    let latestUploaded: TutorialMediaLibraryItem | null = null;
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (f.size > 100 * 1024 * 1024) {
          onError(`Tệp "${f.name}" vượt quá giới hạn 100MB.`);
          continue;
        }
        setUploadProgressText(`Đang tải lên (${i + 1}/${files.length}): ${f.name}...`);
        const saved = await uploadTutorialMediaFile(
          {
            file: f,
            featureCategory: uploadCategory,
          },
          authToken
        );
        latestUploaded = saved;
        uploadedItems = [saved, ...uploadedItems.filter((x) => x.id !== saved.id)];
      }
      onItemsChange(uploadedItems);
      if (latestUploaded) {
        setSelectedId(latestUploaded.id);
        onNotify(`Đã đưa "${latestUploaded.title}" vào Thư viện tư liệu PE SmartPlan.`);
      }
    } catch (err: any) {
      onError(err?.message || 'Tải tệp lên thất bại.');
    } finally {
      setIsUploading(false);
      setUploadProgressText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      await deleteTutorialMediaItemApi(id, authToken);
      const next = items.filter((x) => x.id !== id);
      onItemsChange(next);
      setConfirmDeleteId(null);
      onNotify('Đã xóa mục tư liệu khỏi thư viện.');
    } catch (err: any) {
      onError(err?.message || 'Không thể xóa mục tư liệu.');
    }
  };

  const handleAnalyzeWithAI = async () => {
    if (!selectedItem) return;
    setIsAnalyzing(true);
    try {
      const updated = await analyzeTutorialMediaItemWithAI(
        selectedItem.id,
        userAnalyzeNote,
        authToken
      );
      const next = items.map((x) => (x.id === updated.id ? updated : x));
      onItemsChange(next);
      setEditTitle(updated.title);
      setEditCategory(updated.featureCategory);
      setEditDescription(updated.description);
      setEditSteps(updated.steps || []);
      setEditScriptVi(updated.fullVoiceoverScriptVi || '');
      setEditFbPost(updated.suggestedFacebookPost || '');
      if (updated.steps && updated.steps.length > 0) {
        setSyncMode('synced_steps');
      }
      onNotify(
        updated.mediaType === 'video'
          ? `AI đã phân tích xong ${updated.steps?.length || 0} bước thao tác & viết kịch bản thuyết minh!`
          : 'AI đã phân tích xong ảnh giao diện & viết bài giới thiệu tính năng!'
      );
    } catch (err: any) {
      onError(err?.message || 'AI phân tích thất bại.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveEdits = async () => {
    if (!selectedItem) return;
    setIsSavingMeta(true);
    try {
      const updated = await updateTutorialMediaMeta(
        selectedItem.id,
        {
          title: editTitle.trim() || selectedItem.title,
          featureCategory: editCategory,
          description: editDescription.trim(),
          steps: editSteps,
          fullVoiceoverScriptVi: editScriptVi.trim(),
          suggestedFacebookPost: editFbPost.trim(),
        },
        authToken
      );
      onItemsChange(items.map((x) => (x.id === updated.id ? updated : x)));
      onNotify('Đã lưu chỉnh sửa thông tin & kịch bản thuyết minh.');
    } catch (err: any) {
      onError(err?.message || 'Không thể lưu chỉnh sửa.');
    } finally {
      setIsSavingMeta(false);
    }
  };

  const handleJumpVideoToSec = (sec: number) => {
    if (!videoRef.current) return;
    try {
      videoRef.current.currentTime = Math.max(0, sec);
      videoRef.current.play().catch(() => {});
    } catch {}
  };

  const handleUploadCustomAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onError('Tệp âm thanh vượt quá 25MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl.startsWith('data:')) {
        setCustomAudioDataUrl(dataUrl);
        setCustomAudioLabel(`${file.name} (${formatFileSize(file.size)})`);
        setVoiceGender('custom');
        onNotify(`Đã chọn file âm thanh "${file.name}".`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUploadCustomBgm = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onError('Tệp nhạc nền vượt quá 25MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl.startsWith('data:')) {
        setCustomBgmDataUrl(dataUrl);
        setCustomBgmLabel(`${file.name} (${formatFileSize(file.size)})`);
        setBgmMood('custom_file');
        onNotify(`Đã chọn file nhạc nền "${file.name}" từ máy tính.`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleFeaturedBgmPreview = (srcUrl: string) => {
    if (isPlayingFeaturedBgm && bgmPreviewAudioRef.current) {
      bgmPreviewAudioRef.current.pause();
      setIsPlayingFeaturedBgm(false);
      return;
    }
    if (bgmPreviewAudioRef.current) {
      bgmPreviewAudioRef.current.pause();
    }
    const audio = new Audio(srcUrl);
    audio.onended = () => setIsPlayingFeaturedBgm(false);
    audio.onerror = () => setIsPlayingFeaturedBgm(false);
    bgmPreviewAudioRef.current = audio;
    setIsPlayingFeaturedBgm(true);
    audio.play().catch(() => setIsPlayingFeaturedBgm(false));
  };

  const handleToggleMicRecord = async () => {
    if (isRecordingMic) {
      try {
        mediaRecorderRef.current?.stop();
      } catch {}
      setIsRecordingMic(false);
      if (micTimerRef.current) {
        window.clearInterval(micTimerRef.current);
        micTimerRef.current = null;
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      micChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) micChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(micChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          if (dataUrl.startsWith('data:')) {
            setCustomAudioDataUrl(dataUrl);
            setCustomAudioLabel(`Bản ghi âm trực tiếp (${formatDuration(micRecordSec)} • ${formatFileSize(blob.size)})`);
            setVoiceGender('custom');
            onNotify('Đã lưu bản ghi âm giọng đọc của thầy/cô. Bấm "Ghép Âm Thanh Vào Video" để hoàn tất!');
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      setMicRecordSec(0);
      setIsRecordingMic(true);
      recorder.start(250);
      micTimerRef.current = window.setInterval(() => {
        setMicRecordSec((s) => s + 1);
      }, 1000);
    } catch (err: any) {
      onError('Không thể truy cập micro trên trình duyệt. Thầy/cô có thể chọn tải tệp âm thanh MP3/WAV có sẵn.');
    }
  };

  const handleStartDubVideo = async () => {
    if (!selectedItem || selectedItem.mediaType !== 'video') return;
    if ((voiceGender === 'female' || voiceGender === 'male') && !editScriptVi.trim() && editSteps.length === 0) {
      onError('Vui lòng bấm "AI Phân Tích Video" trước hoặc nhập lời thuyết minh ở khung trên.');
      return;
    }
    if (voiceGender === 'custom' && !customAudioDataUrl) {
      onError('Vui lòng ghi âm hoặc tải file âm thanh trước khi ghép vào video.');
      return;
    }
    if (bgmMood === 'custom_file' && !customBgmDataUrl) {
      onError('Vui lòng chọn file nhạc MP3/WAV từ máy tính trước khi ghép nhạc nền.');
      return;
    }

    setIsDubbing(true);
    setDubProgressPct(5);
    setDubProgressLabel('Đang gửi yêu cầu tạo giọng đọc & ghép nhạc nền...');

    try {
      // Persist any script/step edits first so the server manifest stays in sync
      await updateTutorialMediaMeta(
        selectedItem.id,
        {
          title: editTitle.trim() || selectedItem.title,
          featureCategory: editCategory,
          description: editDescription.trim(),
          steps: editSteps,
          fullVoiceoverScriptVi: editScriptVi.trim(),
          suggestedFacebookPost: editFbPost.trim(),
        },
        authToken
      ).catch(() => {});

      const started = await startTutorialVideoDubJob(
        selectedItem.id,
        {
          syncMode,
          voiceGender,
          voiceoverScriptVi: editScriptVi.trim(),
          steps: editSteps,
          customAudioDataUrl: voiceGender === 'custom' ? customAudioDataUrl : undefined,
          bgmMood,
          customBgmDataUrl: bgmMood === 'custom_file' ? customBgmDataUrl : undefined,
          bgmVolume: bgmVolumePct / 100,
          keepOriginalAudio,
        },
        authToken
      );

      const pollLoop = async () => {
        try {
          const st = await pollTutorialVideoDubJob(started.jobId, authToken);
          setDubProgressPct(st.progressPct || 15);
          setDubProgressLabel(st.progressLabel || 'Đang xử lý âm thanh...');
          if (st.status === 'completed') {
            setIsDubbing(false);
            if (st.item) {
              onItemsChange(items.map((x) => (x.id === st.item!.id ? st.item! : x)));
            } else {
              const fresh = await fetchTutorialMediaLibrary(authToken);
              onItemsChange(fresh);
            }
            setPreviewVersion('dubbed');
            onNotify('Đã lồng tiếng & xuất Video hướng dẫn MP4 chuẩn Facebook thành công!');
            return;
          }
          if (st.status === 'failed') {
            setIsDubbing(false);
            onError(st.error || 'Ghép âm thanh vào video thất bại.');
            return;
          }
          dubPollTimerRef.current = window.setTimeout(pollLoop, 1800);
        } catch (pollErr: any) {
          setIsDubbing(false);
          onError(pollErr?.message || 'Mất kết nối khi theo dõi tiến độ lồng tiếng.');
        }
      };

      dubPollTimerRef.current = window.setTimeout(pollLoop, 1500);
    } catch (err: any) {
      setIsDubbing(false);
      onError(err?.message || 'Không thể bắt đầu lồng tiếng video.');
    }
  };

  const activeVideoUrl =
    selectedItem?.mediaType === 'video'
      ? previewVersion === 'dubbed' && selectedItem.dubbedVideoUrl
        ? `${selectedItem.dubbedVideoUrl}?v=${selectedItem.dubbedAt || selectedItem.updatedAt}`
        : selectedItem.originalUrl
      : '';

  const wordCount = editScriptVi.trim() ? editScriptVi.trim().split(/\s+/).length : 0;
  const estSpeakSec = Math.round(wordCount / 2.6);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-sky-50 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-indigo-900 font-bold text-base">
            <Layers className="w-5 h-5 text-indigo-600" />
            Thư Viện Hình Ảnh & Video Hướng Dẫn PE SmartPlan
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Lưu trữ ảnh chụp giao diện & video quay màn hình thao tác sử dụng. AI tự động đọc từng màn hình, viết hướng dẫn từng bước, lồng giọng đọc giáo viên tiếng Việt + nhạc nền vào Video MP4 và đưa thẳng sang bài đăng Fanpage.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Làm mới ({items.length})
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
          >
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Tải Ảnh / Video lên
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,image/png,image/jpeg,image/webp"
            multiple
            className="hidden"
            onChange={(e) => handleUploadFiles(e.target.files)}
          />
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: Uploader & Library List */}
        <div className="lg:col-span-4 space-y-3">
          {/* Quick Upload Card */}
          <div className="rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-900">Phân nhóm khi tải lên:</span>
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as TutorialFeatureCategory)}
                className="text-xs rounded-lg border border-indigo-200 bg-white px-2 py-1 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                {TUTORIAL_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="w-full py-2.5 px-3 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-700 flex items-center justify-center gap-2 transition"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="truncate">{uploadProgressText || 'Đang tải tệp lên...'}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Chọn Video quay màn hình (MP4/WebM ≤ 100MB) hoặc Ảnh giao diện
                </>
              )}
            </button>
          </div>

          {/* Search & Filter */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm theo tên tính năng, thao tác..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `Tất cả (${items.length})` },
                  { id: 'video', label: `Video (${items.filter((x) => x.mediaType === 'video').length})` },
                  { id: 'image', label: `Ảnh (${items.filter((x) => x.mediaType === 'image').length})` },
                  { id: 'dubbed', label: `Đã lồng tiếng (${items.filter((x) => Boolean(x.dubbedVideoUrl)).length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMediaFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                    mediaFilter === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Item Cards */}
            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {filteredItems.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  Chưa có tư liệu nào phù hợp. Hãy tải ảnh chụp hoặc video hướng dẫn PE SmartPlan lên nhé!
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isActive = item.id === selectedId;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`group cursor-pointer rounded-xl border p-2.5 transition ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-300'
                          : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {/* Thumbnail */}
                        <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-900 border border-slate-200 relative flex items-center justify-center">
                          {item.mediaType === 'image' ? (
                            <img
                              src={item.originalUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <>
                              <Film className="w-5 h-5 text-sky-300" />
                              {item.durationSec ? (
                                <span className="absolute bottom-0.5 right-0.5 px-1 py-0.5 rounded bg-black/75 text-[9px] font-bold text-white">
                                  {formatDuration(item.durationSec)}
                                </span>
                              ) : null}
                            </>
                          )}
                        </div>

                        {/* Info */}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800 line-clamp-2 leading-snug">
                            {item.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 mt-1">
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {getCategoryLabel(item.featureCategory)}
                            </span>
                            {item.analyzedAt ? (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-100 text-violet-700">
                                Đã phân tích AI
                              </span>
                            ) : null}
                            {item.dubbedVideoUrl ? (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 flex items-center gap-0.5">
                                <Volume2 className="w-2.5 h-2.5" /> Đã lồng tiếng
                              </span>
                            ) : null}
                          </div>
                          <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-400">
                            <span>
                              {item.mediaType === 'video' ? 'Video' : 'Ảnh'} • {formatFileSize(item.sizeBytes)}
                            </span>
                            {confirmDeleteId === item.id ? (
                              <span
                                className="flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold"
                                >
                                  Xóa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold"
                                >
                                  Hủy
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteId(item.id);
                                }}
                                title="Xóa tư liệu này"
                                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Preview + AI Analyzer + Audio Dubbing Studio */}
        <div className="lg:col-span-8 space-y-4">
          {!selectedItem ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Chọn một ảnh hoặc video hướng dẫn ở danh sách bên trái để xem, phân tích thao tác bằng AI và lồng tiếng.
            </div>
          ) : (
            <>
              {/* 1. MEDIA PLAYER / PREVIEW CARD */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                  <div className="flex items-center gap-2">
                    {selectedItem.mediaType === 'video' ? (
                      <Film className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-indigo-600" />
                    )}
                    <span className="text-xs font-bold text-slate-800">
                      {selectedItem.mediaType === 'video'
                        ? `Video hướng dẫn • ${formatDuration(selectedItem.durationSec)} • ${formatFileSize(selectedItem.sizeBytes)}`
                        : `Ảnh giao diện • ${formatFileSize(selectedItem.sizeBytes)}`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedItem.mediaType === 'video' && selectedItem.dubbedVideoUrl ? (
                      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setPreviewVersion('dubbed')}
                          className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                            previewVersion === 'dubbed'
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Volume2 className="w-3 h-3" /> Bản đã lồng tiếng AI
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewVersion('original')}
                          className={`px-2.5 py-1 rounded-md transition ${
                            previewVersion === 'original'
                              ? 'bg-slate-800 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Video gốc
                        </button>
                      </div>
                    ) : null}

                    <a
                      href={
                        selectedItem.mediaType === 'video' && previewVersion === 'dubbed' && selectedItem.dubbedVideoUrl
                          ? selectedItem.dubbedVideoUrl
                          : selectedItem.originalUrl
                      }
                      download
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" /> Tải tệp
                    </a>

                    <button
                      type="button"
                      onClick={() => onUseTutorialInComposer(selectedItem, Boolean(selectedItem.dubbedVideoUrl))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Dùng viết bài & Đăng Fanpage
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-slate-950 flex items-center justify-center">
                  {selectedItem.mediaType === 'video' ? (
                    <video
                      key={activeVideoUrl}
                      ref={videoRef}
                      src={activeVideoUrl}
                      controls
                      playsInline
                      className="w-full max-h-[360px] rounded-xl bg-black"
                    />
                  ) : (
                    <img
                      src={selectedItem.originalUrl}
                      alt={selectedItem.title}
                      className="max-h-[360px] rounded-xl object-contain"
                    />
                  )}
                </div>
              </div>

              {/* 2. STEP 1: AI FEATURE & OPERATION ANALYZER */}
              <div className="rounded-2xl border border-violet-200 bg-white p-4 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      Bước 1: AI Phân Tích Tính Năng, Thao Tác & Kịch Bản Thuyết Minh
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      AI tự đọc từng khung hình giao diện PE SmartPlan để tách quy trình thao tác theo mốc thời gian và soạn lời thuyết minh tự nhiên cho giáo viên.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAnalyzeWithAI}
                    disabled={isAnalyzing}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-sm disabled:opacity-60 shrink-0"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        AI đang đọc khung hình...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        {selectedItem.analyzedAt ? 'Phân tích lại bằng AI' : 'AI Phân Tích & Viết Kịch Bản'}
                      </>
                    )}
                  </button>
                </div>

                {/* Optional note for AI focus */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-8">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Ghi chú định hướng cho AI (không bắt buộc)
                    </label>
                    <input
                      type="text"
                      value={userAnalyzeNote}
                      onChange={(e) => setUserAnalyzeNote(e.target.value)}
                      placeholder="VD: Nhấn mạnh thao tác chèn ảnh SGK tự động & xuất file Word chuẩn CV 2345 trong 1 phút..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Nhóm tính năng
                    </label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as TutorialFeatureCategory)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400"
                    >
                      {TUTORIAL_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Title & Summary */}
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Tiêu đề hướng dẫn / tính năng
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Tóm tắt giá trị tính năng
                    </label>
                    <textarea
                      rows={2}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Tóm tắt ngắn gọn tính năng này giúp giáo viên GDTC giải quyết khó khăn gì..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                </div>

                {/* Step-by-Step Timeline Breakdown */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      Các bước thao tác chi tiết ({editSteps.length} bước)
                      {selectedItem.mediaType === 'video' ? (
                        <span className="text-[11px] font-normal text-slate-500">
                          — bấm mốc giờ để tua video kiểm tra
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const lastEnd = editSteps.length > 0 ? editSteps[editSteps.length - 1].endSec : 0;
                        const nextStart = Math.min(selectedItem.durationSec || 60, lastEnd);
                        const nextEnd = Math.min(selectedItem.durationSec || 60, nextStart + 15);
                        setEditSteps([
                          ...editSteps,
                          {
                            timeRange: `${formatDuration(nextStart)} - ${formatDuration(nextEnd)}`,
                            startSec: nextStart,
                            endSec: nextEnd,
                            stepTitle: `Bước ${editSteps.length + 1}`,
                            actionDetail: '',
                            narrationVi: '',
                          },
                        ]);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700"
                    >
                      <Plus className="w-3 h-3" /> Thêm bước
                    </button>
                  </div>

                  {editSteps.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 text-center">
                      Chưa có danh sách thao tác. Bấm <strong>"AI Phân Tích & Viết Kịch Bản"</strong> để AI tự động tách các bước thao tác chuẩn xác từ video/ảnh.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                      {editSteps.map((step, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                        >
                          <div className="flex flex-wrap items-center gap-2 justify-between">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {selectedItem.mediaType === 'video' ? (
                                <button
                                  type="button"
                                  onClick={() => handleJumpVideoToSec(step.startSec)}
                                  title="Tua video tới đúng mốc thao tác này"
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shrink-0"
                                >
                                  <Play className="w-2.5 h-2.5 fill-current" />
                                  {step.timeRange || formatDuration(step.startSec)}
                                </button>
                              ) : (
                                <span className="px-2 py-1 rounded-lg bg-indigo-100 text-indigo-800 text-[11px] font-bold shrink-0">
                                  Bước {idx + 1}
                                </span>
                              )}
                              <input
                                type="text"
                                value={step.stepTitle}
                                onChange={(e) => {
                                  const next = [...editSteps];
                                  next[idx] = { ...step, stepTitle: e.target.value };
                                  setEditSteps(next);
                                }}
                                placeholder="Tên bước thao tác..."
                                className="flex-1 min-w-[140px] px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 bg-white"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setEditSteps(editSteps.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                              title="Xóa bước này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <div>
                              <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                Mô tả thao tác trên màn hình:
                              </span>
                              <textarea
                                rows={2}
                                value={step.actionDetail}
                                onChange={(e) => {
                                  const next = [...editSteps];
                                  next[idx] = { ...step, actionDetail: e.target.value };
                                  setEditSteps(next);
                                }}
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                              />
                            </div>
                            <div>
                              <span className="block text-[10px] font-semibold text-indigo-700 mb-0.5">
                                Lời đọc thuyết minh tại mốc này (AI sẽ đọc):
                              </span>
                              <textarea
                                rows={2}
                                value={step.narrationVi}
                                onChange={(e) => {
                                  const next = [...editSteps];
                                  next[idx] = { ...step, narrationVi: e.target.value };
                                  setEditSteps(next);
                                }}
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-indigo-200 bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Full Continuous Voiceover Script */}
                {selectedItem.mediaType === 'video' ? (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-700">
                        Kịch bản thuyết minh liền mạch (Tiếng Việt)
                      </label>
                      <span className="text-[11px] text-slate-500">
                        {wordCount} từ • ước lượng ~{formatDuration(estSpeakSec)} đọc tự nhiên
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={editScriptVi}
                      onChange={(e) => setEditScriptVi(e.target.value)}
                      placeholder="Lời thuyết minh đầy đủ từ đầu đến cuối video hướng dẫn..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                ) : null}

                {/* Suggested Facebook Post */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Bài giới thiệu tính năng Facebook gợi ý (kèm sẵn khi đưa sang Trình soạn)
                    </label>
                    {editFbPost.trim() ? (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(editFbPost).catch(() => {});
                          setCopiedPost(true);
                          setTimeout(() => setCopiedPost(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        {copiedPost ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedPost ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                    ) : null}
                  </div>
                  <textarea
                    rows={4}
                    value={editFbPost}
                    onChange={(e) => setEditFbPost(e.target.value)}
                    placeholder="Nội dung bài giới thiệu tính năng sẵn sàng đăng Fanpage..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSaveEdits}
                    disabled={isSavingMeta}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-60"
                  >
                    {isSavingMeta ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Lưu chỉnh sửa
                  </button>
                </div>
              </div>

              {/* 3. STEP 2: VIDEO AUDIO DUBBING STUDIO (Only for Videos) */}
              {selectedItem.mediaType === 'video' ? (
                <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/60 via-white to-teal-50/40 p-4 space-y-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-emerald-100">
                    <div>
                      <h4 className="text-sm font-extrabold text-emerald-950 flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-emerald-600" />
                        Bước 2: Thêm Âm Thanh & Lồng Tiếng AI Vào Video MP4
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Tự động đọc kịch bản bằng giọng giáo viên AI tiếng Việt chuẩn tự nhiên (hoặc tự thu âm giọng của thầy/cô), trộn nhạc nền êm dịu và xuất file MP4 chuẩn đăng Facebook.
                      </p>
                    </div>
                  </div>

                  {/* Row 1: Sync Mode + Voice Source */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                      <div className="text-xs font-bold text-slate-800">1. Cách khớp lời thuyết minh</div>
                      <div className="grid grid-cols-1 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSyncMode('synced_steps')}
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition ${
                            syncMode === 'synced_steps'
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Khớp đúng từng mốc thao tác ({editSteps.length} mốc)
                          <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                            Giọng đọc tự khớp vào đúng giây màn hình chuyển thao tác.
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSyncMode('continuous')}
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition ${
                            syncMode === 'continuous'
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Đọc liền mạch toàn kịch bản
                          <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                            Đọc trôi chảy đoạn thuyết minh tổng hợp từ đầu video.
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                      <div className="text-xs font-bold text-slate-800">2. Chọn giọng thuyết minh</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'female', label: 'Nữ giáo viên AI', sub: 'Ấm áp, rõ chữ' },
                            { id: 'male', label: 'Nam giáo viên AI', sub: 'Trầm ấm, chuẩn mực' },
                            { id: 'custom', label: 'Giọng tự ghi / File', sub: 'Micro hoặc MP3/WAV' },
                            { id: 'none', label: 'Chỉ ghép nhạc nền', sub: 'Không lời thoại' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setVoiceGender(opt.id)}
                            className={`text-left px-2.5 py-2 rounded-lg border text-xs transition ${
                              voiceGender === opt.id
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                            <span className="block text-[10px] font-normal text-slate-500">{opt.sub}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Custom Audio Upload / Mic Recorder */}
                  {voiceGender === 'custom' ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-amber-950">
                        <div className="font-bold">Ghi âm giọng thật hoặc chọn tệp âm thanh có sẵn</div>
                        <div className="text-[11px] text-amber-800 mt-0.5">
                          {customAudioLabel
                            ? `Đã sẵn sàng: ${customAudioLabel}`
                            : 'Chưa có âm thanh riêng. Hãy bấm ghi âm hoặc tải tệp MP3 / WAV / M4A.'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleToggleMicRecord}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                            isRecordingMic
                              ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                              : 'bg-amber-600 hover:bg-amber-700 text-white'
                          }`}
                        >
                          {isRecordingMic ? (
                            <>
                              <Square className="w-3.5 h-3.5 fill-current" />
                              Dừng ghi ({formatDuration(micRecordSec)})
                            </>
                          ) : (
                            <>
                              <Mic className="w-3.5 h-3.5" />
                              Ghi âm trực tiếp
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => customAudioInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 bg-white hover:bg-amber-50 text-xs font-bold text-amber-900"
                        >
                          <Upload className="w-3.5 h-3.5" /> Tải file MP3/WAV
                        </button>
                        <input
                          ref={customAudioInputRef}
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={handleUploadCustomAudio}
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* Row 2: Background Music + Mix Options */}
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-emerald-600" />
                        3. Nhạc nền hòa âm không bản quyền
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={keepOriginalAudio}
                          onChange={(e) => setKeepOriginalAudio(e.target.checked)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        Giữ nhỏ tiếng gốc của video (nếu có)
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                      {(
                        [
                          { id: 'featured_remix', label: 'Nhạc mẫu sôi động', sub: 'Tích hợp sẵn từ video' },
                          { id: 'custom_file', label: 'File nhạc từ máy', sub: 'Tải MP3/WAV/M4A' },
                          { id: 'upbeat_primary', label: 'Vui tươi, ấm áp', sub: 'Phù hợp giới thiệu' },
                          { id: 'energetic_sport', label: 'Năng động thể thao', sub: 'Nhịp nhanh Reels' },
                          { id: 'none', label: 'Không nhạc nền', sub: 'Chỉ giữ giọng đọc' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setBgmMood(m.id);
                            if (m.id === 'custom_file' && !customBgmDataUrl) {
                              customBgmInputRef.current?.click();
                            }
                          }}
                          className={`text-left px-2.5 py-2 rounded-lg border text-xs transition ${
                            bgmMood === m.id
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {m.label}
                          <span className="block text-[10px] font-normal text-slate-500">{m.sub}</span>
                        </button>
                      ))}
                    </div>

                    {bgmMood === 'featured_remix' ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-indigo-50/70 border border-indigo-200 px-3 py-2">
                        <span className="text-[11px] font-semibold text-indigo-900">
                          Đang chọn đoạn nhạc mẫu sôi động tích hợp sẵn (tự khớp độ dài video)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleFeaturedBgmPreview('/audio/pe_bgm_featured_remix.mp3')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-300 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
                        >
                          {isPlayingFeaturedBgm ? (
                            <>
                              <Square className="w-3 h-3 fill-current" /> Dừng nghe thử
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 fill-current" /> Nghe thử nhạc mẫu
                            </>
                          )}
                        </button>
                      </div>
                    ) : null}

                    {bgmMood === 'custom_file' ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50/70 border border-emerald-200 px-3 py-2">
                        <span className="text-[11px] font-semibold text-emerald-950 truncate">
                          {customBgmLabel
                            ? `File nhạc đã chọn: ${customBgmLabel}`
                            : 'Chưa chọn file nhạc từ máy tính.'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {customBgmDataUrl ? (
                            <button
                              type="button"
                              onClick={() => handleToggleFeaturedBgmPreview(customBgmDataUrl)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                            >
                              {isPlayingFeaturedBgm ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" /> Dừng
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3 fill-current" /> Nghe thử
                                </>
                              )}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => customBgmInputRef.current?.click()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                          >
                            <Upload className="w-3 h-3" /> Chọn file nhạc
                          </button>
                        </div>
                      </div>
                    ) : null}

                    <input
                      ref={customBgmInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.webm"
                      className="hidden"
                      onChange={handleUploadCustomBgm}
                    />

                    {bgmMood !== 'none' ? (
                      <div className="flex items-center gap-3 pt-1">
                        <span className="text-[11px] font-semibold text-slate-600 shrink-0">
                          Âm lượng nhạc nền: <strong>{bgmVolumePct}%</strong>
                        </span>
                        <input
                          type="range"
                          min={6}
                          max={60}
                          step={2}
                          value={bgmVolumePct}
                          onChange={(e) => setBgmVolumePct(Number(e.target.value))}
                          className="flex-1 accent-emerald-600"
                        />
                      </div>
                    ) : null}
                  </div>

                  {/* Progress bar while dubbing */}
                  {isDubbing ? (
                    <div className="rounded-xl border border-emerald-300 bg-white p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                        <span className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                          {dubProgressLabel || 'Đang xử lý âm thanh...'}
                        </span>
                        <span>{dubProgressPct}%</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-emerald-100 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                          style={{ width: `${Math.max(6, dubProgressPct)}%` }}
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleStartDubVideo}
                      disabled={isDubbing || isRecordingMic}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm disabled:opacity-60"
                    >
                      {isDubbing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Đang tạo giọng & ghép Video MP4...
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" />
                          {selectedItem.dubbedVideoUrl
                            ? 'Lồng Tiếng Lại & Xuất Video MP4 Mới'
                            : 'Tạo Giọng Đọc & Ghép Vào Video MP4'}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onUseTutorialInComposer(selectedItem, Boolean(selectedItem.dubbedVideoUrl))}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {selectedItem.dubbedVideoUrl
                        ? 'Đưa Video Đã Lồng Tiếng Sang Đăng Fanpage'
                        : 'Đưa Video Này Sang Đăng Fanpage'}
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
