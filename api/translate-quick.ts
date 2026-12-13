const VI_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

function splitForMyMemory(line: string, maxLen = 400): string[] {
  const trimmed = line.trim();
  if (trimmed.length <= maxLen) return [trimmed];
  const parts: string[] = [];
  const sentences = trimmed.split(/(?<=[.!?;])\s+/);
  let bucket = '';
  for (const s of sentences) {
    if (!bucket) bucket = s;
    else if (bucket.length + 1 + s.length <= maxLen) bucket += ' ' + s;
    else {
      parts.push(bucket);
      bucket = s;
    }
  }
  if (bucket) parts.push(bucket);
  const out: string[] = [];
  for (const p of parts) {
    if (p.length <= maxLen) out.push(p);
    else {
      for (let i = 0; i < p.length; i += maxLen) out.push(p.slice(i, i + maxLen));
    }
  }
  return out;
}

async function translateChunk(chunk: string, src: 'en' | 'vi', dst: 'en' | 'vi'): Promise<string> {
  if (!chunk.trim() || src === dst) return chunk;

  // 1. Primary: MyMemory free API
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5500);
    const resp = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${src}|${dst}`,
      { headers: { Accept: 'application/json', 'User-Agent': 'PESmartPlan/2.0' }, signal: ctrl.signal }
    );
    clearTimeout(timer);
    if (resp.ok) {
      const json: any = await resp.json().catch(() => null);
      const translated = String(json?.responseData?.translatedText || '').trim();
      const status = Number(json?.responseStatus || 200);
      if (translated && status === 200 && !translated.toUpperCase().includes('MYMEMORY WARNING')) {
        return translated;
      }
    }
  } catch {
    // fall through
  }

  // 2. Secondary: Google Translate public GTX
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const resp = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${src}&tl=${dst}&dt=t&q=${encodeURIComponent(chunk)}`,
      { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: ctrl.signal }
    );
    clearTimeout(timer);
    if (resp.ok) {
      const raw = await resp.text();
      if (raw.trim().startsWith('[')) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.[0])) {
          const translated = parsed[0]
            .map((seg: any) => (Array.isArray(seg) ? String(seg[0] || '') : ''))
            .join('')
            .trim();
          if (translated) return translated;
        }
      }
    }
  } catch {
    // fall through
  }

  return chunk;
}

async function translateBlock(text: string, rawFrom: string, dst: 'en' | 'vi'): Promise<{ translated: string; src: 'en' | 'vi' }> {
  const src: 'en' | 'vi' =
    rawFrom === 'en' || rawFrom === 'vi'
      ? rawFrom
      : VI_DIACRITIC_RE.test(text)
        ? 'vi'
        : 'en';
  if (src === dst) return { translated: text, src };

  const lines = text.split('\n');
  const translatedLines = await Promise.all(
    lines.map(async (line) => {
      if (!line.trim()) return '';
      const prefixMatch = line.match(/^(\s*(?:[•\-–—*]|\d+[.)])\s*)/);
      const prefix = prefixMatch ? prefixMatch[1] : '';
      const body = line.slice(prefix.length);
      if (!body.trim()) return line;
      const chunks = splitForMyMemory(body, 400);
      const translatedChunks = await Promise.all(chunks.map((c) => translateChunk(c, src, dst)));
      return `${prefix}${translatedChunks.join(' ')}`;
    })
  );
  return { translated: translatedLines.join('\n'), src };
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

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const rawFrom = String(body.from || 'auto').trim().toLowerCase();
  const rawTo = String(body.to || 'vi').trim().toLowerCase();
  const dst: 'en' | 'vi' = rawTo === 'en' ? 'en' : 'vi';

  // Batch mode
  if (Array.isArray(body.items)) {
    const items: string[] = body.items
      .slice(0, 45)
      .map((v: unknown) => String(v || '').trim().slice(0, 1400));
    const unique = Array.from(new Set(items.filter(Boolean)));
    const map = new Map<string, string>();
    const CONCURRENCY = 6;
    for (let i = 0; i < unique.length; i += CONCURRENCY) {
      const slice = unique.slice(i, i + CONCURRENCY);
      const results = await Promise.all(slice.map((t) => translateBlock(t, rawFrom, dst)));
      slice.forEach((orig, idx) => map.set(orig, results[idx].translated));
    }
    return res.status(200).json({
      success: true,
      translations: items.map((t) => (t ? map.get(t) ?? t : '')),
      targetLang: dst,
    });
  }

  // Single mode
  const rawText = String(body.text || '').trim().slice(0, 2500);
  if (!rawText) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập nội dung cần dịch.' });
  }

  const { translated, src } = await translateBlock(rawText, rawFrom, dst);
  return res.status(200).json({
    success: true,
    translatedText: translated,
    detectedSource: src,
    targetLang: dst,
  });
}
