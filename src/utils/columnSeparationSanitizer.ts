import { LessonRow } from '../types/gdtc';
import {
  detectMovementCompetencyProfile,
  generateCompetencyDrivenTeacherText,
  generateCompetencyDrivenStudentText
} from './movementCompetencyAnalyzer';

export type LessonRowPedagogicalRole =
  | 'opening'
  | 'warmup_sub'
  | 'warmup_game'
  | 'knowledge'
  | 'practice_31'
  | 'practice_32'
  | 'practice_33'
  | 'practice_game'
  | 'fitness'
  | 'cooldown'
  | 'application'
  | 'dismissal';

export type LessonRowPhase =
  | 'intro'
  | 'new_and_review'
  | 'review_consolidate'
  | 'synthesis_assessment'
  | 'assessment'
  | 'default';

export type GradeBand = 'k1' | 'k23' | 'k45';
export type PeDomain = 'dhdn' | 'bai_the_duc' | 'tu_the_knvd' | 'bong_ro' | 'boi' | 'general';

export interface RowPedagogicalContext {
  role: LessonRowPedagogicalRole;
  phase: LessonRowPhase;
  grade?: number;
  gradeBand: GradeBand;
  domain: PeDomain;
  movementFocus: string;
  reviewFocus: string;
  gameName: string;
  domainMotorCue: string;
  domainQualityCue: string;
}

const INTEGRATION_LINE_RE = /^[-•*+]?\s*(?:\(Tích hợp\s+[^:\n]+\)|Tích hợp\s+[^:\n]+)\s*:/i;

/**
 * Separates official integration lines (`- (Tích hợp KNS/NLS/BVMT/...): ...`)
 * from normal body lines so they are ALWAYS preserved across sanitization & upgrades.
 */
export function extractIntegrationLines(text: string = ''): {
  body: string;
  integrationLines: string[];
} {
  if (!text) return { body: '', integrationLines: [] };
  const bodyLines: string[] = [];
  const integrationLines: string[] = [];
  for (const rawLine of text.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (INTEGRATION_LINE_RE.test(trimmed)) {
      integrationLines.push(trimmed);
    } else {
      bodyLines.push(trimmed);
    }
  }
  return {
    body: bodyLines.join('\n'),
    integrationLines
  };
}

/**
 * Detects the pedagogical role of a CV 5512 lesson row from its Column 1 heading.
 * Uses boundary-safe section checks so "2.1.1." never falsely matches "1.1.".
 */
export function detectRowPedagogicalRole(content: string = ''): LessonRowPedagogicalRole {
  const c = (content || '').toLowerCase();
  const hasSec = (num: string) => new RegExp(`(?:^|\\n|\\s)${num.replace(/\./g, '\\.')}(?:\\s|$|:)`).test(c);

  if (c.includes('phát triển thể lực') || (hasSec('3.5.') && c.includes('thể lực'))) {
    return 'fitness';
  }
  if (
    c.includes('2. hoạt động') ||
    c.includes('hình thành kiến thức') ||
    c.includes('khám phá') ||
    hasSec('2.1.')
  ) {
    return 'knowledge';
  }
  if (c.includes('1. hoạt động mở đầu') || hasSec('1.1.') || (c.includes('nhận lớp') && !c.includes('2.'))) {
    return 'opening';
  }
  if (hasSec('1.3.') || (c.includes('trò chơi') && c.includes('khởi động'))) {
    return 'warmup_game';
  }
  if (hasSec('1.2.') || (c.includes('khởi động') && !hasSec('1.1.'))) {
    return 'warmup_sub';
  }
  // Check Practice Game BEFORE practice_32/31 so games mentioning "theo tổ/nhóm" never misclassify as practice_32
  if (
    (hasSec('3.4.') && c.includes('trò chơi')) ||
    (hasSec('3.5.') && c.includes('trò chơi') && !c.includes('thể lực')) ||
    (c.includes('trò chơi') && !c.includes('khởi động') && !hasSec('1.1.') && !hasSec('1.3.'))
  ) {
    return 'practice_game';
  }
  if (
    !c.includes('trò chơi') &&
    (c.includes('3. hoạt động') || hasSec('3.1.') || c.includes('tập đồng loạt') || c.includes('luyện tập đồng loạt'))
  ) {
    return 'practice_31';
  }
  if (!c.includes('trò chơi') && (hasSec('3.2.') || c.includes('theo tổ') || c.includes('tổ / nhóm') || c.includes('tổ, nhóm'))) {
    return 'practice_32';
  }
  if (!c.includes('trò chơi') && (hasSec('3.3.') || c.includes('cặp đôi'))) {
    return 'practice_33';
  }
  // Important: Section 4 header "4. HOẠT ĐỘNG VẬN DỤNG" contains "vận dụng" even on a standalone 4.1 Hồi tĩnh row!
  if (
    (hasSec('4.1.') || c.includes('hồi tĩnh')) &&
    !hasSec('4.2.') &&
    !hasSec('4.3.') &&
    !c.includes('câu hỏi vận dụng') &&
    !c.includes('nhận xét & xuống lớp') &&
    !c.includes('tiếp tục vận dụng')
  ) {
    return 'cooldown';
  }
  if ((hasSec('4.3.') || c.includes('xuống lớp')) && !hasSec('4.1.') && !hasSec('4.2.') && !c.includes('vận dụng')) {
    return 'dismissal';
  }
  return 'application';
}

/**
 * Detects period learning phase from Column 1 content.
 */
export function detectRowPhase(content: string = ''): LessonRowPhase {
  const c = (content || '').toLowerCase();
  if (/tiết kiểm tra|kiểm tra cuối|đánh giá cuối kỳ|đánh giá định kỳ/i.test(c)) {
    return 'assessment';
  }
  if (/ôn cũ\s*\+\s*(?:học\s*)?mới|ôn tập nội dung cũ\s*&\s*học mới|học mới\s*&\s*ôn tập|học mới\s*\+\s*ôn/i.test(c)) {
    return 'new_and_review';
  }
  if (/ôn tổng hợp|tổng hợp & đánh giá|tổng hợp\s*[—–-]/i.test(c)) {
    return 'synthesis_assessment';
  }
  if (/ôn tập\s*&\s*củng cố|ôn củng cố|ôn tập nội dung đã học|tiết ôn tập|như tiết 1|như tiết trước/i.test(c)) {
    return 'review_consolidate';
  }
  if (/học mới|làm quen|tiết 1\//i.test(c)) {
    return 'intro';
  }
  return 'default';
}

function resolveGradeBand(grade?: number, content: string = ''): GradeBand {
  let g = grade;
  if (!g || g < 1 || g > 5) {
    const m = (content || '').match(/Lớp\s*([1-5])\b/i);
    if (m) g = Number(m[1]);
  }
  if (g === 1) return 'k1';
  if (g === 2 || g === 3) return 'k23';
  if (g === 4 || g === 5) return 'k45';
  return 'k23';
}

function detectPeDomain(text: string = '', topic: string = ''): PeDomain {
  const lower = (text || '').toLowerCase();
  const topicLower = (topic || '').toLowerCase();

  // Explicit topic domain takes priority
  if (/\bbơi\b|bơi lội/i.test(topicLower)) return 'boi';
  if (/bóng rổ/i.test(topicLower)) return 'bong_ro';
  const topicIsBasicPosture =
    /chủ đề\s*3\b|tư thế\s*(?:và\s*k[ĩỹ]\s*năng\s*)?vận động cơ bản|k[ĩỹ]\s*năng\s*vận động cơ bản/i.test(topicLower);
  if (topicIsBasicPosture) return 'tu_the_knvd';
  if (/chủ đề\s*2\b|bài tập thể dục|bài thể dục/i.test(topicLower)) return 'bai_the_duc';
  if (/chủ đề\s*1\b|đội hình\s*đội ngũ/i.test(topicLower)) return 'dhdn';

  if (/\bbơi\b|trườn sấp|trong nước|thành bể|nhịn thở|lướt nước/i.test(lower)) return 'boi';
  if (/bóng rổ|dẫn bóng|ném rổ|chuyền bóng|bắt bóng|bổ trợ với bóng/i.test(lower)) return 'bong_ro';

  // Check strong Chủ đề 3 (Tư thế & kĩ năng vận động cơ bản) BEFORE generic "động tác tay/chân"
  const textIsBasicPosture =
    /chủ đề\s*3\b|tư thế\s*(?:và\s*k[ĩỹ]\s*năng\s*)?vận động cơ bản|tư thế\s*cơ bản|vận động\s*(?:cơ bản\s*)?của\s*(?:đầu|cổ|tay|chân|thân|cơ thể)|phối hợp của cơ thể|phối hợp các tư thế|bài tập phối hợp các động tác\s*(?:tay|chân|đầu|cơ thể)|tư thế\s*(?:quỳ|ngồi)|quỳ cao|quỳ thấp|ngồi xổm|đứng đưa\s*(?:một|hai)\s*chân|đưa hai tay ra trước|đưa hai tay sang ngang|đưa hai tay lên cao|đi theo vạch kẻ|đi vượt qua chướng ngại vật/i.test(
      lower
    );
  if (textIsBasicPosture) return 'tu_the_knvd';

  if (/vươn thở|động tác tay|động tác chân|động tác lườn|động tác bụng|động tác vặn mình|động tác lưng bụng|động tác toàn thân|động tác nhảy|động tác điều hoà|động tác điều hòa|bài thể dục|bài tập thể dục|với gậy|với vòng/i.test(lower)) {
    return 'bai_the_duc';
  }
  if (/đội hình|đội ngũ|hàng dọc|hàng ngang|vòng tròn|đứng nghiêm|đứng nghỉ|đi đều|quay trái|quay phải|quay sau|biến đổi đội hình|dàn hàng|dồn hàng/i.test(lower)) {
    return 'dhdn';
  }
  if (/đầu,\s*cổ|cúi đầu|ngửa đầu|nghiêng đầu|quay đầu|xoay đầu|vận động của tay|vận động của chân|phối hợp của cơ thể|đi vượt|chướng ngại vật|thăng bằng|trườn|bò|chạy|nhảy|bật/i.test(lower)) {
    return 'tu_the_knvd';
  }
  return 'general';
}

function getDomainCues(domain: PeDomain): { motorCue: string; qualityCue: string } {
  switch (domain) {
    case 'dhdn':
      return {
        motorCue: 'tư thế thẳng hàng, cự ly giãn cách, khẩu lệnh và định hướng không gian',
        qualityCue: 'tác phong nhanh nhẹn, kỷ luật hàng ngũ và tinh thần tập thể'
      };
    case 'bai_the_duc':
      return {
        motorCue: 'nhịp đếm 8 nhịp, biên độ tay – chân, thân người và nhịp hít thở',
        qualityCue: 'sự mềm dẻo, nhịp điệu, tính chăm chỉ và tự giác rèn luyện'
      };
    case 'bong_ro':
      return {
        motorCue: 'cảm giác bóng, phối hợp tay – mắt, độ nảy và di chuyển linh hoạt',
        qualityCue: 'sự khéo léo, phản xạ nhanh, tinh thần đoàn kết và trung thực'
      };
    case 'boi':
      return {
        motorCue: 'nhịp thở đều, tư thế nổi thân người, đạp chân và an toàn dưới nước',
        qualityCue: 'sự bình tĩnh, tự tin, sức bền và ý thức bảo đảm an toàn'
      };
    case 'tu_the_knvd':
      return {
        motorCue: 'tư thế chuẩn bị, phương hướng, biên độ khớp và khả năng giữ thăng bằng',
        qualityCue: 'sự khéo léo, linh hoạt, tự tin và ý thức giữ an toàn khi vận động'
      };
    default:
      return {
        motorCue: 'tư thế cơ bản, biên độ và nhịp điệu vận động',
        qualityCue: 'sự nhanh nhẹn, khéo léo, tự giác và kỷ luật'
      };
  }
}

function formatShortMovementList(items: string[], maxItems: number = 2): string {
  const cleaned = items
    .map((s) => s.replace(/^\d+\.\d+(?:\.\d+)?\.?\s*/, '').replace(/\.$/, '').trim())
    .filter(Boolean);
  if (cleaned.length === 0) return '';
  const deduped = cleaned.map((item, idx) =>
    idx > 0 ? item.replace(/^Động tác\s+/i, '') : item
  );
  if (deduped.length <= maxItems) return deduped.join(', ');
  return `${deduped.slice(0, maxItems).join(', ')}…`;
}

function truncateCleanAtBoundary(text: string, maxLen: number = 68): string {
  const s = (text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const sub = s.slice(0, maxLen);
  const lastComma = sub.lastIndexOf(',');
  if (lastComma >= 22) return `${sub.slice(0, lastComma).trim()}…`;
  const lastSpace = sub.lastIndexOf(' ');
  if (lastSpace >= 20) return `${sub.slice(0, lastSpace).trim()}…`;
  return `${sub.trim()}…`;
}

/**
 * Extracts actual movement names, review movements, and game names from Column 1
 * so Column 3 & Column 4 speak specifically about THIS lesson's content instead of generic boilerplate.
 */
export function extractRowFocusContext(content: string = '', grade?: number, topic?: string): RowPedagogicalContext {
  const role = detectRowPedagogicalRole(content);
  const phase = detectRowPhase(content);
  const gradeBand = resolveGradeBand(grade, content);
  const domain = detectPeDomain(content, topic);
  const { motorCue, qualityCue } = getDomainCues(domain);

  // Extract quoted game name if present
  const gameMatch = content.match(/[“"]([^”"\n]{2,65})[”"]/);
  const gameName = gameMatch ? gameMatch[1].trim() : '';

  // Extract review focus strictly from `* Ôn nhanh (tiết trước): ...` (never from `2.1. Ôn tập nội dung cũ & Học mới:`)
  const reviewMatch = content.match(/^\*\s*Ôn(?:\s+tập)?\s+nhanh[^:\n]*:\s*([^.\n]{4,140})/im);
  let reviewFocus = '';
  if (reviewMatch) {
    const rawRev = reviewMatch[1].replace(/\([^)]*\)/g, '').trim();
    reviewFocus = formatShortMovementList(rawRev.split(/,\s*/), 2);
  }

  // Extract primary movement names from `* 2.1.x. ...` or `- 2.1.x. ...` or `Nội dung:`
  const mvNames: string[] = [];
  const mvRegex = /^(?:\*|-)\s*(?:Học\s+|Ôn\s+)?(?:\d+\.\d+(?:\.\d+)?(?:[–-]\d+\.\d+(?:\.\d+)?)?\.?\s+)?([^:\n]{3,90}):/gm;
  let m: RegExpExecArray | null;
  while ((m = mvRegex.exec(content)) !== null) {
    const candidate = m[1].trim();
    if (
      !/^(?:TTCB|TTCB chung|Nhịp|Mục đích|Chuẩn bị|Cách chơi|Luật chơi|Nội dung|Trọng tâm|Kỹ thuật trọng tâm|Kĩ thuật trọng tâm|Cách thực hiện|Thực hiện|Yêu cầu kỹ thuật|Yêu cầu kĩ thuật|Ôn tập|Ôn tập nhanh|tập nhanh|Ôn nhanh|nhanh\s*\(|Học mới|Bài tập \d+|Bài tập trọng tâm|Ôn củng cố|Phối hợp tổng kết|Khẩu lệnh|Yêu cầu|Dụng cụ|Tích hợp)/i.test(
        candidate
      ) &&
      !/tiết\s*trước|nội dung cũ/i.test(candidate)
    ) {
      mvNames.push(candidate.replace(/\.$/, ''));
    }
  }

  let movementFocus = '';
  if (mvNames.length > 0) {
    movementFocus = formatShortMovementList(mvNames, 2);
  } else {
    const conciseReviewMatch = content.match(/^\*\s*Ôn\s+tập\s*:\s*([^.\n]{3,140})/im);
    if (conciseReviewMatch) {
      const revParts = conciseReviewMatch[1].replace(/\([^)]*\)/g, '').split(/,\s*/).filter(Boolean);
      movementFocus = formatShortMovementList(revParts, 2);
    }
  }
  if (!movementFocus) {
    const ndMatch = content.match(/-\s*Nội dung\s*:\s*([^.\n]{4,140})/i);
    if (ndMatch) {
      const rawNd = ndMatch[1]
        .replace(/^(?:Thực hiện(?:\s+chậm|\s+lại|\s+ghép liên hoàn)?|Ôn tập(?:\s+củng cố)?|Luyện tập(?:\s+nâng cao chất lượng kỹ thuật)?|Kiểm tra chéo kỹ thuật|Hoàn thiện bài tập phối hợp)\s+/i, '')
        .replace(/,\s*tập trung.*$/i, '')
        .replace(/,\s*kiểm tra chéo.*$/i, '')
        .replace(/\s+và trình diễn.*$/i, '')
        .replace(/\s+và ghép nối.*$/i, '')
        .replace(/\s+và nhịp chuyển nối.*$/i, '')
        .replace(/\s+đúng nhịp điệu.*$/i, '')
        .replace(/,\s*thực hiện động tác mới\s+/i, ', ')
        .replace(/,\s*luyện kỹ thuật mới\s+/i, ', ')
        .replace(/^động tác mới\s+/i, '')
        .trim();
      const parts = rawNd.split(/,\s*/).filter(Boolean);
      movementFocus = parts.length > 2 ? formatShortMovementList(parts, 2) : truncateCleanAtBoundary(rawNd, 66);
    }
  }
  movementFocus = truncateCleanAtBoundary(movementFocus, 68);

  return {
    role,
    phase,
    grade,
    gradeBand,
    domain,
    movementFocus,
    reviewFocus,
    gameName,
    domainMotorCue: motorCue,
    domainQualityCue: qualityCue
  };
}

/**
 * Infers an authentic GDPT 2018 purpose sentence stating which physical qualities
 * (tố chất thể lực) and virtues (phẩm chất) a movement, game, or exercise develops.
 */
export function inferPedagogicalPurpose(text: string = '', role: LessonRowPedagogicalRole = 'knowledge'): string {
  const lower = (text || '').toLowerCase();

  if (role === 'warmup_game') {
    return 'Phát triển phản xạ nhanh, linh hoạt khớp và phẩm chất đoàn kết, trung thực, kỷ luật.';
  }
  if (role === 'practice_game') {
    if (/ném|rổ|bóng|chuyền|dẫn bóng/i.test(lower)) {
      return 'Phát triển khéo léo, phối hợp tay – mắt, phản xạ và phẩm chất đoàn kết, trung thực.';
    }
    if (/nhảy|bật|lò cò|ếch|thỏ|dây/i.test(lower)) {
      return 'Phát triển sức mạnh chân, sức bật, thăng bằng và phẩm chất chăm chỉ, trung thực, đoàn kết.';
    }
    if (/chạy|tiếp sức|đua|tốc độ|vượt/i.test(lower)) {
      return 'Phát triển sức nhanh, linh hoạt và phẩm chất đoàn kết, trung thực, ý chí vượt khó.';
    }
    return 'Phát triển nhanh nhẹn, khéo léo, phối hợp vận động và phẩm chất đoàn kết, trung thực.';
  }
  if (role === 'fitness') {
    if (/bật|nhảy|lò cò|đứng lên ngồi xuống|ngồi xuống/i.test(lower)) {
      return 'Phát triển sức mạnh chân, sức bật, độ bền và phẩm chất chăm chỉ, kiên trì.';
    }
    if (/chống tay|chống đẩy|kéo tay|cõng|gập bụng/i.test(lower)) {
      return 'Phát triển sức mạnh tay – thân mình và phẩm chất chăm chỉ, tự giác, kiên trì.';
    }
    if (/chạy|con thoi|dích dắc|địa hình|tăng tốc/i.test(lower)) {
      return 'Phát triển sức nhanh, sức bền, linh hoạt và phẩm chất chăm chỉ, bền bỉ, kỷ luật.';
    }
    return 'Phát triển sức nhanh, sức mạnh, sức bền, khéo léo và phẩm chất chăm chỉ, kiên trì.';
  }
  if (role === 'practice_31') {
    return 'Rèn sự đồng đều, đúng tư thế, biên độ, nhịp điệu và phẩm chất kỷ luật, tinh thần tập thể.';
  }
  if (role === 'practice_32') {
    return 'Củng cố kỹ thuật chính xác, phối hợp nhịp nhàng và phẩm chất tự tin, hợp tác, trách nhiệm.';
  }
  if (role === 'practice_33') {
    return 'Hoàn thiện kỹ thuật, tự sửa lỗi sai và rèn phẩm chất trung thực, tự giác, biết hỗ trợ bạn.';
  }
  if (role === 'cooldown') {
    return 'Điều hòa nhịp tim, nhịp thở, hồi phục cơ thể và rèn ý thức chăm sóc sức khỏe.';
  }
  if (role === 'application') {
    return 'Hình thành thói quen rèn luyện thể dục hằng ngày và phẩm chất tự giác, chăm chỉ.';
  }

  const cues = getDomainCues(detectPeDomain(text));
  return `Phát triển ${cues.qualityCue}.`;
}

/**
 * Grade-differentiated, movement-specific, SGV-grounded Teacher Activity (Cột 3) — ~60–82 words.
 * Reflects GDPT 2018 spirit: teacher creates the environment, models/analyzes core technique
 * per SGV, guides experiential discovery, observes & scaffolds according to student grade level.
 * ZERO "HS / học sinh / GV / giáo viên" and ZERO verbose "Bước 1 / Lần 1 / tập 2–4 lần".
 */
export function buildBalancedGdpt2018TeacherText(
  role: LessonRowPedagogicalRole,
  phase: LessonRowPhase = 'default',
  content: string = '',
  grade?: number,
  topic?: string
): string {
  const ctx = extractRowFocusContext(content, grade, topic);
  return generateCompetencyDrivenTeacherText({
    role,
    phase,
    content,
    grade,
    gradeBand: ctx.gradeBand,
    movementFocus: ctx.movementFocus,
    reviewFocus: ctx.reviewFocus,
    gameName: ctx.gameName,
    topic
  });
}

export function buildBalancedGdpt2018StudentText(
  role: LessonRowPedagogicalRole,
  phase: LessonRowPhase = 'default',
  content: string = '',
  grade?: number,
  topic?: string
): string {
  const ctx = extractRowFocusContext(content, grade, topic);
  return generateCompetencyDrivenStudentText({
    role,
    phase,
    content,
    grade,
    gradeBand: ctx.gradeBand,
    movementFocus: ctx.movementFocus,
    reviewFocus: ctx.reviewFocus,
    gameName: ctx.gameName,
    topic
  });
}

/**
 * Normalizes punctuation and capitalization cleanly after phrase substitutions.
 */
function polishVietnameseLine(line: string): string {
  let s = line
    // Strip internal software metadata tags (e.g. "(Tiết 1/1 · Học mới · SGV Lớp 3)", "(Tiết 3/6 · Ôn củng cố · ...)", "( · Ôn tổng hợp...)")
    .replace(/\s*\(\s*Tiết\s*\d+\/\d+\s*[·—–-]\s*[^)]*SGV\s+Lớp\s*\d+[^)]*\)/gi, '')
    .replace(/\s*\(\s*Tiết\s*\d+\/\d+\s*[·—–-]\s*[^)]*Chuẩn\s+KNTT\s+Lớp\s*\d+[^)]*\)/gi, '')
    .replace(/\s*\(\s*Tiết\s*\d+\/\d+\s*·\s*(?:Học mới|Ôn củng cố|Ôn nâng cao|Làm quen|Ôn tổng hợp)[^)]*\)/gi, '')
    .replace(/\s*\(\s*·\s*([^)]+)\)/g, ' ($1)')
    .replace(/\byêu cầu\s*·\s*/gi, 'yêu cầu: ')
    // Preserve uppercase Roman numerals in Vietnamese academic terms
    .replace(/\b(học\s*k[ỳì])\s*ii\b/gi, '$1 II')
    .replace(/\b(học\s*k[ỳì])\s*i\b/gi, '$1 I')
    .replace(/\b(chủ\s*đề)\s*(iv|iii|ii|i)\b/gi, (_, p1, p2) => `${p1} ${p2.toUpperCase()}`)
    // Fix awkward mid-sentence capitalizations & duplicate conjunctions
    .replace(/\b(tổ chức|vào đội hình)\s+Tham gia chơi\b/g, '$1 tham gia chơi')
    .replace(/\bHô nhịp rõ ràng\s+Điều hành\b/g, 'Hô nhịp rõ ràng, điều hành')
    .replace(/,\s*Tổ chức luyện tập\b/g, ', tổ chức luyện tập')
    .replace(/\bphối hợp tư thế chuẩn xác và thực hiện đúng kỹ thuật\b/gi, 'thực hiện đúng tư thế, kỹ thuật')
    .replace(/\bgiữ an toàn và tinh thần đoàn kết\b/gi, 'giữ an toàn, phát huy tinh thần đoàn kết')
    .replace(/\bvà\s+sự\s+(tập trung cao|bình tĩnh|thân thiện|kiên trì)\b/g, '; hình thành sự $1')
    .replace(/\bvà\s+tính\s+(cẩn thận|bền bỉ)\b/g, '; hình thành tính $1')
    .replace(/^-\s*Nội dung luyện tập cặp đôi:\s*để tập luyện\.?$/i, '- Luyện tập cặp đôi đối diện, quan sát và góp ý sửa lỗi cho nhau.')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\s*([,;.])/g, '$2')
    .replace(/\(\s*\)/g, '')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/:\s*\./g, ':')
    .replace(/^([-•*+]\s*)[,;:]\s*/g, '$1')
    .replace(/;\s*$/g, '.')
    .trim();

  s = s
    .replace(/^([-•*+]\s+)([a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])/, (_, p1, p2) => {
      return `${p1}${p2.toUpperCase()}`;
    })
    .replace(/([.!?]\s+)([a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])/g, (_, p1, p2) => {
      return `${p1}${p2.toUpperCase()}`;
    })
    .replace(/:\s*-\s+/g, ': ');
  return s;
}

/**
 * Compacts verbose repetitive TTCB, beat-by-beat walls (`- Nhịp 1..8:`), `- Khẩu lệnh:`,
 * and generic `- Mục đích:` boilerplate inside Column 1 while keeping SGV technical accuracy
 * and preserving all official integration lines untouched.
 */
function compactVerboseColumn1Lines(
  lines: string[],
  role: LessonRowPedagogicalRole,
  phase: LessonRowPhase
): string[] {
  const isGameRole = role === 'warmup_game' || role === 'practice_game';
  // CHỈ giữ chi tiết kỹ thuật (khẩu lệnh, từng nhịp 1-8) cho phần HỌC ĐỘNG TÁC MỚI.
  // Các tiết ôn tập, tập luyện hoặc hàng khác giữ ngắn gọn, không mô tả lại kỹ thuật.
  const preserveNewMovementTechnique =
    role === 'knowledge' &&
    (phase === 'intro' || phase === 'new_and_review' || phase === 'default');

  const collapsed: string[] = [];
  let idx = 0;
  while (idx < lines.length) {
    const line = lines[idx];
    if (INTEGRATION_LINE_RE.test(line)) {
      collapsed.push(line);
      idx++;
      continue;
    }

    // Keep `- Khẩu lệnh:` when teaching a new movement (especially ĐHĐN); drop on review/other rows
    if (!preserveNewMovementTechnique && /^[-•]?\s*khẩu\s*lệnh\s*:/i.test(line)) {
      idx++;
      continue;
    }

    // Remove generic boilerplate `- Mục đích: ...` on non-game rows to keep Col 1 crisp
    if (!isGameRole && /^[-•]?\s*mục\s*đích\s*:/i.test(line)) {
      idx++;
      continue;
    }

    // Only collapse beat-by-beat walls when NOT teaching a new movement;
    // when teaching a new movement, preserve the clear beat technique verbatim!
    if (!preserveNewMovementTechnique && /^[-•]?\s*nhịp\s*[1-8](?:\s*,\s*[1-8])*\s*[:\-]/i.test(line)) {
      const beatActions: string[] = [];
      while (
        idx < lines.length &&
        /^[-•]?\s*nhịp\s*[1-8](?:\s*,\s*[1-8])*\s*[:\-]/i.test(lines[idx])
      ) {
        const m = lines[idx].match(/^[-•]?\s*nhịp\s*([1-8](?:\s*,\s*[1-8])*)\s*[:\-]\s*(.+)$/i);
        if (m) {
          const beatNum = m[1];
          const act = m[2].trim().replace(/\.$/, '');
          if (!/^như\s+nhịp/i.test(act) && !/tương\s+tự/i.test(act) && beatNum.length <= 3) {
            beatActions.push(act);
          }
        }
        idx++;
      }

      const joinedActions = beatActions.join(' → ');
      const compactSummary =
        beatActions.length > 0 && joinedActions.length <= 145
          ? `${joinedActions} (2×8 nhịp).`
          : 'Thực hiện đúng biên độ, nhịp điệu (2×8 nhịp) theo tranh SGK.';

      // Attach right onto preceding `- Bài tập 1:` / `- Bài tập 2:` sub-header if present
      if (
        collapsed.length > 0 &&
        /^[-•]?\s*bài\s*tập\s*\d+\s*:?\s*$/i.test(collapsed[collapsed.length - 1].trim())
      ) {
        const subHeader = collapsed.pop()!.trim().replace(/:$/, '');
        collapsed.push(`${subHeader}: ${compactSummary}`);
      } else {
        collapsed.push(`- ${compactSummary}`);
      }
      continue;
    }

    collapsed.push(line);
    idx++;
  }

  if (role !== 'knowledge') {
    return collapsed.map((l) => (INTEGRATION_LINE_RE.test(l) ? l : polishVietnameseLine(l)));
  }

  // Detect repeated "TTCB: Như TTCB ở động tác..." or duplicate TTCB across 2+ movements
  const ttcbLines = collapsed.filter((l) => /^-\s*TTCB\s*:/i.test(l));
  const hasMultipleMovements = collapsed.filter((l) => /^\*\s*\d+\.\d+/.test(l)).length >= 2;
  let sharedTtcbHoisted = false;
  let sharedTtcbText = '';

  if (hasMultipleMovements && ttcbLines.length >= 2) {
    const concrete = ttcbLines.find((l) => !/^-\s*TTCB\s*:\s*Như\s+TTCB/i.test(l));
    if (concrete) {
      sharedTtcbText = concrete.replace(/^-\s*TTCB\s*:\s*/i, '').trim();
    } else {
      const refMatch = ttcbLines[0].match(/\(([^)]{8,100})\)/);
      sharedTtcbText = refMatch
        ? refMatch[1].trim().replace(/\.$/, '') + '.'
        : ttcbLines[0].replace(/^-\s*TTCB\s*:\s*/i, '').trim();
    }
  }

  const out: string[] = [];
  for (let i = 0; i < collapsed.length; i++) {
    let line = collapsed[i];

    if (INTEGRATION_LINE_RE.test(line)) {
      out.push(line);
      continue;
    }

    if (/^-\s*Nhắc nhanh TTCB,\s*biên độ và thực hiện ôn/i.test(line)) {
      out.push('- Ôn đúng TTCB, biên độ và nhịp điệu.');
      continue;
    }

    // Hoist shared TTCB once right before the first `* 2.1.x.` movement
    if (sharedTtcbText && !sharedTtcbHoisted && /^\*\s*\d+\.\d+/.test(line)) {
      out.push(`- TTCB chung: ${sharedTtcbText}`);
      sharedTtcbHoisted = true;
    }

    // Drop duplicate/reference TTCB lines when shared TTCB is hoisted
    if (sharedTtcbHoisted && /^-\s*TTCB\s*:/i.test(line)) {
      const thisTtcb = line.replace(/^-\s*TTCB\s*:\s*/i, '').trim();
      if (
        /^Như\s+TTCB/i.test(thisTtcb) ||
        thisTtcb.toLowerCase() === sharedTtcbText.toLowerCase() ||
        (thisTtcb.length > 12 && sharedTtcbText.toLowerCase().includes(thisTtcb.slice(0, 20).toLowerCase()))
      ) {
        continue;
      }
    }

    // Tighten repetitive SGV filler phrases without losing technique
    line = line
      .replace(/\bKhi\s+[^,.]{4,35},\s*thân người giữ nguyên như TTCB\.\s*/gi, 'Thân giữ nguyên, ')
      .replace(/\bKết thúc động tác,\s*đầu về tư thế thẳng,\s*mắt nhìn thẳng\.?/gi, 'về thẳng.')
      .replace(/\bKết thúc động tác,\s*về tư thế chuẩn bị\.?/gi, 'về TTCB.')
      .replace(/\bTừ TTCB,\s*thực hiện\s+/gi, 'Thực hiện ')
      .replace(/\s*,\s*rồi về/gi, ', về');

    // Merge short single execution bullet right into its `* 2.1.x. Movement:` heading for crisp compactness
    if (
      hasMultipleMovements &&
      /^\*\s*\d+\.\d+/.test(line) &&
      i + 1 < collapsed.length &&
      collapsed[i + 1].startsWith('- ') &&
      !INTEGRATION_LINE_RE.test(collapsed[i + 1]) &&
      !/^-\s*(?:TTCB|Mục đích|Khẩu lệnh|Bài tập\s*\d+|Nhịp\s*1)/i.test(collapsed[i + 1]) &&
      (i + 2 >= collapsed.length ||
        !collapsed[i + 2].startsWith('- ') ||
        /^-\s*(?:Mục đích|TTCB)/i.test(collapsed[i + 2]) ||
        INTEGRATION_LINE_RE.test(collapsed[i + 2]))
    ) {
      let execBody = collapsed[i + 1].replace(/^-\s*/, '');
      execBody = execBody
        .replace(/\bKhi\s+[^,.]{4,35},\s*thân người giữ nguyên như TTCB\.\s*/gi, 'Thân giữ nguyên, ')
        .replace(/\bKết thúc động tác,\s*đầu về tư thế thẳng,\s*mắt nhìn thẳng\.?/gi, 'về thẳng.')
        .replace(/\bKết thúc động tác,\s*về tư thế chuẩn bị\.?/gi, 'về TTCB.')
        .replace(/\bTừ TTCB,\s*thực hiện\s+/gi, 'Thực hiện ');
      out.push(polishVietnameseLine(`${line} ${execBody}`));
      i++;
      continue;
    }

    out.push(polishVietnameseLine(line));
  }

  return out;
}

/**
 * CỘT 1 (NỘI DUNG):
 * Chỉ giữ tên hoạt động, tên động tác, kỹ thuật động tác ngắn gọn chuẩn SGV,
 * tên/mục đích/cách chơi/luật chơi trò chơi, bài tập phát triển thể lực, bài tập vận dụng,
 * mục đích phát triển tố chất – phẩm chất, và các dòng Tích hợp (KNS, NLS, BVMT, QPAN, ATGT, Quyền trẻ em).
 * Tuyệt đối KHÔNG chứa từ ngữ về Giáo viên/Học sinh hay tổ chức lớp.
 */
export function sanitizeColumn1Content(content: string = ''): string {
  if (!content || !content.trim()) return content;
  const role = detectRowPedagogicalRole(content);
  const rawLines = content.split('\n');
  const cleanedLines: string[] = [];

  for (const rawLine of rawLines) {
    let line = rawLine.trim();
    if (!line) continue;

    const isIntegrationLine = INTEGRATION_LINE_RE.test(line);

    if (
      !isIntegrationLine &&
      (
        /^-?\s*Gợi ý tổ chức\s*\(SGV\)\s*:/i.test(line) ||
        /^-?\s*Thu dọn dụng cụ\b/i.test(line) ||
        /^-?\s*Nhắc\s+(?:HS|học sinh)\s+lau mồ hôi/i.test(line) ||
        /^-?\s*Đánh giá kết quả cuối bài học/i.test(line) ||
        /^-?\s*Giáo viên lưu ý\b/i.test(line) ||
        /^-?\s*Cán sự lớp lên điều hành\b/i.test(line) ||
        /^-?\s*Các bạn đã hoàn thành ngồi cổ vũ/i.test(line)
      )
    ) {
      continue;
    }

    if (isIntegrationLine) {
      // Preserve integration lines intact, only removing leaked GV/HS labels inside Col 1
      line = line
        .replace(/\b(?:GV|giáo viên)\b/gi, '')
        .replace(/\b(?:HS|học sinh)\b/gi, '');
      cleanedLines.push(polishVietnameseLine(line));
      continue;
    }

    if (role === 'opening' || role === 'warmup_game' || role === 'practice_game') {
      line = line
        .replace(/^-?\s*(?:GV|Giáo viên)\s+cho\s+(?:HS|học sinh)\s+thực hiện\s+xoay\s+các\s+khớp[^.]*\.?/gi, '- Xoay kỹ các khớp (cổ, vai, cánh tay, cổ tay, hông, gối, cổ chân) làm nóng cơ thể.')
        .replace(/^-?\s*Người điều khiển cho người chơi thực hiện xoay các khớp[^.]*\.?/gi, '- Xoay kỹ các khớp (cổ, vai, cánh tay, cổ tay, hông, gối, cổ chân) làm nóng cơ thể.')
        .replace(/;\s*nhắc\s+(?:HS|học sinh)\s+lau mồ hôi[^.]*\.?/gi, '.')
        .replace(/Kiểm tra vệ sinh sân tập,\s*trang phục,\s*sức khỏe\s*(?:HS|học sinh)\s*;\s*phổ biến mục tiêu/gi, 'Nhiệm vụ, yêu cầu và mục tiêu')
        .replace(/Kiểm tra vệ sinh sân bãi,\s*trang phục,\s*sức khỏe\s*(?:HS|học sinh)\s*;\s*phổ biến mục tiêu/gi, 'Nhiệm vụ, yêu cầu và mục tiêu')
        .replace(/\btheo hiệu lệnh của\s*(?:GV|giáo viên)\b/gi, 'theo hiệu lệnh')
        .replace(/\btheo hiệu lệnh\s*(?:GV|giáo viên)\b/gi, 'theo hiệu lệnh')
        .replace(/\btheo khẩu lệnh của\s*(?:GV|giáo viên)\b/gi, 'theo khẩu lệnh')
        .replace(/\btheo nhịp hô của\s*(?:GV|giáo viên)\s*(?:và cán sự lớp)?\b/gi, 'theo nhịp hô')
        .replace(/\bdo\s*(?:GV|giáo viên)\s*(?:hô|quy định|chỉ định|làm mẫu)\b/gi, 'theo quy định')
        .replace(/\bkhi\s*(?:GV|giáo viên)\s*hô\b/gi, 'khi có hiệu lệnh')
        .replace(/\b(?:GV|Giáo viên)\s*(?:hô|phát lệnh|thổi còi|ra hiệu lệnh)\b/gi, 'Có hiệu lệnh')
        .replace(/\b(?:GV|Giáo viên)\s*nêu\b/gi, 'Nêu')
        .replace(/\b(?:GV|Giáo viên)\s*chia\b/gi, 'Chia đội hình thành')
        .replace(/\b(?:GV|Giáo viên)\b/gi, 'người điều khiển')
        .replace(/\b(?:học sinh|HS)\s+ngồi\b/gi, 'người chơi ngồi')
        .replace(/\b(?:học sinh|HS)\s+đứng\b/gi, 'người chơi đứng')
        .replace(/\b(?:học sinh|HS)\s+chạy\b/gi, 'người chơi chạy')
        .replace(/\b(?:học sinh|HS)\s+thực hiện\b/gi, 'người chơi thực hiện')
        .replace(/\b(?:học sinh|HS)\s+cầm\b/gi, 'người chơi cầm')
        .replace(/\b(?:học sinh|HS)\s+bật\b/gi, 'người chơi bật')
        .replace(/\b(?:học sinh|HS)\s+nào\b/gi, 'người chơi nào')
        .replace(/\b(?:học sinh|HS)\s+đầu hàng\b/gi, 'người chơi đầu hàng')
        .replace(/\b(?:học sinh|HS)\s+tiếp theo\b/gi, 'người chơi tiếp theo')
        .replace(/\b(?:học sinh|HS)\s+số\b/gi, 'người chơi số')
        .replace(/\bem nào\b/gi, 'người chơi nào')
        .replace(/\b(?:từng\s+)?(?:học sinh|HS|các em)\b/gi, 'người chơi')
        .replace(/\b(?:cả lớp|toàn lớp)\b/gi, 'các đội chơi')
        .replace(/\bTổ chức thi đấu tổng kết giữa các tổ\s*\(([^)]+)\)\.?/gi, 'Hình thức thi đấu tổng kết ($1).')
        .replace(/\(Tiết\s+(\d+\/\d+):\s*tổ chức chơi thi đua sôi nổi giữa các tổ\s*\(([^)]+)\)\s*để khởi động toàn thân\.?\)/gi, '(Tiết $1 · Thi đua khởi động $2)')
        .replace(/\(Tiết\s+(\d+\/\d+):\s*nhắc nhanh luật chơi,\s*tăng tốc độ phản xạ và chuyển đổi hiệu lệnh\.?\)/gi, '(Tiết $1 · Nâng tốc độ phản xạ)');
    } else {
      line = line
        .replace(/;\s*nhắc\s+(?:HS|học sinh)\s+lau mồ hôi[^.]*\.?/gi, '')
        .replace(/-\s*Thu dọn dụng cụ[^.]*\.?/gi, '')
        .replace(/^([-•*+]\s*){2,}/g, '- ')
        .replace(/^-\s*(?:(?:GV|Giáo viên)\s+)?hướng dẫn\s+(?:(?:HS|học sinh)\s+)?làm\s+/i, '- Thực hành ')
        .replace(/\btheo hướng dẫn của\s*(?:GV|giáo viên)\b/gi, 'đúng kỹ thuật')
        .replace(/\btheo nhịp hô của\s*(?:GV|giáo viên)(?:\s*và cán sự lớp)?\b/gi, 'theo nhịp hô chuẩn')
        .replace(/\btheo hiệu lệnh\s*(?:của\s*)?(?:GV|giáo viên)\b/gi, 'theo hiệu lệnh')
        .replace(/\bdưới sự điều hành của\s*(?:tổ trưởng|cán sự lớp|GV|giáo viên)\b/gi, 'đều nhịp, đúng kỹ thuật')
        .replace(/\b(?:GV|Giáo viên)\s*(?:đo đạc|chấm điểm|đánh giá|nhận xét|làm mẫu|hô nhịp|lưu ý)[^.;]*[.;]?/gi, '')
        .replace(/;\s*lớp nhận xét và\s*(?:GV|giáo viên)\s*đánh giá[^.]*\.?/gi, '.')
        .replace(/;\s*các tổ khác quan sát,?\s*nhận xét[^.]*\.?/gi, '.')
        .replace(/;\s*các tổ còn lại quan sát,?\s*nhận xét[^.]*\.?/gi, '.')
        .replace(/;\s*lớp quan sát nhận xét thi đua\.?/gi, '.')
        .replace(/\b(?:Mời|Cử)\s+1\s*[–-]\s*2\s*tổ\/nhóm lên thực hiện mẫu động tác mới để cả lớp quan sát,?\s*rút kinh nghiệm\.?/gi, 'Trình diễn kỹ thuật động tác mới đúng tư thế, biên độ.')
        .replace(/\b(?:HS|Học sinh)\s+tự chọn thêm\b/gi, 'Chọn phối hợp thêm')
        .replace(/\bđảm bảo sức khỏe\s*(?:HS|học sinh)\b/gi, 'phù hợp thể lực, bảo đảm an toàn')
        .replace(/\bphù hợp sức khỏe\s*(?:HS|học sinh)\b/gi, 'phù hợp thể lực')
        .replace(/\bTổ chức thực hiện phối hợp theo tổ\s*\(([^)]+)\)\s*để hoàn thành mục tiêu thể lực cuối bài\.?/gi, 'Thực hiện phối hợp ($1) nhằm phát triển thể lực toàn diện.')
        .replace(/\bLớp chia làm 4 tổ di chuyển về 4 khu vực quy định trên sân bãi;?\s*tổ trưởng điều khiển tổ ôn luyện\b/gi, 'Nội dung luyện tập theo tổ, nhóm:')
        .replace(/\bChia 4 tổ về 4 khu vực\s*(?:sân tập;?)?\s*(?:tổ trưởng điều khiển\s*)?(?:ôn luyện|tập)\b/gi, 'Nội dung luyện tập theo tổ, nhóm:')
        .replace(/\b4 tổ chia khu vực:\s*/gi, 'Nội dung luyện tập theo tổ, nhóm: ')
        .replace(/\b4 tổ tự quản luyện tập\b/gi, 'Luyện tập theo tổ, nhóm')
        .replace(/\bCác tổ luyện hoàn thiện\b/gi, 'Luyện tập hoàn thiện')
        .replace(/\b(?:Toàn lớp|Cả lớp)\s+(?:tập đồng loạt|tập chậm|thực hiện thử|thực hiện|tập|ôn đồng loạt)\b/gi, 'Luyện tập đồng loạt')
        .replace(/\b(?:Mỗi\s+)?(?:học sinh|HS)\s+thực hiện\b/gi, 'Thực hiện')
        .replace(/\b(?:Học sinh|HS)\s+chưa đạt[^.]*\./gi, 'Thực hiện bổ sung hoàn thiện kỹ thuật lượt 2.')
        .replace(/\bTừng cặp\s*(?:hai bạn quay mặt đối diện nhau|đối diện|đôi)\s*:?\s*(?:1 bạn\s*)?/gi, 'Luyện tập cặp đôi: ')
        .replace(/,\s*1 bạn quan sát[^,.]*rồi đổi vai/gi, ', quan sát phát hiện và điều chỉnh lỗi sai kỹ thuật')
        .replace(/\bđể cả lớp quan sát\b/gi, '')
        .replace(/\b(?:tổ trưởng|cán sự lớp|cán sự|GV|giáo viên|học sinh|HS|các em|thầy\/cô|thầy cô)\b/gi, '')
        .replace(/^-\s*Luyện tập cặp đôi:\s*để tập luyện\.?$/i, '- Luyện tập cặp đôi đối diện, quan sát và sửa lỗi kỹ thuật cho nhau.');
    }

    if (role === 'practice_31' || role === 'practice_32' || role === 'practice_33') {
      line = line.replace(/\s*\(\s*\d+\s*[–-]\s*\d+\s*(?:lần|lượt)\s*\)/gi, '');
    }

    line = line.replace(/^([-•*+]\s*){2,}/g, '- ');
    line = polishVietnameseLine(line);
    if (!line || /^[-•*+]\s*\.?$/.test(line)) continue;
    cleanedLines.push(line);
  }

  const phase = detectRowPhase(content);
  const compacted = compactVerboseColumn1Lines(cleanedLines, role, phase);

  // Prevent bare movement headings ending with ":" in new-learning 2.1 rows without a brief technique cue
  if (role === 'knowledge' && (phase === 'intro' || phase === 'new_and_review' || phase === 'default')) {
    for (let i = 0; i < compacted.length; i++) {
      const cur = compacted[i];
      const next = compacted[i + 1] || '';
      if (
        /^\*\s+[^:]{6,}:\s*$/.test(cur) &&
        (!next || /^\*\s+/.test(next) || INTEGRATION_LINE_RE.test(next))
      ) {
        compacted[i] = `${cur} Thực hiện đúng TTCB, biên độ và kỹ thuật theo tranh SGK.`;
      }
    }
  }

  const joined = compacted.join('\n');
  const lowerJoined = joined.toLowerCase();
  const isRepeatPeriodGame =
    phase === 'review_consolidate' ||
    phase === 'synthesis_assessment' ||
    phase === 'new_and_review' ||
    /như tiết 1|như tiết trước|\(tiết\s*[2-9]/i.test(lowerJoined);
  const needsPurposeLine =
    role === 'practice_game' && !isRepeatPeriodGame && !lowerJoined.includes('mục đích:');

  if (needsPurposeLine) {
    compacted.push(`- Mục đích: ${inferPedagogicalPurpose(joined, role)}`);
  }

  return compacted.join('\n').trim();
}

/**
 * CỘT 3 (HOẠT ĐỘNG CỦA GIÁO VIÊN):
 * Chỉ ghi các kỹ thuật giảng dạy thuần của Giáo viên, giữ nguyên các dòng Tích hợp (đã bỏ từ HS/GV).
 */
export function sanitizeColumn3Teacher(gv: string = ''): string {
  if (!gv || !gv.trim()) return gv;

  const lines = gv
    .split('\n')
    .map((rawLine) => {
      let line = rawLine.trim();
      if (!line) return '';

      const isIntegrationLine = INTEGRATION_LINE_RE.test(line);

      if (
        !isIntegrationLine &&
        (
          /^-?\s*(?:Làm quen động tác|Hình thành động tác mới|Đặt câu hỏi làm quen|Tổ chức hình thành động tác mới|Tổ chức luyện tập\s*\(SGV\))\s*:/i.test(line) ||
          /^\*\s*Với các (?:động tác|bài tập phối hợp)\s*:/i.test(line) ||
          /^[-•*+]?\s*(?:Bước|Lần)\s*[1-5]\s*:/i.test(line)
        )
      ) {
        return '';
      }

      line = line
        .replace(/^([-•*+]\s*)(?:GV|Giáo viên)\s+/i, '$1')
        .replace(/:\s*(?:GV|Giáo viên)\s+/gi, ': ')
        .replace(/;\s*(?:GV|giáo viên)\s+/gi, '; ')
        .replace(/\.\s*(?:GV|Giáo viên)\s+/gi, '. ');

      if (!isIntegrationLine) {
        line = line
          .replace(/\s*\(\s*lần 1\s*[–-]\s*2\s*do\s*(?:GV|giáo viên)\s*hô[^)]*\)/gi, '')
          .replace(/\s*\(\s*(?:HS\s+tập\s*)?\d+\s*(?:[–-]\s*\d+\s*)?(?:lần|lượt)(?:\s*8\s*nhịp)?(?:\s*tính điểm)?\s*\)/gi, '')
          .replace(/\b(?:từ\s*)?\d+\s*[–-]\s*\d+\s*(?:lần|lượt)(?:\s*8\s*nhịp)?(?:\s*(?:làm quen|tính điểm))?\b/gi, '')
          .replace(/\b\d+\s*lần\s*8\s*nhịp\b/gi, '')
          .replace(/\bchơi thử\s*1\s*lượt\b/gi, 'chơi thử')
          .replace(/\bthực hiện\s*2\s*lần\b/gi, 'thực hiện')
          .replace(/\s*\(\s*SGV\s+Lớp\s*\d+[^)]*\)/gi, '');
      }

      line = line
        .replace(/\bHướng dẫn cho\s*(?:học sinh|HS)\s+thực hiện\b/gi, 'Hướng dẫn thực hiện')
        .replace(/\bHướng dẫn\s*(?:học sinh|HS)\s+thực hiện\b/gi, 'Hướng dẫn thực hiện')
        .replace(/\bHướng dẫn\s*(?:học sinh|HS)\s+quan sát\b/gi, 'Hướng dẫn quan sát')
        .replace(/\bHướng dẫn\s*(?:học sinh|HS)\s+nhận xét\b/gi, 'Hướng dẫn nhận xét')
        .replace(/\bHướng dẫn\s*(?:học sinh|HS)\s+/gi, 'Hướng dẫn ')
        .replace(/\bTổ chức cho\s*(?:học sinh|HS|cả lớp|lớp)\s+/gi, 'Tổ chức ')
        .replace(/\bhỗ trợ cả lớp giữ nhịp/gi, 'hỗ trợ giữ nhịp')
        .replace(/\bmọi\s*(?:học sinh|HS)\s+đều được tham gia/gi, 'mọi thành viên đều được tham gia')
        .replace(/\btiến bộ của từng\s*(?:học sinh|HS)\b/gi, 'tiến bộ của từng cá nhân')
        .replace(/\bvà để\s*(?:học sinh|HS|các em)\s+tự\b/gi, ', gợi mở tự')
        .replace(/\bđể\s*(?:học sinh|HS|các em)\s+tự\b/gi, 'gợi mở tự')
        .replace(/\bCho\s+1\s*[–-]\s*2\s*(?:học sinh|HS)\s+thực hiện lại\b/gi, 'Mời đại diện thực hiện lại')
        .replace(/\bGọi\s+1\s*[–-]\s*2\s*(?:học sinh|HS)\s+làm mẫu lại\b/gi, 'Mời đại diện làm mẫu lại')
        .replace(/\bCho\s*(?:học sinh|HS)\s+quan sát\b/gi, 'Giới thiệu')
        .replace(/\bCho\s*(?:học sinh|HS)\s+chơi thử\b/gi, 'Tổ chức chơi thử')
        .replace(/\bCho\s*(?:học sinh|HS)\s+bắt cặp\b/gi, 'Tổ chức bắt cặp')
        .replace(/\bCho\s*(?:học sinh|HS|cả lớp|lớp)\s+tập\b/gi, (m, off) => (off <= 2 ? 'Điều hành tập' : 'điều hành tập'))
        .replace(/\bCho\s*(?:học sinh|HS|cả lớp|lớp)\s+ôn\b/gi, (m, off) => (off <= 2 ? 'Điều hành ôn' : 'điều hành ôn'))
        .replace(/\bCho\s*(?:học sinh|HS|cả lớp|lớp)\s+chơi\b/gi, (m, off) => (off <= 2 ? 'Tổ chức chơi' : 'tổ chức chơi'))
        .replace(/\bCho\s+cán sự điều khiển\b/gi, (m, off) => (off <= 2 ? 'Giao điều hành' : 'giao điều hành'))
        .replace(/\bGiao\s+cán sự điều hành\s*(?:cả lớp\s*)?/gi, (m, off) => (off <= 2 ? 'Điều hành ' : 'điều hành '))
        .replace(/\bGiao\s+tổ trưởng\s*(?:hô nhịp chậm cho tổ ôn|điều hành ôn luyện)\b/gi, (m, off) => (off <= 2 ? 'Tổ chức luyện tập theo tổ, nhóm' : 'tổ chức luyện tập theo tổ, nhóm'))
        .replace(/\bđiều hành\s*(?:học sinh|HS|toàn lớp|cả lớp|lớp)\s+/gi, 'điều hành ')
        .replace(/\bkiểm tra\s+(?:vệ sinh sân bãi,\s*trang phục,\s*)?sức khỏe\s*(?:học sinh|HS)\b/gi, (m) =>
          m.replace(/\s*(?:học sinh|HS)\b/gi, '')
        )
        .replace(/\bthăm hỏi sức khỏe\s*(?:học sinh|HS)\b/gi, 'thăm hỏi sức khỏe')
        .replace(/\bsức khỏe\s*(?:của\s*)?(?:học sinh|HS|từng em|các em)\b/gi, 'tình trạng sức khỏe')
        .replace(/\bgiúp\s*(?:học sinh|HS)\s+nhận biết\b/gi, 'gợi mở nhận biết')
        .replace(/\bnhắc\s*(?:nhở\s*)?(?:học sinh|HS)\s+(?:khác\s+)?/gi, 'nhắc nhở ')
        .replace(/\bdặn\s*(?:dò\s*)?(?:học sinh|HS)\s+/gi, 'dặn dò ')
        .replace(/\b(tuyên dương|động viên|khích lệ)\s+(?:các\s+)?(?:học sinh|HS)\s+(có thể lực yếu|tích cực|hoàn thành tốt|tiến bộ)/gi, (_, verb, qual) =>
          `${verb} các cá nhân ${qual}`
        )
        .replace(/\b(tuyên dương|động viên|khích lệ)\s+(?:các\s+)?(?:học sinh|HS|các em)\b/gi, '$1')
        .replace(/\b(?:kèm|hỗ trợ|bồi dưỡng|uốn nắn)\s+(?:cho\s+)?(?:các\s+)?(?:học sinh|HS)\s+(?:còn\s+)?(?:lúng túng|yếu|chưa đạt yêu cầu|còn sai nhịp)/gi, (m) =>
          m.replace(/\s*(?:cho\s+)?(?:các\s+)?(?:học sinh|HS)\s+/gi, ' kịp thời các trường hợp ')
        )
        .replace(/\buốn nắn kịp thời\s*(?:học sinh|HS)\s+/gi, 'uốn nắn kịp thời các trường hợp ')
        .replace(/\bsửa lỗi sai chung về ([^.;]+?)\s+cho\s*(?:học sinh|HS)\b/gi, 'sửa lỗi sai chung về $1')
        .replace(/\bsửa lỗi sai cho từng nhóm\s*(?:học sinh|HS)\b/gi, 'sửa lỗi sai cho từng nhóm')
        .replace(/\bkiểm tra bổ sung cho\s*(?:học sinh|HS)\s+có nhu cầu\b/gi, 'kiểm tra bổ sung các trường hợp có nhu cầu')
        .replace(/\bcho cả lớp nhận xét\b/gi, 'gợi ý nhận xét')
        .replace(/\bcho cả lớp tập\b/gi, 'điều hành tập')
        .replace(/\bcho lớp chơi thử\b/gi, 'tổ chức chơi thử')
        .replace(/\bcho lớp tập\b/gi, 'điều hành tập')
        .replace(/\bhướng dẫn lớp cổ vũ văn minh\b/gi, 'điều hành cổ vũ văn minh')
        .replace(/\btổ chức lớp nhận xét\b/gi, 'tổ chức nhận xét')
        .replace(/\bđể cả lớp tập\b/gi, 'để thực hiện')
        .replace(/\bcho\s+(?:từng\s+)?(?:học sinh|HS|các em)\b/gi, '')
        .replace(/\bcủa\s+(?:học sinh|HS|các em|từng em)\b/gi, '')
        .replace(/\b(?:học sinh|HS|các em|từng em)\b/gi, '')
        .replace(/\bdo\s*(?:GV|giáo viên)\s*hô\b/gi, 'theo nhịp hô')
        .replace(/\b(?:GV|giáo viên)\b/gi, '');

      return polishVietnameseLine(line);
    })
    .filter((l) => l && !/^[-•*+]\s*\.?$/.test(l));

  return lines.join('\n').trim();
}

/**
 * CỘT 4 (HOẠT ĐỘNG CỦA HỌC SINH):
 * Giữ hoạt động, sự ghi nhận/tiếp thu, năng lực – phẩm chất của Học sinh và giữ nguyên các dòng Tích hợp (đã bỏ từ GV).
 */
export function sanitizeColumn4Student(hs: string = ''): string {
  if (!hs || !hs.trim()) return hs;

  const lines = hs
    .split('\n')
    .map((rawLine) => {
      let line = rawLine.trim();
      if (!line) return '';

      line = line
        .replace(/:\s*(?:HS|Học sinh)\s+/gi, ': ')
        .replace(/\bdưới sự đồng hành của gia đình\/(?:GV|giáo viên)\b/gi, 'dưới sự đồng hành của gia đình')
        .replace(/\btheo chỉ dẫn của\s*(?:giáo viên|GV)\b/gi, 'theo hướng dẫn')
        .replace(/\btheo sự điều khiển của\s*(?:giáo viên|GV)\b/gi, 'theo hướng dẫn')
        .replace(/\btheo hướng dẫn của\s*(?:giáo viên|GV)\b/gi, 'theo hướng dẫn')
        .replace(/\btheo hướng dẫn\s*(?:giáo viên|GV)\b/gi, 'theo hướng dẫn')
        .replace(/\btheo nhịp hô của\s*(?:giáo viên|GV)\s*(?:và cán sự lớp|\/tổ trưởng)?\b/gi, 'theo nhịp hô và khẩu lệnh')
        .replace(/\btheo nhịp hô\s*(?:giáo viên|GV)\b/gi, 'theo nhịp hô và khẩu lệnh')
        .replace(/\btheo hiệu lệnh của\s*(?:giáo viên|GV)\b/gi, 'theo hiệu lệnh')
        .replace(/\btheo hiệu lệnh\s*(?:giáo viên|GV)\b/gi, 'theo hiệu lệnh')
        .replace(/\btheo nhắc nhở của\s*(?:giáo viên|GV)\b/gi, 'theo nhắc nhở sửa sai')
        .replace(/\bkhi\s*(?:giáo viên|GV)\s*nhắc nhở\b/gi, 'khi được nhắc nhở sửa sai')
        .replace(/\bđộng tác làm mẫu của\s*(?:giáo viên|GV)\b/gi, 'động tác làm mẫu')
        .replace(/\bđộng tác mẫu của\s*(?:giáo viên|GV)\b/gi, 'động tác làm mẫu')
        .replace(/\blắng nghe\s*(?:giáo viên|GV)\s+phân tích\b/gi, 'lắng nghe phân tích')
        .replace(/\blắng nghe phân tích của\s*(?:giáo viên|GV)\b/gi, 'lắng nghe phân tích')
        .replace(/\blắng nghe\s*(?:giáo viên|GV)\s+/gi, 'lắng nghe ')
        .replace(/\bquan sát\s*(?:giáo viên|GV)\s+hướng dẫn\b/gi, 'quan sát hướng dẫn')
        .replace(/\bquan sát\s*(?:giáo viên|GV)\s+làm mẫu\b/gi, 'quan sát làm mẫu')
        .replace(/\bquan sát\s*(?:giáo viên|GV)\s+/gi, 'quan sát ')
        .replace(/\bcùng\s*(?:giáo viên|GV)\b/gi, '')
        .replace(/\bchào thầy\/cô\b/gi, 'chào nghiêm túc')
        .replace(/\bchào thầy cô\b/gi, 'chào nghiêm túc')
        .replace(/\b(?:của\s+)?(?:giáo viên|GV|thầy\/cô|thầy cô)\b/gi, '');

      return polishVietnameseLine(line);
    })
    .filter((l) => l && !/^[-•*+]\s*\.?$/.test(l));

  return lines.join('\n').trim();
}

/**
 * Detects whether a Teacher cell (body only, excluding integration lines) needs upgrading:
 * - Bloated SGV dumps (Bước 1 / Lần 1 / tập 2–4 lần)
 * - Overly robotic/thin 2-line boilerplate (< 220 chars on knowledge/opening/game, or < 140 chars on practice/fitness)
 * - Contains old GV/HS overlap
 */
function needsContextualTeacherUpgrade(rawBody: string, cleanedBody: string, role: LessonRowPedagogicalRole): boolean {
  if (!cleanedBody || cleanedBody.length < 40) return true;
  if (
    /Làm quen động tác|Hình thành động tác mới|Bước\s*[1-4]\s*:|Lần\s*[1-4]\s*:|2 lần 8 nhịp|tập từ 2|lần 1\s*[–-]\s*2\s*do\s*GV|Tổ chức luyện tập\s*\(SGV\)|có thể tham khảo câu hỏi|cho HS quan sát tranh/i.test(
      rawBody
    )
  ) {
    return true;
  }
  // Upgrade previous generic & pre-6C system templates (including Tuan 8/9 & non-SGV fallback rows)
  // so every week across all 5 grades reflects the official 6C Primary PE strategy without overwriting custom teacher prose.
  if (
    /^- Kiểm tra nhanh kỹ thuật cũ, nhận xét điểm cần khắc phục\.$/m.test(cleanedBody) ||
    /^- Phổ biến yêu cầu, điều hành luyện tập đồng loạt đúng nhịp, tư thế\.$/m.test(cleanedBody) ||
    /^- Phân khu vực an toàn, giao nhiệm vụ và tổ chức luyện tập theo tổ, nhóm\.$/m.test(cleanedBody) ||
    /^- Tổ chức luyện tập cặp đôi\/cá nhân, định hướng tiêu chí sửa lỗi chéo\.$/m.test(cleanedBody) ||
    /phù hợp tâm lí Lớp|gợi mở so sánh điểm đúng – chưa đúng|phát huy vai trò tự quản\.$/m.test(cleanedBody) ||
    /^- Tạo điều kiện luyện tập đồng loạt .+ \(hô nhịp/m.test(cleanedBody) ||
    /^- Tổ chức luyện tập tổ\/nhóm \(phân khu vực/m.test(cleanedBody) ||
    /^- Tạo môi trường luyện tập cặp đôi\/cá nhân cho /m.test(cleanedBody) ||
    /^- Nêu tên bài tập (?:phát triển )?thể lực, thị phạm tư thế chuẩn/m.test(cleanedBody) ||
    /^- Nhận lớp, kiểm tra sĩ số, vệ sinh sân bãi, trang phục, sức khỏe; phổ biến mục tiêu, yêu cầu tiết học\./m.test(cleanedBody) ||
    /^- Tập trung lớp, thăm hỏi sức khỏe/m.test(cleanedBody) ||
    /^- Cho cán sự điều khiển khởi động xoay các khớp/m.test(cleanedBody) ||
    /^- Hô nhịp (?:rõ ràng )?điều khiển tập đồng loạt/m.test(cleanedBody) ||
    /^- Hô nhịp Điều hành tập/m.test(cleanedBody) ||
    /^- Phân chia 4 khu vực an toàn, tổ chức luyện tập theo tổ, nhóm/m.test(cleanedBody) ||
    /^- Tổ chức luyện tập cặp đôi, hướng dẫn tiêu chí quan sát chéo/m.test(cleanedBody) ||
    /^- Nêu tên trò chơi(?:\s+"[^"]+")?, hướng dẫn cách chơi(?:,| và) luật chơi/m.test(cleanedBody) ||
    /^- Nêu tên, phổ biến ngắn gọn luật chơi/m.test(cleanedBody) ||
    /^- Quan sát, nhắc nhở tập đúng biên độ và nhịp hô\./m.test(cleanedBody) ||
    /^- Khởi động cùng, nhắc nhở xoay đúng biên độ\./m.test(cleanedBody) ||
    /^- Làm mẫu động tác chuẩn xác và phân tích kỹ thuật từng nhịp\./m.test(cleanedBody) ||
    /^- Điều hành thả lỏng toàn thân, rũ tay chân, hít thở sâu để hồi phục\./m.test(cleanedBody) ||
    /^- Hướng dẫn thả lỏng sâu, nêu câu hỏi vận dụng/m.test(cleanedBody) ||
    /^- Nhận lớp, phổ biến mục tiêu/m.test(cleanedBody) ||
    /^- Giao nhiệm vụ cho 4 tổ trưởng/m.test(cleanedBody) ||
    /^- Củng cố động tác/m.test(cleanedBody) ||
    /^- Điều hành tập ghép nối liên hoàn .+ theo nhịp chuẩn, chuyển giao dần vai trò hô nhịp tự quản\.$/m.test(cleanedBody) ||
    /^- Điều hành tổng duyệt đồng loạt .+ ở tốc độ chuẩn; kiểm tra độ dứt khoát/m.test(cleanedBody)
  ) {
    return true;
  }
  // Auto-upgrade legacy explicit "(6C)" / "<20% nói" / ">80% vận động" robotic markers to natural, unlabelled prose
  if (/\(6C\)|hồi tĩnh 6C|<20%\s*nói|>80%\s*vận động|đập tay khen/i.test(cleanedBody)) {
    return true;
  }
  if (cleanedBody.length > 520) return true;
  if (role === 'knowledge' && cleanedBody.length < 70) return true;
  return false;
}

/**
 * Detects whether a Student cell (body only, excluding integration lines) needs upgrading to
 * movement-specific, concise GDPT 2018 prose (preserving custom teacher edits).
 */
function needsContextualStudentUpgrade(rawBody: string, cleanedBody: string, role: LessonRowPedagogicalRole): boolean {
  if (!cleanedBody || cleanedBody.length < 36) return true;
  if (/\b(?:GV|giáo viên|thầy\/cô|thầy cô)\b/i.test(rawBody)) return true;
  if (/\(6C\)|>80%\s*thời lượng|tâm thế "em có thể"/i.test(cleanedBody)) return true;
  if (
    /^- Tập trung 4 hàng ngang so le; lắng nghe, quan sát tranh và động tác mẫu\./m.test(cleanedBody) ||
    /^- Tập trung đội hình quan sát; tự tập lại động tác cũ, nhận biết/m.test(cleanedBody) ||
    /^- Giữ đội hình giãn cách; chủ động tập đồng loạt đúng nhịp, đúng tư thế\.$/m.test(cleanedBody) ||
    /^- Di chuyển về khu vực tổ; tự quản đội hình luyện tập và trình diễn\.$/m.test(cleanedBody) ||
    /^- Qua thực hành, (?:học cách giữ hàng thẳng|rèn kỹ năng phối hợp|chủ động làm chủ nhịp độ)/m.test(cleanedBody) ||
    /^- Qua hoạt động nhóm, (?:học cách đứng đúng vị trí tổ|học cách tự tổ chức đội hình|thể hiện năng lực tự tổ chức)/m.test(cleanedBody) ||
    /^- Qua luyện tập cặp đôi, (?:học cách tập luân phiên|học cách quan sát chéo|rèn kỹ năng tự luyện|phát triển kỹ năng tự luyện)/m.test(cleanedBody) ||
    /^- Qua bài tập, (?:học cách tập đều nhịp vừa sức|biết thực hiện đúng tư thế an toàn|biết tự điều tiết nhịp độ)/m.test(cleanedBody) ||
    /^- Bắt chước mô phỏng chậm theo hướng dẫn, bước đầu tự thực hiện đúng tư thế cơ bản/m.test(cleanedBody) ||
    /^- Trải nghiệm thực hành mô phỏng đúng nhịp, bước đầu tự thực hiện và kết nối mượt mà/m.test(cleanedBody) ||
    /^- Tập trung đội hình 4 hàng ngang, lớp trưởng báo cáo sĩ số; lắng nghe mục tiêu bài học\./m.test(cleanedBody) ||
    /^- Đội hình 4 hàng ngang so le, giãn cách 1 sải tay\.\n- Thực hiện động tác đều/m.test(cleanedBody) ||
    /^- Di chuyển về 4 khu vực quy định, tổ chức đội hình luyện tập theo điều hành của tổ trưởng/m.test(cleanedBody) ||
    /^- Xếp đội hình cặp đôi đứng đối diện: lần lượt tập, quan sát góp ý sửa lỗi/m.test(cleanedBody)
  ) {
    return true;
  }
  const hasLearningOutcome =
    /học được|học cách|biết cách|biết áp dụng|phát triển năng lực|nâng cao năng lực|hình thành|thể hiện|rèn |phân hóa|tự nhận ra|tự nhận xét|tự tin|tự giác|tự quản|tự chọn|xếp hàng|dóng hàng/i.test(
      cleanedBody
    );
  if (!hasLearningOutcome) return true;
  if (role === 'knowledge' && cleanedBody.length < 70) return true;
  if (cleanedBody.length > 540) return true;
  return false;
}

/**
 * Compacts already-saved / legacy review or repeat-period rows (Tiết 2+, Ôn tập, Tập luyện)
 * so movements without new learning, repeated games (1.3 & 3.4), and repeated application (4.2)
 * NEVER carry verbose rules/TTCB walls while ALWAYS preserving new-movement technique and integration lines.
 */
function compactLegacyReviewRowContent(
  cleanCol1: string,
  role: LessonRowPedagogicalRole,
  isPlanRepeatPeriod: boolean,
  isPlanPureReview: boolean
): string {
  if (!isPlanRepeatPeriod) return cleanCol1;
  const lines = cleanCol1.split('\n').filter((l) => l.trim().length > 0);
  const integrationLines = lines.filter((l) => INTEGRATION_LINE_RE.test(l));
  const bodyLines = lines.filter((l) => !INTEGRATION_LINE_RE.test(l));

  // 1. Trò chơi khởi động (1.3 — riêng lẻ hoặc gộp trong Hàng 1)
  if (role === 'warmup_game' || (role === 'opening' && bodyLines.some((l) => /^1\.3\./i.test(l)))) {
    const out: string[] = [];
    let skippingGameDetails = false;
    for (const line of bodyLines) {
      if (/^1\.3\./i.test(line)) {
        const headingClean = line.replace(/\.\s*$/, '').replace(/:\s*$/, '') + ':';
        out.push(headingClean);
        out.push('- Chơi ôn luyện, nâng tốc độ phản xạ và bảo đảm an toàn (cách chơi, luật chơi như tiết 1).');
        skippingGameDetails = true;
        continue;
      }
      if (skippingGameDetails) {
        // Stop skipping if another numbered section begins
        if (/^\d+\.\d+\./.test(line)) {
          skippingGameDetails = false;
          out.push(line);
        }
        continue;
      }
      out.push(line);
    }
    return [...out, ...integrationLines].join('\n');
  }

  // 2. Kiến thức / Ôn tập (2.1) — CHỈ rút gọn khi là tiết ôn tập thuần (KHÔNG có động tác học mới!)
  if (role === 'knowledge' && isPlanPureReview) {
    const hasVerboseTech = bodyLines.some((l) =>
      /^-\s*(?:TTCB|TTCB chung|Nhịp\s*[1-8]|Khẩu lệnh|Cách thực hiện|Thực hiện)\s*:/i.test(l)
    );
    const hasAlreadyConcise = bodyLines.some((l) => /^\*\s*Ôn\s+tập\s*:/i.test(l)) && !hasVerboseTech;
    if (!hasAlreadyConcise) {
      const ctx = extractRowFocusContext(cleanCol1);
      const reviewTarget = ctx.movementFocus || 'các động tác đã học';
      const headingLine = bodyLines.find((l) => /^2\.1\./i.test(l));
      const periodSuffix = headingLine?.match(/\([^)]*Tiết\s*\d+\/\d+[^)]*\)/i)?.[0];
      const out = [
        '2. HOẠT ĐỘNG ÔN TẬP & CỦNG CỐ KỸ THUẬT',
        `2.1. Ôn tập & Củng cố${periodSuffix ? ` ${periodSuffix}` : ''}:`,
        `* Ôn tập: ${reviewTarget}.`,
        '- Trọng tâm: Củng cố tư thế, biên độ, nhịp điệu và sửa lỗi sai thường gặp (không mô tả lại chi tiết kỹ thuật).'
      ];
      return [...out, ...integrationLines].join('\n');
    }
  }

  // 3. Trò chơi vận động (3.4)
  if (role === 'practice_game') {
    const headerLine =
      bodyLines.find((l) => /^(?:3\.[45]\.|[*•-]\s*Trò chơi|Trò chơi)/i.test(l)) || bodyLines[0];
    const hasVerboseGameLines = bodyLines.some((l) =>
      /^-\s*(?:Mục đích|Chuẩn bị|Dụng cụ|Cách chơi|Luật chơi|Phạm quy)\s*:/i.test(l)
    );
    if (headerLine && hasVerboseGameLines) {
      const headingClean = headerLine.replace(/\.\s*$/, '').replace(/:\s*$/, '') + ':';
      const out = [
        headingClean,
        '- Chơi ôn luyện, thi đua nâng nhịp độ theo tổ/nhóm (chuẩn bị, cách chơi, luật chơi như tiết 1).'
      ];
      return [...out, ...integrationLines].join('\n');
    }
  }

  // 4. Vận dụng (4.2)
  if (role === 'application') {
    const out: string[] = [];
    let skippingAppDetails = false;
    for (const line of bodyLines) {
      if (/^4\.2\./i.test(line)) {
        const periodSuffix = line.match(/\([^)]*Tiết\s*\d+\/\d+[^)]*\)/i)?.[0];
        out.push(
          `4.2. Vận dụng${periodSuffix ? ` ${periodSuffix}` : ''}: Tiếp tục vận dụng nội dung bài học vào tự tập hằng ngày và sinh hoạt tập thể.`
        );
        skippingAppDetails = true;
        continue;
      }
      if (skippingAppDetails) {
        if (/^4\.3\./i.test(line) || /nhận xét\s*&\s*xuống lớp/i.test(line)) {
          skippingAppDetails = false;
          out.push(line);
        }
        continue;
      }
      out.push(line);
    }
    if (out.length > 0) {
      return [...out, ...integrationLines].join('\n');
    }
  }

  return cleanCol1;
}

/**
 * Enforces strict CV 5512 3-column pedagogical separation AND grade-specific, movement-specific,
 * SGV-grounded GDPT 2018 + 6C balance while ALWAYS preserving all official integration markers (KNS, NLS, BVMT, QPAN, ATGT, Quyền trẻ em).
 * When `lessonTitle` (or row headings) indicates a review/practice period (Tiết 2+, Ôn tập, Tập luyện),
 * automatically ensures only NEW movements keep detailed technique, while reviewed movements, repeat games (1.3 & 3.4),
 * and repeat application (4.2) remain concise across all 3 columns.
 */
export function enforceStrict3ColumnSeparation(
  rows: LessonRow[],
  grade?: number,
  lessonTitle?: string,
  topic?: string
): LessonRow[] {
  if (!Array.isArray(rows) || rows.length === 0) return rows;

  const planDomain = detectPeDomain(`${lessonTitle || ''}`, topic || '');

  const titleLower = (lessonTitle || '').toLowerCase();
  const isAssessmentPlan = /kiểm tra|đánh giá|tổng kết|xếp loại|tiêu chuẩn rèn luyện/i.test(titleLower);
  const knowledgeRowText =
    rows.find((r) => detectRowPedagogicalRole(r.content || '') === 'knowledge')?.content || '';
  const knowledgePhase = detectRowPhase(knowledgeRowText);
  const allRowsCombined = rows.map((r) => r.content || '').join('\n');

  const isTitlePeriodGt1 = /\(\s*tiết\s*[2-9](?:\s*\/\s*\d+)?\s*\)/i.test(titleLower);
  const isRowPeriodGt1 = /\(\s*tiết\s*[2-9]\s*\/\s*\d+/i.test(allRowsCombined);
  const isTitleReviewPractice =
    /(?:ôn tập|ôn luyện|luyện tập|tập luyện|củng cố|hoàn thiện)/i.test(titleLower) &&
    !/học\s+mới/i.test(titleLower);

  const isPlanRepeatPeriod =
    !isAssessmentPlan &&
    (isTitlePeriodGt1 ||
      isRowPeriodGt1 ||
      isTitleReviewPractice ||
      knowledgePhase === 'review_consolidate' ||
      knowledgePhase === 'synthesis_assessment' ||
      knowledgePhase === 'new_and_review');

  // Pure review = NO new movements taught in this period
  const hasExplicitNewMovementInKnowledge =
    knowledgePhase === 'intro' ||
    knowledgePhase === 'new_and_review' ||
    /học\s+mới|ôn cũ\s*\+\s*(?:học\s*)?mới/i.test(knowledgeRowText) ||
    /học\s+mới/i.test(titleLower);
  const isPlanPureReview =
    isPlanRepeatPeriod &&
    !hasExplicitNewMovementInKnowledge &&
    (isTitleReviewPractice ||
      knowledgePhase === 'review_consolidate' ||
      knowledgePhase === 'synthesis_assessment');

  return rows.map((row) => {
    const rawContent = row.content || '';
    const rawGv = row.gv || '';
    const rawHs = row.hs || '';

    const role = detectRowPedagogicalRole(rawContent);
    const detectedPhase = detectRowPhase(rawContent);
    const effectivePhase: LessonRowPhase =
      isAssessmentPlan
        ? 'assessment'
        : role === 'knowledge'
        ? isPlanPureReview
          ? 'review_consolidate'
          : detectedPhase
        : isPlanRepeatPeriod && (role === 'opening' || role === 'warmup_game' || role === 'practice_game' || role === 'application')
        ? detectedPhase === 'synthesis_assessment'
          ? 'synthesis_assessment'
          : 'review_consolidate'
        : detectedPhase;

    // 1. Sanitize & compact Col 1 (automatically preserves integration lines)
    const sanitizedCol1 = sanitizeColumn1Content(rawContent);
    const cleanCol1 = compactLegacyReviewRowContent(
      sanitizedCol1,
      role,
      isPlanRepeatPeriod,
      isPlanPureReview
    );

    // 2. Preserve existing integration lines in Col 3 (GV) and Col 4 (HS)
    const gvSplit = extractIntegrationLines(rawGv);
    const hsSplit = extractIntegrationLines(rawHs);

    const sanitizedGvBody = sanitizeColumn3Teacher(gvSplit.body);
    const sanitizedHsBody = sanitizeColumn4Student(hsSplit.body);

    const col1WasCompactedForReview = cleanCol1 !== sanitizedCol1;
    // Auto-heal stale Column 3 / Column 4 rows that mistakenly carry Chủ đề 2 (8-beat calisthenics) cues inside a Chủ đề 3 (basic posture) lesson
    const hasCalisthenicsCueDriftInGv =
      planDomain === 'tu_the_knvd' &&
      /nhịp đếm 8 nhịp|sai nhịp 2\s*[×x]\s*8|trình tự 8 nhịp|bài thể dục phát triển chung/i.test(sanitizedGvBody);
    const hasCalisthenicsCueDriftInHs =
      planDomain === 'tu_the_knvd' &&
      /nhịp đếm 8 nhịp|sai nhịp 2\s*[×x]\s*8|trình tự 8 nhịp|bài thể dục phát triển chung/i.test(sanitizedHsBody);

    // Auto-heal Lộn xuôi / Nhào lộn rows that mistakenly carry generic calisthenics/coordination errors or synchronized class-wide drills
    const isLonXuoiPlan = /lộn xuôi|lộn ngược|nhào lộn|lộn trước/i.test(`${lessonTitle || ''} ${cleanCol1}`);
    const hasLonXuoiCueDriftInGv =
      isLonXuoiPlan &&
      (role === 'knowledge' || role === 'practice_31' || role === 'practice_32' || role === 'practice_33') &&
      (/lệch nhịp giữa tay và chân|xoay thân vội|quên thứ tự động tác/i.test(sanitizedGvBody) ||
        (role === 'practice_31' && /tập đồng loạt|hô nhịp rõ/i.test(sanitizedGvBody)));
    const hasLonXuoiCueDriftInHs =
      isLonXuoiPlan &&
      (role === 'knowledge' || role === 'practice_31' || role === 'practice_32' || role === 'practice_33') &&
      (/lệch nhịp giữa tay và chân|xoay thân vội|quên thứ tự động tác/i.test(sanitizedHsBody) ||
        (role === 'practice_31' && /tập đồng loạt|4 hàng ngang/i.test(sanitizedHsBody)));

    // Auto-heal 4.1 Hồi tĩnh rows that accidentally duplicated 4.2 Vận dụng / 4.3 Nhận xét in Column 4
    const hasCooldownDupInHs =
      role === 'cooldown' && /duy trì tự tập luyện|tự nhận xét\s*\(cht|thu dụng cụ gọn/i.test(sanitizedHsBody);
    // Auto-heal Practice Game rows that accidentally received practice_32 differentiation block
    const hasGameMisclassifiedInHs =
      role === 'practice_game' && /tổ tự quản tập động tác trọng tâm|phân hóa:\s*cht:/i.test(sanitizedHsBody);

    const finalGvBody =
      col1WasCompactedForReview ||
      hasCalisthenicsCueDriftInGv ||
      hasLonXuoiCueDriftInGv ||
      needsContextualTeacherUpgrade(gvSplit.body, sanitizedGvBody, role)
        ? buildBalancedGdpt2018TeacherText(role, effectivePhase, cleanCol1, grade, topic)
        : sanitizedGvBody;

    let finalHsBody =
      col1WasCompactedForReview ||
      hasCalisthenicsCueDriftInHs ||
      hasLonXuoiCueDriftInHs ||
      hasCooldownDupInHs ||
      hasGameMisclassifiedInHs ||
      needsContextualStudentUpgrade(hsSplit.body, sanitizedHsBody, role)
        ? buildBalancedGdpt2018StudentText(role, effectivePhase, cleanCol1, grade, topic)
        : sanitizedHsBody;

    // Guarantee uniform 3-level differentiation (CHT – HT – HTT) in every 3.2 (Luyện tập theo tổ/nhóm) row
    if (role === 'practice_32' && !/phân hóa:\s*cht/i.test(finalHsBody)) {
      const mp = detectMovementCompetencyProfile(`${lessonTitle || ''} ${cleanCol1}`, topic);
      finalHsBody = `${finalHsBody}\n- Phân hóa: CHT: ${mp.differentiation.cht}; HT: ${mp.differentiation.ht}; HTT: ${mp.differentiation.htt}.`;
    }

    // 3. Re-attach preserved integration lines cleanly sanitized for their respective column
    const cleanGvIntegrations = gvSplit.integrationLines
      .map((l) => sanitizeColumn3Teacher(l))
      .filter(Boolean);
    const cleanHsIntegrations = hsSplit.integrationLines
      .map((l) => sanitizeColumn4Student(l))
      .filter(Boolean);

    const finalGv = cleanGvIntegrations.length > 0
      ? `${finalGvBody}\n${cleanGvIntegrations.join('\n')}`
      : finalGvBody;
    const finalHs = cleanHsIntegrations.length > 0
      ? `${finalHsBody}\n${cleanHsIntegrations.join('\n')}`
      : finalHsBody;

    return {
      ...row,
      content: cleanCol1,
      gv: finalGv,
      hs: finalHs
    };
  }).map((row, idx, arr) => {
    // Normalize sequential Section 3 numbering (3.1 -> 3.2 -> 3.3 -> 3.4 -> 3.5) with no skipped or unnumbered sub-sections
    const role = detectRowPedagogicalRole(row.content || '');
    const sec3Roles: LessonRowPedagogicalRole[] = ['practice_31', 'practice_32', 'practice_33', 'practice_game', 'fitness'];
    if (!sec3Roles.includes(role)) return row;
    let sec3Ordinal = 0;
    for (let i = 0; i <= idx; i++) {
      if (sec3Roles.includes(detectRowPedagogicalRole(arr[i].content || ''))) {
        sec3Ordinal++;
      }
    }
    const targetPrefix = `3.${sec3Ordinal}. `;
    const lines = (row.content || '').split('\n');
    let updated = false;
    for (let li = 0; li < lines.length; li++) {
      const trimmed = lines[li].trim();
      if (/^3\.\s*HOẠT ĐỘNG/i.test(trimmed)) continue;
      if (/^3\.\d+\.\s*/.test(trimmed)) {
        lines[li] = trimmed.replace(/^3\.\d+\.\s*/, targetPrefix);
        updated = true;
        break;
      }
      if (/^[-•*]\s*(?:Trò chơi vận động|Bài tập phát triển thể lực)/i.test(trimmed)) {
        lines[li] = trimmed.replace(/^[-•*]\s*/, targetPrefix);
        updated = true;
        break;
      }
    }
    return updated ? { ...row, content: lines.join('\n') } : row;
  });
}
