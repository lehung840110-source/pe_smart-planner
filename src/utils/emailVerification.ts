export type EmailCheckStatus =
  | 'valid'
  | 'invalid_syntax'
  | 'no_mx'
  | 'disposable'
  | 'typo'
  | 'suspicious'
  | 'bounced_nonexistent'
  | 'unknown';

export interface EmailVerificationResult {
  email: string;
  status: EmailCheckStatus;
  label: string;
  reason: string;
  suggestedEmail?: string;
  mxHost?: string;
  checkedAt: number;
  source?: 'client' | 'dns_mx' | 'gmail_bounce';
}

export const COMMON_EMAIL_DOMAIN_TYPOS: Record<string, string> = {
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

export const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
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
  'test',
  'testing',
  'tester',
  'demo',
  'fake',
  'abc',
  'abcd',
  'abcde',
  'abc123',
  'abcd1234',
  '123',
  '1234',
  '12345',
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '000',
  '0000',
  '000000',
  '111',
  '1111',
  '111111',
  'aaa',
  'aaaa',
  'aaaaa',
  'asdf',
  'asdfg',
  'asdfgh',
  'qwerty',
  'qwe',
  'qwer',
  'zxcv',
  'zxcvb',
  'none',
  'null',
  'khong',
  'khongco',
  'khongbiet',
  'email',
  'mail',
  'user',
  'user123',
  'guest',
  'temp',
  'anonymous',
  'noname',
  'noemail',
  'spam',
  'trash'
]);

export const STRICT_EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export const SAFE_PUBLIC_DOMAIN_REGEX =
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

export function normalizeEmailInput(rawEmail: string): string {
  return String(rawEmail || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();
}

export function isSafePublicEmailDomain(domain: string): boolean {
  const clean = String(domain || '').trim().toLowerCase();
  if (!clean || clean.length > 253) return false;
  if (!SAFE_PUBLIC_DOMAIN_REGEX.test(clean)) return false;
  if (clean === 'localhost') return false;
  if (BLOCKED_INTERNAL_SUFFIXES.some((s) => clean.endsWith(s))) return false;
  // Block numeric IPv4-like hostnames
  if (/^\d+(?:\.\d+)+$/.test(clean)) return false;
  const parts = clean.split('.');
  const tld = parts[parts.length - 1] || '';
  if (tld.length < 2 || /^\d+$/.test(tld)) return false;
  return true;
}

export function evaluateEmailLocally(rawEmail: string): EmailVerificationResult {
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

  // Gmail-specific strict local-part checks (Gmail requires 6-30 chars for modern accounts; very short or dummy patterns are suspicious)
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

export function isProblematicEmailStatus(status?: EmailCheckStatus): boolean {
  return (
    status === 'invalid_syntax' ||
    status === 'no_mx' ||
    status === 'disposable' ||
    status === 'typo' ||
    status === 'suspicious' ||
    status === 'bounced_nonexistent'
  );
}

export function isHardInvalidEmailStatus(status?: EmailCheckStatus): boolean {
  return (
    status === 'invalid_syntax' ||
    status === 'no_mx' ||
    status === 'disposable' ||
    status === 'bounced_nonexistent'
  );
}

export async function verifyEmailOnServer(
  rawEmail: string,
  timeoutMs = 3500
): Promise<EmailVerificationResult> {
  const local = evaluateEmailLocally(rawEmail);
  if (
    local.status === 'invalid_syntax' ||
    local.status === 'disposable' ||
    local.status === 'typo'
  ) {
    return local;
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch('/api/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: local.email }),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!res.ok) return local;
    const data = await res.json().catch(() => null);
    if (data?.success && data?.result && typeof data.result.status === 'string') {
      return data.result as EmailVerificationResult;
    }
  } catch {
    // Fail open gracefully when offline or server unreachable
  }
  return local;
}

export async function verifyEmailsBatchOnServer(
  rawEmails: string[],
  timeoutMs = 12000
): Promise<Record<string, EmailVerificationResult>> {
  const normalized = Array.from(
    new Set(rawEmails.map((e) => normalizeEmailInput(e)).filter(Boolean))
  );
  const resultMap: Record<string, EmailVerificationResult> = {};
  if (normalized.length === 0) return resultMap;

  // Populate local baseline first so even partial network issues yield immediate diagnostics
  for (const email of normalized) {
    resultMap[email] = evaluateEmailLocally(email);
  }

  const CHUNK_SIZE = 60;
  for (let i = 0; i < normalized.length; i += CHUNK_SIZE) {
    const chunk = normalized.slice(i, i + CHUNK_SIZE);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      const res = await fetch('/api/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: chunk }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      if (data?.success && Array.isArray(data.results)) {
        for (const item of data.results as EmailVerificationResult[]) {
          if (item && item.email) {
            resultMap[normalizeEmailInput(item.email)] = item;
          }
        }
      }
    } catch {
      // Keep local fallback for this chunk
    }
  }

  return resultMap;
}
