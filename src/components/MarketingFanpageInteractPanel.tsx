import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Link2,
  Loader2,
  MessageCircle,
  Radio,
  RefreshCw,
  Send,
  Sparkles,
  ThumbsUp,
  UserCheck,
  Wand2,
} from 'lucide-react';
import {
  FanpageCommentItem,
  FanpageFeedPost,
  FanpageReplySuggestion,
  VerifiedFacebookPage,
  fetchFanpageFeedAndComments,
  interactWithFanpageObject,
  suggestFanpageRepliesWithAI,
} from '../services/adminMarketingService';

interface MarketingFanpageInteractPanelProps {
  authToken?: string | null;
  hasAnyFbCredsReady: boolean;
  sessionPageId: string;
  sessionPageToken: string;
  verifiedPage: VerifiedFacebookPage | null;
  onEnsureCloudAdminAuth: () => Promise<void>;
  onOpenConnectTab: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
  onUnansweredCountChange?: (count: number) => void;
}

type FeedFilterMode = 'all' | 'unanswered' | 'visitor_posts' | 'new_only';

const SEEN_IDS_STORAGE_KEY = 'pe_smartplan_fanpage_seen_ids_v1';
const AUTO_POLL_INTERVAL_MS = 120_000; // 2 minutes polite interval

const QUICK_MANUAL_REPLIES = [
  'Cảm ơn thầy/cô nhiều ạ! Chúc thầy/cô tuần mới lên sân thật nhiều năng lượng và niềm vui cùng học trò nhé!',
  'Dạ vâng, rất đồng cảm với chia sẻ của thầy/cô ạ. Trường thầy/cô hiện đang dạy khối lớp nào vậy ạ?',
  'Cảm ơn thầy/cô đã quan tâm và tương tác cùng Fanpage ạ! Có nội dung chuyên môn nào cần trao đổi thêm thầy/cô cứ nhắn bên dưới nhé.',
];

function loadSeenIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_IDS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map((s) => String(s)).slice(-400));
  } catch {
    return new Set();
  }
}

function saveSeenIds(ids: Set<string>): void {
  try {
    localStorage.setItem(SEEN_IDS_STORAGE_KEY, JSON.stringify(Array.from(ids).slice(-400)));
  } catch {}
}

function formatFbTimeVi(iso?: string): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  try {
    return new Date(ts).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export const MarketingFanpageInteractPanel: React.FC<MarketingFanpageInteractPanelProps> = ({
  authToken,
  hasAnyFbCredsReady,
  sessionPageId,
  sessionPageToken,
  verifiedPage,
  onEnsureCloudAdminAuth,
  onOpenConnectTab,
  onNotify,
  onUnansweredCountChange,
}) => {
  const [posts, setPosts] = useState<FanpageFeedPost[]>([]);
  const [livePage, setLivePage] = useState<VerifiedFacebookPage | null>(verifiedPage);
  const [scannedAtMs, setScannedAtMs] = useState<number>(0);
  const [permissionHint, setPermissionHint] = useState<string>('');
  const [loadError, setLoadError] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [postLimit, setPostLimit] = useState<number>(12);
  const [filterMode, setFilterMode] = useState<FeedFilterMode>('all');
  const [autoScanEnabled, setAutoScanEnabled] = useState<boolean>(false);
  const [includeSoftMention, setIncludeSoftMention] = useState<boolean>(false);

  // Track newly discovered posts/comments compared to previous scan
  const [newlyDetectedIds, setNewlyDetectedIds] = useState<Set<string>>(() => new Set());
  const seenIdsRef = useRef<Set<string>>(loadSeenIds());
  const hasScannedOnceRef = useRef<boolean>(false);

  // Per-object interaction UI state (keyed by postId or commentId)
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [busyLikeIds, setBusyLikeIds] = useState<Record<string, boolean>>({});
  const [openComposerIds, setOpenComposerIds] = useState<Record<string, boolean>>({});
  const [draftTexts, setDraftTexts] = useState<Record<string, string>>({});
  const [sendingReplyIds, setSendingReplyIds] = useState<Record<string, boolean>>({});
  const [aiLoadingIds, setAiLoadingIds] = useState<Record<string, boolean>>({});
  const [aiSuggestionsById, setAiSuggestionsById] = useState<Record<string, FanpageReplySuggestion[]>>({});
  const [isBatchLiking, setIsBatchLiking] = useState<boolean>(false);
  const batchCancelRef = useRef<boolean>(false);

  useEffect(() => {
    if (verifiedPage && !livePage) {
      setLivePage(verifiedPage);
    }
  }, [verifiedPage, livePage]);

  const summary = useMemo(() => {
    let visitorPostsCount = 0;
    let totalComments = 0;
    let unansweredCommentsCount = 0;
    let unlikedVisitorCommentsCount = 0;

    for (const post of posts) {
      if (post.isFromVisitor) visitorPostsCount += 1;
      for (const c of post.comments) {
        if (!c.isFromPage) {
          totalComments += 1;
          if (!c.alreadyRepliedByPage) unansweredCommentsCount += 1;
          if (!c.userLikes) unlikedVisitorCommentsCount += 1;
        }
      }
    }

    return {
      totalPosts: posts.length,
      visitorPostsCount,
      totalComments,
      unansweredCommentsCount,
      unlikedVisitorCommentsCount,
    };
  }, [posts]);

  useEffect(() => {
    onUnansweredCountChange?.(summary.unansweredCommentsCount);
  }, [summary.unansweredCommentsCount, onUnansweredCountChange]);

  const handleScanFanpage = useCallback(
    async (silent = false) => {
      if (!hasAnyFbCredsReady) {
        setLoadError('Chưa kết nối Fanpage. Vui lòng thiết lập mã Page Access Token ở tab "Kết Nối Fanpage" trước.');
        return;
      }
      setIsScanning(true);
      setLoadError('');
      try {
        await onEnsureCloudAdminAuth();
        const data = await fetchFanpageFeedAndComments(
          {
            pageId: sessionPageId.trim() || undefined,
            pageAccessToken: sessionPageToken.trim() || undefined,
            limit: postLimit,
          },
          authToken
        );

        setLivePage(data.page);
        setScannedAtMs(data.scannedAtMs);
        setPermissionHint(data.permissionHint || '');
        setPosts(data.posts);

        // Detect newly appeared posts & visitor comments
        const currentIds: string[] = [];
        for (const p of data.posts) {
          currentIds.push(p.id);
          for (const c of p.comments) {
            if (!c.isFromPage) currentIds.push(c.id);
          }
        }

        const prevSeen = seenIdsRef.current;
        const freshIds = new Set<string>();
        if (prevSeen.size > 0) {
          for (const id of currentIds) {
            if (!prevSeen.has(id)) freshIds.add(id);
          }
        }

        if (freshIds.size > 0) {
          setNewlyDetectedIds((prev) => new Set([...Array.from(prev), ...Array.from(freshIds)]));
          if (silent) {
            onNotify(
              'info',
              `Phát hiện ${freshIds.size} bài đăng / bình luận mới trên Fanpage "${data.page.name}"!`
            );
          }
        }

        const mergedSeen = new Set([...Array.from(prevSeen), ...currentIds]);
        seenIdsRef.current = mergedSeen;
        saveSeenIds(mergedSeen);
        hasScannedOnceRef.current = true;

        if (!silent) {
          onNotify(
            'success',
            `Đã quét ${data.posts.length} bài đăng trên "${data.page.name}" (${data.summary.unansweredCommentsCount} bình luận chưa trả lời).`
          );
        }
      } catch (err: any) {
        const msg = err?.message || 'Không thể đọc bài đăng từ Fanpage.';
        setLoadError(msg);
        if (!silent) {
          onNotify('error', msg);
        }
      } finally {
        setIsScanning(false);
      }
    },
    [
      authToken,
      hasAnyFbCredsReady,
      onEnsureCloudAdminAuth,
      onNotify,
      postLimit,
      sessionPageId,
      sessionPageToken,
    ]
  );

  // Auto-scan once on initial open if Fanpage credentials are ready
  useEffect(() => {
    if (hasAnyFbCredsReady && !hasScannedOnceRef.current && !isScanning) {
      void handleScanFanpage(true);
    }
  }, [hasAnyFbCredsReady, handleScanFanpage, isScanning]);

  // Periodic polling while user enables Auto-Scan
  useEffect(() => {
    if (!autoScanEnabled || !hasAnyFbCredsReady) return;
    const timer = window.setInterval(() => {
      void handleScanFanpage(true);
    }, AUTO_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [autoScanEnabled, hasAnyFbCredsReady, handleScanFanpage]);

  useEffect(() => {
    return () => {
      batchCancelRef.current = true;
    };
  }, []);

  const handleToggleLikePost = async (post: FanpageFeedPost) => {
    if (busyLikeIds[post.id]) return;
    const currentlyLiked = Boolean(likedPostIds[post.id]);
    const action = currentlyLiked ? 'unlike' : 'like';
    setBusyLikeIds((prev) => ({ ...prev, [post.id]: true }));
    try {
      await onEnsureCloudAdminAuth();
      await interactWithFanpageObject(
        {
          objectId: post.id,
          action,
          pageId: sessionPageId.trim() || undefined,
          pageAccessToken: sessionPageToken.trim() || undefined,
        },
        authToken
      );
      setLikedPostIds((prev) => ({ ...prev, [post.id]: !currentlyLiked }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, likesCount: Math.max(0, p.likesCount + (currentlyLiked ? -1 : 1)) }
            : p
        )
      );
      onNotify('success', currentlyLiked ? 'Đã bỏ thích bài viết trên Fanpage.' : 'Đã bấm Thích bài viết trực tiếp trên Fanpage!');
    } catch (err: any) {
      onNotify('error', err?.message || 'Không thể bấm Thích bài viết.');
    } finally {
      setBusyLikeIds((prev) => ({ ...prev, [post.id]: false }));
    }
  };

  const handleToggleLikeComment = async (postId: string, comment: FanpageCommentItem) => {
    if (busyLikeIds[comment.id]) return;
    const currentlyLiked = Boolean(comment.userLikes);
    const action = currentlyLiked ? 'unlike' : 'like';
    setBusyLikeIds((prev) => ({ ...prev, [comment.id]: true }));
    try {
      await onEnsureCloudAdminAuth();
      await interactWithFanpageObject(
        {
          objectId: comment.id,
          action,
          pageId: sessionPageId.trim() || undefined,
          pageAccessToken: sessionPageToken.trim() || undefined,
        },
        authToken
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id !== postId
            ? p
            : {
                ...p,
                comments: p.comments.map((c) =>
                  c.id !== comment.id
                    ? c
                    : {
                        ...c,
                        userLikes: !currentlyLiked,
                        likesCount: Math.max(0, c.likesCount + (currentlyLiked ? -1 : 1)),
                      }
                ),
              }
        )
      );
      onNotify(
        'success',
        currentlyLiked ? 'Đã bỏ thích bình luận.' : `Đã bấm Thích bình luận của ${comment.authorName}!`
      );
    } catch (err: any) {
      onNotify('error', err?.message || 'Không thể bấm Thích bình luận.');
    } finally {
      setBusyLikeIds((prev) => ({ ...prev, [comment.id]: false }));
    }
  };

  const handleBatchLikeUnlikedComments = async () => {
    const targets: Array<{ postId: string; comment: FanpageCommentItem }> = [];
    for (const p of posts) {
      for (const c of p.comments) {
        if (!c.isFromPage && !c.userLikes) {
          targets.push({ postId: p.id, comment: c });
        }
      }
    }
    if (targets.length === 0) {
      onNotify('info', 'Tất cả bình luận giáo viên hiển thị đều đã được Thích.');
      return;
    }

    batchCancelRef.current = false;
    setIsBatchLiking(true);
    let likedCount = 0;

    try {
      await onEnsureCloudAdminAuth();
      for (const item of targets.slice(0, 15)) {
        if (batchCancelRef.current) break;
        await interactWithFanpageObject(
          {
            objectId: item.comment.id,
            action: 'like',
            pageId: sessionPageId.trim() || undefined,
            pageAccessToken: sessionPageToken.trim() || undefined,
          },
          authToken
        );
        likedCount += 1;
        setPosts((prev) =>
          prev.map((p) =>
            p.id !== item.postId
              ? p
              : {
                  ...p,
                  comments: p.comments.map((c) =>
                    c.id !== item.comment.id
                      ? c
                      : { ...c, userLikes: true, likesCount: c.likesCount + 1 }
                  ),
                }
          )
        );
        // Natural human-like pacing (1.2s between likes)
        await new Promise((r) => window.setTimeout(r, 1200));
      }
      onNotify('success', `Đã tự nhiên bấm Thích ${likedCount} bình luận mới trên Fanpage!`);
    } catch (err: any) {
      onNotify(
        'error',
        `Đã thích ${likedCount} bình luận, dừng do lỗi: ${err?.message || 'Không gửi được lên Facebook'}`
      );
    } finally {
      setIsBatchLiking(false);
    }
  };

  const handleRequestAiSuggestions = async (params: {
    targetId: string;
    mode: 'reply_comment' | 'comment_post';
    postText: string;
    commentText?: string;
    authorName: string;
  }) => {
    setAiLoadingIds((prev) => ({ ...prev, [params.targetId]: true }));
    setOpenComposerIds((prev) => ({ ...prev, [params.targetId]: true }));
    try {
      await onEnsureCloudAdminAuth();
      const suggestions = await suggestFanpageRepliesWithAI(
        {
          mode: params.mode,
          postText: params.postText,
          commentText: params.commentText,
          authorName: params.authorName,
          pageName: livePage?.name || verifiedPage?.name || 'Fanpage Giáo dục thể chất',
          includeSoftMention,
        },
        authToken
      );
      setAiSuggestionsById((prev) => ({ ...prev, [params.targetId]: suggestions }));
      if (suggestions[0]?.text && !draftTexts[params.targetId]?.trim()) {
        setDraftTexts((prev) => ({ ...prev, [params.targetId]: suggestions[0].text }));
      }
    } catch (err: any) {
      onNotify('error', err?.message || 'Không thể tạo gợi ý trả lời bằng AI.');
    } finally {
      setAiLoadingIds((prev) => ({ ...prev, [params.targetId]: false }));
    }
  };

  const handleSendCommentOrReply = async (params: {
    targetId: string;
    postId: string;
    isReplyToComment: boolean;
    authorLabel: string;
  }) => {
    const message = (draftTexts[params.targetId] || '').trim();
    if (!message) {
      onNotify('error', 'Vui lòng nhập hoặc chọn một câu trả lời trước khi gửi.');
      return;
    }

    setSendingReplyIds((prev) => ({ ...prev, [params.targetId]: true }));
    try {
      await onEnsureCloudAdminAuth();
      const res = await interactWithFanpageObject(
        {
          objectId: params.targetId,
          action: 'comment',
          message,
          pageId: sessionPageId.trim() || undefined,
          pageAccessToken: sessionPageToken.trim() || undefined,
        },
        authToken
      );

      const pageName = livePage?.name || verifiedPage?.name || 'Fanpage của bạn';
      const nowIso = new Date().toISOString();

      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== params.postId) return p;
          if (params.isReplyToComment) {
            return {
              ...p,
              comments: p.comments.map((c) =>
                c.id !== params.targetId
                  ? c
                  : {
                      ...c,
                      alreadyRepliedByPage: true,
                      pageReplies: [
                        ...c.pageReplies,
                        {
                          id: res.commentId || `local_${Date.now()}`,
                          message,
                          createdTime: nowIso,
                          authorName: pageName,
                          isFromPage: true,
                        },
                      ],
                    }
              ),
            };
          }
          return {
            ...p,
            commentsCount: p.commentsCount + 1,
            comments: [
              {
                id: res.commentId || `local_${Date.now()}`,
                postId: p.id,
                message,
                createdTime: nowIso,
                authorId: livePage?.id || '',
                authorName: pageName,
                isFromPage: true,
                likesCount: 0,
                userLikes: false,
                alreadyRepliedByPage: false,
                pageReplies: [],
              },
              ...p.comments,
            ],
          };
        })
      );

      setDraftTexts((prev) => ({ ...prev, [params.targetId]: '' }));
      setOpenComposerIds((prev) => ({ ...prev, [params.targetId]: false }));
      setNewlyDetectedIds((prev) => {
        const next = new Set(prev);
        next.delete(params.targetId);
        return next;
      });
      onNotify(
        'success',
        params.isReplyToComment
          ? `Đã gửi trả lời trực tiếp tới bình luận của ${params.authorLabel} trên Fanpage!`
          : 'Đã đăng bình luận trực tiếp lên bài viết trên Fanpage!'
      );
    } catch (err: any) {
      onNotify('error', err?.message || 'Không thể gửi bình luận lên Fanpage.');
    } finally {
      setSendingReplyIds((prev) => ({ ...prev, [params.targetId]: false }));
    }
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (filterMode === 'unanswered') {
        return post.comments.some((c) => !c.isFromPage && !c.alreadyRepliedByPage);
      }
      if (filterMode === 'visitor_posts') {
        return post.isFromVisitor;
      }
      if (filterMode === 'new_only') {
        return (
          newlyDetectedIds.has(post.id) ||
          post.comments.some((c) => !c.isFromPage && newlyDetectedIds.has(c.id))
        );
      }
      return true;
    });
  }, [posts, filterMode, newlyDetectedIds]);

  const activePageName = livePage?.name || verifiedPage?.name || 'Fanpage của bạn';

  return (
    <div className="space-y-4">
      {/* Top Banner & Scanner Controls */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50/70 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-black">
                <Radio className="w-3.5 h-3.5" />
                FANPAGE CHÍNH CHỦ · GRAPH API
              </span>
              {livePage && (
                <span className="text-sm font-black text-slate-900">{activePageName}</span>
              )}
              {livePage?.followersCount !== null && livePage?.followersCount !== undefined && (
                <span className="text-xs font-semibold text-slate-600">
                  ({livePage.followersCount.toLocaleString('vi-VN')} người theo dõi)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Đọc trực tiếp bài viết và bình luận trên chính Fanpage của bạn, phát hiện bình luận mới của giáo viên chưa được trả lời, bấm <strong>Thích</strong> hoặc để <strong>AI gợi ý phản hồi tự nhiên</strong> rồi duyệt gửi ngay lên Facebook như thao tác thủ công.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={postLimit}
              onChange={(e) => setPostLimit(Number(e.target.value) || 12)}
              className="h-10 px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
              aria-label="Số bài cần quét"
            >
              <option value={8}>Quét 8 bài gần nhất</option>
              <option value={12}>Quét 12 bài gần nhất</option>
              <option value={20}>Quét 20 bài gần nhất</option>
            </select>

            <button
              type="button"
              onClick={() => void handleScanFanpage(false)}
              disabled={isScanning || !hasAnyFbCredsReady}
              className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-2 shadow-sm transition cursor-pointer"
            >
              {isScanning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{isScanning ? 'Đang quét Fanpage...' : 'Quét bài & bình luận mới'}</span>
            </button>
          </div>
        </div>

        {/* Control strip: Auto-scan, AI tone mode, safe batch like */}
        <div className="pt-2 border-t border-blue-100 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none font-bold text-slate-700">
              <input
                type="checkbox"
                checked={autoScanEnabled}
                onChange={(e) => setAutoScanEnabled(e.target.checked)}
                disabled={!hasAnyFbCredsReady}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Tự động quét mỗi 2 phút khi mở tab này</span>
              {autoScanEnabled && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                  ĐANG BẬT
                </span>
              )}
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none font-semibold text-slate-600">
              <input
                type="checkbox"
                checked={!includeSoftMention}
                onChange={(e) => setIncludeSoftMention(!e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>AI chỉ trò chuyện tự nhiên (100% không nhắc app)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {summary.unlikedVisitorCommentsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (isBatchLiking) {
                    batchCancelRef.current = true;
                  } else {
                    void handleBatchLikeUnlikedComments();
                  }
                }}
                className={`h-8 px-3 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  isBatchLiking
                    ? 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                }`}
              >
                {isBatchLiking ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang Thích... (Bấm để dừng)</span>
                  </>
                ) : (
                  <>
                    <Heart className="w-3.5 h-3.5" />
                    <span>Thích nhanh {summary.unlikedVisitorCommentsCount} bình luận mới</span>
                  </>
                )}
              </button>
            )}
            {scannedAtMs > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-semibold">
                <Clock className="w-3.5 h-3.5" />
                Quét lúc {new Date(scannedAtMs).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Not Connected Prompt */}
      {!hasAnyFbCredsReady && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h4 className="text-sm font-black text-amber-950 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-amber-700" />
              Cần kết nối Fanpage trước khi đọc bài & tương tác trực tiếp
            </h4>
            <p className="text-xs text-amber-900 leading-relaxed">
              Vào tab <strong>Kết Nối Fanpage</strong> để dán Page Access Token của chính Fanpage bạn quản lý. Để đọc bài viết, thấy bình luận giáo viên và bấm Thích / Trả lời ngay tại đây, hãy tick đủ 3 quyền trong Graph API Explorer:{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono font-bold">pages_read_engagement</code>,{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono font-bold">pages_manage_engagement</code> và{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono font-bold">pages_read_user_content</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenConnectTab}
            className="shrink-0 h-10 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black flex items-center gap-2 cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
            <span>Đi tới Kết Nối Fanpage</span>
          </button>
        </div>
      )}

      {/* Error or Permission Hint */}
      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-rose-900 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={onOpenConnectTab}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 text-[11px] font-extrabold hover:bg-rose-100 cursor-pointer"
          >
            Kiểm tra Token
          </button>
        </div>
      )}

      {permissionHint && !loadError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{permissionHint}</span>
        </div>
      )}

      {/* Summary Metrics & Filter Bar */}
      {hasAnyFbCredsReady && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            {
              id: 'all' as const,
              label: 'Tất cả bài đăng',
              count: summary.totalPosts,
              accent: 'blue',
            },
            {
              id: 'unanswered' as const,
              label: 'Bình luận chưa trả lời',
              count: summary.unansweredCommentsCount,
              accent: 'amber',
            },
            {
              id: 'visitor_posts' as const,
              label: 'Bài GV / khách đăng lên Page',
              count: summary.visitorPostsCount,
              accent: 'emerald',
            },
            {
              id: 'new_only' as const,
              label: 'Mới phát hiện',
              count: newlyDetectedIds.size,
              accent: 'indigo',
            },
          ].map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/90 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600">{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-black ${
                      tab.count > 0 && tab.id === 'unanswered'
                        ? 'bg-amber-400 text-slate-950'
                        : active
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Feed List */}
      {hasAnyFbCredsReady && !isScanning && filteredPosts.length === 0 && !loadError && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
          <MessageCircle className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            {posts.length === 0
              ? 'Chưa có bài đăng nào được tải. Hãy bấm "Quét bài & bình luận mới".'
              : 'Không có bài viết nào khớp bộ lọc đang chọn.'}
          </p>
          {posts.length > 0 && filterMode !== 'all' && (
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className="mt-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Xem tất cả {posts.length} bài đăng
            </button>
          )}
        </div>
      )}

      <div className="space-y-4">
        {filteredPosts.map((post) => {
          const postLiked = Boolean(likedPostIds[post.id]);
          const postComposerOpen = Boolean(openComposerIds[post.id]);
          const postAiSuggestions = aiSuggestionsById[post.id] || [];
          const unansweredInPost = post.comments.filter((c) => !c.isFromPage && !c.alreadyRepliedByPage).length;
          const isPostNew = newlyDetectedIds.has(post.id);

          // Put unanswered visitor comments first so the admin never misses them
          const sortedComments = [...post.comments].sort((a, b) => {
            const score = (c: FanpageCommentItem) =>
              !c.isFromPage && !c.alreadyRepliedByPage ? 0 : !c.isFromPage ? 1 : 2;
            return score(a) - score(b);
          });

          return (
            <article
              key={post.id}
              className={`rounded-2xl border bg-white shadow-sm overflow-hidden ${
                post.isFromVisitor
                  ? 'border-emerald-300 ring-1 ring-emerald-100'
                  : unansweredInPost > 0
                    ? 'border-amber-300'
                    : 'border-slate-200'
              }`}
            >
              {/* Post Header */}
              <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black ${
                      post.isFromVisitor
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    {post.isFromVisitor ? `Bài giáo viên / khách: ${post.authorName}` : post.authorName}
                  </span>

                  {isPostNew && (
                    <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-black">
                      MỚI PHÁT HIỆN
                    </span>
                  )}

                  {unansweredInPost > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                      {unansweredInPost} bình luận chưa trả lời
                    </span>
                  )}

                  {post.createdTime && (
                    <span className="text-[11px] font-semibold text-slate-500">
                      · {formatFbTimeVi(post.createdTime)}
                    </span>
                  )}
                </div>

                {isSafeHttpsUrl(post.permalinkUrl) && (
                  <a
                    href={post.permalinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-700 hover:underline"
                  >
                    <span>Mở trên Facebook</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {/* Post Body */}
              <div className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  {isSafeHttpsUrl(post.fullPicture) && (
                    <img
                      src={post.fullPicture}
                      alt="Ảnh bài đăng Fanpage"
                      loading="lazy"
                      className="w-full sm:w-32 h-32 object-cover rounded-xl border border-slate-200 shrink-0 bg-slate-100"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {post.message ? (
                      <p className="text-xs sm:text-[13px] text-slate-800 whitespace-pre-line leading-relaxed line-clamp-6">
                        {post.message}
                      </p>
                    ) : (
                      <p className="text-xs italic text-slate-500">
                        {post.story || '(Bài viết hình ảnh / video không có văn bản)'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Post Action Row */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs font-bold text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp className="w-3.5 h-3.5 text-blue-600" />
                      {post.likesCount} lượt thích
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5 text-slate-500" />
                      {post.commentsCount} bình luận
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleLikePost(post)}
                      disabled={Boolean(busyLikeIds[post.id])}
                      className={`h-8 px-3 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 border transition cursor-pointer ${
                        postLiked
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      {busyLikeIds[post.id] ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ThumbsUp className="w-3.5 h-3.5" />
                      )}
                      <span>{postLiked ? 'Đã thích bài' : 'Thích bài viết'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleRequestAiSuggestions({
                          targetId: post.id,
                          mode: 'comment_post',
                          postText: post.message || post.story || 'Bài viết trên Fanpage',
                          authorName: post.authorName,
                        })
                      }
                      disabled={Boolean(aiLoadingIds[post.id])}
                      className="h-8 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      {aiLoadingIds[post.id] ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>AI gợi ý bình luận</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenComposerIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Bình luận bài</span>
                    </button>
                  </div>
                </div>

                {/* Inline Post Comment Composer */}
                {postComposerOpen && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                    {postAiSuggestions.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-extrabold text-indigo-900 flex items-center gap-1">
                          <Wand2 className="w-3.5 h-3.5" />
                          Chọn nhanh 1 gợi ý AI (bạn có thể sửa lại trước khi gửi):
                        </p>
                        <div className="grid grid-cols-1 gap-1.5">
                          {postAiSuggestions.map((s, idx) => (
                            <button
                              key={`${post.id}_sug_${idx}`}
                              type="button"
                              onClick={() => setDraftTexts((prev) => ({ ...prev, [post.id]: s.text }))}
                              className="text-left p-2.5 rounded-lg bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/60 transition cursor-pointer"
                            >
                              <span className="inline-block text-[10px] font-black text-indigo-700 mb-0.5">
                                {s.label}
                              </span>
                              <p className="text-xs text-slate-800 leading-relaxed">{s.text}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <textarea
                      rows={2}
                      value={draftTexts[post.id] || ''}
                      onChange={(e) => setDraftTexts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                      placeholder="Nhập bình luận với tư cách Fanpage..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenComposerIds((prev) => ({ ...prev, [post.id]: false }))}
                        className="h-8 px-3 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Đóng
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(sendingReplyIds[post.id]) || !(draftTexts[post.id] || '').trim()}
                        onClick={() =>
                          void handleSendCommentOrReply({
                            targetId: post.id,
                            postId: post.id,
                            isReplyToComment: false,
                            authorLabel: post.authorName,
                          })
                        }
                        className="h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        {sendingReplyIds[post.id] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Đăng bình luận lên Fanpage</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Comments Thread */}
                {sortedComments.length > 0 && (
                  <div className="pt-2 space-y-2.5">
                    <p className="text-[11px] font-black uppercase tracking-wide text-slate-500">
                      Bình luận trên bài viết ({sortedComments.length})
                    </p>
                    {sortedComments.map((comment) => {
                      const replyOpen = Boolean(openComposerIds[comment.id]);
                      const commentSuggestions = aiSuggestionsById[comment.id] || [];
                      const isCommentNew = !comment.isFromPage && newlyDetectedIds.has(comment.id);

                      return (
                        <div
                          key={comment.id}
                          className={`rounded-xl border p-3 space-y-2 ${
                            comment.isFromPage
                              ? 'border-blue-100 bg-blue-50/40'
                              : !comment.alreadyRepliedByPage
                                ? 'border-amber-200 bg-amber-50/40'
                                : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-extrabold text-slate-900">
                                {comment.authorName}
                              </span>
                              {comment.isFromPage ? (
                                <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black">
                                  Fanpage
                                </span>
                              ) : comment.alreadyRepliedByPage ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Đã trả lời
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[10px] font-black">
                                  Chưa trả lời
                                </span>
                              )}
                              {isCommentNew && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9.5px] font-black">
                                  MỚI
                                </span>
                              )}
                              {comment.createdTime && (
                                <span className="text-[11px] text-slate-500">
                                  · {formatFbTimeVi(comment.createdTime)}
                                </span>
                              )}
                            </div>

                            {!comment.isFromPage && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleLikeComment(post.id, comment)}
                                  disabled={Boolean(busyLikeIds[comment.id])}
                                  className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 border transition cursor-pointer ${
                                    comment.userLikes
                                      ? 'bg-blue-600 text-white border-blue-600'
                                      : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:text-blue-700'
                                  }`}
                                >
                                  {busyLikeIds[comment.id] ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <ThumbsUp className="w-3 h-3" />
                                  )}
                                  <span>
                                    {comment.userLikes ? 'Đã thích' : 'Thích'}
                                    {comment.likesCount > 0 ? ` (${comment.likesCount})` : ''}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleRequestAiSuggestions({
                                      targetId: comment.id,
                                      mode: 'reply_comment',
                                      postText: post.message || post.story || '',
                                      commentText: comment.message,
                                      authorName: comment.authorName,
                                    })
                                  }
                                  disabled={Boolean(aiLoadingIds[comment.id])}
                                  className="h-7 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                                >
                                  {aiLoadingIds[comment.id] ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-3 h-3" />
                                  )}
                                  <span>AI gợi ý trả lời</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenComposerIds((prev) => ({
                                      ...prev,
                                      [comment.id]: !prev[comment.id],
                                    }))
                                  }
                                  className="h-7 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>Trả lời</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                            {comment.message || '(Bình luận bằng nhãn dán / hình ảnh)'}
                          </p>

                          {/* Existing Replies under this comment */}
                          {comment.pageReplies.length > 0 && (
                            <div className="pl-3 border-l-2 border-emerald-300 space-y-1.5 pt-1">
                              {comment.pageReplies.map((rep) => (
                                <div key={rep.id} className="text-[11.5px] text-slate-700 bg-white/90 rounded-lg px-2.5 py-1.5 border border-slate-200">
                                  <span className="font-extrabold text-emerald-800 mr-1.5">
                                    {rep.authorName}:
                                  </span>
                                  <span className="whitespace-pre-line">{rep.message}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Inline Reply Composer */}
                          {replyOpen && !comment.isFromPage && (
                            <div className="rounded-xl border border-indigo-200 bg-white p-3 space-y-2.5">
                              {commentSuggestions.length > 0 ? (
                                <div className="space-y-1.5">
                                  <p className="text-[11px] font-extrabold text-indigo-900 flex items-center gap-1">
                                    <Wand2 className="w-3.5 h-3.5" />
                                    3 gợi ý tự nhiên từ AI (bấm để chọn & chỉnh sửa):
                                  </p>
                                  <div className="grid grid-cols-1 gap-1.5">
                                    {commentSuggestions.map((s, idx) => (
                                      <button
                                        key={`${comment.id}_sug_${idx}`}
                                        type="button"
                                        onClick={() =>
                                          setDraftTexts((prev) => ({ ...prev, [comment.id]: s.text }))
                                        }
                                        className="text-left p-2 rounded-lg bg-indigo-50/60 border border-indigo-200 hover:border-indigo-400 transition cursor-pointer"
                                      >
                                        <span className="inline-block text-[10px] font-black text-indigo-700 mb-0.5">
                                          {s.label}
                                        </span>
                                        <p className="text-xs text-slate-800 leading-relaxed">{s.text}</p>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10.5px] font-bold text-slate-500">Mẫu nhanh:</span>
                                  {QUICK_MANUAL_REPLIES.map((tpl, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() =>
                                        setDraftTexts((prev) => ({ ...prev, [comment.id]: tpl }))
                                      }
                                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-blue-50 text-[10.5px] font-semibold text-slate-700 hover:text-blue-800 transition cursor-pointer"
                                    >
                                      Mẫu {idx + 1}
                                    </button>
                                  ))}
                                </div>
                              )}

                              <textarea
                                rows={2}
                                value={draftTexts[comment.id] || ''}
                                onChange={(e) =>
                                  setDraftTexts((prev) => ({ ...prev, [comment.id]: e.target.value }))
                                }
                                placeholder={`Nhập câu trả lời cho ${comment.authorName}...`}
                                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenComposerIds((prev) => ({ ...prev, [comment.id]: false }))
                                  }
                                  className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                                >
                                  Hủy
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    Boolean(sendingReplyIds[comment.id]) ||
                                    !(draftTexts[comment.id] || '').trim()
                                  }
                                  onClick={() =>
                                    void handleSendCommentOrReply({
                                      targetId: comment.id,
                                      postId: post.id,
                                      isReplyToComment: true,
                                      authorLabel: comment.authorName,
                                    })
                                  }
                                  className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer"
                                >
                                  {sendingReplyIds[comment.id] ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Send className="w-3.5 h-3.5" />
                                  )}
                                  <span>Gửi trả lời lên Fanpage</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
