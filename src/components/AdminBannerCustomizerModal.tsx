import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Upload,
  Link2,
  Trash2,
  RotateCcw,
  Save,
  Image as ImageIcon,
  Film,
  Sparkles,
  Sliders,
  Monitor,
  Smartphone,
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  EyeOff,
  Hand,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  BannerCustomConfig,
  BannerMediaType,
  BannerSlidePosition,
  CustomBannerSlide,
  DEFAULT_BANNER_CONFIG,
  DEFAULT_SLIDE_POSITION,
  computeDraggedSlidePosition,
  getBannerMediaTransformStyle,
  getSlidePosition,
  hasCustomSlidePosition,
  inferBannerMediaType,
  isValidBannerMediaUrl,
  processBannerMediaFile
} from '../services/bannerConfigService';
import { HERO_BANNER_SLIDES } from '../contexts/SeasonThemeContext';

interface AdminBannerCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialConfig: BannerCustomConfig;
  onSave: (config: BannerCustomConfig) => Promise<void>;
}

const HOLIDAY_CAPTION_PRESETS = [
  'Chào mừng Ngày Nhà giáo Việt Nam 20/11',
  'Chào mừng Ngày Quốc khánh nước CHXHCN Việt Nam 2/9',
  'Kỷ niệm Ngày Giải phóng miền Nam, thống nhất đất nước 30/4',
  'Chúc mừng năm mới · Chào xuân an khang, rèn luyện khỏe đẹp'
];

export const AdminBannerCustomizerModal: React.FC<AdminBannerCustomizerModalProps> = ({
  isOpen,
  onClose,
  initialConfig,
  onSave
}) => {
  const [draft, setDraft] = useState<BannerCustomConfig>(initialConfig);
  const [mediaUrlInput, setMediaUrlInput] = useState<string>('');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewIdx, setPreviewIdx] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [isDraggingMedia, setIsDraggingMedia] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    slideId: string;
    startX: number;
    startY: number;
    startPos: BannerSlidePosition;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(initialConfig);
      setMediaUrlInput('');
      setPreviewIdx(0);
      setErrorMsg(null);
      setNoticeMsg(null);
      setIsDraggingMedia(false);
      dragStartRef.current = null;
    }
  }, [isOpen, initialConfig]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const hiddenSet = new Set(draft.hiddenDefaultIds || []);
  const visibleDefaultSlides = HERO_BANNER_SLIDES.filter((s) => !hiddenSet.has(s.id));

  const previewSlides: Array<{
    id: string;
    label: string;
    imageUrl: string;
    mediaType: BannerMediaType;
    preserveFullGraphic?: boolean;
  }> =
    draft.customSlides.length > 0 && draft.displayMode === 'custom_only'
      ? draft.customSlides
      : [
          ...draft.customSlides,
          ...visibleDefaultSlides.map((s) => ({
            id: s.id,
            label: s.shortLabel,
            imageUrl: s.bannerImage,
            mediaType: 'image' as const,
            preserveFullGraphic: s.preserveFullGraphic
          }))
        ];

  const safePreviewIdx = previewIdx < previewSlides.length ? previewIdx : 0;
  const activePreviewSlide = previewSlides[safePreviewIdx] || null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setNoticeMsg(null);
    setIsUploading(true);
    try {
      const remainingSlots = Math.max(0, 8 - draft.customSlides.length);
      if (remainingSlots === 0) {
        setErrorMsg('Tối đa 8 ảnh/GIF/video tùy chỉnh. Vui lòng xóa bớt trước khi thêm mới.');
        return;
      }
      const picked = Array.from(files).slice(0, remainingSlots);
      const added: CustomBannerSlide[] = [];
      let lastWarning: string | undefined;

      for (let i = 0; i < picked.length; i++) {
        const file = picked[i];
        const processed = await processBannerMediaFile(file);
        if (processed.warning) lastWarning = processed.warning;
        const cleanName =
          file.name.replace(/\.[^/.]+$/, '').slice(0, 48) ||
          `Banner ${draft.customSlides.length + i + 1}`;
        added.push({
          id: `custom_${Date.now()}_${i}`,
          label: cleanName,
          imageUrl: processed.dataUrl,
          mediaType: processed.mediaType
        });
      }

      if (added.length > 0) {
        setDraft((prev) => ({
          ...prev,
          customSlides: [...prev.customSlides, ...added]
        }));
        setPreviewIdx(draft.customSlides.length);
        if (lastWarning) setNoticeMsg(lastWarning);
      }
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'Không thể tải tệp lên. Vui lòng chọn ảnh JPG/PNG/WebP, ảnh động GIF hoặc video MP4/WebM.'
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrlMedia = () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    const trimmed = mediaUrlInput.trim();
    if (!trimmed) return;
    if (!isValidBannerMediaUrl(trimmed)) {
      setErrorMsg('Đường dẫn phải bắt đầu bằng https:// và là link ảnh, GIF hoặc video MP4/WebM hợp lệ.');
      return;
    }
    if (draft.customSlides.length >= 8) {
      setErrorMsg('Tối đa 8 mục banner tùy chỉnh.');
      return;
    }
    const mediaType = inferBannerMediaType(trimmed);
    const newSlide: CustomBannerSlide = {
      id: `custom_url_${Date.now()}`,
      label:
        mediaType === 'video'
          ? `Video banner ${draft.customSlides.length + 1}`
          : mediaType === 'gif'
          ? `Ảnh động GIF ${draft.customSlides.length + 1}`
          : `Ảnh banner ${draft.customSlides.length + 1}`,
      imageUrl: trimmed,
      mediaType
    };
    setDraft((prev) => ({
      ...prev,
      customSlides: [...prev.customSlides, newSlide]
    }));
    setMediaUrlInput('');
    setPreviewIdx(draft.customSlides.length);
  };

  const handleToggleDefaultSlide = (id: string) => {
    setDraft((prev) => {
      const exists = prev.hiddenDefaultIds.includes(id);
      const nextHidden = exists
        ? prev.hiddenDefaultIds.filter((x) => x !== id)
        : [...prev.hiddenDefaultIds, id];
      return { ...prev, hiddenDefaultIds: nextHidden };
    });
    setPreviewIdx(0);
  };

  const handleDeleteAllDefaultSlides = () => {
    setDraft((prev) => ({
      ...prev,
      hiddenDefaultIds: HERO_BANNER_SLIDES.map((s) => s.id)
    }));
    setPreviewIdx(0);
  };

  const handleRestoreAllDefaultSlides = () => {
    setDraft((prev) => ({
      ...prev,
      hiddenDefaultIds: []
    }));
    setPreviewIdx(0);
  };

  const handleRemoveCustomSlide = (id: string) => {
    setDraft((prev) => {
      const nextPositions = { ...(prev.slidePositions || {}) };
      delete nextPositions[id];
      return {
        ...prev,
        customSlides: prev.customSlides.filter((s) => s.id !== id),
        slidePositions: nextPositions
      };
    });
    setPreviewIdx(0);
  };

  const updateActiveSlidePosition = (slideId: string, nextPos: BannerSlidePosition) => {
    setDraft((prev) => ({
      ...prev,
      slidePositions: {
        ...(prev.slidePositions || {}),
        [slideId]: nextPos
      }
    }));
  };

  const handleResetActiveSlidePosition = (slideId: string) => {
    setDraft((prev) => {
      const nextPositions = { ...(prev.slidePositions || {}) };
      delete nextPositions[slideId];
      return {
        ...prev,
        slidePositions: nextPositions
      };
    });
  };

  const handlePreviewPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePreviewSlide) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const startPos = getSlidePosition(draft, activePreviewSlide.id);
    dragStartRef.current = {
      pointerId: e.pointerId,
      slideId: activePreviewSlide.id,
      startX: e.clientX,
      startY: e.clientY,
      startPos
    };
    setIsDraggingMedia(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePreviewPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const stage = previewStageRef.current;
    if (!stage) return;

    const dxPx = e.clientX - drag.startX;
    const dyPx = e.clientY - drag.startY;
    const cw = stage.clientWidth || 1;
    const ch = stage.clientHeight || 1;

    let nw = cw;
    let nh = ch;
    if (activePreviewSlide?.mediaType === 'video' && previewVideoRef.current) {
      nw = previewVideoRef.current.videoWidth || cw;
      nh = previewVideoRef.current.videoHeight || ch;
    } else if (previewImgRef.current) {
      nw = previewImgRef.current.naturalWidth || cw;
      nh = previewImgRef.current.naturalHeight || ch;
    }

    const effectiveFit: 'cover' | 'contain' =
      activePreviewSlide?.preserveFullGraphic || draft.objectFit === 'contain'
        ? 'contain'
        : 'cover';

    const nextPos = computeDraggedSlidePosition({
      startPos: drag.startPos,
      dxPx,
      dyPx,
      containerW: cw,
      containerH: ch,
      mediaNaturalW: nw,
      mediaNaturalH: nh,
      objectFit: effectiveFit
    });
    updateActiveSlidePosition(drag.slideId, nextPos);
  };

  const handlePreviewPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragStartRef.current = null;
    setIsDraggingMedia(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
  };

  const handleMoveSlide = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const next = [...prev.customSlides];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, customSlides: next };
    });
  };

  const handleResetAllDefaults = () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    setDraft({ ...DEFAULT_BANNER_CONFIG });
    setPreviewIdx(0);
  };

  const handleSaveClick = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSave(draft);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể lưu cấu hình banner.');
    } finally {
      setIsSaving(false);
    }
  };

  const activePreviewPos: BannerSlidePosition = activePreviewSlide
    ? getSlidePosition(draft, activePreviewSlide.id)
    : DEFAULT_SLIDE_POSITION;
  const activePreviewMediaStyle = getBannerMediaTransformStyle(activePreviewPos);
  const isActivePreviewMoved =
    Boolean(activePreviewSlide && draft.slidePositions?.[activePreviewSlide.id]) &&
    hasCustomSlidePosition(activePreviewPos);

  const previewHeightPx = previewMode === 'mobile' ? draft.heightMobile : draft.heightDesktop;
  const scaledPreviewHeight = Math.min(260, Math.max(96, Math.round(previewHeightPx * 0.65)));
  const recommendedDesktopPxWidth = Math.round((1400 * draft.widthPercent) / 100);

  return createPortal(
    <div
      className="fixed inset-0 z-[75] bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[91vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                Quản Trị Banner: Ảnh · GIF · Video ~5s &amp; Footer
              </h3>
              <p className="text-[11px] text-blue-100 truncate">
                Xóa/cập nhật ảnh mặc định, thêm GIF hoặc video ngày lễ, tùy chỉnh kích thước tràn viền
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
              {errorMsg}
            </div>
          )}
          {noticeMsg && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
              {noticeMsg}
            </div>
          )}

          {/* Dimension Guide Note Box for Full-Bleed Photos, GIFs & ~5s Holiday Videos */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/75 p-3 space-y-1.5 text-xs text-slate-700">
            <div className="flex items-center gap-1.5 font-extrabold text-blue-950">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Ghi chú kích thước chuẩn tràn viền để tìm hoặc tạo ảnh / GIF / video đẹp nhất:</span>
            </div>
            <ul className="space-y-1 pl-5 list-disc text-[11.5px] leading-relaxed">
              <li>
                <strong className="text-slate-900">Ảnh tĩnh tràn viền (JPG, PNG, WebP):</strong> chuẩn ngang{' '}
                <strong className="text-blue-800">1600 × 900 px (tỷ lệ 16:9)</strong> như ảnh mẫu, hoặc khớp khung hiện tại{' '}
                <strong className="text-blue-800">
                  {recommendedDesktopPxWidth} × {draft.heightDesktop} px
                </strong>{' '}
                (chọn <em>Phủ kín khung</em> để tràn viền không dư khoảng đen).
              </li>
              <li>
                <strong className="text-slate-900">Ảnh động GIF trang trí ngày lễ:</strong> kích thước ngang{' '}
                <strong className="text-indigo-800">1280 × 720 px</strong> hoặc{' '}
                <strong className="text-indigo-800">1200 × 400 px</strong>, dung lượng dưới <strong>6 MB</strong>.
              </li>
              <li>
                <strong className="text-slate-900">Video ngắn lặp lại (~5 giây, MP4 / WebM):</strong> khung ngang{' '}
                <strong className="text-emerald-800">16:9 (1280 × 720 px)</strong>, dài <strong>3 – 8 giây</strong>, dưới{' '}
                <strong>11 MB</strong> (tự phát êm, tắt tiếng — phù hợp trang trí{' '}
                <em>Quốc khánh 2/9, Ngày Nhà giáo 20/11, Thống nhất 30/4, Tết Nguyên đán...</em>).
              </li>
            </ul>
          </div>

          {/* Live Preview Stage */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-blue-600" />
                <span>Xem trước trực tiếp</span>
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  ({draft.widthPercent}% × {previewHeightPx}px · {previewSlides.length} mục)
                </span>
              </span>
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    previewMode === 'desktop'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Máy tính</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    previewMode === 'mobile'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Điện thoại</span>
                </button>
              </div>
            </div>

            <div
              className={`mx-auto rounded-xl border border-dashed border-slate-300 bg-white/80 p-2 ${
                previewMode === 'mobile' ? 'max-w-[320px]' : 'w-full'
              }`}
            >
              <div
                ref={previewStageRef}
                onPointerDown={handlePreviewPointerDown}
                onPointerMove={handlePreviewPointerMove}
                onPointerUp={handlePreviewPointerEnd}
                onPointerCancel={handlePreviewPointerEnd}
                className={`mx-auto rounded-2xl overflow-hidden bg-slate-900 border relative transition-[width,height] flex items-center justify-center select-none touch-none ${
                  draft.objectFit === 'auto' ? 'aspect-video' : ''
                } ${
                  activePreviewSlide
                    ? isDraggingMedia
                      ? 'cursor-grabbing border-blue-500 ring-2 ring-blue-400/50'
                      : 'cursor-grab border-slate-300 hover:border-blue-400'
                    : 'border-slate-300'
                }`}
                style={{
                  width: `${draft.widthPercent}%`,
                  ...(draft.objectFit === 'auto' ? {} : { height: `${scaledPreviewHeight}px` })
                }}
                title={
                  activePreviewSlide
                    ? 'Nhấn giữ chuột bàn tay và kéo lên/xuống, trái/phải để căn ảnh vừa khung'
                    : undefined
                }
              >
                {activePreviewSlide ? (
                  <>
                    {activePreviewSlide.mediaType === 'video' ? (
                      <video
                        ref={previewVideoRef}
                        key={activePreviewSlide.id}
                        src={activePreviewSlide.imageUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        draggable={false}
                        style={activePreviewMediaStyle}
                        className={`w-full h-full pointer-events-none select-none ${
                          draft.objectFit === 'contain' ? 'object-contain' : 'object-cover'
                        }`}
                      />
                    ) : activePreviewSlide.preserveFullGraphic || draft.objectFit === 'contain' ? (
                      <div
                        className="relative w-full h-full pointer-events-none select-none"
                        style={{
                          background:
                            'linear-gradient(135deg, #e6f4fc 0%, #dbeefa 55%, #d6f5ec 100%)'
                        }}
                      >
                        <img
                          src={activePreviewSlide.imageUrl}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60 pointer-events-none select-none"
                        />
                        <img
                          ref={previewImgRef}
                          src={activePreviewSlide.imageUrl}
                          alt={activePreviewSlide.label}
                          draggable={false}
                          style={activePreviewMediaStyle}
                          className="relative z-[1] w-full h-full object-contain pointer-events-none select-none drop-shadow-sm"
                        />
                      </div>
                    ) : (
                      <img
                        ref={previewImgRef}
                        src={activePreviewSlide.imageUrl}
                        alt={activePreviewSlide.label}
                        draggable={false}
                        style={activePreviewMediaStyle}
                        className="w-full h-full object-cover pointer-events-none select-none"
                      />
                    )}

                    {/* Subtle alignment guides while dragging */}
                    {isDraggingMedia && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-10 border-2 border-dashed border-white/80"
                      >
                        <div className="absolute inset-x-0 top-1/2 h-px bg-white/45" />
                        <div className="absolute inset-y-0 left-1/2 w-px bg-white/45" />
                      </div>
                    )}

                    {/* Hand-drag hint pill */}
                    <div
                      className={`pointer-events-none absolute top-2 left-2 z-20 px-2.5 py-1 rounded-full text-[10.5px] font-bold flex items-center gap-1.5 shadow-sm transition ${
                        isDraggingMedia
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-950/70 text-white/95'
                      }`}
                    >
                      <Hand className="w-3 h-3 shrink-0" />
                      <span>
                        {isDraggingMedia
                          ? `Đang căn khung · Ngang ${Math.round(activePreviewPos.posX)}% · Dọc ${Math.round(activePreviewPos.posY)}%`
                          : 'Giữ chuột bàn tay kéo lên/xuống · trái/phải'}
                      </span>
                    </div>

                    <div className="pointer-events-none absolute bottom-2 left-2 z-20 px-2 py-0.5 rounded-md bg-slate-950/65 text-white text-[10px] font-bold flex items-center gap-1">
                      {activePreviewSlide.mediaType === 'video' && <Film className="w-3 h-3 text-emerald-300" />}
                      {activePreviewSlide.mediaType === 'gif' && <Sparkles className="w-3 h-3 text-amber-300" />}
                      <span>{activePreviewSlide.label}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-center px-4 text-slate-300 text-xs">
                    Đã ẩn tất cả ảnh mặc định. Hãy tải ảnh, GIF hoặc video ~5s bên dưới!
                  </div>
                )}
              </div>
            </div>

            {/* Per-slide hand-drag Zoom & Reset Toolbar */}
            {activePreviewSlide && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                  <Hand className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Thu phóng ảnh này:</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSlidePosition(activePreviewSlide.id, {
                        ...activePreviewPos,
                        scale: Math.max(0.5, Math.round((activePreviewPos.scale - 0.05) * 100) / 100)
                      })
                    }
                    className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                    title="Thu nhỏ 5%"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.02}
                    value={activePreviewPos.scale}
                    onChange={(e) =>
                      updateActiveSlidePosition(activePreviewSlide.id, {
                        ...activePreviewPos,
                        scale: Number(e.target.value)
                      })
                    }
                    className="w-24 sm:w-32 accent-blue-600 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSlidePosition(activePreviewSlide.id, {
                        ...activePreviewPos,
                        scale: Math.min(2, Math.round((activePreviewPos.scale + 0.05) * 100) / 100)
                      })
                    }
                    className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                    title="Phóng to 5%"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <span className="tabular-nums font-extrabold text-blue-700 min-w-[38px]">
                    {Math.round(activePreviewPos.scale * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-semibold text-slate-500 tabular-nums">
                    Vị trí: {Math.round(activePreviewPos.posX)}% / {Math.round(activePreviewPos.posY)}%
                    {(activePreviewPos.offsetX !== 0 || activePreviewPos.offsetY !== 0) &&
                      ` (dịch ${activePreviewPos.offsetX > 0 ? '+' : ''}${Math.round(activePreviewPos.offsetX)}%, ${activePreviewPos.offsetY > 0 ? '+' : ''}${Math.round(activePreviewPos.offsetY)}%)`}
                  </span>
                  <button
                    type="button"
                    disabled={!isActivePreviewMoved}
                    onClick={() => handleResetActiveSlidePosition(activePreviewSlide.id)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Đưa ảnh đang chọn về chính giữa mặc định"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Căn giữa lại</span>
                  </button>
                </div>
              </div>
            )}

            {previewSlides.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {previewSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setPreviewIdx(idx)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold cursor-pointer ${
                      idx === safePreviewIdx
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}. {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Section 1: Manage Custom Images, Animated GIFs & ~5s Videos */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                1. Ảnh mới · Ảnh động GIF · Video ngắn ~5s ({draft.customSlides.length}/8)
              </h4>
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploading || draft.customSlides.length >= 8}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Đang xử lý tệp...' : 'Tải Ảnh / GIF / Video ~5s'}</span>
                </button>
              </div>
            </div>

            {/* Paste HTTPS URL */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="url"
                  value={mediaUrlInput}
                  onChange={(e) => setMediaUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddUrlMedia();
                    }
                  }}
                  placeholder="Hoặc dán link https://... (ảnh JPG/PNG, ảnh động .gif hoặc video .mp4/.webm)"
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="button"
                onClick={handleAddUrlMedia}
                disabled={!mediaUrlInput.trim() || draft.customSlides.length >= 8}
                className="min-h-[36px] px-3 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
              >
                Thêm link
              </button>
            </div>

            {/* Display mode selector when custom media exists */}
            {draft.customSlides.length > 0 && visibleDefaultSlides.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
                <span className="text-[11px] font-extrabold text-indigo-950">Chế độ trình chiếu:</span>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, displayMode: 'custom_only' }))}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    draft.displayMode === 'custom_only'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {draft.displayMode === 'custom_only' && <Check className="w-3 h-3" />}
                  <span>Chỉ hiện banner mới tải lên</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, displayMode: 'merge_default' }))}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    draft.displayMode === 'merge_default'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {draft.displayMode === 'merge_default' && <Check className="w-3 h-3" />}
                  <span>Trộn cùng ảnh mặc định còn lại</span>
                </button>
              </div>
            )}

            {/* Custom media items grid */}
            {draft.customSlides.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {draft.customSlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 flex items-center gap-2.5"
                  >
                    <div
                      onClick={() => setPreviewIdx(idx)}
                      className="w-20 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shrink-0 cursor-pointer relative"
                    >
                      {slide.mediaType === 'video' ? (
                        <video
                          src={slide.imageUrl}
                          muted
                          loop
                          autoPlay
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={slide.imageUrl}
                          alt={slide.label}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded bg-slate-950/75 text-white text-[8.5px] font-extrabold uppercase">
                        {slide.mediaType === 'video' ? 'Video' : slide.mediaType === 'gif' ? 'GIF' : 'Ảnh'}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <input
                        type="text"
                        value={slide.label}
                        maxLength={60}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((prev) => ({
                            ...prev,
                            customSlides: prev.customSlides.map((s) =>
                              s.id === slide.id ? { ...s, label: val } : s
                            )
                          }));
                        }}
                        className="w-full h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-400"
                      />
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveSlide(idx, -1)}
                          disabled={idx === 0}
                          title="Đưa lên trước"
                          className="w-6 h-6 rounded-md bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveSlide(idx, 1)}
                          disabled={idx === draft.customSlides.length - 1}
                          title="Đưa ra sau"
                          className="w-6 h-6 rounded-md bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomSlide(slide.id)}
                          title="Xóa mục này"
                          className="ml-auto px-2 h-6 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200 p-3 text-center">
                Chưa có ảnh/GIF/video tải lên. Nhấn <strong>Tải Ảnh / GIF / Video ~5s</strong> để trang trí theo dịp lễ hoặc trường học của bạn.
              </p>
            )}
          </div>

          {/* Section 2: Manage & Delete Default Banner Images */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                2. Quản lý ảnh Banner mặc định ({visibleDefaultSlides.length}/{HERO_BANNER_SLIDES.length} đang bật)
              </h4>
              <div className="flex items-center gap-1.5">
                {visibleDefaultSlides.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDeleteAllDefaultSlides}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa cả {HERO_BANNER_SLIDES.length} ảnh mặc định</span>
                  </button>
                )}
                {draft.hiddenDefaultIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRestoreAllDefaultSlides}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Bật lại cả {HERO_BANNER_SLIDES.length} ảnh</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {HERO_BANNER_SLIDES.map((slide) => {
                const isDeleted = hiddenSet.has(slide.id);
                return (
                  <div
                    key={slide.id}
                    className={`rounded-xl border p-1.5 space-y-1.5 transition ${
                      isDeleted
                        ? 'border-dashed border-slate-300 bg-slate-50 opacity-65'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div
                      className={`relative h-16 rounded-lg overflow-hidden ${
                        slide.preserveFullGraphic ? 'bg-sky-50' : 'bg-slate-900'
                      }`}
                    >
                      <img
                        src={slide.bannerImage}
                        alt={slide.shortLabel}
                        className={`w-full h-full ${
                          slide.preserveFullGraphic ? 'object-contain' : 'object-cover'
                        } ${isDeleted ? 'grayscale' : ''}`}
                      />
                      {isDeleted && (
                        <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                          <EyeOff className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1 px-0.5">
                      <span className="text-[11px] font-extrabold text-slate-800 truncate">
                        {slide.kind === 'season' ? `Mùa ${slide.shortLabel}` : slide.shortLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleDefaultSlide(slide.id)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                          isDeleted
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {isDeleted ? 'Khôi phục' : 'Xóa'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Dimensions (Width & Height) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3.5">
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
              3. Kích thước Chiều rộng, Chiều cao &amp; Hiển thị ở Footer
            </h4>

            {/* Width % */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700">Chiều rộng Banner (%)</label>
                <div className="flex items-center gap-1.5">
                  {[75, 90, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, widthPercent: preset }))}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                        draft.widthPercent === preset
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                  <input
                    type="number"
                    min={40}
                    max={100}
                    value={draft.widthPercent}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        widthPercent: Math.min(100, Math.max(40, Number(e.target.value) || 100))
                      }))
                    }
                    className="w-16 h-7 px-2 rounded-lg border border-slate-300 text-xs font-extrabold text-center tabular-nums"
                  />
                </div>
              </div>
              <input
                type="range"
                min={40}
                max={100}
                step={1}
                value={draft.widthPercent}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, widthPercent: Number(e.target.value) }))
                }
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>

            {/* Height Desktop */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5 text-blue-600" />
                  <span>Chiều cao Banner đầu trang — Máy tính (px)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[200, 280, 360, 460].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, heightDesktop: preset }))}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                        draft.heightDesktop === preset
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={140}
                    max={560}
                    value={draft.heightDesktop}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        heightDesktop: Math.min(560, Math.max(140, Number(e.target.value) || 280))
                      }))
                    }
                    className="w-16 h-7 px-2 rounded-lg border border-slate-300 text-xs font-extrabold text-center tabular-nums"
                  />
                </div>
              </div>
              <input
                type="range"
                min={140}
                max={560}
                step={4}
                value={draft.heightDesktop}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, heightDesktop: Number(e.target.value) }))
                }
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>

            {/* Height Mobile */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Chiều cao Banner đầu trang — Điện thoại (px)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[160, 232, 300].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, heightMobile: preset }))}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                        draft.heightMobile === preset
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={120}
                    max={420}
                    value={draft.heightMobile}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        heightMobile: Math.min(420, Math.max(120, Number(e.target.value) || 232))
                      }))
                    }
                    className="w-16 h-7 px-2 rounded-lg border border-slate-300 text-xs font-extrabold text-center tabular-nums"
                  />
                </div>
              </div>
              <input
                type="range"
                min={120}
                max={420}
                step={4}
                value={draft.heightMobile}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, heightMobile: Number(e.target.value) }))
                }
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            {/* Fit & Position */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-600">Kiểu hiển thị</span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, objectFit: 'auto' }))}
                    className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      draft.objectFit === 'auto'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                    title="Tự động giữ chuẩn 16:9 tràn khung 2 bên và không cắt nội dung"
                  >
                    Tràn 16:9
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, objectFit: 'cover' }))}
                    className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      draft.objectFit === 'cover'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Phủ kín
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, objectFit: 'contain' }))}
                    className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      draft.objectFit === 'contain'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Trọn khung
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-600">Căn vị trí khung</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'top', label: 'Trên' },
                      { id: 'center', label: 'Giữa' },
                      { id: 'bottom', label: 'Dưới' }
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => {
                        const targetY = pos.id === 'top' ? 0 : pos.id === 'bottom' ? 100 : 50;
                        setDraft((prev) => {
                          const nextPositions = { ...(prev.slidePositions || {}) };
                          if (activePreviewSlide) {
                            const cur = getSlidePosition(prev, activePreviewSlide.id);
                            nextPositions[activePreviewSlide.id] = {
                              ...cur,
                              posY: targetY,
                              offsetY: 0
                            };
                          }
                          return {
                            ...prev,
                            objectPosition: pos.id,
                            slidePositions: nextPositions
                          };
                        });
                      }}
                      className={`min-h-[34px] px-2 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        draft.objectPosition === pos.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Banner Settings */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-slate-800 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.showInFooter}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, showInFooter: e.target.checked }))
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                  <span>Hiển thị Banner ở chân trang (Footer) kèm thông tin ứng dụng</span>
                </label>
              </div>

              {draft.showInFooter && (
                <div className="space-y-2.5 pl-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span>Chiều cao Footer (Máy tính)</span>
                        <span className="tabular-nums text-blue-700">{draft.footerHeightDesktop}px</span>
                      </div>
                      <input
                        type="range"
                        min={100}
                        max={360}
                        step={4}
                        value={draft.footerHeightDesktop}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            footerHeightDesktop: Number(e.target.value)
                          }))
                        }
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span>Chiều cao Footer (Điện thoại)</span>
                        <span className="tabular-nums text-emerald-700">{draft.footerHeightMobile}px</span>
                      </div>
                      <input
                        type="range"
                        min={90}
                        max={260}
                        step={4}
                        value={draft.footerHeightMobile}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            footerHeightMobile: Number(e.target.value)
                          }))
                        }
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-600 block">
                      Dòng khẩu hiệu / lời chúc dịp lễ hiển thị trên Banner Footer (tùy chọn)
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={draft.footerCaption}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, footerCaption: e.target.value }))
                      }
                      placeholder="VD: Chào mừng Ngày Nhà giáo Việt Nam 20/11 · Chúc quý thầy cô sức khỏe!"
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                    />
                    <div className="flex flex-wrap gap-1">
                      {HOLIDAY_CAPTION_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, footerCaption: preset }))
                          }
                          className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-[10px] font-semibold text-slate-600 cursor-pointer"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetAllDefaults}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục tất cả mặc định</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isSaving || isUploading}
              onClick={handleSaveClick}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu cấu hình Banner'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
