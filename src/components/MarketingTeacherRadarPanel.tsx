import React, { useMemo, useState } from 'react';
import {
  Radar,
  ShieldCheck,
  ShieldAlert,
  Heart,
  UserPlus,
  MessageCircleHeart,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Filter,
  Loader2,
  Trash2,
  UserCheck,
  GraduationCap,
  Ban,
  Plus,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  AnalyzedTeacherFeedItem,
  SAMPLE_MIXED_GROUP_POSTS,
  SavedRealTeacherContact,
  TeacherPostClassification,
  TeacherRadarPrefs,
  TeacherWarmthStage,
  classifyGroupPostHeuristic,
  loadRealTeacherContacts,
  loadTeacherRadarItems,
  loadTeacherRadarPrefs,
  parseRawGroupPostsInput,
  saveRealTeacherContacts,
  saveTeacherRadarItems,
  saveTeacherRadarPrefs,
} from '../data/marketingTeacherRadar';
import { analyzeGroupFeedWithAI } from '../services/adminMarketingService';

interface MarketingTeacherRadarPanelProps {
  authToken?: string | null;
  onEnsureCloudAdminAuth?: () => Promise<void>;
  onBumpDailyReply?: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type FeedFilterTab = 'real_all' | 'real_teacher_life' | 'real_teacher_pro' | 'seller_spam' | 'all';

const WARMTH_META: Record<TeacherWarmthStage, { label: string; badgeClass: string }> = {
  new_contact: { label: 'Mới kết nối', badgeClass: 'bg-sky-100 text-sky-800 border-sky-200' },
  warm_colleague: { label: 'Đồng nghiệp quen', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  trusted_friend: { label: 'Thân thiết · Tin cậy', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300' },
};

function computeWarmthStage(hearts: number, comments: number, shares: number): TeacherWarmthStage {
  const score = hearts + comments * 2 + shares * 2;
  if (score >= 8) return 'trusted_friend';
  if (score >= 3) return 'warm_colleague';
  return 'new_contact';
}

function normalizeSafeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    return u.toString();
  } catch {
    return '';
  }
}

export const MarketingTeacherRadarPanel: React.FC<MarketingTeacherRadarPanelProps> = ({
  authToken,
  onEnsureCloudAdminAuth,
  onBumpDailyReply,
  onNotify,
}) => {
  const [prefs, setPrefs] = useState<TeacherRadarPrefs>(() => loadTeacherRadarPrefs());
  const [rawBatchInput, setRawBatchInput] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [feedItems, setFeedItems] = useState<AnalyzedTeacherFeedItem[]>(() => loadTeacherRadarItems());
  const [filterTab, setFilterTab] = useState<FeedFilterTab>('real_all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Saved authentic PE teacher contacts (CRM)
  const [contacts, setContacts] = useState<SavedRealTeacherContact[]>(() => loadRealTeacherContacts());
  const [showAddContactForm, setShowAddContactForm] = useState<boolean>(false);
  const [manualName, setManualName] = useState('');
  const [manualSchool, setManualSchool] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [manualPlatform, setManualPlatform] = useState<'facebook' | 'zalo'>('facebook');

  const updatePrefs = (patch: Partial<TeacherRadarPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveTeacherRadarPrefs(next);
  };

  const persistFeed = (next: AnalyzedTeacherFeedItem[]) => {
    setFeedItems(next);
    saveTeacherRadarItems(next);
  };

  const persistContacts = (next: SavedRealTeacherContact[]) => {
    setContacts(next);
    saveRealTeacherContacts(next);
  };

  const stats = useMemo(() => {
    const realTeachers = feedItems.filter(
      (i) => i.classification === 'real_teacher_life' || i.classification === 'real_teacher_pro'
    );
    const sellers = feedItems.filter((i) => i.classification === 'seller_spam');
    const interactedCount = realTeachers.filter(
      (i) => i.likedHeart || i.commentedThanks || i.followedAuthor || i.sharedPost
    ).length;
    return {
      realCount: realTeachers.length,
      sellerCount: sellers.length,
      interactedCount,
      contactsCount: contacts.length,
    };
  }, [feedItems, contacts]);

  const visibleItems = useMemo(() => {
    return feedItems.filter((item) => {
      if (filterTab === 'real_all') {
        return item.classification === 'real_teacher_life' || item.classification === 'real_teacher_pro';
      }
      if (filterTab === 'real_teacher_life') return item.classification === 'real_teacher_life';
      if (filterTab === 'real_teacher_pro') return item.classification === 'real_teacher_pro';
      if (filterTab === 'seller_spam') return item.classification === 'seller_spam';
      if (prefs.autoHideSellers && item.classification === 'seller_spam') return false;
      return true;
    });
  }, [feedItems, filterTab, prefs.autoHideSellers]);

  const handleScanBatch = async (useAI: boolean) => {
    const drafts = parseRawGroupPostsInput(rawBatchInput);
    if (drafts.length === 0) {
      onNotify(
        'info',
        'Hãy dán 1 hoặc nhiều tin bài từ nhóm Facebook/Zalo (ngăn cách nhau bởi dòng ---) hoặc bấm "Nạp 5 bài mẫu" để thử ngay.'
      );
      return;
    }

    // Start with instant heuristic results so nothing is ever lost
    let analyzedList = drafts.map((d) => classifyGroupPostHeuristic(d));

    if (useAI) {
      setIsScanning(true);
      try {
        if (onEnsureCloudAdminAuth) {
          try {
            await onEnsureCloudAdminAuth();
          } catch {}
        }
        const aiResults = await analyzeGroupFeedWithAI(
          drafts.map((d) => ({
            authorName: d.authorName,
            schoolOrGroupHint: d.schoolOrGroupHint,
            rawContent: d.rawContent,
          })),
          authToken
        );

        const byIndex = new Map(aiResults.map((r) => [r.index, r]));
        analyzedList = analyzedList.map((base, idx) => {
          const ai = byIndex.get(idx);
          if (!ai) return base;
          return {
            ...base,
            classification: ai.classification as TeacherPostClassification,
            teacherConfidence: ai.teacherConfidence,
            topicTag: ai.topicTag || base.topicTag,
            signals: ai.signals.length > 0 ? ai.signals : base.signals,
            thankYouReply: ai.classification === 'seller_spam' ? '' : ai.thankYouReply || base.thankYouReply,
            deepenRelationReply:
              ai.classification === 'seller_spam' ? '' : ai.deepenRelationReply || base.deepenRelationReply,
          };
        });
      } catch (err: any) {
        onNotify(
          'info',
          `AI đang bận (${String(err?.message || '').slice(0, 80)}), bộ lọc thông minh cục bộ đã tự động phân loại xong ${analyzedList.length} bài!`
        );
      } finally {
        setIsScanning(false);
      }
    }

    const next = [...analyzedList, ...feedItems].slice(0, 60);
    persistFeed(next);
    setRawBatchInput('');
    setFilterTab('real_all');

    const realFound = analyzedList.filter(
      (i) => i.classification === 'real_teacher_life' || i.classification === 'real_teacher_pro'
    ).length;
    const spamBlocked = analyzedList.filter((i) => i.classification === 'seller_spam').length;

    onNotify(
      'success',
      `Đã lọc xong ${analyzedList.length} bài: phát hiện ${realFound} bài của Giáo viên GDTC thật và tự động loại bỏ ${spamBlocked} bài bán hàng/quảng cáo!`
    );
  };

  const handleToggleItemAction = (
    itemId: string,
    field: 'likedHeart' | 'followedAuthor' | 'commentedThanks' | 'sharedPost'
  ) => {
    const target = feedItems.find((i) => i.id === itemId);
    if (!target) return;
    const nextVal = !target[field];

    const nextFeed = feedItems.map((i) => (i.id === itemId ? { ...i, [field]: nextVal } : i));
    persistFeed(nextFeed);

    if (nextVal && field === 'commentedThanks' && onBumpDailyReply) {
      onBumpDailyReply();
    }

    // Sync increment to saved contact if this teacher is already in Danh bạ Thầy Cô
    if (nextVal) {
      const normalizedAuthor = target.authorName.trim().toLowerCase();
      const existing = contacts.find((c) => c.name.trim().toLowerCase() === normalizedAuthor);
      if (existing) {
        const nextContacts = contacts.map((c) => {
          if (c.id !== existing.id) return c;
          const hearts = c.heartsGiven + (field === 'likedHeart' ? 1 : 0);
          const comments = c.commentsGiven + (field === 'commentedThanks' ? 1 : 0);
          const shares = c.sharesGiven + (field === 'sharedPost' ? 1 : 0);
          return {
            ...c,
            heartsGiven: hearts,
            commentsGiven: comments,
            sharesGiven: shares,
            warmthStage: computeWarmthStage(hearts, comments, shares),
            lastInteractedAtMs: Date.now(),
          };
        });
        persistContacts(nextContacts);
      }
    }
  };

  const handleUpdateReplyText = (
    itemId: string,
    field: 'thankYouReply' | 'deepenRelationReply',
    value: string
  ) => {
    const nextFeed = feedItems.map((i) => (i.id === itemId ? { ...i, [field]: value } : i));
    persistFeed(nextFeed);
  };

  const handleCopyReply = async (item: AnalyzedTeacherFeedItem, kind: 'thanks' | 'deepen') => {
    const text = kind === 'thanks' ? item.thankYouReply : item.deepenRelationReply;
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      const key = `${item.id}_${kind}`;
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2200);
      if (prefs.autoCheckOnCopy && !item.commentedThanks) {
        handleToggleItemAction(item.id, 'commentedThanks');
      } else if (onBumpDailyReply) {
        onBumpDailyReply();
      }
      onNotify(
        'success',
        'Đã sao chép lời cảm ơn chân thành (0% bán hàng) — dán ngay dưới bài viết của thầy/cô để xây mối quan hệ!'
      );
    } catch {
      onNotify('error', 'Không thể tự động sao chép. Vui lòng bôi đen văn bản để copy.');
    }
  };

  const handleSaveTeacherToContacts = (item: AnalyzedTeacherFeedItem) => {
    const normalizedAuthor = item.authorName.trim().toLowerCase();
    const exists = contacts.some((c) => c.name.trim().toLowerCase() === normalizedAuthor);
    if (exists) {
      onNotify('info', `Thầy/cô "${item.authorName}" đã có trong Danh bạ Thầy Cô Thật.`);
      return;
    }
    const hearts = item.likedHeart ? 1 : 0;
    const comments = item.commentedThanks ? 1 : 0;
    const shares = item.sharedPost ? 1 : 0;

    const newContact: SavedRealTeacherContact = {
      id: `tch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: item.authorName.trim(),
      schoolOrRole: item.schoolOrGroupHint || 'Giáo viên GDTC',
      profileOrGroupUrl: item.postUrl || '',
      platform: item.postUrl.includes('zalo.me') ? 'zalo' : 'facebook',
      topicInterest: item.topicTag,
      warmthStage: computeWarmthStage(hearts, comments, shares),
      heartsGiven: hearts,
      commentsGiven: comments,
      sharesGiven: shares,
      lastInteractedAtMs: Date.now(),
      notes: item.rawContent.slice(0, 120),
    };

    persistContacts([newContact, ...contacts]);
    if (!item.followedAuthor) {
      handleToggleItemAction(item.id, 'followedAuthor');
    }
    onNotify('success', `Đã lưu "${newContact.name}" vào Danh bạ Thầy Cô GDTC Thật để chăm sóc tương tác đều đặn!`);
  };

  const handleManualAddContact = () => {
    const name = manualName.trim();
    if (!name) {
      onNotify('error', 'Vui lòng nhập tên thầy/cô giáo.');
      return;
    }
    const newContact: SavedRealTeacherContact = {
      id: `tch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.slice(0, 80),
      schoolOrRole: manualSchool.trim().slice(0, 80) || 'Giáo viên GDTC',
      profileOrGroupUrl: normalizeSafeUrl(manualUrl),
      platform: manualPlatform,
      topicInterest: 'Đồng nghiệp GDTC',
      warmthStage: 'new_contact',
      heartsGiven: 0,
      commentsGiven: 0,
      sharesGiven: 0,
      lastInteractedAtMs: Date.now(),
      notes: '',
    };
    persistContacts([newContact, ...contacts]);
    setManualName('');
    setManualSchool('');
    setManualUrl('');
    setShowAddContactForm(false);
    onNotify('success', `Đã thêm "${newContact.name}" vào Danh bạ Thầy Cô Thật.`);
  };

  const handleBumpContactStat = (
    contactId: string,
    field: 'heartsGiven' | 'commentsGiven' | 'sharesGiven'
  ) => {
    const next = contacts.map((c) => {
      if (c.id !== contactId) return c;
      const updated = {
        ...c,
        [field]: c[field] + 1,
        lastInteractedAtMs: Date.now(),
      };
      updated.warmthStage = computeWarmthStage(
        updated.heartsGiven,
        updated.commentsGiven,
        updated.sharesGiven
      );
      return updated;
    });
    persistContacts(next);
    if (field === 'commentsGiven' && onBumpDailyReply) {
      onBumpDailyReply();
    }
  };

  const handleDeleteContact = (contactId: string) => {
    persistContacts(contacts.filter((c) => c.id !== contactId));
  };

  const handleDeleteFeedItem = (itemId: string) => {
    persistFeed(feedItems.filter((i) => i.id !== itemId));
  };

  const handleClearSellerSpam = () => {
    const cleaned = feedItems.filter((i) => i.classification !== 'seller_spam');
    persistFeed(cleaned);
    onNotify('success', 'Đã dọn sạch toàn bộ bài bán hàng / quảng cáo khỏi danh sách!');
  };

  const savedContactNames = useMemo(
    () => new Set(contacts.map((c) => c.name.trim().toLowerCase())),
    [contacts]
  );

  return (
    <div className="space-y-4">
      {/* Top Radar Mode Settings & Safety Banner */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Radar className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900">
                Radar Lọc Giáo Viên GDTC Thật &amp; Chế Độ Kết Nối Mối Quan Hệ (Loại Bỏ Bán Hàng)
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed mt-0.5">
                Phân loại tự động bài chia sẻ <strong>đời sống sân trường &amp; chuyên môn GDTC</strong> của thầy cô đang công tác, tách riêng các bài <strong>bán hàng / quảng cáo / tuyển CTV</strong> và soạn sẵn lời cảm ơn chân thành (0% bán hàng) để tạo thiện cảm thật.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 shrink-0">
            <div className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-center">
              <div className="text-base font-black text-emerald-700">{stats.realCount}</div>
              <div className="text-[10px] font-bold text-slate-600">Bài GV thật</div>
            </div>
            <div className="rounded-xl border border-rose-200 bg-white px-2.5 py-1.5 text-center">
              <div className="text-base font-black text-rose-600">{stats.sellerCount}</div>
              <div className="text-[10px] font-bold text-slate-600">Bán hàng đã lọc</div>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 text-center">
              <div className="text-base font-black text-indigo-700">{stats.contactsCount}</div>
              <div className="text-[10px] font-bold text-slate-600">Danh bạ GV thật</div>
            </div>
          </div>
        </div>

        {/* Toggle Switches */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-emerald-200/70">
          <label className="flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={prefs.autoHideSellers}
              onChange={(e) => updatePrefs({ autoHideSellers: e.target.checked })}
              className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
            />
            <span>Tự động ẩn tài khoản bán hàng / quảng cáo</span>
          </label>

          <label className="flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={prefs.guidedFollowMode}
              onChange={(e) => updatePrefs({ guidedFollowMode: e.target.checked })}
              className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
            />
            <span>Bật chế độ Hỗ trợ Theo dõi · Thả tim · Cảm ơn · Chia sẻ nhanh</span>
          </label>
        </div>

        <div className="rounded-xl bg-amber-50/80 border border-amber-200 px-3 py-2 text-[11px] text-amber-950 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>An toàn tuyệt đối cho tài khoản Facebook &amp; Zalo:</strong> Các nền tảng chặn bot tự bấm Like/Theo dõi ngầm (dễ bị khóa nick). Radar này tự động lọc đúng giáo viên thật, loại bỏ người bán hàng và chuẩn bị sẵn nút 1 chạm giúp bạn thả tim, cảm ơn và lưu thầy cô vào danh bạ siêu nhanh mà vẫn là thao tác người thật 100%.
          </span>
        </div>
      </div>

      {/* Section A: Paste & Scan Group Posts */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-black text-slate-900">
              Cập nhật &amp; Quét lọc tin bài nổi bật từ nhóm Facebook / Zalo
            </div>
            <div className="text-[11px] text-slate-500">
              Copy 1 hoặc nhiều bài viết trong nhóm dán vào ô dưới (ngăn cách nhiều bài bằng dấu <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">---</code>; dòng đầu có thể ghi <em>Tên Thầy/Cô | link bài viết</em>).
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRawBatchInput(SAMPLE_MIXED_GROUP_POSTS)}
            className="px-3 py-1.5 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Nạp 5 bài mẫu hỗn hợp (GV thật + Bán hàng)</span>
          </button>
        </div>

        <textarea
          rows={5}
          value={rawBatchInput}
          onChange={(e) => setRawBatchInput(e.target.value)}
          placeholder={'Thầy Minh Tuấn (TH Nguyễn Trãi) | https://www.facebook.com/groups/...\nSáng nay mưa lất phất mà các con vẫn tập đồng diễn rất vui...\n---\nShop Thể Thao Giá Sỉ\nXả kho quần áo thể thao ship COD, inbox giá ngay...'}
          className="w-full rounded-xl border border-slate-300 bg-slate-50/70 p-3 text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleScanBatch(true)}
            disabled={isScanning}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-2 shadow-xs transition cursor-pointer"
          >
            {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>
              {isScanning
                ? 'AI đang lọc GV thật & soạn lời cảm ơn...'
                : 'AI Lọc GV Thật & Soạn Lời Cảm Ơn (Tự loại bán hàng)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleScanBatch(false)}
            disabled={isScanning}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5 text-emerald-600" />
            <span>Lọc nhanh tức thì (0 giây)</span>
          </button>

          {stats.sellerCount > 0 && (
            <button
              type="button"
              onClick={handleClearSellerSpam}
              className="ml-auto min-h-[36px] px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Dọn sạch {stats.sellerCount} bài bán hàng</span>
            </button>
          )}
        </div>
      </div>

      {/* Section B: Filtered Feed Cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'real_all' as const, label: `GV GDTC Thật (${stats.realCount})` },
              { id: 'real_teacher_life' as const, label: 'Đời sống sân trường' },
              { id: 'real_teacher_pro' as const, label: 'Chuyên môn nghề nghiệp' },
              { id: 'seller_spam' as const, label: `Đã lọc Bán hàng (${stats.sellerCount})` },
              { id: 'all' as const, label: 'Tất cả' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  filterTab === tab.id
                    ? tab.id === 'seller_spam'
                      ? 'bg-rose-600 text-white'
                      : 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-bold text-slate-500">
            Đã tương tác: {stats.interactedCount}/{stats.realCount} bài GV thật
          </span>
        </div>

        {visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-2">
            <GraduationCap className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="text-xs font-black text-slate-800">
              {feedItems.length === 0
                ? 'Chưa có bài viết nào được quét lọc'
                : 'Không có bài viết nào trong bộ lọc này'}
            </p>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto leading-relaxed">
              Hãy bấm <strong>"Nạp 5 bài mẫu hỗn hợp (GV thật + Bán hàng)"</strong> rồi bấm <strong>"AI Lọc GV Thật"</strong> để xem hệ thống tự nhận diện thầy cô đang công tác tại trường và loại bỏ tài khoản bán hàng.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => {
              const isSeller = item.classification === 'seller_spam';
              const isLife = item.classification === 'real_teacher_life';
              const isPro = item.classification === 'real_teacher_pro';
              const isAlreadySaved = savedContactNames.has(item.authorName.trim().toLowerCase());

              if (isSeller) {
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" />
                          BÁN HÀNG / QUẢNG CÁO · ĐÃ LOẠI
                        </span>
                        <span className="text-xs font-black text-slate-800">{item.authorName}</span>
                        <span className="text-[11px] font-bold text-rose-700">
                          Độ tin cậy GV thật: {item.teacherConfidence}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{item.rawContent}</p>
                      {item.signals.length > 0 && (
                        <div className="text-[11px] font-semibold text-rose-800">
                          Lý do lọc: {item.signals.join(' · ')}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteFeedItem(item.id)}
                      className="shrink-0 min-h-[34px] px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa bài này</span>
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3 shadow-xs"
                >
                  {/* Header: Verified Teacher Identity + Confidence + Signals */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black flex items-center gap-1 ${
                            isLife
                              ? 'bg-emerald-100 text-emerald-900'
                              : isPro
                              ? 'bg-blue-100 text-blue-900'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <GraduationCap className="w-3 h-3" />
                          {isLife
                            ? 'GV GDTC THẬT · ĐỜI SỐNG SÂN TRƯỜNG'
                            : isPro
                            ? 'GV GDTC THẬT · CHUYÊN MÔN NGHỀ'
                            : 'CẦN XEM THÊM'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-800 text-[10px] font-black">
                          Độ xác thực GV: {item.teacherConfidence}%
                        </span>
                      </div>
                      <div className="text-sm font-black text-slate-900 flex items-center gap-2 flex-wrap">
                        <span>{item.authorName}</span>
                        {item.schoolOrGroupHint && (
                          <span className="text-xs font-bold text-slate-500">· {item.schoolOrGroupHint}</span>
                        )}
                      </div>
                      {item.signals.length > 0 && (
                        <div className="text-[11px] font-semibold text-emerald-800">
                          Dấu hiệu nhận diện: {item.signals.join(' · ')}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      {item.postUrl && (
                        <a
                          href={item.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold flex items-center gap-1 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Mở bài viết</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSaveTeacherToContacts(item)}
                        disabled={isAlreadySaved}
                        className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1 transition ${
                          isAlreadySaved
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                        }`}
                      >
                        {isAlreadySaved ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Đã lưu Danh bạ</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Lưu GV Thật</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFeedItem(item.id)}
                        className="min-h-[34px] p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Xóa khỏi danh sách"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Original Post Quote */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                    {item.rawContent}
                  </div>

                  {/* 2 Sincere Relationship-Building Replies (0% selling) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 flex flex-col gap-2">
                      <div className="text-[11px] font-black text-emerald-900 flex items-center gap-1">
                        <MessageCircleHeart className="w-3.5 h-3.5 text-emerald-700" />
                        <span>1. Lời cảm ơn bài chia sẻ (Xây thiện cảm · 0% bán hàng)</span>
                      </div>
                      <textarea
                        rows={4}
                        value={item.thankYouReply}
                        onChange={(e) => handleUpdateReplyText(item.id, 'thankYouReply', e.target.value)}
                        className="w-full rounded-lg border border-emerald-200 bg-white p-2 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopyReply(item, 'thanks')}
                        className="w-full min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedId === `${item.id}_thanks` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedId === `${item.id}_thanks` ? 'Đã sao chép lời cảm ơn!' : 'Copy lời cảm ơn thầy/cô'}
                        </span>
                      </button>
                    </div>

                    <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3 flex flex-col gap-2">
                      <div className="text-[11px] font-black text-sky-900 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-sky-700" />
                        <span>2. Hỏi thăm chuyên môn sâu (Gợi mở kết nối thân thiết)</span>
                      </div>
                      <textarea
                        rows={4}
                        value={item.deepenRelationReply}
                        onChange={(e) => handleUpdateReplyText(item.id, 'deepenRelationReply', e.target.value)}
                        className="w-full rounded-lg border border-sky-200 bg-white p-2 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopyReply(item, 'deepen')}
                        className="w-full min-h-[36px] rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedId === `${item.id}_deepen` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedId === `${item.id}_deepen` ? 'Đã sao chép câu hỏi thăm!' : 'Copy câu hỏi thăm đồng nghiệp'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Guided Quick Interaction Bar */}
                  {prefs.guidedFollowMode && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-extrabold text-slate-500 mr-1">
                        Đánh dấu tương tác với thầy/cô:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleItemAction(item.id, 'likedHeart')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer ${
                          item.likedHeart
                            ? 'bg-rose-600 text-white'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{item.likedHeart ? 'Đã thả tim / Like' : 'Thả tim / Like'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleItemAction(item.id, 'commentedThanks')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer ${
                          item.commentedThanks
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{item.commentedThanks ? 'Đã bình luận cảm ơn' : 'Bình luận cảm ơn'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleItemAction(item.id, 'followedAuthor')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer ${
                          item.followedAuthor
                            ? 'bg-indigo-600 text-white'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{item.followedAuthor ? 'Đã theo dõi' : 'Theo dõi thầy/cô'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleItemAction(item.id, 'sharedPost')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer ${
                          item.sharedPost
                            ? 'bg-blue-600 text-white'
                            : 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{item.sharedPost ? 'Đã chia sẻ ủng hộ' : 'Chia sẻ bài'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section C: Danh Bạ Thầy Cô GDTC Thật (Relationship CRM) */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-indigo-600" />
            <div>
              <h4 className="text-sm font-black text-slate-900">
                Danh Bạ Thầy Cô GDTC Thật Đang Theo Dõi &amp; Gắn Kết ({contacts.length})
              </h4>
              <p className="text-[11px] text-slate-500">
                Chỉ lưu giáo viên đang công tác thực tế (0% tài khoản bán hàng) để bạn ghé thả tim, hỏi thăm và xây quan hệ bền vững.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAddContactForm((v) => !v)}
            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm thầy/cô thủ công</span>
          </button>
        </div>

        {showAddContactForm && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Tên thầy/cô (VD: Thầy Nam)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
            />
            <input
              type="text"
              value={manualSchool}
              onChange={(e) => setManualSchool(e.target.value)}
              placeholder="Trường / Cấp học"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
            />
            <input
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="Link Facebook / Zalo (tùy chọn)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
            />
            <div className="flex items-center gap-1.5">
              <select
                value={manualPlatform}
                onChange={(e) => setManualPlatform(e.target.value as 'facebook' | 'zalo')}
                className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-bold text-slate-700"
              >
                <option value="facebook">FB</option>
                <option value="zalo">Zalo</option>
              </select>
              <button
                type="button"
                onClick={handleManualAddContact}
                className="flex-1 min-h-[34px] px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Lưu
              </button>
            </div>
          </div>
        )}

        {contacts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
            Khi lọc được bài viết của giáo viên GDTC thật ở trên, bấm <strong>"Lưu GV Thật"</strong> để xây dựng danh bạ đồng nghiệp chất lượng cao của riêng bạn.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
            {contacts.map((c) => {
              const warmth = WARMTH_META[c.warmthStage];
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black text-slate-900">{c.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-black ${warmth.badgeClass}`}
                        >
                          {warmth.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {c.schoolOrRole} · {c.topicInterest}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {c.profileOrGroupUrl && (
                        <a
                          href={c.profileOrGroupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-blue-700 transition"
                          title="Mở trang / bài viết của thầy cô"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(c.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Xóa khỏi danh bạ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleBumpContactStat(c.id, 'heartsGiven')}
                      className="px-2 py-1 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Heart className="w-3 h-3" />
                      <span>+1 Tim ({c.heartsGiven})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBumpContactStat(c.id, 'commentsGiven')}
                      className="px-2 py-1 rounded-lg bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <MessageCircleHeart className="w-3 h-3" />
                      <span>+1 Cảm ơn ({c.commentsGiven})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBumpContactStat(c.id, 'sharesGiven')}
                      className="px-2 py-1 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-blue-700 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>+1 Chia sẻ ({c.sharesGiven})</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
