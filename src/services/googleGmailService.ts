import { getAccessToken } from './googleAuth';
import { auth } from '../firebase';

export const ADMIN_NOTIFICATION_EMAIL = 'quantri@smartplan.pro.vn';
export const SMARTPLAN_WEBMAIL_INBOX_URL = 'https://mail.smartplan.pro.vn/mail/inbox';
const ADMIN_OWNER_LEGACY_EMAIL = 'lehung840110@gmail.com';

const GMAIL_SEND_ENDPOINT = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

export interface SmartPlanMailboxStatus {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  fromEmail: string;
  fromName: string;
  webmailUrl: string;
}

let cachedMailboxStatus: { value: SmartPlanMailboxStatus; fetchedAt: number } | null = null;
const MAILBOX_STATUS_TTL_MS = 30_000;

export async function getSmartPlanMailboxStatus(forceRefresh = false): Promise<SmartPlanMailboxStatus> {
  const now = Date.now();
  if (!forceRefresh && cachedMailboxStatus && now - cachedMailboxStatus.fetchedAt < MAILBOX_STATUS_TTL_MS) {
    return cachedMailboxStatus.value;
  }
  const fallback: SmartPlanMailboxStatus = {
    configured: false,
    host: 'mail.smartplan.pro.vn',
    port: 465,
    secure: true,
    fromEmail: ADMIN_NOTIFICATION_EMAIL,
    fromName: 'PE SmartPlan 2.0',
    webmailUrl: SMARTPLAN_WEBMAIL_INBOX_URL,
  };
  try {
    const res = await fetch('/api/mail/status', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return fallback;
    const data = await res.json();
    const status: SmartPlanMailboxStatus = {
      configured: Boolean(data?.configured),
      host: String(data?.host || fallback.host),
      port: Number(data?.port || fallback.port),
      secure: data?.secure !== undefined ? Boolean(data.secure) : true,
      fromEmail: String(data?.fromEmail || fallback.fromEmail),
      fromName: String(data?.fromName || fallback.fromName),
      webmailUrl: String(data?.webmailUrl || fallback.webmailUrl),
    };
    cachedMailboxStatus = { value: status, fetchedAt: now };
    return status;
  } catch {
    return fallback;
  }
}

export async function isSmartPlanMailboxReady(forceRefresh = false): Promise<boolean> {
  const status = await getSmartPlanMailboxStatus(forceRefresh);
  return status.configured && Boolean(auth.currentUser);
}

async function getCurrentFirebaseIdToken(): Promise<string | null> {
  try {
    const fbUser = auth.currentUser;
    if (!fbUser) return null;
    const token = await fbUser.getIdToken();
    return token || null;
  } catch {
    return null;
  }
}

export async function sendSmartPlanTestEmail(targetEmail?: string): Promise<{
  ok: boolean;
  messageId?: string;
  fromEmail?: string;
  toEmail?: string;
  error?: string;
}> {
  const idToken = await getCurrentFirebaseIdToken();
  if (!idToken) {
    return {
      ok: false,
      error: 'Vui lòng đăng nhập tài khoản Quản trị viên Google trước khi gửi thư kiểm tra.',
    };
  }
  try {
    const res = await fetch('/api/mail/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Firebase-Id-Token': idToken,
      },
      body: JSON.stringify(targetEmail ? { to: targetEmail } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        ok: false,
        error: String(data?.error || `Gửi thư kiểm tra thất bại (${res.status}).`),
      };
    }
    return {
      ok: true,
      messageId: data.messageId,
      fromEmail: data.fromEmail || ADMIN_NOTIFICATION_EMAIL,
      toEmail: data.toEmail || targetEmail || ADMIN_NOTIFICATION_EMAIL,
    };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Không thể kết nối máy chủ gửi thư.',
    };
  }
}

export interface GmailAttachment {
  filename: string;
  mimeType: string;
  base64Data: string;
}

export interface SendGmailParams {
  to: string;
  subject: string;
  htmlBody: string;
  replyTo?: string;
  attachments?: GmailAttachment[];
}

export interface SendGmailResult {
  id: string;
  threadId?: string;
  transport?: 'smtp_smartplan' | 'gmail_api';
  fromEmail?: string;
}

/**
 * UTF-8 safe Base64 encoding for browser
 */
function utf8ToBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * UTF-8 safe Base64URL encoding required by Gmail API raw field
 */
function utf8ToBase64Url(input: string): string {
  return utf8ToBase64(input)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * RFC 2047 UTF-8 Base64 header encoding so Vietnamese subjects render properly
 */
function encodeMimeHeader(value: string): string {
  return `=?UTF-8?B?${utf8ToBase64(value)}?=`;
}

function wrapBase64(b64: string): string {
  return b64.replace(/\s+/g, '').replace(/(.{76})/g, '$1\r\n');
}

/**
 * Extract raw base64 + mimeType from a browser data URL (`data:image/jpeg;base64,...`)
 */
export function parseDataUrlAttachment(dataUrl: string, filename = 'anh-chuyen-khoan.jpg'): GmailAttachment | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec((dataUrl || '').trim());
  if (!match) return null;
  const mimeType = match[1];
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const finalName = filename.includes('.') ? filename : `${filename}.${ext}`;
  return {
    filename: finalName,
    mimeType,
    base64Data: match[2]
  };
}

/**
 * Send an HTML notification email (with optional attachments):
 * 1. Primary: Official SmartPlan SMTP mailbox (quantri@smartplan.pro.vn via /api/mail/send)
 * 2. Fallback: Authenticated user's Google Gmail API (if SMTP_PASS is not yet configured on server)
 */
export async function sendEmailViaGmailApi(params: SendGmailParams): Promise<SendGmailResult> {
  // 1. Try sending directly from official quantri@smartplan.pro.vn SMTP mailbox first
  const fbIdToken = await getCurrentFirebaseIdToken();
  if (fbIdToken) {
    try {
      const mailboxStatus = await getSmartPlanMailboxStatus();
      if (mailboxStatus.configured) {
        const smtpRes = await fetch('/api/mail/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Firebase-Id-Token': fbIdToken,
          },
          body: JSON.stringify({
            to: params.to,
            subject: params.subject,
            htmlBody: params.htmlBody,
            replyTo: params.replyTo || ADMIN_NOTIFICATION_EMAIL,
            attachments: params.attachments,
          }),
        });
        const smtpData = await smtpRes.json().catch(() => ({}));
        if (smtpRes.ok && smtpData?.success) {
          return {
            id: String(smtpData.id || `smtp_${Date.now()}`),
            transport: 'smtp_smartplan',
            fromEmail: String(smtpData.fromEmail || ADMIN_NOTIFICATION_EMAIL),
          };
        }
        // Only fall back to Gmail API if SMTP isn't configured or recipient wasn't eligible for non-admin relay
        const fallbackCodes = new Set(['SMTP_NOT_CONFIGURED', 'UNAUTHORIZED']);
        if (!fallbackCodes.has(String(smtpData?.code || ''))) {
          throw new Error(
            String(smtpData?.error || `Gửi thư từ ${ADMIN_NOTIFICATION_EMAIL} thất bại (${smtpRes.status}).`)
          );
        }
      }
    } catch (smtpErr: any) {
      // If SMTP explicitly returned a delivery/auth error, surface it unless it's a pure network miss
      if (smtpErr instanceof Error && smtpErr.message && !/Failed to fetch|NetworkError/i.test(smtpErr.message)) {
        throw smtpErr;
      }
    }
  }

  // 2. Fallback: Gmail OAuth API
  const token = await getAccessToken();
  if (!token) {
    throw new Error(
      `Chưa cấu hình mật khẩu hộp thư ${ADMIN_NOTIFICATION_EMAIL} (SMTP_PASS) trên máy chủ và chưa cấp quyền Gmail. Vui lòng thiết lập SMTP_PASS trong Secrets hoặc đăng nhập Google cấp quyền Gmail.`
    );
  }

  let rawMime: string;
  const hasAttachments = Boolean(params.attachments && params.attachments.length > 0);

  if (!hasAttachments) {
    const headers = [
      `To: ${params.to}`,
      `Subject: ${encodeMimeHeader(params.subject)}`,
      ...(params.replyTo ? [`Reply-To: ${params.replyTo}`] : []),
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64'
    ];
    const bodyBase64 = wrapBase64(utf8ToBase64(params.htmlBody));
    rawMime = `${headers.join('\r\n')}\r\n\r\n${bodyBase64}`;
  } else {
    const boundary = `pesmartplan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const headers = [
      `To: ${params.to}`,
      `Subject: ${encodeMimeHeader(params.subject)}`,
      ...(params.replyTo ? [`Reply-To: ${params.replyTo}`] : []),
      'MIME-Version: 1.0',
      `Content-Type: multipart/mixed; boundary="${boundary}"`
    ];

    const parts: string[] = [
      [
        `--${boundary}`,
        'Content-Type: text/html; charset="UTF-8"',
        'Content-Transfer-Encoding: base64',
        '',
        wrapBase64(utf8ToBase64(params.htmlBody))
      ].join('\r\n')
    ];

    for (const att of params.attachments || []) {
      parts.push(
        [
          `--${boundary}`,
          `Content-Type: ${att.mimeType}; name="${att.filename}"`,
          `Content-Disposition: attachment; filename="${att.filename}"`,
          'Content-Transfer-Encoding: base64',
          '',
          wrapBase64(att.base64Data)
        ].join('\r\n')
      );
    }

    rawMime = `${headers.join('\r\n')}\r\n\r\n${parts.join('\r\n')}\r\n--${boundary}--`;
  }

  const rawEncoded = utf8ToBase64Url(rawMime);

  const res = await fetch(GMAIL_SEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: rawEncoded })
  });

  if (!res.ok) {
    const errText = await res.text();
    let message = errText;
    try {
      const parsed = JSON.parse(errText);
      const apiMsg = parsed?.error?.message || '';
      if (apiMsg.includes('insufficient authentication scopes') || parsed?.error?.status === 'PERMISSION_DENIED') {
        message =
          'Tài khoản Google chưa cấp quyền gửi email (Gmail). Vui lòng đăng xuất Google và đăng nhập lại, sau đó tích chọn cấp quyền Gmail.';
      } else if (apiMsg) {
        message = apiMsg;
      }
    } catch {
      // keep raw error text
    }
    throw new Error(`Gửi email qua Gmail thất bại (${res.status}): ${message}`);
  }

  const data = await res.json();
  return {
    id: data.id,
    threadId: data.threadId,
    transport: 'gmail_api'
  };
}

/**
 * Build confirmation/notification email sent to lehung840110@gmail.com when a new teacher registers
 */
export function buildRegistrationNotificationEmail(info: {
  fullName: string;
  email: string;
  schoolName: string;
  registeredAt: number;
  confirmationCode: string;
}): SendGmailParams {
  const formattedDate = new Date(info.registeredAt).toLocaleString('vi-VN');
  const subject = `[PE SmartPlan] Xác nhận đăng ký tài khoản mới: ${info.fullName} (${info.email})`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #1d4ed8; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Thông Báo Đăng Ký Tài Khoản Giáo Viên Mới</h2>
        <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">PE SmartPlan 2.0 · Hệ thống soạn kế hoạch bài dạy GDTC Tiểu học</p>
      </div>
      <div style="padding: 20px 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p>Kính gửi Quản trị viên (<strong>${ADMIN_NOTIFICATION_EMAIL}</strong>),</p>
        <p>Một tài khoản giáo viên mới vừa đăng ký trên ứng dụng:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px;">
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold; width: 36%;">Họ và tên giáo viên</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${info.fullName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Email đăng ký</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${info.email}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Đơn vị / Trường học</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${info.schoolName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Thời gian đăng ký</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Mã xác nhận đăng ký</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 16px; font-weight: bold; color: #059669; letter-spacing: 2px;">${info.confirmationCode}</td>
          </tr>
        </table>
      </div>
    </div>
  `.trim();

  return {
    to: ADMIN_NOTIFICATION_EMAIL,
    subject,
    htmlBody,
    replyTo: info.email
  };
}

/**
 * Build a Gmail Web Compose URL that ALWAYS opens in a new browser tab (works on Windows/Mac/Mobile & inside iframes,
 * unlike raw mailto: links which silently fail when no desktop mail client is configured).
 */
export function buildGmailWebComposeUrl(params: {
  to: string;
  subject: string;
  body: string;
}): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(params.to)}&su=${encodeURIComponent(
    params.subject
  )}&body=${encodeURIComponent(params.body)}`;
}

/**
 * Build payment proof email (with transfer screenshot attachment + direct view link) sent to Admin lehung840110@gmail.com
 */
export function buildPaymentProofToAdminEmail(info: {
  requestId: string;
  email: string;
  fullName: string;
  schoolName: string;
  scopeLabel: string;
  gradeLabel: string;
  amountText: string;
  transferNote: string;
  adminReviewUrl: string;
  receiptImageUrl?: string;
  proofImageDataUrl?: string;
}): SendGmailParams {
  const attachment = info.proofImageDataUrl
    ? parseDataUrlAttachment(info.proofImageDataUrl, `chuyen-khoan-${info.requestId}.jpg`)
    : null;
  const subject = `[PE SmartPlan] Đã chuyển khoản ${info.amountText} (${info.email}) · #${info.requestId}`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #047857; color: #ffffff; padding: 16px 22px;">
        <h2 style="margin: 0; font-size: 17px;">Yêu Cầu Duyệt Thanh Toán &amp; Cấp Mã Kích Hoạt</h2>
        <p style="margin: 4px 0 0; font-size: 12.5px; opacity: 0.92;">Mã yêu cầu: #${info.requestId} · PE SmartPlan 2.0</p>
      </div>
      <div style="padding: 18px 22px; color: #1e293b; font-size: 13.5px; line-height: 1.6;">
        <p style="margin-top:0;">Kính gửi <strong>Thầy Lê Quốc Hưng</strong>,</p>
        <p>Giáo viên đã tải lên ảnh chuyển khoản thành công và yêu cầu kích hoạt phần mềm:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px;">
          <tr>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold; width: 38%;">Email kích hoạt</td>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0;"><strong>${info.email}</strong></td>
          </tr>
          <tr>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Giáo viên / Trường</td>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0;">${info.fullName}${info.schoolName ? ` — ${info.schoolName}` : ''}</td>
          </tr>
          <tr>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Gói đăng ký</td>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0;">${info.scopeLabel} (${info.gradeLabel})</td>
          </tr>
          <tr>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Số tiền</td>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0; color: #047857; font-weight: bold;">${info.amountText}</td>
          </tr>
          <tr>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Nội dung CK</td>
            <td style="padding: 7px 10px; border: 1px solid #e2e8f0; font-family: monospace;">${info.transferNote}</td>
          </tr>
        </table>
        <p style="margin: 14px 0 6px;">
          ${attachment ? '📎 Ảnh biên lai chuyển khoản được đính kèm trực tiếp trong email này và lưu sẵn trong mục <strong>Quản Trị Mã</strong>.' : 'Ảnh biên lai chuyển khoản đã được lưu sẵn trong mục <strong>Quản Trị Mã</strong>.'}
          ${info.receiptImageUrl ? `<br/>🖼️ Link xem trực tiếp ảnh chuyển khoản: <a href="${info.receiptImageUrl}" style="color:#1d4ed8;word-break:break-all;">${info.receiptImageUrl}</a>` : ''}
        </p>
        <div style="text-align: center; margin: 16px 0;">
          <a href="${info.adminReviewUrl}" style="display: inline-block; padding: 11px 20px; background: #1d4ed8; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 8px;">
            Mở Quản Trị Mã Để Duyệt &amp; Tự Động Gửi Mã Kích Hoạt
          </a>
        </div>
      </div>
    </div>
  `.trim();

  return {
    to: ADMIN_NOTIFICATION_EMAIL,
    subject,
    htmlBody,
    replyTo: info.email,
    ...(attachment ? { attachments: [attachment] } : {})
  };
}

/**
 * Build automatic Activation Code + 1-Click Activation Link + Success Notice email sent to the teacher
 */
export function buildActivationSuccessEmailToUser(info: {
  recipientEmail: string;
  fullName: string;
  planLabel: string;
  licenseCode: string;
  activationLink: string;
}): SendGmailParams {
  const subject = `[PE SmartPlan] Mã & Link kích hoạt ${info.planLabel} — PE SmartPlan 2.0`;
  const bannerHtml = buildEmailAppBannerHtml(PUBLIC_PRODUCTION_APP_URL);
  const quickRatingHtml = buildEmailQuickStarAndSurveyHtml({ appUrl: PUBLIC_PRODUCTION_APP_URL });
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 12px; overflow: hidden; background: #ffffff;">
      ${bannerHtml}
      <div style="background: #059669; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">🔑 MÃ &amp; LINK KÍCH HOẠT PHẦN MỀM PE SMARTPLAN</h2>
        <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.95;">Gói đăng ký: ${info.planLabel} · Tài khoản ${info.recipientEmail}</p>
      </div>
      <div style="padding: 20px 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top:0;">Xin chào <strong>${info.fullName}</strong>,</p>
        <p>Quản trị viên (<strong>Thầy Lê Quốc Hưng</strong>) đã tạo Mã kích hoạt gói <strong>${info.planLabel}</strong> gửi tới thầy/cô.</p>
        <div style="margin: 16px 0; padding: 14px; background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 10px; text-align: center;">
          <div style="font-size: 12px; color: #047857; font-weight: bold;">MÃ KÍCH HOẠT (KHÓA KÍCH HOẠT)</div>
          <div style="font-size: 24px; font-weight: 800; letter-spacing: 3px; color: #065f46; font-family: monospace; margin-top: 6px;">${info.licenseCode}</div>
        </div>
        <p style="font-size: 13px; color: #1e293b; margin: 12px 0;">
          <strong>Hướng dẫn kích hoạt mở khóa tải theo gói:</strong><br/>
          1. Bấm trực tiếp vào nút <strong>Kích Hoạt 1 Chạm</strong> bên dưới, <em>hoặc</em><br/>
          2. Đăng nhập vào ứng dụng <strong>PE SmartPlan</strong> bằng email <strong>${info.recipientEmail}</strong> → mở mục <strong>Tài khoản / Mở khóa tải giáo án</strong> → nhập mã trên và bấm <strong>Kích Hoạt</strong>.
        </p>
        <div style="text-align: center; margin: 18px 0;">
          <a href="${info.activationLink}" style="display: inline-block; padding: 12px 24px; background: #1d4ed8; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 10px; font-size: 14px;">
            Bấm Vào Link Kích Hoạt &amp; Mở Khóa Tải Ngay
          </a>
        </div>
        <p style="font-size: 12.5px; color: #475569;">
          Hoặc sao chép link kích hoạt: <br/>
          <a href="${info.activationLink}" style="color: #1d4ed8; word-break: break-all;">${info.activationLink}</a>
        </p>
        <p style="font-size: 12.5px; color: #047857; font-weight: bold;">
          ✅ Sau khi kích hoạt mã thành công, tài khoản sẽ tự động mở khóa tải giáo án (Word .DOC/.DOCX, PDF) đúng theo gói ${info.planLabel} đã đăng ký!
        </p>
        ${quickRatingHtml}
      </div>
    </div>
  `.trim();

  return {
    to: info.recipientEmail,
    subject,
    htmlBody,
    replyTo: ADMIN_NOTIFICATION_EMAIL
  };
}

/**
 * Build password recovery verification email sent via Gmail
 */
export function buildPasswordRecoveryEmail(info: {
  recipientEmail: string;
  accountEmail: string;
  fullName: string;
  recoveryCode: string;
  expiresAt: number;
}): SendGmailParams {
  const expireStr = new Date(info.expiresAt).toLocaleTimeString('vi-VN');
  const subject = `[PE SmartPlan] Mã khôi phục mật khẩu tài khoản: ${info.accountEmail}`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #0f766e; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Yêu Cầu Khôi Phục Mật Khẩu Tài Khoản</h2>
      </div>
      <div style="padding: 20px 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p>Xin chào,</p>
        <p>Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>${info.fullName}</strong> (<code>${info.accountEmail}</code>).</p>
        <div style="margin: 18px 0; padding: 14px; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 10px; text-align: center;">
          <div style="font-size: 12px; color: #0f766e; font-weight: bold;">MÃ XÁC THỰC KHÔI PHỤC (Hiệu lực đến ${expireStr})</div>
          <div style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #115e59; margin-top: 6px;">${info.recoveryCode}</div>
        </div>
        <p style="font-size: 12px; color: #64748b;">
          Vui lòng nhập mã gồm 6 chữ số trên vào khung Phục hồi mật khẩu trong ứng dụng để đặt mật khẩu mới.
        </p>
      </div>
    </div>
  `.trim();

  return {
    to: info.recipientEmail,
    subject,
    htmlBody
  };
}

function escapeEmailHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const APP_EMAIL_BANNER_PATH = '/assets/aistudio/Banner_PE_SMART_PLAN_401986ac.png';

function resolveEmailPublicBaseUrl(appUrl?: string): string {
  const raw = (appUrl || '').trim().replace(/\/+$/, '');
  if (
    !raw ||
    raw.includes('localhost') ||
    raw.includes('127.0.0.1') ||
    raw.includes('.run.app') ||
    raw.includes('aistudio') ||
    raw.includes('googleusercontent')
  ) {
    return PUBLIC_PRODUCTION_APP_URL;
  }
  return raw;
}

export function getPublicAppBannerUrl(appUrl?: string): string {
  return `${resolveEmailPublicBaseUrl(appUrl)}${APP_EMAIL_BANNER_PATH}`;
}

export function getQuickStarFeedbackUrl(
  stars: number,
  options?: {
    appUrl?: string;
    fit?: 'very_well' | 'mostly' | 'needs_work' | 'not_yet';
    extend?: 'yes' | 'no';
  }
): string {
  const base = resolveEmailPublicBaseUrl(options?.appUrl);
  const clampedStars = Math.max(1, Math.min(5, Math.round(stars || 5)));
  const params = new URLSearchParams({
    tab: 'feedback',
    survey: '1',
    stars: String(clampedStars)
  });
  if (options?.fit) params.set('fit', options.fit);
  if (options?.extend) params.set('extend', options.extend);
  return `${base}/?${params.toString()}#feedback-submit-section`;
}

/**
 * Reusable PE SMART PLAN 2.0 App Banner block for HTML notification emails
 */
function buildEmailAppBannerHtml(appUrl?: string): string {
  const safeBaseUrl = escapeEmailHtml(resolveEmailPublicBaseUrl(appUrl));
  const safeBannerUrl = escapeEmailHtml(getPublicAppBannerUrl(appUrl));
  return `
    <div style="background: #f0f9ff; border-bottom: 1px solid #dbeafe; text-align: center;">
      <a href="${safeBaseUrl}" target="_blank" rel="noopener noreferrer" style="display: block; text-decoration: none;">
        <img
          src="${safeBannerUrl}"
          alt="PE SMART PLAN 2.0 — Soạn giáo án Giáo dục thể chất nhẹ nhàng hơn"
          width="600"
          style="display: block; width: 100%; max-width: 620px; height: auto; border: 0; margin: 0 auto;"
        />
      </a>
    </div>
  `.trim();
}

/**
 * Reusable 1-Click Quick Star Rating + Quick Survey & Feedback CTA block for HTML notification emails
 */
function buildEmailQuickStarAndSurveyHtml(options?: {
  appUrl?: string;
  includeQuotaExtensionButtons?: boolean;
}): string {
  const baseUrl = resolveEmailPublicBaseUrl(options?.appUrl);
  const safeSurveyUrl = escapeEmailHtml(getFeedbackSurveyUrl(baseUrl));
  const starItems = [
    { stars: 5, label: '5 ⭐ Rất hài lòng', bg: '#f59e0b', color: '#ffffff', border: '#d97706' },
    { stars: 4, label: '4 ⭐ Hài lòng', bg: '#fffbeb', color: '#92400e', border: '#fcd34d' },
    { stars: 3, label: '3 ⭐ Tạm ổn', bg: '#ffffff', color: '#475569', border: '#cbd5e1' },
    { stars: 2, label: '2 ⭐ Cần sửa', bg: '#ffffff', color: '#64748b', border: '#cbd5e1' },
    { stars: 1, label: '1 ⭐ Chưa ổn', bg: '#ffffff', color: '#64748b', border: '#cbd5e1' }
  ];

  const starButtonsHtml = starItems
    .map((item) => {
      const href = escapeEmailHtml(
        getQuickStarFeedbackUrl(item.stars, {
          appUrl: baseUrl,
          fit: item.stars >= 5 ? 'very_well' : item.stars === 4 ? 'mostly' : 'needs_work'
        })
      );
      return `<a href="${href}" target="_blank" rel="noopener noreferrer" style="display: inline-block; margin: 3px 3px; padding: 7px 11px; border-radius: 8px; background: ${item.bg}; color: ${item.color}; border: 1px solid ${item.border}; text-decoration: none; font-size: 12.5px; font-weight: bold;">${item.label}</a>`;
    })
    .join('');

  const quickExtensionHtml = options?.includeQuotaExtensionButtons
    ? `
      <div style="margin-top: 12px; padding-top: 12px; border-top: 1px dashed #fcd34d;">
        <div style="font-size: 12.5px; font-weight: bold; color: #065f46; margin-bottom: 8px;">
          📋 Khảo sát nhanh 1 chạm — Quý thầy cô chọn mức độ phù hợp &amp; đề nghị gia hạn lượt:
        </div>
        <div>
          <a href="${escapeEmailHtml(
            getQuickStarFeedbackUrl(5, { appUrl: baseUrl, fit: 'very_well', extend: 'yes' })
          )}" target="_blank" rel="noopener noreferrer" style="display: inline-block; margin: 4px 4px; padding: 9px 14px; border-radius: 8px; background: #059669; color: #ffffff; text-decoration: none; font-size: 12.5px; font-weight: bold;">
            ✅ Rất phù hợp · Xin gia hạn thêm lượt
          </a>
          <a href="${escapeEmailHtml(
            getQuickStarFeedbackUrl(4, { appUrl: baseUrl, fit: 'mostly', extend: 'yes' })
          )}" target="_blank" rel="noopener noreferrer" style="display: inline-block; margin: 4px 4px; padding: 9px 14px; border-radius: 8px; background: #2563eb; color: #ffffff; text-decoration: none; font-size: 12.5px; font-weight: bold;">
            👍 Khá phù hợp · Góp ý &amp; mở thêm lượt
          </a>
        </div>
      </div>
    `
    : '';

  return `
    <div style="margin: 18px 0; padding: 16px 18px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; text-align: center;">
      <div style="font-size: 14px; font-weight: bold; color: #92400e; margin-bottom: 6px;">
        ⭐ Tặng Sao Nhanh &amp; Góp Ý Để Hoàn Thiện PE SMART PLAN 2.0
      </div>
      <div style="font-size: 12.5px; color: #78350f; margin-bottom: 10px;">
        Quý thầy cô bấm chọn số sao bên dưới — hệ thống tự mở sẵn Tab 8 (Khảo sát &amp; Góp ý nhanh):
      </div>
      <div style="margin: 6px 0;">
        ${starButtonsHtml}
      </div>
      ${quickExtensionHtml}
      <div style="margin-top: 12px;">
        <a href="${safeSurveyUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 10px 20px; border-radius: 9px; background: #1d4ed8; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: bold;">
          📝 Mở Khảo Sát 1 Phút &amp; Góp Ý Nhanh (Tab 8)
        </a>
      </div>
    </div>
  `.trim();
}

/**
 * Build email sent to teacher confirming they created / downloaded a weekly lesson plan ("đã tạo giáo án tuần thứ ...")
 */
export function buildWeeklyCreationNoticeEmailToUser(info: {
  recipientEmail: string;
  fullName: string;
  week: number;
  gradeLabel: string;
  title: string;
  action:
    | 'created'
    | 'downloaded_word'
    | 'downloaded_pdf'
    | 'downloaded_zip'
    | 'downloaded_paid_week'
    | 'downloaded_paid'
    | 'downloaded_free_bonus'
    | 'downloaded_plan';
  createdAt?: number;
  timestamp?: number;
  appUrl?: string;
}): SendGmailParams {
  const safeName = escapeEmailHtml(info.fullName || info.recipientEmail);
  const safeGrade = escapeEmailHtml(info.gradeLabel || 'Khối 1–5');
  const safeTitle = escapeEmailHtml(info.title || `Giáo án GDTC Tuần ${info.week}`);
  const timeStr = new Date(info.createdAt || info.timestamp || Date.now()).toLocaleString('vi-VN');
  const actionLabel =
    info.action === 'created'
      ? `đã tạo thành công giáo án Tuần thứ ${info.week}`
      : info.action === 'downloaded_word'
      ? `đã tải file Word giáo án Tuần thứ ${info.week}`
      : info.action === 'downloaded_pdf'
      ? `đã in / lưu PDF giáo án Tuần thứ ${info.week}`
      : info.action === 'downloaded_zip'
      ? `đã tải bộ file ZIP giáo án Tuần thứ ${info.week}`
      : info.action === 'downloaded_paid_week' || info.action === 'downloaded_paid'
      ? `đã tải giáo án Tuần thứ ${info.week} (gói mua lẻ 20.000 đ)`
      : info.action === 'downloaded_free_bonus'
      ? `đã tải miễn phí (0 đ) giáo án Tuần thứ ${info.week} tự tạo`
      : `đã tải giáo án Tuần thứ ${info.week}`;

  const subject = `[PE SmartPlan] Thông báo: Bạn ${actionLabel} (${info.gradeLabel})`;
  const bannerHtml = buildEmailAppBannerHtml(info.appUrl);
  const quickRatingHtml = buildEmailQuickStarAndSurveyHtml({ appUrl: info.appUrl });
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #ffffff;">
      ${bannerHtml}
      <div style="background: #1d4ed8; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 17px;">📘 Ghi Nhận Hoạt Động Giáo Án Tuần Thứ ${info.week}</h2>
        <p style="margin: 4px 0 0; font-size: 12.5px; opacity: 0.92;">PE SmartPlan 2.0 · Tài khoản ${escapeEmailHtml(info.recipientEmail)}</p>
      </div>
      <div style="padding: 20px 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top:0;">Xin chào <strong>${safeName}</strong>,</p>
        <p>Hệ thống <strong>PE SmartPlan 2.0</strong> xin thông báo: thầy/cô <strong>${escapeEmailHtml(actionLabel)}</strong>.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px;">
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold; width: 34%;">Tuần học</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;"><strong>Tuần thứ ${info.week}</strong> (${info.week <= 18 ? 'Học kỳ I' : 'Học kỳ II'})</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Khối lớp</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${safeGrade}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Nội dung</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${safeTitle}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Thời gian</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${escapeEmailHtml(timeStr)}</td>
          </tr>
        </table>
        ${
          info.action === 'created'
            ? `<p style="font-size: 13px; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 10px 12px; border-radius: 8px;">
                💡 Nếu thầy/cô vừa mua 1 tuần tại Thư viện (20.000 đ), hãy <strong>đăng nhập trở lại</strong> vào PE SmartPlan để mở khóa tải <strong>miễn phí (0 đ)</strong> cho Giáo án Tuần thứ ${info.week} này!
              </p>`
            : ''
        }
        ${
          info.appUrl
            ? `<div style="text-align: center; margin: 16px 0;">
                <a href="${escapeEmailHtml(resolveEmailPublicBaseUrl(info.appUrl))}" style="display: inline-block; padding: 11px 22px; background: #1d4ed8; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 8px; font-size: 13.5px;">
                  Mở PE SmartPlan 2.0
                </a>
              </div>`
            : ''
        }
        ${quickRatingHtml}
        <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">Trân trọng, Thầy Lê Quốc Hưng · PE SmartPlan 2.0 (${ADMIN_NOTIFICATION_EMAIL})</p>
      </div>
    </div>
  `.trim();

  return {
    to: info.recipientEmail,
    subject,
    htmlBody,
    replyTo: ADMIN_NOTIFICATION_EMAIL
  };
}

export interface FreeQuotaNoticeInfo {
  recipientEmail: string;
  fullName: string;
  schoolName?: string;
  loginCount: number;
  createCount: number;
  downloadCount: number;
  usedFreeWeeksCount: number;
  freeWeeksLimit: number;
  remainingFreeWeeks: number;
  deviceSummary?: string;
  appUrl?: string;
}

/**
 * Build plain-text notification message (used for Gmail compose URL & 1-click Copy for Zalo/SMS)
 */
export function buildFreeQuotaNoticePlainText(info: FreeQuotaNoticeInfo): {
  subject: string;
  body: string;
} {
  const name = info.fullName || info.recipientEmail;
  const remaining = Math.max(0, info.remainingFreeWeeks);
  const limit = Math.max(1, info.freeWeeksLimit || 4);
  const isExhausted = remaining <= 0;

  const subject = isExhausted
    ? `[PE SMART PLAN 2.0] Thông báo hết lượt miễn phí & Hỏi thăm trải nghiệm soạn giảng của Quý thầy cô`
    : `[PE SMART PLAN 2.0] Tài khoản còn ${remaining}/${limit} lượt miễn phí & Hỏi thăm trải nghiệm soạn giảng`;

  const mainNotice = isExhausted
    ? `Tài khoản của Quý thầy cô (${info.recipientEmail}) hiện đã sử dụng hết ${limit}/${limit} lượt tạo và tải về miễn phí.`
    : `Tài khoản của Quý thầy cô (${info.recipientEmail}) hiện chỉ còn ${remaining}/${limit} lượt tạo và tải về miễn phí trong gói trải nghiệm.`;

  const baseUrl = resolveEmailPublicBaseUrl(info.appUrl);
  const quick5StarUrl = getQuickStarFeedbackUrl(5, {
    appUrl: baseUrl,
    fit: 'very_well',
    extend: 'yes'
  });
  const surveyUrl = getFeedbackSurveyUrl(baseUrl);

  const lines = [
    `Kính gửi Quý thầy/cô ${name}${info.schoolName ? ` (${info.schoolName})` : ''},`,
    '',
    mainNotice,
    '',
    'Trước khi Quản trị viên cấp thêm lượt tạo và tải về mới, rất mong nhận được đôi lời chia sẻ từ Quý thầy cô:',
    '1. Quý thầy cô thấy ứng dụng có phù hợp cho công việc soạn giảng tuần của Quý thầy cô không?',
    '2. Quý thầy cô có cần gia hạn thêm lượt tạo, tải về để tiếp tục trải nghiệm ứng dụng không?',
    '',
    `Thống kê sử dụng tài khoản (${info.recipientEmail}):`,
    `- Số lần đăng nhập: ${info.loginCount} lần${info.deviceSummary ? ` (${info.deviceSummary})` : ''}`,
    `- Số lượt đã tạo giáo án: ${info.createCount} lượt`,
    `- Số lượt đã tải về: ${info.downloadCount} lượt`,
    `- Trải nghiệm miễn phí ${limit} tuần: đã dùng ${info.usedFreeWeeksCount}/${limit} tuần · còn lại ${remaining} lượt`,
    '',
    '⭐ Tặng 5 sao nhanh & đề nghị mở thêm lượt (1 chạm):',
    quick5StarUrl,
    '',
    '📝 Khảo sát & góp ý nhanh tại Tab 8:',
    surveyUrl,
    '',
    'Quý thầy cô cũng có thể trả lời trực tiếp email này (hoặc nhắn Zalo) để Quản trị viên mở ngay lượt tạo mới cho Quý thầy cô!',
    `- Email phản hồi: ${ADMIN_NOTIFICATION_EMAIL}`,
    '- Điện thoại / Zalo: 0915900112 (Thầy Lê Quốc Hưng)',
    `- Truy cập ứng dụng: ${baseUrl}`,
    '',
    'Trân trọng cảm ơn Quý thầy cô đã đồng hành, lan tỏa PE SMART PLAN 2.0 để thầy cô giảm bớt phần nào vất vả, tập trung giảng dạy, để mỗi giờ lên lớp đầy tâm huyết, yêu thương và hạnh phúc hơn với nghề!'
  ];

  return { subject, body: lines.join('\n') };
}

/**
 * Build HTML email sent by Admin to notify teacher of remaining / exhausted free create & download quota
 * with PE SMART PLAN 2.0 Banner, suitability + extension inquiry, 1-click quick stars & fast survey CTA
 */
export function buildFreeQuotaNoticeEmailToUser(info: FreeQuotaNoticeInfo): SendGmailParams {
  const { subject } = buildFreeQuotaNoticePlainText(info);
  const safeName = escapeEmailHtml(info.fullName || info.recipientEmail);
  const safeEmail = escapeEmailHtml(info.recipientEmail);
  const safeSchool = escapeEmailHtml(info.schoolName || '');
  const safeDevice = escapeEmailHtml(info.deviceSummary || '');
  const baseUrl = resolveEmailPublicBaseUrl(info.appUrl);
  const safeAppUrl = escapeEmailHtml(baseUrl);
  const remaining = Math.max(0, info.remainingFreeWeeks);
  const limit = Math.max(1, info.freeWeeksLimit || 4);
  const isExhausted = remaining <= 0;

  const headerBg = isExhausted ? '#be123c' : '#b45309';
  const alertBg = isExhausted ? '#fff1f2' : '#fffbeb';
  const alertBorder = isExhausted ? '#fecdd3' : '#fde68a';
  const alertText = isExhausted ? '#9f1239' : '#92400e';

  const noticeHeadline = isExhausted
    ? `Tài khoản của Quý thầy cô hiện chỉ còn <strong>0 lượt</strong> — đã sử dụng hết <strong>${limit}/${limit} lượt tạo và tải về miễn phí</strong>.`
    : `Tài khoản của Quý thầy cô hiện chỉ còn <strong>${remaining}/${limit} lượt</strong> tạo và tải về miễn phí trong gói trải nghiệm.`;

  const bannerHtml = buildEmailAppBannerHtml(baseUrl);
  const quickStarSurveyHtml = buildEmailQuickStarAndSurveyHtml({
    appUrl: baseUrl,
    includeQuotaExtensionButtons: true
  });

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; background: #ffffff;">
      ${bannerHtml}
      <div style="background: ${headerBg}; color: #ffffff; padding: 16px 24px;">
        <h2 style="margin: 0; font-size: 17px;">📢 Thông Báo Lượt Tạo &amp; Tải Miễn Phí — PE SMART PLAN 2.0</h2>
        <p style="margin: 4px 0 0; font-size: 12.5px; opacity: 0.94;">Tài khoản: ${safeEmail}</p>
      </div>
      <div style="padding: 20px 24px; color: #1e293b; font-size: 14px; line-height: 1.68;">
        <p style="margin-top:0;">Kính gửi Quý thầy/cô <strong>${safeName}</strong>${safeSchool ? ` (${safeSchool})` : ''},</p>
        <div style="margin: 14px 0; padding: 14px 16px; background: ${alertBg}; border: 1px solid ${alertBorder}; border-radius: 10px; color: ${alertText}; font-size: 13.5px;">
          ${noticeHeadline}
        </div>
        <div style="margin: 14px 0; padding: 14px 16px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; color: #065f46; font-size: 13.5px;">
          <p style="margin: 0 0 8px; font-weight: bold;">💬 Trước khi Quản trị viên mở thêm lượt mới, rất mong Quý thầy cô chia sẻ nhanh:</p>
          <ol style="margin: 0; padding-left: 20px;">
            <li style="margin-bottom: 6px;">Quý thầy cô thấy ứng dụng <strong>có phù hợp cho công việc soạn giảng tuần</strong> của Quý thầy cô không?</li>
            <li>Quý thầy cô <strong>có cần gia hạn thêm lượt tạo, tải về</strong> để tiếp tục trải nghiệm ứng dụng không?</li>
          </ol>
          <p style="margin: 10px 0 0; font-size: 12.5px; color: #047857;">
            👉 Quý thầy cô chỉ cần <strong>Trả lời trực tiếp email này</strong>, nhắn Zalo hoặc bấm chọn nhanh ở khung <strong>Tặng sao &amp; Khảo sát</strong> bên dưới!
          </p>
        </div>
        ${quickStarSurveyHtml}
        <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px;">
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold; width: 42%;">Số lần đăng nhập</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${info.loginCount} lần${safeDevice ? ` · ${safeDevice}` : ''}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Số lượt tạo / tải giáo án</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;"><strong>${info.createCount}</strong> lượt tạo · <strong>${info.downloadCount}</strong> lượt tải</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Giới hạn miễn phí ${limit} tuần</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; color: ${alertText}; font-weight: bold;">Đã dùng ${info.usedFreeWeeksCount}/${limit} tuần · Còn lại ${remaining} lượt</td>
          </tr>
        </table>
        <div style="margin: 14px 0; padding: 12px 14px; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; font-size: 13px; color: #0c4a6e;">
          <strong>Liên hệ &amp; phản hồi nhanh — Thầy Lê Quốc Hưng:</strong><br/>
          📧 Email: <strong>${ADMIN_NOTIFICATION_EMAIL}</strong><br/>
          📞 Điện thoại / Zalo: <strong>0915900112</strong><br/>
          🌐 Ứng dụng: <a href="${safeAppUrl}" style="color: #0369a1; font-weight: bold;">${safeAppUrl}</a>
        </div>
        <p style="font-size: 13.5px; color: #334155; margin-bottom: 0; padding: 12px 14px; background: #f8fafc; border-left: 4px solid #10b981; border-radius: 6px; font-style: italic;">
          Trân trọng cảm ơn Quý thầy cô đã đồng hành, lan tỏa <strong>PE SMART PLAN 2.0</strong> để thầy cô giảm bớt phần nào vất vả, tập trung giảng dạy, để mỗi giờ lên lớp đầy tâm huyết, yêu thương và hạnh phúc hơn với nghề!
        </p>
      </div>
    </div>
  `.trim();

  return {
    to: info.recipientEmail,
    subject,
    htmlBody,
    replyTo: ADMIN_NOTIFICATION_EMAIL
  };
}

export interface ThankYouSurveyEmailInfo {
  recipientEmail: string;
  fullName?: string;
  schoolName?: string;
  appUrl?: string;
  customNote?: string;
}

export function getFeedbackSurveyUrl(appUrl?: string): string {
  const base = (appUrl || 'https://giaoan2018.vercel.app').replace(/\/+$/, '');
  return `${base}/?tab=feedback&survey=1#feedback-submit-section`;
}

/**
 * Build plain-text Thank-You, Experience Survey & Colleague Referral message
 * (used for Gmail Web Compose URL & 1-click Copy for Zalo/SMS)
 */
export function buildThankYouSurveyPlainText(info: ThankYouSurveyEmailInfo): {
  subject: string;
  body: string;
  surveyUrl: string;
} {
  const baseUrl = (info.appUrl || 'https://giaoan2018.vercel.app').replace(/\/+$/, '');
  const surveyUrl = getFeedbackSurveyUrl(baseUrl);
  const teacherDisplay = info.fullName?.trim()
    ? `${info.fullName.trim()}${info.schoolName?.trim() ? ` (${info.schoolName.trim()})` : ''}`
    : '';
  const greeting = teacherDisplay
    ? `Kính gửi Quý thầy/cô ${teacherDisplay},`
    : 'Kính gửi Quý thầy/cô,';

  const subject =
    '[PE SmartPlan 2.0] Trân trọng cảm ơn Quý thầy/cô đã trải nghiệm — Mời góp ý, khảo sát & tặng sao ⭐';

  const lines = [
    greeting,
    '',
    'Lời đầu tiên, tác giả ứng dụng PE SmartPlan 2.0 xin gửi lời cảm ơn chân thành nhất đến Quý thầy/cô đã dành thời gian truy cập và trải nghiệm ứng dụng hỗ trợ soạn kế hoạch bài dạy & học liệu số bộ môn Giáo dục thể chất.',
    '',
    'Để sản phẩm ngày càng sát thực tế giảng dạy và phục vụ Quý thầy/cô tốt hơn nữa, rất mong Quý thầy/cô dành khoảng 1 phút chia sẻ vài ý kiến khảo sát ngắn sau đây:',
    '1. Quý thầy/cô nhận xét như thế nào về ứng dụng PE SmartPlan 2.0?',
    '2. Trong quá trình sử dụng, thầy/cô có phát hiện lỗi nội dung, thuật ngữ chuyên môn GDTC hay điểm nào chưa chính xác cần chỉnh sửa không?',
    '3. Quý thầy/cô có gặp khó khăn gì khi truy cập hoặc thao tác ứng dụng trên điện thoại / máy tính không?',
    '4. Ứng dụng có giúp thầy/cô giải quyết được vấn đề soạn giảng hiện tại không?',
    '',
    ...(info.customNote?.trim() ? [`Lời nhắn thêm: ${info.customNote.trim()}`, ''] : []),
    '👉 Mời Quý thầy/cô bấm trực tiếp vào đường dẫn dưới đây để vào Tab Góp Ý, điền khảo sát nhanh và TẶNG SAO ⭐ động viên sản phẩm:',
    surveyUrl,
    '',
    'Mỗi một góp ý của Quý thầy/cô là động lực vô cùng quý giá giúp ứng dụng ngày một hoàn thiện hơn. Nếu thấy PE SmartPlan 2.0 hữu ích, kính nhờ Quý thầy/cô chia sẻ và lan tỏa ứng dụng đến các anh chị em đồng nghiệp đang giảng dạy môn GDTC nhé:',
    `🔗 Link ứng dụng: ${baseUrl}`,
    '',
    'Thông tin liên hệ hỗ trợ (Tác giả: Thầy Lê Quốc Hưng):',
    `- Email: ${ADMIN_NOTIFICATION_EMAIL}`,
    '- Điện thoại / Zalo: 0915900112',
    '',
    'Kính chúc Quý thầy/cô luôn mạnh khỏe, công tác tốt và có thật nhiều giờ dạy GDTC tràn đầy năng lượng!',
    'Trân trọng cảm ơn Quý thầy/cô!'
  ];

  return { subject, body: lines.join('\n'), surveyUrl };
}

/**
 * Build rich HTML Thank-You, 4-Question Survey, Star Rating CTA & Colleague Referral email
 */
export function buildThankYouSurveyEmailToUser(info: ThankYouSurveyEmailInfo): SendGmailParams {
  const { subject } = buildThankYouSurveyPlainText(info);
  const baseUrl = resolveEmailPublicBaseUrl(info.appUrl);
  const safeName = escapeEmailHtml(info.fullName?.trim() || '');
  const safeSchool = escapeEmailHtml(info.schoolName?.trim() || '');
  const safeCustomNote = escapeEmailHtml(info.customNote?.trim() || '').replace(/\n/g, '<br/>');
  const safeBaseUrl = escapeEmailHtml(baseUrl);

  const greetingHtml = safeName
    ? `Kính gửi Quý thầy/cô <strong>${safeName}</strong>${safeSchool ? ` (${safeSchool})` : ''},`
    : 'Kính gửi Quý thầy/cô,';

  const bannerHtml = buildEmailAppBannerHtml(baseUrl);
  const quickStarSurveyHtml = buildEmailQuickStarAndSurveyHtml({ appUrl: baseUrl });

  const htmlBody = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; background: #ffffff;">
      ${bannerHtml}
      <div style="background: linear-gradient(135deg, #1d4ed8 0%, #0f766e 100%); color: #ffffff; padding: 20px 24px;">
        <div style="font-size: 11px; letter-spacing: 0.6px; text-transform: uppercase; opacity: 0.9; font-weight: bold;">PE SmartPlan 2.0 · Trợ Lý Giáo Án &amp; Học Liệu Số GDTC</div>
        <h2 style="margin: 6px 0 0; font-size: 19px; line-height: 1.35;">💖 Trân Trọng Cảm Ơn Quý Thầy/Cô Đã Trải Nghiệm PE SmartPlan 2.0</h2>
      </div>

      <div style="padding: 22px 24px; color: #1e293b; font-size: 14px; line-height: 1.68;">
        <p style="margin-top: 0;">${greetingHtml}</p>
        <p>
          Xin gửi lời cảm ơn chân thành nhất tới Quý thầy/cô đã dành thời gian truy cập và trải nghiệm ứng dụng <strong>PE SmartPlan 2.0</strong> — công cụ hỗ trợ soạn kế hoạch bài dạy, sơ đồ tập luyện và học liệu số dành riêng cho giáo viên <strong>Giáo dục thể chất</strong>.
        </p>

        ${
          safeCustomNote
            ? `<div style="margin: 14px 0; padding: 12px 15px; background: #f0f9ff; border-left: 4px solid #0284c7; border-radius: 8px; color: #0c4a6e; font-size: 13.5px;">${safeCustomNote}</div>`
            : ''
        }

        <div style="margin: 16px 0; padding: 16px 18px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px;">
          <div style="font-weight: bold; color: #0f172a; font-size: 14px; margin-bottom: 10px;">
            📝 Khảo sát nhanh (1 phút) giúp hoàn thiện PE SmartPlan 2.0:
          </div>
          <ol style="margin: 0; padding-left: 20px; color: #334155; font-size: 13.5px;">
            <li style="margin-bottom: 6px;">Quý thầy/cô <strong>nhận xét như thế nào</strong> về ứng dụng PE SmartPlan 2.0?</li>
            <li style="margin-bottom: 6px;">Có phát hiện <strong>lỗi nội dung, kiến thức chuyên môn GDTC</strong> hay điểm nào cần chỉnh sửa không?</li>
            <li style="margin-bottom: 6px;">Quý thầy/cô có gặp <strong>khó khăn gì khi truy cập hoặc sử dụng</strong> ứng dụng không?</li>
            <li style="margin-bottom: 0;">Ứng dụng <strong>có giúp thầy/cô giải quyết được vấn đề soạn giảng hiện tại</strong> không?</li>
          </ol>
        </div>

        ${quickStarSurveyHtml}

        <div style="margin: 16px 0; padding: 14px 16px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; color: #166534; font-size: 13.5px;">
          <strong>🤝 Cùng lan tỏa tới đồng nghiệp GDTC:</strong><br/>
          Mỗi một góp ý, đánh giá sao của Quý thầy/cô là động lực vô cùng quý giá để sản phẩm ngày càng hoàn thiện. Kính nhờ Quý thầy/cô chia sẻ <strong>PE SmartPlan 2.0</strong> (<a href="${safeBaseUrl}" style="color: #15803d; font-weight: bold;">${safeBaseUrl}</a>) đến các anh chị em đồng nghiệp đang giảng dạy bộ môn GDTC nhé!
        </div>

        <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #475569;">
          <strong>Trân trọng cảm ơn và kính chúc Quý thầy/cô thật nhiều sức khỏe!</strong><br/>
          Tác giả: <strong>Thầy Lê Quốc Hưng</strong> · PE SmartPlan 2.0<br/>
          📧 Email: <strong>${ADMIN_NOTIFICATION_EMAIL}</strong> &nbsp;|&nbsp; 📞 Zalo / ĐT: <strong>0915900112</strong>
        </div>
      </div>
    </div>
  `.trim();

  return {
    to: info.recipientEmail,
    subject,
    htmlBody,
    replyTo: ADMIN_NOTIFICATION_EMAIL
  };
}

/**
 * Build a short, friendly invitation message for teachers to share PE SmartPlan 2.0 with GDTC colleagues
 */
export function buildColleagueReferralText(appUrl?: string): {
  subject: string;
  body: string;
} {
  const baseUrl = (appUrl || 'https://giaoan2018.vercel.app').replace(/\/+$/, '');
  const subject = 'Giới thiệu ứng dụng PE SmartPlan 2.0 hỗ trợ soạn giáo án & học liệu số GDTC';
  const body = [
    'Chào các anh chị em đồng nghiệp bộ môn Giáo dục thể chất!',
    '',
    'Mình vừa trải nghiệm ứng dụng PE SmartPlan 2.0 hỗ trợ soạn kế hoạch bài dạy GDTC chuẩn GDPT 2018 (đầy đủ Tiểu học, THCS, THPT), có kho hình ảnh SGK, Studio vẽ sơ đồ sân tập và công cụ tạo học liệu số AI rất tiện lợi.',
    '',
    `Mời anh/chị/em đồng nghiệp cùng vào trải nghiệm miễn phí và đóng góp ý kiến để ứng dụng ngày càng hoàn thiện hơn nhé:`,
    `🔗 Truy cập ngay: ${baseUrl}`,
    `⭐ Góp ý & khảo sát: ${getFeedbackSurveyUrl(baseUrl)}`,
    '',
    'Chúc các thầy cô GDTC luôn mạnh khỏe và có những tiết dạy thật hiệu quả!'
  ].join('\n');

  return { subject, body };
}

export const PUBLIC_PRODUCTION_APP_URL = 'https://giaoan2018.vercel.app';

/**
 * Always resolve outgoing email links to the live public URL (avoiding temporary AI Studio preview or localhost URLs)
 */
export function getPublicAppUrl(): string {
  if (typeof window === 'undefined' || !window.location?.origin) {
    return PUBLIC_PRODUCTION_APP_URL;
  }
  const host = (window.location.hostname || '').toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.includes('aistudio') ||
    host.includes('googleusercontent')
  ) {
    return PUBLIC_PRODUCTION_APP_URL;
  }
  return window.location.origin.replace(/\/+$/, '');
}

/**
 * Build a direct Gmail Web Search URL so Admin can inspect sent & received emails for one or more addresses
 */
export function buildGmailSearchUrl(query: string): string {
  return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(query)}`;
}

export interface GmailAccountMailStatus {
  email: string;
  hasSentTo: boolean;
  lastSentAt?: number;
  lastSentSubject?: string;
  hasReplied: boolean;
  replyCount: number;
  lastReplyAt?: number;
  lastReplySubject?: string;
  lastReplySnippet?: string;
  hasBounced?: boolean;
  bouncedAt?: number;
  bounceReason?: string;
}

export interface GmailBounceMatch {
  email: string;
  bouncedAt?: number;
  reason: string;
}

function extractEmailsFromHeader(headerValue: string): string[] {
  const matches = (headerValue || '').toLowerCase().match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Scan the authenticated Admin's Gmail for delivery-failure bounce messages from
 * mailer-daemon / postmaster ("Address not found", "550 5.1.1", "couldn't be found", etc.)
 * to definitively identify non-existent email addresses (including non-existent @gmail.com inboxes).
 */
export async function checkGmailBouncedEmailsViaApi(
  targetEmails: string[],
  accessToken?: string | null
): Promise<Record<string, GmailBounceMatch>> {
  const token = accessToken || (await getAccessToken());
  if (!token) return {};

  const targetSet = new Set(
    targetEmails
      .map((e) => (e || '').trim().toLowerCase())
      .filter(
        (e) =>
          e.includes('@') &&
          e !== ADMIN_NOTIFICATION_EMAIL.toLowerCase() &&
          e !== ADMIN_OWNER_LEGACY_EMAIL
      )
  );
  if (targetSet.size === 0) return {};

  const query =
    'from:(mailer-daemon@googlemail.com OR mailer-daemon@google.com OR postmaster) ("Address not found" OR "couldn\'t be found" OR "Delivery Status Notification" OR "550 5.1.1" OR "does not exist" OR "không tìm thấy địa chỉ")';
  const listUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(
    query
  )}&maxResults=50`;

  const listRes = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!listRes.ok) return {};
  const listData = await listRes.json().catch(() => null);
  const ids: string[] = Array.isArray(listData?.messages)
    ? listData.messages.map((m: { id?: string }) => m.id || '').filter(Boolean).slice(0, 40)
    : [];
  if (ids.length === 0) return {};

  const matches: Record<string, GmailBounceMatch> = {};
  for (let i = 0; i < ids.length; i += 8) {
    const slice = ids.slice(i, i + 8);
    const metas = await Promise.all(
      slice.map(async (id) => {
        const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
          id
        )}?format=metadata&metadataHeaders=Subject&metadataHeaders=To&metadataHeaders=X-Failed-Recipients&metadataHeaders=Date`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) return null;
        const data = await res.json().catch(() => null);
        if (!data) return null;
        const headers: Array<{ name?: string; value?: string }> = data?.payload?.headers || [];
        const getHeader = (name: string) =>
          headers.find((h) => (h.name || '').toLowerCase() === name.toLowerCase())?.value || '';
        return {
          failedRecipients: getHeader('X-Failed-Recipients'),
          subject: getHeader('Subject'),
          snippet: String(data?.snippet || '').trim(),
          dateMs: Number(data?.internalDate || 0) || Date.parse(getHeader('Date')) || 0
        };
      })
    );

    for (const meta of metas) {
      if (!meta) continue;
      const combinedText = `${meta.failedRecipients} ${meta.subject} ${meta.snippet}`;
      const foundEmails = extractEmailsFromHeader(combinedText);
      const isNonExistentMsg =
        /address not found|couldn'?t be found|550\s*5\.1\.1|does not exist|user unknown|no such user|không tìm thấy địa chỉ|undeliverable|delivery.*fail/i.test(
          `${meta.subject} ${meta.snippet}`
        );
      if (!isNonExistentMsg && !meta.failedRecipients) continue;

      for (const em of foundEmails) {
        if (!targetSet.has(em)) continue;
        const existing = matches[em];
        if (!existing || meta.dateMs > (existing.bouncedAt || 0)) {
          matches[em] = {
            email: em,
            bouncedAt: meta.dateMs || Date.now(),
            reason: meta.snippet
              ? `Gmail báo không gửi được thư: "${meta.snippet.slice(0, 140)}"`
              : 'Gmail (mailer-daemon) báo địa chỉ email không tồn tại (Address not found).'
          };
        }
      }
    }
  }

  return matches;
}

/**
 * Scan the authenticated Admin's Gmail account (Sent + Received + Delivery Bounces) to check:
 * 1) Which teacher emails have ALREADY been sent an email (including via Gmail Web Compose)
 * 2) Which teachers have REPLIED / sent an email back to Admin
 * 3) Which teacher emails BOUNCED as non-existent (Address not found)
 */
export async function checkGmailSentAndRepliesViaApi(
  targetEmails: string[],
  accessToken?: string | null
): Promise<Record<string, GmailAccountMailStatus>> {
  const token = accessToken || (await getAccessToken());
  if (!token) {
    throw new Error('Chưa cấp quyền đọc Gmail. Vui lòng đăng nhập Google và cho phép quyền xem Gmail.');
  }

  const normalized = Array.from(
    new Set(
      targetEmails
        .map((e) => (e || '').trim().toLowerCase())
        .filter(
          (e) =>
            e.includes('@') &&
            e !== ADMIN_NOTIFICATION_EMAIL.toLowerCase() &&
            e !== ADMIN_OWNER_LEGACY_EMAIL
        )
    )
  );

  const resultMap: Record<string, GmailAccountMailStatus> = {};
  for (const email of normalized) {
    resultMap[email] = {
      email,
      hasSentTo: false,
      hasReplied: false,
      replyCount: 0
    };
  }
  if (normalized.length === 0) return resultMap;

  const listMessages = async (q: string, maxResults = 50): Promise<string[]> => {
    const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(
      q
    )}&maxResults=${maxResults}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const text = await res.text();
      if (res.status === 403 || text.includes('insufficient')) {
        throw new Error(
          'Tài khoản Google chưa cấp quyền đọc Gmail (gmail.readonly). Vui lòng tích chọn cấp quyền xem Gmail khi cửa sổ Google hiện lên.'
        );
      }
      throw new Error(`Không thể kiểm tra Gmail (${res.status}).`);
    }
    const data = await res.json();
    const msgs: Array<{ id?: string }> = Array.isArray(data?.messages) ? data.messages : [];
    return msgs.map((m) => m.id || '').filter(Boolean);
  };

  const fetchMessageMeta = async (id: string) => {
    const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
      id
    )}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Bcc&metadataHeaders=Subject&metadataHeaders=Date`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const headers: Array<{ name?: string; value?: string }> = data?.payload?.headers || [];
    const getHeader = (name: string) =>
      headers.find((h) => (h.name || '').toLowerCase() === name.toLowerCase())?.value || '';
    const internalDateMs = Number(data?.internalDate || 0) || Date.parse(getHeader('Date')) || 0;
    return {
      id,
      from: getHeader('From'),
      to: `${getHeader('To')} ${getHeader('Cc')} ${getHeader('Bcc')}`,
      subject: getHeader('Subject'),
      snippet: String(data?.snippet || '').trim(),
      dateMs: internalDateMs
    };
  };

  // Chunk queries to stay well within Gmail search query length limits
  const chunkSize = 15;
  const sentIdsSet = new Set<string>();
  const replyIdsSet = new Set<string>();

  for (let i = 0; i < normalized.length; i += chunkSize) {
    const chunk = normalized.slice(i, i + chunkSize);
    const sentQuery = `in:sent (${chunk.map((e) => `to:${e}`).join(' OR ')})`;
    const replyQuery = `(${chunk.map((e) => `from:${e}`).join(' OR ')}) -in:drafts`;
    const [sIds, rIds] = await Promise.all([
      listMessages(sentQuery, 50),
      listMessages(replyQuery, 50)
    ]);
    sIds.forEach((id) => sentIdsSet.add(id));
    rIds.forEach((id) => replyIdsSet.add(id));
  }

  // Fetch metadata in small parallel batches + scan mailer-daemon bounces in parallel
  const fetchAllMeta = async (ids: string[]) => {
    const out: Array<NonNullable<Awaited<ReturnType<typeof fetchMessageMeta>>>> = [];
    for (let i = 0; i < ids.length; i += 8) {
      const slice = ids.slice(i, i + 8);
      const batch = await Promise.all(slice.map((id) => fetchMessageMeta(id)));
      for (const item of batch) {
        if (item) out.push(item);
      }
    }
    return out;
  };

  const [sentMetas, replyMetas, bounceMap] = await Promise.all([
    fetchAllMeta(Array.from(sentIdsSet).slice(0, 60)),
    fetchAllMeta(Array.from(replyIdsSet).slice(0, 60)),
    checkGmailBouncedEmailsViaApi(normalized, token).catch(() => ({} as Record<string, GmailBounceMatch>))
  ]);

  for (const msg of sentMetas) {
    const recipients = extractEmailsFromHeader(msg.to);
    for (const r of recipients) {
      const entry = resultMap[r];
      if (!entry) continue;
      entry.hasSentTo = true;
      if (!entry.lastSentAt || msg.dateMs > entry.lastSentAt) {
        entry.lastSentAt = msg.dateMs;
        entry.lastSentSubject = msg.subject;
      }
    }
  }

  for (const msg of replyMetas) {
    const senders = extractEmailsFromHeader(msg.from);
    for (const s of senders) {
      const entry = resultMap[s];
      if (!entry) continue;
      entry.hasReplied = true;
      entry.replyCount += 1;
      if (!entry.lastReplyAt || msg.dateMs > entry.lastReplyAt) {
        entry.lastReplyAt = msg.dateMs;
        entry.lastReplySubject = msg.subject;
        entry.lastReplySnippet = msg.snippet;
      }
    }
  }

  for (const [bouncedEmail, bounceInfo] of Object.entries(bounceMap)) {
    const entry = resultMap[bouncedEmail];
    if (!entry) continue;
    entry.hasBounced = true;
    entry.bouncedAt = bounceInfo.bouncedAt;
    entry.bounceReason = bounceInfo.reason;
  }

  return resultMap;
}





