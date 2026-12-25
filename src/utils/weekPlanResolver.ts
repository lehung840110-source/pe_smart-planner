import {
  GradeLevel,
  LessonRow,
  PpctItem,
  SchoolSettings,
  SgkImageItem,
  WeeklyMasterScheduleRow
} from '../types/gdtc';
import { MasterPlanItem, masterPlansTuan8, normalizeMasterPlan } from '../data/masterTemplateTuan8';
import { masterPlansTuan9 } from '../data/masterTemplateTuan9';
import {
  applyOfficialIntegrationsToLessonRows,
  buildMasterPlanIntegrationsFromAddress,
  hasActivityIntegrationMarkers,
  hasExplicitOfficialIntegration,
  hasStaleFallbackIntegrationMarkers
} from '../data/integrationAddressesData';
import {
  WeeklyIntegrationThemes,
  defaultWeek9Schedule,
  getDefaultWeeklySchedule,
  getGradePpctInfo,
  getResolvedDatesForWeek,
  getWeekDateInfo,
  getWeeklyIntegrationThemes,
  stripLocationFromApprovalDate
} from './academicCalendar';
import {
  loadGlobalScheduleMergeTemplate,
  normalizeScheduleRowsForWeek
} from './weeklyScheduleMerge';
import { getPpctPeriodItem, getStoredPpctData } from '../data/defaultPpctData';
import {
  applyGradeDistinctFormationsToRows,
  compactOverlongKnowledgeRow,
  createBalanced7LessonRows,
  ensureWeeklyFitnessRowInRows,
  isFitnessRowContent,
  isInvalidColumn1AttachmentForRow,
  normalizeLessonRowsForCompactStandard,
  resolveLessonSlotAssets,
  sanitizePlanRowsVanDung,
  sanitizeRowColumn1Media,
  sanitizeVanDungRow,
  stripFabricatedGameRows
} from './planAutoMatcher';
import { enforceStrict3ColumnSeparation } from './columnSeparationSanitizer';
import { buildLessonStrategy6C } from './movementCompetencyAnalyzer';
import { cleanLessonTitleForHeader, getCurriculumRule } from './curriculumAuditSync';
import { PlanVersionStore, getPreferredVersionForPlan } from './planVersionHistory';
import { getFormationDiagramForPhaseAndGrade } from '../data/formationDiagrams';
import { hasInlineMedia } from './inlineImageHelper';
import {
  detectLessonContextDomain,
  isCalisthenicsMovementLesson,
  isCrossTopicKnowledgeContaminated
} from './keywordImageMatcher';

export interface ResolvedWeekBundle {
  plans: MasterPlanItem[];
  dateRange: string;
  approvalDate: string;
  scheduleRows: WeeklyMasterScheduleRow[];
  themes: WeeklyIntegrationThemes | null;
}

export interface WeekPlanResolverContext {
  week: number;
  planVersionStore: PlanVersionStore;
  allMasterPlans?: Record<string, MasterPlanItem>;
  images: SgkImageItem[];
  schoolSettings: SchoolSettings;
  ppctList?: PpctItem[];
  scheduleRows?: WeeklyMasterScheduleRow[];
  dateRange?: string;
  approvalDate?: string;
  themes?: WeeklyIntegrationThemes | null;
}

function getFallbackDatesForWeek(targetW: number): { dateRange: string; approvalDate: string } {
  return getResolvedDatesForWeek(targetW);
}

function getFallbackScheduleForWeek(targetW: number): WeeklyMasterScheduleRow[] {
  const globalTpl = loadGlobalScheduleMergeTemplate();
  let resolvedSchedule: WeeklyMasterScheduleRow[] = normalizeScheduleRowsForWeek(
    targetW,
    targetW === 9 ? defaultWeek9Schedule : getDefaultWeeklySchedule(targetW),
    globalTpl
  );
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const savedSchedule = localStorage.getItem(`gdtc_schedule_w${targetW}`);
      if (savedSchedule) {
        const parsed = JSON.parse(savedSchedule);
        if (Array.isArray(parsed) && parsed.length > 0) {
          resolvedSchedule = normalizeScheduleRowsForWeek(targetW, parsed, globalTpl);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return resolvedSchedule;
}

function getFallbackThemesForWeek(targetW: number): WeeklyIntegrationThemes | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const savedThemes = localStorage.getItem(`gdtc_themes_w${targetW}`);
      if (savedThemes) return JSON.parse(savedThemes);
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function buildBaselinePlanForSlot(
  g: GradeLevel,
  pNum: number,
  fallbackKey: string,
  ctx: WeekPlanResolverContext
): MasterPlanItem {
  const targetWeek = ctx.week;
  const fallbackDates = getFallbackDatesForWeek(targetWeek);
  const targetSchedule = ctx.scheduleRows ?? getFallbackScheduleForWeek(targetWeek);
  const targetDateRange = ctx.dateRange ?? fallbackDates.dateRange;
  const targetApprovalDate = ctx.approvalDate ?? fallbackDates.approvalDate;
  const ppctList = ctx.ppctList ?? getStoredPpctData();
  const images = ctx.images || [];
  const localSettings = ctx.schoolSettings;

  const key = `k${g}_t${pNum}`;
  const ppct = getGradePpctInfo(g, targetWeek);
  const ppctPeriod = getPpctPeriodItem(g, pNum, ppctList);
  const rule = getCurriculumRule(g, pNum, targetWeek);

  const timetableMatch = targetSchedule.find((r) => r.grade === g && r.ppct === pNum);
  const resolvedTitle =
    timetableMatch?.lessonTitle ||
    ppctPeriod?.lessonTitle ||
    rule.cleanTitle ||
    ppct.defaultTitle;
  const resolvedTopic = ppctPeriod?.topic || rule.topic || ppct.defaultTopic;

  let base: MasterPlanItem;
  if (targetWeek === 9 && masterPlansTuan9[key]) {
    base = masterPlansTuan9[key];
  } else if (masterPlansTuan8[fallbackKey]) {
    base = masterPlansTuan8[fallbackKey];
  } else {
    base = masterPlansTuan8.k1_t15;
  }

  const normalized = normalizeMasterPlan(base);
  const cleanBaseTitle = cleanLessonTitleForHeader(base.title || '').toLowerCase();
  const cleanResolvedTitle = cleanLessonTitleForHeader(resolvedTitle).toLowerCase();
  const resolvedCorpusLower = `${cleanResolvedTitle} ${(resolvedTopic || '').toLowerCase()}`;
  const isAssessmentResolved = /kiểm tra|đánh giá|tổng kết|sơ kết|xếp loại|tiêu chuẩn rèn luyện|giới thiệu nội dung chương trình|nội dung chương trình môn học/i.test(cleanResolvedTitle);

  const hasLeakedTerm = (txt?: string): boolean => {
    const t = (txt || '').toLowerCase();
    if (!t) return false;
    if (t.includes('đi đều') && !resolvedCorpusLower.includes('đi đều')) return true;
    if (t.includes('vươn thở') && !resolvedCorpusLower.includes('vươn thở')) return true;
    if (t.includes('động tác phối hợp') && !resolvedCorpusLower.includes('phối hợp')) return true;
    if ((t.includes('vặn mình') || t.includes('bài thể dục phát triển chung')) && !resolvedCorpusLower.includes('vặn mình') && !resolvedCorpusLower.includes('bài thể dục') && !resolvedCorpusLower.includes('bài tập thể dục')) return true;
    if (/\bđộng tác chân,\s*vặn mình,\s*bụng\b/i.test(t) && !resolvedCorpusLower.includes('vặn mình')) return true;
    if (/\bgậy\b/i.test(t) && !resolvedCorpusLower.includes('gậy')) return true;
    if (/\bvòng\b/i.test(t) && !resolvedCorpusLower.includes('vòng')) return true;
    return false;
  };

  const fixRomanCasing = (s: string): string =>
    s
      .replace(/\b(học\s*k[ỳì])\s*ii\b/gi, '$1 II')
      .replace(/\b(học\s*k[ỳì])\s*i\b/gi, '$1 I')
      .replace(/\b(chủ\s*đề)\s*(iv|iii|ii|i)\b/gi, (_, p1, p2) => `${p1} ${p2.toUpperCase()}`);

  const expectedResolvedDomain = detectLessonContextDomain(resolvedTitle, resolvedTopic);
  const baseKnowledgeRow = (normalized.rows || []).find((r) => {
    const cl = (r.content || '').toLowerCase();
    return cl.includes('2.1') || cl.includes('khám phá') || cl.includes('kiến thức mới');
  });
  const baseHasCrossTopicContamination = Boolean(
    baseKnowledgeRow && isCrossTopicKnowledgeContaminated(expectedResolvedDomain, baseKnowledgeRow.content || '')
  );

  const isMismatched =
    isAssessmentResolved ||
    baseHasCrossTopicContamination ||
    (cleanBaseTitle !== cleanResolvedTitle &&
      !cleanBaseTitle.includes(cleanResolvedTitle.slice(0, 10)) &&
      !cleanResolvedTitle.includes(cleanBaseTitle.slice(0, 10))) ||
    hasLeakedTerm(normalized.specialCompetencies?.healthCare) ||
    hasLeakedTerm(normalized.specialCompetencies?.basicMovement) ||
    hasLeakedTerm(normalized.specialCompetencies?.sportsCompetency) ||
    hasLeakedTerm(normalized.generalCompetencies?.autonomy) ||
    hasLeakedTerm(normalized.qualities?.diligence);

  const rawMLabel = fixRomanCasing((rule.movementName || resolvedTitle || '').trim());
  const cleanShortTitle = fixRomanCasing(
    cleanLessonTitleForHeader(resolvedTitle)
      .replace(/^Bài\s*\d+\s*:\s*/i, '')
      .replace(/\s*\(tiết\s*\d+[^)]*\)\s*$/i, '')
      .trim()
  );
  // Keep YCCĐ crisp: when movementName concatenates 3+ long sub-movements (>80 chars), use the concise lesson title
  const mLabel = rawMLabel.length > 80 && cleanShortTitle.length >= 6 ? cleanShortTitle : rawMLabel;
  let rawRows: LessonRow[];
  let specialComp = normalized.specialCompetencies;
  let generalComp = normalized.generalCompetencies;
  let qualitiesComp = normalized.qualities;

  if (isMismatched) {
    // Always regenerate from live PPCT + SGV whenever the template does not match (including Week 9 when PPCT diverges from masterPlansTuan9)
    rawRows = createBalanced7LessonRows(g, resolvedTitle, images, rule.warmupGame, rule.practiceGame, targetWeek, pNum, undefined, resolvedTopic);
      specialComp = {
        healthCare: `Biết chuẩn bị trang phục, giày tập, vệ sinh sân tập; gắn kết kiến thức an toàn và tự chăm sóc sức khỏe trước, trong và sau khi tập luyện nội dung ${mLabel}.`,
        basicMovement: `Tự tin thực hiện được ${mLabel} theo hướng dẫn ngắn gọn, trực quan; biết lựa chọn mức độ luyện tập phù hợp và xử lí tình huống đơn giản trong trò chơi vận động.`,
        sportsCompetency: `Biết quan sát tranh ảnh SGK, học liệu số/video hoặc động tác mẫu về ${mLabel}; biết tự điều chỉnh động tác và đóng góp nhận xét hỗ trợ bạn cùng tiến bộ.`,
        disabledStudents:
          rule.disabledStudentsSpecial ||
          'Giảm nhẹ các yêu cầu về năng lực đặc thù. Tuỳ tình hình của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập, giảm cường độ vận động, yêu cầu kỹ thuật động tác, thực hiện ở mức độ cơ bản. Giữ vệ sinh cá nhân và sân tập.'
      };
      generalComp = {
        autonomy: `Chủ động chuẩn bị SGK, trang phục, dụng cụ; tự tin thử sức ${mLabel} không sợ sai, tự lựa chọn nhịp tập vừa sức và tự điều chỉnh lỗi sai.`,
        collaboration:
          'Tích cực gắn kết, phối hợp cùng bạn trong tổ/nhóm và cặp đôi; chủ động đóng góp ý kiến, chia sẻ cách làm và cổ vũ nỗ lực của đồng đội.',
        problemSolving:
          'Biết quan sát, nhận xét tình huống vận động đơn giản; phát hiện lỗi sai thường gặp và lựa chọn cách tập luyện an toàn, hiệu quả cho bản thân.',
        disabledStudents:
          rule.disabledStudentsGeneral ||
          'Giảm nhẹ các yêu cầu về năng lực chung. Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.'
      };
      qualitiesComp = {
        diligence: `Tích cực, tự giác, mạnh dạn luyện tập ${mLabel} tối đa thời lượng vận động và duy trì thói quen rèn luyện thể chất hằng ngày.`,
        honesty:
          'Thực hiện đúng luật chơi, đúng hiệu lệnh; trung thực tự đánh giá tiến bộ của bản thân và công nhận, khen ngợi sự cố gắng của bạn.',
        responsibility:
          'Có trách nhiệm bảo đảm an toàn cho bản thân và bạn; đoàn kết, tôn trọng, gắn kết và sẵn sàng giúp đỡ bạn khi luyện tập.',
        disabledStudents: 'Giảm nhẹ các yêu cầu về phẩm chất, tham gia các hoạt động vui vẻ cùng bạn.'
      };
  } else {
    rawRows =
      normalized.rows && normalized.rows.length >= 5
        ? normalized.rows
        : createBalanced7LessonRows(g, resolvedTitle, images, rule.warmupGame, rule.practiceGame, targetWeek, pNum, undefined, resolvedTopic);
  }

  if (!specialComp?.disabledStudents || specialComp.disabledStudents.trim().length === 0) {
    specialComp = {
      ...specialComp,
      disabledStudents:
        rule.disabledStudentsSpecial ||
        'Giảm nhẹ các yêu cầu về năng lực đặc thù. Tuỳ tình hình của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập, giảm cường độ vận động, yêu cầu kỹ thuật động tác, thực hiện ở mức độ cơ bản. Giữ vệ sinh cá nhân và sân tập.'
    };
  }
  if (!generalComp?.disabledStudents || generalComp.disabledStudents.trim().length === 0) {
    generalComp = {
      ...generalComp,
      disabledStudents:
        rule.disabledStudentsGeneral ||
        'Giảm nhẹ các yêu cầu về năng lực chung. Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.'
    };
  }

  const slotAssets = resolveLessonSlotAssets(
    g,
    resolvedTitle,
    resolvedTopic,
    images,
    rule.warmupGame,
    rule.practiceGame,
    targetWeek,
    pNum
  );
  const cleanedRawRows = stripFabricatedGameRows(rawRows);
  const isGranularRaw = cleanedRawRows.length >= 9;

  const rows = cleanedRawRows.map((r, rIdx) => {
    const rLower = (r.content || '').toLowerCase();
    const isFitnessRow = isFitnessRowContent(rLower);
    if (isFitnessRow) {
      return r.userEditedMedia
        ? r
        : {
            ...r,
            contentImgUrl: undefined,
            contentImgTitle: undefined,
            contentImages: []
          };
    }
    const isCompete34 =
      !r.content.includes('3.5') &&
      !rLower.includes('trò chơi') &&
      (r.content.includes('3.4.') || rLower.includes('thi đua') || rLower.includes('trình diễn'));
    const isWarmupGame = r.content.includes('1.3') || (rLower.includes('trò chơi') && rLower.includes('khởi động'));
    const isKhoiDongChung = !isWarmupGame && (r.content.includes('1.2.') || (rLower.includes('khởi động') && !r.content.includes('1.1.')));
    const isMovement = r.content.includes('2.1') || rLower.includes('khám phá') || rLower.includes('kỹ thuật mới') || (!isGranularRaw && rIdx === 1);
    const isCooldownRow = (r.content.includes('4.1') || rLower.includes('hồi tĩnh')) && !r.content.includes('4.2') && !rLower.includes('câu hỏi vận dụng');
    const isVanDung = !isCooldownRow && (r.content.includes('4.2') || rLower.includes('vận dụng') || rLower.includes('4. hoạt động vận dụng'));
    const isPracticeGame =
      !isCompete34 &&
      !isVanDung &&
      !isCooldownRow &&
      (r.content.includes('3.5') ||
        (r.content.includes('3.4') && rLower.includes('trò chơi')) ||
        (rLower.includes('trò chơi') && rLower.includes('vận động')));
    const isPracticeSubRow = !isPracticeGame && !isVanDung && !isCooldownRow && (r.content.includes('3.1.') || r.content.includes('3.2.') || r.content.includes('3.3.') || r.content.includes('3.4.'));

    if (isKhoiDongChung) {
      if (
        slotAssets.khoiDongImg?.url &&
        (!r.contentImgUrl || isInvalidColumn1AttachmentForRow(r.content, r.contentImgUrl, r.contentImgTitle, g, resolvedTitle, false, resolvedTopic))
      ) {
        return {
          ...r,
          contentImgUrl: slotAssets.khoiDongImg.url,
          contentImgTitle: slotAssets.khoiDongImg.title,
          contentImages: [{ id: `kdc_${rIdx}`, url: slotAssets.khoiDongImg.url, title: slotAssets.khoiDongImg.title }]
        };
      }
      return sanitizeRowColumn1Media(r, g, resolvedTitle, resolvedTopic);
    }

    if (isWarmupGame) {
      const wName = (slotAssets.warmupGameName || rule.warmupGame || '').trim();
      if (!wName) {
        return sanitizeRowColumn1Media(r, g, resolvedTitle, resolvedTopic);
      }
      const gameImg = slotAssets.warmupGameImg;
      let contentText = r.content || '';
      if (!contentText.toLowerCase().includes(wName.toLowerCase())) {
        if (contentText.includes('1.3.')) {
          contentText = contentText.replace(/1\.3\..*$/m, `1.3. Trò chơi bổ trợ khởi động: "${wName}".`);
        } else {
          contentText = `${contentText}\n1.3. Trò chơi bổ trợ khởi động: "${wName}".`;
        }
      }
      let gvText = r.gv || '';
      let hsText = r.hs || '';
      gvText = gvText
        .replace(/trò chơi bổ trợ khởi động "[^"]*"/gi, `trò chơi bổ trợ khởi động "${wName}"`)
        .replace(/trò chơi khởi động "[^"]*"/gi, `trò chơi khởi động "${wName}"`);
      hsText = hsText
        .replace(/trò chơi khởi động "[^"]*"/gi, `trò chơi khởi động "${wName}"`)
        .replace(/trò chơi bổ trợ khởi động "[^"]*"/gi, `trò chơi bổ trợ khởi động "${wName}"`);
      return {
        ...r,
        content: contentText,
        gv: gvText,
        hs: hsText,
        contentImgUrl: gameImg.url || undefined,
        contentImgTitle: gameImg.title || undefined,
        contentImages: gameImg.url ? [{ id: `wg_${rIdx}`, url: gameImg.url, title: gameImg.title }] : []
      };
    }

    if (isMovement && !isAssessmentResolved) {
      const compactedMovRow = compactOverlongKnowledgeRow(r);
      const acc = slotAssets.movementDetails;
      const currentUrl = compactedMovRow.contentImgUrl || '';
      const mediaCorpus = [
        currentUrl,
        compactedMovRow.contentImgTitle || '',
        ...(compactedMovRow.contentImages || []).map((i) => `${i.url || ''} ${i.title || ''}`)
      ]
        .join(' ')
        .toLowerCase();
      const cLower = (compactedMovRow.content || '').toLowerCase();
      const tLower = resolvedTitle.toLowerCase();

      const isBtdLesson = isCalisthenicsMovementLesson(resolvedTitle, resolvedTopic);
      const isWrongImage =
        !currentUrl ||
        isInvalidColumn1AttachmentForRow(compactedMovRow.content, currentUrl, compactedMovRow.contentImgTitle, g, resolvedTitle, false, resolvedTopic) ||
        isMismatched ||
        (isBtdLesson && g === 5 && (tLower.includes('bụng') || cLower.includes('bụng')) && !mediaCorpus.includes('bụng') && !mediaCorpus.includes('bung')) ||
        (isBtdLesson && g === 5 && (tLower.includes('vặn mình') || cLower.includes('vặn mình')) && !mediaCorpus.includes('vặn mình') && !mediaCorpus.includes('van_minh')) ||
        (isBtdLesson && g === 5 && (tLower.includes('toàn thân') || cLower.includes('toàn thân')) && !mediaCorpus.includes('toàn thân') && !mediaCorpus.includes('toan_than')) ||
        (isBtdLesson && g === 5 && (tLower.includes('chân') || cLower.includes('chân')) && !mediaCorpus.includes('chân') && !mediaCorpus.includes('chan')) ||
        (isBtdLesson && g === 1 && (tLower.includes('bụng') || cLower.includes('bụng')) && !mediaCorpus.includes('bụng') && !mediaCorpus.includes('bung')) ||
        (isBtdLesson && g === 1 && (tLower.includes('chân') || cLower.includes('chân')) && !mediaCorpus.includes('chân') && !mediaCorpus.includes('chan')) ||
        (isBtdLesson && (tLower.includes('phối hợp') || cLower.includes('phối hợp')) && !mediaCorpus.includes('phối hợp') && !mediaCorpus.includes('phoi_hop'));

      if (isWrongImage) {
        if (acc.imgUrl) {
          return {
            ...compactedMovRow,
            contentImgUrl: acc.imgUrl,
            contentImgTitle: acc.imgTitle,
            contentImages:
              acc.allImages && acc.allImages.length > 0
                ? acc.allImages
                : [{ id: `mv_${rIdx}`, url: acc.imgUrl, title: acc.imgTitle }]
          };
        }
        return {
          ...compactedMovRow,
          contentImgUrl: undefined,
          contentImgTitle: acc.imgTitle || undefined,
          contentImages: []
        };
      }
      return sanitizeRowColumn1Media(compactedMovRow, g, resolvedTitle, resolvedTopic);
    }

    if (isPracticeSubRow) {
      if (r.content.includes('3.3.') || (r.content || '').toLowerCase().includes('cặp đôi')) {
        return {
          ...r,
          contentImgUrl: undefined,
          contentImgTitle: undefined,
          contentImages: [],
          hsImgUrl: undefined,
          hsImgTitle: undefined,
          hsImages: []
        };
      }
      const cleanedPractice = sanitizeRowColumn1Media(r, g, resolvedTitle, resolvedTopic);
      const rLowerP = (r.content || '').toLowerCase();
      const isThiDuaRow = rLowerP.includes('thi đua') || rLowerP.includes('trình diễn');
      const targetLtImg = r.content.includes('3.1.')
        ? slotAssets.luyenTapBySlot.dongLoat || (!isGranularRaw ? slotAssets.luyenTapImg : null)
        : r.content.includes('3.2.')
        ? slotAssets.luyenTapBySlot.toNhom || slotAssets.luyenTapImg
        : r.content.includes('3.4.') && !isThiDuaRow
        ? slotAssets.luyenTapBySlot.caNhan
        : null;

      if (targetLtImg?.url && !cleanedPractice.contentImgUrl && !cleanedPractice.userClearedContentImages && !cleanedPractice.userEditedMedia) {
        return {
          ...cleanedPractice,
          contentImgUrl: targetLtImg.url,
          contentImgTitle: targetLtImg.title,
          contentImages: [{ id: `lt_${rIdx}`, url: targetLtImg.url, title: targetLtImg.title }]
        };
      }
      return cleanedPractice;
    }

    if (isPracticeGame) {
      const pName = (slotAssets.practiceGameName || rule.practiceGame || '').trim();
      if (!pName) {
        return sanitizeRowColumn1Media(r, g, resolvedTitle, resolvedTopic);
      }
      const gameImg = slotAssets.practiceGameImg;
      let contentText = r.content || '';
      if (contentText.includes('Kéo co thể thao')) {
        contentText = contentText.replace(/Kéo co thể thao/g, pName);
      }
      if (!contentText.toLowerCase().includes(pName.toLowerCase())) {
        if (contentText.includes('Trò chơi vận động:')) {
          contentText = contentText.replace(/\*?\s*Trò chơi vận động:[^\n]*/i, `* Trò chơi vận động: "${pName}": Tổ chức cho học sinh chơi theo luật.`);
        } else {
          contentText = `* Trò chơi vận động: "${pName}": Tổ chức cho học sinh chơi theo luật.\n${contentText}`;
        }
      }
      let gvText = r.gv || '';
      let hsText = r.hs || '';
      gvText = gvText
        .replace(/trò chơi vận động "[^"]*"/gi, `trò chơi vận động "${pName}"`)
        .replace(/trò chơi "[^"]*"/gi, `trò chơi "${pName}"`);
      hsText = hsText
        .replace(/trò chơi vận động "[^"]*"/gi, `trò chơi vận động "${pName}"`)
        .replace(/trò chơi "[^"]*"/gi, `trò chơi "${pName}"`);
      if (g === 1) {
        contentText = contentText.replace(/4\s*gậy\/bóng\/cọc tiêu/gi, 'vạch xuất phát, cọc mốc an toàn');
        gvText = gvText.replace(/cất gậy và\s*/gi, '').replace(/4\s*gậy/gi, 'cọc mốc');
        hsText = hsText.replace(/cầm gậy/gi, 'chạy tiếp sức');
      }

      const currentGameUrl = r.contentImgUrl || '';
      const gameCorpus = `${currentGameUrl} ${r.contentImgTitle || ''}`.toLowerCase();
      const isWrongGameImg =
        !currentGameUrl ||
        isInvalidColumn1AttachmentForRow(r.content, currentGameUrl, r.contentImgTitle, g, resolvedTitle, false, resolvedTopic) ||
        (g === 5 && (pName.includes('Trao gậy') || contentText.includes('Trao gậy')) && !gameCorpus.includes('trao gậy') && !gameCorpus.includes('trao_gay')) ||
        (g === 5 && currentGameUrl.includes('k1_tro_choi'));

      const nextUrl = isWrongGameImg ? (gameImg.url || '') : currentGameUrl;
      const nextTitle = isWrongGameImg ? (gameImg.title || '') : (r.contentImgTitle || gameImg.title || '');

      return {
        ...r,
        content: contentText,
        gv: gvText,
        hs: hsText,
        contentImgUrl: nextUrl || undefined,
        contentImgTitle: nextTitle || undefined,
        contentImages: nextUrl ? [{ id: `pg_${rIdx}`, url: nextUrl, title: nextTitle || 'Trò chơi vận động' }] : []
      };
    }

    if (isVanDung) {
      const cleanedVd = sanitizeVanDungRow(sanitizeRowColumn1Media(r, g, resolvedTitle, resolvedTopic));
      if (slotAssets.vanDungImg?.url && !cleanedVd.contentImgUrl) {
        return {
          ...cleanedVd,
          contentImgUrl: slotAssets.vanDungImg.url,
          contentImgTitle: slotAssets.vanDungImg.title,
          contentImages: [{ id: `vd_${rIdx}`, url: slotAssets.vanDungImg.url, title: slotAssets.vanDungImg.title }]
        };
      }
      return cleanedVd;
    }

    return sanitizeRowColumn1Media(r, g, resolvedTitle, resolvedTopic);
  });

  const officialInteg = buildMasterPlanIntegrationsFromAddress(g, targetWeek, pNum, resolvedTitle);
  let resolvedIntegrations: MasterPlanItem['integrations'] = {
    addressLabel: officialInteg.addressLabel,
    addressContent: officialInteg.addressContent,
    domains: officialInteg.domains,
    digitalSkill: officialInteg.digitalSkill,
    digitalDescription: officialInteg.digitalDescription,
    qpan: officialInteg.qpan,
    childRights: officialInteg.childRights,
    trafficSafety: officialInteg.trafficSafety,
    lifeSkills: officialInteg.lifeSkills,
    environmentalEducation: officialInteg.environmentalEducation
  };

  if (timetableMatch && timetableMatch.integrationNotes) {
    const cleanInteg = timetableMatch.integrationNotes.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const isGenericLegacyNote =
      /^[-•+]?\s*(tích hợp năng lực số|tích hợp an toàn tập luyện|giữ vệ sinh sân tập|lồng ghép kiến thức chung)/i.test(cleanInteg);

    if (cleanInteg && !isGenericLegacyNote) {
      const splitMatch = cleanInteg.replace(/^[-•+]\s*/, '').match(/^([^:]{2,70}):\s*(.+)$/);
      if (splitMatch) {
        resolvedIntegrations = {
          ...resolvedIntegrations,
          addressLabel: splitMatch[1].trim(),
          addressContent: splitMatch[2].trim()
        };
      } else {
        resolvedIntegrations = {
          ...resolvedIntegrations,
          addressContent: cleanInteg
        };
      }

      const codeMatch = cleanInteg.match(/(?:mã\s*)?([1-6]\.\d+(?:TC\w+)?(?:\s*\/\s*[1-6]\.\d+(?:TC\w+)?)?)/i);
      if (codeMatch) {
        resolvedIntegrations.digitalSkill = codeMatch[1].toUpperCase().startsWith('MÃ')
          ? codeMatch[1]
          : `Mã ${codeMatch[1]}`;
      }
      if (/học liệu|ai|thiết bị số|phần mềm|quan sát|video|nls|năng lực số/i.test(cleanInteg)) {
        resolvedIntegrations.digitalDescription = resolvedIntegrations.addressContent || cleanInteg;
      }
      if (/môi trường|sân tập|xanh|sạch|đẹp|rác|bvmt/i.test(cleanInteg)) {
        resolvedIntegrations.environmentalEducation = resolvedIntegrations.addressContent || cleanInteg;
      }
    }
  }

  const resolvedEquipment = ppctPeriod?.equipment || timetableMatch?.equipment || '';
  const dedupeTeacherTools = (rawEquip: string): string => {
    const tokens = rawEquip
      .split(/[,;]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && !/^(?:sgk|sgv|giáo án)$/i.test(t));
    const uniqueTokens = Array.from(new Set(tokens));
    return uniqueTokens.length > 0
      ? `Giáo án, SGK, SGV; ${uniqueTokens.join(', ')}.`
      : 'Giáo án, SGK, SGV, tranh ảnh minh họa động tác, còi thể thao.';
  };
  const buildStudentTools = (rawEquip: string): string => {
    const lowerEq = (rawEquip || '').toLowerCase();
    const studentPersonalItems: string[] = [];
    if (/dây nhảy/.test(lowerEq)) studentPersonalItems.push('dây nhảy cá nhân');
    if (/gậy thể dục|\bgậy\b/.test(lowerEq) && resolvedCorpusLower.includes('gậy')) studentPersonalItems.push('gậy tập theo phân công');
    if (/vòng thể dục/.test(lowerEq) && resolvedCorpusLower.includes('vòng')) studentPersonalItems.push('vòng tập theo phân công');
    if (/đồ bơi|kính bơi|bơi/.test(lowerEq) || resolvedCorpusLower.includes('bơi')) {
      return 'Trang phục bơi gọn gàng, kính bơi, khăn lau, dép chống trơn.';
    }
    return studentPersonalItems.length > 0
      ? `SGK, giày thể thao, trang phục thể thao gọn gàng; ${studentPersonalItems.join(', ')}.`
      : 'SGK, giày thể thao, trang phục thể thao gọn gàng; bảo đảm vệ sinh và an toàn khi tập luyện.';
  };
  const resolveAccurateLocation = (rawLoc?: string): string => {
    const loc = (rawLoc || '').trim();
    const locHasLeak =
      !loc ||
      (/đi đều/i.test(loc) && !resolvedCorpusLower.includes('đi đều')) ||
      (/bể bơi/i.test(loc) && !resolvedCorpusLower.includes('bơi')) ||
      (/sân bóng rổ/i.test(loc) && !resolvedCorpusLower.includes('bóng rổ'));
    if (!locHasLeak) return loc;
    if (/lộn xuôi|lộn ngược|nhào lộn|lăn/i.test(resolvedCorpusLower)) {
      return 'Sân trường hoặc nhà thể chất sạch sẽ, bằng phẳng, bố trí nệm/thảm tập an toàn.';
    }
    if (/chướng ngại vật|đường gấp khúc/i.test(resolvedCorpusLower)) {
      return 'Sân trường rộng, bằng phẳng, kẻ sẵn đường chạy và bố trí chướng ngại vật an toàn.';
    }
    if (/bóng rổ/i.test(resolvedCorpusLower)) {
      return 'Sân trường hoặc sân bóng rổ bằng phẳng, sạch sẽ, an toàn.';
    }
    if (/\bbơi\b/i.test(resolvedCorpusLower)) {
      return 'Bể bơi nhà trường/địa phương bảo đảm tiêu chuẩn an toàn, sạch sẽ.';
    }
    return 'Sân trường bằng phẳng, sạch sẽ, thoáng mát, bảo đảm an toàn.';
  };

  const baseLocEquipHasLeak =
    hasLeakedTerm(normalized.locationEquipment?.teacherTools) ||
    hasLeakedTerm(normalized.locationEquipment?.studentTools) ||
    hasLeakedTerm(normalized.locationEquipment?.location);
  const resolvedLocationEquipment =
    resolvedEquipment && /gậy|bóng rổ|thảm|nệm|chướng ngại vật|vòng thể dục|nhảy dây|cọc tiêu|video|màn hình/i.test(resolvedEquipment)
      ? {
          location: resolveAccurateLocation(normalized.locationEquipment?.location),
          teacherTools: dedupeTeacherTools(resolvedEquipment),
          studentTools: buildStudentTools(resolvedEquipment)
        }
      : baseLocEquipHasLeak
      ? {
          location: resolveAccurateLocation(normalized.locationEquipment?.location),
          teacherTools: dedupeTeacherTools(resolvedEquipment),
          studentTools: buildStudentTools(resolvedEquipment)
        }
      : {
          ...normalized.locationEquipment,
          location: resolveAccurateLocation(normalized.locationEquipment?.location),
          teacherTools: normalized.locationEquipment?.teacherTools
            ? normalized.locationEquipment.teacherTools.replace(/Giáo án,\s*SGK,\s*SGV;\s*SGK,\s*/gi, 'Giáo án, SGK, SGV; ')
            : dedupeTeacherTools(resolvedEquipment),
          studentTools: normalized.locationEquipment?.studentTools &&
            !/màn hình|trình chiếu|nệm|thảm|cọc tiêu|chướng ngại vật|\bcòi\b/i.test(normalized.locationEquipment.studentTools)
            ? normalized.locationEquipment.studentTools
            : buildStudentTools(resolvedEquipment)
        };

  const standardizedBaselineRows = normalizeLessonRowsForCompactStandard(
    applyOfficialIntegrationsToLessonRows(
      sanitizePlanRowsVanDung(rows, g, targetWeek),
      g,
      targetWeek,
      pNum,
      resolvedTitle
    ),
    g,
    resolvedTitle,
    resolvedTopic,
    targetWeek
  );

  const isLonXuoiLesson = /lộn xuôi|lộn ngược|nhào lộn|cuộn người|lộn trước/i.test(resolvedCorpusLower);
  const finalVisualRows = standardizedBaselineRows.map((row, rIdx) => {
    if (row.userEditedMedia) return row;
    const cLower = (row.content || '').toLowerCase();
    const isPair33 = cLower.includes('3.3.') || cLower.includes('cặp đôi');
    const isFitness = isFitnessRowContent(cLower);
    if (isPair33 || isFitness) return row;

    let nextRow = row;
    const hasHsDiag = Boolean((nextRow.hsImages && nextRow.hsImages.length > 0) || nextRow.hsImgUrl);
    const hsTitleLower = `${nextRow.hsImgTitle || ''} ${(nextRow.hsImages || []).map((x) => x.title || '').join(' ')}`.toLowerCase();

    // 1. For Lộn xuôi / Nhào lộn: guarantee 4-lane tumbling mat formation in 3.1 (never generic facing-rows or 4-horizontal rows)
    if (isLonXuoiLesson && (cLower.includes('3.1.') || cLower.includes('3.2.'))) {
      const needsMatDiag = !hasHsDiag || (!hsTitleLower.includes('nệm') && !hsTitleLower.includes('thảm'));
      if (needsMatDiag) {
        const matDiag = getFormationDiagramForPhaseAndGrade('dong_loat', g, `${resolvedTitle} ${nextRow.content || ''}`, {
          week: targetWeek,
          period: pNum,
          lessonTitle: resolvedTitle,
          topic: resolvedTopic,
          rowContent: nextRow.content
        });
        if (matDiag?.svgDataUrl) {
          nextRow = {
            ...nextRow,
            hsImgUrl: matDiag.svgDataUrl,
            hsImgTitle: matDiag.name,
            hsImages: [{ id: `diag_mat_${rIdx}`, url: matDiag.svgDataUrl, title: matDiag.name }]
          };
        }
      }
    }

    // 2. User-requested fallback: if Column 4 still has no suitable formation diagram, fall back to the Column 1 image in Column 4
    const finalHasHsDiag = Boolean((nextRow.hsImages && nextRow.hsImages.length > 0) || nextRow.hsImgUrl);
    const col1Url = nextRow.contentImages?.[0]?.url || nextRow.contentImgUrl;
    const col1Title = nextRow.contentImages?.[0]?.title || nextRow.contentImgTitle || 'Hình minh họa hoạt động';
    const isCooldownOrDismissal = cLower.includes('4.1.') || cLower.includes('4.2.') || cLower.includes('4.3.') || cLower.includes('hồi tĩnh') || cLower.includes('vận dụng');
    if (!finalHasHsDiag && !isCooldownOrDismissal && col1Url) {
      nextRow = {
        ...nextRow,
        hsImgUrl: col1Url,
        hsImgTitle: col1Title,
        hsImages: [{ id: `diag_fb_c1_${rIdx}`, url: col1Url, title: col1Title }],
        contentImgUrl: undefined,
        contentImgTitle: undefined,
        contentImages: []
      };
    }

    return nextRow;
  });

  const resolvedStrategy6C = buildLessonStrategy6C({
    grade: g,
    week: targetWeek,
    lessonNum: pNum,
    title: resolvedTitle,
    topic: resolvedTopic,
    warmupGame: rule.warmupGame,
    practiceGame: rule.practiceGame,
    rows: finalVisualRows
  });

  return {
    ...normalized,
    id: `plan_k${g}_t${pNum}_w${targetWeek}`,
    grade: g,
    week: targetWeek,
    lessonNum: pNum,
    topic: resolvedTopic,
    title: resolvedTitle,
    dateRange: targetDateRange,
    locationEquipment: resolvedLocationEquipment,
    rows: finalVisualRows,
    specialCompetencies: specialComp,
    generalCompetencies: generalComp,
    qualities: qualitiesComp,
    integrations: resolvedIntegrations,
    strategy6C: resolvedStrategy6C,
    signatures: {
      locationDate: targetApprovalDate,
      bgh: localSettings.approverPrincipal || 'Võ Thị Thuận',
      headTeacher: localSettings.approverHead || 'Bùi Ngọc Lâm',
      teacher: localSettings.teacherName || 'Lê Quốc Hưng'
    }
  };
}

export function resolveWeekSlotPlan(
  g: GradeLevel,
  pNum: number,
  fallbackKey: string,
  ctx: WeekPlanResolverContext
): MasterPlanItem {
  const targetWeek = ctx.week;
  const fallbackDates = getFallbackDatesForWeek(targetWeek);
  const targetDateRange = ctx.dateRange ?? fallbackDates.dateRange;
  const targetApprovalDate = ctx.approvalDate ?? fallbackDates.approvalDate;
  const ppctList = ctx.ppctList ?? getStoredPpctData();
  const images = ctx.images || [];
  const localSettings = ctx.schoolSettings;
  const planVersionStore = ctx.planVersionStore;
  const allMasterPlans = ctx.allMasterPlans;

  const key = `k${g}_t${pNum}`;
  const expectedRule = getCurriculumRule(g, pNum, targetWeek);
  const expectedPpctPeriod = getPpctPeriodItem(g, pNum, ppctList);
  const isPdfIntegratedGrade = g === 1 || g === 3 || g === 5;
  const isAssessmentWeekTarget =
    expectedRule.movementKey === 'danh_gia' ||
    /kiểm tra|đánh giá|tổng kết|sơ kết|xếp loại|tiêu chuẩn rèn luyện/i.test(expectedRule.cleanTitle || '');

  const hasStaleExerciseLeakInAssessment = (planObj: MasterPlanItem): boolean => {
    if (!isAssessmentWeekTarget) return false;
    const corpus = [planObj.topic || '', ...(planObj.rows || []).map((r) => r.content || '')]
      .join(' ')
      .toLowerCase();
    return corpus.includes('vươn thở') || corpus.includes('bài thể dục') || corpus.includes('bài tập thể dục');
  };

  const hasStalePpctTitleMismatch = (planObj: MasterPlanItem): boolean => {
    if (!isPdfIntegratedGrade || !expectedPpctPeriod?.lessonTitle) return false;
    const norm = (s: string) =>
      cleanLessonTitleForHeader(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệđìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const a = norm(planObj.title || '');
    const b = norm(expectedPpctPeriod.lessonTitle);
    if (!a || !b) return false;
    return a !== b && !a.includes(b.slice(0, 14)) && !b.includes(a.slice(0, 14));
  };

  // Detects cached plans where Chủ đề 3 (Tư thế & kĩ năng VĐCB) accidentally carries Chủ đề 2 (Bài tập thể dục 2×8 nhịp) content or vice versa
  const hasCrossTopicContamination = (planObj: MasterPlanItem): boolean => {
    const targetTitle = expectedPpctPeriod?.lessonTitle || planObj.title || expectedRule.cleanTitle;
    const targetTopic = expectedPpctPeriod?.topic || planObj.topic || expectedRule.topic;
    const expectedDomain = detectLessonContextDomain(targetTitle, targetTopic);
    const kRow = (planObj.rows || []).find((r) => {
      const cl = (r.content || '').toLowerCase();
      return cl.includes('2.1') || cl.includes('khám phá') || cl.includes('kiến thức mới');
    });
    if (!kRow) return false;
    return isCrossTopicKnowledgeContaminated(expectedDomain, kRow.content || '');
  };

  const hydrateEmptySlotImages = (
    rowsIn: LessonRow[],
    gradeNum: number,
    lessonTitleStr: string,
    lessonTopicStr: string,
    warmupGameHint?: string,
    practiceGameHint?: string
  ): { rows: LessonRow[]; changed: boolean } => {
    if (!images || images.length === 0) return { rows: rowsIn, changed: false };
    const slotAssets = resolveLessonSlotAssets(
      gradeNum,
      lessonTitleStr,
      lessonTopicStr,
      images,
      warmupGameHint,
      practiceGameHint,
      targetWeek,
      pNum
    );
    const isGranular = rowsIn.length >= 9;
    const isAssessmentPlan =
      lessonTitleStr.toLowerCase().includes('kiểm tra') ||
      lessonTitleStr.toLowerCase().includes('đánh giá');

    let changed = false;
    const nextRows = rowsIn.map((origRow, rIdx) => {
      if (origRow.userEditedMedia || origRow.userClearedContentImages) {
        return origRow;
      }
      const cleaned = sanitizeRowColumn1Media(origRow, gradeNum, lessonTitleStr, lessonTopicStr);
      if (
        cleaned.contentImgUrl !== origRow.contentImgUrl ||
        (cleaned.contentImages?.length || 0) !== (origRow.contentImages?.length || 0)
      ) {
        changed = true;
      }

      const alreadyHasMedia =
        Boolean(cleaned.contentImgUrl) ||
        Boolean(cleaned.contentImages && cleaned.contentImages.length > 0) ||
        hasInlineMedia(cleaned.content);
      if (alreadyHasMedia) return cleaned;

      const rLower = (cleaned.content || '').toLowerCase();
      const isFitnessRow = isFitnessRowContent(rLower);
      if (isFitnessRow) return cleaned;
      const isPureNhanLop =
        (rLower.includes('1.1.') || rLower.includes('nhận lớp')) &&
        !rLower.includes('1.2.') &&
        !rLower.includes('1.3.');
      if (isPureNhanLop) return cleaned;

      const isCompete34 =
        !cleaned.content.includes('3.5') &&
        !rLower.includes('trò chơi') &&
        (cleaned.content.includes('3.4.') || rLower.includes('thi đua') || rLower.includes('trình diễn'));
      const isWarmupGame =
        cleaned.content.includes('1.3') ||
        (rLower.includes('trò chơi') && rLower.includes('khởi động'));
      const isKhoiDongChung =
        !isWarmupGame &&
        (cleaned.content.includes('1.2.') || (rLower.includes('khởi động') && !cleaned.content.includes('1.1.')));
      const isMovement =
        cleaned.content.includes('2.1') ||
        rLower.includes('khám phá') ||
        rLower.includes('kỹ thuật mới') ||
        (!isGranular && rIdx === 1);
      const isPracticeGame =
        !isCompete34 &&
        (cleaned.content.includes('3.5') ||
          (cleaned.content.includes('3.4') && rLower.includes('trò chơi')) ||
          (rLower.includes('trò chơi') && rLower.includes('vận động')));
      const isPracticeSubRow =
        !isPracticeGame &&
        (cleaned.content.includes('3.1.') ||
          cleaned.content.includes('3.2.') ||
          cleaned.content.includes('3.3.') ||
          cleaned.content.includes('3.4.'));
      const isPureCooldown =
        (cleaned.content.includes('4.1') || rLower.includes('hồi tĩnh')) &&
        !cleaned.content.includes('4.2');
      const isPureDismissal =
        (cleaned.content.includes('4.3') || rLower.includes('nhận xét') || rLower.includes('xuống lớp')) &&
        !cleaned.content.includes('4.2');
      const isVanDung =
        !isPureCooldown &&
        !isPureDismissal &&
        (cleaned.content.includes('4.2') || /vận dụng\s*:/.test(rLower));

      if (isKhoiDongChung && slotAssets.khoiDongImg?.url) {
        changed = true;
        return {
          ...cleaned,
          contentImgUrl: slotAssets.khoiDongImg.url,
          contentImgTitle: slotAssets.khoiDongImg.title,
          contentImages: [{ id: `hyd_kdc_${rIdx}`, url: slotAssets.khoiDongImg.url, title: slotAssets.khoiDongImg.title }]
        };
      }
      if (isWarmupGame && slotAssets.warmupGameImg?.url) {
        changed = true;
        return {
          ...cleaned,
          contentImgUrl: slotAssets.warmupGameImg.url,
          contentImgTitle: slotAssets.warmupGameImg.title,
          contentImages: [{ id: `hyd_wg_${rIdx}`, url: slotAssets.warmupGameImg.url, title: slotAssets.warmupGameImg.title }]
        };
      }
      if (isMovement && !isAssessmentPlan && slotAssets.movementDetails?.imgUrl) {
        changed = true;
        const mov = slotAssets.movementDetails;
        return {
          ...cleaned,
          contentImgUrl: mov.imgUrl,
          contentImgTitle: mov.imgTitle,
          contentImages:
            mov.allImages && mov.allImages.length > 0
              ? mov.allImages
              : [{ id: `hyd_mv_${rIdx}`, url: mov.imgUrl, title: mov.imgTitle }]
        };
      }
      if (isPracticeSubRow) {
        if (cleaned.content.includes('3.3.') || rLower.includes('cặp đôi')) {
          return cleaned;
        }
        const isThiDuaRow = rLower.includes('thi đua') || rLower.includes('trình diễn');
        const targetLtImg = cleaned.content.includes('3.1.')
          ? slotAssets.luyenTapBySlot.dongLoat || (!isGranular ? slotAssets.luyenTapImg : null)
          : cleaned.content.includes('3.2.')
          ? slotAssets.luyenTapBySlot.toNhom || slotAssets.luyenTapImg
          : cleaned.content.includes('3.4.') && !isThiDuaRow
          ? slotAssets.luyenTapBySlot.caNhan
          : null;
        if (targetLtImg?.url) {
          changed = true;
          return {
            ...cleaned,
            contentImgUrl: targetLtImg.url,
            contentImgTitle: targetLtImg.title,
            contentImages: [{ id: `hyd_lt_${rIdx}`, url: targetLtImg.url, title: targetLtImg.title }]
          };
        }
      }
      if (isPracticeGame && slotAssets.practiceGameImg?.url) {
        changed = true;
        return {
          ...cleaned,
          contentImgUrl: slotAssets.practiceGameImg.url,
          contentImgTitle: slotAssets.practiceGameImg.title,
          contentImages: [{ id: `hyd_pg_${rIdx}`, url: slotAssets.practiceGameImg.url, title: slotAssets.practiceGameImg.title }]
        };
      }
      if (isVanDung && slotAssets.vanDungImg?.url) {
        changed = true;
        return {
          ...cleaned,
          contentImgUrl: slotAssets.vanDungImg.url,
          contentImgTitle: slotAssets.vanDungImg.title,
          contentImages: [{ id: `hyd_vd_${rIdx}`, url: slotAssets.vanDungImg.url, title: slotAssets.vanDungImg.title }]
        };
      }

      return cleaned;
    });

    return { rows: nextRows, changed };
  };

  // Priority 1: Preferred (last edited / generated / saved) version from persistent planVersionStore
  const preferredVer = getPreferredVersionForPlan(planVersionStore, targetWeek, g, pNum);
  if (preferredVer?.snapshot) {
    const snap = normalizeMasterPlan(preferredVer.snapshot);
    const isUserEditedSource =
      preferredVer.sourceTab === 'tab-generator' ||
      preferredVer.sourceTab === 'tab-export' ||
      preferredVer.status !== 'draft' ||
      preferredVer.isStarredBest;
    const isUnpinnedAutoDraft = !isUserEditedSource && preferredVer.status === 'draft' && !preferredVer.isStarredBest;

    if (!(isUnpinnedAutoDraft && (hasStaleExerciseLeakInAssessment(snap) || hasStalePpctTitleMismatch(snap) || hasCrossTopicContamination(snap)))) {
      const finalRows = isUserEditedSource
        ? stripFabricatedGameRows(snap.rows).map((r) =>
            sanitizeRowColumn1Media(
              r,
              g,
              snap.title || expectedRule.cleanTitle,
              snap.topic || expectedRule.topic
            )
          )
        : applyGradeDistinctFormationsToRows(
            sanitizePlanRowsVanDung(
              hydrateEmptySlotImages(
                stripFabricatedGameRows(snap.rows).map((r) => compactOverlongKnowledgeRow(r)),
                g,
                snap.title || expectedRule.cleanTitle,
                snap.topic || expectedRule.topic,
                expectedRule.warmupGame,
                expectedRule.practiceGame
              ).rows,
              g,
              targetWeek
            ),
            g,
            false,
            {
              week: targetWeek,
              lessonTitle: snap.title || expectedRule.cleanTitle,
              topic: snap.topic || expectedRule.topic
            }
          );
      const officialSnapInteg = buildMasterPlanIntegrationsFromAddress(
        g,
        targetWeek,
        pNum,
        snap.title || expectedRule.cleanTitle
      );
      const needsPdfIntegRefresh =
        !snap.integrations?.addressLabel ||
        !snap.integrations?.addressContent ||
        (isUnpinnedAutoDraft && isPdfIntegratedGrade && snap.integrations.addressContent !== officialSnapInteg.addressContent);
      const hydratedIntegrations = needsPdfIntegRefresh ? { ...officialSnapInteg } : snap.integrations;
      const hasExplicitInteg = hasExplicitOfficialIntegration(g, targetWeek, pNum, snap.title || expectedRule.cleanTitle);
      const needsSnapIntegSync = hasExplicitInteg
        ? !hasActivityIntegrationMarkers(finalRows) || (!isUserEditedSource && needsPdfIntegRefresh)
        : hasStaleFallbackIntegrationMarkers(finalRows);
      const rowsWithIntegrations = needsSnapIntegSync
        ? applyOfficialIntegrationsToLessonRows(
            finalRows,
            g,
            targetWeek,
            pNum,
            snap.title || expectedRule.cleanTitle
          )
        : finalRows;
      const standardizedSnapRows = isUserEditedSource
        ? rowsWithIntegrations
        : enforceStrict3ColumnSeparation(
            ensureWeeklyFitnessRowInRows(
              normalizeLessonRowsForCompactStandard(
                rowsWithIntegrations,
                g,
                snap.title || expectedRule.cleanTitle,
                snap.topic || expectedRule.topic,
                targetWeek
              ),
              g,
              snap.title || expectedRule.cleanTitle,
              snap.topic || expectedRule.topic,
              targetWeek,
              pNum
            ),
            g,
            snap.title || expectedRule.cleanTitle,
            snap.topic || expectedRule.topic
          );
      const hydratedSnapStrategy6C =
        snap.strategy6C?.confidence && snap.strategy6C?.connection
          ? snap.strategy6C
          : buildLessonStrategy6C({
              grade: g,
              week: targetWeek,
              lessonNum: pNum,
              title: snap.title || expectedRule.cleanTitle,
              topic: snap.topic || expectedRule.topic,
              warmupGame: expectedRule.warmupGame,
              practiceGame: expectedRule.practiceGame,
              rows: standardizedSnapRows
            });
      return {
        ...snap,
        integrations: hydratedIntegrations,
        strategy6C: hydratedSnapStrategy6C,
        rows: standardizedSnapRows,
        id: `plan_k${g}_t${pNum}_w${targetWeek}`,
        grade: g,
        week: targetWeek,
        lessonNum: pNum,
        dateRange: targetDateRange || snap.dateRange,
        signatures: snap.signatures?.teacher
          ? {
              ...snap.signatures,
              locationDate: targetApprovalDate || snap.signatures.locationDate
            }
          : {
              locationDate: targetApprovalDate,
              bgh: localSettings.approverPrincipal || 'Võ Thị Thuận',
              headTeacher: localSettings.approverHead || 'Bùi Ngọc Lâm',
              teacher: localSettings.teacherName || 'Lê Quốc Hưng'
            }
      };
    }
  }

  // Priority 2: Stored week-exact master plan in allMasterPlans dictionary
  const weekSpecific = allMasterPlans?.[`${key}_w${targetWeek}`];
  const fallbackDict =
    allMasterPlans?.[key] && Number(allMasterPlans[key].week) === Number(targetWeek)
      ? allMasterPlans[key]
      : undefined;
  const savedDictPlan = weekSpecific || fallbackDict;
  if (savedDictPlan && savedDictPlan.rows && savedDictPlan.rows.length >= 5) {
    const snap = normalizeMasterPlan(savedDictPlan);
    if (!hasStaleExerciseLeakInAssessment(snap) && !hasStalePpctTitleMismatch(snap) && !hasCrossTopicContamination(snap)) {
      const officialDictInteg = buildMasterPlanIntegrationsFromAddress(
        g,
        targetWeek,
        pNum,
        snap.title || expectedRule.cleanTitle
      );
      const needsDictIntegRefresh =
        !snap.integrations?.addressLabel ||
        !snap.integrations?.addressContent ||
        (isPdfIntegratedGrade && snap.integrations.addressContent !== officialDictInteg.addressContent);
      const hydratedDictIntegrations = needsDictIntegRefresh ? { ...officialDictInteg } : snap.integrations;
      const hydratedDictRows = hydrateEmptySlotImages(
        stripFabricatedGameRows(snap.rows).map((r) => compactOverlongKnowledgeRow(r)),
        g,
        snap.title || expectedRule.cleanTitle,
        snap.topic || expectedRule.topic,
        expectedRule.warmupGame,
        expectedRule.practiceGame
      ).rows;
      const cleanedDictRows = applyGradeDistinctFormationsToRows(
        sanitizePlanRowsVanDung(hydratedDictRows, g, targetWeek),
        g,
        false,
        {
          week: targetWeek,
          lessonTitle: snap.title || expectedRule.cleanTitle,
          topic: snap.topic || expectedRule.topic
        }
      );
      const hasExplicitDictInteg = hasExplicitOfficialIntegration(g, targetWeek, pNum, snap.title || expectedRule.cleanTitle);
      const needsDictIntegSync = hasExplicitDictInteg
        ? !hasActivityIntegrationMarkers(cleanedDictRows) || needsDictIntegRefresh
        : hasStaleFallbackIntegrationMarkers(cleanedDictRows);
      const dictRowsWithIntegrations = needsDictIntegSync
        ? applyOfficialIntegrationsToLessonRows(
            cleanedDictRows,
            g,
            targetWeek,
            pNum,
            snap.title || expectedRule.cleanTitle
          )
        : cleanedDictRows;
      const standardizedDictRows = enforceStrict3ColumnSeparation(
        ensureWeeklyFitnessRowInRows(
          normalizeLessonRowsForCompactStandard(
            dictRowsWithIntegrations,
            g,
            snap.title || expectedRule.cleanTitle,
            snap.topic || expectedRule.topic,
            targetWeek
          ),
          g,
          snap.title || expectedRule.cleanTitle,
          snap.topic || expectedRule.topic,
          targetWeek,
          pNum
        ),
        g,
        snap.title || expectedRule.cleanTitle,
        snap.topic || expectedRule.topic
      );
      const hydratedDictStrategy6C =
        snap.strategy6C?.confidence && snap.strategy6C?.connection
          ? snap.strategy6C
          : buildLessonStrategy6C({
              grade: g,
              week: targetWeek,
              lessonNum: pNum,
              title: snap.title || expectedRule.cleanTitle,
              topic: snap.topic || expectedRule.topic,
              warmupGame: expectedRule.warmupGame,
              practiceGame: expectedRule.practiceGame,
              rows: standardizedDictRows
            });
      return {
        ...snap,
        integrations: hydratedDictIntegrations,
        strategy6C: hydratedDictStrategy6C,
        rows: standardizedDictRows,
        id: `plan_k${g}_t${pNum}_w${targetWeek}`,
        grade: g,
        week: targetWeek,
        lessonNum: pNum,
        dateRange: targetDateRange || snap.dateRange,
        signatures: snap.signatures?.teacher
          ? {
              ...snap.signatures,
              locationDate: targetApprovalDate || snap.signatures.locationDate
            }
          : snap.signatures
      };
    }
  }

  // Priority 3: Clean SGK baseline
  return buildBaselinePlanForSlot(g, pNum, fallbackKey, ctx);
}

export function resolveWeekPlansForGrade(
  targetW: number,
  targetGrade: GradeLevel,
  ctx: Omit<WeekPlanResolverContext, 'week'>
): ResolvedWeekBundle {
  const ppct = getGradePpctInfo(targetGrade, targetW);
  const dates = getFallbackDatesForWeek(targetW);
  const resolvedDateRange = ctx.dateRange ?? dates.dateRange;
  const resolvedApprovalDate = ctx.approvalDate ?? dates.approvalDate;
  const resolvedSchedule = ctx.scheduleRows ?? getFallbackScheduleForWeek(targetW);
  const resolvedThemes = ctx.themes !== undefined ? ctx.themes : getFallbackThemesForWeek(targetW);

  const fullCtx: WeekPlanResolverContext = {
    ...ctx,
    week: targetW,
    scheduleRows: resolvedSchedule,
    dateRange: resolvedDateRange,
    approvalDate: resolvedApprovalDate,
    themes: resolvedThemes
  };

  const p1 = resolveWeekSlotPlan(targetGrade, ppct.periods[0], `k${targetGrade}_t15`, fullCtx);
  const p2 = resolveWeekSlotPlan(targetGrade, ppct.periods[1], `k${targetGrade}_t16`, fullCtx);

  return {
    plans: [p1, p2],
    dateRange: resolvedDateRange,
    approvalDate: resolvedApprovalDate,
    scheduleRows: resolvedSchedule,
    themes: resolvedThemes || getWeeklyIntegrationThemes(targetW)
  };
}

export function resolveFullWeekPlans(
  targetW: number,
  ctx: Omit<WeekPlanResolverContext, 'week'>,
  grades: GradeLevel[] = [1, 2, 3, 4, 5]
): ResolvedWeekBundle {
  const dates = getFallbackDatesForWeek(targetW);
  const resolvedDateRange = ctx.dateRange ?? dates.dateRange;
  const resolvedApprovalDate = ctx.approvalDate ?? dates.approvalDate;
  const resolvedSchedule = ctx.scheduleRows ?? getFallbackScheduleForWeek(targetW);
  const resolvedThemes = ctx.themes !== undefined ? ctx.themes : getFallbackThemesForWeek(targetW);

  const fullCtx: WeekPlanResolverContext = {
    ...ctx,
    week: targetW,
    scheduleRows: resolvedSchedule,
    dateRange: resolvedDateRange,
    approvalDate: resolvedApprovalDate,
    themes: resolvedThemes
  };

  const plans: MasterPlanItem[] = [];
  grades.forEach((g) => {
    const ppct = getGradePpctInfo(g, targetW);
    plans.push(resolveWeekSlotPlan(g, ppct.periods[0], `k${g}_t15`, fullCtx));
    plans.push(resolveWeekSlotPlan(g, ppct.periods[1], `k${g}_t16`, fullCtx));
  });

  return {
    plans,
    dateRange: resolvedDateRange,
    approvalDate: resolvedApprovalDate,
    scheduleRows: resolvedSchedule,
    themes: resolvedThemes || getWeeklyIntegrationThemes(targetW)
  };
}
