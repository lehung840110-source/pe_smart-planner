/**
 * Vietnamese International-Standard PE Lesson Plan Enhancement Engine
 * Upgrades CV 2345 (Primary 1-5) and CV 5512 (THCS 6-9, THPT 10-12) lesson plans
 * with IB PYP/MYP/DP PHE, Cambridge PE, SHAPE America, and UNESCO QPE criteria:
 *  - Unit-specific Inquiry Questions & "Em có thể..." Success Criteria
 *  - STEP Differentiation Model (Space, Task, Equipment, People) + 3-tier Mastery
 *  - MVPA Target, RPE (1-10), FITT & Target Heart Rate Zone (THCS/THPT)
 *  - Risk Assessment Matrix tailored to the exact lesson & equipment
 *  - 4-Level Quantitative Rubric (IB Criteria A-D / Emerging -> Extending)
 *  - Student Exit Ticket & Peer Assessment prompts
 */

export const INTL_VI_STORAGE_KEY = 'gdtc_intl_insert_appendix_vi_v2';
export const INTL_VI_CHANGED_EVENT = 'gdtc:intl-standard-vi-changed';

export type ViEducationLevel = 'primary' | 'thcs' | 'thpt';

export interface StepDifferentiationVi {
  space: string;
  task: string;
  equipment: string;
  people: string;
  emerging: string;
  proficient: string;
  extending: string;
}

export interface RiskAssessmentRowVi {
  hazard: string;
  prevention: string;
  response: string;
}

export interface RubricCriterionVi {
  criterion: string;
  code: string;
  level1: string; // Đang hình thành (1-2)
  level2: string; // Đạt cơ bản (3-4)
  level3: string; // Thành thạo (5-6)
  level4: string; // Nổi trội / Sáng tạo (7-8)
}

export interface InternationalViStandardPack {
  level: ViEducationLevel;
  grade: number;
  frameworkBadge: string;
  standardAlignment: string;
  inquiryQuestion: string;
  successCriteria: string[];
  mvpaAndPhysiology: {
    mvpaTarget: string;
    rpeTarget: string;
    fittOrHeartRate: string;
  };
  stepDifferentiation: StepDifferentiationVi;
  riskAssessment: RiskAssessmentRowVi[];
  rubric: RubricCriterionVi[];
  exitTicketPrompts: string[];
  peerCheckCue: string;
}

export interface BuildIntlViPackInput {
  level: ViEducationLevel;
  grade: number;
  topic?: string;
  lessonTitle: string;
  lessonKind?: 'new' | 'practice' | 'review' | 'assessment' | 'theory';
  equipment?: string;
  sportName?: string;
}

export function isIntlStandardViEnabled(): boolean {
  try {
    const raw = localStorage.getItem(INTL_VI_STORAGE_KEY);
    if (raw === null) return false; // Detached by default: only embed inline when teacher ticks the checkbox
    return raw === 'true' || raw === '1';
  } catch {
    return false;
  }
}

export function setIntlStandardViEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(INTL_VI_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<{ enabled: boolean }>(INTL_VI_CHANGED_EVENT, { detail: { enabled } })
    );
  }
}

type LessonDomainKey =
  | 'theory'
  | 'formation'
  | 'calisthenics'
  | 'aerobic'
  | 'locomotor_sprint'
  | 'endurance'
  | 'jump'
  | 'throw'
  | 'badminton'
  | 'soccer'
  | 'basketball'
  | 'volleyball'
  | 'shuttlecock'
  | 'general_ball';

function detectLessonDomain(input: BuildIntlViPackInput): LessonDomainKey {
  if (input.lessonKind === 'theory') return 'theory';
  const hay = `${input.topic || ''} ${input.lessonTitle || ''} ${input.sportName || ''}`.toLowerCase();
  if (/kiến thức chung|dinh dưỡng|yếu tố tự nhiên|lịch sử|luật thi đấu/.test(hay)) return 'theory';
  if (/cầu lông|vợt cầu/.test(hay)) return 'badminton';
  if (/bóng đá|tâng bóng|dẫn bóng bằng|sút bóng/.test(hay)) return 'soccer';
  if (/bóng rổ|nhồi bóng|ném rổ|lên rổ/.test(hay)) return 'basketball';
  if (/bóng chuyền|đệm bóng|chuyền bóng cao tay|đập bóng/.test(hay)) return 'volleyball';
  if (/đá cầu|tâng cầu|phát cầu bằng chân/.test(hay)) return 'shuttlecock';
  if (/bóng|ném trúng đích|chuyền và bắt/.test(hay)) return 'general_ball';
  if (/aerobic|nhịp điệu|nhảy dây/.test(hay)) return 'aerobic';
  if (/nhảy xa|nhảy cao|bật nhảy|giậm nhảy/.test(hay)) return 'jump';
  if (/ném bóng|đẩy tạ|ném xa/.test(hay)) return 'throw';
  if (/chạy cự li trung bình|chạy bền|sức bền/.test(hay)) return 'endurance';
  if (/chạy cự li ngắn|chạy nhanh|xuất phát|chạy vượt|chạy đổi hướng|tư thế và kỹ năng vận động/.test(hay)) {
    return 'locomotor_sprint';
  }
  if (/đội hình đội ngũ|tập hợp hàng|quay phải|quay trái|đi đều|biến đổi đội hình/.test(hay)) {
    return 'formation';
  }
  if (/bài tập thể dục|động tác vươn thở|động tác tay|động tác chân|động tác bụng|động tác lườn|động tác toàn thân|động tác điều hòa/.test(hay)) {
    return 'calisthenics';
  }
  return 'locomotor_sprint';
}

function cleanLessonLabel(rawTitle: string): string {
  return String(rawTitle || 'nội dung bài học')
    .replace(/\s*\(Tiết\s*\d+[^)]*\)/gi, '')
    .replace(/^Bài\s*\d+\s*[:.-]\s*/i, '')
    .trim();
}

function buildInquiryQuestion(
  level: ViEducationLevel,
  grade: number,
  domain: LessonDomainKey,
  shortTitle: string
): string {
  if (level === 'primary') {
    const upperPrimary = grade >= 4;
    switch (domain) {
      case 'formation':
        return upperPrimary
          ? `Làm thế nào để cả tổ di chuyển và biến đổi đội hình "${shortTitle}" thật nhanh, đều nhịp mà vẫn giữ khoảng cách an toàn không va chạm?`
          : `Khi nghe hiệu lệnh "${shortTitle}", mắt và tay chân của em cần phối hợp thế nào để đứng đúng hàng và giữ khoảng cách an toàn với bạn?`;
      case 'calisthenics':
        return upperPrimary
          ? `Tại sao việc phối hợp đúng nhịp 2×8, biên độ động tác và nhịp hít thở trong "${shortTitle}" lại giúp cơ thể dẻo dai và giữ tư thế cột sống chuẩn?`
          : `Em cảm nhận nhóm cơ nào đang hoạt động khi thực hiện "${shortTitle}" và làm sao để tập đều nhịp cùng các bạn?`;
      case 'aerobic':
        return `Làm thế nào để khớp bước chân với phách nhạc và phối hợp ăn ý cùng nhóm trong bài "${shortTitle}"?`;
      case 'soccer':
      case 'basketball':
      case 'badminton':
      case 'shuttlecock':
      case 'general_ball':
        return upperPrimary
          ? `Trong tình huống trò chơi nhóm "${shortTitle}", em cần di chuyển vào khoảng trống nào để đón bóng/cầu thuận lợi và hỗ trợ đồng đội?`
          : `Mắt và tay/chân cần phối hợp ra sao để khống chế bóng/cầu nhẹ nhàng, chính xác trong "${shortTitle}"?`;
      default:
        return upperPrimary
          ? `Yếu tố kỹ thuật nào (tư thế thân người, nhịp thở hay điểm tiếp đất êm) quyết định hiệu quả và sự an toàn khi thực hiện "${shortTitle}"?`
          : `Làm sao để cơ thể giữ thăng bằng êm ái và di chuyển khéo léo không va chạm khi thực hiện "${shortTitle}"?`;
    }
  }

  if (level === 'thcs') {
    const upperThcs = grade >= 8;
    if (domain === 'theory') {
      return `Những nguyên tắc khoa học nào trong "${shortTitle}" giúp học sinh lớp ${grade} tự bảo vệ sức khỏe và nâng cao hiệu quả tập luyện lâu dài?`;
    }
    if (domain === 'badminton' || domain === 'shuttlecock') {
      return upperThcs
        ? `Làm thế nào để kết hợp di chuyển bộ chân, điểm tiếp xúc cầu và điều chỉnh hướng đánh trong "${shortTitle}" nhằm buộc đối phương rời khỏi vị trí trung tâm sân?`
        : `Tư thế chuẩn bị và điểm tiếp xúc cầu trong "${shortTitle}" ảnh hưởng thế nào đến độ chính xác và khả năng hồi về giữa sân?`;
    }
    if (domain === 'soccer' || domain === 'basketball') {
      return upperThcs
        ? `Khi thực hiện "${shortTitle}" trong đấu tập nhóm nhỏ (3v3/4v4), làm sao đọc khoảng trống và chuyển trạng thái công – thủ chỉ trong 2–3 giây?`
        : `Làm thế nào để kiểm soát bóng ổn định bằng đầu ngón tay/lòng bàn chân đồng thời vẫn ngẩng đầu quan sát đồng đội trong "${shortTitle}"?`;
    }
    if (domain === 'jump' || domain === 'throw' || domain === 'locomotor_sprint') {
      return upperThcs
        ? `Làm thế nào tối ưu hóa sự phối hợp giữa tốc độ chạy đà/xuất phát và góc giậm nhảy/ra sức cuối cùng trong "${shortTitle}" để tăng thành tích an toàn?`
        : `Ba điểm mấu chốt kỹ thuật nào trong "${shortTitle}" giúp em tăng lực phát động mà không bị mất thăng bằng hay chấn thương khớp?`;
    }
    if (domain === 'endurance') {
      return `Làm thế nào để phân phối sức, điều hòa nhịp thở (2–3 bước hít / 2–3 bước thở) và theo dõi mức gắng sức RPE nhằm hoàn thành cự li "${shortTitle}" bền bỉ?`;
    }
    return `Kỹ thuật trọng tâm và sự phối hợp đồng đội nào giúp nhóm hoàn thành "${shortTitle}" hiệu quả, an toàn và đúng nhịp nhất?`;
  }

  // THPT (Grades 10-12)
  if (domain === 'theory') {
    return `Làm thế nào vận dụng nguyên lý sinh lý vận động, dinh dưỡng và cấu trúc FITT từ bài "${shortTitle}" để thiết kế lịch tự rèn luyện thể lực cá nhân bền vững cho học sinh lớp ${grade}?`;
  }
  if (grade === 12) {
    return `Dưới góc độ cơ sinh học và chiến thuật thi đấu "${shortTitle}", đội cần điều chỉnh đội hình, nhịp độ và phân vai thế nào để khắc chế điểm mạnh của đối phương đồng thời phòng ngừa chấn thương?`;
  }
  if (grade === 11) {
    return `Sự liên kết giữa kỹ thuật cá nhân và tư duy chiến thuật nhóm trong "${shortTitle}" quyết định hiệu quả ghi điểm/phòng thủ ra sao trong thi đấu tập?`;
  }
  return `Cơ chế cơ sinh học nào trong "${shortTitle}" tạo nên độ ổn định kỹ thuật và làm sao tự chẩn đoán – sửa lỗi sai qua quan sát đồng đẳng?`;
}

function buildSuccessCriteria(
  level: ViEducationLevel,
  grade: number,
  domain: LessonDomainKey,
  shortTitle: string
): string[] {
  if (level === 'primary') {
    if (grade <= 2) {
      return [
        `Em có thể mô phỏng và thực hiện đúng tư thế cơ bản của "${shortTitle}" theo nhịp đếm/hiệu lệnh của giáo viên.`,
        `Em có thể giữ khoảng cách an toàn (1 sải tay), tiếp đất/di chuyển êm ái và không xô đẩy bạn khi tập và chơi trò chơi.`,
        `Em có thể lắng nghe, cổ vũ bạn và thu dọn dụng cụ gọn gàng cuối tiết.`
      ];
    }
    return [
      `Em có thể thực hiện đúng kỹ thuật, đúng nhịp và giữ thăng bằng ổn định nội dung "${shortTitle}" trong nhóm tập.`,
      `Em có thể vận dụng kỹ năng vào trò chơi vận động có kiểm soát không gian và chỉ ra được 1 điểm làm tốt hoặc cần sửa cho bạn.`,
      `Em có thể tham gia tích cực, trung thực với luật chơi và hoàn thành đủ lượng vận động an toàn.`
    ];
  }

  if (level === 'thcs') {
    if (domain === 'theory') {
      return [
        `Em có thể phân tích đúng kiến thức cốt lõi của "${shortTitle}" và lấy được ít nhất 2 ví dụ thực tiễn phù hợp lứa tuổi lớp ${grade}.`,
        `Em có thể tự lập bảng kiểm tra thói quen dinh dưỡng/an toàn vận động cho bản thân trong 1 tuần.`,
        `Em có thể hợp tác thảo luận nhóm, phản biện lịch sự và trình bày rõ ràng trước lớp.`
      ];
    }
    return [
      `Em có thể thực hiện đúng trình tự kỹ thuật (TTCB – diễn biến – kết thúc) của "${shortTitle}" và tự phát hiện, sửa được lỗi sai phổ biến của bản thân/bạn.`,
      `Em có thể vận dụng kỹ năng vào bài tập nhóm/đấu tập tình huống (TGfU) đúng luật và giữ cự li an toàn sân bãi.`,
      `Em có thể tự đánh giá mức gắng sức theo thang RPE (5–7/10) và tích cực hợp tác, tôn trọng đồng đội.`
    ];
  }

  // THPT
  if (domain === 'theory') {
    return [
      `Em có thể giải thích cơ sở khoa học của "${shortTitle}" và liên hệ trực tiếp với thể trạng, lịch học tập của học sinh lớp ${grade}.`,
      `Em có thể thiết kế được kế hoạch tự rèn luyện theo nguyên tắc FITT (tần suất – cường độ – thời gian – loại hình) khả thi trong 4 tuần.`,
      `Em có thể phản biện khoa học các thói quen tập luyện/dinh dưỡng sai lệch thường gặp ở tuổi THPT.`
    ];
  }
  return [
    `Em có thể thực hiện ổn định, hiệu quả kỹ – chiến thuật "${shortTitle}" trong bối cảnh tập luyện phân bậc và đấu tập đúng luật.`,
    `Em có thể tự theo dõi vùng nhịp tim mục tiêu (60–80% HRmax) và thang gắng sức RPE (6–8/10) để điều chỉnh lượng vận động phù hợp thể lực.`,
    `Em có thể thực hiện đánh giá đồng đẳng bằng tiêu chí cụ thể (Rubric) và đảm nhiệm vai trò hỗ trợ tổ chức/trọng tài công bằng.`
  ];
}

function buildStepDifferentiation(
  level: ViEducationLevel,
  grade: number,
  domain: LessonDomainKey
): StepDifferentiationVi {
  if (domain === 'theory') {
    return {
      space: 'Bố trí 4 cụm bàn thảo luận đối diện nhau, có lối đi rộng để GV quan sát hỗ trợ từng nhóm.',
      task: 'Chia câu hỏi phân tầng từ nhận biết kiến thức cơ bản → phân tích tình huống thực tế → thiết kế giải pháp cá nhân.',
      equipment: 'Cung cấp kèm sơ đồ tư duy/infographic trực quan cho nhóm cần gợi ý; bảng phụ hoặc phiếu số cho nhóm nâng cao.',
      people: 'Ghép nhóm hỗn hợp năng lực (4–6 HS/nhóm), phân công luân phiên vai trò: Nhóm trưởng – Thư ký – Báo cáo viên.',
      emerging: 'Hoàn thành phần câu hỏi khung có gợi ý từ khóa và nêu đúng 1–2 nguyên tắc an toàn cơ bản.',
      proficient: 'Phân tích đầy đủ tình huống SGK/thực tiễn và liên hệ được với thói quen tập luyện của bản thân.',
      extending: 'Đề xuất kế hoạch hành động cá nhân có định lượng (FITT/thực đơn) và đặt câu hỏi phản biện nhóm bạn.'
    };
  }

  if (level === 'primary') {
    const isYoung = grade <= 2;
    return {
      space: isYoung
        ? 'Thu gọn cự li di chuyển (5–8m), kẻ vạch màu/đặt cọc tiêu rõ ràng; giãn cách tối thiểu 1,5m giữa các bạn.'
        : 'Chia 4 khu vực tập song song (cự li 8–12m) giúp giảm thời gian đứng chờ hàng và tăng số lượt chạm/tập.',
      task: isYoung
        ? 'Tập chậm theo nhịp đếm kết hợp hình ảnh mẫu; trò chơi có 1 luật cốt lõi dễ nhớ.'
        : 'Tăng dần tốc độ, phối hợp đổi hướng hoặc đặt mục tiêu chính xác theo nhóm nhỏ (3–5 HS/nhóm).',
      equipment:
        domain === 'soccer' || domain === 'basketball' || domain === 'general_ball'
          ? 'Dùng bóng nhẹ/bóng mềm cỡ nhỏ (size 3/4) cho nhóm mới tập; bóng chuẩn và mục tiêu thu hẹp cho nhóm khá.'
          : 'Dùng vạch mốc thấp, thẻ hình minh họa động tác cho HS cần hỗ trợ; nâng nhẹ độ cao/tốc độ cho HS nhanh nhẹn.',
      people: 'Luyện tập cặp đôi hoặc tổ 4–6 em theo năng lực tương đồng; bố trí HS khuyết tật/thể lực yếu làm nhịp đếm, trọng tài biên hoặc tập phiên bản giảm cường độ.',
      emerging: 'Thực hiện chậm đúng hướng động tác dưới sự nhắc nhịp trực tiếp của GV hoặc bạn hỗ trợ; khoảng cách ngắn hơn 20–30%.',
      proficient: 'Thực hiện liên tục, đúng nhịp và giữ thăng bằng tốt trong tổ nhóm; tham gia trò chơi đúng luật.',
      extending: 'Thực hiện đẹp, tốc độ linh hoạt (hoặc bằng cả 2 bên thuận/không thuận) và làm mẫu hỗ trợ bạn trong tổ.'
    };
  }

  if (level === 'thcs') {
    return {
      space: 'Chia sân thành 4 trạm/ô nhỏ (Small-Sided Grids) song song để 100% HS vận động liên tục, tránh dồn ứ 1 hàng dài.',
      task: 'Tăng tiến theo bậc: Không dụng cụ/tại chỗ → Có dụng cụ chậm theo cặp → Di chuyển có áp lực thời gian hoặc đấu tập tình huống (2v2/3v3/4v4).',
      equipment:
        domain === 'badminton' || domain === 'shuttlecock'
          ? 'Điều chỉnh khoảng cách tới lưới/vạch mục tiêu; dùng cầu tốc độ chậm hơn cho nhóm mới tập và ô đích hẹp hơn cho nhóm giỏi.'
          : domain === 'soccer' || domain === 'basketball'
            ? 'Dùng bóng cỡ phù hợp nam/nữ (bóng rổ size 6/7, bóng đá size 4/5); mở rộng hoặc thu hẹp ô ghi điểm theo trình độ.'
            : 'Điều chỉnh độ cao xà/cự li chạy/trọng lượng bóng ném phù hợp thể trạng nam – nữ và sức khỏe từng HS.',
      people: 'Phân nhóm theo trình độ kỹ năng hoặc nam/nữ khi cần; HS có vấn đề sức khỏe tạm thời đảm nhận vai trò ghi chép Rubric, bấm giờ, quan sát lỗi sai cho nhóm.',
      emerging: 'Thực hiện đúng cấu trúc cơ bản ở tốc độ chậm – trung bình, giảm cự li hoặc áp lực phòng thủ để tạo sự tự tin.',
      proficient: 'Thực hiện ổn định kỹ thuật ở tốc độ chuẩn, tự sửa được lỗi sai phổ biến và phối hợp nhịp nhàng trong nhóm.',
      extending: 'Kết hợp tổ hợp kỹ – chiến thuật trong đấu tập áp lực cao, đọc khoảng trống tốt và hướng dẫn sửa lỗi cho bạn.'
    };
  }

  // THPT
  return {
    space: 'Phân khu sân chuyên môn thành 4 trạm kỹ – chiến thuật + khu vực đấu tập thu nhỏ giúp tối đa số lần chạm bóng/cầu và kiểm soát an toàn.',
    task: 'Phân tầng theo độ phức tạp chiến thuật: Ổn định kỹ thuật cá nhân → Phối hợp 2–3 người có điều kiện (giới hạn số chạm/vùng ghi điểm) → Đấu tập đối kháng áp dụng luật thi đấu.',
    equipment: 'Chuẩn hóa bóng/cầu/lưới đúng tiêu chuẩn THPT (phân biệt chiều cao lưới hoặc cỡ bóng nam/nữ khi cần); kết hợp đồng hồ bấm giờ/bảng ghi điểm Rubric tại mỗi sân.',
    people: 'Tổ chức luân phiên 3 vai trò chuẩn mô hình Sport Education: Vận động viên – Huấn luyện viên đồng đẳng (Peer Coach) – Trọng tài/Thư ký thống kê.',
    emerging: 'Củng cố kỹ thuật nền tảng với tốc độ vừa phải, mục tiêu rộng hơn và có hướng dẫn trực tiếp từ GV/Peer Coach.',
    proficient: 'Thực hiện thuần thục kỹ thuật trong phối hợp nhóm, tuân thủ chiến thuật cơ bản và tự điều chỉnh nhịp tim/RPE.',
    extending: 'Làm chủ kỹ – chiến thuật nâng cao dưới áp lực thi đấu, điều phối đồng đội hiệu quả và phân tích sửa lỗi chính xác.'
  };
}

function buildRiskAssessment(
  level: ViEducationLevel,
  domain: LessonDomainKey,
  equipment?: string
): RiskAssessmentRowVi[] {
  const equipNote = equipment ? ` (${equipment.slice(0, 80)}${equipment.length > 80 ? '…' : ''})` : '';
  if (domain === 'theory') {
    return [
      {
        hazard: 'Tư thế ngồi học gù lưng, mỏi mắt khi quan sát bảng/màn chiếu kéo dài.',
        prevention: 'Sắp xếp ánh sáng đủ, xen kẽ hoạt động thảo luận đứng/di chuyển nhẹ sau mỗi 15 phút.',
        response: 'Cho HS vươn vai thư giãn 30 giây và điều chỉnh vị trí ngồi cho HS thị lực yếu.'
      },
      {
        hazard: 'Áp dụng sai kiến thức dinh dưỡng hoặc tự tập quá sức tại nhà.',
        prevention: 'GV chuẩn hóa rõ ranh giới an toàn và cảnh báo các sai lầm phổ biến trước khi giao bài.',
        response: 'Nhắc HS tham khảo GV/phụ huynh khi có bệnh lý nền trước khi tăng cường độ tập.'
      }
    ];
  }

  const baseVenueRisk: RiskAssessmentRowVi = {
    hazard: 'Mặt sân trơn ướt, có sỏi đá/vật sắc nhọn hoặc nắng nóng gây say nắng, mất nước.',
    prevention: 'Kiểm tra mặt sân trước tiết 5 phút; bắt buộc giày thể thao bám sân, nhắc bù nước ngụm nhỏ giữa quãng nghỉ.',
    response: 'Chuyển ngay sang khu vực có bóng mát/nhà đa năng nếu thời tiết xấu; dừng tập cho HS chóng mặt, đưa vào chỗ mát sơ cứu.'
  };

  const domainSpecific: RiskAssessmentRowVi =
    domain === 'badminton'
      ? {
          hazard: 'Va chạm vợt cầu lông vào bạn đứng gần hoặc cầu bay vào vùng mắt.',
          prevention: 'Quy định vùng an toàn khi vung vợt tối thiểu 2m mỗi bên; không quay lưng đột ngột khi bạn đang phát/đập cầu.',
          response: 'Thổi còi dừng ngay nếu sân quá chật; chườm lạnh và báo y tế trường nếu bị va đập mắt/khớp.'
        }
      : domain === 'throw'
        ? {
            hazard: 'Bóng/dụng cụ ném rơi trúng người do tập hợp sai hướng hoặc nhặt dụng cụ quá sớm.',
            prevention: '100% HS đứng sau vạch an toàn, ném cùng 1 hướng theo hiệu lệnh còi; chỉ đi nhặt bóng khi toàn lượt đã kết thúc.',
            response: 'Thổi còi khẩn cấp dừng toàn bộ lượt ném ngay khi có HS bước vào vùng rơi.'
          }
        : domain === 'jump'
          ? {
              hazard: 'Lật cổ chân, đau gối hoặc trượt ngã tại ván giậm nhảy/hố cát/đệm nhảy.',
              prevention: 'Xới tơi hố cát hoặc kiểm tra độ cố định của đệm; khởi động kỹ cổ chân – gối – hông và dạy kỹ thuật tiếp đất khuỵu gối êm.',
              response: 'Dừng tập ngay nếu HS đau nhói cổ chân/gối; áp dụng sơ cứu R.I.C.E (nghỉ – chườm lạnh – băng nhẹ – kê cao) và báo y tế.'
            }
          : domain === 'soccer' || domain === 'basketball' || domain === 'volleyball' || domain === 'shuttlecock' || domain === 'general_ball'
            ? {
                hazard: `Va chạm thân thể khi tranh chấp bóng/cầu hoặc giẫm lên bóng lăn tự do trên sân${equipNote}.`,
                prevention: 'Chia biên sân bằng cọc tiêu rõ ràng; cấm xoạc bóng/đẩy người; bóng không sử dụng phải đặt vào rổ/góc cố định.',
                response: 'Dừng trận đấu tập ngay khi có va chạm hoặc bóng lăn vào chân; kiểm tra tình trạng HS trước khi tiếp tục.'
              }
            : {
                hazard: `Căng cơ, chuột rút hoặc va chạm khi đổi hướng/chạy tốc độ cao${equipNote}.`,
                prevention: 'Khởi động động đầy đủ 6–8 phút tăng dần nhịp tim; phân làn chạy riêng biệt, giữ cự li giãn cách an toàn.',
                response: 'Giảm cường độ ngay khi HS có dấu hiệu hụt hơi/đau cơ; giãn cơ tĩnh nhẹ, uống nước và nghỉ quan sát.'
              };

  const healthScreeningRisk: RiskAssessmentRowVi = {
    hazard:
      level === 'primary'
        ? 'HS nhỏ tuổi ngại báo mệt, buộc dây giày lỏng hoặc tiền sử hen/tim mạch.'
        : 'HS gắng sức vượt ngưỡng (RPE > 9), bỏ bữa sáng hoặc chấn thương cũ tái phát.',
    prevention: 'Điểm danh sàng lọc sức khỏe đầu giờ (giơ tay báo riêng GV), kiểm tra dây giày và trang phục gọn gàng.',
    response: 'Chuyển ngay HS có biểu hiện mệt sang vai trò hỗ trợ nhẹ/quan sát và liên hệ phòng y tế nhà trường.'
  };

  return [baseVenueRisk, domainSpecific, healthScreeningRisk];
}

function buildRubric(
  level: ViEducationLevel,
  domain: LessonDomainKey
): RubricCriterionVi[] {
  if (domain === 'theory') {
    return [
      {
        criterion: 'Hiểu biết kiến thức khoa học',
        code: level === 'primary' ? 'Tiêu chí 1' : 'IB Crit. A',
        level1: 'Nhớ được 1 phần kiến thức, còn nhầm lẫn khái niệm.',
        level2: 'Trình bày đúng nội dung cơ bản theo SGK.',
        level3: 'Giải thích rõ nguyên nhân – tác dụng và lấy được ví dụ đúng.',
        level4: 'Phân tích sắc bén, liên hệ đa chiều với sức khỏe và thực tiễn.'
      },
      {
        criterion: 'Vận dụng & Lập kế hoạch rèn luyện',
        code: level === 'primary' ? 'Tiêu chí 2' : 'IB Crit. B',
        level1: 'Chưa liên hệ được vào sinh hoạt hằng ngày.',
        level2: 'Đề xuất được 1–2 hành động áp dụng đơn giản.',
        level3: 'Xây dựng được kế hoạch tự rèn luyện rõ thời gian, nội dung.',
        level4: 'Kế hoạch khoa học (đủ FITT/dinh dưỡng), khả thi và có cách tự theo dõi.'
      },
      {
        criterion: 'Hợp tác & Phản biện nhóm',
        code: level === 'primary' ? 'Tiêu chí 3' : 'IB Crit. D',
        level1: 'Tham gia thụ động, ít phát biểu.',
        level2: 'Hoàn thành phần việc được giao trong nhóm.',
        level3: 'Tích cực thảo luận, lắng nghe và đóng góp ý kiến xây dựng.',
        level4: 'Dẫn dắt nhóm hiệu quả, phản biện lịch sự và tự rút ra bài học sâu.'
      }
    ];
  }

  if (level === 'primary') {
    return [
      {
        criterion: 'Kỹ thuật & Tư thế vận động (SHAPE S1)',
        code: 'Vận động',
        level1: 'Cần GV nhắc từng nhịp, còn sai hướng hoặc mất thăng bằng.',
        level2: 'Thực hiện được động tác cơ bản, thỉnh thoảng còn lỡ nhịp.',
        level3: 'Thực hiện đúng kỹ thuật, đều nhịp, giữ tư thế đẹp và ổn định.',
        level4: 'Thực hiện thuần thục, linh hoạt và có thể làm mẫu cho tổ.'
      },
      {
        criterion: 'Không gian, An toàn & Trò chơi (SHAPE S2)',
        code: 'Vận dụng',
        level1: 'Đôi khi còn đứng quá sát bạn hoặc quên luật chơi.',
        level2: 'Giữ được khoảng cách an toàn, tham gia trò chơi theo hướng dẫn.',
        level3: 'Di chuyển khéo léo vào khoảng trống, áp dụng kỹ năng tốt vào trò chơi.',
        level4: 'Xử lý tình huống nhanh nhạy, hỗ trợ đồng đội phối hợp rất ăn ý.'
      },
      {
        criterion: 'Thái độ, Hợp tác & Trung thực (SHAPE S4)',
        code: 'Phẩm chất',
        level1: 'Cần nhắc nhở về trật tự và tuân thủ hiệu lệnh.',
        level2: 'Tham gia nghiêm túc, tôn trọng luật chơi và thu dọn dụng cụ.',
        level3: 'Hào hứng tập luyện, biết cổ vũ bạn và tự giác tuân thủ an toàn.',
        level4: 'Gương mẫu, chủ động giúp đỡ bạn yếu hơn và lan tỏa tinh thần Fair-Play.'
      }
    ];
  }

  // THCS & THPT (IB MYP / IGCSE aligned 4 criteria)
  return [
    {
      criterion: 'Hiểu biết kỹ thuật, luật & an toàn',
      code: 'Crit. A (Kiến thức)',
      level1: 'Mô tả sơ lược, còn nhầm luật hoặc lỗi sai cơ bản.',
      level2: 'Nêu đúng trình tự kỹ thuật và quy tắc an toàn chính.',
      level3: 'Giải thích rõ trọng tâm kỹ thuật và chỉ ra được lỗi sai cần sửa.',
      level4: 'Phân tích chính xác cơ chế kỹ – chiến thuật và áp dụng luật thành thạo.'
    },
    {
      criterion: 'Thực hiện kỹ thuật & Vận dụng chiến thuật',
      code: 'Crit. C (Thực hành)',
      level1: 'Thực hiện rời rạc, hiệu quả thấp khi tăng tốc độ.',
      level2: 'Đúng kỹ thuật cơ bản trong điều kiện tập tĩnh/chậm.',
      level3: 'Thực hiện ổn định, phối hợp tốt trong nhóm và đấu tập tình huống.',
      level4: 'Kỹ thuật chuẩn xác, xử lý chiến thuật thông minh dưới áp lực thi đấu.'
    },
    {
      criterion: 'Tự điều chỉnh thể lực & Cường độ (MVPA/RPE)',
      code: 'Crit. B (Thể lực)',
      level1: 'Chưa hoàn thành đủ lượng vận động hoặc tập sai nhịp thở.',
      level2: 'Hoàn thành khối lượng cơ bản, biết khởi động và thả lỏng.',
      level3: 'Duy trì cường độ ổn định (RPE 5–8), tự điều phối sức hợp lý.',
      level4: 'Tối ưu hóa hiệu suất vận động, chủ động duy trì thói quen rèn luyện.'
    },
    {
      criterion: 'Hợp tác, Fair-Play & Phản tư tiến bộ',
      code: 'Crit. D (Phản tư)',
      level1: 'Ít tương tác với nhóm, chưa nhận ra điểm cần cải thiện.',
      level2: 'Hợp tác đúng vai trò, tôn trọng luật và nhận xét đơn giản.',
      level3: 'Góp ý đồng đẳng tích cực, nêu rõ 1 điểm mạnh và 1 mục tiêu cải thiện.',
      level4: 'Thể hiện vai trò lãnh đạo/trọng tài công bằng và lập kế hoạch tự tiến bộ rõ ràng.'
    }
  ];
}

function buildExitTicketPrompts(
  level: ViEducationLevel,
  shortTitle: string
): string[] {
  if (level === 'primary') {
    return [
      `Giơ tay đánh giá nhanh (1–5 ngón tay): Em thấy mình tự tin thực hiện "${shortTitle}" ở mức mấy?`,
      `Chia sẻ 1 câu với bạn bên cạnh: Hôm nay em làm tốt nhất điểm nào và buổi sau em muốn cố gắng thêm điều gì?`
    ];
  }
  if (level === 'thcs') {
    return [
      `Tự chấm mức gắng sức RPE (1–10) của em trong tiết học hôm nay là bao nhiêu? Có phù hợp sức mình chưa?`,
      `Nêu 1 lỗi kỹ thuật của "${shortTitle}" mà em đã sửa được hôm nay (hoặc muốn khắc phục ở tiết tới) và 1 lời khen cho bạn tập cặp.`
    ];
  }
  return [
    `Ghi nhanh vào Nhật ký rèn luyện (30 giây): Mức RPE trung bình / nhịp tim sau HĐ3 và 1 điều chỉnh kỹ – chiến thuật quan trọng nhất của "${shortTitle}".`,
    `Cam kết áp dụng FITT tuần này: Em sẽ dành bao nhiêu phút và chọn bài tập bổ trợ nào ngoài giờ để nâng cao hiệu quả?`
  ];
}

export function buildInternationalStandardPackVi(
  input: BuildIntlViPackInput
): InternationalViStandardPack {
  const domain = detectLessonDomain(input);
  const shortTitle = cleanLessonLabel(input.lessonTitle);

  const frameworkBadge =
    input.level === 'primary'
      ? 'Chuẩn Quốc tế Tiểu học (IB PYP · SHAPE Elementary · UNESCO QPE)'
      : input.level === 'thcs'
        ? 'Chuẩn Quốc tế THCS (IB MYP PHE · TGfU/GCA · SHAPE Middle)'
        : 'Chuẩn Quốc tế THPT (IGCSE PE · IB PHE Senior · Khoa học Thể thao)';

  const standardAlignment =
    input.level === 'primary'
      ? `Ánh xạ chuẩn: SHAPE S1 (Kỹ năng vận động) · S2 (Nhận thức không gian) · S4 (Hợp tác & An toàn) | Lớp ${input.grade}`
      : input.level === 'thcs'
        ? `Ánh xạ chuẩn: IB MYP Criteria A–D · Tiếp cận chiến thuật trò chơi (TGfU) · SHAPE Middle S1–S4 | Lớp ${input.grade}`
        : `Ánh xạ chuẩn: IGCSE PE / IB PHE · Khoa học Thể thao (FITT · RPE · Nhịp tim) · Sport Education | Lớp ${input.grade}`;

  const mvpaAndPhysiology =
    domain === 'theory'
      ? {
          mvpaTarget: 'Tương tác chủ động ≥ 70% thời lượng tiết (thảo luận nhóm, xử lý tình huống, báo cáo phản biện).',
          rpeTarget: 'Trạng thái học tập tích cực (không yêu cầu gắng sức thể chất); xen kẽ vận động nhẹ 1 phút giữa giờ.',
          fittOrHeartRate:
            input.level === 'thpt'
              ? 'Khung FITT hướng dẫn tự tập: 3–5 buổi/tuần · Cường độ 60–80% HRmax (RPE 6–7) · 30–45 phút/buổi · Phối hợp sức bền & chuyên môn.'
              : 'Nguyên tắc an toàn sinh lý: Uống đủ nước, không tập ngay sau ăn no, luôn đủ 3 phần Khởi động – Trọng tâm – Hồi tĩnh.'
        }
      : input.level === 'primary'
        ? {
            mvpaTarget: 'MVPA ≥ 50% thời lượng tiết (~18–20 phút vận động thực tế), chia tối thiểu 4 tổ tập song song để giảm chờ lượt.',
            rpeTarget: 'Cảm nhận vận động vui khỏe – vừa sức (RPE 4–6/10: thở nhanh hơn bình thường nhưng vẫn nói chuyện được).',
            fittOrHeartRate: 'Tần suất khuyến nghị UNESCO/WHO cho trẻ Tiểu học: tích lũy ≥ 60 phút vận động vui chơi mỗi ngày.'
          }
        : input.level === 'thcs'
          ? {
              mvpaTarget: 'MVPA ≥ 55% thời lượng tiết (~25 phút vận động thực tế), ưu tiên trạm luyện tập & trò chơi nhóm nhỏ.',
              rpeTarget: 'Thang gắng sức RPE mục tiêu: Khởi động 3–4/10 · Luyện tập/Đấu tập 5–7/10 · Hồi tĩnh 2/10.',
              fittOrHeartRate: 'Vùng nhịp tim vận động an toàn THCS: khoảng 125–160 nhịp/phút (~60–78% HRmax), kết hợp quãng nghỉ hồi phục 1–2 phút.'
            }
          : {
              mvpaTarget: 'MVPA ≥ 55–60% thời lượng tiết (~25–27 phút vận động thực tế cường độ trung bình – khá).',
              rpeTarget: 'Thang gắng sức RPE mục tiêu: Khởi động 4/10 · Luyện tập/Đấu tập 6–8/10 · Hồi tĩnh 2–3/10.',
              fittOrHeartRate:
                'Vùng nhịp tim mục tiêu THPT (60–80% HRmax ≈ 122–163 nhịp/phút) · Tự tập theo khung FITT: 3–4 buổi/tuần, 30–45 phút/buổi.'
            };

  const peerCheckCue =
    input.level === 'primary'
      ? 'Đánh giá đồng đẳng (Cặp đôi 2 bạn): Áp dụng quy tắc "2 Sao – 1 Điều ước" (khen 2 điểm bạn làm tốt + góp ý nhẹ nhàng 1 điểm để bạn làm đẹp hơn).'
      : input.level === 'thcs'
        ? 'Đánh giá đồng đẳng (Peer Assessment): Bạn quan sát kiểm tra 3 điểm chốt kỹ thuật trong HĐ3, góp ý cụ thể 1 điểm đạt và 1 lỗi cần sửa ngay giữa các lượt tập.'
        : 'Đánh giá đồng đẳng & Peer Coaching: Luân phiên đóng vai Huấn luyện viên – Vận động viên, chấm nhanh theo Rubric Criteria C và phản hồi dựa trên quan sát thực tế.';

  return {
    level: input.level,
    grade: input.grade,
    frameworkBadge,
    standardAlignment,
    inquiryQuestion: buildInquiryQuestion(input.level, input.grade, domain, shortTitle),
    successCriteria: buildSuccessCriteria(input.level, input.grade, domain, shortTitle),
    mvpaAndPhysiology,
    stepDifferentiation: buildStepDifferentiation(input.level, input.grade, domain),
    riskAssessment: buildRiskAssessment(input.level, domain, input.equipment),
    rubric: buildRubric(input.level, domain),
    exitTicketPrompts: buildExitTicketPrompts(input.level, shortTitle),
    peerCheckCue
  };
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renders the International-Standard Vi Appendix as clean Times New Roman HTML
 * ready for A4 Print, PDF, and Microsoft Word (.doc) export without breaking CV 2345 / CV 5512 layout.
 */
export function renderInternationalStandardPackHtml(pack: InternationalViStandardPack): string {
  const criteriaList = pack.successCriteria
    .map((c) => `<div style="margin:2px 0 2px 12px;">✓ ${escapeHtml(c)}</div>`)
    .join('');

  const riskRows = pack.riskAssessment
    .map(
      (r) => `
      <tr>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;width:32%;">${escapeHtml(r.hazard)}</td>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;width:36%;">${escapeHtml(r.prevention)}</td>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;width:32%;">${escapeHtml(r.response)}</td>
      </tr>`
    )
    .join('');

  const rubricRows = pack.rubric
    .map(
      (r) => `
      <tr>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;font-weight:bold;width:20%;">${escapeHtml(r.criterion)}<br/><span style="font-weight:normal;font-style:italic;font-size:10pt;">(${escapeHtml(r.code)})</span></td>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;width:20%;">${escapeHtml(r.level1)}</td>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;width:20%;">${escapeHtml(r.level2)}</td>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;width:20%;">${escapeHtml(r.level3)}</td>
        <td style="border:1px solid #333;padding:4px 6px;vertical-align:top;width:20%;">${escapeHtml(r.level4)}</td>
      </tr>`
    )
    .join('');

  const exitList = pack.exitTicketPrompts
    .map((p, idx) => `<div style="margin:2px 0 2px 12px;">${idx + 1}. ${escapeHtml(p)}</div>`)
    .join('');

  return `
    <div style="margin-top:12px; padding:8px 10px; border:1px solid #475569; background:#f8fafc; page-break-inside:avoid;">
      <div style="font-weight:bold; font-size:11.5pt; text-transform:uppercase; color:#0f172a; border-bottom:1px solid #cbd5e1; padding-bottom:4px; margin-bottom:6px;">
        PHỤ LỤC CHUẨN TRƯỜNG HỌC QUỐC TẾ — ${escapeHtml(pack.frameworkBadge)}
      </div>
      <div style="font-size:10.5pt; font-style:italic; color:#334155; margin-bottom:6px;">
        ${escapeHtml(pack.standardAlignment)}
      </div>

      <div style="font-size:11pt; margin-bottom:5px;">
        <strong>1. Câu hỏi định hướng tìm tòi (Inquiry Question):</strong> ${escapeHtml(pack.inquiryQuestion)}
      </div>

      <div style="font-size:11pt; margin-bottom:6px;">
        <strong>2. Tiêu chí thành công của học sinh (Success Criteria — "Em có thể..."):</strong>
        ${criteriaList}
      </div>

      <div style="font-size:11pt; margin-bottom:6px;">
        <strong>3. Chỉ số vận động &amp; Sinh lý (MVPA · RPE · FITT):</strong>
        <div style="margin:2px 0 2px 12px;">• <em>Thời lượng vận động tích cực:</em> ${escapeHtml(pack.mvpaAndPhysiology.mvpaTarget)}</div>
        <div style="margin:2px 0 2px 12px;">• <em>Mức gắng sức (RPE):</em> ${escapeHtml(pack.mvpaAndPhysiology.rpeTarget)}</div>
        <div style="margin:2px 0 2px 12px;">• <em>Nhịp tim / Khuyến nghị rèn luyện:</em> ${escapeHtml(pack.mvpaAndPhysiology.fittOrHeartRate)}</div>
      </div>

      <div style="font-size:11pt; margin-bottom:6px;">
        <strong>4. Phân hóa dạy học theo mô hình STEP &amp; 3 bậc năng lực:</strong>
        <div style="margin:2px 0 2px 12px;">• <strong>S (Không gian):</strong> ${escapeHtml(pack.stepDifferentiation.space)}</div>
        <div style="margin:2px 0 2px 12px;">• <strong>T (Nhiệm vụ):</strong> ${escapeHtml(pack.stepDifferentiation.task)}</div>
        <div style="margin:2px 0 2px 12px;">• <strong>E (Dụng cụ):</strong> ${escapeHtml(pack.stepDifferentiation.equipment)}</div>
        <div style="margin:2px 0 2px 12px;">• <strong>P (Nhóm/Hòa nhập):</strong> ${escapeHtml(pack.stepDifferentiation.people)}</div>
        <div style="margin:3px 0 2px 12px;"><em>Phân tầng năng lực:</em> (a) <strong>Đang hình thành:</strong> ${escapeHtml(pack.stepDifferentiation.emerging)} | (b) <strong>Đạt chuẩn:</strong> ${escapeHtml(pack.stepDifferentiation.proficient)} | (c) <strong>Nâng cao:</strong> ${escapeHtml(pack.stepDifferentiation.extending)}</div>
      </div>

      <div style="font-size:11pt; margin-bottom:6px;">
        <strong>5. Bảng đánh giá rủi ro &amp; An toàn sân bãi (Risk Assessment):</strong>
        <table style="width:100%; border-collapse:collapse; margin-top:4px; font-size:10.5pt; background:#ffffff;">
          <thead>
            <tr style="background:#e2e8f0;">
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Mối nguy tiềm ẩn</th>
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Biện pháp phòng ngừa</th>
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Phương án xử lý</th>
            </tr>
          </thead>
          <tbody>${riskRows}</tbody>
        </table>
      </div>

      <div style="font-size:11pt; margin-bottom:6px;">
        <strong>6. Thang Rubric đánh giá định lượng 4 mức (IB / SHAPE):</strong>
        <table style="width:100%; border-collapse:collapse; margin-top:4px; font-size:10pt; background:#ffffff;">
          <thead>
            <tr style="background:#e2e8f0;">
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Tiêu chí</th>
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Mức 1 · Đang hình thành (1–2)</th>
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Mức 2 · Đạt cơ bản (3–4)</th>
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Mức 3 · Thành thạo (5–6)</th>
              <th style="border:1px solid #333;padding:4px 6px;text-align:left;">Mức 4 · Nổi trội (7–8)</th>
            </tr>
          </thead>
          <tbody>${rubricRows}</tbody>
        </table>
      </div>

      <div style="font-size:11pt;">
        <strong>7. Đánh giá đồng đẳng &amp; Vé phản tư cuối tiết (Exit Ticket — 2 phút):</strong>
        <div style="margin:2px 0 2px 12px;">• ${escapeHtml(pack.peerCheckCue)}</div>
        ${exitList}
      </div>
    </div>
  `;
}

/**
 * Renders the International-Standard Vi Appendix as clean OOXML paragraphs & tables
 * for native Microsoft Word (.docx) builders across Primary, THCS, and THPT.
 */
export function buildInternationalStandardPackDocxXml(pack: InternationalViStandardPack): string[] {
  const escXml = (s: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const p = (
    text: string,
    opts?: { bold?: boolean; italic?: boolean; sizePt?: number; indentPt?: number; spaceBeforePt?: number; spaceAfterPt?: number }
  ) => {
    const sz = Math.round((opts?.sizePt ?? 11) * 2);
    const before = Math.round((opts?.spaceBeforePt ?? 2) * 20);
    const after = Math.round((opts?.spaceAfterPt ?? 2) * 20);
    const ind = opts?.indentPt ? `<w:ind w:left="${Math.round(opts.indentPt * 20)}"/>` : '';
    return `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="264" w:lineRule="auto"/>${ind}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${opts?.bold ? '<w:b/>' : ''}${opts?.italic ? '<w:i/>' : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escXml(text)}</w:t></w:r></w:p>`;
  };

  const makeCell = (text: string, widthTwips: number, isHeader = false) =>
    `<w:tc><w:tcPr><w:tcW w:w="${widthTwips}" w:type="dxa"/>${isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/>' : ''}<w:tcMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tcMar></w:tcPr>${p(text, { bold: isHeader, sizePt: 10, spaceBeforePt: 0, spaceAfterPt: 0 })}</w:tc>`;

  const makeTable = (headers: string[], rows: string[][], widths: number[]) => {
    const grid = widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('');
    const headerTr = `<w:tr>${headers.map((h, i) => makeCell(h, widths[i], true)).join('')}</w:tr>`;
    const bodyTrs = rows
      .map((row) => `<w:tr>${row.map((cell, i) => makeCell(cell, widths[i], false)).join('')}</w:tr>`)
      .join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="334155"/><w:left w:val="single" w:sz="4" w:space="0" w:color="334155"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="334155"/><w:right w:val="single" w:sz="4" w:space="0" w:color="334155"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="334155"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="334155"/></w:tblBorders></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${headerTr}${bodyTrs}</w:tbl>`;
  };

  const parts: string[] = [];
  parts.push(
    p(`PHỤ LỤC CHUẨN TRƯỜNG HỌC QUỐC TẾ — ${pack.frameworkBadge.toUpperCase()}`, {
      bold: true,
      sizePt: 11.5,
      spaceBeforePt: 8,
      spaceAfterPt: 2
    })
  );
  parts.push(p(pack.standardAlignment, { italic: true, sizePt: 10.5, spaceAfterPt: 4 }));
  parts.push(p(`1. Câu hỏi định hướng tìm tòi (Inquiry Question): ${pack.inquiryQuestion}`, { sizePt: 11 }));
  parts.push(p('2. Tiêu chí thành công của học sinh (Success Criteria — "Em có thể..."):', { bold: true, sizePt: 11 }));
  for (const sc of pack.successCriteria) {
    parts.push(p(`✓ ${sc}`, { sizePt: 11, indentPt: 12 }));
  }

  parts.push(p('3. Chỉ số vận động & Sinh lý (MVPA · RPE · FITT):', { bold: true, sizePt: 11, spaceBeforePt: 4 }));
  parts.push(p(`• Thời lượng vận động tích cực: ${pack.mvpaAndPhysiology.mvpaTarget}`, { sizePt: 11, indentPt: 12 }));
  parts.push(p(`• Mức gắng sức (RPE): ${pack.mvpaAndPhysiology.rpeTarget}`, { sizePt: 11, indentPt: 12 }));
  parts.push(p(`• Nhịp tim / Khuyến nghị rèn luyện: ${pack.mvpaAndPhysiology.fittOrHeartRate}`, { sizePt: 11, indentPt: 12 }));

  parts.push(p('4. Phân hóa dạy học theo mô hình STEP & 3 bậc năng lực:', { bold: true, sizePt: 11, spaceBeforePt: 4 }));
  parts.push(p(`• S (Không gian): ${pack.stepDifferentiation.space}`, { sizePt: 11, indentPt: 12 }));
  parts.push(p(`• T (Nhiệm vụ): ${pack.stepDifferentiation.task}`, { sizePt: 11, indentPt: 12 }));
  parts.push(p(`• E (Dụng cụ): ${pack.stepDifferentiation.equipment}`, { sizePt: 11, indentPt: 12 }));
  parts.push(p(`• P (Nhóm/Hòa nhập): ${pack.stepDifferentiation.people}`, { sizePt: 11, indentPt: 12 }));
  parts.push(
    p(
      `• Phân tầng 3 bậc — Đang hình thành: ${pack.stepDifferentiation.emerging} | Đạt chuẩn: ${pack.stepDifferentiation.proficient} | Nâng cao: ${pack.stepDifferentiation.extending}`,
      { sizePt: 10.5, italic: true, indentPt: 12 }
    )
  );

  parts.push(p('5. Bảng đánh giá rủi ro & An toàn sân bãi (Risk Assessment):', { bold: true, sizePt: 11, spaceBeforePt: 4 }));
  parts.push(
    makeTable(
      ['Mối nguy tiềm ẩn', 'Biện pháp phòng ngừa', 'Phương án xử lý'],
      pack.riskAssessment.map((r) => [r.hazard, r.prevention, r.response]),
      [3000, 3400, 3000]
    )
  );

  parts.push(p('6. Thang Rubric đánh giá định lượng 4 mức (IB / SHAPE):', { bold: true, sizePt: 11, spaceBeforePt: 6 }));
  parts.push(
    makeTable(
      ['Tiêu chí', 'Mức 1 (1–2)', 'Mức 2 (3–4)', 'Mức 3 (5–6)', 'Mức 4 (7–8)'],
      pack.rubric.map((r) => [`${r.criterion} (${r.code})`, r.level1, r.level2, r.level3, r.level4]),
      [2000, 1850, 1850, 1850, 1850]
    )
  );

  parts.push(p('7. Đánh giá đồng đẳng & Vé phản tư cuối tiết (Exit Ticket — 2 phút):', { bold: true, sizePt: 11, spaceBeforePt: 6 }));
  parts.push(p(`• ${pack.peerCheckCue}`, { sizePt: 11, indentPt: 12 }));
  pack.exitTicketPrompts.forEach((prompt, idx) => {
    parts.push(p(`${idx + 1}. ${prompt}`, { sizePt: 11, indentPt: 12 }));
  });

  return parts;
}

/* ============================================================================
 * DUAL-STANDARD AUDIT ENGINE (VIETNAM CV 2345 / CV 5512 + INTERNATIONAL IB/SHAPE)
 * ============================================================================ */

export type AuditCheckStatus = 'pass' | 'partial' | 'missing';

export interface AuditEvidenceItem {
  source: string;
  excerpt: string;
  kind?: 'lesson' | 'appendix_active' | 'appendix_preview';
}

export interface StandardAuditCheckItem {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  status: AuditCheckStatus;
  detail: string;
  evidences: AuditEvidenceItem[];
  suggestion?: string;
}

export interface LessonStandardDiffRow {
  aspect: string;
  currentVnStatus: string;
  internationalUpgrade: string;
}

export interface LessonAuditEvidenceSnapshot {
  objectivesExcerpt?: string;
  competenciesExcerpt?: string;
  inclusiveExcerpt?: string;
  integrationExcerpt?: string;
  equipmentExcerpt?: string;
  structureItems?: string[];
  lvdExcerpts?: string[];
  totalMinutesLabel?: string;
  visualsSummary?: string;
  drillsOrErrorsExcerpt?: string;
  reflectionExcerpt?: string;
  assessmentExcerpt?: string;
}

export interface DualStandardAuditInput extends BuildIntlViPackInput {
  week?: number;
  period?: number;
  hasObjectives: boolean;
  hasCompetenciesAndQualities: boolean;
  hasInclusiveSupport: boolean;
  hasIntegrations: boolean;
  hasEquipmentAndVenue: boolean;
  activityOrRowCount: number;
  hasQuantifiedLvd: boolean;
  hasVisualsOrFormations: boolean;
  hasCommonErrorsOrDrills: boolean;
  hasReflectionSection: boolean;
  intlAppendixAttached: boolean;
  bodyTextSample?: string;
  evidence?: LessonAuditEvidenceSnapshot;
}

export interface FeasibilityCheckItem {
  id: string;
  dimension: string;
  status: AuditCheckStatus;
  score: number;
  maxScore: number;
  lessonEvidence: string;
  practicalProof: string;
}

export interface FacilityScenarioProof {
  tierCode: 'full' | 'standard' | 'constrained';
  tierTitle: string;
  schoolContext: string;
  spaceAndEquipmentPlan: string;
  organizationMethod: string;
  expectedOutcome: string;
}

export interface PracticalFeasibilityReport {
  levelLabel: string;
  targetDurationMinutes: number;
  typicalClassSize: string;
  feasibilityScore: number;
  feasibilityRank: string;
  lessonContextSummary: string;
  checks: FeasibilityCheckItem[];
  facilityScenarios: FacilityScenarioProof[];
  verificationChecklist: string[];
}

export interface DualStandardAuditReport {
  vnFrameworkName: string;
  vnScore: number; // 0..10 rounded to 1 decimal
  vnRankLabel: string;
  vnChecks: StandardAuditCheckItem[];
  intlFrameworkName: string;
  intlScore: number; // 0..10 actual current score
  intlScoreWithAppendix: number; // 0..10 score when standalone/inline International Appendix is attached
  intlRankLabel: string;
  intlChecks: StandardAuditCheckItem[];
  keyDifferences: LessonStandardDiffRow[];
  feasibility: PracticalFeasibilityReport;
}

export function cleanAuditExcerpt(raw: string | undefined | null, maxLen = 195): string {
  if (!raw) return '';
  const cleaned = String(raw)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[•\-–—*\s]+/, '')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.65 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function extractMinutesTotalLabel(values: Array<string | undefined | null>): string | undefined {
  let minSum = 0;
  let maxSum = 0;
  let matchedCount = 0;

  for (const val of values) {
    if (!val) continue;
    const str = String(val);
    const rangeMatch = str.match(/(\d{1,2})\s*[-–~]\s*(\d{1,2})\s*(?:phút|ph|p\b|'|’)/i);
    if (rangeMatch) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      if (a > 0 && b >= a && b <= 45) {
        minSum += a;
        maxSum += b;
        matchedCount++;
        continue;
      }
    }
    const singleMatch = str.match(/(\d{1,2})\s*(?:phút|ph\b|'|’)/i);
    if (singleMatch) {
      const a = Number(singleMatch[1]);
      if (a > 0 && a <= 45) {
        minSum += a;
        maxSum += a;
        matchedCount++;
      }
    }
  }

  if (matchedCount === 0 || minSum <= 0) return undefined;
  return minSum === maxSum ? `~${minSum} phút` : `~${minSum}–${maxSum} phút`;
}

function scoreToRankVi(score: number): string {
  if (score >= 9.0) return 'Xuất sắc';
  if (score >= 8.0) return 'Tốt';
  if (score >= 6.5) return 'Đạt khá';
  if (score >= 5.0) return 'Đạt cơ bản';
  return 'Cần bổ sung';
}

function round1(val: number): number {
  return Math.round(Math.min(10, Math.max(0, val)) * 10) / 10;
}

export function auditLessonPlanDualStandardsVi(
  input: DualStandardAuditInput
): DualStandardAuditReport {
  const sample = (input.bodyTextSample || '').toLowerCase();
  const isPrimary = input.level === 'primary';
  const isThcs = input.level === 'thcs';
  const ev = input.evidence || {};
  const pack = buildInternationalStandardPackVi(input);

  const vnFrameworkName = isPrimary
    ? `Chuẩn Việt Nam · Công văn 2345 (Tiểu học · Lớp ${input.grade})`
    : isThcs
      ? `Chuẩn Việt Nam · Công văn 5512 (THCS · Lớp ${input.grade})`
      : `Chuẩn Việt Nam · Công văn 5512 (THPT · Lớp ${input.grade})`;

  const intlFrameworkName = isPrimary
    ? `Chuẩn Quốc tế · IB PYP / SHAPE Elementary (Lớp ${input.grade})`
    : isThcs
      ? `Chuẩn Quốc tế · IB MYP PHE / TGfU (Lớp ${input.grade})`
      : `Chuẩn Quốc tế · IGCSE PE / IB PHE & FITT (Lớp ${input.grade})`;

  const objQuote = cleanAuditExcerpt(ev.objectivesExcerpt, 210);
  const compQuote = cleanAuditExcerpt(ev.competenciesExcerpt, 190);
  const incQuote = cleanAuditExcerpt(ev.inclusiveExcerpt, 195);
  const intQuote = cleanAuditExcerpt(ev.integrationExcerpt, 185);
  const eqQuote = cleanAuditExcerpt(ev.equipmentExcerpt || input.equipment, 195);
  const drillsQuote = cleanAuditExcerpt(ev.drillsOrErrorsExcerpt, 195);
  const reflectQuote = cleanAuditExcerpt(ev.reflectionExcerpt, 175);
  const assessQuote = cleanAuditExcerpt(ev.assessmentExcerpt, 185);
  const structItems = (ev.structureItems || []).filter(Boolean).slice(0, 6);
  const lvdItems = (ev.lvdExcerpts || []).filter(Boolean).slice(0, 5);
  const visualsText = cleanAuditExcerpt(ev.visualsSummary, 190);

  // --- 1. VIETNAM STANDARD AUDIT (Total 10.0 pts across 6 criteria) ---
  const vnChecks: StandardAuditCheckItem[] = [];

  // VN-1: Objectives, Competencies & Qualities (2.0 pts)
  const vnObjScore =
    input.hasObjectives && input.hasCompetenciesAndQualities
      ? 2.0
      : input.hasObjectives
        ? 1.3
        : 0.4;
  const vnObjEvidences: AuditEvidenceItem[] = [];
  if (objQuote) {
    vnObjEvidences.push({
      source: isPrimary ? 'Mục I.1 – Năng lực đặc thù' : 'Mục I.1 – Kiến thức & Năng lực đặc thù',
      excerpt: objQuote,
      kind: 'lesson'
    });
  }
  if (compQuote) {
    vnObjEvidences.push({
      source: 'Mục I.2 & I.3 – Năng lực chung & Phẩm chất',
      excerpt: compQuote,
      kind: 'lesson'
    });
  }
  vnChecks.push({
    id: 'vn_objectives',
    label: 'Mục tiêu: Kiến thức, Năng lực chung/đặc thù & Phẩm chất',
    score: vnObjScore,
    maxScore: 2.0,
    status: vnObjScore >= 1.9 ? 'pass' : vnObjScore >= 1.0 ? 'partial' : 'missing',
    detail:
      vnObjScore >= 1.9
        ? 'Đã kiểm chứng đủ 3 trục Yêu cầu cần đạt theo GDPT 2018 trực tiếp trong phần Mục tiêu bài dạy.'
        : 'Chưa đầy đủ cả 3 trục Kiến thức/Năng lực đặc thù, Năng lực chung và Phẩm chất.',
    evidences: vnObjEvidences,
    suggestion: vnObjScore < 1.9 ? 'Kiểm tra và điền đủ mục I. Yêu cầu cần đạt / Mục tiêu.' : undefined
  });

  // VN-2: Lesson Structure 4 phases / 4 activities (2.0 pts)
  const minExpectedRows = 4;
  const vnStructScore =
    input.activityOrRowCount >= minExpectedRows
      ? 2.0
      : input.activityOrRowCount >= 3
        ? 1.4
        : 0.6;
  const vnStructEvidences: AuditEvidenceItem[] = [];
  if (structItems.length > 0) {
    vnStructEvidences.push({
      source: isPrimary ? 'Bảng Tiến trình CV 2345 (Các phần/mục thực tế)' : 'Tiến trình 4 hoạt động CV 5512',
      excerpt: structItems.join(' → '),
      kind: 'lesson'
    });
  }
  vnChecks.push({
    id: 'vn_structure',
    label: isPrimary
      ? 'Cấu trúc 4 phần CV 2345 (Mở đầu – Khám phá – Luyện tập – Vận dụng)'
      : 'Tiến trình 4 hoạt động & 4 bước CV 5512 (HĐ1–HĐ4)',
    score: vnStructScore,
    maxScore: 2.0,
    status: vnStructScore >= 1.9 ? 'pass' : vnStructScore >= 1.2 ? 'partial' : 'missing',
    detail: `Ghi nhận ${input.activityOrRowCount} khối hoạt động/dòng nội dung trong giáo án này.`,
    evidences: vnStructEvidences,
    suggestion: vnStructScore < 1.9 ? 'Bổ sung đủ 4 phần/hoạt động theo đúng khung CV 2345/5512.' : undefined
  });

  // VN-3: Quantification (LVD & Time) (1.5 pts)
  const vnLvdScore = input.hasQuantifiedLvd ? 1.5 : 0.5;
  const vnLvdEvidences: AuditEvidenceItem[] = [];
  if (lvdItems.length > 0) {
    vnLvdEvidences.push({
      source: `Cột Lượng vận động (LVD)${ev.totalMinutesLabel ? ` · Ước tính tổng ${ev.totalMinutesLabel}` : ''}`,
      excerpt: lvdItems.join('  |  '),
      kind: 'lesson'
    });
  }
  vnChecks.push({
    id: 'vn_lvd',
    label: 'Định lượng thời gian & Lượng vận động (LVD)',
    score: vnLvdScore,
    maxScore: 1.5,
    status: vnLvdScore >= 1.4 ? 'pass' : 'partial',
    detail: input.hasQuantifiedLvd
      ? `Đã trích xuất được ${lvdItems.length || 1} mốc định lượng thời gian/số lần lặp trực tiếp trong bảng tiến trình.`
      : 'Chưa ghi rõ số phút và số lần lặp lại ở cột LVD.',
    evidences: vnLvdEvidences,
    suggestion: !input.hasQuantifiedLvd ? 'Bổ sung số phút và số lần tập vào cột LVD.' : undefined
  });

  // VN-4: Equipment, Venue & Safety (1.5 pts)
  const vnEquipScore = input.hasEquipmentAndVenue ? 1.5 : 0.7;
  const vnEquipEvidences: AuditEvidenceItem[] = [];
  if (eqQuote) {
    vnEquipEvidences.push({
      source: 'Mục II – Địa điểm & Thiết bị dạy học',
      excerpt: eqQuote,
      kind: 'lesson'
    });
  }
  vnChecks.push({
    id: 'vn_equipment',
    label: 'Địa điểm, thiết bị dạy học & học liệu (GV/HS)',
    score: vnEquipScore,
    maxScore: 1.5,
    status: vnEquipScore >= 1.4 ? 'pass' : 'partial',
    detail: input.hasEquipmentAndVenue
      ? 'Đã ghi cụ thể địa điểm tập luyện và đồ dùng chuẩn bị của GV – HS.'
      : 'Cần bổ sung chi tiết thiết bị GV – HS và yêu cầu sân tập.',
    evidences: vnEquipEvidences,
    suggestion: !input.hasEquipmentAndVenue ? 'Điền đầy đủ mục II. Đồ dùng/Thiết bị dạy học.' : undefined
  });

  // VN-5: Visuals/Formations + Integrations/Inclusive PE (2.0 pts)
  const vnMediaScore =
    (input.hasVisualsOrFormations ? 1.0 : 0.3) +
    (input.hasIntegrations ? 0.5 : 0.1) +
    (input.hasInclusiveSupport || input.hasCommonErrorsOrDrills ? 0.5 : 0.2);
  const vnMediaEvidences: AuditEvidenceItem[] = [];
  if (visualsText) {
    vnMediaEvidences.push({
      source: 'Hình ảnh minh họa & Sơ đồ đội hình trong bài',
      excerpt: visualsText,
      kind: 'lesson'
    });
  }
  if (intQuote) {
    vnMediaEvidences.push({
      source: 'Mục Tích hợp liên môn (NLS / KNS / BVMT / QPAN)',
      excerpt: intQuote,
      kind: 'lesson'
    });
  }
  if (incQuote) {
    vnMediaEvidences.push({
      source: 'Mục Hỗ trợ HS khuyết tật / Hòa nhập',
      excerpt: incQuote,
      kind: 'lesson'
    });
  } else if (drillsQuote) {
    vnMediaEvidences.push({
      source: 'Hướng dẫn sửa sai & Tổ chức luyện tập',
      excerpt: drillsQuote,
      kind: 'lesson'
    });
  }
  vnChecks.push({
    id: 'vn_media_integration',
    label: 'Sơ đồ đội hình/Hình ảnh, Tích hợp liên môn & Sửa sai/Hòa nhập',
    score: round1(vnMediaScore),
    maxScore: 2.0,
    status: vnMediaScore >= 1.7 ? 'pass' : vnMediaScore >= 1.1 ? 'partial' : 'missing',
    detail: [
      input.hasVisualsOrFormations ? 'Có sơ đồ/hình ảnh' : 'Chưa gắn hình/sơ đồ',
      input.hasIntegrations ? 'Có tích hợp' : 'Chưa nêu tích hợp',
      input.hasInclusiveSupport
        ? 'Có mục HS khuyết tật'
        : input.hasCommonErrorsOrDrills
          ? 'Có tổ chức sửa sai/luyện tập'
          : 'Thiếu hướng dẫn sửa sai/hòa nhập'
    ].join(' · '),
    evidences: vnMediaEvidences,
    suggestion:
      vnMediaScore < 1.7
        ? 'Gắn thêm hình ảnh/sơ đồ đội hình hoặc ghi rõ mục tích hợp & hỗ trợ HS yếu.'
        : undefined
  });

  // VN-6: Post-lesson reflection (1.0 pt)
  const vnRefScore = input.hasReflectionSection ? 1.0 : 0.4;
  const vnRefEvidences: AuditEvidenceItem[] = [];
  if (reflectQuote) {
    vnRefEvidences.push({
      source: 'Mục IV – Điều chỉnh / Rút kinh nghiệm sau bài dạy',
      excerpt: reflectQuote,
      kind: 'lesson'
    });
  } else if (input.hasReflectionSection) {
    vnRefEvidences.push({
      source: 'Mục IV – Điều chỉnh / Rút kinh nghiệm sau bài dạy',
      excerpt: 'Đã bố trí sẵn khung ghi chép điều chỉnh sau tiết dạy theo mẫu chuẩn (đang để trống để GV ghi tay sau khi lên lớp).',
      kind: 'lesson'
    });
  }
  vnChecks.push({
    id: 'vn_reflection',
    label: 'Mục Điều chỉnh / Rút kinh nghiệm sau bài dạy',
    score: vnRefScore,
    maxScore: 1.0,
    status: vnRefScore >= 0.9 ? 'pass' : 'partial',
    detail: input.hasReflectionSection
      ? 'Đã có mục IV. Điều chỉnh / Rút kinh nghiệm sau bài dạy đúng quy định cuối giáo án.'
      : 'Chưa có mục rút kinh nghiệm cuối giáo án.',
    evidences: vnRefEvidences
  });

  const vnScore = round1(vnChecks.reduce((acc, c) => acc + c.score, 0));

  // --- 2. INTERNATIONAL STANDARD AUDIT (Total 10.0 pts across 6 criteria) ---
  const hasInquiryInText = /inquiry|câu hỏi định hướng|tìm tòi|em có thể|i can/.test(sample);
  const hasStepInText = /\bstep\b|phân hóa|emerging|proficient|nâng cao|hòa nhập/.test(sample);
  const hasMvpaRpeInText = /\bmvpa\b|\brpe\b|\bfitt\b|nhịp tim|hrmax/.test(sample);
  const hasRiskInText = /rủi ro|risk assessment|phòng ngừa|sơ cứu|an toàn sân/.test(sample);
  const hasRubricInText = /\brubric\b|mức 1|mức 4|criteria|tiêu chí đánh giá/.test(sample);
  const hasExitInText = /exit ticket|phản tư|đánh giá đồng đẳng|peer/.test(sample);

  const attached = input.intlAppendixAttached;
  const appendixKind: AuditEvidenceItem['kind'] = attached ? 'appendix_active' : 'appendix_preview';
  const appendixPrefix = attached
    ? 'Minh chứng tại Phụ lục bài này'
    : 'Sẽ bổ sung từ Phụ lục riêng bài này';

  const makeIntlCheck = (
    id: string,
    label: string,
    maxScore: number,
    baseScore: number,
    attachedScore: number,
    baseDetail: string,
    attachedDetail: string,
    evidences: AuditEvidenceItem[],
    suggestion: string
  ): StandardAuditCheckItem => {
    const score = attached ? attachedScore : baseScore;
    const ratio = score / maxScore;
    return {
      id,
      label,
      score: round1(score),
      maxScore,
      status: ratio >= 0.85 ? 'pass' : ratio >= 0.5 ? 'partial' : 'missing',
      detail: attached ? attachedDetail : baseDetail,
      evidences,
      suggestion: attached ? undefined : suggestion
    };
  };

  const firstRisk = pack.riskAssessment[0];
  const firstRubric = pack.rubric[0];

  const intlChecks: StandardAuditCheckItem[] = [
    makeIntlCheck(
      'intl_inquiry',
      'Câu hỏi định hướng (Inquiry) & Tiêu chí "Em có thể..."',
      1.5,
      hasInquiryInText ? 1.1 : input.hasObjectives ? 0.8 : 0.4,
      1.5,
      'Giáo án chính đã có mục tiêu chuẩn VN nhưng chưa viết thành Câu hỏi tìm tòi (Inquiry) và tiêu chí "Em có thể..." cho học sinh.',
      'Đã đối chiếu minh chứng mục tiêu trong giáo án chính kết hợp Câu hỏi định hướng & 3 tiêu chí "Em có thể..." của bài này.',
      [
        ...(objQuote
          ? [{ source: 'Giáo án chính · Mục I (Mục tiêu hiện có)', excerpt: objQuote, kind: 'lesson' as const }]
          : []),
        {
          source: `${appendixPrefix} · Mục 1 & 2 (Inquiry & Success Criteria)`,
          excerpt: `Câu hỏi: "${pack.inquiryQuestion}" · Tiêu chí: ✓ ${pack.successCriteria[0]}${pack.successCriteria[1] ? ` | ✓ ${pack.successCriteria[1]}` : ''}`,
          kind: appendixKind
        }
      ],
      'Tick chọn chèn Phụ lục Quốc tế hoặc xuất file Phụ lục riêng đi kèm bài này.'
    ),
    makeIntlCheck(
      'intl_step',
      'Phân hóa dạy học mô hình STEP & Giáo dục hòa nhập',
      2.0,
      input.hasInclusiveSupport ? 1.4 : hasStepInText ? 1.2 : 0.9,
      2.0,
      input.hasInclusiveSupport
        ? 'Giáo án chính đã có mục hỗ trợ HS khuyết tật nhưng chưa tách đủ 4 chiều STEP (Space – Task – Equipment – People) và 3 bậc năng lực.'
        : 'Giáo án chính mới tổ chức luyện tập theo nhóm cơ bản, chưa nêu rõ phân hóa 4 chiều STEP & 3 bậc năng lực.',
      'Đã chứng minh phân hóa cụ thể theo 4 chiều STEP và hòa nhập lớp học tương ứng đúng bài dạy này.',
      [
        ...(incQuote
          ? [{ source: 'Giáo án chính · Mục HS khuyết tật / Hòa nhập', excerpt: incQuote, kind: 'lesson' as const }]
          : drillsQuote
            ? [{ source: 'Giáo án chính · Tổ chức luyện tập hiện có', excerpt: drillsQuote, kind: 'lesson' as const }]
            : []),
        {
          source: `${appendixPrefix} · Mục 4 (Mô hình STEP)`,
          excerpt: `S: ${pack.stepDifferentiation.space} · T: ${pack.stepDifferentiation.task} · 3 bậc: (a) ${pack.stepDifferentiation.emerging} | (c) ${pack.stepDifferentiation.extending}`,
          kind: appendixKind
        }
      ],
      'Bổ sung khung phân hóa STEP từ Phụ lục Quốc tế của bài dạy.'
    ),
    makeIntlCheck(
      'intl_mvpa',
      'Chỉ số vận động sinh lý (MVPA ≥ 50%, RPE 1–10, FITT/Nhịp tim)',
      1.5,
      hasMvpaRpeInText ? 1.1 : input.hasQuantifiedLvd ? 0.8 : 0.4,
      1.5,
      'Giáo án chính đã định lượng LVD (phút/lần lặp) nhưng chưa quy đổi ra thời lượng vận động tích cực (MVPA), thang RPE và vùng nhịp tim.',
      'Đã đối chiếu định lượng LVD trong giáo án chính cùng chỉ số MVPA, thang RPE và khuyến nghị sinh lý của lứa tuổi.',
      [
        ...(lvdItems.length > 0
          ? [
              {
                source: `Giáo án chính · Cột LVD hiện có${ev.totalMinutesLabel ? ` (${ev.totalMinutesLabel})` : ''}`,
                excerpt: lvdItems.join('  |  '),
                kind: 'lesson' as const
              }
            ]
          : []),
        {
          source: `${appendixPrefix} · Mục 3 (MVPA · RPE · FITT)`,
          excerpt: `${pack.mvpaAndPhysiology.mvpaTarget} · ${pack.mvpaAndPhysiology.rpeTarget} · ${pack.mvpaAndPhysiology.fittOrHeartRate}`,
          kind: appendixKind
        }
      ],
      'Kèm mục Chỉ số vận động & Sinh lý từ Phụ lục Quốc tế.'
    ),
    makeIntlCheck(
      'intl_risk',
      'Ma trận Đánh giá rủi ro & An toàn sân bãi (Risk Assessment)',
      1.5,
      hasRiskInText ? 1.1 : input.hasEquipmentAndVenue ? 0.8 : 0.5,
      1.5,
      'Giáo án chính đã nêu sân bãi/dụng cụ nhưng chưa chuẩn hóa thành ma trận 3 cột (Mối nguy – Phòng ngừa – Xử lý sự cố).',
      'Đã chứng minh điều kiện sân bãi/dụng cụ trong giáo án chính kết hợp Bảng đánh giá rủi ro 3 cột chuyên biệt.',
      [
        ...(eqQuote
          ? [{ source: 'Giáo án chính · Mục II (Địa điểm & Dụng cụ)', excerpt: eqQuote, kind: 'lesson' as const }]
          : []),
        ...(firstRisk
          ? [
              {
                source: `${appendixPrefix} · Mục 5 (Bảng Risk Assessment · ${pack.riskAssessment.length} tình huống)`,
                excerpt: `Mối nguy: ${firstRisk.hazard} → Phòng ngừa: ${firstRisk.prevention} → Xử lý: ${firstRisk.response}`,
                kind: appendixKind
              }
            ]
          : [])
      ],
      'Đính kèm Bảng Risk Assessment 3 cột từ Phụ lục Quốc tế.'
    ),
    makeIntlCheck(
      'intl_rubric',
      'Thang Rubric đánh giá định lượng 4 mức (IB Criteria A–D / SHAPE)',
      2.0,
      hasRubricInText ? 1.2 : 0.7,
      2.0,
      'Giáo án chính hiện đánh giá định tính (Đạt/Chưa đạt theo Thông tư 22/27), chưa có thang Rubric 4 mức (1–8 điểm).',
      'Đã bổ sung Bảng Rubric 4 mức cụ thể cho các tiêu chí kỹ thuật, nhận thức & thái độ của bài này.',
      [
        ...(assessQuote
          ? [{ source: 'Giáo án chính · Nhận xét/Đánh giá hiện có', excerpt: assessQuote, kind: 'lesson' as const }]
          : []),
        ...(firstRubric
          ? [
              {
                source: `${appendixPrefix} · Mục 6 (Rubric ${pack.rubric.length} tiêu chí × 4 mức)`,
                excerpt: `${firstRubric.criterion} (${firstRubric.code}): Mức 1 (1–2): ${firstRubric.level1} → Mức 4 (7–8): ${firstRubric.level4}`,
                kind: appendixKind
              }
            ]
          : [])
      ],
      'Dùng bảng Rubric 4 mức trong file Phụ lục Quốc tế để chấm thực hành.'
    ),
    makeIntlCheck(
      'intl_reflection',
      'Đánh giá đồng đẳng (Peer Check) & Vé phản tư HS (Exit Ticket)',
      1.5,
      hasExitInText ? 1.0 : input.hasReflectionSection ? 0.6 : 0.3,
      1.5,
      'Giáo án chính đã có mục rút kinh nghiệm của giáo viên, nhưng chưa có hoạt động học sinh tự phản tư & đánh giá bạn học cuối giờ.',
      'Đã kết hợp mục Rút kinh nghiệm của giáo viên với Đánh giá đồng đẳng & Vé phản tư 2 phút của học sinh.',
      [
        {
          source: 'Giáo án chính · Mục IV (Rút kinh nghiệm GV)',
          excerpt:
            reflectQuote ||
            'Có mục IV. Điều chỉnh sau bài dạy dành cho giáo viên ghi nhận xét sau giờ học (chưa có câu hỏi phản tư phía học sinh).',
          kind: 'lesson'
        },
        {
          source: `${appendixPrefix} · Mục 7 (Peer Check & Exit Ticket)`,
          excerpt: `${pack.peerCheckCue} · Exit Ticket: "${pack.exitTicketPrompts[0]}"`,
          kind: appendixKind
        }
      ],
      'Thêm mục Peer Check & Exit Ticket 2 phút cuối tiết từ Phụ lục Quốc tế.'
    )
  ];

  const intlScore = round1(intlChecks.reduce((acc, c) => acc + c.score, 0));
  const intlScoreWithAppendix = round1(
    intlChecks.reduce((acc, c) => acc + c.maxScore, 0)
  );

  const keyDifferences: LessonStandardDiffRow[] = [
    {
      aspect: 'Cấu trúc & Mục tiêu bài dạy',
      currentVnStatus: objQuote
        ? `Chuẩn ${isPrimary ? 'CV 2345' : 'CV 5512'}. Trích thực tế từ bài: "${cleanAuditExcerpt(objQuote, 130)}"`
        : isPrimary
          ? 'Chuẩn Công văn 2345 (4 phần: Mở đầu – Khám phá – Luyện tập – Vận dụng), bám sát Năng lực & Phẩm chất GDPT 2018.'
          : 'Chuẩn Công văn 5512 (4 hoạt động × 4 bước: Chuyển giao – Thực hiện – Báo cáo – Kết luận), rõ trọng tâm kỹ thuật.',
      internationalUpgrade: `Bổ sung Câu hỏi định hướng bài này: "${pack.inquiryQuestion}" và tiêu chí "✓ ${pack.successCriteria[0]}"`
    },
    {
      aspect: 'Phân hóa & Hòa nhập lớp học',
      currentVnStatus: incQuote
        ? `Đã có mục HS khuyết tật/hòa nhập trong bài: "${cleanAuditExcerpt(incQuote, 130)}"`
        : 'Tổ chức phân nhóm theo tổ/giới tính ở mức khái quát trong phần luyện tập.',
      internationalUpgrade: `Chuẩn hóa 4 chiều STEP cho bài này — S: ${cleanAuditExcerpt(pack.stepDifferentiation.space, 85)} | T: ${cleanAuditExcerpt(pack.stepDifferentiation.task, 85)}`
    },
    {
      aspect: 'Định lượng vận động & Sinh lý',
      currentVnStatus:
        lvdItems.length > 0
          ? `Cột LVD bài này ghi: ${lvdItems.slice(0, 3).join(' | ')}${ev.totalMinutesLabel ? ` (tổng ${ev.totalMinutesLabel})` : ''}.`
          : 'Ghi rõ Lượng vận động theo thời gian (phút) và số lần/tổ lặp lại.',
      internationalUpgrade: `Quy đổi khoa học vận động: ${pack.mvpaAndPhysiology.mvpaTarget} · ${pack.mvpaAndPhysiology.rpeTarget}`
    },
    {
      aspect: 'Đánh giá kết quả & Phản tư',
      currentVnStatus: assessQuote
        ? `Đánh giá theo Thông tư hiện hành trong bài: "${cleanAuditExcerpt(assessQuote, 125)}"`
        : 'Đánh giá định tính (Đạt / Chưa đạt) và mục rút kinh nghiệm của giáo viên.',
      internationalUpgrade: `Rubric 4 mức (${pack.rubric.map((r) => r.criterion).join(', ')}) + Exit Ticket: "${pack.exitTicketPrompts[0]}"`
    },
    {
      aspect: 'Quản trị an toàn sân bãi',
      currentVnStatus: eqQuote
        ? `Mục II bài này ghi: "${cleanAuditExcerpt(eqQuote, 130)}"`
        : 'Lồng ghép nhắc nhở an toàn chung trong phần thiết bị & khởi động.',
      internationalUpgrade: firstRisk
        ? `Bảng Risk Assessment 3 cột (${pack.riskAssessment.length} tình huống), VD: "${firstRisk.hazard}" → "${firstRisk.prevention}"`
        : 'Chuẩn hóa thành Bảng Đánh giá rủi ro 3 cột (Mối nguy – Phòng ngừa – Xử lý sự cố).'
    }
  ];

  const feasibility = buildPracticalFeasibilityReportVi(input);

  return {
    vnFrameworkName,
    vnScore,
    vnRankLabel: scoreToRankVi(vnScore),
    vnChecks,
    intlFrameworkName,
    intlScore,
    intlScoreWithAppendix,
    intlRankLabel: scoreToRankVi(intlScore),
    intlChecks,
    keyDifferences,
    feasibility
  };
}

/* ============================================================================
 * PRACTICAL FEASIBILITY & FACILITY PROOF ENGINE (BY LEVEL & REAL CSVC TIERS)
 * ============================================================================ */

function buildDomainFacilityScenarios(
  domain: LessonDomainKey,
  level: ViEducationLevel,
  grade: number,
  eqQuote: string
): FacilityScenarioProof[] {
  const classSize = level === 'primary' ? '35–42 HS' : '40–45 HS';
  const duration = level === 'primary' ? '35 phút' : '45 phút';
  const eqDisplay = eqQuote ? ` (theo Mục II bài này: "${cleanAuditExcerpt(eqQuote, 90)}")` : '';

  if (domain === 'theory') {
    return [
      {
        tierCode: 'full',
        tierTitle: 'Mức 1 · Trường Chuẩn / Có phòng học thông minh & máy chiếu',
        schoolContext: `Lớp ${grade} (${classSize}, ${duration}) học tại phòng học có TV/máy chiếu và bảng nhóm.`,
        spaceAndEquipmentPlan: `Trình chiếu slide minh họa, tranh động tác chuẩn SGK và phiếu câu hỏi thảo luận${eqDisplay}.`,
        organizationMethod: 'Chia 4–6 nhóm bàn thảo luận tình huống 5 phút, cử đại diện báo cáo và tự vận động mô phỏng tại chỗ 2 phút.',
        expectedOutcome: '100% HS nắm rõ nguyên tắc an toàn, dinh dưỡng/luật và vận dụng được ngay vào các tiết thực hành.'
      },
      {
        tierCode: 'standard',
        tierTitle: 'Mức 2 · Trường công lập phổ thông (Bảng phấn & tranh giấy)',
        schoolContext: `Phòng học truyền thống (${classSize}), không có máy chiếu hoặc máy chiếu đang bảo trì.`,
        spaceAndEquipmentPlan: 'Dùng tranh SGK phóng to, sơ đồ vẽ bảng phấn và phiếu học tập in sẵn (1 tờ/nhóm 4–6 HS).',
        organizationMethod: 'Kỹ thuật cặp đôi chia sẻ (Think–Pair–Share) tại chỗ, GV làm mẫu động tác minh họa trực tiếp trước lớp.',
        expectedOutcome: 'Đạt ≥ 90% mục tiêu nhận thức, không phụ thuộc thiết bị điện tử.'
      },
      {
        tierCode: 'constrained',
        tierTitle: 'Mức 3 · Tiết linh hoạt / Ghép phòng hoặc ngày mưa bất chợt',
        schoolContext: 'Chuyển nhanh từ tiết sân tập sang dạy lý thuyết/kiến thức chung khi thời tiết xấu.',
        spaceAndEquipmentPlan: 'Chỉ cần SGK GDTC hiện hành, bảng lớp và tình huống thực tế học sinh thường gặp khi tập luyện.',
        organizationMethod: 'Hỏi đáp nhanh, trò chơi trắc nghiệm giơ thẻ tay (A/B/C) và tổng kết 3 quy tắc an toàn cốt lõi.',
        expectedOutcome: 'Đảm bảo tiến độ PPCT, giữ kỷ luật lớp tốt và không mất giờ học.'
      }
    ];
  }

  if (domain === 'soccer' || domain === 'basketball' || domain === 'volleyball' || domain === 'general_ball') {
    const sportLabel =
      domain === 'soccer'
        ? 'Bóng đá'
        : domain === 'basketball'
          ? 'Bóng rổ'
          : domain === 'volleyball'
            ? 'Bóng chuyền'
            : 'Bóng vận động';
    const ratioFull = domain === 'basketball' ? '1 bóng/2–3 HS · 2 bảng rổ' : domain === 'volleyball' ? '1 bóng/2–3 HS · 2 lưới' : '1 bóng/2–3 HS · đủ nấm/cầu môn mini';
    const subGear =
      domain === 'soccer'
        ? 'bóng nhựa nhẹ/bóng cao su, chai nước đổ cát làm cọc tiêu, kẻ vạch phấn làm khung thành nhỏ 2m'
        : domain === 'volleyball'
          ? 'bóng hơi nhẹ/bóng nhựa mềm, căng dây thun ở độ cao phù hợp thay lưới chuẩn'
          : domain === 'basketball'
            ? 'bóng cao su cỡ nhỏ (size 5/6), tập chuyền – dẫn bóng – mô phỏng tư thế ném qua vòng/mục tiêu vẽ tường'
            : 'bóng nhựa mềm/bóng giấy bọc băng keo, vòng phấn vẽ sân';

    return [
      {
        tierCode: 'full',
        tierTitle: `Mức 1 · Trường đủ CSVC / Sân ${sportLabel} đạt chuẩn`,
        schoolContext: `Lớp ${grade} (${classSize}, ${duration}) tập tại sân chuyên môn hoặc nhà đa năng rộng ≥ 300m².`,
        spaceAndEquipmentPlan: `Tỉ lệ tối ưu ${ratioFull}, còi, đồng hồ bấm giờ, nấm đánh dấu${eqDisplay}.`,
        organizationMethod: 'Khởi động đồng loạt → Chia 4–6 sân/nhóm nhỏ tập song song theo cặp/nhóm 4 → Đấu tập mini (3v3 hoặc 4v4) tăng số lần chạm bóng.',
        expectedOutcome: 'Mỗi HS chạm bóng 40–60 lần/tiết, MVPA đạt 55–65%, phân hóa rõ 3 mức năng lực.'
      },
      {
        tierCode: 'standard',
        tierTitle: `Mức 2 · Trường công lập phổ thông (Sân bê tông chung · Thiếu bóng)`,
        schoolContext: `Sân trường bê tông dùng chung 2–3 lớp (${classSize}), kho trường chỉ có 4–6 quả bóng cho cả lớp.`,
        spaceAndEquipmentPlan: `Tổ chức 4 trạm xoay vòng (chỉ cần 4–6 bóng + 8 nấm/vạch phấn): 2 trạm có bóng + 2 trạm bổ trợ bước chân/không bóng.`,
        organizationMethod: 'Chia 4 tổ (10–11 HS/tổ), cứ 4 phút xoay trạm 1 lần theo tiếng còi. Giảm tối đa thời gian đứng chờ hàng dọc.',
        expectedOutcome: 'Vẫn giữ được MVPA ≥ 50% dù chỉ có 4–6 quả bóng; an toàn sân bê tông nhờ hạn chế va chạm mạnh.'
      },
      {
        tierCode: 'constrained',
        tierTitle: 'Mức 3 · Điều kiện khó khăn / Sân hẹp / Mưa nắng đột xuất',
        schoolContext: 'Sân ướt, nắng gắt hoặc thiếu hoàn toàn bóng/lưới chuẩn; chuyển về hành lang rộng hoặc sảnh có mái che.',
        spaceAndEquipmentPlan: `Dùng dụng cụ thay thế an toàn: ${subGear}. Không dùng bóng nặng trong không gian hẹp.`,
        organizationMethod: 'Tập mô phỏng kỹ thuật tay – chân không bóng theo nhịp hô, tập phản xạ cặp đôi cự ly gần 2–3m và trò chơi tiếp sức tĩnh.',
        expectedOutcome: 'Hoàn thành 100% mục tiêu kỹ thuật cơ bản & tư thế đúng, đảm bảo tuyệt đối an toàn cơ sở vật chất.'
      }
    ];
  }

  if (domain === 'badminton' || domain === 'shuttlecock') {
    const sportLabel = domain === 'badminton' ? 'Cầu lông' : 'Đá cầu';
    return [
      {
        tierCode: 'full',
        tierTitle: `Mức 1 · Trường đủ CSVC / Có nhà đa năng hoặc sân ${sportLabel} kẻ sẵn`,
        schoolContext: `Lớp ${grade} (${classSize}, ${duration}) tập tại nhà đa năng kín gió hoặc cụm 4–6 sân kẻ vạch chuẩn.`,
        spaceAndEquipmentPlan: `Tỉ lệ 1 cặp đôi/1 quả cầu${domain === 'badminton' ? ' + 1 vợt/HS' : ''} · 4 lưới chuẩn${eqDisplay}.`,
        organizationMethod: 'Chia cặp đối diện cách 3–5m tập kỹ thuật trọng tâm, luân phiên đánh/đá qua lưới theo cặp 3 phút/lượt.',
        expectedOutcome: 'Tỉ lệ thực hành liên tục cao (≥ 60%), chuẩn kỹ thuật cầm vợt/tiếp xúc cầu và quỹ đạo cầu.'
      },
      {
        tierCode: 'standard',
        tierTitle: `Mức 2 · Trường phổ thông (Sân ngoài trời có gió · Thiếu lưới/vợt)`,
        schoolContext: `Tập ngoài sân trường (${classSize}), có gió nhẹ, HS tự mang dụng cụ hoặc dùng chung theo nhóm.`,
        spaceAndEquipmentPlan: `Căng 1 dây dài ngang sân (hoặc kẻ vạch giữa bằng phấn) thay cho 4 bộ lưới; luân phiên 1 bộ dụng cụ cho nhóm 3 HS (2 tập – 1 nhặt & nhận xét).`,
        organizationMethod: 'Bố trí hướng đánh xuôi/vuông góc gió; áp dụng mô hình "2 tập – 1 quan sát chấm Peer Check" đổi vai mỗi 2 phút.',
        expectedOutcome: 'Khắc phục hoàn toàn thiếu lưới/vợt, 100% HS được luân phiên thực hành và biết sửa lỗi cho bạn.'
      },
      {
        tierCode: 'constrained',
        tierTitle: 'Mức 3 · Điều kiện khó khăn / Sân hẹp hoặc trời mưa gió lớn',
        schoolContext: 'Gió to không đánh cầu ngoài sân được hoặc mưa phải tập dưới hành lang/nhà xe có mái che.',
        spaceAndEquipmentPlan: `Dùng cầu nặng hơn/cầu buộc dây hoặc tập tung – đỡ tại chỗ cự ly 1,5–2m; có thể dùng tay mô phỏng động tác khi thiếu vợt.`,
        organizationMethod: 'Chia hàng giãn cách 1,5m tập bộ pháp di chuyển 4 hướng, động tác mô phỏng không cầu và tâng cầu cá nhân tại chỗ.',
        expectedOutcome: 'Rèn chắc bộ pháp và cảm giác cầu, giữ nhịp tiết học an toàn không bị gián đoạn.'
      }
    ];
  }

  if (domain === 'locomotor_sprint' || domain === 'endurance' || domain === 'jump' || domain === 'throw') {
    const sportLabel =
      domain === 'jump'
        ? 'Nhảy xa / Nhảy cao'
        : domain === 'throw'
          ? 'Ném bóng / Đẩy tạ'
          : domain === 'endurance'
            ? 'Chạy bền'
            : 'Chạy cự ly ngắn / Vận động di chuyển';
    return [
      {
        tierCode: 'full',
        tierTitle: `Mức 1 · Trường đủ CSVC / Có đường chạy, hố cát hoặc bãi ném riêng`,
        schoolContext: `Lớp ${grade} (${classSize}, ${duration}) tập tại sân vận động trường có đường chạy 60–100m / hố cát / khu ném an toàn.`,
        spaceAndEquipmentPlan: `Đủ đường chạy 4–6 làn, hố cát xới tơi hoặc thảm đệm, vạch xuất phát, dây đích, bóng/dụng cụ ném chuẩn${eqDisplay}.`,
        organizationMethod: 'Chia 4–6 làn chạy/nhảy song song, xuất phát theo đợt 4–6 HS, có vạch hồi phục quay về dọc 2 biên an toàn.',
        expectedOutcome: 'Đạt chuẩn cự ly & thành tích kiểm tra, kiểm soát tốt kỹ thuật xuất phát, giậm nhảy hoặc góc ra tay.'
      },
      {
        tierCode: 'standard',
        tierTitle: `Mức 2 · Trường phổ thông (Sân bê tông 25–40m · Không có hố cát)`,
        schoolContext: `Sân trường bê tông dài khoảng 25–40m (${classSize}), không có đường piste hay hố cát riêng.`,
        spaceAndEquipmentPlan:
          domain === 'jump'
            ? 'Dùng thảm xốp/đệm thể dục (hoặc kẻ vạch phấn tập nhảy bật xa/bước bộ không bật quá cao trên nền cứng) để bảo vệ khớp gối.'
            : domain === 'throw'
              ? 'Dùng bóng tennis/bóng cao su mềm thay bóng nặng, ném về 1 hướng an toàn vào tường trống hoặc khu đất mềm có rào chắn.'
              : 'Kẻ đường chạy con thoi 15–20m hoặc chạy vòng quanh chu vi sân trường (có nấm bo góc chống trơn trượt).',
        organizationMethod: 'Chia 4 hàng ngang xuất phát luân phiên mỗi 15 giây, bố trí vùng giảm tốc tối thiểu 5m trước tường/vật cản.',
        expectedOutcome: 'Triển khai trọn vẹn mục tiêu kỹ thuật & sức nhanh/sức bền ngay trên sân trường phổ thông mà không cần hố cát hay piste.'
      },
      {
        tierCode: 'constrained',
        tierTitle: 'Mức 3 · Điều kiện khó khăn / Sân rất hẹp hoặc trời mưa',
        schoolContext: 'Sân trơn ướt không chạy tốc độ cao được; chuyển vào sảnh/hành lang mái che hoặc lớp học.',
        spaceAndEquipmentPlan: 'Không cần dụng cụ đặc thù; chỉ cần vạch kẻ phấn/băng keo dính dưới sàn cách nhau 1–2m.',
        organizationMethod: 'Tập bài bổ trợ tại chỗ (chạy nâng cao đùi, đạp sau tại chỗ, mô phỏng đánh tay – bật nhẹ trên nửa bàn chân, nhịp thở 2-2).',
        expectedOutcome: 'Vẫn giữ cường độ vận động tim mạch mục tiêu và củng cố đúng biên độ kỹ thuật, tuyệt đối tránh trượt ngã.'
      }
    ];
  }

  // formation, calisthenics, aerobic, and general_pe
  return [
    {
      tierCode: 'full',
      tierTitle: 'Mức 1 · Trường đủ CSVC / Sân rộng thoáng & có loa di động',
      schoolContext: `Lớp ${grade} (${classSize}, ${duration}) tập tại sân trường bằng phẳng có bóng mát hoặc nhà đa năng.`,
      spaceAndEquipmentPlan: `Còi, loa phát nhạc/nhịp đếm, vạch kẻ ô sân chuẩn và tranh minh họa động tác${eqDisplay}.`,
      organizationMethod: 'Đội hình 4 hàng ngang so le (giãn cách 1 sải tay) khi đồng loạt → Chia 4 tổ tự quản quay vòng kiểm tra chéo theo nhóm.',
      expectedOutcome: 'Động tác đồng đều, đúng biên độ – nhịp điệu; HS nắm vững khẩu lệnh và tự điều khiển được tổ tập.'
    },
    {
      tierCode: 'standard',
      tierTitle: 'Mức 2 · Trường công lập phổ thông (Sân dùng chung nhiều lớp · Sĩ số đông)',
      schoolContext: `Sân trường bê tông chia khu cho 2–3 lớp học cùng tiết (${classSize}), không có loa phát nhạc.`,
      spaceAndEquipmentPlan: 'Chỉ cần còi của GV, 4 điểm mốc/vạch phấn cố định khu vực lớp và khẩu lệnh nhịp hô to, dứt khoát (GV kết hợp cán sự lớp hô).',
      organizationMethod: 'Thu gọn thành đội hình vòng tròn kép hoặc chữ U hướng lưng về phía nắng; quay vòng cán sự lớp đứng trước điều hành tổ.',
      expectedOutcome: 'Không ảnh hưởng lớp bên cạnh, kiểm soát bao quát 100% học sinh trong không gian chỉ khoảng 10×12m.'
    },
    {
      tierCode: 'constrained',
      tierTitle: 'Mức 3 · Sân hẹp / Mưa nắng phải tập tại hành lang hoặc trong lớp học',
      schoolContext: 'Thời tiết mưa bão hoặc nắng nóng gay gắt buộc phải học tại lớp học hoặc hành lang có mái che.',
      spaceAndEquipmentPlan: 'Không yêu cầu dụng cụ; tận dụng khoảng trống lối đi giữa các dãy bàn hoặc 2 hàng dọc dọc hành lang.',
      organizationMethod: 'Chuyển sang bài tập tại chỗ giãn cách so le (bỏ các bước di chuyển rộng), tập trung vào đúng tư thế đầu–vai–tay–chân và nhịp hô.',
      expectedOutcome: 'Đạt ≥ 85% mục tiêu bài dạy ngay trong lớp học/hành lang, không phải hủy tiết.'
    }
  ];
}

export function buildPracticalFeasibilityReportVi(
  input: DualStandardAuditInput
): PracticalFeasibilityReport {
  const domain = detectLessonDomain(input);
  const ev = input.evidence || {};
  const isPrimary = input.level === 'primary';
  const isThcs = input.level === 'thcs';

  const levelLabel = isPrimary
    ? `Tiểu học · Lớp ${input.grade} (35 phút/tiết)`
    : isThcs
      ? `THCS · Lớp ${input.grade} (45 phút/tiết)`
      : `THPT · Lớp ${input.grade} (45 phút/tiết)`;
  const targetDurationMinutes = isPrimary ? 35 : 45;
  const typicalClassSize = isPrimary ? '35–42 học sinh/lớp' : '40–45 học sinh/lớp';

  const eqQuote = cleanAuditExcerpt(ev.equipmentExcerpt || input.equipment, 175);
  const lvdList = (ev.lvdExcerpts || []).filter(Boolean).slice(0, 4);
  const visualsText = cleanAuditExcerpt(ev.visualsSummary, 165);
  const incQuote = cleanAuditExcerpt(ev.inclusiveExcerpt, 165);
  const drillsQuote = cleanAuditExcerpt(ev.drillsOrErrorsExcerpt, 165);

  // 4 Feasibility Checks (Total 10.0 pts: 2.5 + 2.5 + 2.5 + 2.5)
  const checks: FeasibilityCheckItem[] = [];

  // F1: Time & Physiological Fit for Grade Level (2.5 pts)
  const f1Score = input.hasQuantifiedLvd && input.activityOrRowCount >= 4 ? 2.5 : input.hasQuantifiedLvd ? 1.9 : 1.2;
  checks.push({
    id: 'feas_time',
    dimension: `Quỹ thời gian ${targetDurationMinutes} phút & Sức khỏe lứa tuổi Lớp ${input.grade}`,
    status: f1Score >= 2.2 ? 'pass' : 'partial',
    score: round1(f1Score),
    maxScore: 2.5,
    lessonEvidence:
      lvdList.length > 0
        ? `Trích LVD trong giáo án: ${lvdList.join(' | ')}${ev.totalMinutesLabel ? ` → Ước tính tổng ${ev.totalMinutesLabel} (chuẩn tiết ${targetDurationMinutes} phút).` : '.'}`
        : `Giáo án có ${input.activityOrRowCount} khối hoạt động nhưng chưa ghi đủ mốc phút ở cột LVD để đối chiếu quỹ ${targetDurationMinutes} phút.`,
    practicalProof: isPrimary
      ? 'Mạch phân bổ 4 phần (Mở đầu 5–6’ · Khám phá 6–8’ · Luyện tập 15–17’ · Vận dụng/Hồi tĩnh 4–5’) vừa khớp nhịp tập trung của trẻ Tiểu học, xen kẽ trò chơi giúp giữ hứng thú không bị quá tải.'
      : `Tiến trình 4 hoạt động (HĐ1 6–8’ · HĐ2 10–12’ · HĐ3 18–20’ · HĐ4 5–7’) đảm bảo tối thiểu 55% thời lượng vận động thực tế trong khung 45 phút mà vẫn đủ thời gian hồi tĩnh trước khi vào tiết văn hóa tiếp theo.`
  });

  // F2: Venue, Equipment & Student-to-Gear Ratio (2.5 pts)
  const f2Score = input.hasEquipmentAndVenue ? 2.5 : eqQuote ? 1.8 : 1.1;
  checks.push({
    id: 'feas_facility',
    dimension: 'Đáp ứng sân bãi, thiết bị & Tỉ lệ dụng cụ/học sinh',
    status: f2Score >= 2.2 ? 'pass' : 'partial',
    score: round1(f2Score),
    maxScore: 2.5,
    lessonEvidence: eqQuote
      ? `Trích Mục II (Địa điểm & Thiết bị): "${eqQuote}"`
      : 'Chưa liệt kê rõ điều kiện sân bãi và số lượng dụng cụ GV/HS tại Mục II.',
    practicalProof:
      domain === 'formation' || domain === 'calisthenics' || domain === 'aerobic' || domain === 'theory'
        ? 'Yêu cầu CSVC tối giản (chỉ cần sân phẳng/hành lang + còi/tranh mẫu), khả năng triển khai đạt ~100% tại mọi trường học từ đô thị đến nông thôn/miền núi.'
        : 'Thiết bị hoàn toàn thuộc danh mục tối thiểu của Bộ GD&ĐT; nếu trường thiếu dụng cụ chuẩn vẫn triển khai tốt qua cơ chế chia 4 trạm xoay vòng (4–6 dụng cụ cho cả lớp 40–45 HS).'
  });

  // F3: Large Class Management (35-45 students) & Formation Safety (2.5 pts)
  const f3Score =
    input.hasVisualsOrFormations && input.hasCommonErrorsOrDrills
      ? 2.5
      : input.hasVisualsOrFormations || input.hasCommonErrorsOrDrills
        ? 1.9
        : 1.2;
  checks.push({
    id: 'feas_class_mgmt',
    dimension: `Điều phối sĩ số đông (${typicalClassSize}) & An toàn đội hình`,
    status: f3Score >= 2.2 ? 'pass' : 'partial',
    score: round1(f3Score),
    maxScore: 2.5,
    lessonEvidence: visualsText
      ? visualsText
      : drillsQuote
        ? `Trích tổ chức luyện tập trong bài: "${drillsQuote}"`
        : 'Cần bổ sung sơ đồ đội hình hoặc chỉ dẫn phân tổ cụ thể để giảm thời gian chuyển đội hình.',
    practicalProof: `Phân tổ luyện tập song song theo 4 tổ (9–11 HS/tổ) kết hợp cán sự lớp tự quản giúp giảm thời gian chờ lượt xuống dưới 30%, đồng thời đảm bảo khoảng cách giãn hàng an toàn (≥ 1,5m) trên sân tập.`
  });

  // F4: Adaptability for Missing Gear, Bad Weather & Inclusive PE (2.5 pts)
  const f4Score =
    input.hasInclusiveSupport || input.intlAppendixAttached
      ? 2.5
      : input.hasCommonErrorsOrDrills
        ? 2.0
        : 1.4;
  checks.push({
    id: 'feas_adaptability',
    dimension: 'Tính linh hoạt khi thời tiết xấu, thiếu CSVC & Hỗ trợ HS hòa nhập',
    status: f4Score >= 2.2 ? 'pass' : 'partial',
    score: round1(f4Score),
    maxScore: 2.5,
    lessonEvidence: incQuote
      ? `Trích mục Hỗ trợ HS khuyết tật/hòa nhập trong bài: "${incQuote}"`
      : input.intlAppendixAttached
        ? 'Đã kích hoạt Phụ lục Quốc tế có sẵn 4 chiều phân hóa STEP (Không gian – Nhiệm vụ – Dụng cụ – Nhóm) và Bảng phòng ngừa rủi ro.'
        : 'Giáo án chính chưa ghi rõ phương án giảm tải riêng cho HS thể trạng yếu/hòa nhập (có thể bổ sung nhanh từ Phụ lục STEP).',
    practicalProof:
      'Có sẵn 3 kịch bản triển khai tương ứng 3 mức CSVC (Đủ chuẩn – Phổ thông thiếu dụng cụ – Mưa nắng tập tại hành lang/lớp học), đảm bảo giáo viên luôn chủ động dạy đúng tiến độ PPCT.'
  });

  const feasibilityScore = round1(checks.reduce((s, c) => s + c.score, 0));
  const feasibilityRank =
    feasibilityScore >= 9.0
      ? 'Khả thi rất cao'
      : feasibilityScore >= 7.5
        ? 'Khả thi tốt'
        : 'Cần bổ sung điều kiện CSVC';

  const facilityScenarios = buildDomainFacilityScenarios(domain, input.level, input.grade, eqQuote);

  const lessonContextSummary = `Bài dạy "${cleanLessonLabel(input.lessonTitle)}" (${levelLabel}, sĩ số điển hình ${typicalClassSize})${
    ev.totalMinutesLabel ? ` · Tổng thời lượng trích từ LVD: ${ev.totalMinutesLabel}` : ''
  }${eqQuote ? ` · Điều kiện ghi trong bài: ${cleanAuditExcerpt(eqQuote, 110)}` : ''}.`;

  const verificationChecklist = [
    `Ảnh/sơ đồ bố trí sân bãi thực tế trước giờ học (đánh dấu ranh giới an toàn và vị trí 4 tổ tập của Lớp ${input.grade}).`,
    `Thống kê thực tế số lượng dụng cụ hiện có của trường so với sĩ số lớp (${typicalClassSize}) và phương án xoay vòng trạm đã áp dụng.`,
    'Phiếu ghi nhận thời lượng vận động thực tế (MVPA) hoặc số lượt tập trung bình/học sinh trong 1 tiết dạy mẫu (dự giờ tổ chuyên môn).',
    'Biên bản góp ý tổ chuyên môn / phiếu tự đánh giá của học sinh (Exit Ticket) và nhật ký điều chỉnh sau tiết dạy (Mục IV).'
  ];

  return {
    levelLabel,
    targetDurationMinutes,
    typicalClassSize,
    feasibilityScore,
    feasibilityRank,
    lessonContextSummary,
    checks,
    facilityScenarios,
    verificationChecklist
  };
}

export function buildPracticalFeasibilityHtmlVi(
  lesson: StandaloneAppendixLessonMeta,
  report: PracticalFeasibilityReport,
  meta: StandaloneAppendixDocMeta = {}
): string {
  const schoolName = meta.schoolName || 'TRƯỜNG HỌC ...';
  const deptName = meta.departmentName || 'TỔ CHUYÊN MÔN GIÁO DỤC THỂ CHẤT';
  const teacherName = meta.teacherName || '';
  const schoolYear = meta.schoolYear || '2026 - 2027';

  const checksRows = report.checks
    .map(
      (c, i) => `
      <tr>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;text-align:center;width:6%;">${i + 1}</td>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;width:24%;"><strong>${escapeHtml(c.dimension)}</strong><br/><em>(${c.score.toFixed(1)}/${c.maxScore.toFixed(1)} đ)</em></td>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;width:35%;">${escapeHtml(c.lessonEvidence)}</td>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;width:35%;">${escapeHtml(c.practicalProof)}</td>
      </tr>`
    )
    .join('');

  const scenarioRows = report.facilityScenarios
    .map(
      (s) => `
      <tr>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;width:22%;"><strong>${escapeHtml(s.tierTitle)}</strong><br/><span style="font-size:10pt;font-style:italic;">${escapeHtml(s.schoolContext)}</span></td>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;width:28%;">${escapeHtml(s.spaceAndEquipmentPlan)}</td>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;width:28%;">${escapeHtml(s.organizationMethod)}</td>
        <td style="border:1px solid #333;padding:5px 6px;vertical-align:top;width:22%;">${escapeHtml(s.expectedOutcome)}</td>
      </tr>`
    )
    .join('');

  const checklistHtml = report.verificationChecklist
    .map((item, idx) => `<div style="margin:3px 0 3px 14px;">☐ ${idx + 1}. ${escapeHtml(item)}</div>`)
    .join('');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40"
      lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Hồ sơ Minh chứng Triển khai Thực tế — Lớp ${lesson.grade}</title>
  <style>
    @page { size: A4 portrait; margin: 1.5cm 1.4cm 1.5cm 1.8cm; }
    body { font-family: "Times New Roman", Times, serif; font-size: 11.5pt; line-height: 1.38; color: #0f172a; margin: 0; padding: 0; }
    table { border-collapse: collapse; width: 100%; }
  </style>
</head>
<body>
  <table style="border:none; margin-bottom:8px;">
    <tr>
      <td style="border:none; width:54%; vertical-align:top; font-size:11pt;">
        <div><strong>${escapeHtml(schoolName)}</strong></div>
        <div>${escapeHtml(deptName)}</div>
      </td>
      <td style="border:none; width:46%; text-align:right; vertical-align:top; font-size:11pt;">
        <div><strong>HỒ SƠ MINH CHỨNG KHẢ NĂNG TRIỂN KHAI THỰC TẾ</strong></div>
        <div style="font-style:italic;">Năm học: ${escapeHtml(schoolYear)}</div>
      </td>
    </tr>
  </table>

  <div style="text-align:center; margin:8px 0 10px;">
    <div style="font-size:13pt; font-weight:bold; text-transform:uppercase;">
      MINH CHỨNG KHẢ NĂNG TRIỂN KHAI GIÁO ÁN THEO CẤP HỌC &amp; CƠ SỞ VẬT CHẤT
    </div>
    <div style="font-size:11.5pt; font-weight:bold; margin-top:2px;">
      Bài dạy: ${escapeHtml(lesson.lessonTitle)}
    </div>
    <div style="font-size:10.5pt; font-style:italic; color:#334155; margin-top:2px;">
      ${escapeHtml(report.levelLabel)}${lesson.week ? ` · Tuần ${lesson.week}` : ''}${lesson.period ? ` · Tiết ${lesson.period}` : ''} · Điểm khả thi: <strong>${report.feasibilityScore.toFixed(1)}/10 (${escapeHtml(report.feasibilityRank)})</strong>
    </div>
  </div>

  <p style="margin:6px 0 10px; font-size:11pt;"><strong>Tóm tắt bối cảnh bài dạy:</strong> ${escapeHtml(report.lessonContextSummary)}</p>

  <div style="font-weight:bold; font-size:11.5pt; margin:8px 0 4px;">I. KIỂM CHỨNG TÍNH KHẢ THI TỪ NỘI DUNG GIÁO ÁN THỰC TẾ</div>
  <table style="font-size:10.5pt; margin-bottom:10px;">
    <thead>
      <tr style="background:#e2e8f0;">
        <th style="border:1px solid #333;padding:5px 6px;">TT</th>
        <th style="border:1px solid #333;padding:5px 6px;text-align:left;">Tiêu chí triển khai</th>
        <th style="border:1px solid #333;padding:5px 6px;text-align:left;">Minh chứng trích từ giáo án</th>
        <th style="border:1px solid #333;padding:5px 6px;text-align:left;">Cơ sở bảo đảm triển khai tại lớp</th>
      </tr>
    </thead>
    <tbody>${checksRows}</tbody>
  </table>

  <div style="font-weight:bold; font-size:11.5pt; margin:10px 0 4px;">II. PHƯƠNG ÁN TRIỂN KHAI THEO 3 MỨC CƠ SỞ VẬT CHẤT THỰC TẾ TẠI VIỆT NAM</div>
  <table style="font-size:10pt; margin-bottom:10px;">
    <thead>
      <tr style="background:#e2e8f0;">
        <th style="border:1px solid #333;padding:5px 6px;text-align:left;">Mức độ CSVC &amp; Bối cảnh</th>
        <th style="border:1px solid #333;padding:5px 6px;text-align:left;">Phương án sân bãi &amp; Dụng cụ</th>
        <th style="border:1px solid #333;padding:5px 6px;text-align:left;">Tổ chức lớp học (${escapeHtml(report.typicalClassSize)})</th>
        <th style="border:1px solid #333;padding:5px 6px;text-align:left;">Kết quả kiểm chứng dự kiến</th>
      </tr>
    </thead>
    <tbody>${scenarioRows}</tbody>
  </table>

  <div style="font-weight:bold; font-size:11.5pt; margin:10px 0 4px;">III. DANH MỤC MINH CHỨNG THỰC ĐỊA ĐỀ XUẤT LƯU HỒ SƠ (DỰ GIỜ / SKKN / KIỂM ĐỊNH)</div>
  <div style="font-size:10.5pt; margin-bottom:14px;">${checklistHtml}</div>

  <table style="border:none; margin-top:14px; font-size:11pt;">
    <tr>
      <td style="border:none; width:50%; text-align:center; vertical-align:top;">
        <strong>XÁC NHẬN CỦA TỔ CHUYÊN MÔN</strong><br/>
        <span style="font-style:italic; font-size:10pt;">(Ký, ghi rõ họ tên)</span>
      </td>
      <td style="border:none; width:50%; text-align:center; vertical-align:top;">
        ${meta.approvalDate ? `<div style="font-style:italic; font-size:10.5pt;">${escapeHtml(meta.approvalDate)}</div>` : ''}
        <strong>GIÁO VIÊN THỰC HIỆN</strong><br/>
        <span style="font-style:italic; font-size:10pt;">(Ký, ghi rõ họ tên)</span>
        ${teacherName ? `<br/><br/><br/><strong>${escapeHtml(teacherName)}</strong>` : ''}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function downloadPracticalFeasibilityWordVi(
  lesson: StandaloneAppendixLessonMeta,
  report: PracticalFeasibilityReport,
  meta: StandaloneAppendixDocMeta = {},
  fileName?: string
): void {
  const html = buildPracticalFeasibilityHtmlVi(lesson, report, meta);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const defaultName = `MinhChung_TrienKhaiThucTe_CSVC_Lop${lesson.grade}${lesson.week ? `_Tuan${lesson.week}` : ''}.doc`;
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || defaultName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ============================================================================
 * STANDALONE INTERNATIONAL APPENDIX FILE EXPORTER (.DOC & A4 PRINT)
 * ============================================================================ */

export interface StandaloneAppendixLessonMeta extends BuildIntlViPackInput {
  week?: number;
  period?: number;
  className?: string;
}

export interface StandaloneAppendixDocMeta {
  schoolName?: string;
  departmentName?: string;
  teacherName?: string;
  schoolYear?: string;
  dateRange?: string;
  approvalDate?: string;
  titlePrefix?: string;
}

export function buildStandaloneAppendixHtmlVi(
  lessons: StandaloneAppendixLessonMeta[],
  meta: StandaloneAppendixDocMeta = {}
): string {
  const schoolName = meta.schoolName || 'TRƯỜNG HỌC ...';
  const deptName = meta.departmentName || 'TỔ CHUYÊN MÔN GIÁO DỤC THỂ CHẤT';
  const teacherName = meta.teacherName || '';
  const schoolYear = meta.schoolYear || '2026 - 2027';
  const dateRange = meta.dateRange || '';

  const pagesHtml = lessons
    .map((lesson, idx) => {
      const pack = buildInternationalStandardPackVi(lesson);
      const blockHtml = renderInternationalStandardPackHtml(pack);
      const levelText =
        lesson.level === 'primary'
          ? 'TIỂU HỌC'
          : lesson.level === 'thcs'
            ? 'THCS'
            : 'THPT';
      return `
        ${idx > 0 ? '<div style="page-break-before: always;"></div>' : ''}
        <div class="appendix-page">
          <table style="width:100%; border:none; border-collapse:collapse; margin-bottom:8px;">
            <tr>
              <td style="border:none; width:54%; vertical-align:top; font-size:11pt;">
                <div><strong>${escapeHtml(schoolName)}</strong></div>
                <div>${escapeHtml(deptName)}</div>
              </td>
              <td style="border:none; width:46%; text-align:right; vertical-align:top; font-size:11pt;">
                <div><strong>PHỤ LỤC GIÁO ÁN GDTC CHUẨN QUỐC TẾ (${levelText})</strong></div>
                <div style="font-style:italic;">Năm học: ${escapeHtml(schoolYear)}${dateRange ? ` · ${escapeHtml(dateRange)}` : ''}</div>
              </td>
            </tr>
          </table>

          <div style="text-align:center; margin:6px 0 8px;">
            <div style="font-size:13pt; font-weight:bold; text-transform:uppercase;">
              PHỤ LỤC CHUẨN TRƯỜNG HỌC QUỐC TẾ — KHỐI LỚP ${lesson.grade}
            </div>
            <div style="font-size:11.5pt; font-weight:bold; margin-top:2px;">
              Bài dạy: ${escapeHtml(lesson.lessonTitle)}
            </div>
            <div style="font-size:10.5pt; font-style:italic; color:#334155; margin-top:2px;">
              ${lesson.topic ? `Chủ đề: ${escapeHtml(lesson.topic)} · ` : ''}${lesson.week ? `Tuần ${lesson.week}` : ''}${lesson.period ? ` · Tiết PPCT ${lesson.period}` : ''}${lesson.className ? ` · Lớp ${escapeHtml(lesson.className)}` : ''}
            </div>
          </div>

          ${blockHtml}

          <table style="width:100%; border:none; border-collapse:collapse; margin-top:16px; font-size:11pt;">
            <tr>
              <td style="border:none; width:50%; text-align:center; vertical-align:top;">
                <strong>TỔ TRƯỞNG CHUYÊN MÔN</strong><br/>
                <span style="font-style:italic; font-size:10pt;">(Ký, ghi rõ họ tên)</span>
              </td>
              <td style="border:none; width:50%; text-align:center; vertical-align:top;">
                ${meta.approvalDate ? `<div style="font-style:italic; font-size:10.5pt; margin-bottom:2px;">${escapeHtml(meta.approvalDate)}</div>` : ''}
                <strong>GIÁO VIÊN BIÊN SOẠN</strong><br/>
                <span style="font-style:italic; font-size:10pt;">(Ký, ghi rõ họ tên)</span>
                ${teacherName ? `<br/><br/><br/><strong>${escapeHtml(teacherName)}</strong>` : ''}
              </td>
            </tr>
          </table>
        </div>
      `;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40"
      lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(meta.titlePrefix || 'Phụ lục Giáo án GDTC Chuẩn Quốc tế')}</title>
  <style>
    @page { size: A4 portrait; margin: 1.5cm 1.4cm 1.5cm 1.8cm; }
    body {
      font-family: "Times New Roman", Times, serif;
      font-size: 11.5pt;
      line-height: 1.38;
      color: #0f172a;
      margin: 0;
      padding: 0;
    }
    table { border-collapse: collapse; }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;
}

export function downloadStandaloneAppendixWordVi(
  lessons: StandaloneAppendixLessonMeta[],
  meta: StandaloneAppendixDocMeta = {},
  fileName?: string
): void {
  if (!lessons || lessons.length === 0) return;
  const html = buildStandaloneAppendixHtmlVi(lessons, meta);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const first = lessons[0];
  const defaultName =
    lessons.length === 1
      ? `PhuLuc_ChuanQuocTe_Lop${first.grade}${first.week ? `_Tuan${first.week}` : ''}.doc`
      : `PhuLuc_ChuanQuocTe_Bo${lessons.length}Bai${first.week ? `_Tuan${first.week}` : ''}.doc`;
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || defaultName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function printStandaloneAppendixVi(
  lessons: StandaloneAppendixLessonMeta[],
  meta: StandaloneAppendixDocMeta = {}
): void {
  if (!lessons || lessons.length === 0) return;
  const html = buildStandaloneAppendixHtmlVi(lessons, meta);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  }, 300);
}

