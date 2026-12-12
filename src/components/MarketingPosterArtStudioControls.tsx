import React, { useMemo, useState } from 'react';
import {
  Check,
  Dices,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Palette,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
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
  aiArtGallery: SavedMarketingArtworkItem[];
  onApplyLibraryImage: (url: string, label: string) => void;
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
  aiArtGallery,
  onApplyLibraryImage,
  onDeleteGalleryArtwork,
  onUploadCustomImage,
  showPosterTextEditor,
  onTogglePosterTextEditor,
}) => {
  const [libraryTab, setLibraryTab] = useState<'app_library' | 'ai_gallery'>('app_library');
  const [librarySearch, setLibrarySearch] = useState('');

  const filteredAppLibrary = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    if (!q) return appLibraryImages.slice(0, 24);
    return appLibraryImages
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          (item.grade && `khối ${item.grade}`.includes(q))
      )
      .slice(0, 24);
  }, [appLibraryImages, librarySearch]);

  const activeImgUrl = posterConfig.customImageDataUrl || '';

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

      {/* 3. Real Image Picker from App Library & AI Drawn Gallery */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-0.5">
            <button
              type="button"
              onClick={() => setLibraryTab('app_library')}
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
              onClick={() => setLibraryTab('ai_gallery')}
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
            <div className="relative flex-1 min-w-[160px] max-w-[240px]">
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

        {libraryTab === 'app_library' ? (
          filteredAppLibrary.length > 0 ? (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[190px] overflow-y-auto pr-0.5">
              {filteredAppLibrary.map((img) => {
                const isSelected = activeImgUrl === img.imageUrl;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => onApplyLibraryImage(img.imageUrl, img.title)}
                    className={`group relative rounded-xl overflow-hidden border text-left cursor-pointer transition bg-white ${
                      isSelected
                        ? 'border-emerald-600 ring-2 ring-emerald-200'
                        : 'border-slate-200 hover:border-emerald-400'
                    }`}
                    title={`${img.title} (${img.subtitle})`}
                  >
                    <div className="aspect-square w-full overflow-hidden bg-slate-100">
                      <img
                        src={img.imageUrl}
                        alt={img.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    {isSelected && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                    <div className="px-1 py-0.5 text-[9.5px] font-bold text-slate-700 truncate">
                      {img.title}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-3 text-center text-[11px] text-slate-600">
              {appLibraryImages.length === 0
                ? 'Thư viện Học liệu & SGK hiện chưa có ảnh lưu cục bộ — bạn có thể bấm "Vẽ Minh Họa Mới & Dựng Poster" phía trên để AI sáng tác ảnh độc bản ngay.'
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
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/70 hover:bg-rose-600 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition cursor-pointer"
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

      {/* 5. Secondary Actions: Upload Own Photo + Edit Poster Typography */}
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
