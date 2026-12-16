import dns from 'dns';

type EmailCheckStatus =
  | 'valid'
  | 'invalid_syntax'
  | 'no_mx'
  | 'disposable'
  | 'typo'
  | 'suspicious'
  | 'bounced_nonexistent'
  | 'unknown';

interface EmailVerificationResult {
  email: string;
  status: EmailCheckStatus;
  label: string;
  reason: string;
  suggestedEmail?: string;
  mxHost?: string;
  checkedAt: number;
  source?: 'client' | 'dns_mx' | 'gmail_bounce';
}

const COMMON_EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gimail.com': 'gmail.com',
  'gemail.com': 'gmail.com',
  'gmil.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.cmo': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gmail.vn': 'gmail.com',
  'gmail.com.vn': 'gmail.com',
  'gmaul.com': 'gmail.com',
  'gmqil.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahoo.cm': 'yahoo.com',
  'yaho.com.vn': 'yahoo.com.vn',
  'yahoo.con.vn': 'yahoo.com.vn',
  'hotmial.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'iclould.com': 'icloud.com',
  'icloud.con': 'icloud.com',
  'icoud.com': 'icloud.com'
};

const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  'tmpmail.org',
  'tmpmail.net',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamailblock.com',
  'sharklasers.com',
  'grr.la',
  '10minutemail.com',
  '10minutemail.net',
  '10minmail.com',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'mailinator.com',
  'mailinator.net',
  'maildrop.cc',
  'trashmail.com',
  'trashmail.de',
  'trashmail.net',
  'throwawaymail.com',
  'fakeinbox.com',
  'getnada.com',
  'nada.email',
  'dispostable.com',
  'mohmal.com',
  'mintemail.com',
  'emailondeck.com',
  'tempr.email',
  'mailnesia.com',
  'getairmail.com',
  'burnermail.io',
  'tempinbox.com',
  'dropmail.me',
  'harakirimail.com',
  'crazymailing.com',
  'inboxbear.com',
  'mailcatch.com',
  'spambog.com',
  'mytemp.email',
  'minuteinbox.com',
  'moakt.com',
  'mail.tm',
  'mail.gw',
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'test.vn',
  'abc.com',
  'xyz.com',
  'fake.com',
  'invalid.com',
  'noemail.com',
  'none.com'
]);

const SUSPICIOUS_LOCAL_EXACT = new Set<string>([
  'test', 'testing', 'tester', 'demo', 'fake', 'abc', 'abcd', 'abcde', 'abc123', 'abcd1234',
  '123', '1234', '12345', '123456', '1234567', '12345678', '123456789',
  '000', '0000', '000000', '111', '1111', '111111', 'aaa', 'aaaa', 'aaaaa',
  'asdf', 'asdfg', 'asdfgh', 'qwerty', 'qwe', 'qwer', 'zxcv', 'zxcvb',
  'none', 'null', 'khong', 'khongco', 'khongbiet', 'email', 'mail',
  'user', 'user123', 'guest', 'temp', 'anonymous', 'noname', 'noemail', 'spam', 'trash'
]);

const STRICT_EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const SAFE_PUBLIC_DOMAIN_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

const BLOCKED_INTERNAL_SUFFIXES = [
  '.local',
  '.internal',
  '.localhost',
  '.lan',
  '.home',
  '.arpa',
  '.corp',
  '.intranet',
  '.invalid'
];

function normalizeEmailInput(rawEmail: string): string {
  return String(rawEmail || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();
}

function isSafePublicEmailDomain(domain: string): boolean {
  const clean = String(domain || '').trim().toLowerCase();
  if (!clean || clean.length > 253) return false;
  if (!SAFE_PUBLIC_DOMAIN_REGEX.test(clean)) return false;
  if (clean === 'localhost') return false;
  if (BLOCKED_INTERNAL_SUFFIXES.some((s) => clean.endsWith(s))) return false;
  if (/^\d+(?:\.\d+)+$/.test(clean)) return false;
  const parts = clean.split('.');
  const tld = parts[parts.length - 1] || '';
  if (tld.length < 2 || /^\d+$/.test(tld)) return false;
  return true;
}

function evaluateEmailLocally(rawEmail: string): EmailVerificationResult {
  const email = normalizeEmailInput(rawEmail);
  const checkedAt = Date.now();

  if (
    !email ||
    email.length > 160 ||
    email.includes('..') ||
    email.startsWith('.') ||
    !STRICT_EMAIL_REGEX.test(email)
  ) {
    return {
      email,
      status: 'invalid_syntax',
      label: 'Sai định dạng Email',
      reason: 'Địa chỉ email không đúng cú pháp hợp lệ (ví dụ: ten.giaovien@gmail.com).',
      checkedAt,
      source: 'client'
    };
  }

  const atIndex = email.lastIndexOf('@');
  const localPart = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  if (!isSafePublicEmailDomain(domain)) {
    return {
      email,
      status: 'invalid_syntax',
      label: 'Tên miền không hợp lệ',
      reason: `Tên miền "${domain}" không phải tên miền thư điện tử công cộng hợp lệ.`,
      checkedAt,
      source: 'client'
    };
  }

  const correctedDomain = COMMON_EMAIL_DOMAIN_TYPOS[domain];
  if (correctedDomain) {
    const suggestedEmail = `${localPart}@${correctedDomain}`;
    return {
      email,
      status: 'typo',
      label: 'Nghi gõ sai tên miền',
      reason: `Tên miền "${domain}" có thể bị gõ nhầm — ý thầy/cô là "${suggestedEmail}"?`,
      suggestedEmail,
      checkedAt,
      source: 'client'
    };
  }

  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      email,
      status: 'disposable',
      label: 'Email ảo / Tạm thời',
      reason: `Tên miền "${domain}" là dịch vụ email tạm thời hoặc giả lập, không thể nhận thư lâu dài.`,
      checkedAt,
      source: 'client'
    };
  }

  const cleanLocalAlphaNum = localPart.replace(/[^a-z0-9]/g, '');
  const isRepeatedSingleChar = cleanLocalAlphaNum.length >= 3 && /^([a-z0-9])\1+$/.test(cleanLocalAlphaNum);
  if (
    SUSPICIOUS_LOCAL_EXACT.has(localPart) ||
    SUSPICIOUS_LOCAL_EXACT.has(cleanLocalAlphaNum) ||
    isRepeatedSingleChar ||
    localPart.length <= 2 ||
    (domain === 'gmail.com' && cleanLocalAlphaNum.length < 4)
  ) {
    return {
      email,
      status: 'suspicious',
      label: 'Nghi email thử / ảo',
      reason:
        'Tên tài khoản giống chuỗi gõ thử (vd: test, abc, 123...). Nên kiểm tra lại hoặc nhắc thầy/cô dùng email thật.',
      checkedAt,
      source: 'client'
    };
  }

  return {
    email,
    status: 'valid',
    label: 'Cú pháp hợp lệ',
    reason: 'Định dạng email hợp lệ.',
    checkedAt,
    source: 'client'
  };
}

interface MxCacheEntry {
  hasMx: boolean;
  mxHost?: string;
  lookupFailed?: boolean;
  expiresAt: number;
}

const mxCache = new Map<string, MxCacheEntry>();
const MX_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_MX_CACHE_ENTRIES = 500;
const DNS_TIMEOUT_MS = 3200;

const ipRateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQ = 35;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    if (ipRateMap.size > 1000) ipRateMap.clear();
    ipRateMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQ) return false;
  entry.count += 1;
  return true;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('DNS_TIMEOUT')), ms);
      })
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function resolveDomainMx(domain: string): Promise<MxCacheEntry> {
  const cleanDomain = domain.trim().toLowerCase();
  const now = Date.now();
  const cached = mxCache.get(cleanDomain);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  if (!isSafePublicEmailDomain(cleanDomain)) {
    return { hasMx: false, expiresAt: now + MX_CACHE_TTL_MS };
  }

  let result: MxCacheEntry = { hasMx: false, expiresAt: now + MX_CACHE_TTL_MS };
  try {
    const records = await withTimeout(dns.promises.resolveMx(cleanDomain), DNS_TIMEOUT_MS);
    if (Array.isArray(records) && records.length > 0) {
      const sorted = [...records].sort((a, b) => a.priority - b.priority);
      const topHost = String(sorted[0]?.exchange || '').trim();
      if (topHost && topHost !== '.') {
        result = { hasMx: true, mxHost: topHost, expiresAt: now + MX_CACHE_TTL_MS };
      } else {
        result = { hasMx: false, expiresAt: now + MX_CACHE_TTL_MS };
      }
    } else {
      result = { hasMx: false, expiresAt: now + MX_CACHE_TTL_MS };
    }
  } catch (err: any) {
    const code = String(err?.code || err?.message || '');
    if (code === 'ENOTFOUND' || code === 'NXDOMAIN') {
      result = { hasMx: false, expiresAt: now + MX_CACHE_TTL_MS };
    } else if (code === 'ENODATA' || code === 'NODATA') {
      try {
        const aRecords = await withTimeout(dns.promises.resolve4(cleanDomain), 2000);
        if (Array.isArray(aRecords) && aRecords.length > 0) {
          result = { hasMx: true, mxHost: cleanDomain, expiresAt: now + MX_CACHE_TTL_MS };
        } else {
          result = { hasMx: false, expiresAt: now + MX_CACHE_TTL_MS };
        }
      } catch {
        result = { hasMx: false, expiresAt: now + MX_CACHE_TTL_MS };
      }
    } else {
      result = { hasMx: true, lookupFailed: true, expiresAt: now + 60 * 1000 };
    }
  }

  if (mxCache.size >= MAX_MX_CACHE_ENTRIES) {
    mxCache.clear();
  }
  mxCache.set(cleanDomain, result);
  return result;
}

async function verifyOneEmailWithMx(
  rawEmail: string,
  domainMxMap: Map<string, MxCacheEntry>
): Promise<EmailVerificationResult> {
  const base = evaluateEmailLocally(rawEmail);
  const now = Date.now();
  if (
    base.status === 'invalid_syntax' ||
    base.status === 'disposable' ||
    base.status === 'typo'
  ) {
    return base;
  }

  const atIndex = base.email.lastIndexOf('@');
  const domain = atIndex >= 0 ? base.email.slice(atIndex + 1) : '';
  const mxInfo = domainMxMap.get(domain);

  if (!mxInfo) return base;

  if (!mxInfo.hasMx) {
    return {
      email: base.email,
      status: 'no_mx',
      label: 'Tên miền không tồn tại',
      reason: `Tên miền "@${domain}" không có máy chủ nhận thư (DNS MX). Email này không tồn tại hoặc không thể nhận thư.`,
      checkedAt: now,
      source: 'dns_mx'
    };
  }

  if (base.status === 'suspicious') {
    return {
      ...base,
      mxHost: mxInfo.mxHost,
      checkedAt: now,
      source: 'dns_mx'
    };
  }

  if (mxInfo.lookupFailed) {
    return {
      email: base.email,
      status: 'unknown',
      label: 'Chưa xác minh DNS',
      reason: `Cú pháp hợp lệ nhưng tạm thời chưa tra cứu được máy chủ thư của "@${domain}".`,
      checkedAt: now,
      source: 'dns_mx'
    };
  }

  return {
    email: base.email,
    status: 'valid',
    label: 'Email hợp lệ (MX)',
    reason: `Tên miền "@${domain}" có máy chủ nhận thư hoạt động (${mxInfo.mxHost || domain}).`,
    mxHost: mxInfo.mxHost,
    checkedAt: now,
    source: 'dns_mx'
  };
}

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const forwarded = String(req.headers?.['x-forwarded-for'] || '').split(',')[0]?.trim();
  const clientIp = forwarded || String(req.socket?.remoteAddress || 'unknown');
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      success: false,
      error: 'Bạn kiểm tra email quá nhanh. Vui lòng đợi vài giây rồi thử lại.'
    });
  }

  let body: any = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  } catch {
    return res.status(400).json({ success: false, error: 'Dữ liệu gửi lên không hợp lệ.' });
  }

  const isBatch = Array.isArray(body.emails);
  const rawList: string[] = isBatch
    ? body.emails
        .slice(0, 80)
        .map((e: unknown) => normalizeEmailInput(String(e || '')).slice(0, 160))
        .filter(Boolean)
    : [normalizeEmailInput(String(body.email || '')).slice(0, 160)].filter(Boolean);

  if (rawList.length === 0) {
    return res.status(400).json({ success: false, error: 'Vui lòng cung cấp địa chỉ email cần kiểm tra.' });
  }

  const uniqueEmails = Array.from(new Set(rawList));
  const domainsToCheck = new Set<string>();
  for (const email of uniqueEmails) {
    const local = evaluateEmailLocally(email);
    if (local.status === 'valid' || local.status === 'suspicious') {
      const atIdx = local.email.lastIndexOf('@');
      const dom = atIdx >= 0 ? local.email.slice(atIdx + 1) : '';
      if (dom && isSafePublicEmailDomain(dom)) {
        domainsToCheck.add(dom);
      }
    }
  }

  const domainMxMap = new Map<string, MxCacheEntry>();
  const domainArr = Array.from(domainsToCheck);
  const CONCURRENCY = 6;
  for (let i = 0; i < domainArr.length; i += CONCURRENCY) {
    const slice = domainArr.slice(i, i + CONCURRENCY);
    const resolved = await Promise.all(slice.map((d) => resolveDomainMx(d)));
    slice.forEach((d, idx) => domainMxMap.set(d, resolved[idx]));
  }

  const results = await Promise.all(
    uniqueEmails.map((email) => verifyOneEmailWithMx(email, domainMxMap))
  );

  if (isBatch) {
    return res.status(200).json({ success: true, results });
  }

  return res.status(200).json({ success: true, result: results[0] });
}
