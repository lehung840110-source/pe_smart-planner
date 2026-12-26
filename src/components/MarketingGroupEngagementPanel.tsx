import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  MessageCircle,
  HeartHandshake,
  Share2,
  Send,
  Mail,
  ExternalLink,
  Plus,
  Trash2,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Link2,
  Wand2,
  Users,
  BookmarkCheck,
  Clock,
  ArrowUpRight,
  Radar,
} from 'lucide-react';
import { DEFAULT_MARKETING_LINKS } from '../data/marketingPostLibrary';
import {
  COLLEAGUE_INVITE_TEMPLATES,
  DailyPresenceStats,
  GROUP_REPLY_SCENARIOS,
  GROUP_VALUE_POST_TEMPLATES,
  GroupEngagementChannel,
  GroupValuePostTemplate,
  SentColleagueInviteLog,
  TrackedCommunityGroup,
  appendSentColleagueInvite,
  bumpDailyPresenceStat,
  loadDailyPresenceStats,
  loadSentColleagueInvites,
  loadTrackedCommunityGroups,
  matchCuratedGroupReply,
  saveTrackedCommunityGroups,
} from '../data/marketingGroupEngagementHub';
import {
  GeneratedGroupReplyPack,
  generateGroupMemberReplyWithAI,
} from '../services/adminMarketingService';
import { getCachedAccessTokenSync, googleGmailReadAndSendSignIn } from '../services/googleAuth';
import {
  ADMIN_NOTIFICATION_EMAIL,
  isSmartPlanMailboxReady,
  sendEmailViaGmailApi,
} from '../services/googleGmailService';
import { MarketingTeacherRadarPanel } from './MarketingTeacherRadarPanel';
import { getAutoSeaSchoolHashtags, mergeHashtagList } from '../data/seaPeHashtags';
import { InternationalPostingTimeWidget } from './InternationalPostingTimeWidget';
import type { InternationalTargetRegionId } from '../data/internationalPostingTimes';

interface MarketingGroupEngagementPanelProps {
  authToken?: string | null;
  verifiedPageLink?: string;
  selectedIntlRegion?: InternationalTargetRegionId;
  onChangeIntlRegion?: (region: InternationalTargetRegionId) => void;
  onScheduleInternationalSlot?: (timestampMs: number, summaryLabel: string) => void;
  onEnsureCloudAdminAuth?: () => Promise<void>;
  onLoadIntoComposer: (payload: {
    title: string;
    fanpageContent: string;
    firstCommentCta: string;
    hashtags: string[];
    attachLink: string;
  }) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type SubTabId = 'radar' | 'reply' | 'value_posts' | 'groups_invite';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSafeInviteHtml(plainBody: string, appLink: string): string {
  const escaped = escapeHtml(plainBody);
  const linkified = escaped.replace(
    /(https:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#0284c7;font-weight:600;text-decoration:underline;">$1</a>'
  );
  const paragraphs = linkified
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12px 0;line-height:1.65;color:#1e293b;">${p.replace(/\n/g, '<br/>')}</p>`)
    .join('');

  const safeCtaUrl = /^https:\/\//i.test(appLink) ? escapeHtml(appLink) : 'https://pe-smart-planner.vercel.app/';

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:12px;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
        <div style="font-size:13px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">
          PE SmartPlan 2.0 · Cộng đồng Giáo viên GDTC
        </div>
        <div style="font-size:15px;">
          ${paragraphs}
        </div>
        <div style="margin-top:20px;padding-top:16px;border-top:1px solid #e2e8f0;">
          <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#059669;color:#ffffff;font-weight:700;font-size:14px;padding:10px 18px;border-radius:8px;text-decoration:none;">
            Trải nghiệm miễn phí 120 ngày →
          </a>
        </div>
      </div>
    </div>
  `.trim();
}

function normalizeSafeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function getTodayVnDateStr(): string {
  const vn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const MarketingGroupEngagementPanel: React.FC<MarketingGroupEngagementPanelProps> = ({
  authToken,
  verifiedPageLink,
  selectedIntlRegion,
  onChangeIntlRegion,
  onScheduleInternationalSlot,
  onEnsureCloudAdminAuth,
  onLoadIntoComposer,
  onNotify,
}) => {
  const [localIntlRegion, setLocalIntlRegion] = useState<InternationalTargetRegionId>('sea_plus8');
  const activeIntlRegion = selectedIntlRegion ?? localIntlRegion;
  const handleSelectIntlRegion = (reg: InternationalTargetRegionId) => {
    setLocalIntlRegion(reg);
    onChangeIntlRegion?.(reg);
  };
  const [subTab, setSubTab] = useState<SubTabId>('radar');
  const [presenceStats, setPresenceStats] = useState<DailyPresenceStats>(() => loadDailyPresenceStats());

  // Shared links
  const [appLink, setAppLink] = useState<string>(DEFAULT_MARKETING_LINKS[0] || 'https://pe-smart-planner.vercel.app/');
  const [fanpageLink, setFanpageLink] = useState<string>(
    verifiedPageLink && verifiedPageLink.startsWith('http')
      ? verifiedPageLink
      : 'https://www.facebook.com/'
  );

  // Sub-tab 1: Member Reply Assistant
  const [replyChannel, setReplyChannel] = useState<GroupEngagementChannel>('facebook');
  const [memberPostInput, setMemberPostInput] = useState<string>('');
  const [isGeneratingReply, setIsGeneratingReply] = useState<boolean>(false);
  const [replyPack, setReplyPack] = useState<GeneratedGroupReplyPack>(() =>
    matchCuratedGroupReply(
      GROUP_REPLY_SCENARIOS[0].triggerExample,
      DEFAULT_MARKETING_LINKS[0] || 'https://pe-smart-planner.vercel.app/',
      verifiedPageLink || 'https://www.facebook.com/'
    )
  );
  const [replySourceLabel, setReplySourceLabel] = useState<'curated' | 'ai'>('curated');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Sub-tab 2: Value-first posts for FB & Zalo
  const [valueChannelFilter, setValueChannelFilter] = useState<'all' | 'facebook' | 'zalo'>('all');
  const [cardPreviewChannel, setCardPreviewChannel] = useState<Record<string, 'facebook' | 'zalo'>>({});

  // Sub-tab 3: Tracked FB/Zalo Groups + Colleague Invite (Gmail / Messenger / Zalo)
  const [trackedGroups, setTrackedGroups] = useState<TrackedCommunityGroup[]>(() =>
    loadTrackedCommunityGroups()
  );
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupPlatform, setNewGroupPlatform] = useState<GroupEngagementChannel>('zalo');
  const [newGroupUrl, setNewGroupUrl] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState('');

  const [selectedInviteTemplateId, setSelectedInviteTemplateId] = useState<string>(
    COLLEAGUE_INVITE_TEMPLATES[0].id
  );
  const [recipientName, setRecipientName] = useState<string>('Thầy/Cô');
  const [recipientEmailsRaw, setRecipientEmailsRaw] = useState<string>('');
  const [inviteSubject, setInviteSubject] = useState<string>(COLLEAGUE_INVITE_TEMPLATES[0].emailSubject);
  const [inviteBody, setInviteBody] = useState<string>(COLLEAGUE_INVITE_TEMPLATES[0].messageBody);
  const [isSendingGmail, setIsSendingGmail] = useState<boolean>(false);
  const [sentInvites, setSentInvites] = useState<SentColleagueInviteLog[]>(() => loadSentColleagueInvites());

  const fillTemplatePlaceholders = (text: string, customName?: string): string => {
    const cleanApp = (appLink || 'https://pe-smart-planner.vercel.app/').trim();
    const cleanPage = (fanpageLink || 'https://www.facebook.com/').trim();
    const cleanName = (customName ?? recipientName).trim() || 'Thầy/Cô';
    return text
      .replace(/\{\{APP_LINK\}\}/g, cleanApp)
      .replace(/\{\{FANPAGE_LINK\}\}/g, cleanPage)
      .replace(/\{\{RECIPIENT_NAME\}\}/g, cleanName);
  };

  const copyWithFeedback = async (
    key: string,
    text: string,
    statField?: 'repliesCopied' | 'valuePostsShared' | 'invitesSent',
    successMsg?: string
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
      if (statField) {
        setPresenceStats(bumpDailyPresenceStat(statField));
      }
      onNotify('success', successMsg || 'Đã sao chép vào bộ nhớ tạm — dán ngay vào nhóm Facebook/Zalo!');
    } catch {
      onNotify('error', 'Không thể tự động sao chép. Vui lòng bôi đen nội dung để copy thủ công.');
    }
  };

  // Sub-tab 1 handlers
  const handleSelectScenarioChip = (scenarioIdx: number) => {
    const sc = GROUP_REPLY_SCENARIOS[scenarioIdx];
    if (!sc) return;
    setMemberPostInput(sc.triggerExample);
    setReplyPack({
      scenarioTitle: sc.categoryLabel,
      pureHelpful: fillTemplatePlaceholders(sc.pureHelpful),
      valueWithLink: fillTemplatePlaceholders(sc.valueWithLink),
      zaloShort: fillTemplatePlaceholders(sc.zaloShort),
    });
    setReplySourceLabel('curated');
  };

  const handleInstantMatchReply = () => {
    if (!memberPostInput.trim()) {
      onNotify('info', 'Hãy dán câu hỏi/bài đăng của thành viên hoặc bấm chọn 1 tình huống mẫu bên trên.');
      return;
    }
    const matched = matchCuratedGroupReply(memberPostInput, appLink, fanpageLink);
    setReplyPack(matched);
    setReplySourceLabel('curated');
    onNotify('success', `Đã khớp nhanh kịch bản: "${matched.scenarioTitle}". Bạn có thể chỉnh sửa trực tiếp trước khi copy.`);
  };

  const handleGenerateReplyAI = async () => {
    const trimmed = memberPostInput.trim();
    if (!trimmed) {
      onNotify('info', 'Vui lòng dán bài đăng hoặc câu hỏi của thành viên nhóm Facebook/Zalo trước.');
      return;
    }
    setIsGeneratingReply(true);
    try {
      if (onEnsureCloudAdminAuth) {
        try {
          await onEnsureCloudAdminAuth();
        } catch {}
      }
      const generated = await generateGroupMemberReplyWithAI(
        {
          memberPost: trimmed,
          platform: replyChannel,
          attachLink: appLink,
          fanpageLink,
        },
        authToken
      );
      setReplyPack(generated);
      setReplySourceLabel('ai');
      onNotify('success', 'AI đã soạn xong 3 kiểu bình luận tự nhiên, đúng ngữ cảnh câu hỏi của thành viên!');
    } catch (err: any) {
      const fallback = matchCuratedGroupReply(trimmed, appLink, fanpageLink);
      setReplyPack(fallback);
      setReplySourceLabel('curated');
      onNotify(
        'info',
        `AI tạm bận (${String(err?.message || '').slice(0, 90)}), hệ thống đã tự chuyển sang kho phản hồi chuẩn "${fallback.scenarioTitle}" để bạn dùng ngay.`
      );
    } finally {
      setIsGeneratingReply(false);
    }
  };

  // Sub-tab 2 filtered list
  const filteredValuePosts = useMemo(() => {
    if (valueChannelFilter === 'all') return GROUP_VALUE_POST_TEMPLATES;
    return GROUP_VALUE_POST_TEMPLATES.filter(
      (p) => p.recommendedChannel === 'both' || p.recommendedChannel === valueChannelFilter
    );
  }, [valueChannelFilter]);

  const handleLoadValuePostToComposer = (tpl: GroupValuePostTemplate) => {
    const mergedTags = mergeHashtagList(tpl.hashtags, getAutoSeaSchoolHashtags('all'), 15);
    onLoadIntoComposer({
      title: tpl.title,
      fanpageContent: fillTemplatePlaceholders(tpl.facebookContent),
      firstCommentCta: fillTemplatePlaceholders(tpl.facebookFirstComment),
      hashtags: mergedTags,
      attachLink: appLink,
    });
  };

  // Sub-tab 3 handlers
  const handleAddTrackedGroup = () => {
    const name = newGroupName.trim();
    const safeUrl = normalizeSafeExternalUrl(newGroupUrl);
    if (!name) {
      onNotify('error', 'Vui lòng nhập tên nhóm Facebook hoặc nhóm Zalo.');
      return;
    }
    if (!safeUrl) {
      onNotify('error', 'Link nhóm không hợp lệ (ví dụ: https://zalo.me/g/... hoặc https://www.facebook.com/groups/...).');
      return;
    }
    const newItem: TrackedCommunityGroup = {
      id: `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.slice(0, 120),
      platform: newGroupPlatform,
      url: safeUrl,
      memberLabel: newGroupMembers.trim().slice(0, 40) || (newGroupPlatform === 'zalo' ? 'Nhóm Zalo GV' : 'Nhóm FB GV'),
      todayRepliesCount: 0,
      lastActiveDateStr: getTodayVnDateStr(),
      lastPostSharedAtMs: 0,
      notes: '',
    };
    const next = [newItem, ...trackedGroups];
    setTrackedGroups(next);
    saveTrackedCommunityGroups(next);
    setNewGroupName('');
    setNewGroupUrl('');
    setNewGroupMembers('');
    onNotify('success', `Đã thêm nhóm "${newItem.name}" vào danh sách tăng hiện diện hàng ngày.`);
  };

  const handleBumpGroupInteraction = (groupId: string) => {
    const today = getTodayVnDateStr();
    const next = trackedGroups.map((g) => {
      if (g.id !== groupId) return g;
      const baseCount = g.lastActiveDateStr === today ? g.todayRepliesCount : 0;
      return {
        ...g,
        todayRepliesCount: baseCount + 1,
        lastActiveDateStr: today,
      };
    });
    setTrackedGroups(next);
    saveTrackedCommunityGroups(next);
    setPresenceStats(bumpDailyPresenceStat('repliesCopied'));
  };

  const handleDeleteTrackedGroup = (groupId: string) => {
    const next = trackedGroups.filter((g) => g.id !== groupId);
    setTrackedGroups(next);
    saveTrackedCommunityGroups(next);
  };

  const handleSelectInviteTemplate = (tplId: string) => {
    const tpl = COLLEAGUE_INVITE_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setSelectedInviteTemplateId(tpl.id);
    setInviteSubject(tpl.emailSubject);
    setInviteBody(tpl.messageBody);
  };

  const handleSendInviteViaGmail = async () => {
    const rawList = recipientEmailsRaw
      .split(/[,;\n\s]+/)
      .map((e) => e.trim())
      .filter(Boolean);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validEmails = Array.from(new Set(rawList.filter((e) => emailRegex.test(e)))).slice(0, 10);

    if (validEmails.length === 0) {
      onNotify('error', 'Vui lòng nhập ít nhất 1 địa chỉ Email đồng nghiệp hợp lệ (tối đa 10 email/lượt để tránh bị đánh dấu spam).');
      return;
    }

    const finalSubject = fillTemplatePlaceholders(inviteSubject).trim();
    const finalBody = fillTemplatePlaceholders(inviteBody).trim();
    if (!finalSubject || !finalBody) {
      onNotify('error', 'Tiêu đề và nội dung thư mời không được để trống.');
      return;
    }

    setIsSendingGmail(true);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        // Ensure Gmail OAuth token inside user click gesture
        let token = getCachedAccessTokenSync();
        if (!token) {
          const signInRes = await googleGmailReadAndSendSignIn();
          token = signInRes?.accessToken || null;
        }
        if (!token) {
          onNotify('info', 'Bạn đã đóng cửa sổ cấp quyền Gmail. Bấm lại khi sẵn sàng gửi thư mời.');
          return;
        }
      }

      const htmlBody = buildSafeInviteHtml(finalBody, appLink);
      let successCount = 0;
      let usedSmtp = false;
      let latestLogs = sentInvites;

      for (const email of validEmails) {
        const res = await sendEmailViaGmailApi({
          to: email,
          subject: finalSubject,
          htmlBody,
        });
        if (res.transport === 'smtp_smartplan') usedSmtp = true;
        successCount += 1;
        latestLogs = appendSentColleagueInvite({
          recipientName: recipientName.trim() || 'Đồng nghiệp GDTC',
          recipientContact: email,
          channel: 'email',
        });
        setPresenceStats(bumpDailyPresenceStat('invitesSent'));
      }

      setSentInvites(latestLogs);
      setRecipientEmailsRaw('');
      onNotify(
        'success',
        `Đã gửi thành công ${successCount} thư mời cá nhân ${usedSmtp ? `từ ${ADMIN_NOTIFICATION_EMAIL}` : 'qua Gmail'}! Đồng nghiệp có thể bấm link dùng thử miễn phí 120 ngày ngay.`
      );
    } catch (err: any) {
      onNotify('error', `Chưa gửi được Email qua Gmail: ${String(err?.message || 'Vui lòng thử cấp quyền Gmail lại.')}`);
    } finally {
      setIsSendingGmail(false);
    }
  };

  const handleCopyInviteForChat = async (channel: 'messenger' | 'zalo') => {
    const finalBody = fillTemplatePlaceholders(inviteBody).trim();
    if (!finalBody) return;
    await copyWithFeedback(
      `invite_${channel}`,
      finalBody,
      'invitesSent',
      `Đã sao chép lời mời gửi ${channel === 'zalo' ? 'Zalo' : 'Messenger'} — dán vào khung chat với đồng nghiệp ngay!`
    );
    const updatedLogs = appendSentColleagueInvite({
      recipientName: recipientName.trim() || 'Đồng nghiệp GDTC',
      recipientContact: channel === 'zalo' ? 'Nhắn Zalo 1 chạm' : 'Nhắn Messenger 1 chạm',
      channel,
    });
    setSentInvites(updatedLogs);
  };

  const todayVn = getTodayVnDateStr();

  return (
    <div className="space-y-4">
      {/* Live International Polite Posting Time Bar */}
      <InternationalPostingTimeWidget
        compact
        selectedRegion={activeIntlRegion}
        onChangeRegion={handleSelectIntlRegion}
        onPickScheduleTimestamp={onScheduleInternationalSlot}
      />

      {/* Top Compliance & Daily Presence Banner */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/90 via-emerald-50/70 to-sky-50/80 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Tăng Hiện Diện Nhóm Facebook &amp; Zalo · Thu Hút Bằng Giá Trị Thật
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed mt-0.5">
                <span className="font-bold text-teal-800">100% an toàn chính sách FB/Zalo:</span> Không dùng bot quét hay tự động kết bạn gây khóa tài khoản. AI chuẩn bị sẵn bình luận giúp đồng nghiệp &amp; bài tặng tài nguyên kèm link lợi ích — bạn chỉ cần 1 chạm Copy &amp; Dán tự nhiên.
              </p>
            </div>
          </div>

          {/* Daily KPI counters */}
          <div className="grid grid-cols-3 gap-2 shrink-0">
            <div className="rounded-xl bg-white/90 border border-teal-200 px-2.5 py-1.5 text-center">
              <div className="text-base font-black text-teal-700">{presenceStats.repliesCopied}</div>
              <div className="text-[10px] font-bold text-slate-600 leading-tight">Bình luận hôm nay</div>
            </div>
            <div className="rounded-xl bg-white/90 border border-sky-200 px-2.5 py-1.5 text-center">
              <div className="text-base font-black text-sky-700">{presenceStats.valuePostsShared}</div>
              <div className="text-[10px] font-bold text-slate-600 leading-tight">Bài giá trị đã copy</div>
            </div>
            <div className="rounded-xl bg-white/90 border border-indigo-200 px-2.5 py-1.5 text-center">
              <div className="text-base font-black text-indigo-700">{presenceStats.invitesSent}</div>
              <div className="text-[10px] font-bold text-slate-600 leading-tight">Thư mời đã gửi</div>
            </div>
          </div>
        </div>

        {/* Shared Benefit Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-teal-200/70">
          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1 flex items-center gap-1">
              <Link2 className="w-3.5 h-3.5 text-teal-700" />
              Link lợi ích đính kèm (tự chèn vào mẫu trả lời &amp; bài tặng):
            </label>
            <select
              value={appLink}
              onChange={(e) => setAppLink(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {DEFAULT_MARKETING_LINKS.map((link) => (
                <option key={link} value={link}>
                  {link}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-extrabold text-slate-700 mb-1 flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5 text-blue-700" />
              Link Fanpage Facebook của bạn (tùy chọn gắn cuối thư mời / bài nhóm):
            </label>
            <input
              type="url"
              value={fanpageLink}
              onChange={(e) => setFanpageLink(e.target.value)}
              placeholder="https://www.facebook.com/ten-fanpage-cua-ban"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2.5">
        {[
          {
            id: 'radar' as const,
            label: '1. Radar Lọc GV Thật & Kết Nối (Bỏ bán hàng)',
            icon: Radar,
          },
          {
            id: 'reply' as const,
            label: '2. Trả lời bài thành viên (Kèm link lợi ích)',
            icon: MessageCircle,
          },
          {
            id: 'value_posts' as const,
            label: `3. Kho bài thu hút FB & Zalo (${GROUP_VALUE_POST_TEMPLATES.length})`,
            icon: Sparkles,
          },
          {
            id: 'groups_invite' as const,
            label: `4. Nhóm Zalo/FB & Thư mời (${trackedGroups.length})`,
            icon: Mail,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                active
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ===================== SUB-TAB 0: REAL PE TEACHER RADAR & RELATIONSHIP BUILDER ===================== */}
      {subTab === 'radar' && (
        <MarketingTeacherRadarPanel
          authToken={authToken}
          onEnsureCloudAdminAuth={onEnsureCloudAdminAuth}
          onBumpDailyReply={() => setPresenceStats(bumpDailyPresenceStat('repliesCopied'))}
          onNotify={onNotify}
        />
      )}

      {/* ===================== SUB-TAB 1: AI REPLY TO MEMBER POSTS ===================== */}
      {subTab === 'reply' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-slate-900">
                Dán câu hỏi / bài tâm sự của thành viên trong nhóm Facebook hoặc Zalo:
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReplyChannel('facebook')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                    replyChannel === 'facebook'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Nhóm Facebook
                </button>
                <button
                  type="button"
                  onClick={() => setReplyChannel('zalo')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                    replyChannel === 'zalo'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Nhóm Zalo
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={memberPostInput}
              onChange={(e) => setMemberPostInput(e.target.value)}
              placeholder='Ví dụ: "Thầy cô nào có giáo án GDTC lớp 4 tuần 12 hoặc mẹo sửa Word không bị vỡ bảng chia sẻ giúp em với ạ..."'
              className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />

            {/* Quick scenario buttons */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500">
                Hoặc bấm nhanh 1 tình huống thầy cô hay đăng trong nhóm:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GROUP_REPLY_SCENARIOS.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSelectScenarioChip(idx)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-300 text-[11px] font-bold text-slate-700 hover:text-teal-800 transition cursor-pointer"
                  >
                    {sc.categoryLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleGenerateReplyAI}
                disabled={isGeneratingReply}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-2 shadow-xs transition cursor-pointer"
              >
                {isGeneratingReply ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                <span>{isGeneratingReply ? 'AI đang soạn 3 kiểu phản hồi...' : 'AI viết 3 kiểu bình luận hữu ích'}</span>
              </button>

              <button
                type="button"
                onClick={handleInstantMatchReply}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Gợi ý tức thì từ kho (0 giây)</span>
              </button>
            </div>
          </div>

          {/* 3 Generated Reply Cards */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>
                  Bộ 3 bình luận sẵn sàng cho: <span className="text-teal-700">{replyPack.scenarioTitle}</span>
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                  replySourceLabel === 'ai'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {replySourceLabel === 'ai' ? 'AI tùy biến theo bài' : 'Kho kịch bản chuẩn'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Card 1: Pure Helpful */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-emerald-900">1. Giúp thật 100% (0 link)</div>
                    <div className="text-[11px] text-emerald-800/80">
                      Xây uy tín chuyên môn trong nhóm kiểm duyệt gắt
                    </div>
                  </div>
                </div>
                <textarea
                  rows={6}
                  value={replyPack.pureHelpful}
                  onChange={(e) => setReplyPack((prev) => ({ ...prev, pureHelpful: e.target.value }))}
                  className="w-full flex-1 rounded-xl border border-emerald-200 bg-white p-2.5 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() =>
                    copyWithFeedback(
                      'reply_pure',
                      replyPack.pureHelpful,
                      'repliesCopied',
                      'Đã copy bình luận giúp thật (0 link) — dán vào bài của thành viên ngay!'
                    )
                  }
                  className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {copiedKey === 'reply_pure' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey === 'reply_pure' ? 'Đã sao chép!' : 'Copy bình luận 0 link'}</span>
                </button>
              </div>

              {/* Card 2: Value + Benefit Link */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-3.5 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-blue-900">2. Giúp + Link lợi ích tự nhiên</div>
                    <div className="text-[11px] text-blue-800/80">
                      Giải quyết đúng việc + tặng 120 ngày miễn phí
                    </div>
                  </div>
                </div>
                <textarea
                  rows={6}
                  value={replyPack.valueWithLink}
                  onChange={(e) => setReplyPack((prev) => ({ ...prev, valueWithLink: e.target.value }))}
                  className="w-full flex-1 rounded-xl border border-blue-200 bg-white p-2.5 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() =>
                    copyWithFeedback(
                      'reply_link',
                      replyPack.valueWithLink,
                      'repliesCopied',
                      'Đã copy bình luận kèm link lợi ích — dán ngay dưới câu hỏi của đồng nghiệp!'
                    )
                  }
                  className="w-full min-h-[38px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {copiedKey === 'reply_link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey === 'reply_link' ? 'Đã sao chép!' : 'Copy bình luận kèm link'}</span>
                </button>
              </div>

              {/* Card 3: Zalo Short */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-3.5 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-sky-900">3. Bản gọn ấm áp cho Nhóm Zalo</div>
                    <div className="text-[11px] text-sky-800/80">
                      Ngắn 2–3 câu dễ đọc trên điện thoại, thân thiện
                    </div>
                  </div>
                </div>
                <textarea
                  rows={6}
                  value={replyPack.zaloShort}
                  onChange={(e) => setReplyPack((prev) => ({ ...prev, zaloShort: e.target.value }))}
                  className="w-full flex-1 rounded-xl border border-sky-200 bg-white p-2.5 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() =>
                    copyWithFeedback(
                      'reply_zalo',
                      replyPack.zaloShort,
                      'repliesCopied',
                      'Đã copy tin nhắn phản hồi ngắn gọn cho nhóm Zalo!'
                    )
                  }
                  className="w-full min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {copiedKey === 'reply_zalo' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey === 'reply_zalo' ? 'Đã sao chép!' : 'Copy bản Nhóm Zalo'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== SUB-TAB 2: HIGH-VALUE ATTRACTION POSTS (FB & ZALO) ===================== */}
      {subTab === 'value_posts' && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-700">
              <strong className="text-slate-900">Chiến lược cho giá trị trước — gắn link lợi ích khéo léo:</strong>{' '}
              Mỗi bài đều có sẵn 2 phiên bản riêng cho <strong>Nhóm Facebook (+ Bình luận #1 gắn link)</strong> và{' '}
              <strong>Nhóm Zalo</strong>.
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'all' as const, label: 'Tất cả' },
                { id: 'facebook' as const, label: 'Nhóm Facebook' },
                { id: 'zalo' as const, label: 'Nhóm Zalo' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setValueChannelFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    valueChannelFilter === f.id
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {filteredValuePosts.map((tpl) => {
              const activeFormat =
                cardPreviewChannel[tpl.id] ||
                (tpl.recommendedChannel === 'zalo' ? 'zalo' : 'facebook');
              const fbText = fillTemplatePlaceholders(tpl.facebookContent);
              const fbComment = fillTemplatePlaceholders(tpl.facebookFirstComment);
              const zaloText = fillTemplatePlaceholders(tpl.zaloContent);
              const mergedSeaTags = mergeHashtagList(tpl.hashtags, getAutoSeaSchoolHashtags('all'), 14);
              const fbTextWithTags = `${fbText}\n\n${mergedSeaTags.join(' ')}`.trim();

              return (
                <div
                  key={tpl.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col gap-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-800 text-[10px] font-black">
                        {tpl.badge}
                      </span>
                      <h4 className="text-sm font-black text-slate-900 leading-snug">{tpl.title}</h4>
                      <p className="text-[11px] font-semibold text-emerald-700">
                        Lợi ích cho thành viên: {tpl.benefitSummary}
                      </p>
                    </div>
                  </div>

                  {/* Format switch per card */}
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setCardPreviewChannel((prev) => ({ ...prev, [tpl.id]: 'facebook' }))}
                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                        activeFormat === 'facebook'
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Bản Nhóm Facebook
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardPreviewChannel((prev) => ({ ...prev, [tpl.id]: 'zalo' }))}
                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                        activeFormat === 'zalo'
                          ? 'bg-white text-sky-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Bản Nhóm Zalo
                    </button>
                  </div>

                  {/* Content preview */}
                  {activeFormat === 'facebook' ? (
                    <div className="space-y-2 flex-1">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 whitespace-pre-line leading-relaxed max-h-56 overflow-y-auto">
                        {fbText}
                        <div className="mt-2 pt-2 border-t border-slate-200 text-[11px] font-bold text-blue-700">
                          {mergedSeaTags.join(' ')}
                        </div>
                      </div>
                      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-2.5 text-[11px] text-blue-950 whitespace-pre-line leading-relaxed">
                        <span className="font-black text-blue-800 block mb-0.5">
                          Bình luận #1 gắn link lợi ích (đăng ngay dưới bài để không bị bóp tương tác):
                        </span>
                        {fbComment}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3 text-xs text-slate-800 whitespace-pre-line leading-relaxed flex-1 max-h-64 overflow-y-auto">
                      {zaloText}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                    {activeFormat === 'facebook' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            copyWithFeedback(
                              `vp_fb_${tpl.id}`,
                              fbTextWithTags,
                              'valuePostsShared',
                              `Đã copy bài Facebook "${tpl.title}" (kèm bộ Hashtag GV Đông Nam Á) — dán ngay!`
                            )
                          }
                          className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          {copiedKey === `vp_fb_${tpl.id}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === `vp_fb_${tpl.id}` ? 'Đã copy bài + Hashtag ĐNÁ!' : 'Copy bài + Hashtag ĐNÁ'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyWithFeedback(
                              `vp_cmt_${tpl.id}`,
                              fbComment,
                              undefined,
                              'Đã copy Bình luận #1 gắn link lợi ích!'
                            )
                          }
                          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          {copiedKey === `vp_cmt_${tpl.id}` ? <Check className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
                          <span>Copy BL #1</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          copyWithFeedback(
                            `vp_zalo_${tpl.id}`,
                            zaloText,
                            'valuePostsShared',
                            `Đã copy bài Nhóm Zalo "${tpl.title}" — dán gửi vào nhóm Zalo ngay!`
                          )
                        }
                        className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedKey === `vp_zalo_${tpl.id}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === `vp_zalo_${tpl.id}` ? 'Đã copy bài Zalo!' : 'Copy gửi Nhóm Zalo'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleLoadValuePostToComposer(tpl)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer"
                      title="Đưa bài này sang tab Tạo Bài & Poster AI để tạo ảnh/video hoặc hẹn giờ Fanpage"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Tạo Poster / Hẹn giờ</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================== SUB-TAB 3: ZALO/FB GROUPS + COLLEAGUE INVITES ===================== */}
      {subTab === 'groups_invite' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Left: Tracked FB & Zalo Groups */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-600" />
                <h4 className="text-sm font-black text-slate-900">
                  Danh sách Nhóm Zalo &amp; Facebook cần hiện diện hàng ngày
                </h4>
              </div>
              <span className="text-[11px] font-bold text-slate-500">{trackedGroups.length} nhóm</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Tên nhóm (VD: GV GDTC Tiểu học...)"
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <select
                  value={newGroupPlatform}
                  onChange={(e) => setNewGroupPlatform(e.target.value as GroupEngagementChannel)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="zalo">Nhóm Zalo</option>
                  <option value="facebook">Nhóm Facebook</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="url"
                  value={newGroupUrl}
                  onChange={(e) => setNewGroupUrl(e.target.value)}
                  placeholder="Link nhóm: https://zalo.me/g/... hoặc facebook.com/groups/..."
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={handleAddTrackedGroup}
                  className="min-h-[36px] px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Lưu nhóm</span>
                </button>
              </div>
            </div>

            {trackedGroups.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 text-center space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Chưa lưu nhóm Zalo / Facebook nào</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Thêm sẵn link các nhóm Zalo tổ chuyên môn và nhóm Facebook giáo viên bạn đang tham gia để mở nhanh 1 chạm và đánh dấu lượt tương tác mỗi ngày.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {trackedGroups.map((grp) => {
                  const todayCount = grp.lastActiveDateStr === todayVn ? grp.todayRepliesCount : 0;
                  return (
                    <div
                      key={grp.id}
                      className="rounded-xl border border-slate-200 bg-white hover:border-teal-300 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                              grp.platform === 'zalo'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {grp.platform === 'zalo' ? 'ZALO' : 'FACEBOOK'}
                          </span>
                          <span className="text-xs font-black text-slate-900 truncate">{grp.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>Hôm nay đã tương tác: <strong className="text-teal-700">{todayCount} lượt</strong></span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={grp.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-[11px] font-extrabold flex items-center gap-1 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Mở nhóm</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleBumpGroupInteraction(grp.id)}
                          className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                        >
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          <span>+1 Đã bình luận</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTrackedGroup(grp.id)}
                          className="min-h-[34px] p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Xóa nhóm"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Personalized Colleague Invite via Gmail & Messenger/Zalo */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-indigo-600" />
                <h4 className="text-sm font-black text-slate-900">
                  Gửi Thư Mời Đồng Nghiệp (Email Gmail · Messenger · Zalo)
                </h4>
              </div>
            </div>

            {/* Template selector */}
            <div className="flex flex-wrap gap-1.5">
              {COLLEAGUE_INVITE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectInviteTemplate(tpl.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    selectedInviteTemplateId === tpl.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  {tpl.title}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Tên thầy/cô nhận lời mời:
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="VD: Thầy Nam / Cô Lan"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Email đồng nghiệp (nếu gửi qua Gmail):
                </label>
                <input
                  type="text"
                  value={recipientEmailsRaw}
                  onChange={(e) => setRecipientEmailsRaw(e.target.value)}
                  placeholder="email1@gmail.com, email2@gmail.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                Tiêu đề Email:
              </label>
              <input
                type="text"
                value={inviteSubject}
                onChange={(e) => setInviteSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                Nội dung thư mời (tự động điền tên &amp; link lợi ích):
              </label>
              <textarea
                rows={6}
                value={fillTemplatePlaceholders(inviteBody)}
                onChange={(e) => setInviteBody(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50/60 p-3 text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSendInviteViaGmail}
                disabled={isSendingGmail}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                {isSendingGmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                <span>{isSendingGmail ? 'Đang gửi Gmail...' : 'Gửi Email qua Gmail ngay'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyInviteForChat('messenger')}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
              >
                {copiedKey === 'invite_messenger' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy gửi Messenger</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyInviteForChat('zalo')}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
              >
                {copiedKey === 'invite_zalo' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy gửi Zalo</span>
              </button>
            </div>

            {/* Sent history to avoid duplicate invites */}
            {sentInvites.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
                <div className="text-[11px] font-extrabold text-slate-600 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Nhật ký đã mời gần đây (tránh gửi trùng cho cùng 1 đồng nghiệp):</span>
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1">
                  {sentInvites.slice(0, 8).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 text-[11px] text-slate-700 bg-white rounded-lg px-2.5 py-1 border border-slate-200/80"
                    >
                      <span className="font-bold truncate">
                        {log.recipientName} · <span className="font-normal text-slate-500">{log.recipientContact}</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-extrabold uppercase shrink-0">
                        {log.channel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl bg-amber-50/80 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Mẹo an toàn: Chỉ gửi thư mời cho đồng nghiệp đã quen biết hoặc từng trao đổi chuyên môn, tối đa 5–10 lượt/ngày để email luôn vào Hộp thư chính và giữ uy tín tốt nhất.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
