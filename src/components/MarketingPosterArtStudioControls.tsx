import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Dices,
  FolderOpen,
  Image as ImageIcon,
  ImageOff,
  Loader2,
  Palette,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  MarketingPosterConfig,
  POSTER_LAYOUT_STYLE_META,
  POSTER_THEME_META,
  PosterAspectRatio,
  PosterLayoutStyleId,
  PosterThemeId,
} from '../utils/marketingPosterRenderer';
import {
  AppLibraryImageOption,
  POSTER_ART_STYLE_LIST,
  PosterArtStyleId,
  SavedMarketingArtworkItem,
} from '../utils/marketingPosterArtLibrary';

const CREATIVE_LAYOUT_IDS: PosterLayoutStyleId[] = [
  'story_editorial',
  'positive_energy',
  'ai_edu_modern',
  'sports_impact',
  'editorial_poster',
  'warm_quote_card',
];

interface MarketingPosterArtStudioControlsProps {
  posterConfig: MarketingPosterConfig;
  onChangePosterConfig: (updater: (prev: MarketingPosterConfig) => MarketingPosterConfig) => void;
  selectedArtStyle: PosterArtStyleId;
  onSelectArtStyle: (style: PosterArtStyleId) => void;
  customArtNote: string;
  onChangeCustomArtNote: (note: string) => void;
  isGeneratingArt: boolean;
  canGenerate: boolean;
  onGenerateFreshArt: (forceNewVariation: boolean) => void;
  appLibraryImages: AppLibraryImageOption[];
  removedLibraryCount?: number;
  aiArtGallery: SavedMarketingArtworkItem[];
  onApplyLibraryImage: (url: string, label: string) => void;
  onRemoveLibraryImage?: (item: AppLibraryImageOption) => void;
  onRemoveMultipleLibraryImages?: (items: AppLibraryImageOption[]) => void;
  onRemoveLibraryImageSet?: (group: 'sgk_library' | 'hoc_lieu_ai' | 'all') => void;
  onRestoreRemovedLibraryImages?: () => void;
  onClearCurrentPosterImage?: () => void;
  onDeleteGalleryArtwork: (id: string) => void;
  onUploadCustomImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  showPosterTextEditor: boolean;
  onTogglePosterTextEditor: () => void;
}

export const MarketingPosterArtStudioControls: React.FC<MarketingPosterArtStudioControlsProps> = ({
  posterConfig,
  onChangePosterConfig,
  selectedArtStyle,
  onSelectArtStyle,
  customArtNote,
  onChangeCustomArtNote,
  isGeneratingArt,
  canGenerate,
  onGenerateFreshArt,
  appLibraryImages,
  removedLibraryCount = 0,
  aiArtGallery,
  onApplyLibraryImage,
  onRemoveLibraryImage,
  onRemoveMultipleLibraryImages,
  onRemoveLibraryImageSet,
  onRestoreRemovedLibraryImages,
  onClearCurrentPosterImage,
  onDeleteGalleryArtwork,
  onUploadCustomImage,
  showPosterTextEditor,
  onTogglePosterTextEditor,
}) => {
  const [libraryTab, setLibraryTab] = useState<'app_library' | 'ai_gallery'>('app_library');
  const [librarySearch, setLibrarySearch] = useState('');
  const [isSelectRemoveMode, setIsSelectRemoveMode] = useState(false);
  const [selectedRemoveIds, setSelectedRemoveIds] = useState<string[]>([]);
  const [pendingBulkConfirm, setPendingBulkConfirm] = useState<'sgk_library' | 'all' | null>(null);

  const sgkLibraryCount = useMemo(
    () => appLibraryImages.filter((item) => item.source === 'sgk_library').length,
    [appLibraryImages]
  );

  const filteredAppLibrary = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    if (!q) return appLibraryImages.slice(0, 36);
    return appLibraryImages
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          (item.grade && `khối ${item.grade}`.includes(q))
      )
      .slice(0, 36);
  }, [appLibraryImages, librarySearch]);

  const activeImgUrl = posterConfig.customImageDataUrl || '';

  const toggleSelectForRemove = (id: string) => {
    setSelectedRemoveIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmRemoveSelected = () => {
    if (!onRemoveMultipleLibraryImages || selectedRemoveIds.length === 0) return;
    const toRemove = appLibraryImages.filter((item) => selectedRemoveIds.includes(item.id));
    if (toRemove.length > 0) {
      onRemoveMultipleLibraryImages(toRemove);
    }
    setSelectedRemoveIds([]);
    setIsSelectRemoveMode(false);
  };

  const handleSelectAllVisible = () => {
    const visibleIds = filteredAppLibrary.map((i) => i.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedRemoveIds.includes(id));
    if (allSelected) {
      setSelectedRemoveIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedRemoveIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  return (
    <div className="space-y-3.5">
      {/* 1. Primary AI Fresh Art Generator Box */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-amber-50/70 p-3 space-y-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>AI Vẽ Minh Họa Độc Bản Cho Riêng Bài Này</span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Luôn tạo tranh minh họa hoàn toàn mới theo đúng ý tưởng bài viết — không lặp ảnh cũ, không dùng giao diện app.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onGenerateFreshArt(false)}
              disabled={isGeneratingArt || !canGenerate}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-sm transition"
            >
              {isGeneratingArt ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              <span>{isGeneratingArt ? 'AI đang sáng tác tranh mới...' : 'Vẽ Minh Họa Mới & Dựng Poster'}</span>
            </button>
            <button
              type="button"
              onClick={() => onGenerateFreshArt(true)}
              disabled={isGeneratingArt || !canGenerate}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 transition"
              title="Giữ nguyên bài viết nhưng đổi góc nhìn & ý tưởng mỹ thuật khác hoàn toàn"
            >
              <Dices className="w-3.5 h-3.5 text-amber-600" />
              <span>Vẽ Biến Thể Khác</span>
            </button>
          </div>
        </div>

        {/* 8 Creative Art Styles + Auto */}
        <div>
          <span className="block text-[11px] font-extrabold text-slate-700 mb-1.5">
            Phong cách hình minh họa (9 lựa chọn nghệ thuật sáng tạo)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {POSTER_ART_STYLE_LIST.map((style) => {
              const active = selectedArtStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onSelectArtStyle(style.id)}
                  className={`p-2 rounded-xl border text-left cursor-pointer transition ${
                    active
                      ? 'border-indigo-600 bg-white ring-2 ring-indigo-200 shadow-2xs'
                      : 'border-slate-200/90 bg-white/80 hover:border-indigo-300 hover:bg-white'
                  }`}
                  title={style.shortDesc}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                      style={{ background: style.swatch }}
                    />
                    <span className="text-[11px] font-extrabold text-slate-900 truncate">
                      {style.shortLabel}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight mt-0.5 line-clamp-1">
                    {style.shortDesc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Custom Art Prompt Nudge */}
        <input
          type="text"
          value={customArtNote}
          onChange={(e) => onChangeCustomArtNote(e.target.value)}
          placeholder="Gợi ý thêm cho AI vẽ tranh (tuỳ chọn) — VD: chiếc cân ánh sáng so sánh chi phí, sân tập bình minh rực rỡ..."
          className="w-full px-3 py-1.5 rounded-xl border border-indigo-200/80 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
      </div>

      {/* 2. Agency-Grade Poster Layout Templates (6 Creative Layouts — NO boring app UI table!) */}
      <div>
        <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1 mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          Bố cục thiết kế Poster chuyên nghiệp (6 mẫu tạp chí &amp; sáng tạo)
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {CREATIVE_LAYOUT_IDS.map((sid) => {
            const meta = POSTER_LAYOUT_STYLE_META[sid];
            const active = posterConfig.layoutStyle === sid;
            return (
              <button
                key={sid}
                type="button"
                onClick={() =>
                  onChangePosterConfig((prev) => ({
                    ...prev,
                    layoutStyle: sid,
                    theme: meta.defaultTheme,
                  }))
                }
                className={`p-2 rounded-xl border text-left cursor-pointer transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="text-[11px] font-extrabold leading-tight truncate">{meta.label}</div>
                <div className="text-[10px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                  {meta.shortDesc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Real Image Picker from App Library & AI Drawn Gallery + Admin Removal Moderation */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-0.5">
            <button
              type="button"
              onClick={() => {
                setLibraryTab('app_library');
                setPendingBulkConfirm(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                libraryTab === 'app_library'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Kho Ảnh Thư Viện ({appLibraryImages.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLibraryTab('ai_gallery');
                setIsSelectRemoveMode(false);
                setSelectedRemoveIds([]);
                setPendingBulkConfirm(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                libraryTab === 'ai_gallery'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Tranh AI Đã Vẽ ({aiArtGallery.length})</span>
            </button>
          </div>

          {libraryTab === 'app_library' && appLibraryImages.length > 0 && (
            <div className="relative flex-1 min-w-[150px] max-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Tìm ảnh thư viện..."
                className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-300"
              />
            </div>
          )}
        </div>

        {/* Admin Moderation Bar for Kho Ảnh Thư Viện */}
        {libraryTab === 'app_library' && (onRemoveLibraryImage || onRemoveLibraryImageSet || removedLibraryCount > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl bg-white border border-slate-200/90 px-2.5 py-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {appLibraryImages.length > 0 && onRemoveMultipleLibraryImages && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSelectRemoveMode((v) => !v);
                    setSelectedRemoveIds([]);
                    setPendingBulkConfirm(null);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer transition ${
                    isSelectRemoveMode
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>{isSelectRemoveMode ? 'Đang chọn để gỡ' : 'Chọn nhiều để gỡ'}</span>
                </button>
              )}

              {isSelectRemoveMode && filteredAppLibrary.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleSelectAllVisible}
                    className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Chọn tất cả ({filteredAppLibrary.length})
                  </button>
                  <button
                    type="button"
                    disabled={selectedRemoveIds.length === 0}
                    onClick={handleConfirmRemoveSelected}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Gỡ {selectedRemoveIds.length} ảnh đã chọn</span>
                  </button>
                </>
              )}

              {!isSelectRemoveMode && onRemoveLibraryImageSet && sgkLibraryCount > 0 && (
                <button
                  type="button"
                  onClick={() => setPendingBulkConfirm('sgk_library')}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center gap-1 cursor-pointer transition"
                  title="Gỡ toàn bộ bộ ảnh sơ đồ SGK không phù hợp khỏi Kho Ảnh Đăng Bài (không xóa ảnh gốc trong giáo án)"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Gỡ bộ ảnh SGK ({sgkLibraryCount})</span>
                </button>
              )}

              {!isSelectRemoveMode && onRemoveLibraryImageSet && appLibraryImages.length > 0 && appLibraryImages.length !== sgkLibraryCount && (
                <button
                  type="button"
                  onClick={() => setPendingBulkConfirm('all')}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1 cursor-pointer transition"
                  title="Gỡ toàn bộ ảnh đang có khỏi Kho Ảnh Đăng Bài"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Gỡ tất cả ({appLibraryImages.length})</span>
                </button>
              )}
            </div>

            {removedLibraryCount > 0 && onRestoreRemovedLibraryImages && (
              <button
                type="button"
                onClick={() => {
                  setPendingBulkConfirm(null);
                  onRestoreRemovedLibraryImages();
                }}
                className="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer transition"
                title="Khôi phục lại các ảnh đã gỡ khỏi Kho Ảnh Bài Đăng"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Khôi phục ({removedLibraryCount} đã gỡ)</span>
              </button>
            )}
          </div>
        )}

        {/* Inline Bulk Removal Confirmation Bar */}
        {libraryTab === 'app_library' && pendingBulkConfirm && onRemoveLibraryImageSet && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-rose-900">
              {pendingBulkConfirm === 'sgk_library'
                ? `Xác nhận gỡ toàn bộ bộ ảnh SGK (${sgkLibraryCount} ảnh) khỏi Kho Ảnh Bài Đăng? Ảnh gốc trong giáo án vẫn được giữ nguyên.`
                : `Xác nhận gỡ toàn bộ ${appLibraryImages.length} ảnh khỏi Kho Ảnh Bài Đăng? Bạn có thể khôi phục bất cứ lúc nào.`}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onRemoveLibraryImageSet(pendingBulkConfirm);
                  setPendingBulkConfirm(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer"
              >
                Xác nhận gỡ
              </button>
              <button
                type="button"
                onClick={() => setPendingBulkConfirm(null)}
                className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {libraryTab === 'app_library' ? (
          filteredAppLibrary.length > 0 ? (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[195px] overflow-y-auto pr-0.5">
              {filteredAppLibrary.map((img) => {
                const isSelected = activeImgUrl === img.imageUrl;
                const isMarkedRemove = selectedRemoveIds.includes(img.id);
                return (
                  <div
                    key={img.id}
                    className={`group relative rounded-xl overflow-hidden border bg-white transition ${
                      isSelectRemoveMode && isMarkedRemove
                        ? 'border-rose-600 ring-2 ring-rose-200'
                        : isSelected
                          ? 'border-emerald-600 ring-2 ring-emerald-200'
                          : 'border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isSelectRemoveMode) {
                          toggleSelectForRemove(img.id);
                        } else {
                          onApplyLibraryImage(img.imageUrl, img.title);
                        }
                      }}
                      className="w-full text-left cursor-pointer block"
                      title={`${img.title} (${img.subtitle})`}
                    >
                      <div className="aspect-square w-full overflow-hidden bg-slate-100">
                        <img
                          src={img.imageUrl}
                          alt={img.title}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition-transform ${
                            isSelectRemoveMode && isMarkedRemove ? 'opacity-65 scale-95' : 'group-hover:scale-105'
                          }`}
                        />
                      </div>
                      <div className="px-1 py-0.5 text-[9.5px] font-bold text-slate-700 truncate">
                        {img.title}
                      </div>
                    </button>

                    {isSelectRemoveMode ? (
                      <button
                        type="button"
                        onClick={() => toggleSelectForRemove(img.id)}
                        className={`absolute top-1 left-1 w-5 h-5 rounded-md flex items-center justify-center shadow cursor-pointer transition ${
                          isMarkedRemove
                            ? 'bg-rose-600 text-white'
                            : 'bg-white/90 text-slate-600 border border-slate-300'
                        }`}
                        title={isMarkedRemove ? 'Bỏ chọn' : 'Chọn gỡ ảnh này'}
                      >
                        {isMarkedRemove ? <Check className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                      </button>
                    ) : (
                      <>
                        {isSelected && (
                          <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow pointer-events-none">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                        {onRemoveLibraryImage && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveLibraryImage(img);
                            }}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white flex items-center justify-center shadow transition cursor-pointer"
                            title="Gỡ ảnh không phù hợp khỏi Kho Ảnh Bài Đăng"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-3 text-center text-[11px] text-slate-600">
              {appLibraryImages.length === 0
                ? removedLibraryCount > 0
                  ? `Đã gỡ ${removedLibraryCount} ảnh không phù hợp khỏi Kho Ảnh Bài Đăng. Bạn có thể bấm "Vẽ Minh Họa Mới & Dựng Poster", "Tải ảnh riêng từ máy" hoặc bấm "Khôi phục" ở trên.`
                  : 'Thư viện Học liệu & SGK hiện chưa có ảnh lưu cục bộ — bạn có thể bấm "Vẽ Minh Họa Mới & Dựng Poster" phía trên để AI sáng tác ảnh độc bản ngay.'
                : 'Không tìm thấy ảnh khớp từ khóa trong thư viện.'}
            </div>
          )
        ) : aiArtGallery.length > 0 ? (
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[190px] overflow-y-auto pr-0.5">
            {aiArtGallery.map((art) => {
              const isSelected = activeImgUrl === art.imageDataUrl;
              return (
                <div
                  key={art.id}
                  className={`group relative rounded-xl overflow-hidden border bg-white transition ${
                    isSelected
                      ? 'border-indigo-600 ring-2 ring-indigo-200'
                      : 'border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onApplyLibraryImage(art.imageDataUrl, `${art.artStyleLabel} · ${art.title}`)}
                    className="w-full text-left cursor-pointer block"
                    title={`${art.artStyleLabel}: ${art.artConceptVi || art.title}`}
                  >
                    <div className="aspect-square w-full overflow-hidden bg-slate-100">
                      <img
                        src={art.imageDataUrl}
                        alt={art.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="px-1 py-0.5 text-[9.5px] font-bold text-slate-700 truncate">
                      {art.artStyleLabel}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteGalleryArtwork(art.id)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white flex items-center justify-center shadow transition cursor-pointer"
                    title="Xóa khỏi lịch sử tranh AI"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-indigo-200 bg-white px-3 py-3 text-center text-[11px] text-slate-600">
            Chưa có tranh AI nào trong kho. Bấm <strong>Vẽ Minh Họa Mới &amp; Dựng Poster</strong> ở trên — mỗi tác phẩm mới sẽ tự lưu tại đây.
          </div>
        )}
      </div>

      {/* 4. Theme Swatches & Aspect Ratio */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
        <div className="sm:col-span-7">
          <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1 mb-1.5">
            <Palette className="w-3.5 h-3.5 text-indigo-600" />
            Tông màu Poster
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {(Object.keys(POSTER_THEME_META) as PosterThemeId[]).map((tid) => {
              const meta = POSTER_THEME_META[tid];
              const active = posterConfig.theme === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => onChangePosterConfig((prev) => ({ ...prev, theme: tid }))}
                  className={`min-h-[32px] px-2 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                    style={{ background: meta.swatch }}
                  />
                  <span className="truncate">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="sm:col-span-5">
          <span className="block text-[11px] font-extrabold text-slate-700 mb-1.5">
            Tỷ lệ khung chuẩn Facebook
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: '4:5', label: '4:5 Dọc' },
                { id: '1:1', label: '1:1 Vuông' },
                { id: '16:9', label: '16:9 Ngang' },
              ] as { id: PosterAspectRatio; label: string }[]
            ).map((ar) => (
              <button
                key={ar.id}
                type="button"
                onClick={() => onChangePosterConfig((prev) => ({ ...prev, aspectRatio: ar.id }))}
                className={`min-h-[34px] rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                  posterConfig.aspectRatio === ar.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {ar.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Secondary Actions: Upload Own Photo + Remove Current Poster Image + Edit Poster Typography */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <label className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>Tải ảnh riêng từ máy</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={onUploadCustomImage}
            className="hidden"
          />
        </label>

        {Boolean(activeImgUrl) && onClearCurrentPosterImage && (
          <button
            type="button"
            onClick={onClearCurrentPosterImage}
            className="min-h-[34px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <ImageOff className="w-3.5 h-3.5" />
            <span>Gỡ ảnh khỏi Poster</span>
          </button>
        )}

        <button
          type="button"
          onClick={onTogglePosterTextEditor}
          className="min-h-[34px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>{showPosterTextEditor ? 'Thu gọn chữ Poster' : 'Sửa chữ trên Poster'}</span>
        </button>
      </div>
    </div>
  );
};
