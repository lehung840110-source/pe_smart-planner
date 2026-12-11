import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  HelpCircle,
  Loader2,
  MessageCircle,
  Pin,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  AdminMarketingPost,
  GeneratedCommentPairItem,
  GeneratedPinnedCommentItem,
  generateExtendedCommentsWithAI,
  postCommentToFacebookPost,
} from '../services/adminMarketingService';
import {
  COMMENT_ANGLE_META,
  CommentAngleId,
  buildSmartExtendedCommentsForPost,
} from '../data/marketingCommentTemplates';
import { DEFAULT_MARKETING_LINKS } from '../data/marketingPostLibrary';

interface MarketingExtendedCommentsPanelProps {
  posts: AdminMarketingPost[];
  initialPostId?: string | null;
  authToken?: string | null;
  hasAnyFbCredsReady: boolean;
  sessionPageId: string;
  sessionPageToken: string;
  onEnsureCloudAdminAuth: () => Promise<void>;
  onOpenConnectTab: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

interface PostedCommentLogItem {
  id: string;
  commentId: string;
  permalink: string;
  preview: string;
  postedAtMs: number;
}

export const MarketingExtendedCommentsPanel: React.FC<MarketingExtendedCommentsPanelProps> = ({
  posts,
  initialPostId,
  authToken,
  hasAnyFbCredsReady,
  sessionPageId,
  sessionPageToken,
  onEnsureCloudAdminAuth,
  onOpenConnectTab,
  onNotify,
}) => {
  const defaultSelectedPost = useMemo(() => {
    if (initialPostId) {
      const found = posts.find((p) => p.id === initialPostId);
      if (found) return found;
    }
    return posts.find((p) => p.status === 'published' && p.fbPostId) || posts[0] || null;
  }, [posts, initialPostId]);

  const [selectedPostId, setSelectedPostId] = useState<string>(defaultSelectedPost?.id || '');
  const [postTitle, setPostTitle] = useState<string>(
    defaultSelectedPost?.title || 'Chỉnh sửa giáo án trực quan – Không lo vỡ bảng'
  );
  const [postContent, setPostContent] = useState<string>(defaultSelectedPost?.fanpageContent || '');
  const [fbPostIdInput, setFbPostIdInput] = useState<string>(defaultSelectedPost?.fbPostId || '');
  const [parentCommentIdInput, setParentCommentIdInput] = useState<string>('');
  const [ctaLink, setCtaLink] = useState<string>(
    defaultSelectedPost?.attachLink || DEFAULT_MARKETING_LINKS[0] || 'https://pe-smart-planner.vercel.app/'
  );

  const [angleFilter, setAngleFilter] = useState<'all' | CommentAngleId>('all');
  const [pairs, setPairs] = useState<GeneratedCommentPairItem[]>(() =>
    buildSmartExtendedCommentsForPost(
      defaultSelectedPost?.title || 'Chỉnh sửa giáo án trực quan – Không lo vỡ bảng',
      defaultSelectedPost?.fanpageContent || '',
      defaultSelectedPost?.attachLink || 'https://pe-smart-planner.vercel.app/'
    ).map((item) => ({
      id: item.id,
      angle: item.angle,
      title: item.title,
      teacherPersona: item.teacherPersona,
      teacherQuestion: item.teacherQuestion,
      pageReply: item.pageReply,
    }))
  );
  const [pinnedComments, setPinnedComments] = useState<GeneratedPinnedCommentItem[]>(() => {
    const curated = buildSmartExtendedCommentsForPost(
      defaultSelectedPost?.title || '',
      defaultSelectedPost?.fanpageContent || '',
      defaultSelectedPost?.attachLink || 'https://pe-smart-planner.vercel.app/'
    );
    return curated
      .filter((c) => Boolean(c.pinnedFanpageComment))
      .map((c, i) => ({
        id: `pin_curated_${i}`,
        title: c.title,
        content: c.pinnedFanpageComment || '',
      }));
  });

  const [customCommentText, setCustomCommentText] = useState<string>('');
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [postingKey, setPostingKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [postedLog, setPostedLog] = useState<PostedCommentLogItem[]>([]);
  const [needsCommentPermHelp, setNeedsCommentPermHelp] = useState<boolean>(false);

  useEffect(() => {
    if (!initialPostId) return;
    const found = posts.find((p) => p.id === initialPostId);
    if (!found) return;
    setSelectedPostId(found.id);
    setPostTitle(found.title);
    setPostContent(found.fanpageContent);
    setFbPostIdInput(found.fbPostId || '');
    if (found.attachLink) setCtaLink(found.attachLink);
    const refreshed = buildSmartExtendedCommentsForPost(
      found.title,
      found.fanpageContent,
      found.attachLink || ctaLink
    );
    setPairs(
      refreshed.map((item) => ({
        id: item.id,
        angle: item.angle,
        title: item.title,
        teacherPersona: item.teacherPersona,
        teacherQuestion: item.teacherQuestion,
        pageReply: item.pageReply,
      }))
    );
    setPinnedComments(
      refreshed
        .filter((c) => Boolean(c.pinnedFanpageComment))
        .map((c, i) => ({
          id: `pin_curated_${i}`,
          title: c.title,
          content: c.pinnedFanpageComment || '',
        }))
    );
  }, [initialPostId, posts]);

  const handleSelectSavedPost = (id: string) => {
    setSelectedPostId(id);
    const found = posts.find((p) => p.id === id);
    if (!found) return;
    setPostTitle(found.title);
    setPostContent(found.fanpageContent);
    setFbPostIdInput(found.fbPostId || '');
    const nextLink = found.attachLink || ctaLink;
    if (found.attachLink) setCtaLink(found.attachLink);
    const refreshed = buildSmartExtendedCommentsForPost(found.title, found.fanpageContent, nextLink);
    setPairs(
      refreshed.map((item) => ({
        id: item.id,
        angle: item.angle,
        title: item.title,
        teacherPersona: item.teacherPersona,
        teacherQuestion: item.teacherQuestion,
        pageReply: item.pageReply,
      }))
    );
    setPinnedComments(
      refreshed
        .filter((c) => Boolean(c.pinnedFanpageComment))
        .map((c, i) => ({
          id: `pin_curated_${i}`,
          title: c.title,
          content: c.pinnedFanpageComment || '',
        }))
    );
  };

  const handleRefreshCurated = () => {
    const refreshed = buildSmartExtendedCommentsForPost(postTitle, postContent, ctaLink);
    setPairs(
      refreshed.map((item) => ({
        id: item.id,
        angle: item.angle,
        title: item.title,
        teacherPersona: item.teacherPersona,
        teacherQuestion: item.teacherQuestion,
        pageReply: item.pageReply,
      }))
    );
    setPinnedComments(
      refreshed
        .filter((c) => Boolean(c.pinnedFanpageComment))
        .map((c, i) => ({
          id: `pin_curated_${i}`,
          title: c.title,
          content: c.pinnedFanpageComment || '',
        }))
    );
    onNotify?.('info', 'Đã nạp 10 bộ câu hỏi–trả lời mở rộng sát chủ đề bài viết!');
  };

  const handleGenerateWithAI = async () => {
    if (!postTitle.trim() && !postContent.trim()) {
      onNotify?.('error', 'Hãy chọn bài viết đã đăng hoặc dán tiêu đề/nội dung bài vào ô bên trên.');
      return;
    }
    setIsGeneratingAi(true);
    try {
      await onEnsureCloudAdminAuth();
      const res = await generateExtendedCommentsWithAI(
        {
          title: postTitle.trim(),
          fanpageContent: postContent.trim(),
          attachLink: ctaLink.trim() || 'https://pe-smart-planner.vercel.app/',
        },
        authToken
      );
      if (res.pairs.length > 0) {
        setPairs(res.pairs);
      }
      if (res.pinnedComments.length > 0) {
        setPinnedComments(res.pinnedComments);
      }
      onNotify?.(
        'success',
        `AI đã tạo ${res.pairs.length} cặp bình luận Hỏi–Đáp thực tế & ${res.pinnedComments.length} bình luận ghim mở rộng bám sát đúng bài "${postTitle || 'đã đăng'}"!`
      );
    } catch {
      // Seamless fallback to curated smart-ranked Q&A library
      handleRefreshCurated();
      onNotify?.(
        'info',
        'Đã tự động nạp bộ bình luận Q&A mở rộng chuẩn giáo viên GDTC khớp chủ đề bài viết (bạn có thể chỉnh sửa trực tiếp và bấm Copy hoặc Đăng ngay)!'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleCopyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
      onNotify?.('success', `Đã sao chép ${label}! Bạn có thể dán ngay xuống phần bình luận Facebook.`);
    } catch {
      onNotify?.('error', 'Không thể sao chép tự động. Vui lòng bôi đen và copy thủ công.');
    }
  };

  const handlePostCommentDirectly = async (key: string, message: string, replyToCommentId?: string) => {
    const cleanMsg = message.trim();
    if (!cleanMsg) {
      onNotify?.('error', 'Nội dung bình luận đang trống.');
      return;
    }
    if (!hasAnyFbCredsReady) {
      onNotify?.('error', 'Chưa kết nối Fanpage Facebook. Hãy mở tab "Kết nối Fanpage (0đ)" hoặc bấm "Copy" để dán thủ công.');
      onOpenConnectTab();
      return;
    }
    const cleanPostId = fbPostIdInput.trim();
    const cleanParentId = (replyToCommentId ?? parentCommentIdInput).trim();
    if (!cleanPostId && !cleanParentId) {
      onNotify?.(
        'error',
        'Vui lòng chọn 1 bài đã đăng có Facebook Post ID (hoặc dán Post ID vào ô "ID bài viết Facebook") trước khi đăng bình luận trực tiếp.'
      );
      return;
    }

    setPostingKey(key);
    try {
      await onEnsureCloudAdminAuth();
      const res = await postCommentToFacebookPost(
        {
          fbPostId: cleanPostId,
          parentCommentId: cleanParentId || undefined,
          message: cleanMsg,
          pageId: sessionPageId.trim() || undefined,
          pageAccessToken: sessionPageToken.trim() || undefined,
        },
        authToken
      );
      setPostedLog((prev) => [
        {
          id: `${Date.now()}`,
          commentId: res.commentId,
          permalink: res.permalink,
          preview: cleanMsg.slice(0, 110),
          postedAtMs: Date.now(),
        },
        ...prev,
      ]);
      if (key === 'custom') {
        setCustomCommentText('');
      }
      setNeedsCommentPermHelp(false);
      onNotify?.(
        'success',
        `Đã đăng bình luận mở rộng thẳng xuống bài viết Facebook thành công (Comment ID: ${res.commentId})!`
      );
    } catch (err: any) {
      const msg = String(err?.message || 'Chưa đăng được bình luận lên Facebook.');
      if (/pages_manage_engagement|#200|sufficient permissions/i.test(msg)) {
        setNeedsCommentPermHelp(true);
      }
      onNotify?.('error', msg);
    } finally {
      setPostingKey(null);
    }
  };

  const visiblePairs = useMemo(() => {
    if (angleFilter === 'all') return pairs;
    return pairs.filter((p) => p.angle === angleFilter);
  }, [pairs, angleFilter]);

  const getAngleMeta = (angle: CommentAngleId) =>
    COMMENT_ANGLE_META.find((m) => m.id === angle) || COMMENT_ANGLE_META[0];

  const handleEditPairField = (id: string, field: 'teacherQuestion' | 'pageReply', value: string) => {
    setPairs((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const handleEditPinnedContent = (id: string, value: string) => {
    setPinnedComments((prev) => prev.map((p) => (p.id === id ? { ...p, content: value } : p)));
  };

  return (
    <div className="space-y-4">
      {/* Intro & Target Published Post Selector */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-rose-50/50 p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex flex-wrap items-center gap-2">
              <MessageCircle className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Bình Luận Mở Rộng Tạo Tương Tác (Hỏi–Đáp Kiểu Thầy Cô · Like · Thả Tim · Chia Sẻ)</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tạo sẵn các luồng bình luận thực tế ngay dưới bài đã đăng: giải đáp câu hỏi <strong>"Ứng dụng làm được những gì?"</strong>, xử lý nghi ngại <strong>"Có đúng như bài viết đăng không?"</strong>, và ghim bình luận mở rộng kéo tương tác tự nhiên.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGenerateWithAI}
              disabled={isGeneratingAi}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isGeneratingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{isGeneratingAi ? 'AI đang tạo bình luận...' : 'AI tạo 6 bộ Hỏi–Đáp sát bài này'}</span>
            </button>
            <button
              type="button"
              onClick={handleRefreshCurated}
              className="min-h-[38px] px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Nạp 10 mẫu Q&amp;A chuẩn</span>
            </button>
          </div>
        </div>

        {/* Target Post Context Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-indigo-100">
          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
              Chọn bài đã đăng / đã lưu trong Kho
            </label>
            <select
              value={selectedPostId}
              onChange={(e) => handleSelectSavedPost(e.target.value)}
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              <option value="">-- Nhập / dán nội dung bài thủ công --</option>
              {posts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.status === 'published' ? '✅ [Đã đăng] ' : p.status === 'scheduled' ? '⏰ [Đã hẹn] ' : '📝 '}
                  {p.title.slice(0, 62)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
              Facebook Post ID (để đăng bình luận trực tiếp)
            </label>
            <input
              type="text"
              value={fbPostIdInput}
              onChange={(e) => setFbPostIdInput(e.target.value)}
              placeholder="VD: 123456789012345_987654321098765"
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-mono text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
              Link trải nghiệm gắn trong bình luận trả lời
            </label>
            <select
              value={ctaLink}
              onChange={(e) => setCtaLink(e.target.value)}
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              {DEFAULT_MARKETING_LINKS.map((linkUrl) => (
                <option key={linkUrl} value={linkUrl}>
                  {linkUrl.replace(/^https?:\/\//, '')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
              Tiêu đề / Chủ đề bài viết cần tạo bình luận mở rộng
            </label>
            <input
              type="text"
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="VD: Chỉnh sửa giáo án trực quan – Không lo vỡ bảng"
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
              Comment ID cần trả lời lồng (tùy chọn — để trống sẽ bình luận trực tiếp dưới bài)
            </label>
            <input
              type="text"
              value={parentCommentIdInput}
              onChange={(e) => setParentCommentIdInput(e.target.value)}
              placeholder="Để trống nếu muốn đăng bình luận mới dưới bài viết"
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-mono text-slate-800"
            />
          </div>
        </div>

        <details className="text-xs">
          <summary className="cursor-pointer font-bold text-indigo-700 hover:text-indigo-900 select-none">
            Xem / dán nội dung bài đã đăng (giúp AI tạo câu hỏi thầy cô sát bài viết hơn)
          </summary>
          <textarea
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            rows={4}
            placeholder="Dán nội dung bài Facebook bạn vừa đăng vào đây rồi bấm 'AI tạo 6 bộ Hỏi–Đáp sát bài này'..."
            className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 leading-relaxed"
          />
        </details>

        {needsCommentPermHelp && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2 text-xs text-amber-950">
            <p className="font-extrabold">
              Cách mở quyền đăng bình luận tự động trên Facebook (chỉ làm 1 lần · mất 20 giây):
            </p>
            <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
              <li>
                Mở tab <strong>Trình khám phá API Đồ thị (Graph API Explorer)</strong> bạn đang mở sẵn trên trình duyệt.
              </li>
              <li>
                Ở mục <strong>Thêm quyền (Add a Permission)</strong>, chọn thêm quyền{' '}
                <code className="px-1.5 py-0.5 rounded bg-white border border-amber-300 font-mono font-bold">
                  pages_manage_engagement
                </code>
                .
              </li>
              <li>
                Bấm <strong>Generate Access Token</strong> → chọn lại đúng <strong>Fanpage</strong> ở ô <em>Người dùng hoặc Trang</em> → Copy mã mới.
              </li>
              <li>
                Bấm nút bên dưới để dán mã Token mới vào tab <strong>Fanpage · Đã kết nối</strong> là đăng bình luận 1 chạm được ngay!
              </li>
            </ol>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenConnectTab}
                className="min-h-[34px] px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Mở tab Cập nhật Token Fanpage
              </button>
              <a
                href="https://developers.facebook.com/tools/explorer/"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[34px] px-3 py-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Mở Graph API Explorer</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Section 1: Ready-to-Pin Fanpage Extended Comments */}
      {pinnedComments.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
              <Pin className="w-4 h-4 text-emerald-600" />
              <span>Bình Luận Ghim Mở Rộng Của Fanpage (Mini-FAQ + Kêu Gọi Like · Thả Tim · Chia Sẻ)</span>
            </h4>
            <span className="text-[11px] font-bold text-emerald-800">
              Có thể bấm đăng thẳng xuống bài Facebook ngay
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {pinnedComments.map((pin) => {
              const key = `pin_${pin.id}`;
              return (
                <div key={pin.id} className="rounded-xl border border-emerald-200 bg-white p-3 space-y-2 flex flex-col">
                  <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>{pin.title}</span>
                  </div>
                  <textarea
                    value={pin.content}
                    onChange={(e) => handleEditPinnedContent(pin.id, e.target.value)}
                    rows={7}
                    className="w-full flex-1 px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50/70 text-xs text-slate-800 leading-relaxed"
                  />
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyText(key, pin.content, 'bình luận ghim mở rộng')}
                      className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === key ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === key ? 'Đã copy' : 'Copy bình luận'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePostCommentDirectly(key, pin.content, '')}
                      disabled={postingKey === key}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {postingKey === key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>Đăng thẳng xuống bài FB</span>
                    </button>
                    {fbPostIdInput.trim() && /^[0-9_]{5,80}$/.test(fbPostIdInput.trim()) && (
                      <a
                        href={`https://www.facebook.com/${fbPostIdInput.trim()}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleCopyText(key, pin.content, 'bình luận ghim mở rộng')}
                        className="min-h-[34px] px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Copy &amp; Mở bài FB</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section 2: Realistic Teacher Q&A Seeding Pairs */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-blue-600" />
            <span>Bộ Câu Hỏi Kiểu Thầy Cô &amp; Lời Giải Đáp Tạo Tương Tác ({visiblePairs.length} kịch bản)</span>
          </h4>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAngleFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer border ${
                angleFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Tất cả ({pairs.length})
            </button>
            {COMMENT_ANGLE_META.map((m) => {
              const count = pairs.filter((p) => p.angle === m.id).length;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAngleFilter(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                    angleFilter === m.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {m.shortLabel} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {visiblePairs.map((item) => {
            const meta = getAngleMeta(item.angle);
            const qKey = `q_${item.id}`;
            const rKey = `r_${item.id}`;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${meta.badgeClass}`}>
                      {meta.shortLabel}
                    </span>
                    <span className="text-xs font-extrabold text-slate-900">{item.title}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{item.teacherPersona}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {/* Teacher Question Box */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-amber-900">
                        1️⃣ Bình luận đặt câu hỏi (kiểu Thầy/Cô hỏi thật)
                      </span>
                    </div>
                    <textarea
                      value={item.teacherQuestion}
                      onChange={(e) => handleEditPairField(item.id, 'teacherQuestion', e.target.value)}
                      rows={4}
                      className="w-full px-2.5 py-2 rounded-lg border border-amber-200/80 bg-white text-xs text-slate-800 leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyText(qKey, item.teacherQuestion, 'câu hỏi kiểu thầy cô')}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === qKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === qKey ? 'Đã copy câu hỏi' : 'Copy câu hỏi (dán nick cá nhân)'}</span>
                      </button>
                      {item.angle === 'engagement_poll' && (
                        <button
                          type="button"
                          onClick={() => handlePostCommentDirectly(qKey, item.teacherQuestion, '')}
                          disabled={postingKey === qKey}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          {postingKey === qKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                          <span>Đăng làm bình luận Fanpage</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Fanpage Reply Box */}
                  <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-blue-900">
                        2️⃣ Bình luận giải đáp của Fanpage (chốt tin cậy + mời Like/Tim/Share)
                      </span>
                    </div>
                    <textarea
                      value={item.pageReply}
                      onChange={(e) => handleEditPairField(item.id, 'pageReply', e.target.value)}
                      rows={4}
                      className="w-full px-2.5 py-2 rounded-lg border border-blue-200/80 bg-white text-xs text-slate-800 leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyText(rKey, item.pageReply, 'câu trả lời của Fanpage')}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === rKey ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === rKey ? 'Đã copy trả lời' : 'Copy câu trả lời'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePostCommentDirectly(rKey, item.pageReply)}
                        disabled={postingKey === rKey}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {postingKey === rKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        <span>
                          {parentCommentIdInput.trim() ? 'Trả lời lồng vào Comment ID' : 'Đăng thẳng xuống bài FB'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: Quick Custom Fanpage Comment & Posted Log */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
          Soạn nhanh &amp; Đăng thẳng bình luận Fanpage xuống bài viết
        </h4>
        <textarea
          value={customCommentText}
          onChange={(e) => setCustomCommentText(e.target.value)}
          rows={3}
          placeholder="Nhập bình luận mở rộng bất kỳ (VD: bổ sung link video hướng dẫn, giải đáp thêm câu hỏi mới của thầy cô)..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 leading-relaxed"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">
            {fbPostIdInput.trim()
              ? `Đích đăng: Bài viết ${fbPostIdInput.trim()}${parentCommentIdInput.trim() ? ` → Trả lời Comment ${parentCommentIdInput.trim()}` : ''}`
              : 'Chọn bài đã đăng ở trên hoặc dán Facebook Post ID để đăng thẳng 1 chạm.'}
          </span>
          <button
            type="button"
            onClick={() => handlePostCommentDirectly('custom', customCommentText)}
            disabled={postingKey === 'custom' || !customCommentText.trim()}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {postingKey === 'custom' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Đăng bình luận ngay</span>
          </button>
        </div>

        {postedLog.length > 0 && (
          <div className="pt-2 border-t border-slate-200 space-y-1.5">
            <p className="text-[11px] font-extrabold text-emerald-800">
              Bình luận vừa đăng thành công ({postedLog.length}):
            </p>
            {postedLog.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs"
              >
                <span className="truncate text-emerald-950">{entry.preview}…</span>
                <a
                  href={entry.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-blue-700 hover:underline font-bold flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Mở trên FB</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
