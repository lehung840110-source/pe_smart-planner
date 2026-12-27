import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import tls from 'node:tls';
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
  // 645 is a frequent digit transposition typo for standard SMTPS port 465
  const normalizedPort = rawPort === 645 ? 465 : rawPort;
  const port = Number.isFinite(normalizedPort) && normalizedPort > 0 && normalizedPort <= 65535 ? normalizedPort : 465;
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
  const rawFromName =
    sanitizeHeaderText(process.env.SMTP_FROM_NAME || 'PE SmartPlan 2.0', 80) || 'PE SmartPlan 2.0';
  const fromName = rawFromName.replace(/\bsmartolan\b/gi, 'SmartPlan');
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

function getEhloDomain(cfg: ReturnType<typeof resolveSmtpConfig>): string {
  const fromDomain = cfg.fromEmail.split('@')[1]?.trim().toLowerCase();
  if (fromDomain && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(fromDomain)) {
    return fromDomain;
  }
  return 'smartplan.pro.vn';
}

function createTransporter(cfg: ReturnType<typeof resolveSmtpConfig>, overridePort?: number, overrideSecure?: boolean) {
  const targetPort = overridePort ?? cfg.port;
  const targetSecure = overrideSecure ?? cfg.secure;
  return nodemailer.createTransport({
    host: cfg.host,
    port: targetPort,
    secure: targetSecure,
    requireTLS: !targetSecure && targetPort === 587,
    name: getEhloDomain(cfg),
    tls: {
      servername: cfg.host,
      minVersion: 'TLSv1.2',
    },
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 18000,
  });
}

function isRetryableTransportError(err: any): boolean {
  const code = String(err?.code || '').toUpperCase();
  const msg = String(err?.message || '');
  return (
    code === 'ECONNECTION' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNREFUSED' ||
    code === 'ESOCKET' ||
    code === 'EPROTOCOL' ||
    /wrong version number|SSL|TLS|Greeting never received|Unexpected Response|timeout/i.test(msg)
  );
}

interface SmtpReply {
  code: number;
  text: string;
}

class SmtpProtocolError extends Error {
  code: string;
  command: string;
  responseCode?: number;
  response?: string;

  constructor(message: string, code: string, command: string, responseCode?: number, response?: string) {
    super(message);
    this.code = code;
    this.command = command;
    this.responseCode = responseCode;
    this.response = response;
  }
}

/**
 * Strict sequential (non-pipelined) RFC-5321 SMTP client fallback.
 * Avoids Nodemailer v11 PIPELINING / unexpected-221 EPROTOCOL incompatibilities
 * on strict ESMTP servers such as OxMail while still using Nodemailer's
 * standard MIME compiler (streamTransport) for headers, UTF-8, and attachments.
 */
async function sendViaSequentialSmtp(
  cfg: ReturnType<typeof resolveSmtpConfig>,
  mailOptions: SendMailOptions,
  port: number,
  secure: boolean
): Promise<{ messageId: string }> {
  const compiler = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: 'windows',
  });
  const compiled = await compiler.sendMail(mailOptions);
  const rawMime = Buffer.isBuffer(compiled.message)
    ? compiled.message.toString('binary')
    : String(compiled.message || '');
  const messageId = String(compiled.messageId || `smtp_${Date.now()}`);

  const toEmail = sanitizeSingleEmail(
    typeof mailOptions.to === 'string' ? mailOptions.to : Array.isArray(mailOptions.to) ? mailOptions.to[0] : ''
  );
  if (!toEmail) {
    throw new SmtpProtocolError('Invalid recipient address', 'EENVELOPE', 'RCPT TO');
  }

  let socket: net.Socket | tls.TLSSocket = secure
    ? tls.connect({
        host: cfg.host,
        port,
        servername: cfg.host,
        minVersion: 'TLSv1.2',
        timeout: 12000,
      })
    : net.connect({
        host: cfg.host,
        port,
        timeout: 12000,
      });

  let buffer = '';
  let closed = false;
  let lastSocketErr: Error | null = null;
  const replyQueue: SmtpReply[] = [];
  let waitingResolve: ((reply: SmtpReply) => void) | null = null;
  let waitingReject: ((err: Error) => void) | null = null;

  const parseBuffer = () => {
    while (true) {
      const lines = buffer.split('\r\n');
      if (lines.length < 2) return;
      const completeLines = lines.slice(0, -1);
      const remainder = lines[lines.length - 1];
      let acc: string[] = [];
      let consumedLines = 0;

      for (let i = 0; i < completeLines.length; i++) {
        const line = completeLines[i];
        if (!line) {
          consumedLines = i + 1;
          continue;
        }
        acc.push(line);
        const match = /^(\d{3})([ -])/.exec(line);
        if (match && match[2] === ' ') {
          const reply: SmtpReply = {
            code: Number.parseInt(match[1], 10),
            text: acc.join('\n'),
          };
          consumedLines = i + 1;
          acc = [];
          if (waitingResolve) {
            const resolve = waitingResolve;
            waitingResolve = null;
            waitingReject = null;
            resolve(reply);
          } else {
            replyQueue.push(reply);
          }
        }
      }

      if (consumedLines === 0) return;
      const unconsumed = completeLines.slice(consumedLines);
      buffer = [...unconsumed, remainder].join('\r\n');
      if (unconsumed.length === 0) return;
    }
  };

  const attachSocketListeners = (sock: net.Socket | tls.TLSSocket) => {
    sock.setTimeout(15000);
    sock.on('data', (chunk: Buffer | string) => {
      buffer += typeof chunk === 'string' ? chunk : chunk.toString('utf8');
      parseBuffer();
    });
    sock.on('error', (err: Error) => {
      lastSocketErr = err;
      closed = true;
      if (waitingReject) {
        const reject = waitingReject;
        waitingResolve = null;
        waitingReject = null;
        reject(err);
      }
    });
    sock.on('timeout', () => {
      const err = new SmtpProtocolError('SMTP connection timed out', 'ETIMEDOUT', 'CONN');
      lastSocketErr = err;
      sock.destroy();
      if (waitingReject) {
        const reject = waitingReject;
        waitingResolve = null;
        waitingReject = null;
        reject(err);
      }
    });
    sock.on('close', () => {
      closed = true;
      if (waitingReject) {
        const reject = waitingReject;
        waitingResolve = null;
        waitingReject = null;
        reject(lastSocketErr || new SmtpProtocolError('SMTP connection closed unexpectedly', 'ECONNECTION', 'CONN'));
      }
    });
  };

  const readReply = (commandLabel: string): Promise<SmtpReply> => {
    if (replyQueue.length > 0) {
      return Promise.resolve(replyQueue.shift()!);
    }
    if (closed) {
      return Promise.reject(
        lastSocketErr || new SmtpProtocolError('SMTP connection closed unexpectedly', 'ECONNECTION', commandLabel)
      );
    }
    return new Promise<SmtpReply>((resolve, reject) => {
      waitingResolve = resolve;
      waitingReject = reject;
    });
  };

  const writeLine = (line: string): Promise<void> =>
    new Promise<void>((resolve, reject) => {
      socket.write(`${line}\r\n`, 'utf8', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

  const sendCommand = async (cmd: string, label: string): Promise<SmtpReply> => {
    await writeLine(cmd);
    return readReply(label);
  };

  attachSocketListeners(socket);

  try {
    await new Promise<void>((resolve, reject) => {
      const connectEvent = secure ? 'secureConnect' : 'connect';
      const onConnect = () => {
        socket.off('error', onErr);
        resolve();
      };
      const onErr = (err: Error) => {
        socket.off(connectEvent, onConnect);
        reject(err);
      };
      socket.once(connectEvent, onConnect);
      socket.once('error', onErr);
    });

    const greeting = await readReply('GREETING');
    if (greeting.code !== 220) {
      throw new SmtpProtocolError(`Invalid greeting: ${greeting.text}`, 'EPROTOCOL', 'GREETING', greeting.code, greeting.text);
    }

    const ehloHost = getEhloDomain(cfg);
    let ehloReply = await sendCommand(`EHLO ${ehloHost}`, 'EHLO');
    if (ehloReply.code !== 250) {
      throw new SmtpProtocolError(`EHLO failed: ${ehloReply.text}`, 'EPROTOCOL', 'EHLO', ehloReply.code, ehloReply.text);
    }

    if (!secure) {
      const startTlsReply = await sendCommand('STARTTLS', 'STARTTLS');
      if (startTlsReply.code !== 220) {
        throw new SmtpProtocolError(`STARTTLS failed: ${startTlsReply.text}`, 'ETLS', 'STARTTLS', startTlsReply.code, startTlsReply.text);
      }
      const plainSocket = socket;
      plainSocket.removeAllListeners('data');
      plainSocket.removeAllListeners('error');
      plainSocket.removeAllListeners('timeout');
      plainSocket.removeAllListeners('close');
      buffer = '';
      replyQueue.length = 0;

      socket = tls.connect({
        socket: plainSocket,
        servername: cfg.host,
        minVersion: 'TLSv1.2',
        timeout: 12000,
      });
      attachSocketListeners(socket);
      await new Promise<void>((resolve, reject) => {
        socket.once('secureConnect', () => resolve());
        socket.once('error', reject);
      });

      ehloReply = await sendCommand(`EHLO ${ehloHost}`, 'EHLO');
      if (ehloReply.code !== 250) {
        throw new SmtpProtocolError(`EHLO after STARTTLS failed: ${ehloReply.text}`, 'EPROTOCOL', 'EHLO', ehloReply.code, ehloReply.text);
      }
    }

    // Sequential authentication: try AUTH PLAIN, fall back to 2-step AUTH LOGIN if needed
    const plainToken = Buffer.from(`\u0000${cfg.user}\u0000${cfg.pass}`, 'utf8').toString('base64');
    let authReply = await sendCommand(`AUTH PLAIN ${plainToken}`, 'AUTH PLAIN');
    if (authReply.code === 504 || authReply.code === 500 || authReply.code === 502) {
      const loginStart = await sendCommand('AUTH LOGIN', 'AUTH LOGIN');
      if (loginStart.code !== 334) {
        throw new SmtpProtocolError(`AUTH LOGIN rejected: ${loginStart.text}`, 'EAUTH', 'AUTH LOGIN', loginStart.code, loginStart.text);
      }
      const userReply = await sendCommand(Buffer.from(cfg.user, 'utf8').toString('base64'), 'AUTH LOGIN USER');
      if (userReply.code !== 334) {
        throw new SmtpProtocolError(`AUTH LOGIN user rejected: ${userReply.text}`, 'EAUTH', 'AUTH LOGIN', userReply.code, userReply.text);
      }
      authReply = await sendCommand(Buffer.from(cfg.pass, 'utf8').toString('base64'), 'AUTH LOGIN PASS');
    }

    if (authReply.code !== 235) {
      throw new SmtpProtocolError(
        `Invalid login: ${authReply.text}`,
        authReply.code === 535 || authReply.code === 534 ? 'EAUTH' : 'EPROTOCOL',
        'AUTH',
        authReply.code,
        authReply.text
      );
    }

    // Strict non-pipelined MAIL FROM -> RCPT TO -> DATA sequence
    const mailFromReply = await sendCommand(`MAIL FROM:<${cfg.fromEmail}>`, 'MAIL FROM');
    if (mailFromReply.code < 200 || mailFromReply.code >= 300) {
      throw new SmtpProtocolError(`MAIL FROM rejected: ${mailFromReply.text}`, 'EENVELOPE', 'MAIL FROM', mailFromReply.code, mailFromReply.text);
    }

    const rcptReply = await sendCommand(`RCPT TO:<${toEmail}>`, 'RCPT TO');
    if (rcptReply.code < 200 || rcptReply.code >= 300) {
      throw new SmtpProtocolError(`RCPT TO rejected: ${rcptReply.text}`, 'EENVELOPE', 'RCPT TO', rcptReply.code, rcptReply.text);
    }

    const dataReply = await sendCommand('DATA', 'DATA');
    if (dataReply.code !== 354) {
      throw new SmtpProtocolError(`DATA rejected: ${dataReply.text}`, 'EENVELOPE', 'DATA', dataReply.code, dataReply.text);
    }

    // RFC 5321 §4.5.2 dot-stuffing
    const normalizedMime = rawMime.replace(/\r?\n/g, '\r\n');
    const dotStuffed = normalizedMime.replace(/(^|\r\n)\./g, '$1..');
    const payloadTerminated = dotStuffed.endsWith('\r\n') ? `${dotStuffed}.\r\n` : `${dotStuffed}\r\n.\r\n`;

    await new Promise<void>((resolve, reject) => {
      socket.write(payloadTerminated, 'binary', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const endDataReply = await readReply('DATA_END');
    if (endDataReply.code < 200 || endDataReply.code >= 300) {
      throw new SmtpProtocolError(`Message rejected: ${endDataReply.text}`, 'EMESSAGE', 'DATA', endDataReply.code, endDataReply.text);
    }

    // Best-effort QUIT (ignore trailing close/221)
    try {
      socket.write('QUIT\r\n');
    } catch {
      // Ignore
    }
    return { messageId };
  } finally {
    try {
      socket.end();
      socket.destroy();
    } catch {
      // Ignore
    }
  }
}

async function deliverViaSmtp(
  cfg: ReturnType<typeof resolveSmtpConfig>,
  mailOptions: SendMailOptions
): Promise<{ messageId: string }> {
  const candidates: Array<{ port: number; secure: boolean }> = [];
  const pushUnique = (port: number, secure: boolean) => {
    if (!candidates.some((c) => c.port === port && c.secure === secure)) {
      candidates.push({ port, secure });
    }
  };

  pushUnique(cfg.port, cfg.secure);
  pushUnique(465, true);
  pushUnique(587, false);

  let lastErr: any = null;
  // First try Nodemailer on primary config; if EPROTOCOL/transport error happens (e.g. PIPELINING mismatch on OxMail),
  // seamlessly fall back to strict sequential non-pipelined SMTP delivery across standard TLS/STARTTLS ports.
  try {
    const primary = createTransporter(cfg, candidates[0].port, candidates[0].secure);
    const info = await primary.sendMail(mailOptions);
    return { messageId: String(info?.messageId || `smtp_${Date.now()}`) };
  } catch (err: any) {
    lastErr = err;
    if (!isRetryableTransportError(err)) {
      throw err;
    }
  }

  for (let i = 0; i < candidates.length; i++) {
    const attempt = candidates[i];
    try {
      return await sendViaSequentialSmtp(cfg, mailOptions, attempt.port, attempt.secure);
    } catch (err: any) {
      lastErr = err;
      if (!isRetryableTransportError(err) || i === candidates.length - 1) {
        throw err;
      }
    }
  }
  throw lastErr;
}

function mapSmtpErrorMessage(err: any, cfg: ReturnType<typeof resolveSmtpConfig>): string {
  const code = String(err?.code || '');
  const responseCode = Number(err?.responseCode || 0);
  if (code === 'EAUTH' || responseCode === 535) {
    return `Sai tên đăng nhập hoặc mật khẩu hộp thư ${cfg.user} trên máy chủ ${cfg.host}. Vui lòng kiểm tra lại biến SMTP_PASS trong Cài đặt Secrets / Vercel.`;
  }
  if (code === 'ECONNECTION' || code === 'ETIMEDOUT' || code === 'ENOTFOUND' || code === 'ECONNREFUSED') {
    return `Không kết nối được tới máy chủ SMTP ${cfg.host}:${cfg.port}. Vui lòng kiểm tra lại SMTP_HOST và SMTP_PORT (dùng 465 với SSL hoặc 587 với STARTTLS).`;
  }
  if (code === 'EPROTOCOL') {
    const detail = String(err?.response || err?.message || '').slice(0, 140);
    return `Máy chủ SMTP ${cfg.host} trả về phản hồi không hợp lệ (${detail || 'EPROTOCOL'}). Vui lòng kiểm tra lại SMTP_HOST, SMTP_PORT (465/587) và mật khẩu hộp thư.`;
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
    console.error('[SMTP Mailer] Send failed:', {
      code: err?.code,
      command: err?.command,
      responseCode: err?.responseCode,
      response: typeof err?.response === 'string' ? err.response.slice(0, 240) : undefined,
      message: typeof err?.message === 'string' ? err.message.slice(0, 240) : undefined,
    });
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
