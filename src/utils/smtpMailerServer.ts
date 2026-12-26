import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer, { type SendMailOptions } from 'nodemailer';

export const SMARTPLAN_MAILBOX_EMAIL = 'quantri@smartplan.pro.vn';
export const SMARTPLAN_WEBMAIL_URL = 'https://mail.smartplan.pro.vn/mail/inbox';
const ADMIN_ALLOWLIST = new Set<string>([
  'lehung840110@gmail.com',
  'quantri@smartplan.pro.vn',
]);

const SINGLE_EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const ALLOWED_ATTACHMENT_MIMES = new Set<string>([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export interface SmtpMailboxStatus {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  fromEmail: string;
  fromName: string;
  webmailUrl: string;
}

export interface SmtpAttachmentInput {
  filename: string;
  mimeType: string;
  base64Data: string;
}

export interface SmtpSendPayload {
  to: string;
  subject: string;
  htmlBody: string;
  replyTo?: string;
  attachments?: SmtpAttachmentInput[];
}

export interface VerifiedMailCaller {
  ok: boolean;
  email?: string;
  emailVerified?: boolean;
  isAdmin?: boolean;
  reason?: string;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const mailRateBuckets = new Map<string, RateBucket>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_RATE_LIMIT = 80;
const USER_RATE_LIMIT = 10;

let cachedFirebaseConfig: Record<string, unknown> | null = null;

function readFirebaseAppletConfig(): Record<string, unknown> {
  if (cachedFirebaseConfig !== null) return cachedFirebaseConfig;
  const candidates: string[] = [path.resolve(process.cwd(), 'firebase-applet-config.json')];
  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    candidates.push(path.resolve(currentDir, '../../firebase-applet-config.json'));
    candidates.push(path.resolve(currentDir, '../firebase-applet-config.json'));
  } catch {}

  for (const cfgPath of candidates) {
    try {
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          cachedFirebaseConfig = parsed as Record<string, unknown>;
          return cachedFirebaseConfig;
        }
      }
    } catch {}
  }

  cachedFirebaseConfig = {};
  return cachedFirebaseConfig;
}

function getFirebaseWebApiKey(): string {
  const envKey = String(
    process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || ''
  ).trim();
  if (envKey) return envKey;
  const cfg = readFirebaseAppletConfig();
  return typeof cfg.apiKey === 'string' ? cfg.apiKey.trim() : '';
}

function sanitizeSingleEmail(raw: unknown): string | null {
  const cleaned = String(raw || '').trim().toLowerCase();
  if (!cleaned || cleaned.length > 160) return null;
  if (/[\r\n,;<>]/.test(cleaned)) return null;
  if (!SINGLE_EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
}

function sanitizeHeaderText(raw: unknown, maxLen: number): string {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeFilename(raw: unknown, fallback: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 96);
  return cleaned || fallback;
}

function resolveSmtpConfig() {
  const host = String(process.env.SMTP_HOST || 'mail.smartplan.pro.vn').trim() || 'mail.smartplan.pro.vn';
  const rawPort = Number.parseInt(String(process.env.SMTP_PORT || '465'), 10);
  const port = Number.isFinite(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 465;
  const rawSecure = String(process.env.SMTP_SECURE || '').trim().toLowerCase();
  const secure =
    rawSecure === 'true' || rawSecure === '1'
      ? true
      : rawSecure === 'false' || rawSecure === '0'
        ? false
        : port === 465;
  const user = String(process.env.SMTP_USER || SMARTPLAN_MAILBOX_EMAIL).trim() || SMARTPLAN_MAILBOX_EMAIL;
  const pass = String(process.env.SMTP_PASS || '').trim();
  const fromEmail =
    sanitizeSingleEmail(process.env.SMTP_FROM_EMAIL) ||
    sanitizeSingleEmail(user) ||
    SMARTPLAN_MAILBOX_EMAIL;
  const fromName = sanitizeHeaderText(process.env.SMTP_FROM_NAME || 'PE SmartPlan 2.0', 80) || 'PE SmartPlan 2.0';
  const webmailUrl = String(process.env.SMTP_WEBMAIL_URL || SMARTPLAN_WEBMAIL_URL).trim() || SMARTPLAN_WEBMAIL_URL;

  return {
    configured: Boolean(host && user && pass),
    host,
    port,
    secure,
    user,
    pass,
    fromEmail,
    fromName,
    webmailUrl,
    explicitSecure: rawSecure !== '',
  };
}

export function getSmtpMailboxStatus(): SmtpMailboxStatus {
  const cfg = resolveSmtpConfig();
  return {
    configured: cfg.configured,
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    fromEmail: cfg.fromEmail,
    fromName: cfg.fromName,
    webmailUrl: cfg.webmailUrl,
  };
}

export async function verifyMailCallerFromToken(idTokenRaw: string | null | undefined): Promise<VerifiedMailCaller> {
  const idToken = String(idTokenRaw || '').trim();
  const webApiKey = getFirebaseWebApiKey();

  if (!idToken || idToken.length > 4096) {
    return {
      ok: false,
      reason: 'Vui lòng đăng nhập tài khoản trước khi gửi thư thông báo.',
    };
  }
  if (!webApiKey) {
    return {
      ok: false,
      reason: 'Thiếu cấu hình Firebase Web API Key trên máy chủ.',
    };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(webApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      return {
        ok: false,
        reason: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại trước khi gửi thư.',
      };
    }
    const data: any = await lookupRes.json();
    const fbUser = Array.isArray(data?.users) ? data.users[0] : null;
    const email = sanitizeSingleEmail(fbUser?.email);
    const emailVerified = Boolean(fbUser?.emailVerified);
    if (!email) {
      return {
        ok: false,
        reason: 'Không xác định được email hợp lệ từ phiên đăng nhập.',
      };
    }
    const isAdmin = emailVerified && ADMIN_ALLOWLIST.has(email);
    return {
      ok: true,
      email,
      emailVerified,
      isAdmin,
    };
  } catch {
    return {
      ok: false,
      reason: 'Không thể xác thực phiên đăng nhập lúc này. Vui lòng thử lại.',
    };
  }
}

function consumeMailRateLimit(callerEmail: string, isAdmin: boolean): boolean {
  const now = Date.now();
  const key = `${isAdmin ? 'adm' : 'usr'}:${callerEmail}`;
  const limit = isAdmin ? ADMIN_RATE_LIMIT : USER_RATE_LIMIT;
  const entry = mailRateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    if (mailRateBuckets.size > 500) mailRateBuckets.clear();
    mailRateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

function createTransporter(cfg: ReturnType<typeof resolveSmtpConfig>, overridePort?: number, overrideSecure?: boolean) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: overridePort ?? cfg.port,
    secure: overrideSecure ?? cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
}

async function deliverViaSmtp(
  cfg: ReturnType<typeof resolveSmtpConfig>,
  mailOptions: SendMailOptions
): Promise<{ messageId: string }> {
  const primary = createTransporter(cfg);
  try {
    const info = await primary.sendMail(mailOptions);
    return { messageId: String(info?.messageId || `smtp_${Date.now()}`) };
  } catch (err: any) {
    const code = String(err?.code || '');
    const msg = String(err?.message || '');
    const canFallbackTo587 =
      !cfg.explicitSecure &&
      cfg.port === 465 &&
      (code === 'ECONNECTION' || code === 'ETIMEDOUT' || code === 'ESOCKET' || /wrong version number|SSL/i.test(msg));

    if (canFallbackTo587) {
      const fallback = createTransporter(cfg, 587, false);
      const info = await fallback.sendMail(mailOptions);
      return { messageId: String(info?.messageId || `smtp_${Date.now()}`) };
    }
    throw err;
  }
}

function mapSmtpErrorMessage(err: any, cfg: ReturnType<typeof resolveSmtpConfig>): string {
  const code = String(err?.code || '');
  const responseCode = Number(err?.responseCode || 0);
  if (code === 'EAUTH' || responseCode === 535) {
    return `Sai tên đăng nhập hoặc mật khẩu hộp thư ${cfg.user} trên máy chủ ${cfg.host}. Vui lòng kiểm tra lại biến SMTP_PASS trong Cài đặt Secrets / Vercel.`;
  }
  if (code === 'ECONNECTION' || code === 'ETIMEDOUT' || code === 'ENOTFOUND') {
    return `Không kết nối được tới máy chủ SMTP ${cfg.host}:${cfg.port}. Vui lòng kiểm tra lại SMTP_HOST và SMTP_PORT (465 hoặc 587).`;
  }
  return `Không thể gửi thư từ ${cfg.fromEmail}: ${String(err?.message || 'Lỗi máy chủ SMTP').slice(0, 180)}`;
}

export async function validateAndSendSmtpNotification(args: {
  caller: VerifiedMailCaller;
  payload: Partial<SmtpSendPayload>;
}): Promise<{ ok: boolean; status: number; code?: string; messageId?: string; fromEmail?: string; error?: string }> {
  const cfg = resolveSmtpConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      code: 'SMTP_NOT_CONFIGURED',
      error: `Chưa cấu hình mật khẩu hộp thư ${cfg.fromEmail} (SMTP_PASS) trên máy chủ.`,
    };
  }

  const { caller, payload } = args;
  if (!caller.ok || !caller.email) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      error: caller.reason || 'Chưa xác thực tài khoản.',
    };
  }

  const toEmail = sanitizeSingleEmail(payload.to);
  if (!toEmail) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_RECIPIENT',
      error: 'Địa chỉ email người nhận không hợp lệ.',
    };
  }

  // Enforce strict recipient policy to prevent open-relay abuse
  const isAllowedRecipient =
    Boolean(caller.isAdmin) ||
    toEmail === SMARTPLAN_MAILBOX_EMAIL ||
    toEmail === cfg.fromEmail ||
    (Boolean(caller.emailVerified) && toEmail === caller.email);

  if (!isAllowedRecipient) {
    return {
      ok: false,
      status: 403,
      code: 'RECIPIENT_FORBIDDEN',
      error: `Chỉ Quản trị viên mới có quyền gửi thư từ ${cfg.fromEmail} tới người dùng khác.`,
    };
  }

  if (!consumeMailRateLimit(caller.email, Boolean(caller.isAdmin))) {
    return {
      ok: false,
      status: 429,
      code: 'RATE_LIMITED',
      error: 'Bạn gửi thư quá nhanh. Vui lòng chờ ít phút rồi thử lại.',
    };
  }

  const subject = sanitizeHeaderText(payload.subject, 240);
  if (!subject) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_SUBJECT',
      error: 'Tiêu đề thư không được để trống.',
    };
  }

  const htmlBody = String(payload.htmlBody || '').trim();
  if (!htmlBody || htmlBody.length > 250_000) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Nội dung thư không hợp lệ hoặc vượt quá dung lượng cho phép.',
    };
  }

  const replyTo = payload.replyTo ? sanitizeSingleEmail(payload.replyTo) : cfg.fromEmail;
  if (payload.replyTo && !replyTo) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_REPLY_TO',
      error: 'Địa chỉ Reply-To không hợp lệ.',
    };
  }

  const safeAttachments: Array<{ filename: string; content: Buffer; contentType: string }> = [];
  if (Array.isArray(payload.attachments) && payload.attachments.length > 0) {
    if (payload.attachments.length > 3) {
      return {
        ok: false,
        status: 400,
        code: 'TOO_MANY_ATTACHMENTS',
        error: 'Chỉ hỗ trợ đính kèm tối đa 3 tệp mỗi thư.',
      };
    }
    for (let i = 0; i < payload.attachments.length; i++) {
      const att = payload.attachments[i];
      const mime = String(att?.mimeType || '').trim().toLowerCase();
      if (!ALLOWED_ATTACHMENT_MIMES.has(mime)) {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_ATTACHMENT_TYPE',
          error: 'Định dạng tệp đính kèm không được hỗ trợ (chỉ nhận ảnh JPG/PNG/WEBP hoặc PDF).',
        };
      }
      const rawB64 = String(att?.base64Data || '').replace(/\s+/g, '');
      if (!rawB64 || rawB64.length > 5_600_000) {
        return {
          ok: false,
          status: 400,
          code: 'ATTACHMENT_TOO_LARGE',
          error: 'Tệp đính kèm vượt quá giới hạn 4MB.',
        };
      }
      safeAttachments.push({
        filename: sanitizeFilename(att?.filename, `dinh-kem-${i + 1}.jpg`),
        content: Buffer.from(rawB64, 'base64'),
        contentType: mime,
      });
    }
  }

  try {
    const { messageId } = await deliverViaSmtp(cfg, {
      from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
      to: toEmail,
      replyTo: replyTo || cfg.fromEmail,
      subject,
      html: htmlBody,
      attachments: safeAttachments.length > 0 ? safeAttachments : undefined,
    });

    return {
      ok: true,
      status: 200,
      messageId,
      fromEmail: cfg.fromEmail,
    };
  } catch (err: any) {
    console.error('[SMTP Mailer] Send failed:', err?.code || err?.message || err);
    return {
      ok: false,
      status: 502,
      code: 'SMTP_DELIVERY_FAILED',
      error: mapSmtpErrorMessage(err, cfg),
    };
  }
}

export async function sendAdminSmtpTestEmail(args: {
  caller: VerifiedMailCaller;
  targetEmail?: string;
}): Promise<{ ok: boolean; status: number; code?: string; messageId?: string; fromEmail?: string; toEmail?: string; error?: string }> {
  const cfg = resolveSmtpConfig();
  if (!args.caller.ok || !args.caller.isAdmin) {
    return {
      ok: false,
      status: 403,
      code: 'ADMIN_ONLY',
      error: 'Chỉ Quản trị viên mới có quyền gửi thư kiểm tra kết nối hộp thư.',
    };
  }
  const toEmail = sanitizeSingleEmail(args.targetEmail) || cfg.fromEmail;
  const nowStr = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const result = await validateAndSendSmtpNotification({
    caller: args.caller,
    payload: {
      to: toEmail,
      replyTo: cfg.fromEmail,
      subject: `[PE SmartPlan 2.0] Kiểm tra kết nối gửi thư thành công từ ${cfg.fromEmail}`,
      htmlBody: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 12px; overflow: hidden; background: #ffffff;">
          <div style="background: #047857; color: #ffffff; padding: 18px 24px;">
            <h2 style="margin: 0; font-size: 17px;">✅ Kết Nối Hộp Thư ${cfg.fromEmail} Thành Công!</h2>
            <p style="margin: 4px 0 0; font-size: 12.5px; opacity: 0.92;">PE SmartPlan 2.0 · Máy chủ ${cfg.host}:${cfg.port}</p>
          </div>
          <div style="padding: 20px 24px; color: #1e293b; font-size: 14px; line-height: 1.65;">
            <p style="margin-top: 0;">Xin chào Quản trị viên,</p>
            <p>Hệ thống <strong>PE SmartPlan 2.0</strong> đã kết nối thành công và gửi thư thông báo trực tiếp từ hộp thư chính thức <strong>${cfg.fromEmail}</strong>.</p>
            <ul>
              <li><strong>Máy chủ SMTP:</strong> ${cfg.host} (cổng ${cfg.port})</li>
              <li><strong>Hộp thư Webmail:</strong> <a href="${cfg.webmailUrl}" style="color: #1d4ed8;">${cfg.webmailUrl}</a></li>
              <li><strong>Thời gian kiểm tra:</strong> ${nowStr}</li>
            </ul>
            <p style="margin-bottom: 0; font-size: 13px; color: #475569;">Từ nay các thư cảm ơn, thông báo lượt miễn phí, cấp mã kích hoạt và xác nhận đăng ký sẽ được gửi tự động từ <strong>${cfg.fromEmail}</strong>.</p>
          </div>
        </div>
      `.trim(),
    },
  });

  return {
    ...result,
    toEmail,
  };
}
