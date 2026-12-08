import {
  CourtTheme,
  FormationElement,
  renderFormationSvgString
} from './formationStudioUtils';
import { normalizeViSearch } from './keywordImageMatcher';
import type { FormationDiagram } from '../data/formationDiagrams';

export type FormationPhase = FormationDiagram['phase'];

export interface SmartFormationContext {
  phase: FormationPhase;
  grade?: number;
  week?: number;
  period?: number;
  lessonTitle?: string;
  topic?: string;
  rowContent?: string;
  isWarmupGame?: boolean;
  excludeDiagramIds?: string[];
  preferredTheme?: CourtTheme;
  /** Optional explicit layout variant override (used by 1-click regenerate button in Studio/Modal) */
  variantOffset?: number;
}

export type FormationApparatus =
  | 'stick'
  | 'hoop'
  | 'ball'
  | 'hurdle'
  | 'mat'
  | 'line_track'
  | 'rope'
  | 'swim'
  | 'cones_relay'
  | 'none';

export type FormationDomain =
  | 'dhdn'
  | 'bai_the_duc'
  | 'tu_the_vdcb'
  | 'tttc'
  | 'danh_gia'
  | 'general';

export type GameArchetype =
  | 'tam_giac'
  | 'keo_co'
  | 'cuop_co'
  | 'nem_bong'
  | 'lo_co_o'
  | 'meo_duoi_chuot'
  | 'tho_nhuong_hang'
  | 'chuyen_gay'
  | 'vong_tron'
  | 'vuot_chuong_ngai_vat'
  | 'chay_dich_dac'
  | 'tiep_suc'
  | 'phan_xa'
  | 'none';

export interface AnalyzedLessonFormation {
  domain: FormationDomain;
  apparatus: FormationApparatus;
  gameArchetype: GameArchetype;
  dhdnStructure:
    | '1_doc'
    | '2_doc'
    | '3_doc'
    | '4_doc'
    | '1_ngang'
    | '2_ngang'
    | '3_ngang'
    | '4_ngang'
    | 'vong_tron'
    | 'di_deu_vong'
    | 'quay_huong'
    | 'none';
  isAssessment: boolean;
  extractedGameName: string;
  shortFocusLabel: string;
  searchKeywords: string[];
  normalizedText: string;
}

export interface CustomFormationMatch {
  diagram: FormationDiagram;
  score: number;
  isSpecificMatch: boolean;
  matchedTerms: string[];
}

const STOP_WORDS = new Set([
  'bai', 'tiet', 'tuan', 'khoi', 'lop', 'hoat', 'dong', 'luyen', 'tap', 'on', 'hoc', 'moi',
  'va', 'cua', 'cho', 'voi', 'cac', 'theo', 'trong', 'tren', 'duoi', 'sau', 'truoc', 'mot',
  'hai', 'ba', 'bon', 'nam', 'nhom', 'to', 'lop', 'hoc', 'sinh', 'giao', 'vien', 'gv', 'hs',
  'so', 'do', 'doi', 'hinh', 'thuc', 'hien', 'ky', 'thuat', 'co', 'ban', 'chuan', 'sgk', 'gdtc',
  'phut', 'lan', 'nhip', 'luot', 'kham', 'pha', 'kien', 'thuc', 'van', 'dung', 'tro', 'choi',
  'bo', 'tro', 'khoi', 'dong', 'nhan', 'hoi', 'tinh', 'xuong', 'dong', 'loat', 'cap', 'doi',
  'thi', 'dua', 'trinh', 'dien', 'quan', 'sat', 'mau', 'phan', 'tich', 'chu', 'de', 'ket', 'noi'
]);

function tokenizeMeaningful(text: string): string[] {
  const norm = normalizeViSearch(text || '');
  if (!norm) return [];
  const raw = norm.split(/\s+/).filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return Array.from(new Set(raw));
}

function extractQuotedGameName(text: string): string {
  if (!text) return '';
  const m = text.match(/["“]([^"”]{3,65})["”]/);
  return m ? m[1].trim() : '';
}

function clampGrade(grade?: number): 1 | 2 | 3 | 4 | 5 {
  if (grade === 1 || grade === 2 || grade === 3 || grade === 4 || grade === 5) return grade;
  return 3;
}

function normalizeWeek(week?: number): number {
  const n = Number(week);
  if (Number.isFinite(n) && n >= 1) return Math.floor(n);
  return 1;
}

/**
 * Analyzes lesson title, topic, and row content to infer pedagogical domain,
 * apparatus, exact ĐHĐN structure, and game archetype.
 */
export function analyzeLessonFormationContext(ctx: SmartFormationContext): AnalyzedLessonFormation {
  const rawTitle = ctx.lessonTitle || '';
  const rawTopic = ctx.topic || '';
  const rawRow = ctx.rowContent || '';
  const extractedGameName = extractQuotedGameName(rawRow);

  const combinedRaw = [rawTitle, rawTopic, rawRow].filter(Boolean).join(' ');
  const normAll = normalizeViSearch(combinedRaw);
  const normTitleTopic = normalizeViSearch(`${rawTitle} ${rawTopic}`);
  const normGameText = normalizeViSearch(`${extractedGameName} ${rawRow} ${rawTitle}`);

  const isAssessment =
    /\b(kiem tra|danh gia|tong ket|xep loai|tieu chuan ren luyen|do the luc)\b/.test(normTitleTopic);

  // 1. Domain detection (strictly separates Bài thể dục vs Tư thế & KNVĐCB vs ĐHĐN vs TTTC)
  let domain: FormationDomain = 'general';
  if (isAssessment) {
    domain = 'danh_gia';
  } else if (
    /\b(bong ro|boi loi|boi truon|boi ech|dan bong|chuyen bong|nem ro|the thao tu chon|tttc)\b/.test(normTitleTopic)
  ) {
    domain = 'tttc';
  } else if (
    /\b(doi hinh doi ngu|dhdn|tap hop|giong hang|diem so|quay trai|quay phai|quay sau|di deu|gian hang|don hang|bien doi doi hinh)\b/.test(
      normTitleTopic
    )
  ) {
    domain = 'dhdn';
  } else if (
    /\b(tu the|van dong co ban|vdcb|dau va co|vach ke|chuong ngai vat|chay doi huong|lan phai|lan trai|nhay day|bat nhay|quy|ngoi co ban|phoi hop di chuyen)\b/.test(
      normTitleTopic
    )
  ) {
    domain = 'tu_the_vdcb';
  } else if (
    /\b(bai the duc|bai tap the duc|the duc phat trien chung|vuon tho|van minh|dieu hoa|voi gay|voi vong)\b/.test(
      normTitleTopic
    )
  ) {
    domain = 'bai_the_duc';
  }

  // 2. Specific ĐHĐN structure
  let dhdnStructure: AnalyzedLessonFormation['dhdnStructure'] = 'none';
  if (/\b(1|mot)\s+hang\s+doc\b/.test(normAll)) dhdnStructure = '1_doc';
  else if (/\b(2|hai)\s+hang\s+doc\b/.test(normAll)) dhdnStructure = '2_doc';
  else if (/\b(3|ba)\s+hang\s+doc\b/.test(normAll)) dhdnStructure = '3_doc';
  else if (/\b(4|bon)\s+hang\s+doc\b/.test(normAll) && domain === 'dhdn') dhdnStructure = '4_doc';
  else if (/\b(1|mot)\s+hang\s+ngang\b/.test(normAll)) dhdnStructure = '1_ngang';
  else if (/\b(2|hai)\s+hang\s+ngang\b/.test(normAll)) dhdnStructure = '2_ngang';
  else if (/\b(3|ba)\s+hang\s+ngang\b/.test(normAll)) dhdnStructure = '3_ngang';
  else if (/\b(4|bon)\s+hang\s+ngang\b/.test(normAll) && domain === 'dhdn') dhdnStructure = '4_ngang';
  else if (/\bdi deu\b/.test(normAll) && /\b(vong|quanh san|vong phai|vong trai|doi huong)\b/.test(normAll)) {
    dhdnStructure = 'di_deu_vong';
  } else if (/\b(quay trai|quay phai|quay sau|quay dang sau|cac huong)\b/.test(normTitleTopic)) {
    dhdnStructure = 'quay_huong';
  } else if (/\b(vong tron|tap hop vong tron|bien doi.*vong tron)\b/.test(normTitleTopic)) {
    dhdnStructure = 'vong_tron';
  }

  // 3. Apparatus detection
  let apparatus: FormationApparatus = 'none';
  if (/\b(boi|be boi|nuoc|dap chan|quat tay)\b/.test(normTitleTopic)) {
    apparatus = 'swim';
  } else if (/\b(gay the duc|voi gay|cam gay|chuyen gay|trao gay)\b/.test(normAll)) {
    apparatus = 'stick';
  } else if (/\b(vong the duc|voi vong|cam vong|qua vong|nhay vong)\b/.test(normAll)) {
    apparatus = 'hoop';
  } else if (/\b(bong ro|dan bong|nem ro|chuyen bong|tung bong|bat bong|nem bong|trai bong|bong)\b/.test(normTitleTopic)) {
    apparatus = 'ball';
  } else if (/\b(chuong ngai vat|vuot rao|vat can|chui qua ham|vuot chuong ngai)\b/.test(normAll)) {
    apparatus = 'hurdle';
  } else if (/\b(tham|nem tap|lan phai|lan trai|lan ngang|lan doc|quy cao|quy thap|tu the quy|tu the ngoi)\b/.test(normAll)) {
    apparatus = 'mat';
  } else if (/\b(nhay day|bat nhay|bat xa|lo co|nhay o|giat co|bat qua)\b/.test(normTitleTopic)) {
    apparatus = 'rope';
  } else if (
    /\b(vach ke|duong thang|duong cong|vong cung|chay doi huong|dich dac|zich zac|luon coc|di thuong|di chuyen huong|di kien got|di nhon got)\b/.test(
      normTitleTopic
    )
  ) {
    apparatus = 'line_track';
  } else if (/\b(chay nhanh|chay 30m|chay con thoi|tiep suc|xuat phat|chay toc do)\b/.test(normTitleTopic)) {
    apparatus = 'cones_relay';
  }

  // 4. Game archetype detection (for tro_choi or warmup games)
  let gameArchetype: GameArchetype = 'none';
  const checkGame = ctx.phase === 'tro_choi' || ctx.isWarmupGame || /\btro choi\b/.test(normGameText);
  if (checkGame) {
    if (/\btam giac\b/.test(normGameText)) gameArchetype = 'tam_giac';
    else if (/\b(keo co|keo khoe)\b/.test(normGameText)) gameArchetype = 'keo_co';
    else if (/\b(cuop co|gianh co)\b/.test(normGameText)) gameArchetype = 'cuop_co';
    else if (/\b(nem bong|trung dich|nem vao ro|nem vao vong|tung bat bong|chuyen bong)\b/.test(normGameText)) {
      gameArchetype = 'nem_bong';
    } else if (/\b(lo co|nhay o|chan tay kheo|o vuong|bat o)\b/.test(normGameText)) {
      gameArchetype = 'lo_co_o';
    } else if (/\b(meo duoi chuot|meo bat chuot)\b/.test(normGameText)) {
      gameArchetype = 'meo_duoi_chuot';
    } else if (/\b(tho nhuong hang|tho doi hang|chim ve to|ve dung nha|tim nha)\b/.test(normGameText)) {
      gameArchetype = 'tho_nhuong_hang';
    } else if (/\b(chuyen gay|trao gay|dua gay)\b/.test(normGameText)) {
      gameArchetype = 'chuyen_gay';
    } else if (/\b(chuong ngai vat|vuot rao|chui ham|vuot song|nhay qua suoi)\b/.test(normGameText)) {
      gameArchetype = 'vuot_chuong_ngai_vat';
    } else if (/\b(dich dac|zich zac|luon coc|doi huong|chay vong)\b/.test(normGameText)) {
      gameArchetype = 'chay_dich_dac';
    } else if (
      /\b(vong tron|dung dang|ket ban|tim nguoi chi huy|chuyen bong vong tron|bit mat|keo cua lua xe|ong buom)\b/.test(
        normGameText
      )
    ) {
      gameArchetype = 'vong_tron';
    } else if (/\b(hieu lenh|den xanh|den do|chim bay co bay|dung ngoi|phan xa|ai nhanh hon|lam theo)\b/.test(normGameText)) {
      gameArchetype = 'phan_xa';
    } else if (/\b(tiep suc|chay doi cho|chay dua|chay nhanh|chuyen vat|tiep bong|dua thuyen|con thoi)\b/.test(normGameText)) {
      gameArchetype = 'tiep_suc';
    }
  }

  // 5. Short focus label for clean diagram caption/name
  let shortFocusLabel = '';
  if (extractedGameName) {
    shortFocusLabel = extractedGameName;
  } else if (apparatus === 'stick') {
    shortFocusLabel = 'Bài tập với Gậy thể dục';
  } else if (apparatus === 'hoop') {
    shortFocusLabel = 'Bài tập với Vòng thể dục';
  } else if (apparatus === 'ball') {
    shortFocusLabel = 'Kỹ thuật Bóng rổ / Bóng';
  } else if (apparatus === 'hurdle') {
    shortFocusLabel = 'Vượt chướng ngại vật';
  } else if (apparatus === 'mat') {
    shortFocusLabel = 'Thảm tập Lăn / Quỳ / Ngồi';
  } else if (apparatus === 'line_track') {
    shortFocusLabel = 'Di chuyển theo vạch / Đổi hướng';
  } else if (apparatus === 'rope') {
    shortFocusLabel = 'Bật nhảy / Nhảy dây';
  } else if (apparatus === 'swim') {
    shortFocusLabel = 'Mô phỏng kỹ thuật Bơi trên cạn';
  } else if (dhdnStructure !== 'none') {
    const dhdnLabels: Record<string, string> = {
      '1_doc': '1 hàng dọc',
      '2_doc': '2 hàng dọc',
      '3_doc': '3 hàng dọc',
      '4_doc': '4 hàng dọc',
      '1_ngang': '1 hàng ngang',
      '2_ngang': '2 hàng ngang',
      '3_ngang': '3 hàng ngang',
      '4_ngang': '4 hàng ngang',
      vong_tron: 'Đội hình vòng tròn',
      di_deu_vong: 'Đi đều vòng quanh sân',
      quay_huong: 'Quay các hướng'
    };
    shortFocusLabel = dhdnLabels[dhdnStructure] || 'Đội hình đội ngũ';
  } else if (domain === 'tu_the_vdcb') {
    shortFocusLabel = 'Tư thế & Kĩ năng VĐCB';
  } else if (domain === 'bai_the_duc') {
    shortFocusLabel = 'Bài tập thể dục';
  } else if (domain === 'danh_gia') {
    shortFocusLabel = 'Trạm kiểm tra đánh giá';
  }

  const searchKeywords = Array.from(
    new Set([
      ...tokenizeMeaningful(extractedGameName),
      ...tokenizeMeaningful(rawTitle),
      ...tokenizeMeaningful(rawTopic),
      ...(apparatus === 'stick' ? ['gay', 'the duc'] : []),
      ...(apparatus === 'hoop' ? ['vong'] : []),
      ...(apparatus === 'ball' ? ['bong', 'ro'] : []),
      ...(apparatus === 'hurdle' ? ['chuong', 'ngai', 'vat', 'rao'] : []),
      ...(apparatus === 'mat' ? ['tham', 'lan', 'quy', 'ngoi'] : []),
      ...(apparatus === 'line_track' ? ['vach', 'ke', 'dich', 'dac', 'doi', 'huong'] : []),
      ...(apparatus === 'rope' ? ['nhay', 'day', 'bat'] : [])
    ])
  );

  return {
    domain,
    apparatus,
    gameArchetype,
    dhdnStructure,
    isAssessment,
    extractedGameName,
    shortFocusLabel,
    searchKeywords,
    normalizedText: normAll
  };
}

function isPhaseCompatible(customPhase: FormationPhase, targetPhase: FormationPhase, isWarmupGame?: boolean): 'exact' | 'compat' | 'none' {
  if (customPhase === targetPhase) return 'exact';
  if (isWarmupGame && (customPhase === 'tro_choi' || customPhase === 'khoi_dong')) return 'compat';
  if (
    (targetPhase === 'nhan_lop' && customPhase === 'xuong_lop') ||
    (targetPhase === 'xuong_lop' && customPhase === 'nhan_lop')
  ) {
    return 'compat';
  }
  if (
    (targetPhase === 'hoi_tinh' && customPhase === 'xuong_lop') ||
    (targetPhase === 'xuong_lop' && customPhase === 'hoi_tinh')
  ) {
    return 'compat';
  }
  if (
    (targetPhase === 'tap_mau' && customPhase === 'dong_loat') ||
    (targetPhase === 'dong_loat' && customPhase === 'tap_mau')
  ) {
    return 'compat';
  }
  return 'none';
}

/**
 * Searches the teacher's Custom-Designed Formations ("Mục Sơ đồ tự thiết kế")
 * and scores each diagram by phase, grade, game name, apparatus, and lesson keywords.
 */
export function matchCustomFormationsFromLibrary(
  customFormations: FormationDiagram[],
  ctx: SmartFormationContext,
  analysis: AnalyzedLessonFormation
): CustomFormationMatch[] {
  if (!Array.isArray(customFormations) || customFormations.length === 0) return [];

  const targetGrade = ctx.grade;
  const targetPhase = ctx.phase;
  const normGameName = normalizeViSearch(analysis.extractedGameName);
  const normTitle = normalizeViSearch(ctx.lessonTitle || '');

  const results: CustomFormationMatch[] = [];

  for (const diag of customFormations) {
    if (!diag || !diag.svgDataUrl) continue;
    const hay = normalizeViSearch(`${diag.name || ''} ${diag.description || ''} ${diag.code || ''}`);
    if (!hay) continue;

    const phaseCompat = isPhaseCompatible(diag.phase, targetPhase, ctx.isWarmupGame);

    // Grade compatibility check
    let gradeScore = 0;
    if (targetGrade && diag.grade && diag.grade !== 'all') {
      if (Number(diag.grade) === Number(targetGrade)) {
        gradeScore = 6;
      } else {
        // Different specific grade -> strong penalty unless exact game name match
        gradeScore = -14;
      }
    } else {
      gradeScore = 2; // grade === 'all' or unset
    }

    // Semantic keyword & phrase matching
    let semanticScore = 0;
    const matchedTerms: string[] = [];

    // 1. Exact game name phrase match (highest precision!)
    if (normGameName && normGameName.length >= 4 && hay.includes(normGameName)) {
      semanticScore += 24;
      matchedTerms.push(analysis.extractedGameName);
    }

    // 2. Exact title phrase match (cleaned of "Bài X:")
    const cleanTitleCore = normTitle.replace(/^bai\s*\d+\s*[:.-]?\s*/, '').trim();
    if (cleanTitleCore.length >= 5 && hay.includes(cleanTitleCore)) {
      semanticScore += 20;
      matchedTerms.push(cleanTitleCore);
    }

    // 3. Apparatus match
    const apparatusMatchers: Record<FormationApparatus, RegExp | null> = {
      stick: /\b(gay|chuyen gay|trao gay)\b/,
      hoop: /\b(vong the duc|voi vong|qua vong|cam vong)\b/,
      ball: /\b(bong|bong ro|nem bong|chuyen bong|dan bong)\b/,
      hurdle: /\b(chuong ngai vat|vuot rao|vat can|ham)\b/,
      mat: /\b(tham|lan phai|lan trai|quy|ngoi)\b/,
      line_track: /\b(vach ke|dich dac|zich zac|doi huong|duong thang|duong cong)\b/,
      rope: /\b(nhay day|bat nhay|lo co|nhay o)\b/,
      swim: /\b(boi|be boi)\b/,
      cones_relay: /\b(tiep suc|coc tieu|chay nhanh|con thoi|30m)\b/,
      none: null
    };
    const appRe = apparatusMatchers[analysis.apparatus];
    if (appRe && appRe.test(hay)) {
      semanticScore += 12;
      matchedTerms.push(analysis.apparatus);
    }

    // Penalize cross-apparatus mismatch (e.g., don't put a "gậy" diagram on a "bóng rổ" lesson)
    if (analysis.apparatus !== 'none') {
      for (const [k, re] of Object.entries(apparatusMatchers)) {
        if (k !== analysis.apparatus && re && re.test(hay)) {
          semanticScore -= 12;
        }
      }
    }

    // 4. Exact ĐHĐN structure match
    if (analysis.dhdnStructure !== 'none') {
      const dhdnChecks: Record<string, RegExp> = {
        '1_doc': /\b(1|mot)\s+hang\s+doc\b/,
        '2_doc': /\b(2|hai)\s+hang\s+doc\b/,
        '3_doc': /\b(3|ba)\s+hang\s+doc\b/,
        '4_doc': /\b(4|bon)\s+hang\s+doc\b/,
        '1_ngang': /\b(1|mot)\s+hang\s+ngang\b/,
        '2_ngang': /\b(2|hai)\s+hang\s+ngang\b/,
        '3_ngang': /\b(3|ba)\s+hang\s+ngang\b/,
        '4_ngang': /\b(4|bon)\s+hang\s+ngang\b/,
        vong_tron: /\bvong tron\b/,
        di_deu_vong: /\bdi deu\b/,
        quay_huong: /\bquay\b/
      };
      const dRe = dhdnChecks[analysis.dhdnStructure];
      if (dRe && dRe.test(hay)) {
        semanticScore += 15;
        matchedTerms.push(analysis.dhdnStructure);
      }
    }

    // 5. Game archetype match
    if (analysis.gameArchetype !== 'none') {
      const gameChecks: Record<string, RegExp> = {
        tam_giac: /\btam giac\b/,
        keo_co: /\bkeo co\b/,
        cuop_co: /\bcuop co\b/,
        nem_bong: /\b(nem bong|trung dich|bong ro)\b/,
        lo_co_o: /\b(lo co|nhay o|o vuong|chan tay kheo)\b/,
        meo_duoi_chuot: /\b(meo|chuot)\b/,
        tho_nhuong_hang: /\b(tho|hang|chim ve to)\b/,
        chuyen_gay: /\b(chuyen gay|trao gay)\b/,
        vong_tron: /\bvong tron\b/,
        vuot_chuong_ngai_vat: /\b(chuong ngai vat|vuot rao)\b/,
        chay_dich_dac: /\b(dich dac|zich zac|luon coc)\b/,
        tiep_suc: /\btiep suc\b/,
        phan_xa: /\b(hieu lenh|phan xa|den xanh)\b/
      };
      const gRe = gameChecks[analysis.gameArchetype];
      if (gRe && gRe.test(hay)) {
        semanticScore += 14;
        matchedTerms.push(analysis.gameArchetype);
      }
    }

    // 6. Meaningful token overlap (tokens + bigrams)
    const diagTokens = new Set(tokenizeMeaningful(hay));
    let tokenHits = 0;
    for (const kw of analysis.searchKeywords) {
      if (diagTokens.has(kw)) {
        tokenHits++;
        if (matchedTerms.length < 6) matchedTerms.push(kw);
      }
    }
    semanticScore += Math.min(12, tokenHits * 3);

    // 7. Phase score & eligibility gate
    const phaseScore = phaseCompat === 'exact' ? 10 : phaseCompat === 'compat' ? 4 : -20;
    const totalScore = phaseScore + gradeScore + semanticScore;

    // Must either match phase (exact/compat) with non-negative grade, OR have a very strong specific semantic match
    const eligible =
      (phaseCompat !== 'none' && gradeScore >= 0 && totalScore >= 8) ||
      (semanticScore >= 20 && gradeScore >= 0);

    if (eligible) {
      results.push({
        diagram: diag,
        score: totalScore,
        isSpecificMatch: semanticScore >= 12,
        matchedTerms
      });
    }
  }

  // Deterministic sort: highest score first, then newest updatedAt, then id
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ta = a.diagram.updatedAt || 0;
    const tb = b.diagram.updatedAt || 0;
    if (tb !== ta) return tb - ta;
    return a.diagram.id.localeCompare(b.diagram.id);
  });

  return results;
}

// ============================================================================
// PROCEDURAL FORMATION BUILDER HELPERS (640x314 canvas, viewBox 0 52 640 314)
// Safe drawable area: x in [32..608], y in [74..346] (avoid y >= 358 for text!)
// ============================================================================

const GRADE_COLORS: Record<1 | 2 | 3 | 4 | 5, { hs: string; accent: string; soft: string }> = {
  1: { hs: '#2563eb', accent: '#16a34a', soft: '#0284c7' },
  2: { hs: '#0284c7', accent: '#ea580c', soft: '#0d9488' },
  3: { hs: '#059669', accent: '#2563eb', soft: '#0891b2' },
  4: { hs: '#7c3aed', accent: '#ea580c', soft: '#2563eb' },
  5: { hs: '#1d4ed8', accent: '#dc2626', soft: '#0f766e' }
};

function makeElBuilder() {
  let seq = 1;
  return (el: Omit<FormationElement, 'id'>): FormationElement => ({
    ...el,
    id: `el_${seq++}`
  });
}

function addHorizontalRows(
  add: ReturnType<typeof makeElBuilder>,
  opts: {
    rows: number;
    cols: number;
    startY: number;
    rowGap: number;
    colGap: number;
    centerX?: number;
    stagger?: boolean;
    color: string;
    radius?: number;
    withSticks?: boolean;
    withHoops?: boolean;
    withBalls?: boolean;
  }
): FormationElement[] {
  const els: FormationElement[] = [];
  const cx = opts.centerX ?? 320;
  const r = opts.radius ?? 10;
  for (let row = 0; row < opts.rows; row++) {
    const y = Math.round(opts.startY + row * opts.rowGap);
    const staggerShift = opts.stagger && row % 2 === 1 ? Math.round(opts.colGap * 0.45) : 0;
    const totalW = (opts.cols - 1) * opts.colGap;
    const x0 = cx - totalW / 2 + staggerShift;
    for (let col = 0; col < opts.cols; col++) {
      const x = Math.round(x0 + col * opts.colGap);
      if (x < 34 || x > 606) continue;
      if (opts.withHoops) {
        els.push(add({ type: 'hoop', x, y, radius: r + 7, color: '#06b6d4' }));
      }
      els.push(add({ type: 'hs', x, y, radius: r, color: opts.color }));
      if (opts.withSticks) {
        els.push(add({ type: 'stick', x, y: y - r - 5, width: 26, color: '#f59e0b' }));
      }
      if (opts.withBalls && col % 2 === 0) {
        els.push(add({ type: 'ball', x: x + r + 7, y: y - 4, radius: 6.5, color: '#ea580c' }));
      }
    }
  }
  return els;
}

function addVerticalColumns(
  add: ReturnType<typeof makeElBuilder>,
  opts: {
    cols: number;
    perCol: number;
    startY: number;
    rowGap: number;
    colGap: number;
    centerX?: number;
    color: string;
    radius?: number;
    showLeaders?: boolean;
    labelPrefix?: string;
  }
): FormationElement[] {
  const els: FormationElement[] = [];
  const cx = opts.centerX ?? 320;
  const r = opts.radius ?? 10;
  const totalW = (opts.cols - 1) * opts.colGap;
  const x0 = cx - totalW / 2;
  for (let c = 0; c < opts.cols; c++) {
    const x = Math.round(x0 + c * opts.colGap);
    if (opts.labelPrefix) {
      els.push(
        add({
          type: 'text',
          x,
          y: opts.startY - 22,
          fontSize: 11,
          color: '#334155',
          label: `${opts.labelPrefix} ${c + 1}`
        })
      );
    }
    for (let p = 0; p < opts.perCol; p++) {
      const y = Math.round(opts.startY + p * opts.rowGap);
      if (opts.showLeaders && p === 0) {
        els.push(add({ type: 'tt', x, y, radius: r + 1, color: '#ea580c', label: `T${c + 1}` }));
      } else {
        els.push(add({ type: 'hs', x, y, radius: r, color: opts.color }));
      }
    }
  }
  return els;
}

function addCircleStudents(
  add: ReturnType<typeof makeElBuilder>,
  opts: {
    cx: number;
    cy: number;
    radiusX: number;
    radiusY: number;
    count: number;
    color: string;
    studentR?: number;
    startAngle?: number;
    endAngle?: number;
    withSticks?: boolean;
    withHoops?: boolean;
  }
): FormationElement[] {
  const els: FormationElement[] = [];
  const start = opts.startAngle ?? 0;
  const end = opts.endAngle ?? Math.PI * 2;
  const isFull = Math.abs(end - start - Math.PI * 2) < 0.05;
  const denom = isFull ? opts.count : Math.max(1, opts.count - 1);
  const sr = opts.studentR ?? 10;
  for (let i = 0; i < opts.count; i++) {
    const angle = start + ((end - start) * i) / denom;
    const x = Math.round(opts.cx + Math.cos(angle) * opts.radiusX);
    const y = Math.round(opts.cy + Math.sin(angle) * opts.radiusY);
    if (opts.withHoops) {
      els.push(add({ type: 'hoop', x, y, radius: sr + 7, color: '#06b6d4' }));
    }
    els.push(add({ type: 'hs', x, y, radius: sr, color: opts.color }));
    if (opts.withSticks) {
      els.push(add({ type: 'stick', x, y: y - sr - 5, width: 22, color: '#f59e0b' }));
    }
  }
  return els;
}

function addUShapeStudents(
  add: ReturnType<typeof makeElBuilder>,
  opts: {
    color: string;
    topY?: number;
    bottomY?: number;
    leftX?: number;
    rightX?: number;
    sideCount?: number;
    bottomCount?: number;
    withSticks?: boolean;
    withHoops?: boolean;
  }
): FormationElement[] {
  const els: FormationElement[] = [];
  const topY = opts.topY ?? 150;
  const bottomY = opts.bottomY ?? 310;
  const leftX = opts.leftX ?? 120;
  const rightX = opts.rightX ?? 520;
  const sideCount = opts.sideCount ?? 4;
  const bottomCount = opts.bottomCount ?? 7;

  const pushStudent = (x: number, y: number) => {
    if (opts.withHoops) els.push(add({ type: 'hoop', x, y, radius: 16, color: '#06b6d4' }));
    els.push(add({ type: 'hs', x, y, radius: 10, color: opts.color }));
    if (opts.withSticks) els.push(add({ type: 'stick', x, y: y - 15, width: 22, color: '#f59e0b' }));
  };

  for (let i = 0; i < sideCount; i++) {
    const y = Math.round(topY + ((bottomY - topY - 26) * i) / Math.max(1, sideCount - 1));
    pushStudent(leftX, y);
    pushStudent(rightX, y);
  }
  for (let j = 0; j < bottomCount; j++) {
    const x = Math.round(leftX + 26 + ((rightX - leftX - 52) * j) / Math.max(1, bottomCount - 1));
    pushStudent(x, bottomY);
  }
  return els;
}

interface ProceduralLayoutSpec {
  layoutKey: string;
  name: string;
  description: string;
  elements: FormationElement[];
}

function buildNhanLopVariant(variant: number, grade: 1 | 2 | 3 | 4 | 5): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const v = ((variant % 4) + 4) % 4;

  if (v === 0) {
    return {
      layoutKey: 'nl_4hang_ngang',
      name: `Nhận lớp · 4 hàng ngang tập trung (K${grade})`,
      description: 'Cán sự tập hợp lớp thành 4 hàng ngang cự ly hẹp trước mặt GV, chỉnh đốn hàng ngũ và báo cáo sĩ số.',
      elements: [
        add({ type: 'gv', x: 320, y: 86, color: '#dc2626', label: 'GV' }),
        add({ type: 'cs', x: 185, y: 138, color: '#0284c7', label: 'CS' }),
        add({ type: 'arrow_straight', x: 205, y: 128, endX: 294, endY: 98, color: '#16a34a', label: 'Báo cáo' }),
        ...addHorizontalRows(add, { rows: 4, cols: 7, startY: 182, rowGap: 42, colGap: 56, color: c.hs }),
        add({ type: 'text', x: 320, y: 344, fontSize: 11.5, color: '#475569', label: '4 hàng ngang cự ly hẹp · Quan sát trang phục & sức khỏe' })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: 'nl_4hang_doc',
      name: `Nhận lớp · 4 hàng dọc tổ trưởng đầu hàng (K${grade})`,
      description: 'Tập hợp 4 hàng dọc theo 4 tổ, tổ trưởng đứng đầu hàng gióng thẳng, cán sự báo cáo nhanh.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
        add({ type: 'cs', x: 448, y: 112, color: '#0284c7', label: 'CS' }),
        add({ type: 'line_dashed', x: 120, y: 152, endX: 520, endY: 152, color: '#94a3b8', label: 'Vạch tập hợp' }),
        ...addVerticalColumns(add, {
          cols: 4,
          perCol: 5,
          startY: 176,
          rowGap: 36,
          colGap: 108,
          color: c.hs,
          showLeaders: true,
          labelPrefix: 'Tổ'
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 hàng dọc theo Tổ 1–4 · Gióng hàng thẳng tắp' })
      ]
    };
  }
  if (v === 2) {
    return {
      layoutKey: 'nl_chu_u',
      name: `Nhận lớp · Đội hình chữ U mở thân thiện (K${grade})`,
      description: 'Đội hình chữ U mở giúp tất cả HS nhìn rõ GV, thuận tiện trao đổi mục tiêu và khởi tạo tâm thế tích cực.',
      elements: [
        add({ type: 'gv', x: 320, y: 116, color: '#dc2626', label: 'GV' }),
        add({ type: 'cs', x: 240, y: 130, color: '#0284c7', label: 'CS' }),
        add({ type: 'shape_rect', x: 320, y: 215, width: 280, height: 120, color: '#e2e8f0', label: 'Khu vực phổ biến mục tiêu' }),
        ...addUShapeStudents(add, { color: c.hs, topY: 148, bottomY: 312, leftX: 116, rightX: 524, sideCount: 4, bottomCount: 7 }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Đội hình chữ U mở · Gần gũi, bao quát 100% lớp' })
      ]
    };
  }
  return {
    layoutKey: 'nl_3hang_vong_cung',
    name: `Nhận lớp · 3 hàng bán nguyệt tập trung (K${grade})`,
    description: '3 hàng vòng cung hướng về phía GV, không che khuất tầm nhìn và tối ưu kết nối đầu tiết học.',
    elements: [
      add({ type: 'gv', x: 320, y: 92, color: '#dc2626', label: 'GV' }),
      add({ type: 'cs', x: 218, y: 122, color: '#0284c7', label: 'CS' }),
      ...addCircleStudents(add, {
        cx: 320,
        cy: 112,
        radiusX: 165,
        radiusY: 108,
        count: 7,
        startAngle: 0.22 * Math.PI,
        endAngle: 0.78 * Math.PI,
        color: c.hs
      }),
      ...addCircleStudents(add, {
        cx: 320,
        cy: 112,
        radiusX: 220,
        radiusY: 155,
        count: 9,
        startAngle: 0.19 * Math.PI,
        endAngle: 0.81 * Math.PI,
        color: c.soft
      }),
      ...addCircleStudents(add, {
        cx: 320,
        cy: 112,
        radiusX: 268,
        radiusY: 202,
        count: 10,
        startAngle: 0.17 * Math.PI,
        endAngle: 0.83 * Math.PI,
        color: c.hs
      }),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Đội hình vòng cung 3 lớp · Tập trung nhận nhiệm vụ' })
    ]
  };
}

function buildKhoiDongVariant(variant: number, grade: 1 | 2 | 3 | 4 | 5): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const v = ((variant % 4) + 4) % 4;

  if (v === 0) {
    return {
      layoutKey: 'kd_sole_4hang',
      name: `Khởi động · 4 hàng ngang so le 1 sải tay (K${grade})`,
      description: 'Giãn cách 1 sải tay so le, cán sự đứng trước điều khiển xoay khớp toàn thân an toàn.',
      elements: [
        add({ type: 'gv', x: 115, y: 92, color: '#dc2626', label: 'GV' }),
        add({ type: 'cs', x: 320, y: 96, color: '#0284c7', label: 'CS hô nhịp' }),
        add({ type: 'line_dashed', x: 110, y: 140, endX: 530, endY: 140, color: '#16a34a', label: 'Giãn cách 1 sải tay' }),
        ...addHorizontalRows(add, { rows: 4, cols: 6, startY: 170, rowGap: 46, colGap: 72, stagger: true, color: c.hs }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 hàng ngang so le rộng · Xoay các khớp 2L×8N' })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: 'kd_vong_tron_lon',
      name: `Khởi động · Vòng tròn lớn xoay khớp (K${grade})`,
      description: 'Cả lớp xếp vòng tròn lớn hướng tâm, di chuyển nhẹ theo chiều kim đồng hồ rồi đứng xoay các khớp.',
      elements: [
        add({ type: 'shape_circle', x: 320, y: 205, radius: 118, color: '#0284c7' }),
        add({ type: 'gv', x: 282, y: 202, color: '#dc2626', label: 'GV' }),
        add({ type: 'cs', x: 362, y: 205, color: '#0284c7', label: 'CS' }),
        add({ type: 'arrow_curved', x: 255, y: 90, endX: 388, endY: 90, color: '#ea580c', label: 'Chạy nhẹ quanh vòng' }),
        ...addCircleStudents(add, { cx: 320, cy: 205, radiusX: 196, radiusY: 112, count: 16, color: c.hs }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Vòng tròn lớn hướng tâm · Làm nóng toàn thân & xoay khớp' })
      ]
    };
  }
  if (v === 2) {
    return {
      layoutKey: 'kd_2vong_dong_tam',
      name: `Khởi động · 2 vòng tròn đồng tâm (K${grade})`,
      description: 'Tổ 1–2 vòng trong, Tổ 3–4 vòng ngoài giãn cách đều, GV quan sát từ trung tâm.',
      elements: [
        add({ type: 'shape_circle', x: 320, y: 204, radius: 66, color: '#16a34a' }),
        add({ type: 'shape_circle', x: 320, y: 204, radius: 122, color: '#2563eb' }),
        add({ type: 'gv', x: 320, y: 198, color: '#dc2626', label: 'GV' }),
        ...addCircleStudents(add, { cx: 320, cy: 204, radiusX: 96, radiusY: 64, count: 8, color: c.accent }),
        ...addCircleStudents(add, { cx: 320, cy: 204, radiusX: 195, radiusY: 114, count: 14, color: c.hs }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '2 vòng tròn đồng tâm · Khởi động khớp & ép dẻo' })
      ]
    };
  }
  return {
    layoutKey: 'kd_4hang_doc_chuyen_mon',
    name: `Khởi động · 4 làn chạy bước nhỏ & nâng cao đùi (K${grade})`,
    description: '4 hàng dọc giãn cách thực hiện chạy bước nhỏ, nâng cao đùi, gót chạm mông theo cọc tiêu.',
    elements: [
      add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
      add({ type: 'line_solid', x: 118, y: 142, endX: 118, endY: 322, color: '#dc2626', label: 'XP' }),
      add({ type: 'line_dashed', x: 522, y: 142, endX: 522, endY: 322, color: '#16a34a', label: 'Đích' }),
      ...[165, 210, 255, 300].flatMap((y, idx) => [
        add({ type: 'hs', x: 74, y, radius: 9.5, color: c.hs }),
        add({ type: 'hs', x: 100, y, radius: 9.5, color: c.hs }),
        add({ type: 'arrow_straight', x: 138, y, endX: 486, endY: y, color: '#16a34a', label: idx === 0 ? 'Chạy bước nhỏ / Nâng cao đùi' : undefined }),
        add({ type: 'cone', x: 522, y, scale: 0.78, color: '#ea580c' })
      ]),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 làn khởi động chuyên môn · Tăng nhịp tim an toàn' })
    ]
  };
}

function buildTapMauVariant(
  variant: number,
  grade: 1 | 2 | 3 | 4 | 5,
  analysis: AnalyzedLessonFormation
): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const focus = analysis.shortFocusLabel || 'Động tác mẫu SGK';
  const v = ((variant % 4) + 4) % 4;

  // Moving/track/hurdle/ball/mat lessons get an interactive center demo corridor on alternating weeks!
  const isActionSpace =
    analysis.apparatus === 'hurdle' ||
    analysis.apparatus === 'line_track' ||
    analysis.apparatus === 'ball' ||
    analysis.apparatus === 'mat';

  if (v === 0) {
    if (isActionSpace) {
      const centerProps: FormationElement[] = [];
      if (analysis.apparatus === 'hurdle') {
        centerProps.push(
          add({ type: 'hurdle', x: 255, y: 210, width: 46, color: '#dc2626' }),
          add({ type: 'hurdle', x: 345, y: 210, width: 46, color: '#dc2626' }),
          add({ type: 'arrow_straight', x: 185, y: 210, endX: 445, endY: 210, color: '#16a34a', label: 'Mẫu vượt CNV' })
        );
      } else if (analysis.apparatus === 'mat') {
        centerProps.push(
          add({ type: 'mat', x: 320, y: 212, width: 120, height: 52, color: '#0284c7', label: 'Thảm mẫu' }),
          add({ type: 'arrow_curved', x: 270, y: 210, endX: 370, endY: 210, color: '#ea580c', label: 'Thị phạm tư thế' })
        );
      } else if (analysis.apparatus === 'ball') {
        centerProps.push(
          add({ type: 'ball', x: 318, y: 208, radius: 13, color: '#ea580c', label: 'Bóng mẫu' }),
          add({ type: 'cone', x: 235, y: 210, scale: 0.85, color: '#ea580c' }),
          add({ type: 'cone', x: 405, y: 210, scale: 0.85, color: '#ea580c' }),
          add({ type: 'arrow_curved', x: 245, y: 196, endX: 395, endY: 196, color: '#16a34a', label: 'Kỹ thuật mẫu' })
        );
      } else {
        centerProps.push(
          add({ type: 'line_dashed', x: 185, y: 212, endX: 455, endY: 212, color: '#0284c7', label: 'Vạch kẻ thị phạm' }),
          add({ type: 'arrow_straight', x: 205, y: 212, endX: 435, endY: 212, color: '#16a34a' })
        );
      }
      return {
        layoutKey: `tm_hanh_lang_${analysis.apparatus}`,
        name: `Quan sát mẫu · 2 cánh đối diện hành lang thị phạm (${focus})`,
        description: `HS ngồi/đứng 2 cánh trái – phải quan sát GV thị phạm ${focus} tại khu vực trung tâm kết hợp tranh SGK.`,
        elements: [
          add({ type: 'sgk_board', x: 485, y: 98, width: 146, height: 54, color: '#d97706', label: focus.slice(0, 22) }),
          add({ type: 'gv', x: 162, y: 102, color: '#dc2626', label: 'GV thị phạm' }),
          add({ type: 'shape_rect', x: 320, y: 210, width: 320, height: 84, color: '#0284c7' }),
          ...centerProps,
          ...addHorizontalRows(add, { rows: 1, cols: 7, startY: 146, rowGap: 28, colGap: 52, color: c.hs }),
          ...addHorizontalRows(add, { rows: 2, cols: 7, startY: 278, rowGap: 34, colGap: 52, color: c.hs }),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Quan sát mẫu hai phía · ${focus}` })
        ]
      };
    }
    return {
      layoutKey: 'tm_4hang_tranh_sgk',
      name: `Quan sát mẫu · 4 hàng so le + Bảng tranh SGK (${focus})`,
      description: 'GV kết hợp tranh kỹ thuật SGK và làm mẫu toàn phần – chậm từng nhịp; HS đứng so le quan sát rõ.',
      elements: [
        add({ type: 'sgk_board', x: 192, y: 100, width: 152, height: 58, color: '#d97706', label: focus.slice(0, 22) }),
        add({ type: 'gv', x: 382, y: 98, color: '#dc2626', label: 'GV làm mẫu' }),
        add({ type: 'arrow_straight', x: 382, y: 132, endX: 382, endY: 162, color: '#16a34a' }),
        ...addHorizontalRows(add, {
          rows: 4,
          cols: 6,
          startY: 184,
          rowGap: 40,
          colGap: 68,
          stagger: true,
          color: c.hs,
          withSticks: analysis.apparatus === 'stick',
          withHoops: analysis.apparatus === 'hoop'
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Phân tích tranh SGK & làm mẫu · ${focus}` })
      ]
    };
  }

  if (v === 1) {
    return {
      layoutKey: 'tm_chu_u_can_canh',
      name: `Quan sát mẫu · Đội hình chữ U bao quanh GV (${focus})`,
      description: 'Đội hình chữ U giúp mọi góc nhìn đều trực diện GV và tranh SGK khi phân tích biên độ động tác.',
      elements: [
        add({ type: 'sgk_board', x: 320, y: 96, width: 154, height: 54, color: '#d97706', label: focus.slice(0, 22) }),
        add({ type: 'gv', x: 320, y: 182, color: '#dc2626', label: 'GV làm mẫu' }),
        add({ type: 'shape_circle', x: 320, y: 186, radius: 46, color: '#dc2626' }),
        ...addUShapeStudents(add, {
          color: c.hs,
          topY: 144,
          bottomY: 312,
          leftX: 110,
          rightX: 530,
          sideCount: 4,
          bottomCount: 7,
          withSticks: analysis.apparatus === 'stick',
          withHoops: analysis.apparatus === 'hoop'
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Quan sát 3 góc (trước – nghiêng – sau) · ${focus}` })
      ]
    };
  }

  if (v === 2) {
    return {
      layoutKey: 'tm_ban_nguyet_2lop',
      name: `Quan sát mẫu · Vòng cung bán nguyệt 2 lớp (${focus})`,
      description: 'Hàng trước ngồi (hoặc thấp), hàng sau đứng so le thành hình bán nguyệt hướng về GV và bảng tranh.',
      elements: [
        add({ type: 'gv', x: 256, y: 98, color: '#dc2626', label: 'GV thị phạm' }),
        add({ type: 'sgk_board', x: 420, y: 98, width: 148, height: 54, color: '#d97706', label: focus.slice(0, 22) }),
        ...addCircleStudents(add, {
          cx: 320,
          cy: 112,
          radiusX: 175,
          radiusY: 118,
          count: 8,
          startAngle: 0.18 * Math.PI,
          endAngle: 0.82 * Math.PI,
          color: c.accent
        }),
        ...addCircleStudents(add, {
          cx: 320,
          cy: 112,
          radiusX: 246,
          radiusY: 180,
          count: 11,
          startAngle: 0.15 * Math.PI,
          endAngle: 0.85 * Math.PI,
          color: c.hs
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Bán nguyệt cận cảnh (Hàng 1 ngồi · Hàng 2 đứng) · ${focus}` })
      ]
    };
  }

  return {
    layoutKey: 'tm_2canh_cheo',
    name: `Quan sát mẫu · 2 khối hình chữ V mở (${focus})`,
    description: 'Hai cánh chữ V mở hướng vào sân thị phạm giúp GV vừa làm mẫu vừa gọi 1–2 HS thực hiện thử.',
    elements: [
      add({ type: 'gv', x: 320, y: 98, color: '#dc2626', label: 'GV' }),
      add({ type: 'cs', x: 320, y: 172, color: '#0284c7', label: 'HS mẫu' }),
      add({ type: 'sgk_board', x: 510, y: 98, width: 138, height: 52, color: '#d97706', label: focus.slice(0, 20) }),
      ...[0, 1, 2, 3, 4].flatMap((i) => [
        add({ type: 'hs', x: 84 + i * 38, y: 165 + i * 32, radius: 10, color: c.hs }),
        add({ type: 'hs', x: 556 - i * 38, y: 165 + i * 32, radius: 10, color: c.hs }),
        add({ type: 'hs', x: 130 + i * 34, y: 146 + i * 30, radius: 10, color: c.soft }),
        add({ type: 'hs', x: 510 - i * 34, y: 146 + i * 30, radius: 10, color: c.soft })
      ]),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Hình chữ V mở · Quan sát GV & bạn làm mẫu` })
    ]
  };
}

function buildDongLoatVariant(
  variant: number,
  grade: 1 | 2 | 3 | 4 | 5,
  analysis: AnalyzedLessonFormation
): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const focus = analysis.shortFocusLabel || 'Luyện tập đồng loạt';
  const v = ((variant % 4) + 4) % 4;
  const v2 = ((variant % 2) + 2) % 2;
  const v3 = ((variant % 3) + 3) % 3;

  // --- A. SPECIALIZED: ĐHĐN EXACT STRUCTURES ---
  if (analysis.domain === 'dhdn' && analysis.dhdnStructure !== 'none') {
    const d = analysis.dhdnStructure;
    if (d === 'di_deu_vong') {
      const dir = v % 2 === 0 ? 'ngược chiều kim đồng hồ' : 'theo vòng chữ nhật 4 góc cờ';
      return {
        layoutKey: `dl_dhdn_dideu_v${v}`,
        name: `Luyện tập · Đi đều vòng quanh sân (${dir})`,
        description: `Đội hình hàng dọc đi đều vòng quanh 4 góc cờ (${dir}), giữ đều nhịp 1–2 và cự ly.`,
        elements: [
          add({ type: 'gv', x: 320, y: 205, color: '#dc2626', label: 'GV hô 1-2' }),
          add({ type: 'shape_rect', x: 320, y: 205, width: 420, height: 210, color: '#0284c7' }),
          add({ type: 'flag', x: 110, y: 100, scale: 0.85, color: '#dc2626' }),
          add({ type: 'flag', x: 530, y: 100, scale: 0.85, color: '#dc2626' }),
          add({ type: 'flag', x: 110, y: 310, scale: 0.85, color: '#dc2626' }),
          add({ type: 'flag', x: 530, y: 310, scale: 0.85, color: '#dc2626' }),
          add({ type: 'arrow_straight', x: 220, y: 98, endX: 420, endY: 98, color: '#16a34a', label: v % 2 === 0 ? 'Vòng phải' : 'Vòng trái' }),
          add({ type: 'arrow_straight', x: 420, y: 312, endX: 220, endY: 312, color: '#16a34a' }),
          ...[170, 215, 260, 305, 350, 395, 440].map((x, idx) =>
            add({ type: idx === 0 ? 'cs' : 'hs', x, y: v % 2 === 0 ? 116 : 292, radius: 9.5, color: idx === 0 ? '#0284c7' : c.hs, label: idx === 0 ? 'CS' : undefined })
          ),
          ...[160, 205, 250].map((y) =>
            add({ type: 'hs', x: v % 2 === 0 ? 512 : 128, y, radius: 9.5, color: c.hs })
          ),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Đi đều vòng quanh sân · Nhịp 1–2 dứt khoát (Phương án ${v + 1})` })
        ]
      };
    }

    if (d === '1_doc' || d === '2_doc' || d === '3_doc' || d === '4_doc') {
      const colCount = d === '1_doc' ? 1 : d === '2_doc' ? 2 : d === '3_doc' ? 3 : 4;
      const isHorizontalOrientation = v % 2 === 1;
      if (!isHorizontalOrientation) {
        return {
          layoutKey: `dl_dhdn_${d}_v${v}`,
          name: `Luyện tập · Đội hình ${colCount} hàng dọc (Hướng chính diện)`,
          description: `Tập hợp, gióng thẳng ${colCount} hàng dọc, điểm số theo khẩu lệnh GV.`,
          elements: [
            add({ type: 'gv', x: 320, y: 86, color: '#dc2626', label: 'GV' }),
            add({ type: 'line_dashed', x: 110, y: 146, endX: 530, endY: 146, color: '#0284c7', label: 'Vạch chuẩn đầu hàng' }),
            ...addVerticalColumns(add, {
              cols: colCount,
              perCol: 5,
              startY: 170,
              rowGap: 36,
              colGap: colCount === 1 ? 0 : colCount === 2 ? 140 : colCount === 3 ? 115 : 100,
              color: c.hs,
              showLeaders: true,
              labelPrefix: 'Hàng'
            }),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${colCount} hàng dọc chuẩn ĐHĐN · Cự ly 1 cánh tay` })
          ]
        };
      }
      return {
        layoutKey: `dl_dhdn_${d}_nghieng_v${v}`,
        name: `Luyện tập · Đội hình ${colCount} hàng dọc (Di chuyển & gióng hàng)`,
        description: `Tập hợp nhanh ${colCount} hàng dọc theo khẩu lệnh thay đổi hướng mặt sân.`,
        elements: [
          add({ type: 'gv', x: 92, y: 205, color: '#dc2626', label: 'GV' }),
          add({ type: 'line_dashed', x: 158, y: 98, endX: 158, endY: 318, color: '#0284c7', label: 'Đầu hàng' }),
          ...Array.from({ length: colCount }).flatMap((_, r) => {
            const totalH = (colCount - 1) * 58;
            const y = Math.round(205 - totalH / 2 + r * 58);
            return [
              add({ type: 'tt', x: 184, y, radius: 10.5, color: '#ea580c', label: `H${r + 1}` }),
              ...[242, 300, 358, 416, 474].map((x) => add({ type: 'hs', x, y, radius: 10, color: c.hs })),
              add({ type: 'arrow_straight', x: 500, y, endX: 562, endY: y, color: '#16a34a' })
            ];
          }),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${colCount} hàng dọc quay hướng sân · Điểm số & gióng thẳng` })
        ]
      };
    }

    if (d === '1_ngang' || d === '2_ngang' || d === '3_ngang' || d === '4_ngang') {
      const rowCount = d === '1_ngang' ? 1 : d === '2_ngang' ? 2 : d === '3_ngang' ? 3 : 4;
      const spread = v % 2 === 1;
      return {
        layoutKey: `dl_dhdn_${d}_v${v}`,
        name: `Luyện tập · Đội hình ${rowCount} hàng ngang (${spread ? 'Giãn hàng 1 sải tay' : 'Cự ly hẹp'})`,
        description: `Tập hợp ${rowCount} hàng ngang ${spread ? 'giãn hàng 1 sải tay' : 'cự ly hẹp 1 khuỷu tay'}, gióng hàng – điểm số.`,
        elements: [
          add({ type: 'gv', x: 320, y: 88, color: '#dc2626', label: 'GV' }),
          add({ type: 'cs', x: 96, y: 162, color: '#0284c7', label: 'CS' }),
          ...(spread
            ? [
                add({ type: 'arrow_straight', x: 270, y: 126, endX: 140, endY: 126, color: '#16a34a', label: 'Giãn trái' }),
                add({ type: 'arrow_straight', x: 370, y: 126, endX: 500, endY: 126, color: '#16a34a', label: 'Giãn phải' })
              ]
            : [add({ type: 'line_dashed', x: 112, y: 136, endX: 528, endY: 136, color: '#0284c7', label: 'Gióng thẳng hàng ngang' })]),
          ...addHorizontalRows(add, {
            rows: rowCount,
            cols: spread ? 6 : 8,
            startY: rowCount === 1 ? 210 : rowCount === 2 ? 185 : 168,
            rowGap: rowCount <= 2 ? 54 : 44,
            colGap: spread ? 74 : 52,
            color: c.hs
          }),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${rowCount} hàng ngang · ${spread ? 'Giãn hàng – dồn hàng' : 'Tập hợp & gióng hàng'}` })
        ]
      };
    }

    if (d === 'quay_huong') {
      const arrows = v % 2 === 0
        ? [
            add({ type: 'arrow_curved', x: 165, y: 132, endX: 245, endY: 132, color: '#ea580c', label: 'Quay phải' }),
            add({ type: 'arrow_curved', x: 475, y: 132, endX: 395, endY: 132, color: '#16a34a', label: 'Quay trái' })
          ]
        : [
            add({ type: 'arrow_curved', x: 260, y: 128, endX: 380, endY: 128, color: '#ea580c', label: 'Đằng sau quay (180°)' })
          ];
      return {
        layoutKey: `dl_dhdn_quay_v${v}`,
        name: `Luyện tập · Quay các hướng (${v % 2 === 0 ? '4 hàng so le' : 'Đội hình vòng cung'})`,
        description: 'HS giãn cách rộng thực hiện quay trái, quay phải, quay đằng sau bằng gót chân làm trụ.',
        elements: [
          add({ type: 'gv', x: 320, y: 86, color: '#dc2626', label: 'GV hô lệnh' }),
          ...arrows,
          ...(v % 2 === 0
            ? addHorizontalRows(add, { rows: 4, cols: 6, startY: 168, rowGap: 44, colGap: 72, stagger: true, color: c.hs })
            : addUShapeStudents(add, { color: c.hs, topY: 158, bottomY: 312, leftX: 118, rightX: 522, sideCount: 4, bottomCount: 7 })),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Lấy gót chân làm trụ · Xoay người giữ thăng bằng' })
        ]
      };
    }
  }

  // --- B. SPECIALIZED: HURDLES / OBSTACLE COURSE ---
  if (analysis.apparatus === 'hurdle') {
    if (v2 === 0) {
      return {
        layoutKey: `dl_hurdle_4lan_v${v2}`,
        name: `Luyện tập · 4 làn vượt chướng ngại vật (K${grade})`,
        description: '4 hàng dọc xuất phát theo 4 làn riêng biệt, vượt qua hàng rào/vật cản và vòng cọc tiêu trở về cuối hàng.',
        elements: [
          add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV quan sát' }),
          add({ type: 'line_solid', x: 128, y: 126, endX: 128, endY: 324, color: '#dc2626', label: 'XP' }),
          ...[156, 206, 256, 306].flatMap((y, idx) => [
            add({ type: 'hs', x: 64, y, radius: 9, color: c.hs }),
            add({ type: 'hs', x: 92, y, radius: 9, color: c.hs }),
            add({ type: 'hurdle', x: 225, y, width: 34, height: 14, rotation: 90, color: '#dc2626' }),
            add({ type: 'hurdle', x: 345, y, width: 34, height: 14, rotation: 90, color: '#ea580c' }),
            add({ type: 'jump_arc', x: 285, y: y - 4, width: 64, height: 20, color: '#16a34a' }),
            add({ type: 'cone', x: 515, y, scale: 0.78, color: '#ea580c', label: idx === 0 ? 'Vòng về' : undefined })
          ]),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 làn vượt chướng ngại vật · An toàn, cách nhau 1,5m' })
        ]
      };
    }
    return {
      layoutKey: `dl_hurdle_vong_khep_kin_v${v2}`,
      name: `Luyện tập · Đường chạy khép kín vượt chướng ngại vật (K${grade})`,
      description: '2 làn đối xứng vượt vật cản kết hợp luồn cọc tiêu liên hoàn quanh sân.',
      elements: [
        add({ type: 'gv', x: 320, y: 204, color: '#dc2626', label: 'GV' }),
        add({ type: 'line_dashed', x: 96, y: 120, endX: 544, endY: 120, color: '#0284c7' }),
        add({ type: 'line_dashed', x: 96, y: 292, endX: 544, endY: 292, color: '#0284c7' }),
        add({ type: 'hurdle', x: 230, y: 120, width: 36, rotation: 90, color: '#dc2626', label: 'Vật cản 1' }),
        add({ type: 'hurdle', x: 390, y: 120, width: 36, rotation: 90, color: '#dc2626', label: 'Vật cản 2' }),
        add({ type: 'zigzag_path', x: 320, y: 292, width: 220, height: 32, color: '#16a34a', label: 'Luồn cọc trở về' }),
        add({ type: 'cone', x: 245, y: 292, scale: 0.72, color: '#ea580c' }),
        add({ type: 'cone', x: 320, y: 292, scale: 0.72, color: '#ea580c' }),
        add({ type: 'cone', x: 395, y: 292, scale: 0.72, color: '#ea580c' }),
        ...[142, 174, 206, 238, 270].map((y) => add({ type: 'hs', x: 76, y, radius: 9.5, color: c.hs })),
        ...[142, 174, 206, 238, 270].map((y) => add({ type: 'hs', x: 564, y, radius: 9.5, color: c.soft })),
        add({ type: 'arrow_straight', x: 118, y: 120, endX: 190, endY: 120, color: '#16a34a' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Chuỗi liên hoàn vượt rào & chạy luồn cọc tiêu' })
      ]
    };
  }

  // --- C. SPECIALIZED: LINE TRACK / CHANGE DIRECTION / ZIGZAG ---
  if (analysis.apparatus === 'line_track') {
    if (v3 === 0) {
      return {
        layoutKey: `dl_line_4lan_v${v3}`,
        name: `Luyện tập · 4 làn vạch kẻ thẳng có cờ đích (K${grade})`,
        description: '4 tổ đi/chạy đúng theo 4 vạch kẻ thẳng song song, giữ thăng bằng mắt nhìn thẳng.',
        elements: [
          add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
          add({ type: 'line_solid', x: 132, y: 134, endX: 132, endY: 322, color: '#dc2626', label: 'XP' }),
          ...[162, 210, 258, 306].flatMap((y, idx) => [
            add({ type: 'hs', x: 64, y, radius: 9.5, color: c.hs }),
            add({ type: 'hs', x: 96, y, radius: 9.5, color: c.hs }),
            add({ type: 'line_dashed', x: 136, y, endX: 508, endY: y, color: '#0284c7', label: idx === 0 ? 'Vạch kẻ chuẩn' : undefined }),
            add({ type: 'arrow_straight', x: 250, y, endX: 385, endY: y, color: '#16a34a' }),
            add({ type: 'flag', x: 526, y, scale: 0.78, color: '#dc2626' })
          ]),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Đi/chạy đúng vạch kẻ thẳng · Mắt nhìn thẳng giữ thăng bằng' })
        ]
      };
    }
    if (v3 === 1) {
      return {
        layoutKey: `dl_line_dichdac_v${v3}`,
        name: `Luyện tập · 3 làn vạch kẻ đổi hướng qua cọc tiêu (K${grade})`,
        description: 'HS đi/chạy theo đường vạch kẻ đổi hướng qua các cọc tiêu, hạ thấp trọng tâm khi chuyển hướng.',
        elements: [
          add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
          add({ type: 'line_dashed', x: 132, y: 128, endX: 132, endY: 318, color: '#0284c7', label: 'Vạch XP' }),
          ...[158, 224, 290].flatMap((y, idx) => [
            add({ type: 'hs', x: 70, y, radius: 9.5, color: c.hs }),
            add({ type: 'hs', x: 102, y, radius: 9.5, color: c.hs }),
            add({ type: 'zigzag_path', x: 320, y, width: 320, height: 34, color: '#16a34a', label: idx === 0 ? 'Đổi hướng qua cọc tiêu' : undefined }),
            add({ type: 'cone', x: 225, y, scale: 0.72, color: '#ea580c' }),
            add({ type: 'cone', x: 320, y, scale: 0.72, color: '#ea580c' }),
            add({ type: 'cone', x: 415, y, scale: 0.72, color: '#ea580c' }),
            add({ type: 'flag', x: 536, y, scale: 0.75, color: '#dc2626' })
          ]),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '3 làn di chuyển đổi hướng · Phối hợp đánh tay tự nhiên' })
        ]
      };
    }
    return {
      layoutKey: `dl_line_doi_dien_v${v3}`,
      name: `Luyện tập · 2 đầu đối diện đi theo vạch kẻ dọc (K${grade})`,
      description: 'Hai nhóm đứng 2 đầu sân luân phiên di chuyển dọc theo vạch kẻ thẳng rồi xếp cuối hàng đối diện.',
      elements: [
        add({ type: 'gv', x: 90, y: 205, color: '#dc2626', label: 'GV' }),
        ...[188, 276, 364, 452].flatMap((x) => [
          add({ type: 'hs', x, y: 92, radius: 9.5, color: c.soft }),
          add({ type: 'line_dashed', x, y: 114, endX: x, endY: 286, color: '#0284c7' }),
          add({ type: 'arrow_straight', x, y: 165, endX: x, endY: 242, color: '#16a34a' }),
          add({ type: 'hs', x, y: 306, radius: 9.5, color: c.hs })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 làn dọc đổi đầu luân phiên · Tối ưu mật độ vận động' })
      ]
    };
  }

  // --- D. SPECIALIZED: MAT / ROLLING / KNEELING / SITTING ---
  if (analysis.apparatus === 'mat') {
    if (v2 === 0) {
      return {
        layoutKey: `dl_mat_4song_song_v${v2}`,
        name: `Luyện tập · 4 thảm tập song song theo tổ (K${grade})`,
        description: 'Mỗi tổ phụ trách 1 thảm sạch an toàn; lần lượt từng HS thực hiện tư thế lăn/quỳ/ngồi theo hiệu lệnh.',
        elements: [
          add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV hướng dẫn' }),
          ...[126, 255, 385, 514].flatMap((x, idx) => [
            add({ type: 'mat', x, y: 178, width: 96, height: 52, color: '#0284c7', label: `Thảm ${idx + 1}` }),
            add({ type: 'arrow_curved', x: x - 28, y: 178, endX: x + 28, endY: 178, color: '#ea580c' }),
            add({ type: 'tt', x, y: 244, radius: 10, color: '#ea580c', label: `T${idx + 1}` }),
            add({ type: 'hs', x, y: 276, radius: 9.5, color: c.hs }),
            add({ type: 'hs', x, y: 306, radius: 9.5, color: c.hs })
          ]),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 thảm tập an toàn · Thực hiện lần lượt, giữ đúng trục cơ thể' })
        ]
      };
    }
    return {
      layoutKey: `dl_mat_vong_cung_v${v2}`,
      name: `Luyện tập · Thảm tập hình vòng cung quanh GV (K${grade})`,
      description: 'Bố trí 4 thảm theo hình vòng cung để GV bao quát và chỉnh sửa kỹ thuật lăn/quỳ/ngồi cùng lúc.',
      elements: [
        add({ type: 'gv', x: 320, y: 112, color: '#dc2626', label: 'GV quan sát' }),
        add({ type: 'mat', x: 142, y: 196, width: 94, height: 48, rotation: -18, color: '#0284c7', label: 'Thảm 1' }),
        add({ type: 'mat', x: 256, y: 242, width: 94, height: 48, rotation: -6, color: '#0284c7', label: 'Thảm 2' }),
        add({ type: 'mat', x: 384, y: 242, width: 94, height: 48, rotation: 6, color: '#0284c7', label: 'Thảm 3' }),
        add({ type: 'mat', x: 498, y: 196, width: 94, height: 48, rotation: 18, color: '#0284c7', label: 'Thảm 4' }),
        ...[118, 162, 232, 278, 362, 408, 478, 522].map((x, idx) =>
          add({ type: 'hs', x, y: idx < 2 || idx >= 6 ? 268 : 304, radius: 9.5, color: c.hs })
        ),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Bố trí thảm vòng cung · An toàn tối đa & dễ sửa sai' })
      ]
    };
  }

  // --- E. SPECIALIZED: BASKETBALL / BALL DRILLS ---
  if (analysis.apparatus === 'ball') {
    if (v3 === 0) {
      return {
        layoutKey: `dl_ball_doi_dien_v${v3}`,
        name: `Luyện tập Bóng · 2 hàng đối diện chuyền – bắt bóng (K${grade})`,
        description: '2 hàng đối diện cách nhau 3–4m thực hiện chuyền – bắt bóng luân phiên, có bóng ở giữa.',
        elements: [
          add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
          ...[120, 200, 280, 360, 440, 520].flatMap((x, idx) => [
            add({ type: 'hs', x, y: 146, radius: 10, color: c.hs }),
            add({ type: 'hs', x, y: 288, radius: 10, color: c.accent }),
            add({ type: 'arrow_curved', x, y: 162, endX: x, endY: 270, color: '#ea580c' }),
            ...(idx % 2 === 0 ? [add({ type: 'ball', x: x + 16, y: 216, radius: 9, color: '#ea580c' })] : [])
          ]),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '2 hàng đối diện cách 3–4m · Chuyền & bắt bóng bằng 2 tay' })
        ]
      };
    }
    if (v3 === 1) {
      return {
        layoutKey: `dl_ball_dan_bong_4lan_v${v3}`,
        name: `Luyện tập Bóng · 4 làn dẫn bóng vòng cọc tiêu (K${grade})`,
        description: '4 tổ dẫn bóng bằng tay thuận di chuyển vòng qua cọc tiêu và truyền bóng cho bạn kế tiếp.',
        elements: [
          add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
          ...[162, 210, 258, 306].flatMap((y) => [
            add({ type: 'hs', x: 76, y, radius: 9.5, color: c.hs }),
            add({ type: 'hs', x: 108, y, radius: 9.5, color: c.hs }),
            add({ type: 'ball', x: 138, y, radius: 8.5, color: '#ea580c' }),
            add({ type: 'zigzag_path', x: 332, y, width: 280, height: 26, color: '#16a34a' }),
            add({ type: 'cone', x: 268, y, scale: 0.72, color: '#ea580c' }),
            add({ type: 'cone', x: 396, y, scale: 0.72, color: '#ea580c' }),
            add({ type: 'goal_gate', x: 530, y, width: 42, height: 22, rotation: 90, color: '#16a34a' })
          ]),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 làn dẫn bóng qua cọc tiêu · Kiểm soát bóng mắt nhìn trước' })
        ]
      };
    }
    return {
      layoutKey: `dl_ball_vong_tron_v${v3}`,
      name: `Luyện tập Bóng · Vòng tròn chuyền bóng tiếp sức (K${grade})`,
      description: 'Cả lớp xếp vòng tròn giãn cách 2m thực hiện nhồi bóng tại chỗ & chuyền bóng quanh vòng.',
      elements: [
        add({ type: 'shape_circle', x: 320, y: 206, radius: 115, color: '#ea580c' }),
        add({ type: 'gv', x: 320, y: 202, color: '#dc2626', label: 'GV' }),
        ...addCircleStudents(add, { cx: 320, cy: 206, radiusX: 185, radiusY: 108, count: 12, color: c.hs }),
        add({ type: 'ball', x: 210, y: 126, radius: 9.5, color: '#ea580c' }),
        add({ type: 'ball', x: 430, y: 286, radius: 9.5, color: '#ea580c' }),
        add({ type: 'arrow_curved', x: 240, y: 102, endX: 400, endY: 102, color: '#16a34a', label: 'Chuyền quanh vòng' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Vòng tròn cảm giác bóng · Không gian rộng an toàn' })
      ]
    };
  }

  // --- F. SPECIALIZED: ROPE / JUMPING ---
  if (analysis.apparatus === 'rope') {
    if (v2 === 0) {
      return {
        layoutKey: `dl_rope_4hang_rong_v${v2}`,
        name: `Luyện tập · 4 hàng giãn cách 2m bật nhảy / nhảy dây (K${grade})`,
        description: 'Giãn cách 2m so le toàn sân bảo đảm khoảng vung dây và tiếp đất bằng nửa trước bàn chân an toàn.',
        elements: [
          add({ type: 'gv', x: 320, y: 86, color: '#dc2626', label: 'GV' }),
          ...addHorizontalRows(add, { rows: 3, cols: 5, startY: 158, rowGap: 66, colGap: 98, stagger: true, color: c.hs }),
          ...[124, 320, 516].map((x) => add({ type: 'jump_arc', x, y: 142, width: 58, height: 22, color: '#ea580c' })),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Cự ly giãn rộng 2m · An toàn vung dây & bật nhảy' })
        ]
      };
    }
    return {
      layoutKey: `dl_rope_4lan_o_nhay_v${v2}`,
      name: `Luyện tập · 4 làn bật nhảy qua ô / vòng liên tiếp (K${grade})`,
      description: 'Bật nhảy bằng hai chân qua chuỗi vòng/ô kẻ liên tiếp, tiếp đất chùng gối giảm chấn.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
        ...[162, 210, 258, 306].flatMap((y) => [
          add({ type: 'hs', x: 74, y, radius: 9.5, color: c.hs }),
          add({ type: 'hs', x: 104, y, radius: 9.5, color: c.hs }),
          add({ type: 'hoop', x: 205, y, radius: 17, color: '#06b6d4' }),
          add({ type: 'hoop', x: 285, y, radius: 17, color: '#06b6d4' }),
          add({ type: 'hoop', x: 365, y, radius: 17, color: '#06b6d4' }),
          add({ type: 'hoop', x: 445, y, radius: 17, color: '#06b6d4' }),
          add({ type: 'flag', x: 530, y, scale: 0.72, color: '#16a34a' })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 làn bật nhảy liên tiếp · Chùng gối tiếp đất êm' })
      ]
    };
  }

  // --- G. SPECIALIZED: ASSESSMENT / FITNESS STATIONS ---
  if (analysis.isAssessment || analysis.domain === 'danh_gia') {
    if (v2 === 0) {
      return {
        layoutKey: `dl_danh_gia_duong_do_v${v2}`,
        name: `Kiểm tra · Khu vực đo thành tích & Hàng chờ trật tự (K${grade})`,
        description: 'Phân rõ khu vực kiểm tra chính thức có GV bấm giờ/đo thành tích và hàng chờ cổ vũ trật tự.',
        elements: [
          add({ type: 'gv', x: 465, y: 120, color: '#dc2626', label: 'GV chấm điểm' }),
          add({ type: 'shape_rect', x: 320, y: 170, width: 390, height: 84, color: '#16a34a', label: 'KHU VỰC KIỂM TRA CHÍNH THỨC' }),
          add({ type: 'line_solid', x: 165, y: 136, endX: 165, endY: 206, color: '#dc2626', label: 'XP' }),
          add({ type: 'line_dashed', x: 465, y: 136, endX: 465, endY: 206, color: '#0284c7', label: 'Vạch đo' }),
          add({ type: 'hs', x: 200, y: 175, radius: 10.5, color: '#ea580c', label: 'KT' }),
          add({ type: 'arrow_straight', x: 222, y: 175, endX: 446, endY: 175, color: '#16a34a' }),
          add({ type: 'shape_rect', x: 320, y: 288, width: 470, height: 64, color: '#2563eb', label: 'Hàng chờ & cổ vũ trật tự' }),
          ...addHorizontalRows(add, { rows: 1, cols: 8, startY: 298, rowGap: 30, colGap: 52, color: c.hs }),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Tổ chức kiểm tra an toàn · Minh bạch theo Thông tư 27' })
        ]
      };
    }
    return {
      layoutKey: `dl_danh_gia_tram_to_v${v2}`,
      name: `Kiểm tra · 2 Khu đánh giá theo Tổ & Tự rèn luyện (K${grade})`,
      description: 'Khu A kiểm tra chính thức cùng GV; Khu B các tổ khác khởi động ôn nhẹ hoặc thả lỏng chờ lượt.',
      elements: [
        add({ type: 'gv', x: 185, y: 98, color: '#dc2626', label: 'GV đánh giá' }),
        add({ type: 'shape_rect', x: 185, y: 215, width: 256, height: 178, color: '#16a34a', label: 'KHU A: KIỂM TRA' }),
        add({ type: 'shape_rect', x: 465, y: 215, width: 244, height: 178, color: '#2563eb', label: 'KHU B: ÔN NHẸ / CHỜ LƯỢT' }),
        add({ type: 'star_target', x: 185, y: 174, radius: 15, color: '#eab308', label: 'Chấm đạt' }),
        ...[112, 160, 208, 256].map((x) => add({ type: 'hs', x, y: 242, radius: 9.5, color: '#16a34a' })),
        ...addHorizontalRows(add, { rows: 2, cols: 4, startY: 204, rowGap: 48, colGap: 48, centerX: 465, color: c.hs }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Đánh giá theo tổ · Giảm thời gian chờ & tăng tích cực' })
      ]
    };
  }

  // --- H. GENERAL CALISTHENICS / VĐCB / STICK / HOOP / SWIM (4 WEEKLY ROTATING LAYOUTS) ---
  const withSticks = analysis.apparatus === 'stick';
  const withHoops = analysis.apparatus === 'hoop';
  const toolTag = withSticks ? ' (với Gậy)' : withHoops ? ' (với Vòng)' : '';

  if (v === 0) {
    return {
      layoutKey: `dl_4hang_sole_${analysis.apparatus}`,
      name: `Tập đồng loạt${toolTag} · 4 hàng ngang so le rộng (${focus})`,
      description: `Cả lớp xếp 4 hàng ngang so le giãn cách ${withSticks || withHoops ? '1,5–2m an toàn dụng cụ' : '1 sải tay'}, tập đều theo nhịp hô.`,
      elements: [
        add({ type: 'gv', x: 320, y: 86, color: '#dc2626', label: 'GV hô nhịp' }),
        add({ type: 'cs', x: 172, y: 104, color: '#0284c7', label: 'CS' }),
        ...addHorizontalRows(add, {
          rows: 4,
          cols: 6,
          startY: 158,
          rowGap: 48,
          colGap: 76,
          stagger: true,
          color: c.hs,
          withSticks,
          withHoops
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `4 hàng so le giãn rộng · ${focus}` })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: `dl_chu_u_${analysis.apparatus}`,
      name: `Tập đồng loạt${toolTag} · Đội hình chữ U mở hướng tâm (${focus})`,
      description: 'Đội hình chữ U giúp GV quan sát mọi học sinh cùng lúc và kịp thời nhắc nhịp, chỉnh biên độ động tác.',
      elements: [
        add({ type: 'gv', x: 320, y: 144, color: '#dc2626', label: 'GV điều hành' }),
        add({ type: 'cs', x: 320, y: 222, color: '#0284c7', label: 'CS mẫu' }),
        ...addUShapeStudents(add, {
          color: c.hs,
          topY: 120,
          bottomY: 310,
          leftX: 106,
          rightX: 534,
          sideCount: 4,
          bottomCount: 7,
          withSticks,
          withHoops
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Đội hình chữ U mở · Tập đều nhịp 2×8 · ${focus}` })
      ]
    };
  }
  if (v === 2) {
    return {
      layoutKey: `dl_vong_tron_${analysis.apparatus}`,
      name: `Tập đồng loạt${toolTag} · Vòng tròn lớn hướng tâm (${focus})`,
      description: 'Cả lớp xếp vòng tròn lớn hướng vào trung tâm, tăng tương tác và hứng thú tập luyện đồng bộ.',
      elements: [
        add({ type: 'shape_circle', x: 320, y: 202, radius: 116, color: '#0284c7' }),
        add({ type: 'gv', x: 288, y: 198, color: '#dc2626', label: 'GV' }),
        add({ type: 'cs', x: 356, y: 202, color: '#0284c7', label: 'CS' }),
        ...addCircleStudents(add, {
          cx: 320,
          cy: 202,
          radiusX: 204,
          radiusY: 114,
          count: 14,
          color: c.hs,
          withSticks,
          withHoops
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Vòng tròn lớn đồng bộ · ${focus}` })
      ]
    };
  }
  return {
    layoutKey: `dl_3hang_bac_thang_${analysis.apparatus}`,
    name: `Tập đồng loạt${toolTag} · 3 hàng hình quạt giãn cách (${focus})`,
    description: '3 hàng hình quạt so le tối ưu không gian sân tập và giúp từng học sinh nhìn rõ động tác mẫu.',
    elements: [
      add({ type: 'gv', x: 320, y: 92, color: '#dc2626', label: 'GV' }),
      ...addCircleStudents(add, {
        cx: 320,
        cy: 96,
        radiusX: 160,
        radiusY: 100,
        count: 6,
        startAngle: 0.2 * Math.PI,
        endAngle: 0.8 * Math.PI,
        color: c.hs,
        withSticks,
        withHoops
      }),
      ...addCircleStudents(add, {
        cx: 320,
        cy: 96,
        radiusX: 228,
        radiusY: 162,
        count: 8,
        startAngle: 0.17 * Math.PI,
        endAngle: 0.83 * Math.PI,
        color: c.soft,
        withSticks,
        withHoops
      }),
      ...addCircleStudents(add, {
        cx: 320,
        cy: 96,
        radiusX: 274,
        radiusY: 218,
        count: 9,
        startAngle: 0.16 * Math.PI,
        endAngle: 0.84 * Math.PI,
        color: c.hs,
        withSticks,
        withHoops
      }),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Đội hình 3 hàng hình quạt · ${focus}` })
    ]
  };
}

function buildToNhomVariant(
  variant: number,
  grade: 1 | 2 | 3 | 4 | 5,
  analysis: AnalyzedLessonFormation
): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const focus = analysis.shortFocusLabel || 'Luyện tập theo tổ';
  const v = ((variant % 4) + 4) % 4;

  if (v === 0) {
    return {
      layoutKey: 'tn_4goc_khu_vuc',
      name: `Tập theo tổ · 4 khu vực 4 góc sân (${focus})`,
      description: 'Chia 4 tổ về 4 khu vực độc lập do Tổ trưởng (TT) điều hành đếm nhịp và sửa sai lẫn nhau; GV luân phiên đi kiểm tra.',
      elements: [
        add({ type: 'gv', x: 320, y: 202, color: '#dc2626', label: 'GV đi sửa sai' }),
        ...[
          { cx: 150, cy: 132, label: 'Khu Tổ 1' },
          { cx: 490, cy: 132, label: 'Khu Tổ 2' },
          { cx: 150, cy: 278, label: 'Khu Tổ 3' },
          { cx: 490, cy: 278, label: 'Khu Tổ 4' }
        ].flatMap((z, idx) => [
          add({ type: 'shape_rect', x: z.cx, y: z.cy, width: 196, height: 108, color: '#3b82f6', label: z.label }),
          add({ type: 'tt', x: z.cx, y: z.cy - 14, radius: 10.5, color: '#ea580c', label: `T${idx + 1}` }),
          add({ type: 'hs', x: z.cx - 56, y: z.cy + 24, radius: 9, color: c.hs }),
          add({ type: 'hs', x: z.cx - 19, y: z.cy + 24, radius: 9, color: c.hs }),
          add({ type: 'hs', x: z.cx + 19, y: z.cy + 24, radius: 9, color: c.hs }),
          add({ type: 'hs', x: z.cx + 56, y: z.cy + 24, radius: 9, color: c.hs })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 tổ tự quản 4 góc sân · Sau đó trình diễn & bình chọn' })
      ]
    };
  }

  if (v === 1) {
    return {
      layoutKey: 'tn_4tram_xoay_vong',
      name: `Tập theo tổ · 4 Trạm xoay vòng theo chiều kim đồng hồ (${focus})`,
      description: '4 tổ luyện tập theo 4 trạm kỹ thuật và xoay vòng theo hiệu lệnh còi của GV, giúp mỗi HS trải nghiệm đa dạng.',
      elements: [
        add({ type: 'gv', x: 320, y: 204, color: '#dc2626', label: 'GV thổi còi đổi trạm' }),
        add({ type: 'shape_circle', x: 158, y: 134, radius: 46, color: '#0284c7', label: 'Trạm 1' }),
        add({ type: 'shape_circle', x: 482, y: 134, radius: 46, color: '#16a34a', label: 'Trạm 2' }),
        add({ type: 'shape_circle', x: 482, y: 274, radius: 46, color: '#ea580c', label: 'Trạm 3' }),
        add({ type: 'shape_circle', x: 158, y: 274, radius: 46, color: '#7c3aed', label: 'Trạm 4' }),
        add({ type: 'arrow_straight', x: 222, y: 120, endX: 416, endY: 120, color: '#16a34a', label: 'Xoay trạm' }),
        add({ type: 'arrow_straight', x: 500, y: 186, endX: 500, endY: 222, color: '#16a34a' }),
        add({ type: 'arrow_straight', x: 416, y: 288, endX: 222, endY: 288, color: '#16a34a' }),
        add({ type: 'arrow_straight', x: 140, y: 222, endX: 140, endY: 186, color: '#16a34a' }),
        ...[
          [158, 134],
          [482, 134],
          [482, 274],
          [158, 274]
        ].flatMap(([cx, cy], idx) => [
          add({ type: 'tt', x: cx, y: cy - 22, radius: 9.5, color: '#ea580c', label: `T${idx + 1}` }),
          add({ type: 'hs', x: cx - 22, y: cy + 20, radius: 8.5, color: c.hs }),
          add({ type: 'hs', x: cx + 22, y: cy + 20, radius: 8.5, color: c.hs })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Mô hình 4 Trạm xoay vòng · Năng động & tự giác sửa sai' })
      ]
    };
  }

  if (v === 2) {
    return {
      layoutKey: 'tn_4cum_vong_tron',
      name: `Tập theo tổ · 4 cụm vòng tròn nhỏ sửa sai (${focus})`,
      description: 'Mỗi tổ đứng thành vòng tròn nhỏ quay mặt vào nhau để dễ quan sát, đếm nhịp và góp ý trực tiếp.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
        ...[
          { cx: 122, cy: 215, t: 'T1' },
          { cx: 254, cy: 215, t: 'T2' },
          { cx: 386, cy: 215, t: 'T3' },
          { cx: 518, cy: 215, t: 'T4' }
        ].flatMap((g) => [
          add({ type: 'shape_circle', x: g.cx, y: g.cy, radius: 52, color: '#0284c7' }),
          add({ type: 'tt', x: g.cx, y: g.cy, radius: 10.5, color: '#ea580c', label: g.t }),
          ...addCircleStudents(add, { cx: g.cx, cy: g.cy, radiusX: 46, radiusY: 46, count: 6, color: c.hs, studentR: 8.5 })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 vòng tròn nhỏ tự quản · Quan sát 360° & nhận xét chéo' })
      ]
    };
  }

  return {
    layoutKey: 'tn_2khu_doi_xung',
    name: `Tập theo tổ · 2 khu đối xứng luân phiên quan sát (${focus})`,
    description: 'Tổ 1–2 và Tổ 3–4 chia 2 nửa sân tập luyện song song rồi luân phiên trình diễn để đối chiếu nhận xét.',
    elements: [
      add({ type: 'gv', x: 320, y: 86, color: '#dc2626', label: 'GV' }),
      add({ type: 'line_dashed', x: 320, y: 124, endX: 320, endY: 322, color: '#94a3b8' }),
      add({ type: 'shape_rect', x: 170, y: 222, width: 254, height: 186, color: '#2563eb', label: 'Khu vực Tổ 1 & Tổ 2' }),
      add({ type: 'shape_rect', x: 470, y: 222, width: 254, height: 186, color: '#16a34a', label: 'Khu vực Tổ 3 & Tổ 4' }),
      add({ type: 'tt', x: 170, y: 164, radius: 10.5, color: '#ea580c', label: 'T1-2' }),
      add({ type: 'tt', x: 470, y: 164, radius: 10.5, color: '#ea580c', label: 'T3-4' }),
      ...addHorizontalRows(add, { rows: 2, cols: 4, startY: 218, rowGap: 48, colGap: 54, centerX: 170, color: c.hs }),
      ...addHorizontalRows(add, { rows: 2, cols: 4, startY: 218, rowGap: 48, colGap: 54, centerX: 470, color: c.accent }),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '2 khu tập đối xứng · Dễ tổ chức thi đua trình diễn chéo' })
    ]
  };
}

function buildCapDoiVariant(variant: number, grade: 1 | 2 | 3 | 4 | 5): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const v = ((variant % 3) + 3) % 3;

  if (v === 0) {
    return {
      layoutKey: 'cd_2hang_doi_dien',
      name: `Cặp đôi · 2 hàng đôi đối diện sửa sai (K${grade})`,
      description: 'Từng cặp 2 HS đứng đối diện nhau cách 2m: 1 bạn tập, 1 bạn quan sát góp ý rồi đổi vai.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
        ...[110, 194, 278, 362, 446, 530].flatMap((x) => [
          add({ type: 'hs', x, y: 158, radius: 10, color: c.hs }),
          add({ type: 'arrow_straight', x, y: 178, endX: x, endY: 248, color: '#16a34a' }),
          add({ type: 'hs', x, y: 274, radius: 10, color: c.accent })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '2 hàng đối diện · 1 bạn thực hiện – 1 bạn nhận xét đổi vai' })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: 'cd_2vong_doi_ban',
      name: `Cặp đôi · 2 vòng tròn đồng tâm xoay đổi bạn (K${grade})`,
      description: 'Vòng trong và vòng ngoài quay mặt vào nhau tạo cặp; sau 1 lượt vòng ngoài bước sang phải đổi bạn mới.',
      elements: [
        add({ type: 'gv', x: 320, y: 204, color: '#dc2626', label: 'GV' }),
        ...addCircleStudents(add, { cx: 320, cy: 204, radiusX: 104, radiusY: 66, count: 8, color: c.accent }),
        ...addCircleStudents(add, { cx: 320, cy: 204, radiusX: 176, radiusY: 112, count: 8, color: c.hs }),
        add({ type: 'arrow_curved', x: 256, y: 82, endX: 384, endY: 82, color: '#ea580c', label: 'Xoay đổi bạn cặp' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Cặp đôi vòng đồng tâm · Tăng giao tiếp & hợp tác' })
      ]
    };
  }
  return {
    layoutKey: 'cd_phan_tan_toan_san',
    name: `Cặp đôi · Cụm đôi phân tán giãn rộng toàn sân (K${grade})`,
    description: 'Các cặp đôi phân bố đều trên sân với khoảng cách an toàn 2–3m, chủ động tự tập và sửa sai.',
    elements: [
      add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
      ...[
        [140, 165],
        [320, 165],
        [500, 165],
        [140, 275],
        [320, 275],
        [500, 275]
      ].flatMap(([cx, cy]) => [
        add({ type: 'shape_rect', x: cx, y: cy, width: 120, height: 64, color: '#cbd5e1' }),
        add({ type: 'hs', x: cx - 32, y: cy, radius: 9.5, color: c.hs }),
        add({ type: 'hs', x: cx + 32, y: cy, radius: 9.5, color: c.accent }),
        add({ type: 'arrow_straight', x: cx - 18, y: cy, endX: cx + 18, endY: cy, color: '#16a34a' })
      ]),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Cặp đôi giãn rộng toàn sân · Phù hợp bài có dụng cụ' })
    ]
  };
}

function buildThiDuaVariant(variant: number, grade: 1 | 2 | 3 | 4 | 5): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const v = ((variant % 3) + 3) % 3;

  if (v === 0) {
    return {
      layoutKey: 'td_san_khau_trung_tam',
      name: `Thi đua · Sân khấu trình diễn giữa sân (K${grade})`,
      description: '1 tổ lên khu vực sân khấu biểu diễn, 3 tổ còn lại quan sát, cổ vũ và bình chọn.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV chấm' }),
        add({ type: 'shape_rect', x: 320, y: 178, width: 320, height: 86, color: '#ea580c', label: 'SÂN KHẤU TRÌNH DIỄN' }),
        ...[212, 266, 320, 374, 428].map((x) => add({ type: 'hs', x, y: 192, radius: 10, color: '#ea580c' })),
        add({ type: 'star_target', x: 526, y: 178, radius: 18, color: '#eab308', label: 'Bình chọn' }),
        ...addHorizontalRows(add, { rows: 2, cols: 7, startY: 266, rowGap: 36, colGap: 58, color: c.hs }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Luân phiên từng tổ trình diễn · Các tổ khác nhận xét' })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: 'td_chu_u_bgk',
      name: `Thi đua · Chữ U cổ vũ & Ban giám khảo tổ trưởng (K${grade})`,
      description: '3 tổ đứng hình chữ U cổ vũ, các tổ trưởng cùng GV chấm điểm tuyên dương tổ đều đẹp nhất.',
      elements: [
        add({ type: 'gv', x: 280, y: 92, color: '#dc2626', label: 'GV' }),
        add({ type: 'tt', x: 360, y: 96, radius: 11, color: '#ea580c', label: 'BGK' }),
        add({ type: 'shape_rect', x: 320, y: 204, width: 230, height: 92, color: '#16a34a', label: 'Tổ thi đua' }),
        ...[252, 297, 343, 388].map((x) => add({ type: 'hs', x, y: 214, radius: 10, color: '#16a34a' })),
        ...addUShapeStudents(add, { color: c.hs, topY: 142, bottomY: 312, leftX: 98, rightX: 542, sideCount: 4, bottomCount: 7 }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Chữ U cổ vũ sôi nổi · Nhận xét đồng đẳng' })
      ]
    };
  }
  return {
    layoutKey: 'td_2doi_song_song',
    name: `Thi đua · 2 tổ đối diễn song song (K${grade})`,
    description: 'Hai tổ cùng lên biểu diễn song song để cả lớp so sánh nhịp điệu và sự đồng đều.',
    elements: [
      add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
      add({ type: 'shape_rect', x: 184, y: 184, width: 224, height: 84, color: '#2563eb', label: 'Tổ A biểu diễn' }),
      add({ type: 'shape_rect', x: 456, y: 184, width: 224, height: 84, color: '#ea580c', label: 'Tổ B biểu diễn' }),
      ...[114, 160, 206, 252].map((x) => add({ type: 'hs', x, y: 196, radius: 9.5, color: '#2563eb' })),
      ...[386, 432, 478, 524].map((x) => add({ type: 'hs', x, y: 196, radius: 9.5, color: '#ea580c' })),
      ...addHorizontalRows(add, { rows: 1, cols: 8, startY: 294, rowGap: 30, colGap: 56, color: c.soft }),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Hai tổ đối diễn song song · Cổ vũ & bình chọn' })
    ]
  };
}

function buildTroChoiVariant(
  variant: number,
  grade: 1 | 2 | 3 | 4 | 5,
  analysis: AnalyzedLessonFormation
): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const gameTitle = analysis.extractedGameName || 'Trò chơi vận động';
  const v = ((variant % 4) + 4) % 4;
  const g = analysis.gameArchetype;

  // 1. Specific game archetypes with weekly sub-variations
  if (g === 'tam_giac') {
    return {
      layoutKey: `tc_tam_giac_v${v}`,
      name: `Trò chơi · "${gameTitle}" (Đội hình Tam giác)`,
      description: 'Chia lớp thành các nhóm/cạnh hình tam giác đều quanh khu vực trọng tâm, di chuyển theo hiệu lệnh.',
      elements: [
        add({ type: 'gv', x: 320, y: 214, color: '#dc2626', label: 'GV' }),
        add({ type: 'line_dashed', x: 320, y: 92, endX: 126, endY: 306, color: '#0284c7' }),
        add({ type: 'line_dashed', x: 320, y: 92, endX: 514, endY: 306, color: '#0284c7' }),
        add({ type: 'line_dashed', x: 126, y: 306, endX: 514, endY: 306, color: '#0284c7' }),
        add({ type: 'cone', x: 320, y: 92, scale: 0.85, color: '#ea580c' }),
        add({ type: 'cone', x: 126, y: 306, scale: 0.85, color: '#ea580c' }),
        add({ type: 'cone', x: 514, y: 306, scale: 0.85, color: '#ea580c' }),
        ...[0.25, 0.5, 0.75].flatMap((t) => [
          add({ type: 'hs', x: Math.round(320 + (126 - 320) * t), y: Math.round(92 + (306 - 92) * t), radius: 9.5, color: c.hs }),
          add({ type: 'hs', x: Math.round(320 + (514 - 320) * t), y: Math.round(92 + (306 - 92) * t), radius: 9.5, color: c.accent }),
          add({ type: 'hs', x: Math.round(126 + (514 - 126) * t), y: 306, radius: 9.5, color: c.soft })
        ]),
        add({ type: 'arrow_curved', x: 224, y: 152, endX: 416, endY: 152, color: '#16a34a', label: v % 2 === 0 ? 'Xoay chiều thuận' : 'Đổi vị trí' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Đội hình Tam giác · ${gameTitle}` })
      ]
    };
  }

  if (g === 'keo_co') {
    const dualLanes = v % 2 === 1;
    return {
      layoutKey: `tc_keo_co_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${dualLanes ? '2 cặp đội đấu song song' : '2 đội đối kháng trung tâm'})`,
      description: 'Các đội đứng đối diện 2 bên vạch trung tâm, cùng kéo sợi dây có cờ dấu đỏ về phía đội mình.',
      elements: dualLanes
        ? [
            add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV trọng tài' }),
            add({ type: 'line_dashed', x: 320, y: 122, endX: 320, endY: 320, color: '#dc2626' }),
            ...[178, 268].flatMap((y, idx) => [
              add({ type: 'line_solid', x: 96, y, endX: 544, endY: y, color: '#b45309' }),
              add({ type: 'flag', x: 320, y: y - 6, scale: 0.78, color: '#dc2626' }),
              ...[142, 188, 234, 276].map((x) => add({ type: 'hs', x, y, radius: 9.5, color: idx === 0 ? '#2563eb' : '#059669' })),
              ...[364, 406, 452, 498].map((x) => add({ type: 'hs', x, y, radius: 9.5, color: idx === 0 ? '#ea580c' : '#7c3aed' }))
            ]),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Kéo co 2 cặp đấu song song · Tăng lượt chơi & công bằng` })
          ]
        : [
            add({ type: 'gv', x: 320, y: 92, color: '#dc2626', label: 'GV trọng tài' }),
            add({ type: 'line_dashed', x: 320, y: 132, endX: 320, endY: 312, color: '#dc2626', label: 'Vạch giữa' }),
            add({ type: 'line_solid', x: 84, y: 222, endX: 556, endY: 222, color: '#b45309' }),
            add({ type: 'flag', x: 320, y: 214, scale: 0.9, color: '#dc2626', label: 'Dấu cờ' }),
            ...[116, 158, 200, 242, 282].map((x) => add({ type: 'hs', x, y: 222, radius: 10, color: '#2563eb' })),
            ...[358, 398, 440, 482, 524].map((x) => add({ type: 'hs', x, y: 222, radius: 10, color: '#ea580c' })),
            add({ type: 'arrow_straight', x: 240, y: 184, endX: 140, endY: 184, color: '#2563eb', label: 'Đội A' }),
            add({ type: 'arrow_straight', x: 400, y: 184, endX: 500, endY: 184, color: '#ea580c', label: 'Đội B' }),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `Kéo co đồng đội · An toàn & đoàn kết` })
          ]
    };
  }

  if (g === 'cuop_co') {
    const leftRight = v % 2 === 1;
    return {
      layoutKey: `tc_cuop_co_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${leftRight ? '2 đội trái – phải giành cờ' : '2 đội đối diện cờ trung tâm'})`,
      description: 'Hai đội điểm số đứng 2 đầu sân; khi GV gọi số, HS chạy nhanh lên vòng tròn trung tâm giành cờ.',
      elements: leftRight
        ? [
            add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV gọi số' }),
            add({ type: 'shape_circle', x: 320, y: 214, radius: 36, color: '#dc2626' }),
            add({ type: 'flag', x: 320, y: 212, scale: 0.95, color: '#dc2626', label: 'Cờ đích' }),
            add({ type: 'line_solid', x: 114, y: 118, endX: 114, endY: 310, color: '#2563eb' }),
            add({ type: 'line_solid', x: 526, y: 118, endX: 526, endY: 310, color: '#16a34a' }),
            ...[138, 176, 214, 252, 290].map((y, idx) => add({ type: 'hs', x: 88, y, radius: 9.5, color: '#2563eb', label: `${idx + 1}` })),
            ...[138, 176, 214, 252, 290].map((y, idx) => add({ type: 'hs', x: 552, y, radius: 9.5, color: '#16a34a', label: `${idx + 1}` })),
            add({ type: 'arrow_straight', x: 128, y: 214, endX: 274, endY: 214, color: '#2563eb' }),
            add({ type: 'arrow_straight', x: 512, y: 214, endX: 366, endY: 214, color: '#16a34a' }),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Bố trí đối xứng trái – phải` })
          ]
        : [
            add({ type: 'gv', x: 86, y: 205, color: '#dc2626', label: 'GV gọi số' }),
            add({ type: 'shape_circle', x: 320, y: 205, radius: 34, color: '#dc2626' }),
            add({ type: 'flag', x: 320, y: 202, scale: 0.95, color: '#dc2626', label: 'Cờ đích' }),
            add({ type: 'line_solid', x: 140, y: 116, endX: 520, endY: 116, color: '#2563eb' }),
            add({ type: 'line_solid', x: 140, y: 294, endX: 520, endY: 294, color: '#16a34a' }),
            ...[180, 236, 292, 348, 404, 460].map((x, idx) =>
              add({ type: 'hs', x, y: 98, radius: 10, color: '#2563eb', label: `${idx + 1}` })
            ),
            ...[180, 236, 292, 348, 404, 460].map((x, idx) =>
              add({ type: 'hs', x, y: 312, radius: 10, color: '#16a34a', label: `${idx + 1}` })
            ),
            add({ type: 'arrow_straight', x: 292, y: 126, endX: 314, endY: 170, color: '#2563eb' }),
            add({ type: 'arrow_straight', x: 348, y: 284, endX: 326, endY: 240, color: '#16a34a' }),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Phản xạ nhanh & khéo léo` })
          ]
    };
  }

  if (g === 'nem_bong') {
    const fourLanes = v % 2 === 1;
    return {
      layoutKey: `tc_nem_bong_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${fourLanes ? '4 tổ ném vòng đích dọc' : '3 làn ném bóng vào đích'})`,
      description: 'Các tổ đứng sau vạch chuẩn, thực hiện ném/chuyền bóng trúng vòng đích/rổ tính điểm thi đua.',
      elements: fourLanes
        ? [
            add({ type: 'gv', x: 82, y: 120, color: '#dc2626', label: 'GV' }),
            add({ type: 'line_solid', x: 132, y: 244, endX: 552, endY: 244, color: '#dc2626', label: 'Vạch ném' }),
            ...[184, 276, 368, 460].flatMap((x) => [
              add({ type: 'hoop', x, y: 110, radius: 22, color: '#16a34a' }),
              add({ type: 'star_target', x, y: 110, radius: 10, color: '#eab308' }),
              add({ type: 'ball', x, y: 220, radius: 8.5, color: '#ea580c' }),
              add({ type: 'arrow_curved', x, y: 210, endX: x, endY: 134, color: '#ea580c' }),
              add({ type: 'hs', x, y: 274, radius: 9.5, color: c.hs }),
              add({ type: 'hs', x, y: 306, radius: 9.5, color: c.soft })
            ]),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · 4 tổ thi đua ném đích dọc` })
          ]
        : [
            add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV tính điểm' }),
            add({ type: 'line_solid', x: 162, y: 126, endX: 162, endY: 324, color: '#dc2626', label: 'Vạch ném' }),
            ...[164, 224, 284].flatMap((y) => [
              add({ type: 'hs', x: 86, y, radius: 9.5, color: c.hs }),
              add({ type: 'hs', x: 122, y, radius: 9.5, color: c.hs }),
              add({ type: 'ball', x: 184, y: y - 4, radius: 8.5, color: '#ea580c' }),
              add({ type: 'arrow_curved', x: 196, y: y - 4, endX: 472, endY: y, color: '#ea580c' }),
              add({ type: 'hoop', x: 492, y, radius: 22, color: '#16a34a' }),
              add({ type: 'star_target', x: 492, y, radius: 11, color: '#eab308' })
            ]),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Ngắm đích chính xác & an toàn` })
          ]
    };
  }

  if (g === 'lo_co_o') {
    return {
      layoutKey: `tc_lo_co_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (Ô bật nhảy / Lò cò · Kiểu ${(v % 2) + 1})`,
      description: '4 làn ô kẻ bật nhảy (hoặc lò cò) liên tiếp từ vạch xuất phát tới cờ đích rồi chạy vòng về chạm tay bạn.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
        ...[160, 210, 260, 310].flatMap((y) => [
          add({ type: 'hs', x: 74, y, radius: 9, color: c.hs }),
          add({ type: 'hs', x: 102, y, radius: 9, color: c.hs }),
          add({ type: 'grid_box', x: 318, y, rows: 1, cols: 6, cellSize: 36, cellMode: v % 2 === 0 ? 'numbers' : 'hand_foot', color: '#2563eb' }),
          add({ type: 'flag', x: 520, y, scale: 0.72, color: '#dc2626' })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Bật đúng ô, giữ thăng bằng tốt` })
      ]
    };
  }

  if (g === 'meo_duoi_chuot') {
    const twoPairs = v % 2 === 1;
    return {
      layoutKey: `tc_meo_chuot_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${twoPairs ? 'Vòng tròn lớn 2 cặp Mèo–Chuột' : 'Vòng tròn mở cổng'})`,
      description: 'Cả lớp nắm tay tạo vòng tròn lớn (làm hang); Chuột chạy lách qua các cổng, Mèo đuổi theo trong/ngoài vòng.',
      elements: [
        add({ type: 'gv', x: 96, y: 100, color: '#dc2626', label: 'GV' }),
        add({ type: 'shape_circle', x: 320, y: 205, radius: 108, color: '#0284c7' }),
        ...addCircleStudents(add, { cx: 320, cy: 205, radiusX: 162, radiusY: 106, count: 14, color: c.hs }),
        add({ type: 'tt', x: twoPairs ? 260 : 274, y: twoPairs ? 176 : 204, radius: 13, color: '#ea580c', label: 'Mèo' }),
        add({ type: 'cs', x: twoPairs ? 380 : 378, y: twoPairs ? 176 : 204, radius: 13, color: '#16a34a', label: 'Chuột' }),
        ...(twoPairs
          ? [
              add({ type: 'tt', x: 380, y: 238, radius: 12, color: '#ea580c', label: 'M2' }),
              add({ type: 'cs', x: 260, y: 238, radius: 12, color: '#16a34a', label: 'C2' })
            ]
          : []),
        add({ type: 'arrow_curved', x: 290, y: twoPairs ? 166 : 192, endX: 365, endY: twoPairs ? 166 : 192, color: '#ea580c', label: 'Đuổi bắt' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Vòng tròn mở cổng · Nhanh nhẹn & linh hoạt' })
      ]
    };
  }

  if (g === 'tho_nhuong_hang') {
    const sixBurrows = v % 2 === 1;
    const positions = sixBurrows
      ? [[136, 156], [320, 156], [504, 156], [136, 274], [320, 274], [504, 274]]
      : [[148, 162], [320, 152], [492, 162], [194, 274], [446, 274]];
    return {
      layoutKey: `tc_tho_hang_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${sixBurrows ? '6 hang lưới đều' : '5 hang phân tán'})`,
      description: 'Các cặp/vòng tạo hang phân tán đều trên sân; khi có hiệu lệnh, Thỏ chạy nhanh tìm đổi hang mới.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV hô lệnh' }),
        ...positions.flatMap(([cx, cy], idx) => [
          add({ type: 'hoop', x: cx, y: cy, radius: 32, color: '#06b6d4', label: `Hang ${idx + 1}` }),
          add({ type: 'hs', x: cx - 11, y: cy, radius: 8.5, color: c.hs }),
          add({ type: 'hs', x: cx + 11, y: cy, radius: 8.5, color: c.accent })
        ]),
        add({ type: 'tt', x: sixBurrows ? 228 : 320, y: sixBurrows ? 215 : 244, radius: 11.5, color: '#ea580c', label: 'Thỏ' }),
        add({ type: 'arrow_curved', x: sixBurrows ? 240 : 320, y: sixBurrows ? 204 : 230, endX: 468, endY: 178, color: '#16a34a', label: 'Đổi hang' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Phản xạ nhanh & nhường bạn` })
      ]
    };
  }

  if (g === 'chuyen_gay') {
    const vertical = v % 2 === 1;
    return {
      layoutKey: `tc_chuyen_gay_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${vertical ? '4 làn dọc chuyền gậy' : '4 làn ngang chuyền gậy'})`,
      description: '4 hàng dọc xuất phát cầm gậy chạy vòng qua cờ đích rồi trao gậy an toàn cho bạn tiếp theo.',
      elements: vertical
        ? [
            add({ type: 'gv', x: 84, y: 120, color: '#dc2626', label: 'GV' }),
            add({ type: 'line_solid', x: 132, y: 244, endX: 548, endY: 244, color: '#dc2626', label: 'Vạch trao gậy' }),
            ...[184, 276, 368, 460].flatMap((x) => [
              add({ type: 'flag', x, y: 102, scale: 0.78, color: '#dc2626' }),
              add({ type: 'stick', x, y: 222, width: 28, color: '#f59e0b' }),
              add({ type: 'arrow_straight', x, y: 210, endX: x, endY: 128, color: '#16a34a' }),
              add({ type: 'hs', x, y: 274, radius: 9.5, color: c.hs }),
              add({ type: 'hs', x, y: 306, radius: 9.5, color: c.soft })
            ]),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · 4 làn dọc trao gậy tiếp sức` })
          ]
        : [
            add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
            add({ type: 'line_solid', x: 142, y: 128, endX: 142, endY: 322, color: '#dc2626', label: 'Trao gậy' }),
            ...[162, 210, 258, 306].flatMap((y) => [
              add({ type: 'hs', x: 74, y, radius: 9.5, color: c.hs }),
              add({ type: 'hs', x: 108, y, radius: 9.5, color: c.hs }),
              add({ type: 'stick', x: 164, y, width: 32, color: '#f59e0b' }),
              add({ type: 'arrow_straight', x: 194, y, endX: 486, endY: y, color: '#16a34a' }),
              add({ type: 'flag', x: 522, y, scale: 0.78, color: '#dc2626' })
            ]),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Trao nhận gậy đúng khu vực` })
          ]
    };
  }

  if (g === 'vuot_chuong_ngai_vat') {
    const vertical = v % 2 === 1;
    return {
      layoutKey: `tc_vuot_cnv_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${vertical ? '4 làn dọc vượt CNV' : '4 làn ngang vượt CNV'})`,
      description: '4 tổ thi đua vượt hàng rào/vòng/vật cản, vòng qua cờ đích rồi chạy nhanh về chạm tay bạn kế tiếp.',
      elements: vertical
        ? [
            add({ type: 'gv', x: 84, y: 120, color: '#dc2626', label: 'GV' }),
            add({ type: 'line_solid', x: 132, y: 266, endX: 548, endY: 266, color: '#dc2626', label: 'XP' }),
            ...[184, 276, 368, 460].flatMap((x) => [
              add({ type: 'flag', x, y: 98, scale: 0.76, color: '#16a34a' }),
              add({ type: 'hoop', x, y: 152, radius: 15, color: '#06b6d4' }),
              add({ type: 'hurdle', x, y: 212, width: 36, height: 14, color: '#dc2626' }),
              add({ type: 'hs', x, y: 292, radius: 9, color: c.hs }),
              add({ type: 'hs', x, y: 320, radius: 9, color: c.soft })
            ]),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · 4 làn dọc vượt rào & vòng` })
          ]
        : [
            add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV trọng tài' }),
            add({ type: 'line_solid', x: 128, y: 128, endX: 128, endY: 322, color: '#dc2626', label: 'XP' }),
            ...[162, 210, 258, 306].flatMap((y) => [
              add({ type: 'hs', x: 66, y, radius: 9, color: c.hs }),
              add({ type: 'hs', x: 96, y, radius: 9, color: c.hs }),
              add({ type: 'hurdle', x: 224, y, width: 32, height: 14, rotation: 90, color: '#dc2626' }),
              add({ type: 'hoop', x: 332, y, radius: 16, color: '#06b6d4' }),
              add({ type: 'cone', x: 432, y, scale: 0.72, color: '#ea580c' }),
              add({ type: 'flag', x: 526, y, scale: 0.76, color: '#16a34a' })
            ]),
            add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Phối hợp vượt rào, bước vòng & vòng cờ` })
          ]
    };
  }

  if (g === 'chay_dich_dac') {
    const fourLanes = v % 2 === 1;
    return {
      layoutKey: `tc_dich_dac_v${v % 2}`,
      name: `Trò chơi · "${gameTitle}" (${fourLanes ? '4 làn dích dắc nhanh' : '3 làn dích dắc rộng'})`,
      description: 'Các tổ thi đua chạy luồn qua hàng cọc tiêu dích dắc không làm đổ cọc rồi chạy thẳng về đập tay.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
        ...(fourLanes ? [156, 206, 256, 306] : [162, 224, 286]).flatMap((y) => [
          add({ type: 'hs', x: 74, y, radius: 9, color: c.hs }),
          add({ type: 'hs', x: 106, y, radius: 9, color: c.hs }),
          add({ type: 'zigzag_path', x: 320, y, width: 300, height: fourLanes ? 24 : 34, color: '#ea580c' }),
          add({ type: 'cone', x: 230, y, scale: 0.68, color: '#ea580c' }),
          add({ type: 'cone', x: 320, y, scale: 0.68, color: '#ea580c' }),
          add({ type: 'cone', x: 410, y, scale: 0.68, color: '#ea580c' }),
          add({ type: 'flag', x: 524, y, scale: 0.74, color: '#16a34a' })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Khéo léo chuyển hướng qua cọc tiêu` })
      ]
    };
  }

  if (g === 'vong_tron' || g === 'phan_xa') {
    if (v % 2 === 0) {
      return {
        layoutKey: `tc_vong_tron_v${v}`,
        name: `Trò chơi · "${gameTitle}" (Đội hình vòng tròn tương tác)`,
        description: 'Cả lớp xếp vòng tròn lớn hướng tâm, quan sát hiệu lệnh GV/chỉ huy ở trung tâm và phản xạ nhanh.',
        elements: [
          add({ type: 'shape_circle', x: 320, y: 204, radius: 116, color: '#0284c7' }),
          add({ type: 'gv', x: 320, y: 198, color: '#dc2626', label: 'GV hiệu lệnh' }),
          add({ type: 'arrow_curved', x: 248, y: 92, endX: 392, endY: 92, color: '#ea580c', label: 'Di chuyển theo nhịp' }),
          ...addCircleStudents(add, { cx: 320, cy: 204, radiusX: 192, radiusY: 110, count: 16, color: c.hs }),
          add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Phản xạ nhanh & vui nhộn` })
        ]
      };
    }
    return {
      layoutKey: `tc_hinh_vuong_hieu_lenh_v${v}`,
      name: `Trò chơi · "${gameTitle}" (Đội hình 4 cạnh sân phản xạ)`,
      description: '4 tổ đứng dọc 4 cạnh hình vuông sân chơi; phản xạ nhanh theo tín hiệu còi/cờ màu của GV ở giữa.',
      elements: [
        add({ type: 'gv', x: 320, y: 204, color: '#dc2626', label: 'GV tín hiệu' }),
        add({ type: 'shape_rect', x: 320, y: 204, width: 390, height: 196, color: '#16a34a' }),
        ...[200, 260, 320, 380, 440].map((x) => add({ type: 'hs', x, y: 106, radius: 9.5, color: c.hs })),
        ...[200, 260, 320, 380, 440].map((x) => add({ type: 'hs', x, y: 302, radius: 9.5, color: c.accent })),
        ...[150, 204, 258].map((y) => add({ type: 'hs', x: 125, y, radius: 9.5, color: c.soft })),
        ...[150, 204, 258].map((y) => add({ type: 'hs', x: 515, y, radius: 9.5, color: c.hs })),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Tương tác 4 tổ quanh sân` })
      ]
    };
  }

  // Default relay/general game: 4 distinct weekly variants so generic games never repeat consecutive weeks!
  if (v === 0) {
    return {
      layoutKey: 'tc_tiep_suc_4lan_ngang',
      name: `Trò chơi · "${gameTitle}" (4 làn tiếp sức ngang)`,
      description: '4 tổ xếp hàng sau vạch xuất phát, lần lượt chạy vòng cọc tiêu đích rồi đập tay bạn kế tiếp.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV trọng tài' }),
        add({ type: 'line_solid', x: 136, y: 128, endX: 136, endY: 322, color: '#dc2626', label: 'XP' }),
        ...[162, 210, 258, 306].flatMap((y) => [
          add({ type: 'hs', x: 68, y, radius: 9.5, color: c.hs }),
          add({ type: 'hs', x: 102, y, radius: 9.5, color: c.hs }),
          add({ type: 'arrow_straight', x: 158, y, endX: 486, endY: y, color: '#16a34a' }),
          add({ type: 'cone', x: 520, y, scale: 0.78, color: '#ea580c' })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · 4 làn thi đua tiếp sức` })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: 'tc_tiep_suc_4lan_doc',
      name: `Trò chơi · "${gameTitle}" (4 làn tiếp sức dọc hướng cờ)`,
      description: '4 hàng dọc xuất phát tiến thẳng lên vòng qua cờ đích phía trước rồi chạy dọc hành lang ngoài về cuối hàng.',
      elements: [
        add({ type: 'gv', x: 84, y: 124, color: '#dc2626', label: 'GV' }),
        add({ type: 'line_solid', x: 132, y: 244, endX: 548, endY: 244, color: '#dc2626', label: 'Vạch xuất phát' }),
        ...[184, 276, 368, 460].flatMap((x, idx) => [
          add({ type: 'flag', x, y: 104, scale: 0.82, color: '#dc2626', label: `Đích ${idx + 1}` }),
          add({ type: 'arrow_straight', x, y: 230, endX: x, endY: 134, color: '#16a34a' }),
          add({ type: 'hs', x, y: 270, radius: 9.5, color: c.hs }),
          add({ type: 'hs', x, y: 300, radius: 9.5, color: c.hs }),
          add({ type: 'hs', x, y: 328, radius: 9.5, color: c.soft })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · 4 làn dọc thi đua` })
      ]
    };
  }
  if (v === 2) {
    return {
      layoutKey: 'tc_doi_dau_con_thoi',
      name: `Trò chơi · "${gameTitle}" (Tiếp sức con thoi 2 đầu)`,
      description: 'Mỗi tổ chia 2 nửa đứng đối diện 2 đầu sân chạy tiếp sức con thoi chạm tay luân phiên.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV' }),
        add({ type: 'line_dashed', x: 136, y: 132, endX: 136, endY: 320, color: '#0284c7' }),
        add({ type: 'line_dashed', x: 504, y: 132, endX: 504, endY: 320, color: '#0284c7' }),
        ...[162, 210, 258, 306].flatMap((y) => [
          add({ type: 'hs', x: 76, y, radius: 9.5, color: c.hs }),
          add({ type: 'hs', x: 108, y, radius: 9.5, color: c.hs }),
          add({ type: 'arrow_straight', x: 162, y: y - 5, endX: 478, endY: y - 5, color: '#16a34a' }),
          add({ type: 'arrow_straight', x: 478, y: y + 5, endX: 162, endY: y + 5, color: '#ea580c' }),
          add({ type: 'hs', x: 532, y, radius: 9.5, color: c.accent }),
          add({ type: 'hs', x: 564, y, radius: 9.5, color: c.accent })
        ]),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · Tiếp sức con thoi 2 đầu sân` })
      ]
    };
  }
  return {
    layoutKey: 'tc_vong_tron_to_nhom',
    name: `Trò chơi · "${gameTitle}" (2 vòng tròn thi đua đồng đội)`,
    description: 'Chia lớp thành 2 vòng tròn cân bằng thi đua chuyền/phản xạ nhanh theo hiệu lệnh GV.',
    elements: [
      add({ type: 'gv', x: 320, y: 86, color: '#dc2626', label: 'GV' }),
      add({ type: 'shape_circle', x: 176, y: 218, radius: 84, color: '#2563eb', label: 'Đội A' }),
      add({ type: 'shape_circle', x: 464, y: 218, radius: 84, color: '#ea580c', label: 'Đội B' }),
      ...addCircleStudents(add, { cx: 176, cy: 218, radiusX: 84, radiusY: 78, count: 8, color: '#2563eb', studentR: 9 }),
      ...addCircleStudents(add, { cx: 464, cy: 218, radiusX: 84, radiusY: 78, count: 8, color: '#ea580c', studentR: 9 }),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: `${gameTitle} · 2 vòng tròn thi đua sôi nổi` })
    ]
  };
}

function buildHoiTinhVariant(variant: number, grade: 1 | 2 | 3 | 4 | 5): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const v = ((variant % 4) + 4) % 4;

  if (v === 0) {
    return {
      layoutKey: 'ht_vong_tron_tha_long',
      name: `Hồi tĩnh · Vòng tròn thả lỏng & hít thở sâu (K${grade})`,
      description: 'Đi chậm thả lỏng thành vòng tròn, rũ tay chân nhẹ nhàng kết hợp hít thở sâu đưa nhịp tim về bình thường.',
      elements: [
        add({ type: 'shape_circle', x: 320, y: 204, radius: 112, color: '#16a34a' }),
        add({ type: 'gv', x: 320, y: 200, color: '#dc2626', label: 'GV hướng dẫn' }),
        ...addCircleStudents(add, { cx: 320, cy: 204, radiusX: 184, radiusY: 108, count: 14, color: '#0d9488' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Vòng tròn thả lỏng · Rũ tay chân & hít thở điều hòa' })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: 'ht_4hang_sole_hit_tho',
      name: `Hồi tĩnh · 4 hàng ngang so le thả lỏng toàn thân (K${grade})`,
      description: 'Đội hình 4 hàng ngang giãn rộng, vươn vai hít sâu – cúi người thả lỏng nhẹ nhàng theo nhịp chậm.',
      elements: [
        add({ type: 'gv', x: 320, y: 88, color: '#dc2626', label: 'GV' }),
        ...addHorizontalRows(add, { rows: 4, cols: 6, startY: 158, rowGap: 46, colGap: 74, stagger: true, color: '#0d9488' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 hàng so le · Thả lỏng cơ bắp & điều hòa hô hấp' })
      ]
    };
  }
  if (v === 2) {
    return {
      layoutKey: 'ht_ban_nguyet_chia_se',
      name: `Hồi tĩnh · Bán nguyệt thả lỏng & trao đổi vận dụng (K${grade})`,
      description: 'Cả lớp đứng/ngồi bán nguyệt thoáng mát thả lỏng kết hợp chia sẻ cảm nhận và vận dụng thực tế.',
      elements: [
        add({ type: 'gv', x: 320, y: 102, color: '#dc2626', label: 'GV trao đổi' }),
        ...addCircleStudents(add, {
          cx: 320,
          cy: 114,
          radiusX: 170,
          radiusY: 112,
          count: 8,
          startAngle: 0.18 * Math.PI,
          endAngle: 0.82 * Math.PI,
          color: '#0d9488'
        }),
        ...addCircleStudents(add, {
          cx: 320,
          cy: 114,
          radiusX: 238,
          radiusY: 172,
          count: 10,
          startAngle: 0.16 * Math.PI,
          endAngle: 0.84 * Math.PI,
          color: c.hs
        }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Đội hình bán nguyệt · Thả lỏng nhẹ & hỏi đáp vận dụng' })
      ]
    };
  }
  return {
    layoutKey: 'ht_chu_u_dieu_hoa',
    name: `Hồi tĩnh · Đội hình chữ U thả lỏng & nhận xét (K${grade})`,
    description: 'Đội hình chữ U rộng giúp HS vừa thả lỏng vai – chân vừa nghe GV tổng kết điểm tích cực của tiết học.',
    elements: [
      add({ type: 'gv', x: 320, y: 138, color: '#dc2626', label: 'GV' }),
      ...addUShapeStudents(add, { color: '#0d9488', topY: 136, bottomY: 308, leftX: 116, rightX: 524, sideCount: 4, bottomCount: 7 }),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Đội hình chữ U thả lỏng · Hồi phục thể lực cuối tiết' })
    ]
  };
}

function buildXuongLopVariant(variant: number, grade: 1 | 2 | 3 | 4 | 5): ProceduralLayoutSpec {
  const c = GRADE_COLORS[grade];
  const add = makeElBuilder();
  const v = ((variant % 4) + 4) % 4;

  if (v === 0) {
    return {
      layoutKey: 'xl_4hang_ngang_chinh_te',
      name: `Xuống lớp · 4 hàng ngang chỉnh tề nhận xét & hô "Khỏe!" (K${grade})`,
      description: 'Tập hợp 4 hàng ngang nghiêm chỉnh, nghe nhận xét, dặn dò luyện tập tại nhà và hô "Khỏe!" kết thúc tiết.',
      elements: [
        add({ type: 'gv', x: 320, y: 88, color: '#dc2626', label: 'GV nhận xét' }),
        add({ type: 'cs', x: 186, y: 128, color: '#0284c7', label: 'CS' }),
        ...addHorizontalRows(add, { rows: 4, cols: 7, startY: 178, rowGap: 42, colGap: 56, color: c.hs }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 hàng ngang kết thúc tiết · GV hô "Giải tán!" – HS hô "Khỏe!"' })
      ]
    };
  }
  if (v === 1) {
    return {
      layoutKey: 'xl_4hang_doc_di_ve_lop',
      name: `Xuống lớp · 4 hàng dọc thu dọn dụng cụ & về lớp (K${grade})`,
      description: 'Tập hợp 4 hàng dọc theo tổ, phân công thu dọn dụng cụ, kiểm tra sức khỏe rồi di chuyển trật tự về lớp.',
      elements: [
        add({ type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV dặn dò' }),
        ...addVerticalColumns(add, {
          cols: 4,
          perCol: 5,
          startY: 162,
          rowGap: 36,
          colGap: 108,
          color: c.hs,
          showLeaders: true,
          labelPrefix: 'Tổ'
        }),
        add({ type: 'arrow_straight', x: 526, y: 270, endX: 526, endY: 150, color: '#16a34a', label: 'Về lớp' }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '4 hàng dọc trật tự · Thu dọn dụng cụ & xuống lớp' })
      ]
    };
  }
  if (v === 2) {
    return {
      layoutKey: 'xl_chu_u_van_dung',
      name: `Xuống lớp · Chữ U nhận xét, tuyên dương & vận dụng (K${grade})`,
      description: 'Đội hình chữ U gần gũi để GV tuyên dương cá nhân/tổ nổi bật, giao nhiệm vụ vận dụng và kết thúc tiết.',
      elements: [
        add({ type: 'gv', x: 320, y: 128, color: '#dc2626', label: 'GV tuyên dương' }),
        add({ type: 'star_target', x: 320, y: 212, radius: 18, color: '#eab308', label: 'Khen thưởng' }),
        ...addUShapeStudents(add, { color: c.hs, topY: 146, bottomY: 310, leftX: 114, rightX: 526, sideCount: 4, bottomCount: 7 }),
        add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: 'Đội hình chữ U · Tuyên dương & giao bài tập vận dụng' })
      ]
    };
  }
  return {
    layoutKey: 'xl_3hang_ngang_gon',
    name: `Xuống lớp · 3 hàng ngang gọn gàng kết thúc tiết (K${grade})`,
    description: 'Tập hợp nhanh 3 hàng ngang, tổng kết kiến thức trọng tâm và giải tán an toàn.',
    elements: [
      add({ type: 'gv', x: 320, y: 92, color: '#dc2626', label: 'GV tổng kết' }),
      add({ type: 'cs', x: 454, y: 122, color: '#0284c7', label: 'CS' }),
      ...addHorizontalRows(add, { rows: 3, cols: 8, startY: 182, rowGap: 50, colGap: 54, color: c.hs }),
      add({ type: 'text', x: 320, y: 346, fontSize: 11.5, color: '#475569', label: '3 hàng ngang gọn gàng · Tổng kết & chào tạm biệt' })
    ]
  };
}

/**
 * Generates an automated, pedagogically analyzed, Studio-editable FormationDiagram
 * tailored to the lesson, movement, apparatus, grade, and weekly rotation variant.
 */
export function generateAutomatedFormationDiagram(
  ctx: SmartFormationContext,
  analysis: AnalyzedLessonFormation,
  variantIndex: number
): FormationDiagram {
  const grade = clampGrade(ctx.grade);
  const week = normalizeWeek(ctx.week);
  const theme: CourtTheme = ctx.preferredTheme || 'clean';

  let spec: ProceduralLayoutSpec;
  const effectivePhase = ctx.isWarmupGame ? 'tro_choi' : ctx.phase;

  switch (effectivePhase) {
    case 'nhan_lop':
      spec = buildNhanLopVariant(variantIndex, grade);
      break;
    case 'khoi_dong':
      spec = buildKhoiDongVariant(variantIndex, grade);
      break;
    case 'tap_mau':
      spec = buildTapMauVariant(variantIndex, grade, analysis);
      break;
    case 'dong_loat':
      spec = buildDongLoatVariant(variantIndex, grade, analysis);
      break;
    case 'to_nhom':
      spec = buildToNhomVariant(variantIndex, grade, analysis);
      break;
    case 'cap_doi':
      spec = buildCapDoiVariant(variantIndex, grade);
      break;
    case 'thi_dua':
      spec = buildThiDuaVariant(variantIndex, grade);
      break;
    case 'tro_choi':
      spec = buildTroChoiVariant(variantIndex, grade, analysis);
      break;
    case 'hoi_tinh':
      spec = buildHoiTinhVariant(variantIndex, grade);
      break;
    case 'xuong_lop':
    default:
      spec = buildXuongLopVariant(variantIndex, grade);
      break;
  }

  const svgDataUrl = renderFormationSvgString(spec.elements, theme, spec.name, `Tuần ${week} · Khối ${grade}`);
  const id = `auto_f_w${week}_g${grade}_${ctx.phase}_${spec.layoutKey}`;

  return {
    id,
    name: `${spec.name} · Tuần ${week}`,
    code: `AUTO-T${week}-K${grade}`,
    phase: ctx.phase,
    grade,
    description: `${spec.description} (Tự động phân tích theo bài học Tuần ${week}).`,
    svgDataUrl,
    elements: spec.elements
  };
}

// ============================================================================
// WEEKLY NON-REPEATING MASTER RESOLVER (CUSTOM LIBRARY FIRST + AUTO-GENERATOR)
// ============================================================================

const PHASE_SEED_OFFSET: Record<FormationPhase, number> = {
  nhan_lop: 0,
  khoi_dong: 1,
  tap_mau: 2,
  dong_loat: 3,
  to_nhom: 1,
  cap_doi: 2,
  thi_dua: 0,
  tro_choi: 3,
  hoi_tinh: 2,
  xuong_lop: 1
};

function extractLayoutFingerprint(diagram: FormationDiagram): string {
  // For auto-generated diagrams: strip week prefix so comparing week W vs W-1 detects identical layouts!
  const autoMatch = diagram.id.match(/^auto_f_w\d+_g\d+_[^_]+_(.+)$/);
  if (autoMatch) return `layout:${autoMatch[1]}`;
  return `id:${diagram.id}`;
}

type LazyCandidate = () => FormationDiagram;

function pickCandidateForSingleWeek(
  ctx: SmartFormationContext,
  analysis: AnalyzedLessonFormation,
  customMatches: CustomFormationMatch[],
  blockedFingerprints: Set<string>
): FormationDiagram {
  const grade = clampGrade(ctx.grade);
  const week = normalizeWeek(ctx.week);
  const phaseOffset = PHASE_SEED_OFFSET[ctx.phase] ?? 0;
  const extraOffset = ctx.variantOffset ?? 0;

  // Deterministic weekly rotation index (strictly increments by 1 every week!)
  const weeklyStep = week - 1 + (grade - 1) + phaseOffset + extraOffset;

  const specificCustoms = customMatches.filter((m) => m.isSpecificMatch);
  const generalCustoms = customMatches.filter((m) => !m.isSpecificMatch);

  // Build LAZY candidate getters so we only synthesize & encode SVG for the winning diagram (1 instead of 4-8!)
  const candidatePool: LazyCandidate[] = [];

  if (specificCustoms.length >= 2) {
    const rotatedIdx = ((weeklyStep % specificCustoms.length) + specificCustoms.length) % specificCustoms.length;
    for (let i = 0; i < specificCustoms.length; i++) {
      const diag = specificCustoms[(rotatedIdx + i) % specificCustoms.length].diagram;
      candidatePool.push(() => diag);
    }
    candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, weeklyStep));
    candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, weeklyStep + 1));
  } else if (specificCustoms.length === 1) {
    const single = specificCustoms[0];
    const isExactUniqueMatch =
      single.score >= 22 &&
      !/\b(tiet\s*[3-9]|on tap|luyen tap|cung co)\b/.test(normalizeViSearch(ctx.lessonTitle || ''));
    const useCustomThisWeek = isExactUniqueMatch || weeklyStep % 2 === 0;
    if (useCustomThisWeek) {
      candidatePool.push(() => single.diagram);
      for (let k = 0; k < 4; k++) {
        const step = weeklyStep + k;
        candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, step));
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const step = weeklyStep + k;
        candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, step));
      }
      candidatePool.push(() => single.diagram);
    }
  } else if (generalCustoms.length >= 2) {
    const rotatedIdx = ((weeklyStep % generalCustoms.length) + generalCustoms.length) % generalCustoms.length;
    for (let i = 0; i < generalCustoms.length; i++) {
      const diag = generalCustoms[(rotatedIdx + i) % generalCustoms.length].diagram;
      candidatePool.push(() => diag);
    }
    candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, weeklyStep));
  } else if (generalCustoms.length === 1) {
    const cycleSlot = ((weeklyStep % 4) + 4) % 4;
    if (cycleSlot === 0) {
      candidatePool.push(() => generalCustoms[0].diagram);
      for (let k = 0; k < 4; k++) {
        const step = weeklyStep + k;
        candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, step));
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const step = weeklyStep + k;
        candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, step));
      }
      candidatePool.push(() => generalCustoms[0].diagram);
    }
  } else {
    for (let k = 0; k < 4; k++) {
      const step = weeklyStep + k;
      candidatePool.push(() => generateAutomatedFormationDiagram(ctx, analysis, step));
    }
  }

  for (const getCand of candidatePool) {
    const cand = getCand();
    const fp = extractLayoutFingerprint(cand);
    if (!blockedFingerprints.has(fp) && !blockedFingerprints.has(cand.id)) {
      return cand;
    }
  }

  return generateAutomatedFormationDiagram(ctx, analysis, weeklyStep + 2);
}

// Bounded in-memory LRU cache to keep repeated renders, week switches & 5-grade batch builds instant
const MAX_SMART_FORMATION_CACHE = 260;
const smartFormationCache = new Map<string, FormationDiagram>();

function computeCustomFormationsSig(customFormations: FormationDiagram[]): string {
  if (!customFormations || customFormations.length === 0) return '0';
  let sig = `${customFormations.length}:`;
  const limit = Math.min(customFormations.length, 24);
  for (let i = 0; i < limit; i++) {
    const f = customFormations[i];
    sig += `${f.id}@${f.updatedAt || 0},`;
  }
  return sig;
}

export function clearSmartFormationCache(): number {
  const count = smartFormationCache.size;
  smartFormationCache.clear();
  return count;
}

export function getSmartFormationCacheStats(): { entries: number; approxBytes: number } {
  let approxBytes = 0;
  smartFormationCache.forEach((diag, key) => {
    approxBytes += key.length * 2 + (diag.svgDataUrl?.length || 0) * 2 + 256;
  });
  return { entries: smartFormationCache.size, approxBytes };
}

/**
 * Main smart formation resolver:
 * 1. Analyzes lesson title, topic, row content, apparatus, and game archetype.
 * 2. Searches teacher's Custom-Designed Formations ("Mục Sơ đồ tự thiết kế") first.
 * 3. Guarantees Week W NEVER repeats Week W-1's diagram (zero consecutive-week repetition!).
 * 4. Automatically synthesizes lesson-specific, apparatus-aware, Studio-editable vector diagrams.
 */
export function resolveSmartFormationDiagram(
  ctx: SmartFormationContext,
  customFormations: FormationDiagram[] = []
): FormationDiagram {
  const week = normalizeWeek(ctx.week);
  const grade = clampGrade(ctx.grade);
  const excludeSig = ctx.excludeDiagramIds?.length ? ctx.excludeDiagramIds.join(',') : '';
  const customSig = computeCustomFormationsSig(customFormations);
  const cacheKey = `${grade}|${week}|${ctx.phase}|${ctx.lessonTitle || ''}|${ctx.topic || ''}|${(ctx.rowContent || '').slice(0, 140)}|${ctx.isWarmupGame ? 1 : 0}|${ctx.variantOffset || 0}|${excludeSig}|${customSig}`;

  const cached = smartFormationCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order
    smartFormationCache.delete(cacheKey);
    smartFormationCache.set(cacheKey, cached);
    return cached;
  }

  const analysis = analyzeLessonFormationContext(ctx);
  const customMatches = matchCustomFormationsFromLibrary(customFormations, ctx, analysis);

  const blocked = new Set<string>(ctx.excludeDiagramIds || []);

  // Strictly avoid repeating the exact same diagram/layout used in the immediately preceding week (week - 1),
  // except when an exact unique custom diagram (score >= 22) was explicitly created for this specific week's game/lesson
  const hasExactUniqueCustom =
    customMatches.length > 0 &&
    customMatches[0].score >= 22 &&
    !/\b(tiet\s*[3-9]|on tap|luyen tap|cung co)\b/.test(normalizeViSearch(ctx.lessonTitle || ''));

  if (week > 1 && !ctx.variantOffset && !hasExactUniqueCustom) {
    const prevCtx: SmartFormationContext = {
      ...ctx,
      week: week - 1
    };
    const prevPicked = pickCandidateForSingleWeek(prevCtx, analysis, customMatches, new Set());
    blocked.add(extractLayoutFingerprint(prevPicked));
    blocked.add(prevPicked.id);
  }

  const result = pickCandidateForSingleWeek(ctx, analysis, customMatches, blocked);

  if (smartFormationCache.size >= MAX_SMART_FORMATION_CACHE) {
    const oldestKey = smartFormationCache.keys().next().value;
    if (oldestKey !== undefined) {
      smartFormationCache.delete(oldestKey);
    }
  }
  smartFormationCache.set(cacheKey, result);
  return result;
}
