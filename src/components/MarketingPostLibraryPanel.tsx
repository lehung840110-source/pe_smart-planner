import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Hash,
  Image as ImageIcon,
  Link2,
  Maximize2,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DEFAULT_MARKETING_LINKS,
  LibraryCopyFormatMode,
  MARKETING_LIBRARY_CATEGORIES,
  MARKETING_POST_LIBRARY,
  MarketingLibraryCategoryId,
  MarketingLibraryPost,
  buildBilingualShortBody,
  formatLibraryPostForCopy,
  getDisplayLibraryFirstComment,
  getDisplayLibraryTitle,
} from '../data/marketingPostLibrary';

const POSTED_IDS_STORAGE_KEY = 'pe_smartplan_marketing_library_posted_v1';

function loadPostedIds(): string[] {
  try {
    const raw = localStorage.getItem(POSTED_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

interface MarketingPostLibraryPanelProps {
  onLoadIntoComposer: (post: MarketingLibraryPost, ctaLink: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const MarketingPostLibraryPanel: React.FC<MarketingPostLibraryPanelProps> = ({
  onLoadIntoComposer,
  onNotify,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MarketingLibraryCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unposted' | 'posted'>('all');
  const [ctaLink, setCtaLink] = useState<string>(DEFAULT_MARKETING_LINKS[0]);
  const [formatMode, setFormatMode] = useState<LibraryCopyFormatMode>('bilingual_short');
  const [includeHashtags, setIncludeHashtags] = useState<boolean>(true);
  const [includeLink, setIncludeLink] = useState<boolean>(true);
  const [postedIds, setPostedIds] = useState<string[]>(() => loadPostedIds());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    title: string;
    caption?: string;
    filename: string;
  } | null>(null);

  const postedSet = useMemo(() => new Set(postedIds), [postedIds]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: MARKETING_POST_LIBRARY.length };
    for (const item of MARKETING_POST_LIBRARY) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, []);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MARKETING_POST_LIBRARY.filter((post) => {
      if (selectedCategory !== 'all' && post.category !== selectedCategory) return false;
      if (statusFilter === 'posted' && !postedSet.has(post.id)) return false;
      if (statusFilter === 'unposted' && postedSet.has(post.id)) return false;
      if (!q) return true;
      const haystack = `${post.title} ${post.bilingualTitle || ''} ${post.angle} ${post.shortEn || ''} ${post.shortVi || ''} ${post.body} ${post.openingQuestion || ''} ${post.suggestedMedia} ${post.hashtags.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedCategory, searchQuery, statusFilter, postedSet]);

  const togglePosted = (id: string) => {
    setPostedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(POSTED_IDS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const copyText = async (key: string, text: string, successLabel: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2000);
      onNotify?.('success', successLabel);
    } catch {
      onNotify?.('error', 'Trình duyệt không cho phép sao chép tự động. Vui lòng chọn chữ và nhấn Ctrl+C.');
    }
  };

  const downloadIllustration = (url: string, filename: string, postTitle: string) => {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onNotify?.('success', `Đã tải ảnh minh họa cho bài "${postTitle}"!`);
    } catch {
      onNotify?.('error', 'Không thể tải ảnh minh họa. Vui lòng nhấp chuột phải vào ảnh và chọn Lưu hình ảnh.');
    }
  };

  const getCategoryMeta = (catId: MarketingLibraryPost['category']) =>
    MARKETING_LIBRARY_CATEGORIES.find((c) => c.id === catId) || MARKETING_LIBRARY_CATEGORIES[0];

  return (
    <div className="space-y-4">
      {/* Header & Manual Posting Toolbar */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/90 via-white to-indigo-50/60 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Thư viện Bài viết Truyền thông chuẩn phong cách SMART PLAN 2.0</span>
              <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-black">
                {MARKETING_POST_LIBRARY.length} bài mẫu
              </span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mặc định định dạng <strong>Song ngữ ngắn gọn (Tiếng Anh chính ở trên · Tiếng Việt súc tích ở dưới)</strong> ưu tiên trải nghiệm ngay, không dài dòng — bấm <strong>Sao chép 1 chạm</strong> hoặc đưa sang Trình soạn Fanpage.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
              Đã đăng: {postedIds.length}/{MARKETING_POST_LIBRARY.length}
            </span>
          </div>
        </div>

        {/* Link CTA & Copy Options */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center pt-1 border-t border-blue-100">
          <div className="lg:col-span-6 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
              <Link2 className="w-3.5 h-3.5 text-blue-600" />
              Link cuối bài:
            </span>
            <input
              type="text"
              value={ctaLink}
              onChange={(e) => setCtaLink(e.target.value)}
              placeholder="https://pe-smart-planner.vercel.app/"
              className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex items-center gap-1">
              {DEFAULT_MARKETING_LINKS.map((link) => {
                const isSelected = ctaLink.trim() === link;
                const shortHost = link.replace(/^https?:\/\//, '').replace(/\/$/, '');
                return (
                  <button
                    key={link}
                    type="button"
                    onClick={() => setCtaLink(link)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer transition ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-blue-50'
                    }`}
                  >
                    {shortHost}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center justify-start lg:justify-end gap-2.5 text-xs">
            <div className="inline-flex rounded-lg border border-blue-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setFormatMode('bilingual_short')}
                className={`px-2 py-1 rounded-md text-[11px] font-extrabold cursor-pointer transition ${
                  formatMode === 'bilingual_short'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-blue-50'
                }`}
              >
                EN → VI ngắn
              </button>
              <button
                type="button"
                onClick={() => setFormatMode('legacy_vi')}
                className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                  formatMode === 'legacy_vi'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Bản gốc VI
              </button>
            </div>
            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHashtags}
                onChange={(e) => setIncludeHashtags(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Kèm Hashtag</span>
            </label>
            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLink}
                onChange={(e) => setIncludeLink(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Kèm Link</span>
            </label>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'unposted', label: 'Chưa đăng' },
                  { id: 'posted', label: 'Đã đăng' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                    statusFilter === st.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search + Category Tabs */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative sm:w-72 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài: 5512, sơ đồ, 4K, video, trời mưa..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {MARKETING_LIBRARY_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap border cursor-pointer transition ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  {cat.shortLabel} ({categoryCounts[cat.id] || 0})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">
            Không tìm thấy bài viết mẫu khớp bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
              setStatusFilter('all');
            }}
            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer"
          >
            Xem lại toàn bộ {MARKETING_POST_LIBRARY.length} bài mẫu
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredPosts.map((post) => {
            const catMeta = getCategoryMeta(post.category);
            const isPosted = postedSet.has(post.id);
            const isExpanded = Boolean(expandedIds[post.id]);
            const displayTitle = getDisplayLibraryTitle(post, formatMode);
            const displayFirstComment = getDisplayLibraryFirstComment(post, ctaLink, formatMode);
            const previewBody =
              formatMode === 'legacy_vi' ? post.body : buildBilingualShortBody(post);
            const fullCopyText = formatLibraryPostForCopy(
              post,
              ctaLink,
              includeHashtags,
              includeLink,
              formatMode
            );
            const isCopiedFull = copiedId === `full_${post.id}`;
            const isCopiedComment = copiedId === `cmt_${post.id}`;

            return (
              <div
                key={post.id}
                className={`rounded-2xl border bg-white p-4 flex flex-col justify-between gap-3 transition shadow-2xs ${
                  isPosted ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="space-y-2.5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                        {formatMode === 'bilingual_short' && (
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold">
                            EN → VI ngắn
                          </span>
                        )}
                        {post.illustrationUrl && (
                          <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 border border-violet-200 text-[10px] font-extrabold inline-flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" />
                            Kèm ảnh minh họa
                          </span>
                        )}
                        {isPosted && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã đăng
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                        {displayTitle}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium">{post.angle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePosted(post.id)}
                      title={isPosted ? 'Bỏ đánh dấu đã đăng' : 'Đánh dấu bài này đã đăng thủ công'}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer transition ${
                        isPosted
                          ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300'
                      }`}
                    >
                      {isPosted ? '✓ Đã đăng' : 'Đánh dấu đăng'}
                    </button>
                  </div>

                  {/* Built-in Editorial Illustration (ready to download for Facebook) */}
                  {post.illustrationUrl && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <div
                        className="relative aspect-[4/3] w-full overflow-hidden group cursor-pointer bg-slate-200"
                        onClick={() =>
                          setLightboxImage({
                            url: post.illustrationUrl!,
                            title: post.title,
                            caption: post.illustrationCaption,
                            filename: `PE_SmartPlan_${post.id}.jpg`,
                          })
                        }
                      >
                        <img
                          src={post.illustrationUrl}
                          alt={post.illustrationCaption || post.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.02]"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent p-2.5 flex items-end justify-between gap-2">
                          <span className="text-[11px] font-semibold text-white/95 line-clamp-2 leading-snug">
                            {post.illustrationCaption || post.title}
                          </span>
                          <span className="shrink-0 p-1.5 rounded-lg bg-white/90 text-slate-800 shadow-sm">
                            <Maximize2 className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                      <div className="px-3 py-2 bg-white border-t border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-600 truncate">
                          Ảnh minh họa chuẩn đăng Facebook (4:3)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            downloadIllustration(
                              post.illustrationUrl!,
                              `PE_SmartPlan_${post.id}.jpg`,
                              post.title
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Tải ảnh minh họa</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Highlighted Open Question if present */}
                  {post.openingQuestion && (
                    <div className="rounded-xl bg-purple-50/80 border border-purple-200 px-3 py-2 text-xs text-purple-950">
                      <span className="font-extrabold text-purple-800">Câu hỏi gợi mở chính: </span>
                      <span>{post.openingQuestion}</span>
                    </div>
                  )}

                  {/* Article Body Preview */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
                    <div
                      className={`text-xs text-slate-800 whitespace-pre-line leading-relaxed ${
                        isExpanded ? '' : 'line-clamp-8'
                      }`}
                    >
                      {previewBody}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      className="text-[11px] font-extrabold text-blue-700 hover:underline cursor-pointer"
                    >
                      {isExpanded ? 'Thu gọn nội dung' : 'Xem đầy đủ toàn bài...'}
                    </button>

                    {includeHashtags && (
                      <div className="pt-1.5 border-t border-slate-200/80 flex items-start gap-1.5 text-[11px] text-blue-700 font-semibold">
                        <Hash className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-500" />
                        <span className="break-words">{post.hashtags.join(' ')}</span>
                      </div>
                    )}
                    {includeLink && ctaLink.trim() && (
                      <div className="text-[11px] text-slate-700">
                        <span className="font-semibold">{post.ctaText} </span>
                        <span className="text-blue-700 font-bold underline break-all">
                          {ctaLink.trim()}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Media Suggestion & Optional First Comment */}
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex items-start gap-1.5 text-slate-600 bg-amber-50/70 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-amber-900">Gợi ý ảnh/video kèm bài:</strong>{' '}
                        {post.suggestedMedia}
                      </span>
                    </div>
                    {displayFirstComment && (
                      <div className="flex items-start justify-between gap-2 text-slate-700 bg-indigo-50/60 border border-indigo-200/70 rounded-lg px-2.5 py-1.5">
                        <div className="flex items-start gap-1.5 min-w-0">
                          <MessageSquare className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                          <span className="whitespace-pre-line">
                            <strong className="text-indigo-900">Bình luận kéo tương tác:</strong>{' '}
                            {displayFirstComment}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              `cmt_${post.id}`,
                              displayFirstComment,
                              'Đã sao chép bình luận song ngữ!'
                            )
                          }
                          className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100 shrink-0 cursor-pointer"
                        >
                          {isCopiedComment ? '✓ Đã chép' : 'Chép'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `full_${post.id}`,
                        fullCopyText,
                        `Đã sao chép bài "${post.title}" — bạn có thể dán đăng thẳng lên Facebook!`
                      )
                    }
                    className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      isCopiedFull
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
                    }`}
                  >
                    {isCopiedFull ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopiedFull ? 'Đã sao chép bài!' : 'Sao chép bài đầy đủ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadIntoComposer(post, ctaLink.trim() || DEFAULT_MARKETING_LINKS[0])}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                    title="Đưa nội dung này sang Trình soạn để chỉnh sửa thêm hoặc tạo Poster / Video đi kèm"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Chỉnh sửa & Tạo Poster</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Tip Footer */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[11px] text-slate-600 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <span>
          <strong>Mẹo đăng thủ công hiệu quả:</strong> Mỗi tuần nên xen kẽ 1 bài <em>Phân tích AI & Chuyển đổi số (kèm ảnh minh họa)</em>, 1 bài <em>Tính năng / So sánh chi phí</em> và 1 bài <em>Câu hỏi gợi mở / Dự án cộng đồng</em> để trang luôn tự nhiên, sâu sắc và nhận nhiều bình luận từ đồng nghiệp GDTC.
        </span>
      </div>

      {/* Fullscreen Illustration Preview Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[10000] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-slate-900 truncate">{lightboxImage.title}</h4>
                {lightboxImage.caption && (
                  <p className="text-xs text-slate-600 truncate">{lightboxImage.caption}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadIllustration(
                      lightboxImage.url,
                      lightboxImage.filename,
                      lightboxImage.title
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải ảnh về máy</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  aria-label="Đóng xem ảnh"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-slate-900 flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.caption || lightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
