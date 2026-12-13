import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Copy,
  Globe,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  PenSquare,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Video,
} from 'lucide-react';
import {
  MarketingIdeaCard,
  askMarketingIdeaAssistantWithAI,
} from '../services/adminMarketingService';

interface IdeaChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  ideas?: MarketingIdeaCard[];
  followUpPrompts?: string[];
  createdAtMs: number;
}

interface MarketingIdeaAssistantPanelProps {
  authToken?: string | null;
  defaultAttachLink: string;
  recentPostTitles?: string[];
  onLoadIdeaIntoComposer: (idea: MarketingIdeaCard) => void;
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const SAVED_IDEAS_KEY = 'pe_marketing_saved_ideas_v1';
const CHAT_HISTORY_KEY = 'pe_marketing_idea_chat_v1';

const MARKET_OPTIONS = [
  { id: 'sea_vn', label: 'Đông Nam Á + VN (Song ngữ EN → VI)' },
  { id: 'philippines', label: 'Philippines (DepEd MATATAG) + VN' },
  { id: 'singapore', label: 'Singapore (MOE PE) + VN' },
  { id: 'malaysia', label: 'Malaysia (KSSR/KSSM) + VN' },
  { id: 'indonesia', label: 'Indonesia (Kurikulum Merdeka) + VN' },
  { id: 'thailand', label: 'Thailand (MOE PE) + VN' },
  { id: 'vietnam_en', label: 'Việt Nam & Quốc tế (EN → VI)' },
];

const GOAL_OPTIONS = [
  { id: 'traffic_trial', label: 'Kéo lượt bấm trải nghiệm ngay' },
  { id: 'reach_recovery', label: 'Kéo lại tương tác khi reach thấp' },
  { id: 'engagement_comments', label: 'Tăng bình luận & chia sẻ giáo viên' },
  { id: 'demo_showcase', label: 'Demo tính năng thực tế 15 giây' },
  { id: 'weekend_series', label: 'Chuỗi 3 bài cuối tuần & tối Chủ nhật' },
];

const FORMAT_OPTIONS = [
  { id: 'mixed', label: 'Đa dạng (Ảnh + Clip + Hỏi đáp)' },
  { id: 'screenshot_post', label: 'Ảnh chụp giao diện thật + Caption ngắn' },
  { id: 'short_reel', label: 'Clip ngắn 10–15s / Reels thao tác thật' },
  { id: 'poll_question', label: 'Câu hỏi cực ngắn kéo bình luận' },
  { id: 'before_after', label: 'So sánh Trước / Sau tiết kiệm thời gian' },
];

const QUICK_STARTER_PROMPTS = [
  {
    label: 'Phục hồi reach hôm nay',
    prompt:
      'Hôm nay lượt truy cập và tương tác hơi thấp. Gợi ý 3 ý tưởng bài song ngữ EN → VI cực ngắn, dễ chạm tâm lý giáo viên GDTC để kéo lại bình luận và lượt nhấn link ngay tối nay.',
    goal: 'reach_recovery',
    format: 'poll_question',
  },
  {
    label: 'Góc nhìn Philippines & Malaysia',
    prompt:
      'Gợi ý 3 ý tưởng bài trải nghiệm song ngữ nhắm vào giáo viên Thể dục ở Philippines (DepEd MATATAG) và Malaysia (KSSR/KSSM), khoe tính năng chọn quốc gia thấy ngay chương trình của họ.',
    goal: 'traffic_trial',
    format: 'screenshot_post',
  },
  {
    label: '3 kịch bản clip ngắn 15s',
    prompt:
      'Cho mình 3 ý tưởng clip quay màn hình 10–15 giây cực cuốn (không cần nói nhiều) kèm caption song ngữ EN → VI siêu ngắn để đăng Reels/Fanpage.',
    goal: 'demo_showcase',
    format: 'short_reel',
  },
  {
    label: 'Tối Chủ nhật soạn giáo án',
    prompt:
      'Tối Chủ nhật giáo viên hay lo soạn giáo án tuần mới. Đề xuất 3 ý tưởng bài ngắn gọn chạm đúng nỗi vất vả tối Chủ nhật và mời vào thử miễn phí.',
    goal: 'weekend_series',
    format: 'before_after',
  },
  {
    label: 'Trời mưa không ra sân được',
    prompt:
      'Đề xuất 3 ý tưởng bài ngắn gọn xoay quanh tình huống trời mưa bất chợt phải dạy GDTC trong lớp, khoe kho giáo án/video dự phòng của PE SmartPlan.',
    goal: 'engagement_comments',
    format: 'mixed',
  },
  {
    label: 'Chuỗi 3 bài liên tiếp',
    prompt:
      'Lập nhanh 1 chuỗi 3 bài đăng liên tiếp (Sáng - Trưa - Tối) ngắn gọn, song ngữ EN → VI, mỗi bài một góc nhìn khác nhau để đẩy lượt dùng thử miễn phí.',
    goal: 'traffic_trial',
    format: 'mixed',
  },
];

function loadJsonFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const MarketingIdeaAssistantPanel: React.FC<MarketingIdeaAssistantPanelProps> = ({
  authToken,
  defaultAttachLink,
  recentPostTitles = [],
  onLoadIdeaIntoComposer,
  onNotify,
}) => {
  const [market, setMarket] = useState<string>('sea_vn');
  const [goal, setGoal] = useState<string>('traffic_trial');
  const [format, setFormat] = useState<string>('mixed');
  const [input, setInput] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'chat' | 'saved'>('chat');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [turns, setTurns] = useState<IdeaChatTurn[]>(() =>
    loadJsonFromStorage<IdeaChatTurn[]>(CHAT_HISTORY_KEY, [])
  );
  const [savedIdeas, setSavedIdeas] = useState<MarketingIdeaCard[]>(() =>
    loadJsonFromStorage<MarketingIdeaCard[]>(SAVED_IDEAS_KEY, [])
  );

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(turns.slice(-16)));
    } catch {}
  }, [turns]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_IDEAS_KEY, JSON.stringify(savedIdeas.slice(0, 60)));
    } catch {}
  }, [savedIdeas]);

  useEffect(() => {
    if (viewMode === 'chat' && turns.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [turns.length, isSending, viewMode]);

  const savedIdSet = useMemo(() => new Set(savedIdeas.map((i) => i.id)), [savedIdeas]);

  const handleToggleSaveIdea = (idea: MarketingIdeaCard) => {
    if (savedIdSet.has(idea.id)) {
      setSavedIdeas((prev) => prev.filter((item) => item.id !== idea.id));
      onNotify?.('info', 'Đã gỡ ý tưởng khỏi kho lưu trữ.');
    } else {
      setSavedIdeas((prev) => [{ ...idea, savedAtMs: Date.now() }, ...prev]);
      onNotify?.('success', `Đã lưu ý tưởng "${idea.title}" vào Kho Ý Tưởng!`);
    }
  };

  const handleCopyIdea = async (idea: MarketingIdeaCard) => {
    const hashLine = idea.hashtags.length > 0 ? `\n\n${idea.hashtags.join(' ')}` : '';
    const fullText = `${idea.draftBilingual}${hashLine}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(idea.id);
      setTimeout(() => setCopiedId((prev) => (prev === idea.id ? null : prev)), 2000);
      onNotify?.('success', 'Đã sao chép nội dung song ngữ EN → VI!');
    } catch {
      onNotify?.('error', 'Không thể sao chép tự động.');
    }
  };

  const handleSendPrompt = async (
    customMessage?: string,
    overrideGoal?: string,
    overrideFormat?: string
  ) => {
    const text = (customMessage ?? input).trim();
    if (!text || isSending) return;

    const effectiveGoal = overrideGoal || goal;
    const effectiveFormat = overrideFormat || format;
    if (overrideGoal) setGoal(overrideGoal);
    if (overrideFormat) setFormat(overrideFormat);

    const userTurn: IdeaChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      createdAtMs: Date.now(),
    };

    const historyForApi = turns.slice(-6).map((t) => ({
      role: t.role,
      text: t.text,
    }));

    setViewMode('chat');
    setTurns((prev) => [...prev, userTurn]);
    if (!customMessage) setInput('');
    setIsSending(true);

    try {
      const result = await askMarketingIdeaAssistantWithAI(
        {
          message: text,
          market,
          goal: effectiveGoal,
          format: effectiveFormat,
          attachLink: defaultAttachLink || 'https://pe-smart-planner.vercel.app/',
          history: historyForApi,
          recentTitles: recentPostTitles.slice(0, 8),
        },
        authToken
      );

      const assistantTurn: IdeaChatTurn = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: result.assistantReply,
        ideas: result.ideas,
        followUpPrompts: result.followUpPrompts,
        createdAtMs: Date.now(),
      };
      setTurns((prev) => [...prev, assistantTurn]);
    } catch (err: any) {
      const msg = err?.message || 'Trợ lý Ý tưởng AI đang bận, vui lòng thử lại.';
      onNotify?.('error', msg);
      setTurns((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: `Xin lỗi, hiện chưa thể tạo ý tưởng: ${msg}`,
          createdAtMs: Date.now(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleResetChat = () => {
    setTurns([]);
    try {
      localStorage.removeItem(CHAT_HISTORY_KEY);
    } catch {}
    onNotify?.('info', 'Đã làm mới phiên trò chuyện Trợ lý Ý tưởng.');
  };

  const renderIdeaCard = (idea: MarketingIdeaCard, isInSavedView = false) => {
    const isSaved = savedIdSet.has(idea.id);
    const isCopied = copiedId === idea.id;

    return (
      <div
        key={idea.id}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs hover:border-indigo-300 transition flex flex-col justify-between gap-3"
      >
        <div className="space-y-2.5">
          {/* Top metadata tags */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200">
              {idea.angleLabel}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
              <Globe className="w-3 h-3" />
              {idea.targetMarket}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {idea.bestTimeSlot}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
              {idea.format.toLowerCase().includes('clip') || idea.format.toLowerCase().includes('reel') ? (
                <Video className="w-3 h-3 text-rose-500" />
              ) : (
                <ImageIcon className="w-3 h-3 text-blue-600" />
              )}
              {idea.format}
            </span>
          </div>

          {/* Title */}
          <h4 className="text-sm font-black text-slate-900 leading-snug">{idea.title}</h4>

          {/* Ready-to-post short bilingual draft */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wide text-indigo-700">
                Bản nháp song ngữ EN → VI ngắn gọn
              </span>
              <span className="text-[10px] font-bold text-slate-400">Ưu tiên trải nghiệm</span>
            </div>
            <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed font-medium">
              {idea.draftBilingual}
            </p>
            {idea.hashtags.length > 0 && (
              <p className="text-[11px] font-bold text-blue-700 break-words">
                {idea.hashtags.join(' ')}
              </p>
            )}
          </div>

          {/* Visual & Growth Rationale */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-2.5 text-amber-950">
              <div className="font-extrabold text-[10px] uppercase tracking-wide text-amber-800 mb-0.5 flex items-center gap-1">
                <ImageIcon className="w-3 h-3" />
                Gợi ý ảnh / clip đi kèm
              </div>
              <p className="leading-snug">{idea.visualIdea}</p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-2.5 text-emerald-950">
              <div className="font-extrabold text-[10px] uppercase tracking-wide text-emerald-800 mb-0.5 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Vì sao dễ kéo tương tác
              </div>
              <p className="leading-snug">{idea.whyItWorks}</p>
            </div>
          </div>

          {/* First Comment Preview */}
          {idea.firstCommentCta && (
            <div className="text-[11px] text-slate-600 bg-blue-50/50 border border-blue-100 rounded-lg px-2.5 py-1.5">
              <span className="font-extrabold text-blue-800">Bình luận ghim link: </span>
              <span className="whitespace-pre-line">{idea.firstCommentCta}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onLoadIdeaIntoComposer(idea)}
            className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition"
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Đưa vào Trình Soạn & Tạo Poster</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopyIdea(idea)}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition ${
              isCopied
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
          >
            {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{isCopied ? 'Đã chép' : 'Sao chép'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleToggleSaveIdea(idea)}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition ${
              isInSavedView
                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                : isSaved
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-white hover:bg-amber-50 text-slate-700 border-slate-300'
            }`}
          >
            {isInSavedView ? (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </>
            ) : isSaved ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>Đã lưu</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" />
                <span>Lưu</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Strategy Context Bar */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-amber-50/70 p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white inline-flex items-center justify-center shrink-0">
                <Lightbulb className="w-4 h-4" />
              </span>
              <span>Trợ Lý Ý Tưởng Truyền Thông AI</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Lên ý tưởng bài đăng song ngữ <strong>EN → VI ngắn gọn</strong>, gợi ý góc quay/ảnh chụp thật và kịch bản kéo tương tác theo từng quốc gia Đông Nam Á & Việt Nam — bấm 1 chạm để đẩy thẳng sang <strong>Trình Soạn & Poster</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('chat')}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                viewMode === 'chat'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-indigo-50'
              }`}
            >
              Trò chuyện lên ý tưởng
            </button>
            <button
              type="button"
              onClick={() => setViewMode('saved')}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer inline-flex items-center gap-1.5 transition ${
                viewMode === 'saved'
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-amber-50'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Kho ý tưởng ({savedIdeas.length})</span>
            </button>
            {turns.length > 0 && viewMode === 'chat' && (
              <button
                type="button"
                onClick={handleResetChat}
                title="Bắt đầu cuộc trò chuyện mới"
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            )}
          </div>
        </div>

        {/* Context Selectors */}
        {viewMode === 'chat' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-indigo-100">
            <label className="space-y-1">
              <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                Thị trường mục tiêu
              </span>
              <select
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                {MARKET_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                <Target className="w-3.5 h-3.5 text-emerald-600" />
                Mục tiêu chiến dịch
              </span>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                {GOAL_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Định dạng ưu tiên
              </span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                {FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      {/* SAVED IDEA BANK VIEW */}
      {viewMode === 'saved' ? (
        savedIdeas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center space-y-2">
            <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-extrabold text-slate-700">Chưa có ý tưởng nào được lưu</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Hãy trò chuyện với Trợ lý Ý tưởng AI rồi bấm nút <strong>Lưu</strong> trên những góc bài bạn ưng ý để tích lũy thành kho ý tưởng dùng dần.
            </p>
            <button
              type="button"
              onClick={() => setViewMode('chat')}
              className="mt-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Quay lại lên ý tưởng ngay
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
            {savedIdeas.map((idea) => renderIdeaCard(idea, true))}
          </div>
        )
      ) : (
        /* INTERACTIVE CHAT & BRAINSTORMING VIEW */
        <div className="space-y-4">
          {/* Quick Starter Chips */}
          <div className="space-y-2">
            <div className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wide">
              Gợi ý nhanh 1 chạm (chọn để AI lên ngay 3 ý tưởng):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {QUICK_STARTER_PROMPTS.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  disabled={isSending}
                  onClick={() => handleSendPrompt(starter.prompt, starter.goal, starter.format)}
                  className="text-left p-3 rounded-xl border border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/50 transition cursor-pointer disabled:opacity-50 group"
                >
                  <div className="text-xs font-extrabold text-slate-900 group-hover:text-indigo-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{starter.label}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-snug">
                    {starter.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Stream */}
          {turns.length > 0 && (
            <div className="space-y-4">
              {turns.map((turn) => (
                <div key={turn.id} className="space-y-3">
                  {turn.role === 'user' ? (
                    <div className="flex justify-end">
                      <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-indigo-600 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-2xs leading-relaxed">
                        {turn.text}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                          <Lightbulb className="w-4 h-4" />
                        </div>
                        <div className="flex-1 rounded-2xl rounded-tl-sm bg-slate-50 border border-slate-200 px-4 py-3 text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                          {turn.text}
                        </div>
                      </div>

                      {turn.ideas && turn.ideas.length > 0 && (
                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 pl-0 sm:pl-10">
                          {turn.ideas.map((idea) => renderIdeaCard(idea, false))}
                        </div>
                      )}

                      {turn.followUpPrompts && turn.followUpPrompts.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-10">
                          <span className="text-[11px] font-bold text-slate-500">Hỏi tiếp:</span>
                          {turn.followUpPrompts.map((fp, idx) => (
                            <button
                              key={`${turn.id}_fp_${idx}`}
                              type="button"
                              disabled={isSending}
                              onClick={() => handleSendPrompt(fp)}
                              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold cursor-pointer transition disabled:opacity-50"
                            >
                              {fp}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {isSending && (
            <div className="flex items-center gap-2.5 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-2xl px-4 py-3">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Trợ lý AI đang phân tích tệp giáo viên và lên 3 ý tưởng song ngữ EN → VI ngắn gọn...</span>
            </div>
          )}

          <div ref={chatEndRef} />

          {/* Input Composer Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrompt();
            }}
            className="sticky bottom-0 z-10 rounded-2xl border-2 border-indigo-200 bg-white p-2.5 shadow-md flex flex-col sm:flex-row items-stretch sm:items-end gap-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendPrompt();
                }
              }}
              rows={2}
              placeholder="Hỏi Trợ lý Ý tưởng bất cứ điều gì... VD: 'Hôm nay thứ 7 nên đăng gì để giáo viên Singapore & Việt Nam bấm dùng thử?' hoặc 'Cho 3 góc bài khoe tính năng xuất Word A4'"
              className="flex-1 resize-none rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:bg-white"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 transition"
            >
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Lên ý tưởng</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
