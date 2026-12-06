import { DiagramAttachment, SchoolSettings, SecondaryActivityTableRow } from '../types/gdtc';
import { getResolvedDatesForWeek, stripLocationFromApprovalDate } from '../utils/academicCalendar';

export type ThcsGradeLevel = 6 | 7 | 8 | 9;

export type ThcsElectiveSport = 'cau_long' | 'bong_da' | 'bong_ro' | 'da_cau';

export type ThcsLessonKind = 'new' | 'practice' | 'review' | 'assessment' | 'theory';

export interface ThcsElectiveSportMeta {
  id: ThcsElectiveSport;
  name: string;
  shortName: string;
  equipment: string;
}

export const THCS_ELECTIVE_SPORTS: ThcsElectiveSportMeta[] = [
  {
    id: 'cau_long',
    name: 'Cầu lông',
    shortName: 'Cầu lông',
    equipment: 'Vợt cầu lông, quả cầu, lưới cầu lông, còi, đồng hồ bấm giây, tranh kỹ thuật',
  },
  {
    id: 'bong_da',
    name: 'Bóng đá',
    shortName: 'Bóng đá',
    equipment: 'Bóng đá cỡ 4/5 (1 quả/2–4 HS), cọc tiêu (cone), áo bib phân đội, còi, đồng hồ',
  },
  {
    id: 'bong_ro',
    name: 'Bóng rổ',
    shortName: 'Bóng rổ',
    equipment: 'Bóng rổ cỡ 6/7 (1 quả/2–4 HS), bảng rổ chuẩn THCS, cọc tiêu, còi, đồng hồ bấm giây',
  },
  {
    id: 'da_cau',
    name: 'Đá cầu',
    shortName: 'Đá cầu',
    equipment: 'Quả cầu đá tiêu chuẩn (1 quả/2 HS), lưới đá cầu, vạch sân, còi, tranh kỹ thuật',
  },
];

export function getThcsElectiveSportMeta(sport: ThcsElectiveSport): ThcsElectiveSportMeta {
  return THCS_ELECTIVE_SPORTS.find((s) => s.id === sport) || THCS_ELECTIVE_SPORTS[0];
}

export interface ThcsPpctItem {
  grade: ThcsGradeLevel;
  week: number; // 1..35
  period: number; // 1..70
  semester: 1 | 2;
  topic: string;
  lessonTitle: string;
  lessonKind: ThcsLessonKind;
  domain:
    | 'theory'
    | 'sprint'
    | 'middle_run'
    | 'throw'
    | 'long_jump'
    | 'high_jump'
    | 'exercise'
    | 'aerobics'
    | 'elective'
    | 'assessment';
  equipment: string;
  integrationNotes: string;
  techniqueFocus: string;
  commonErrors: string;
  practiceDrills: string;
}

export interface ThcsWeeklyScheduleRow {
  id: string;
  dayOfWeek: string;
  period: number;
  className: string;
  grade: ThcsGradeLevel;
  lessonTitle: string;
  ppct: number;
  integrationNotes: string;
  equipment: string;
}

export interface ThcsActivity5512 {
  id: string;
  code: 'HĐ1' | 'HĐ2' | 'HĐ3' | 'HĐ4';
  title: string;
  durationLabel: string;
  goal: string;
  content: string;
  lvd: string;
  product: string;
  step1Transfer: string;
  step2Execute: string;
  step3Report: string;
  step4Conclude: string;
  formationNote: string;
  attachments?: DiagramAttachment[];
  leftAttachments?: DiagramAttachment[];
  rightAttachments?: DiagramAttachment[];
  extraRows?: SecondaryActivityTableRow[];
}

export interface ThcsLessonPlan5512 {
  id: string;
  grade: ThcsGradeLevel;
  week: number;
  period: number;
  semester: 1 | 2;
  electiveSport: ThcsElectiveSport;
  topic: string;
  title: string;
  lessonKind: ThcsLessonKind;
  dateRange: string;
  approvalDate: string;
  schoolName: string;
  departmentName: string;
  teacherName: string;
  classList: string;
  durationMinutes: number;
  objectives: {
    knowledge: string;
    generalCompetencies: string;
    specificCompetencies: string;
    qualities: string;
    integration: string;
  };
  equipment: {
    teacher: string;
    student: string;
    venue: string;
  };
  activities: ThcsActivity5512[];
  postLessonReflection: string;
}

interface RawSlotSpec {
  topic: string;
  title: string;
  kind: ThcsLessonKind;
  domain: ThcsPpctItem['domain'];
  equipment: string;
  integration?: string;
  techniqueFocus?: string;
  commonErrors?: string;
  practiceDrills?: string;
}

function buildElectiveSlots(
  grade: ThcsGradeLevel,
  sport: ThcsElectiveSport,
  count: number
): RawSlotSpec[] {
  const sportMeta = getThcsElectiveSportMeta(sport);
  const topicLabel = `PHẦN III. THỂ THAO TỰ CHỌN: ${sportMeta.name.toUpperCase()}`;

  const bankBySportAndGrade: Record<ThcsElectiveSport, Record<ThcsGradeLevel, Array<{ title: string; kind: ThcsLessonKind; tech: string; err: string; drills: string }>>> = {
    cau_long: {
      6: [
        {
          title: 'Bài 1: Tư thế chuẩn bị, cách cầm vợt, cầm cầu và tư thế đứng đánh cầu (Tiết 1)',
          kind: 'new',
          tech: 'TTCB hai chân rộng bằng vai, gối hơi khuỵu, trọng tâm dồn đều; cách cầm vợt thuận tay (như bắt tay, tạo chữ V giữa ngón cái và ngón trỏ) và trái tay; cách cầm cầu không làm gãy lông.',
          err: 'Cầm vợt quá chặt hoặc sai góc chữ V; đứng thẳng gối khiến di chuyển chậm.',
          drills: 'Tập cầm vợt đúng kỹ thuật tại chỗ; tâng cầu bằng mặt vợt thuận tay 20–30 lần; trò chơi "Giữ cầu không rơi".',
        },
        {
          title: 'Bài 1: Luyện tập cách cầm vợt, tâng cầu và di chuyển bước đơn (Tiết 2)',
          kind: 'practice',
          tech: 'Củng cố kỹ thuật cầm vợt linh hoạt kết hợp tâng cầu liên tục và bước đơn tiến – lùi.',
          err: 'Mắt rời khỏi quả cầu khi tâng; bước chân quá dài gây mất thăng bằng.',
          drills: 'Tâng cầu thuận tay kết hợp trái tay theo cặp; di chuyển bước đơn 4 góc sân; thi đua tâng cầu giữa các tổ.',
        },
        {
          title: 'Bài 2: Kỹ thuật di chuyển đơn bước (tiến phải, tiến trái, lùi phải, lùi trái) (Tiết 1)',
          kind: 'new',
          tech: 'Từ TTCB xoay thân, bước chân thuận về hướng cầu rơi, gối khuỵu đàn hồi, tay cầm vợt đưa về vị trí đón cầu rồi nhanh chóng thu về vị trí trung tâm.',
          err: 'Chân bước bị chéo hoặc không quay về trung tâm sân sau mỗi bước di chuyển.',
          drills: 'Di chuyển theo tín hiệu tay của GV (trái – phải – trước – sau) 3 tổ × 30 giây.',
        },
        {
          title: 'Bài 2: Luyện tập di chuyển đơn bước kết hợp mô phỏng đánh cầu (Tiết 2)',
          kind: 'practice',
          tech: 'Phối hợp nhịp nhàng giữa bộ chân di chuyển bước đơn và động tác vung vợt không cầu.',
          err: 'Vung vợt chậm hơn bước chân cuối cùng; thân người ngả quá sâu.',
          drills: 'Luyện tập theo cặp theo sơ đồ 4 điểm; trò chơi "Di chuyển nhặt cầu tiếp sức".',
        },
        {
          title: 'Bài 3: Kỹ thuật phát cầu thấp tay thuận tay (Tiết 1)',
          kind: 'new',
          tech: 'Chân trái trước, chân phải sau; tay trái cầm cầu ngang hông, tay phải cầm vợt đưa từ sau ra trước – lên trên tiếp xúc đế cầu dưới thắt lưng, đẩy cầu bay qua lưới vào ô phát cầu chéo.',
          err: 'Tiếp xúc cầu cao hơn thắt lưng (phạm luật); thả cầu quá xa thân người dẫn đến đánh trượt.',
          drills: 'Mô phỏng động tác không cầu; phát cầu vào tường/vạch mục tiêu; phát cầu qua lưới theo cặp.',
        },
        {
          title: 'Bài 3: Luyện tập kỹ thuật phát cầu thấp tay thuận tay vào ô quy định (Tiết 2)',
          kind: 'practice',
          tech: 'Ổn định điểm tiếp xúc cầu và điều chỉnh lực cổ tay để cầu rơi đúng ô chéo quy định.',
          err: 'Lực đánh quá mạnh làm cầu bay ra ngoài biên ngang cuối sân.',
          drills: 'Phát cầu vào vòng tròn/ô mục tiêu (10 quả/lượt × 3 lượt); thi phát cầu chính xác theo tổ.',
        },
        {
          title: 'Bài 4: Kỹ thuật đánh cầu thấp tay thuận tay (Tiết 1)',
          kind: 'new',
          tech: 'Từ TTCB bước chân phải chếch trước, hạ thấp trọng tâm, mở mặt vợt đưa từ sau ra trước – lên trên tiếp xúc cầu ở phía trước thân, đánh cầu bay cao sâu về cuối sân đối phương.',
          err: 'Gập cổ tay quá sớm làm cầu đi thấp rúc lưới; không bước chân đón cầu.',
          drills: 'Tung cầu nhẹ cho bạn tập đánh cầu thấp tay thuận tay (3 tổ × 10 quả).',
        },
        {
          title: 'Bài 4: Luyện tập đánh cầu thấp tay thuận tay & trái tay (Tiết 2)',
          kind: 'practice',
          tech: 'Chuyển đổi linh hoạt giữa đánh cầu thấp tay thuận tay và trái tay qua lại qua lưới.',
          err: 'Không xoay ngón cái tì vào cạnh vợt khi đánh cầu trái tay.',
          drills: 'Đánh cầu qua lại theo cặp 2 người; tập giữ nhịp đánh liên tục 10–15 chạm.',
        },
        {
          title: 'Ôn tập tổng hợp di chuyển, phát cầu và đánh cầu thấp tay (Tiết 1)',
          kind: 'review',
          tech: 'Kết nối hoàn chỉnh chuỗi phát cầu → di chuyển → đánh cầu thấp tay đúng luật cơ bản.',
          err: 'Đứng chết một chỗ sau khi đánh cầu; lỗi chạm lưới hoặc dẫm vạch phát cầu.',
          drills: 'Đấu tập đơn/đôi nửa sân tính 7 điểm; củng cố luật cầu lông cơ bản.',
        },
        {
          title: 'Kiểm tra giữa Học kì II: Kỹ thuật phát cầu và đánh cầu thấp tay',
          kind: 'assessment',
          tech: 'Đánh giá đúng kỹ thuật cầm vợt, tư thế phát cầu thấp tay và khả năng đánh cầu qua lưới.',
          err: 'Nhắc nhở tâm lí bình tĩnh, không vội vàng khi vào lượt kiểm tra.',
          drills: 'Kiểm tra theo danh sách lớp (mỗi HS thực hiện 5 quả phát cầu + đánh cầu qua lại); nhóm chưa kiểm tra tự ôn luyện.',
        },
        {
          title: 'Luyện tập nâng cao: Phối hợp di chuyển và đánh cầu thấp tay qua lưới (Tiết 1)',
          kind: 'practice',
          tech: 'Tăng tốc độ di chuyển đón cầu ở hai góc trước sân và đưa cầu sâu về cuối sân.',
          err: 'Cầu đi bổng ngắn tạo cơ hội cho đối phương tấn công.',
          drills: 'Bài tập 1 tung – 1 di chuyển đánh cầu 2 góc trước; đấu tập vòng tròn theo nhóm 4 HS.',
        },
        {
          title: 'Luyện tập nâng cao: Đấu tập ứng dụng luật Cầu lông cơ bản (Tiết 2)',
          kind: 'practice',
          tech: 'Vận dụng tổng hợp phát cầu, đánh cầu thấp tay và cách tính điểm, đổi giao cầu.',
          err: 'Nhầm lẫn ô đứng phát cầu khi điểm chẵn/lẻ.',
          drills: 'Thi đấu giao hữu theo tổ (mỗi trận 11 điểm), HS thay phiên làm trọng tài đếm điểm.',
        },
      ],
      7: [
        {
          title: 'Bài 1: Kỹ thuật di chuyển đa bước (tiến – lùi – ngang sân) (Tiết 1)',
          kind: 'new',
          tech: 'Kết hợp bước đệm, bước lướt và bước chéo chân di chuyển linh hoạt khắp sân, luôn giữ trọng tâm thấp và mắt hướng về lưới.',
          err: 'Nhảy quá cao khi di chuyển gây tốn sức và chậm nhịp tiếp đất.',
          drills: 'Di chuyển đa bước hình chữ V và ngang sân không cầu 3 tổ × 30 giây.',
        },
        {
          title: 'Bài 1: Luyện tập di chuyển đa bước kết hợp xử lí cầu (Tiết 2)',
          kind: 'practice',
          tech: 'Hoàn thiện nhịp dừng ổn định trước khi chạm cầu và bật nhanh về tâm sân.',
          err: 'Mất thăng bằng thân trên khi dừng đột ngột.',
          drills: 'Di chuyển chạm cầu đặt ở 4 góc sân theo tín hiệu; thi tiếp sức di chuyển đa bước.',
        },
        {
          title: 'Bài 2: Kỹ thuật phát cầu thuận tay cao sâu (Tiết 1)',
          kind: 'new',
          tech: 'Chân trái trước, vai trái hướng lưới; vung vợt rộng từ sau ra trước – lên cao kết hợp gập nhanh cổ tay tiếp xúc cầu ở phía trước – dưới thắt lưng, đưa cầu bay cao sâu sát đường biên cuối sân.',
          err: 'Đánh thiếu lực cổ tay khiến cầu chỉ rơi giữa sân; xoay vai quá chậm.',
          drills: 'Tập thả cầu và phát cầu cao sâu vào vạch đích cuối sân (3 tổ × 10 quả).',
        },
        {
          title: 'Bài 2: Luyện tập phát cầu cao sâu & phát cầu trái tay thấp gần (Tiết 2)',
          kind: 'practice',
          tech: 'Phân biệt rõ biên độ vung vợt giữa phát cầu cao sâu (đánh đơn) và phát cầu trái tay thấp gần (đánh đôi).',
          err: 'Phát cầu trái tay đi quá cao qua lưới.',
          drills: 'Phát cầu luân phiên 2 kiểu vào ô quy định theo cặp.',
        },
        {
          title: 'Bài 3: Kỹ thuật đánh cầu cao thuận tay (Phông cầu) (Tiết 1)',
          kind: 'new',
          tech: 'Nghiêng thân vai trái hướng lưới, tay phải kéo vợt ra sau đầu; đạp chân xoay hông, duỗi thẳng khuỷu tay tiếp xúc cầu ở điểm cao nhất chếch trước trán, gập cổ tay đưa cầu cao sâu.',
          err: 'Tiếp xúc cầu quá thấp hoặc quá sát sau đầu; không xoay hông khi vung vợt.',
          drills: 'Mô phỏng không cầu 2×10 lần; tung cầu cao tại chỗ tập phông cầu theo cặp.',
        },
        {
          title: 'Bài 3: Luyện tập kỹ thuật đánh cầu cao thuận tay qua lưới (Tiết 2)',
          kind: 'practice',
          tech: 'Củng cố điểm tiếp xúc cầu trên cao và quỹ đạo cầu đi vòng cung sâu về cuối sân.',
          err: 'Khuỷu tay bị co khi tiếp xúc làm cầu bay ngắn.',
          drills: 'Đánh cầu cao thuận tay qua lại liên tục theo cặp; nhóm 3 người luân phiên phông cầu.',
        },
        {
          title: 'Bài 4: Phối hợp di chuyển lùi và đánh cầu cao thuận tay (Tiết 1)',
          kind: 'new',
          tech: 'Di chuyển lùi bước chéo kết hợp xoay thân chuẩn bị vợt sớm, đón cầu đúng thời điểm trên cao rồi bật trở về trung tâm.',
          err: 'Lùi thẳng lưng không xoay vai nên đánh bị với và yếu lực.',
          drills: 'Tung cầu cao về cuối sân cho bạn lùi phông cầu (3 tổ × 8 quả).',
        },
        {
          title: 'Bài 4: Luyện tập phối hợp phát cầu – di chuyển – phông cầu (Tiết 2)',
          kind: 'practice',
          tech: 'Thực hiện trôi chảy tổ hợp kỹ thuật cơ bản trong tình huống đánh đơn.',
          err: 'Đánh cầu xong quên thu chân về tư thế sẵn sàng.',
          drills: 'Đấu tập đơn nửa sân chỉ dùng phông cầu và bỏ cầu cao sâu.',
        },
        {
          title: 'Ôn tập tổng hợp kỹ thuật Cầu lông lớp 7',
          kind: 'review',
          tech: 'Hệ thống hóa phát cầu cao sâu, di chuyển đa bước và đánh cầu cao thuận tay.',
          err: 'Sửa lỗi kỹ thuật cá nhân trước kiểm tra giữa kì.',
          drills: 'Chia 4 nhóm luyện tập xoay vòng theo trạm kỹ thuật.',
        },
        {
          title: 'Kiểm tra giữa Học kì II: Kỹ thuật phát cầu và đánh cầu cao thuận tay',
          kind: 'assessment',
          tech: 'Đánh giá chuẩn kỹ thuật phông cầu (tư thế, điểm tiếp xúc, quỹ đạo cầu) và phát cầu cao sâu.',
          err: 'Giữ nhịp hít thở đều và khởi động kỹ khớp vai trước khi kiểm tra.',
          drills: 'Kiểm tra theo nhóm 4 HS trên sân chuẩn; các nhóm còn lại quan sát, hỗ trợ nhặt cầu.',
        },
        {
          title: 'Vận dụng kỹ thuật vào đấu tập đơn và đôi (Tiết 1)',
          kind: 'practice',
          tech: 'Áp dụng chiến thuật đẩy cầu sâu cuối sân kết hợp kéo cầu ngắn gần lưới.',
          err: 'Đánh đôi không phân công rõ vị trí trước – sau / trái – phải.',
          drills: 'Đấu tập đôi 11 điểm theo tổ.',
        },
        {
          title: 'Vận dụng luật thi đấu và tổ chức giải đấu nhóm nhỏ (Tiết 2)',
          kind: 'practice',
          tech: 'Nắm vững luật biên đơn – biên đôi, lỗi chạm lưới và cách điều hành trận đấu mini.',
          err: 'Quên đổi sân hoặc nhầm biên đôi/đơn khi phát cầu.',
          drills: 'Thi đấu vòng tròn giữa các nhóm; nhận xét kỹ thuật – tinh thần thể thao.',
        },
      ],
      8: [
        {
          title: 'Bài 1: Kỹ thuật đánh cầu cao trái tay (Tiết 1)',
          kind: 'new',
          tech: 'Xoay lưng hướng lưới, xoay cán vợt đặt ngón cái tì lên mặt rộng cán vợt; bước chân phải chéo về phía cầu, khuỷu tay dẫn hướng lên cao và bật nhanh cẳng tay – cổ tay tiếp xúc cầu trên cao.',
          err: 'Không xoay chuyển cách cầm vợt sang trái tay; dùng lực cả cánh tay thay vì bật cổ tay.',
          drills: 'Tập động tác không cầu 2×10 lần; tung cầu nhẹ phía trái tập đánh trái tay theo cặp.',
        },
        {
          title: 'Bài 1: Luyện tập đánh cầu cao trái tay kết hợp di chuyển (Tiết 2)',
          kind: 'practice',
          tech: 'Ổn định bước di chuyển chéo đón cầu bên trái và lực bật cổ tay đưa cầu qua lưới.',
          err: 'Đứng đối diện lưới khi đánh trái tay làm biên độ vung vợt bị khóa.',
          drills: 'Đánh cầu qua lại ưu tiên góc trái; luyện tập nhóm 3 người.',
        },
        {
          title: 'Bài 2: Kỹ thuật đập cầu thuận tay tại chỗ (Tiết 1)',
          kind: 'new',
          tech: 'Chuẩn bị giống phông cầu nhưng điểm tiếp xúc cầu hơi chếch về phía trước mặt hơn; gập cổ tay mạnh hướng mặt vợt chúc xuống để cầu bay cắm nhanh sang sân đối phương.',
          err: 'Tiếp xúc cầu quá sau đầu khiến cầu bay bổng lên cao thay vì cắm xuống.',
          drills: 'Tập vung vợt đập cầu không cầu; bạn tung cầu cao cho tập đập cầu vào vạch sân (3 tổ × 8 quả).',
        },
        {
          title: 'Bài 2: Luyện tập kỹ thuật đập cầu thuận tay qua lưới (Tiết 2)',
          kind: 'practice',
          tech: 'Phối hợp nhịp nhàng bước đệm, xoay thân và gập cổ tay nhanh tạo tốc độ cầu.',
          err: 'Đập cầu quá mạnh nhưng sai góc mặt vợt làm cầu rúc lưới.',
          drills: '1 bạn phông cầu – 1 bạn đập cầu thuận tay luân phiên (3 tổ × 10 quả).',
        },
        {
          title: 'Bài 3: Kỹ thuật đỡ đập cầu thuận tay và trái tay (Tiết 1)',
          kind: 'new',
          tech: 'Hạ thấp trọng tâm, hai chân rộng hơn vai, vợt để phía trước ngang ngực; dùng lực bật cổ tay nhẹ đẩy cầu bổng sâu về cuối sân hoặc bỏ nhỏ sát lưới.',
          err: 'Vung tay quá rộng khi đỡ đập khiến không kịp phản xạ.',
          drills: '1 bạn đánh cầu nhanh – 1 bạn phòng thủ đỡ cầu qua lưới theo cặp.',
        },
        {
          title: 'Bài 3: Phối hợp đập cầu và phòng thủ đỡ đập cầu (Tiết 2)',
          kind: 'practice',
          tech: 'Tăng phản xạ đọc hướng cầu và chuyển trạng thái tấn công – phòng thủ.',
          err: 'Mắt nhắm hoặc lùi thân khi thấy đối phương đập cầu.',
          drills: 'Tập đôi công – thủ luân phiên 10 quả đổi vai; đấu tập nửa sân.',
        },
        {
          title: 'Bài 4: Chiến thuật đánh đơn cơ bản & phối hợp kỹ thuật (Tiết 1)',
          kind: 'new',
          tech: 'Phối hợp điều cầu 4 góc (phông cầu sâu – bỏ nhỏ – đập cầu) buộc đối phương di chuyển liên tục.',
          err: 'Đánh cầu lặp lại vào giữa sân nơi đối phương đang đứng sẵn.',
          drills: 'Bài tập chuỗi 3 chạm: Phát cầu cao sâu → phông cầu → đập cầu/đỡ đập.',
        },
        {
          title: 'Bài 4: Luyện tập phối hợp kỹ thuật trong đánh đơn và đánh đôi (Tiết 2)',
          kind: 'practice',
          tech: 'Vận dụng đội hình tấn công (trước – sau) và phòng thủ (song song) trong đánh đôi.',
          err: 'Hai đồng đội tranh cầu ở khu vực giữa sân.',
          drills: 'Đấu tập đôi 11 điểm áp dụng đổi vị trí công – thủ.',
        },
        {
          title: 'Ôn tập kỹ thuật đập cầu thuận tay và đánh cầu cao trái tay',
          kind: 'review',
          tech: 'Rà soát kỹ thuật chuẩn và sửa lỗi góc mặt vợt, điểm chạm cầu.',
          err: 'Khắc phục lỗi rúc lưới hoặc bay ra biên cuối sân.',
          drills: 'Luyện tập phân nhóm theo trình độ (nhóm củng cố – nhóm nâng cao).',
        },
        {
          title: 'Kiểm tra giữa Học kì II: Kỹ thuật đập cầu thuận tay',
          kind: 'assessment',
          tech: 'Đánh giá kỹ thuật đập cầu thuận tay qua lưới vào khu vực quy định.',
          err: 'Khởi động kỹ cổ tay, vai, lưng trước khi thực hiện lượt kiểm tra.',
          drills: 'Mỗi HS thực hiện 5 quả đập cầu từ đường cầu tung chuẩn; đánh giá theo tiêu chí Đạt/Chưa đạt.',
        },
        {
          title: 'Đấu tập ứng dụng tổng hợp các kỹ thuật Cầu lông (Tiết 1)',
          kind: 'practice',
          tech: 'Phối hợp linh hoạt phát cầu, phông cầu, đập cầu và đỡ đập trong thi đấu.',
          err: 'Thiếu kiên nhẫn điều cầu khi gặp đối thủ phòng thủ tốt.',
          drills: 'Thi đấu đơn/đôi tính điểm 15 điểm theo tổ.',
        },
        {
          title: 'Đấu tập và tổng kết môn Thể thao tự chọn Cầu lông (Tiết 2)',
          kind: 'practice',
          tech: 'Nâng cao bản lĩnh thi đấu, tác phong trọng tài và tinh thần đoàn kết.',
          err: 'Chú ý giãn cơ thả lỏng khớp vai và cổ tay sau thi đấu.',
          drills: 'Giao lưu chung kết giữa các tổ; tổng kết rút kinh nghiệm.',
        },
      ],
      9: [
        {
          title: 'Bài 1: Kỹ thuật bật nhảy đánh cầu cao tay bên phải (Tiết 1)',
          kind: 'new',
          tech: 'Di chuyển lùi về bên phải, khuỵu gối bật nhảy nhẹ trên hai chân kết hợp xoay thân trên không, duỗi tay đánh cầu ở điểm cao nhất rồi tiếp đất bằng hai mũi chân giảm chấn.',
          err: 'Bật nhảy quá sớm nên khi đánh cầu đã rơi xuống; tiếp đất cứng gối.',
          drills: 'Bật nhảy xoay thân không cầu 2×8 lần; bật nhảy đánh cầu tung cao theo cặp.',
        },
        {
          title: 'Bài 1: Luyện tập bật nhảy đánh cầu cao tay bên phải (Tiết 2)',
          kind: 'practice',
          tech: 'Củng cố nhịp bật nhảy – chạm cầu trên đỉnh và thu về tâm sân nhanh.',
          err: 'Mất thăng bằng khi tiếp đất sau cú bật nhảy.',
          drills: 'Luyện tập nhóm 3 người: 1 phông sâu góc phải – 1 bật nhảy đánh trả.',
        },
        {
          title: 'Bài 2: Kỹ thuật bật nhảy đập cầu thuận tay (Tiết 1)',
          kind: 'new',
          tech: 'Phối hợp sức bật chân, ưỡn thân nhẹ trên không và gập mạnh cổ tay – cẳng tay tạo cú đập cầu có góc cắm sâu và uy lực lớn.',
          err: 'Tiếp xúc cầu lệch tâm mặt vợt khi bật nhảy; tiếp đất bằng gót chân dễ chấn thương.',
          drills: 'Tập chuỗi bước lùi + bật nhảy đập cầu (3 tổ × 6 quả).',
        },
        {
          title: 'Bài 2: Luyện tập bật nhảy đập cầu kết hợp phòng thủ (Tiết 2)',
          kind: 'practice',
          tech: 'Kết nối tấn công uy lực với phản xạ đánh nối quả cầu sát lưới sau khi đập.',
          err: 'Đứng quan sát sau cú đập mà không lao lên đón cầu trả ngắn.',
          drills: 'Bài tập 2 chạm: Bật nhảy đập cầu → lao lên xử lí cầu lưới.',
        },
        {
          title: 'Bài 3: Kỹ thuật bỏ nhỏ thuận tay và trái tay sát lưới (Tiết 1)',
          kind: 'new',
          tech: 'Bước chân thuận tiến sát lưới, tay cầm vợt vươn dài, thả lỏng cổ tay dùng mặt vợt hơi ngửa hãm lực để cầu rơi sát mép lưới bên sân đối phương.',
          err: 'Vung tay quá mạnh làm cầu bay cao sang sân đối phương (dễ bị chụp lưới).',
          drills: 'Tập bỏ nhỏ thuận tay & trái tay qua lưới ở khoảng cách gần (3 tổ × 10 quả).',
        },
        {
          title: 'Bài 3: Phối hợp bỏ nhỏ sát lưới và đẩy cầu cuối sân (Tiết 2)',
          kind: 'practice',
          tech: 'Che giấu ý đồ động tác trên lưới (giả bỏ nhỏ rồi đẩy sâu hoặc ngược lại).',
          err: 'Chạm vợt vào lưới hoặc vượt qua mặt phẳng trên lưới khi đánh cầu.',
          drills: 'Đánh cầu trên lưới theo cặp giữ nhịp liên tục; trò chơi "Vua bỏ nhỏ".',
        },
        {
          title: 'Bài 4: Phối hợp chiến thuật tấn công và phòng thủ trong thi đấu (Tiết 1)',
          kind: 'new',
          tech: 'Tổ chức chuỗi đánh đơn/đôi: Phông sâu – bật nhảy đập cầu – bỏ nhỏ sát lưới – kéo cầu chéo sân.',
          err: 'Phân phối thể lực không hợp lí trong set đấu dài.',
          drills: 'Bài tập tình huống thi đấu theo sơ đồ chiến thuật 4 góc sân.',
        },
        {
          title: 'Bài 4: Luyện tập đấu tập đơn và đôi theo luật thi đấu hiện hành (Tiết 2)',
          kind: 'practice',
          tech: 'Vận dụng thành thạo kỹ – chiến thuật Cầu lông lớp 9 và vai trò trọng tài biên/chính.',
          err: 'Thiếu phối hợp bọc lót trong đánh đôi.',
          drills: 'Đấu tập đôi nam/nữ/đôi nam nữ theo bảng.',
        },
        {
          title: 'Ôn tập kỹ thuật bật nhảy đập cầu và bỏ nhỏ sát lưới',
          kind: 'review',
          tech: 'Hoàn thiện kỹ thuật trọng tâm chuẩn bị kiểm tra giữa kì II.',
          err: 'Điều chỉnh lực cổ tay khi chuyển nhanh từ đập mạnh sang bỏ nhỏ mềm mại.',
          drills: 'Luyện tập theo trạm tự chọn và sửa lỗi cá nhân.',
        },
        {
          title: 'Kiểm tra giữa Học kì II: Kỹ thuật bật nhảy đập cầu / bỏ nhỏ sát lưới',
          kind: 'assessment',
          tech: 'Đánh giá tổng hợp kỹ thuật bật nhảy đập cầu thuận tay và bỏ nhỏ sát lưới.',
          err: 'Nhấn mạnh an toàn tiếp đất bằng mũi chân và khởi động kỹ cổ chân.',
          drills: 'Kiểm tra thực hành theo nhóm 4 HS.',
        },
        {
          title: 'Đấu tập nâng cao và vận dụng rèn luyện sức khỏe hằng ngày (Tiết 1)',
          kind: 'practice',
          tech: 'Rèn luyện sức bền chuyên môn và tâm lí thi đấu ổn định.',
          err: 'Chú ý bổ sung nước và điều hòa nhịp thở giữa các hiệp.',
          drills: 'Giải đấu giao hữu Cầu lông cấp lớp (vòng loại).',
        },
        {
          title: 'Thi đấu tổng kết chủ đề Thể thao tự chọn Cầu lông (Tiết 2)',
          kind: 'practice',
          tech: 'Tổng hợp toàn bộ kỹ thuật Cầu lông THCS và xây dựng thói quen tập luyện suốt đời.',
          err: 'Thực hiện nghiêm túc thả lỏng hồi tĩnh sau thi đấu.',
          drills: 'Vòng chung kết nhóm/tổ và tổng kết đánh giá.',
        },
      ],
    },
    bong_da: {
      6: [
        { title: 'Bài 1: Làm quen với bóng, di chuyển không bóng và tâng bóng bằng mu bàn chân (Tiết 1)', kind: 'new', tech: 'Cảm giác bóng bằng lòng, mu, gầm bàn chân; tâng bóng mu giữa giữ cổ chân chắc, mắt nhìn bóng.', err: 'Đá bóng quá mạnh làm bóng văng xa; đứng cứng gối.', drills: 'Dẫn bóng chậm bằng 2 chân; tập tâng bóng 1 chạm – bắt bóng (3 tổ × 15 lần).' },
        { title: 'Bài 1: Luyện tập cảm giác bóng và dẫn bóng chậm theo đường thẳng (Tiết 2)', kind: 'practice', tech: 'Kiểm soát bóng sát chân khi di chuyển thẳng bằng lòng và mu ngoài.', err: 'Đẩy bóng quá xa tầm khống chế; cúi đầu không quan sát phía trước.', drills: 'Dẫn bóng thẳng 15m quay đầu theo tổ; trò chơi "Dẫn bóng tiếp sức".' },
        { title: 'Bài 2: Kỹ thuật đá bóng bằng lòng bàn chân (Tiết 1)', kind: 'new', tech: 'Chạy đà chếch, chân trụ đặt ngang bóng cách 10–15cm mũi chân hướng mục tiêu; chân lăng mở hông xoay mũi chân ra ngoài, tiếp xúc tâm bóng bằng lòng bàn chân.', err: 'Chân trụ đặt quá sau hoặc quá sát bóng; cổ chân thả lỏng khiến đường chuyền yếu.', drills: 'Đá bóng lòng bàn chân vào tường / theo cặp cự li 6–8m (3 tổ × 15 lượt).' },
        { title: 'Bài 2: Luyện tập chuyền và đỡ bóng bằng lòng bàn chân (Tiết 2)', kind: 'practice', tech: 'Kết hợp đỡ bóng êm (thu chân theo chiều bóng đến) rồi chuyền lại bằng lòng bàn chân.', err: 'Căng cứng chân khi đỡ làm bóng bật xa khỏi tầm chân.', drills: 'Chuyền – đỡ bóng theo cặp 8–10m; vòng tròn chuyền bóng 1–2 chạm.' },
        { title: 'Bài 3: Kỹ thuật dẫn bóng bằng lòng bàn chân và mu ngoài (Tiết 1)', kind: 'new', tech: 'Chạy bước vừa phải, dùng lòng hoặc mu ngoài đẩy bóng nhẹ phía trước 30–50cm, thân hơi ngả trước, mắt quan sát bao quát.', err: 'Đạp lên bóng hoặc đẩy bóng quá dài mất kiểm soát.', drills: 'Dẫn bóng luồn qua 5 cọc tiêu cự li 15m (3 lượt/HS).' },
        { title: 'Bài 3: Luyện tập dẫn bóng vượt chướng ngại vật kết hợp chuyền bóng (Tiết 2)', kind: 'practice', tech: 'Chuyển đổi nhịp nhàng giữa dẫn bóng tốc độ trung bình và chuyền bóng chính xác cho đồng đội.', err: 'Không giảm tốc độ nhẹ trước khi tung đường chuyền.', drills: 'Dẫn bóng qua 4 cọc rồi chuyền lòng bàn chân cho bạn đối diện.' },
        { title: 'Bài 4: Kỹ thuật dừng bóng lăn sệt bằng gầm và lòng bàn chân (Tiết 1)', kind: 'new', tech: 'Mũi bàn chân nâng nhẹ tạo góc hẹp với mặt sân để hãm bóng bằng gầm chân, hoặc thu lòng bàn chân nhẹ nhàng.', err: 'Giẫm thẳng trọng tâm lên quả bóng dễ trượt ngã.', drills: 'Nhóm 2 người: 1 chuyền sệt – 1 dừng bóng bằng gầm/lòng chân luân phiên.' },
        { title: 'Bài 4: Phối hợp dẫn bóng – chuyền bóng – dừng bóng (Tiết 2)', kind: 'practice', tech: 'Thực hiện liên hoàn kỹ thuật cơ bản trong nhóm 3–4 học sinh.', err: 'Đứng chờ bóng thay vì di chuyển đón bóng.', drills: 'Bài tập tam giác chuyền – đỡ – dẫn bóng; trò chơi "Đá ma 4 đánh 1".' },
        { title: 'Ôn tập tổng hợp đá bóng lòng bàn chân và dẫn bóng', kind: 'review', tech: 'Hệ thống hóa tư thế chân trụ, mặt tiếp xúc và kiểm soát bóng.', err: 'Sửa lỗi cổ chân lỏng và mất thăng bằng khi dẫn bóng đổi hướng.', drills: 'Luyện tập theo 3 trạm kỹ thuật; ôn luật bóng đá 5 người cơ bản.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật dẫn bóng và đá bóng bằng lòng bàn chân', kind: 'assessment', tech: 'Đánh giá dẫn bóng qua 5 cọc tiêu 15m và chuyền bóng chính xác vào khung mục tiêu.', err: 'Khởi động kỹ khớp cổ chân, gối và hông trước khi kiểm tra.', drills: 'Kiểm tra thực hành theo danh sách tổ.' },
        { title: 'Vận dụng kỹ thuật vào trò chơi và đấu tập mini 5v5 (Tiết 1)', kind: 'practice', tech: 'Phối hợp chuyền ngắn, di chuyển tìm khoảng trống và giữ vị trí.', err: 'Cả nhóm dồn cục vào một chỗ tranh bóng.', drills: 'Đấu tập sân nhỏ 5v5 (2 hiệp × 7 phút).' },
        { title: 'Đấu tập ứng dụng luật bóng đá 5 người & tổng kết (Tiết 2)', kind: 'practice', tech: 'Áp dụng luật biên, phạt góc, tinh thần fair-play và an toàn va chạm.', err: 'Không chuồi bóng nguy hiểm trên sân cứng.', drills: 'Giao lưu bóng đá mini giữa các tổ; thả lỏng hồi tĩnh.' },
      ],
      7: [
        { title: 'Bài 1: Kỹ thuật đá bóng bằng mu trong bàn chân (Tiết 1)', kind: 'new', tech: 'Chạy đà chếch 45°, chân trụ đặt sau – ngang bóng 20–25cm; vung chân lăng theo đường vòng cung, tiếp xúc phần dưới – tâm bóng bằng mu trong để chuyền bổng hoặc sút cầu môn.', err: 'Chạy đà thẳng nên khó mở góc tiếp xúc bằng mu trong.', drills: 'Tập chạy đà đặt chân trụ không bóng; chuyền bóng cự li 12–15m theo cặp.' },
        { title: 'Bài 1: Luyện tập đá bóng bằng mu trong bàn chân vào mục tiêu (Tiết 2)', kind: 'practice', tech: 'Điều chỉnh lực vung chân và độ ngả thân để kiểm soát độ cao đường bóng.', err: 'Ngả người ra sau quá nhiều làm bóng bay vọt xà.', drills: 'Chuyền bóng vượt vạch mục tiêu; sút cầu môn mini bằng mu trong (3 tổ × 6 quả).' },
        { title: 'Bài 2: Kỹ thuật dừng bóng bằng mu trong bàn chân (Tiết 1)', kind: 'new', tech: 'Nâng nhẹ chân đón điểm rơi bóng, thả lỏng cổ chân thu về theo chiều chuyển động của bóng để bóng rơi êm trước mũi chân.', err: 'Căng cứng bàn chân làm bóng bật văng xa.', drills: 'Tung bóng thấp theo cặp tập hãm bóng bằng mu trong.' },
        { title: 'Bài 2: Luyện tập phối hợp chuyền – dừng bóng bằng mu trong (Tiết 2)', kind: 'practice', tech: 'Nhanh chóng khống chế bóng gọn 1 nhịp và chuyền bóng tiếp ngay ở nhịp 2.', err: 'Mất quá nhiều nhịp chạm làm chậm tình huống.', drills: 'Chuyền – khống chế bóng theo nhóm 4 người hình vuông.' },
        { title: 'Bài 3: Kỹ thuật dẫn bóng bằng mu giữa bàn chân (Tiết 1)', kind: 'new', tech: 'Duỗi mũi bàn chân hướng xuống dưới, dùng mu giữa đẩy bóng thẳng về trước khi tăng tốc ở khoảng trống rộng.', err: 'Đẩy bóng bằng mũi giày khiến bóng đi lệch hướng.', drills: 'Dẫn bóng tốc độ 20m theo đường thẳng (3 lượt/HS).' },
        { title: 'Bài 3: Phối hợp dẫn bóng mu giữa – lòng bàn chân & đổi hướng (Tiết 2)', kind: 'practice', tech: 'Tăng tốc bằng mu giữa và ngoặt bóng đổi hướng bằng lòng/mu ngoài.', err: 'Không hạ trọng tâm khi ngoặt bóng.', drills: 'Chạy dẫn bóng hình chữ Z quanh cọc tiêu.' },
        { title: 'Bài 4: Phối hợp dẫn bóng tốc độ và sút cầu môn bằng mu trong (Tiết 1)', kind: 'new', tech: 'Dẫn bóng 10–12m, điều chỉnh nhịp bước cuối cùng rồi sút cầu môn chính xác bằng mu trong.', err: 'Bước cuối quá dài hoặc quá ngắn gây sút hụt tâm bóng.', drills: 'Tổ hợp dẫn bóng 10m + sút cầu môn theo hàng dọc.' },
        { title: 'Bài 4: Phối hợp chuyền – chạy chỗ – dứt điểm nhóm 3 người (Tiết 2)', kind: 'practice', tech: 'Bật tường 1–2 giữa hai đồng đội và di chuyển đón bóng dứt điểm.', err: 'Chuyền xong đứng yên không chạy mở góc.', drills: 'Tập bật tường tam giác kết thúc bằng sút cầu môn.' },
        { title: 'Ôn tập kỹ thuật đá bóng mu trong và dẫn bóng mu giữa', kind: 'review', tech: 'Hoàn thiện kỹ thuật chuẩn bị kiểm tra giữa kì II.', err: 'Khắc phục lỗi sút lệch tâm bóng và mất thăng bằng chân trụ.', drills: 'Luyện tập theo 3 trạm kỹ thuật; củng cố luật việt vị cơ bản.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật đá bóng mu trong & dẫn bóng', kind: 'assessment', tech: 'Đánh giá dẫn bóng mu giữa 15m kết hợp sút/chuyền mu trong vào đích.', err: 'Khởi động kỹ cơ đùi sau và cổ chân.', drills: 'Kiểm tra lần lượt từng HS theo tiêu chí kỹ thuật và độ chính xác.' },
        { title: 'Đấu tập 5v5 – 7v7 vận dụng chiến thuật phối hợp nhóm (Tiết 1)', kind: 'practice', tech: 'Áp dụng chuyền dài bằng mu trong chuyển cánh và phối hợp nhóm 3 người.', err: 'Cầm bóng quá lâu không quan sát đồng đội.', drills: 'Thi đấu tập theo tổ.' },
        { title: 'Đấu tập tổng kết chủ đề Bóng đá lớp 7 (Tiết 2)', kind: 'practice', tech: 'Nâng cao ý thức đồng đội, tuân thủ trọng tài và an toàn sân bãi.', err: 'Thả lỏng cơ đùi – bắp chân đầy đủ sau trận đấu.', drills: 'Giao hữu vòng tròn và tổng kết.' },
      ],
      8: [
        { title: 'Bài 1: Kỹ thuật đá bóng bằng mu ngoài bàn chân (Tiết 1)', kind: 'new', tech: 'Chạy đà hơi chếch, chân trụ đặt ngang – cách bóng 15–20cm; xoay mũi chân lăng hơi vào trong, vung mạnh tiếp xúc tâm bóng bằng phần mu ngoài.', err: 'Không xoay nhẹ mũi chân vào trong khiến bóng chạm mũi giày.', drills: 'Tập đá bóng mu ngoài cự li 10–12m theo cặp.' },
        { title: 'Bài 1: Luyện tập đá bóng mu ngoài và dẫn bóng đổi hướng (Tiết 2)', kind: 'practice', tech: 'Kết hợp đẩy bóng bằng mu ngoài ngoặt nhanh qua cọc rồi chuyền bóng.', err: 'Thân người quá thẳng khi đổi hướng.', drills: 'Dẫn bóng slalom qua 6 cọc + chuyền mu ngoài.' },
        { title: 'Bài 2: Kỹ thuật dừng bóng bằng đùi và ngực (Tiết 1)', kind: 'new', tech: 'Đỡ đùi: nâng đùi vuông góc đón bóng và hạ đùi nhẹ theo chiều rơi; Đỡ ngực: hơi ưỡn ngực, thu vai – ngả nhẹ thân trên để giảm xung lực bóng.', err: 'Để bóng chạm đầu gối (nảy xa) hoặc gồng cứng ngực.', drills: 'Tung bóng bổng nhẹ theo cặp tập đỡ đùi và đỡ ngực (3 tổ × 10 lượt).' },
        { title: 'Bài 2: Luyện tập khống chế bóng bổng kết hợp chuyền sệt (Tiết 2)', kind: 'practice', tech: 'Khống chế bóng gọn gàng trong phạm vi 1m rồi chuyền ngay cho đồng đội.', err: 'Chậm chuyển đổi từ tư thế đón bóng sang tư thế chuyền.', drills: 'Nhóm 3 người: tung bóng bổng → đỡ đùi/ngực → chuyền lòng bàn chân.' },
        { title: 'Bài 3: Kỹ thuật đánh đầu bằng trán giữa (Tiết 1)', kind: 'new', tech: 'Mắt mở quan sát bóng, hơi ưỡn thân trên ra sau rồi gập nhanh thân trên và cổ, dùng vùng trán giữa tiếp xúc tâm bóng hướng mục tiêu.', err: 'Nhắm mắt hoặc dùng đỉnh đầu tiếp xúc bóng gây đau và sai hướng.', drills: 'Tự tung nhẹ tập cảm giác trán giữa; bạn tung bóng mềm cự li 3–4m tập đánh đầu (2 tổ × 8 lần).' },
        { title: 'Bài 3: Luyện tập đánh đầu tại chỗ và có bước đà nhẹ (Tiết 2)', kind: 'practice', tech: 'Chủ động di chuyển chọn điểm rơi trước khi gập thân đánh đầu.', err: 'Đứng chờ bóng rơi xuống đầu thay vì chủ động đánh vào bóng.', drills: 'Nhóm 2–3 HS tung bóng mềm tập đánh đầu vào khung đích.' },
        { title: 'Bài 4: Phối hợp chiến thuật tấn công biên & dứt điểm (Tiết 1)', kind: 'new', tech: 'Dẫn bóng xuống biên, tạt bóng bằng mu trong/mu ngoài cho đồng đội băng vào khống chế dứt điểm.', err: 'Băng cắt quá sớm dẫn đến lỡ nhịp bóng.', drills: 'Tập phối hợp cánh phải/trái nhóm 4 HS.' },
        { title: 'Bài 4: Đấu tập ứng dụng kỹ thuật Bóng đá lớp 8 (Tiết 2)', kind: 'practice', tech: 'Phối hợp toàn diện chuyền, đỡ bổng, dẫn bóng và dứt điểm.', err: 'Giữ khoảng cách đội hình công – thủ hợp lí.', drills: 'Đấu tập 7v7 hoặc 5v5 có điều kiện.' },
        { title: 'Ôn tập kỹ thuật đá bóng mu ngoài và dừng bóng bằng đùi/ngực', kind: 'review', tech: 'Củng cố động tác chuẩn trước kiểm tra giữa kì.', err: 'Sửa lỗi chọn điểm rơi bóng bổng.', drills: 'Luyện tập theo 3 trạm kỹ thuật.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật dừng bóng bổng và đá bóng mu ngoài', kind: 'assessment', tech: 'Đánh giá khống chế bóng bằng đùi/ngực và chuyền/sút bằng mu ngoài.', err: 'Khởi động kỹ toàn thân và cổ chân.', drills: 'Kiểm tra theo danh sách lớp.' },
        { title: 'Đấu tập nâng cao & tổ chức đội hình thi đấu (Tiết 1)', kind: 'practice', tech: 'Áp dụng sơ đồ 1-2-1 (sân 5) hoặc 2-3-1 (sân 7), kèm người và bọc lót.', err: 'Thiếu thông tin liên lạc trên sân.', drills: 'Thi đấu giao hữu giữa các tổ.' },
        { title: 'Tổng kết thi đấu Bóng đá lớp 8 (Tiết 2)', kind: 'practice', tech: 'Rèn thể lực bền chuyên môn và tinh thần fair-play.', err: 'Thả lỏng giãn cơ sâu sau thi đấu.', drills: 'Chung kết giải mini cấp lớp.' },
      ],
      9: [
        { title: 'Bài 1: Kỹ thuật đá bóng bằng mu giữa bàn chân & ném biên (Tiết 1)', kind: 'new', tech: 'Đá mu giữa: chạy đà thẳng, chân trụ ngang bóng, khóa cổ chân duỗi mũi chân sút thẳng tâm bóng; Ném biên: hai chân chạm đất ngoài đường biên, hai tay cầm bóng đưa từ sau đầu ném thẳng qua đầu.', err: 'Nhấc gót/chân khỏi mặt sân khi ném biên (lỗi kỹ thuật); sút mu giữa bị vấp mũi giày xuống sân.', drills: 'Tập ném biên chuẩn luật theo cặp; đá bóng mu giữa vào cầu môn cự li 12–15m.' },
        { title: 'Bài 1: Luyện tập sút bóng mu giữa và phối hợp ném biên (Tiết 2)', kind: 'practice', tech: 'Tạo lực sút căng, đi thấp và ổn định; phối hợp ném biên mở khoảng trống.', err: 'Thân người ngả sau làm bóng đi bổng quá khung thành.', drills: 'Ném biên → khống chế → sút cầu môn bằng mu giữa.' },
        { title: 'Bài 2: Kỹ thuật dừng bóng bổng bằng mu giữa bàn chân (Tiết 1)', kind: 'new', tech: 'Phán đoán điểm rơi, nâng chân lăng duỗi mũi đón bóng trước khi chạm đất rồi nhanh chóng thu chân xuống theo quỹ đạo rơi để bóng nằm gọn trước chân.', err: 'Chân rút xuống quá chậm khiến bóng nảy cao lên trời.', drills: 'Tự tung bóng cao 2–3m tập hãm bằng mu giữa; tung bóng theo cặp.' },
        { title: 'Bài 2: Luyện tập dừng bóng bổng mu giữa kết hợp xoay người đi bóng (Tiết 2)', kind: 'practice', tech: 'Dừng bóng một chạm kết hợp đẩy nhẹ sang hướng thoáng để thoát kèm.', err: 'Chỉ tập trung nhìn bóng quên quan sát khoảng trống.', drills: 'Nhóm 3 HS: chuyền bổng → dừng bóng mu giữa → dẫn bóng vượt cọc.' },
        { title: 'Bài 3: Kỹ thuật dẫn bóng bằng mu ngoài tốc độ cao & qua người (Tiết 1)', kind: 'new', tech: 'Đẩy bóng nhịp nhàng bằng mu ngoài theo tốc độ chạy, kết hợp động tác giả vai để vượt qua chướng ngại vật.', err: 'Động tác giả quá chậm hoặc đẩy bóng quá xa chân.', drills: 'Dẫn bóng tốc độ cao vượt 6 cọc tiêu + tăng tốc 10m cuối.' },
        { title: 'Bài 3: Phối hợp dẫn bóng qua người và sút cầu môn bằng mu giữa (Tiết 2)', kind: 'practice', tech: 'Kết nối liền mạch qua người 1v1 và tung cú dứt điểm bằng mu giữa.', err: 'Đuối đà trước khi sút làm giảm lực bóng.', drills: 'Bài tập 1v1 bán chủ động kết thúc bằng sút cầu môn.' },
        { title: 'Bài 4: Chiến thuật phối hợp tấn công và phòng ngự khu vực (Tiết 1)', kind: 'new', tech: 'Tổ chức phòng ngự khu vực, chuyển trạng thái phản công nhanh 3v2, 4v3.', err: 'Bỏ vị trí phòng ngự khi dâng cao tấn công.', drills: 'Tập chuyển đổi trạng thái công – thủ trên nửa sân.' },
        { title: 'Bài 4: Luyện tập thi đấu ứng dụng toàn diện kỹ – chiến thuật lớp 9 (Tiết 2)', kind: 'practice', tech: 'Kết hợp toàn bộ hệ thống kỹ thuật bóng đá THCS trong thi đấu thực tế.', err: 'Đảm bảo luật an toàn, không vào bóng thô bạo.', drills: 'Đấu tập 5v5 / 7v7 có trọng tài học sinh.' },
        { title: 'Ôn tập đá bóng mu giữa, ném biên và dừng bóng bổng', kind: 'review', tech: 'Rà soát kỹ thuật trọng tâm chuẩn bị kiểm tra giữa kì II.', err: 'Sửa lỗi khóa cổ chân khi đá mu giữa.', drills: 'Luyện tập xoay vòng 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật đá bóng mu giữa & dừng bóng bổng', kind: 'assessment', tech: 'Đánh giá thực hành dừng bóng bổng + dẫn bóng + sút mu giữa cầu môn.', err: 'Khởi động kỹ gân kheo, cơ tứ đầu đùi và cổ chân.', drills: 'Kiểm tra thực hành từng HS.' },
        { title: 'Thi đấu giao hữu cấp lớp ứng dụng chiến thuật (Tiết 1)', kind: 'practice', tech: 'Phát huy vai trò đội trưởng, tổ chức đội hình và bản lĩnh thi đấu.', err: 'Phân phối sức hợp lí cho 2 hiệp đấu.', drills: 'Vòng loại giải bóng đá mini lớp 9.' },
        { title: 'Chung kết và tổng kết chủ đề Bóng đá THCS (Tiết 2)', kind: 'practice', tech: 'Định hướng tự tập luyện thể thao lành mạnh nâng cao thể lực tuổi vị thành niên.', err: 'Thực hiện hồi tĩnh, giãn cơ đầy đủ.', drills: 'Trận chung kết nhóm/tổ và tổng kết.' },
      ],
    },
    bong_ro: {
      6: [
        { title: 'Bài 1: Tư thế chuẩn bị, di chuyển không bóng và làm quen cầm bóng (Tiết 1)', kind: 'new', tech: 'TTCB hai chân rộng hơn vai, gối khuỵu, lưng thẳng, tay để ngang ngực; cầm bóng bằng 10 đầu ngón tay xòe rộng (không chạm lòng bàn tay).', err: 'Áp cả lòng bàn tay vào bóng; đứng thẳng chân.', drills: 'Chuyền bóng vòng quanh eo – cổ – đầu gối; di chuyển trượt phòng thủ ngang.' },
        { title: 'Bài 1: Luyện tập di chuyển trượt, dừng hai bước và xoay trụ (Tiết 2)', kind: 'practice', tech: 'Dừng 1 nhịp / 2 nhịp giữ vững chân trụ không phạm luật chạy bước.', err: 'Nhấc chân trụ trước khi nhồi bóng.', drills: 'Chạy – dừng 2 bước – xoay trụ theo tín hiệu còi (3 tổ × 8 lượt).' },
        { title: 'Bài 2: Kỹ thuật dẫn bóng tại chỗ và di chuyển thẳng (Tiết 1)', kind: 'new', tech: 'Khuỵu gối, dùng các đầu ngón tay và cổ tay ấn bóng nhịp nhàng ngang hông, mắt nhìn thẳng về phía trước, tay không dẫn bóng che chắn.', err: 'Vỗ bóng bằng lòng bàn tay; cúi gằm mặt nhìn bóng.', drills: 'Nhồi bóng tại chỗ tay phải – tay trái (2×30 giây); dẫn bóng đi bộ rồi chạy chậm 15m.' },
        { title: 'Bài 2: Luyện tập dẫn bóng bằng tay thuận và tay không thuận (Tiết 2)', kind: 'practice', tech: 'Kiểm soát độ nảy bóng ổn định ở tầm hông khi di chuyển thẳng và đổi tay.', err: 'Bóng nảy quá cao quá ngực dễ bị cướp.', drills: 'Dẫn bóng qua 5 cọc tiêu cự li 15m; trò chơi "Dẫn bóng tiếp sức".' },
        { title: 'Bài 3: Kỹ thuật chuyền và bắt bóng hai tay trước ngực (Tiết 1)', kind: 'new', tech: 'Bước một chân lên trước, hai tay đẩy bóng thẳng từ ngực kết hợp xoay úp cổ tay miết đầu ngón tay ra ngoài; khi bắt vươn tay đón bóng và thu êm về ngực.', err: 'Khuỷu tay dang quá rộng sang hai bên; bắt bóng cứng tay dễ chấn thương ngón.', drills: 'Chuyền – bắt bóng hai tay trước ngực theo cặp cự li 4–6m (3 tổ × 15 lượt).' },
        { title: 'Bài 3: Luyện tập chuyền bóng đập đất và chuyền bóng di chuyển (Tiết 2)', kind: 'practice', tech: 'Chuyền đập đất điểm chạm bóng cách người nhận khoảng 1/3 quãng đường để bóng nảy lên tầm hông.', err: 'Điểm đập đất quá gần chân người chuyền khiến bóng nảy yếu.', drills: 'Chuyền bóng đập đất theo cặp; 2 người di chuyển song song chuyền bóng dọc sân.' },
        { title: 'Bài 4: Kỹ thuật ném rổ một tay trên vai tại chỗ (Tiết 1)', kind: 'new', tech: 'Chân cùng bên tay ném bước hơi lên trước, tay ném đỡ dưới bóng gập khuỷu 90°, tay kia giữ nhẹ bên hông bóng; đạp chân duỗi tay lên cao và gập cổ tay tạo độ xoáy ngược cho bóng bay cầu vồng vào bảng/rổ.', err: 'Ném bằng cả hai tay đẩy ngang ngực; không gập cổ tay kết thúc.', drills: 'Tập động tác không bóng; đứng cách rổ 2–3m tập ném rổ theo hàng (3 tổ × 6 quả).' },
        { title: 'Bài 4: Luyện tập dẫn bóng – dừng – ném rổ một tay trên vai (Tiết 2)', kind: 'practice', tech: 'Phối hợp dừng giữ thăng bằng nhanh rồi thực hiện ngay cú ném rổ chuẩn form.', err: 'Thân người còn trôi đà về trước khi rời bóng.', drills: 'Dẫn bóng 5m → dừng 2 bước → ném rổ tại chỗ.' },
        { title: 'Ôn tập dẫn bóng, chuyền bóng hai tay trước ngực và ném rổ tại chỗ', kind: 'review', tech: 'Hệ thống hóa 3 kỹ thuật nền tảng và luật chạy bước, hai lần dẫn bóng.', err: 'Sửa lỗi vỗ bóng và khuỷu tay lệch trục khi ném rổ.', drills: 'Luyện tập xoay vòng 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Dẫn bóng và chuyền – ném rổ cơ bản', kind: 'assessment', tech: 'Đánh giá dẫn bóng qua cọc 15m và thực hiện 5 quả ném rổ một tay trên vai.', err: 'Khởi động kỹ các khớp ngón tay, cổ tay và vai.', drills: 'Kiểm tra thực hành theo tổ.' },
        { title: 'Vận dụng kỹ thuật vào trò chơi và đấu tập 3v3 nửa sân (Tiết 1)', kind: 'practice', tech: 'Phối hợp chuyền – cắt rổ cơ bản trong không gian nửa sân.', err: 'Mắc lỗi chạy bước hoặc dẫn bóng hai tay.', drills: 'Đấu tập 3v3 tính 7 điểm.' },
        { title: 'Đấu tập 3v3 áp dụng luật Bóng rổ cơ bản & tổng kết (Tiết 2)', kind: 'practice', tech: 'Rèn tinh thần đồng đội, tuân thủ luật không va chạm cá nhân.', err: 'Thực hiện giãn cơ bắp chân và vai sau thi đấu.', drills: 'Giao lưu 3v3 giữa các tổ và tổng kết.' },
      ],
      7: [
        { title: 'Bài 1: Kỹ thuật dẫn bóng đổi hướng trước mặt (Crossover) (Tiết 1)', kind: 'new', tech: 'Hạ thấp trọng tâm, đẩy bóng chéo nhanh qua trước thân sang tay kia kết hợp đạp mạnh chân ngoài đổi hướng di chuyển.', err: 'Đổi tay bóng nảy quá cao hoặc đứng thẳng người dễ bị cướp bóng.', drills: 'Tập đổi tay tại chỗ; dẫn bóng đổi hướng qua 5 cọc tiêu (3 lượt/HS).' },
        { title: 'Bài 1: Luyện tập dẫn bóng tốc độ thay đổi nhịp và đổi hướng (Tiết 2)', kind: 'practice', tech: 'Kết hợp tăng – giảm tốc độ bất ngờ khi qua cọc tiêu.', err: 'Mất nhịp kiểm soát bóng khi tăng tốc.', drills: 'Dẫn bóng zíc-zắc kết hợp bứt tốc 10m.' },
        { title: 'Bài 2: Kỹ thuật chuyền bóng một tay trên vai (Tiết 1)', kind: 'new', tech: 'Bước chân ngược chiều lên trước, đưa bóng ngang tai bằng tay thuận (tay kia hỗ trợ), xoay vai đẩy mạnh bóng thẳng đi xa và gập cổ tay.', err: 'Ném cầu vồng quá cao làm đường chuyền chậm.', drills: 'Chuyền một tay trên vai theo cặp cự li 8–12m (3 tổ × 12 lượt).' },
        { title: 'Bài 2: Luyện tập phối hợp chuyền hai tay trước ngực và một tay trên vai (Tiết 2)', kind: 'practice', tech: 'Lựa chọn kiểu chuyền phù hợp cự li gần hay xa khi phản công nhanh.', err: 'Chuyền bóng quá mạnh khi đồng đội ở gần.', drills: 'Bài tập chuyền bóng 3 làn dọc sân.' },
        { title: 'Bài 3: Kỹ thuật hai bước lên rổ một tay trên cao (Lay-up) (Tiết 1)', kind: 'new', tech: 'Cầm bóng bước dài chân phải (bước 1), bước ngắn chân trái giậm nhảy nâng cao gối phải (bước 2), vươn tay phải đặt bóng nhẹ vào góc ô vuông trên bảng rổ.', err: 'Nhầm thứ tự chân (phải – trái cho bên phải) hoặc phạm luật 3 bước.', drills: 'Tập bước chân không bóng 2×6 lượt; cầm bóng đi bộ 2 bước đặt rổ.' },
        { title: 'Bài 3: Luyện tập dẫn bóng hai bước lên rổ bên phải (Tiết 2)', kind: 'practice', tech: 'Kết nối mượt mà nhịp bắt bóng cuối cùng với bước 1 – bước 2 bật cao đặt bóng bảng.', err: 'Bật nhảy lao dài ra phía trước thay vì bật lên cao.', drills: 'Dẫn bóng từ vạch 3 điểm thực hiện hai bước lên rổ (3 tổ × 6 lượt).' },
        { title: 'Bài 4: Phối hợp chuyền bóng – chạy cắt – hai bước lên rổ (Tiết 1)', kind: 'new', tech: 'Đón đường chuyền di chuyển ở tư thế đang chạy và vào ngay nhịp hai bước lên rổ.', err: 'Bắt bóng đứng khựng lại rồi mới chạy bước.', drills: 'Tập đôi 2 làn: 1 chuyền – 1 cắt lên rổ và bắt bóng bật bảng.' },
        { title: 'Bài 4: Luyện tập đấu tập nửa sân 3v3 vận dụng lên rổ (Tiết 2)', kind: 'practice', tech: 'Tạo khoảng trống xâm nhập rổ và tranh chấp bóng bật bảng (rebound).', err: 'Lên rổ xong không lùi về phòng ngự.', drills: 'Đấu tập 3v3 nửa sân.' },
        { title: 'Ôn tập dẫn bóng đổi hướng và hai bước lên rổ', kind: 'review', tech: 'Chuẩn hóa nhịp 2 bước và góc chạm bảng rổ.', err: 'Khắc phục lỗi chạy bước và đặt bóng quá mạnh bật ra ngoài.', drills: 'Luyện tập theo 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật dẫn bóng hai bước lên rổ', kind: 'assessment', tech: 'Đánh giá đúng nhịp 2 bước, tư thế bật cao và độ chính xác khi lên rổ.', err: 'Khởi động kỹ khớp gối và cổ chân.', drills: 'Kiểm tra thực hành theo danh sách.' },
        { title: 'Đấu tập 3v3 – 5v5 vận dụng phản công nhanh (Tiết 1)', kind: 'practice', tech: 'Bắt rebound → chuyền nhanh một tay trên vai → hai bước lên rổ.', err: 'Chuyền vội vàng khi chưa quan sát đồng đội.', drills: 'Thi đấu tập theo tổ.' },
        { title: 'Thi đấu giao hữu & tổng kết chủ đề Bóng rổ lớp 7 (Tiết 2)', kind: 'practice', tech: 'Tổng hợp kỹ thuật và ý thức kỷ luật thi đấu.', err: 'Thả lỏng cơ đùi, vai và cổ tay.', drills: 'Giao hữu vòng tròn giữa các tổ.' },
      ],
      8: [
        { title: 'Bài 1: Kỹ thuật bật nhảy ném rổ tại chỗ (Jump Shot) (Tiết 1)', kind: 'new', tech: 'Khuỵu gối bật nhảy thẳng đứng, đưa bóng lên cao trước trán; ở điểm cao nhất trên không duỗi tay và gập cổ tay thả bóng, tiếp đất đúng vị trí giậm nhảy.', err: 'Ném bóng khi người đã bắt đầu rơi xuống.', drills: 'Bật nhảy ném rổ cự li trung bình 3–4m (3 tổ × 8 quả).' },
        { title: 'Bài 1: Luyện tập dẫn bóng dừng bật nhảy ném rổ (Tiết 2)', kind: 'practice', tech: 'Dừng 1 nhịp giữ thăng bằng nhanh chuyển thẳng sang bật nhảy ném rổ.', err: 'Thân người nghiêng lệch khi bật nhảy.', drills: 'Dẫn bóng 3 nhịp → dừng → nhảy ném ở 3 góc sân.' },
        { title: 'Bài 2: Kỹ thuật hai bước lên rổ bên trái (Tiết 1)', kind: 'new', tech: 'Bắt bóng bước chân trái (bước 1), bước chân phải giậm nhảy nâng gối trái (bước 2), dùng tay trái đặt bóng mềm mại vào góc trái bảng rổ.', err: 'Lên rổ bên trái nhưng vẫn cố dùng tay phải dẫn đến bị chắn bóng.', drills: 'Tập không bóng bên trái; dẫn bóng lên rổ tay trái (3 tổ × 6 lượt).' },
        { title: 'Bài 2: Luyện tập lên rổ luân phiên cả hai bên phải và trái (Tiết 2)', kind: 'practice', tech: 'Hoàn thiện khả năng dứt điểm linh hoạt bằng cả hai tay.', err: 'Bắt bóng quá xa bảng rổ làm thiếu bước.', drills: 'Bài tập lên rổ luân phiên hai cánh phải – trái.' },
        { title: 'Bài 3: Kỹ thuật kèm người phòng thủ cá nhân và chắn bóng (Tiết 1)', kind: 'new', tech: 'Hạ trọng tâm thấp, hai chân rộng, trượt ngang theo người cầm bóng giữ khoảng cách 1 cánh tay; không đưa tay đánh vào người đối phương.', err: 'Bắt chéo chân khi trượt ngang dẫn đến mất thăng bằng.', drills: 'Tập trượt phòng thủ 1v1 không phạm lỗi cá nhân.' },
        { title: 'Bài 3: Phối hợp phòng thủ 1v1 và tranh bóng bật bảng (Box-out) (Tiết 2)', kind: 'practice', tech: 'Xoay lưng chắn vị trí (box-out) trước khi bật nhảy bắt bóng bật bảng bằng hai tay.', err: 'Đứng nhìn bóng bay mà quên chắn người tấn công.', drills: 'Bài tập 2v2 ném rổ và tranh bóng bật bảng.' },
        { title: 'Bài 4: Phối hợp tấn công yểm trợ (Pick & Roll) cơ bản (Tiết 1)', kind: 'new', tech: 'Một HS đứng vững hai chân làm tường chắn (screen) hợp lệ, người cầm bóng dẫn sát vai đồng đội rồi chọn đột phá hoặc chuyền cho người xoay cắt rổ.', err: 'Di chuyển khi đang yểm trợ (lỗi tấn công).', drills: 'Tập phối hợp Pick & Roll 2v0 rồi 2v2 bán chủ động.' },
        { title: 'Bài 4: Đấu tập 3v3 – 5v5 ứng dụng chiến thuật lớp 8 (Tiết 2)', kind: 'practice', tech: 'Vận dụng nhảy ném, lên rổ hai tay và yểm trợ trong đấu tập.', err: 'Đảm bảo luật 3 giây trong khu vực hình thang.', drills: 'Thi đấu tập nửa sân/toàn sân.' },
        { title: 'Ôn tập bật nhảy ném rổ và lên rổ hai bên', kind: 'review', tech: 'Sửa lỗi điểm rời bóng trên không và nhịp bước lên rổ tay trái.', err: 'Ổn định độ xoáy ngược của bóng.', drills: 'Luyện tập xoay vòng 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật bật nhảy ném rổ', kind: 'assessment', tech: 'Đánh giá form bật nhảy ném rổ và hiệu suất đưa bóng vào rổ.', err: 'Khởi động kỹ gối, cổ chân và cổ tay.', drills: 'Kiểm tra thực hành từng HS.' },
        { title: 'Đấu tập nâng cao chiến thuật phòng ngự kèm người (Tiết 1)', kind: 'practice', tech: 'Kèm người chặt, bọc lót khi đồng đội bị vượt qua.', err: 'Phạm lỗi đánh tay quá nhiều.', drills: 'Thi đấu 3v3 / 5v5 theo tổ.' },
        { title: 'Tổng kết thi đấu Bóng rổ lớp 8 (Tiết 2)', kind: 'practice', tech: 'Phát triển sức bật, sự khéo léo và tinh thần tập thể.', err: 'Giãn cơ thả lỏng kỹ sau thi đấu.', drills: 'Giao lưu chung kết và tổng kết.' },
      ],
      9: [
        { title: 'Bài 1: Kỹ thuật đột phá bước thuận (Tiết 1)', kind: 'new', tech: 'Từ TTCB ba mối đe dọa (triple threat), nhá bóng sang một phía rồi bước dài chân cùng hướng đột phá, hạ thấp vai đẩy bóng sâu về trước vượt người kèm.', err: 'Nhấc chân trụ trước khi bóng chạm đất (lỗi chạy bước).', drills: 'Tập đột phá bước thuận qua cọc tiêu kết hợp lên rổ (3 tổ × 6 lượt).' },
        { title: 'Bài 1: Luyện tập đột phá bước thuận kết hợp dứt điểm (Tiết 2)', kind: 'practice', tech: 'Tăng tốc độ bước đầu tiên và lựa chọn lên rổ hoặc dừng nhảy ném.', err: 'Đẩy bóng quá gần chân đối phương phòng thủ.', drills: 'Bài tập 1v1 nửa sân từ đỉnh vạch 3 điểm.' },
        { title: 'Bài 2: Kỹ thuật đột phá bước chéo (Tiết 1)', kind: 'new', tech: 'Giữ chân trụ vững, bước chân kia chéo qua trước thân kết hợp hạ vai che bóng và dẫn bóng mạnh sang phía ngược lại.', err: 'Không che chắn bóng bằng vai khi bước chéo.', drills: 'Tập đột phá bước chéo 2 bên qua cọc (3 tổ × 6 lượt).' },
        { title: 'Bài 2: Phối hợp đột phá bước thuận – bước chéo (Tiết 2)', kind: 'practice', tech: 'Đọc vị trí chân đứng của hậu vệ để chọn đột phá thuận hay chéo.', err: 'Lặp lại một hướng quen thuộc dễ bị bắt bài.', drills: '1v1 phản xạ theo vị trí chân của người phòng thủ.' },
        { title: 'Bài 3: Tại chỗ và di chuyển chuyền bóng một tay trên vai cự li xa (Tiết 1)', kind: 'new', tech: 'Xoay thân tạo đà, tung đường chuyền nhanh – chuẩn phát động phản công từ sân nhà sang sân đối phương.', err: 'Thiếu độ chính xác theo đà chạy của đồng đội.', drills: 'Chuyền phát động phản công 2 làn dọc sân.' },
        { title: 'Bài 3: Phối hợp bắt rebound – chuyền dài – đột phá lên rổ (Tiết 2)', kind: 'practice', tech: 'Hoàn thiện bài phản công nhanh 3 người (Fast Break).', err: 'Chạy trùng làn với người cầm bóng.', drills: 'Bài tập phản công 3v2 toàn sân.' },
        { title: 'Bài 4: Chiến thuật phòng ngự khu vực (2–3 / 1–2–2) & tấn công phối hợp (Tiết 1)', kind: 'new', tech: 'Di chuyển bọc lót theo vị trí bóng trong phòng ngự khu vực và luân chuyển bóng tìm góc trống khi tấn công.', err: 'Mải nhìn bóng bỏ quên người cắt sau lưng.', drills: 'Tập đội hình 5v5 nửa sân có hướng dẫn.' },
        { title: 'Bài 4: Đấu tập ứng dụng tổng hợp Bóng rổ lớp 9 (Tiết 2)', kind: 'practice', tech: 'Tổ chức thi đấu 5v5 chuẩn luật (thời gian tấn công, lỗi đồng đội, ném phạt).', err: 'Giữ cái đầu lạnh khi bị kèm sát.', drills: 'Đấu tập 5v5 theo tổ.' },
        { title: 'Ôn tập đột phá bước thuận, bước chéo và chuyền phản công', kind: 'review', tech: 'Chuẩn hóa luật chân trụ và tốc độ xử lí tình huống.', err: 'Khắc phục lỗi chạy bước khi xuất phát đột phá.', drills: 'Luyện tập 3 trạm chuyên sâu.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật đột phá bước thuận / bước chéo lên rổ', kind: 'assessment', tech: 'Đánh giá động tác đột phá đúng luật chân trụ kết hợp lên rổ.', err: 'Khởi động kỹ gối và cổ chân.', drills: 'Kiểm tra thực hành từng HS.' },
        { title: 'Giải đấu giao hữu Bóng rổ lớp 9 (Tiết 1)', kind: 'practice', tech: 'Phối hợp toàn diện kỹ – chiến thuật và trọng tài học sinh.', err: 'Chú ý nghỉ hồi phục giữa các hiệp.', drills: 'Vòng loại 3v3 / 5v5.' },
        { title: 'Chung kết và tổng kết chủ đề Bóng rổ THCS (Tiết 2)', kind: 'practice', tech: 'Xây dựng thói quen rèn luyện bóng rổ tăng trưởng chiều cao & sức bền.', err: 'Thả lỏng toàn thân kỹ lưỡng.', drills: 'Chung kết và tổng kết.' },
      ],
    },
    da_cau: {
      6: [
        { title: 'Bài 1: Làm quen với cầu, tâng cầu bằng mu bàn chân (Tiết 1)', kind: 'new', tech: 'Cầm cầu thả rơi tự nhiên ngang gối, dùng mu bàn chân đá thẳng lên cao ngang thắt lưng, cổ chân hơi gập giữ mặt tiếp xúc phẳng.', err: 'Đá cầu quá mạnh hoặc nghiêng bàn chân làm cầu bay lệch.', drills: 'Tâng 1 chạm bắt cầu; tâng liên tục 3–5 quả (3 tổ × 15 lần).' },
        { title: 'Bài 1: Luyện tập tâng cầu bằng mu bàn chân luân phiên hai chân (Tiết 2)', kind: 'practice', tech: 'Di chuyển bước nhỏ theo điểm rơi của cầu, giữ nhịp tâng đều đặn.', err: 'Đứng cứng một chỗ với chân theo cầu.', drills: 'Tâng cầu liên tục cá nhân và theo cặp; trò chơi "Tâng cầu tiếp sức".' },
        { title: 'Bài 2: Kỹ thuật tâng cầu bằng đùi (Tiết 1)', kind: 'new', tech: 'Nâng đùi vuông góc với thân người, dùng phần giữa mặt trên đùi đẩy nhẹ cầu bay thẳng lên cao ngang tầm ngực.', err: 'Nâng đùi quá cao hoặc quá thấp làm cầu bật ra trước/sau.', drills: 'Tự thả cầu tâng đùi 1 chạm – 2 chạm; kết hợp tâng đùi + mu bàn chân.' },
        { title: 'Bài 2: Luyện tập phối hợp tâng cầu bằng đùi và mu bàn chân (Tiết 2)', kind: 'practice', tech: 'Xử lí linh hoạt cầu cao (bằng đùi) và cầu thấp (bằng mu bàn chân).', err: 'Mắt rời cầu khi chuyển chân.', drills: 'Tâng cầu nhóm 3–4 người thành vòng tròn giữ cầu không rơi.' },
        { title: 'Bài 3: Kỹ thuật chuyền cầu bằng mu bàn chân (Tiết 1)', kind: 'new', tech: 'Mắt nhìn hướng chuyền, vung chân từ sau ra trước – lên trên tiếp xúc đế cầu bằng mu bàn chân đưa cầu theo hình vòng cung tới đồng đội.', err: 'Cầu đi quá thấp hoặc quá xa tầm đón của bạn.', drills: 'Chuyền cầu theo cặp cự li 3–4m (3 tổ × 15 lượt).' },
        { title: 'Bài 3: Luyện tập chuyền cầu qua lại theo nhóm (Tiết 2)', kind: 'practice', tech: 'Khống chế 1 chạm bằng đùi/mu rồi chuyền lại chính xác cho đồng đội.', err: 'Chuyền vội ngay khi cầu đang rơi lệch.', drills: 'Nhóm 4 HS đứng vòng tròn chuyền cầu liên tục.' },
        { title: 'Bài 4: Kỹ thuật phát cầu thấp chân chính diện bằng mu bàn chân (Tiết 1)', kind: 'new', tech: 'Chân trụ đặt trước, tay cùng bên cầm cầu thả rơi nhẹ; vung chân thuận từ sau ra trước tiếp xúc đế cầu bằng mu bàn chân đưa cầu qua lưới vào ô quy định.', err: 'Thả cầu quá cao hoặc quá gần thân làm đá trượt.', drills: 'Phát cầu vào vạch mục tiêu; phát cầu qua lưới thấp (3 tổ × 10 quả).' },
        { title: 'Bài 4: Luyện tập phát cầu và đỡ cầu qua lưới (Tiết 2)', kind: 'practice', tech: 'Phối hợp phát cầu đúng luật và đỡ cầu chuyền sang sân đối phương.', err: 'Đứng dẫm vạch cuối sân khi phát cầu.', drills: 'Đấu tập đơn/đôi 7 điểm qua lưới.' },
        { title: 'Ôn tập tâng cầu, chuyền cầu và phát cầu thấp chân', kind: 'review', tech: 'Hệ thống hóa kỹ thuật cơ bản chuẩn bị kiểm tra giữa kì.', err: 'Sửa lỗi cổ chân lỏng và chọn sai điểm rơi.', drills: 'Luyện tập theo 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Tâng cầu và phát cầu thấp chân chính diện', kind: 'assessment', tech: 'Đánh giá số lần tâng cầu liên tục và độ chính xác phát cầu qua lưới.', err: 'Khởi động kỹ khớp cổ chân, gối, hông.', drills: 'Kiểm tra thực hành từng HS.' },
        { title: 'Đấu tập đơn và đôi ứng dụng luật Đá cầu cơ bản (Tiết 1)', kind: 'practice', tech: 'Vận dụng 3 chạm hợp lệ trong thi đấu đá cầu nhóm.', err: 'Nhầm số lần chạm tối đa mỗi bên.', drills: 'Đấu tập đôi 11 điểm.' },
        { title: 'Giao lưu Đá cầu giữa các tổ & tổng kết (Tiết 2)', kind: 'practice', tech: 'Phát huy khéo léo, nhanh nhẹn và tinh thần đồng đội.', err: 'Giãn cơ chân đầy đủ sau thi đấu.', drills: 'Giải đấu mini lớp 6 và tổng kết.' },
      ],
      7: [
        { title: 'Bài 1: Kỹ thuật tâng búng cầu bằng má trong bàn chân (Tiết 1)', kind: 'new', tech: 'Xoay khớp hông mở má trong bàn chân hướng lên trên, giữ mặt bàn chân song song mặt đất đón và tâng nhẹ cầu lên thẳng.', err: 'Không mở hông làm cầu văng chéo sang ngang.', drills: 'Tâng má trong 1 chạm – 2 chạm; kết hợp mu + má trong.' },
        { title: 'Bài 1: Luyện tập tâng và chuyền cầu bằng má trong bàn chân (Tiết 2)', kind: 'practice', tech: 'Dùng má trong hãm cầu êm và chuyền chính xác ở cự li gần – trung bình.', err: 'Cứng cổ chân khi đón cầu rơi nhanh.', drills: 'Chuyền cầu má trong theo cặp và vòng tròn nhóm 4.' },
        { title: 'Bài 2: Kỹ thuật phát cầu thấp chân nghiêng mình (Tiết 1)', kind: 'new', tech: 'Đứng nghiêng vai hướng lưới, tay cầm cầu thả chếch trước hông; vung chân thuận dùng mu – má trong đá cầu bay qua lưới đi sâu cuối sân.', err: 'Không xoay hông mở hướng chân đá.', drills: 'Phát cầu nghiêng mình qua lưới vào 2 góc cuối sân (3 tổ × 10 quả).' },
        { title: 'Bài 2: Luyện tập phát cầu nghiêng mình và đỡ bước một (Tiết 2)', kind: 'practice', tech: 'Đỡ bước một gọn gàng đưa cầu lên tầm thuận lợi gần lưới.', err: 'Đỡ bước một quá mạnh làm cầu bay sang sân đối phương hoặc ra ngoài.', drills: '1 phát cầu – 1 đỡ bước một – chuyền qua lưới.' },
        { title: 'Bài 3: Kỹ thuật đá cầu tấn công bằng mu bàn chân (Đá móc/bổ) (Tiết 1)', kind: 'new', tech: 'Chân trụ vững, nâng cao gối chân đá và duỗi nhanh cẳng chân dùng mu bàn chân đá mạnh đưa cầu đi cắm sang sân đối phương.', err: 'Mất thăng bằng ngả người ra sau.', drills: 'Tập đá cầu tấn công với cầu treo/cầu tung theo cặp (3 tổ × 8 quả).' },
        { title: 'Bài 3: Luyện tập phối hợp đỡ bước một – chuyền hai – tấn công (Tiết 2)', kind: 'practice', tech: 'Tổ chức đủ 3 chạm cơ bản trong thi đấu đá cầu đôi/ba.', err: 'Chuyền hai quá sát lưới gây khó cho người tấn công.', drills: 'Nhóm 3 HS tập bài phối hợp 3 chạm qua lưới.' },
        { title: 'Bài 4: Kỹ thuật đá cầu bằng ngực (hãm và chuyền cầu) (Tiết 1)', kind: 'new', tech: 'Ưỡn ngực đón cầu ở tầm vai – ngực, thu nhẹ thân trên để hãm cầu rơi xuống trước chân tiếp tục xử lí.', err: 'Đứng cứng lưng làm cầu nảy xa mất kiểm soát.', drills: 'Tung cầu nhẹ tập hãm bằng ngực kết hợp tâng mu.' },
        { title: 'Bài 4: Đấu tập ứng dụng luật Đá cầu đôi và đồng đội 3 người (Tiết 2)', kind: 'practice', tech: 'Vận dụng toàn bộ kỹ thuật đã học vào trận đấu mini.', err: 'Phạm lỗi chạm lưới hoặc đá cầu bằng tay.', drills: 'Đấu tập 2v2 / 3v3 tính 15 điểm.' },
        { title: 'Ôn tập phát cầu nghiêng mình và phối hợp 3 chạm', kind: 'review', tech: 'Củng cố độ chuẩn xác trước kiểm tra giữa kì.', err: 'Điều chỉnh lực đỡ bước một.', drills: 'Luyện tập theo 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Phát cầu và chuyền cầu qua lưới', kind: 'assessment', tech: 'Đánh giá phát cầu nghiêng mình qua lưới và đỡ – chuyền cầu.', err: 'Khởi động kỹ khớp hông và đùi.', drills: 'Kiểm tra thực hành theo danh sách.' },
        { title: 'Thi đấu giao hữu Đá cầu theo bảng (Tiết 1)', kind: 'practice', tech: 'Rèn phối hợp đồng đội và chiến thuật đẩy cầu sâu góc yếu.', err: 'Phối hợp gọi cầu tránh va chạm.', drills: 'Đấu tập vòng bảng.' },
        { title: 'Chung kết và tổng kết chủ đề Đá cầu lớp 7 (Tiết 2)', kind: 'practice', tech: 'Nâng cao sức bền và độ dẻo khớp chân.', err: 'Thả lỏng giãn cơ hông – đùi sau thi đấu.', drills: 'Chung kết tổ và tổng kết.' },
      ],
      8: [
        { title: 'Bài 1: Kỹ thuật đá cầu tấn công bằng má trong (Đá quét) (Tiết 1)', kind: 'new', tech: 'Nâng chân mở hông ở ngang tầm lưới, xoay hông dùng má trong bàn chân quét nhanh đưa cầu bay cắm chéo sân.', err: 'Đá quá thấp dưới mép lưới.', drills: 'Tập đá quét không cầu; đá cầu treo/tung sát lưới (3 tổ × 8 quả).' },
        { title: 'Bài 1: Luyện tập đá tấn công má trong kết hợp phòng thủ (Tiết 2)', kind: 'practice', tech: 'Phối hợp chuyền hai chuẩn tầm và tấn công má trong qua lưới.', err: 'Chạy đà quá sát lưới dễ chạm lưới.', drills: 'Nhóm 3 HS tập chuyền hai – đá quét – phòng thủ.' },
        { title: 'Bài 2: Kỹ thuật đỡ cầu tấn công (phòng thủ bước một) (Tiết 1)', kind: 'new', tech: 'Hạ thấp trọng tâm, phán đoán hướng đá, dùng má trong hoặc đùi giảm lực đưa cầu bổng lên trung tâm sân.', err: 'Đứng thẳng người phản xạ chậm.', drills: '1 đá tấn công nhẹ – 1 phòng thủ đỡ cầu theo cặp.' },
        { title: 'Bài 2: Luyện tập chuyển trạng thái phòng thủ sang phản công (Tiết 2)', kind: 'practice', tech: 'Kết nối đỡ bước một → chuyền hai → tấn công qua lưới.', err: 'Không chủ động phân công vị trí phòng thủ.', drills: 'Đấu tập 3v3 có quy định đủ 3 chạm.' },
        { title: 'Bài 3: Kỹ thuật phát cầu cao chân nghiêng mình (Tiết 1)', kind: 'new', tech: 'Tung cầu cao ngang vai, xoay hông vung chân đá cầu ở tầm cao giúp cầu bay căng, đi nhanh và khó đỡ.', err: 'Chưa dẻo khớp hông dẫn đến mất thăng bằng chân trụ.', drills: 'Ép dẻo khớp hông; tập phát cầu cao chân vào ô sân.' },
        { title: 'Bài 3: Luyện tập phát cầu cao chân và chắn cầu trên lưới (Tiết 2)', kind: 'practice', tech: 'Bật nhảy hoặc nâng chân hợp lệ chắn đường cầu tấn công của đối phương.', err: 'Đưa chân chạm lưới hoặc vượt sang sân đối phương.', drills: 'Tập tình huống công – chắn trên lưới theo nhóm.' },
        { title: 'Bài 4: Chiến thuật thi đấu đôi và đồng đội 3 người (Tiết 1)', kind: 'new', tech: 'Bố trí đội hình tam giác (1 công lưới – 2 phòng thủ sau) và xoay chuyển linh hoạt.', err: 'Bỏ trống khu vực sát lưới.', drills: 'Đấu tập đội hình 3v3 có chỉ đạo chiến thuật.' },
        { title: 'Bài 4: Đấu tập ứng dụng luật Đá cầu hiện hành (Tiết 2)', kind: 'practice', tech: 'Thành thạo luật phát cầu, tính điểm 21 điểm và trọng tài.', err: 'Phạm lỗi chạm vạch giao cầu.', drills: 'Thi đấu tập theo tổ.' },
        { title: 'Ôn tập kỹ thuật đá tấn công và phát cầu cao chân', kind: 'review', tech: 'Hoàn thiện kỹ thuật trước kiểm tra giữa kì II.', err: 'Nhắc ép dẻo kỹ cơ gân kheo tránh căng cơ.', drills: 'Luyện tập xoay vòng 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật đá tấn công / phát cầu', kind: 'assessment', tech: 'Đánh giá thực hành phát cầu và phối hợp đá cầu qua lưới.', err: 'Khởi động kỹ khớp hông, gối, cổ chân.', drills: 'Kiểm tra theo danh sách lớp.' },
        { title: 'Giải đấu giao hữu Đá cầu lớp 8 (Tiết 1)', kind: 'practice', tech: 'Vận dụng kỹ – chiến thuật trong thi đấu.', err: 'Giữ nhịp hít thở đều.', drills: 'Vòng loại đồng đội 3 người.' },
        { title: 'Chung kết và tổng kết chủ đề Đá cầu lớp 8 (Tiết 2)', kind: 'practice', tech: 'Tổng kết rèn luyện thể lực và kỹ thuật.', err: 'Thả lỏng toàn thân.', drills: 'Chung kết và tổng kết.' },
      ],
      9: [
        { title: 'Bài 1: Kỹ thuật đá cầu tấn công kiểu mu bàn chân trên cao (Tiết 1)', kind: 'new', tech: 'Phán đoán tầm cầu cao sát lưới, nâng cao gối và vung mạnh mu bàn chân đá gập cầu cắm sâu vào khoảng trống sân đối phương.', err: 'Ngả thân không đủ thăng bằng hoặc đá trượt tâm đế cầu.', drills: 'Ép dẻo chuyên môn; tập đá tấn công mu bàn chân (3 tổ × 8 quả).' },
        { title: 'Bài 1: Luyện tập đá cầu tấn công kết hợp chuyền hai chiến thuật (Tiết 2)', kind: 'practice', tech: 'Điều chỉnh tầm chuyền hai vừa tầm tấn công biên và giữa lưới.', err: 'Chuyền cầu quá gần hoặc quá xa lưới.', drills: 'Phối hợp nhóm 3 người: đỡ bước một → chuyền hai → tấn công.' },
        { title: 'Bài 2: Kỹ thuật phòng thủ cứu cầu xa và chắn cầu trên lưới (Tiết 1)', kind: 'new', tech: 'Di chuyển nhanh rướn chân cứu cầu thấp gần mặt sân; phối hợp chắn cầu và bọc lót phía sau.', err: 'Rướn chân không kiểm soát dễ trượt ngã.', drills: 'Tập bài phòng thủ theo cặp và nhóm 3.' },
        { title: 'Bài 2: Phối hợp chắn cầu – cứu cầu – phản công nhanh (Tiết 2)', kind: 'practice', tech: 'Tạo chu trình phòng thủ phản công liên hoàn trên sân chuẩn.', err: 'Thiếu thông tin gọi cầu giữa các thành viên.', drills: 'Đấu tập tình huống 3v3.' },
        { title: 'Bài 3: Hoàn thiện kỹ thuật phát cầu chiến thuật (ngắn – dài – chéo góc) (Tiết 1)', kind: 'new', tech: 'Thay đổi điểm rơi phát cầu vào vị trí yếu của đối phương để giành quyền chủ động.', err: 'Phát cầu quá mạo hiểm dễ hỏng ra ngoài biên.', drills: 'Phát cầu vào 4 ô mục tiêu trên sân.' },
        { title: 'Bài 3: Phối hợp phát cầu chiến thuật và tổ chức chắn lưới (Tiết 2)', kind: 'practice', tech: 'Khóa hướng tấn công của đối phương ngay từ quả phát cầu.', err: 'Đứng sai vị trí bọc lót.', drills: 'Đấu tập 3v3 theo chiến thuật.' },
        { title: 'Bài 4: Chiến thuật thi đấu đơn và đồng đội nâng cao (Tiết 1)', kind: 'new', tech: 'Phối hợp đẩy sâu cuối sân kết hợp bỏ cầu ngắn sát lưới.', err: 'Phân phối sức chưa đều giữa các hiệp.', drills: 'Đấu tập 1v1 và 3v3.' },
        { title: 'Bài 4: Luyện tập thi đấu và thực hành trọng tài Đá cầu (Tiết 2)', kind: 'practice', tech: 'Vận dụng toàn diện luật Đá cầu và kỹ năng tổ chức giải đấu lớp.', err: 'Giữ tác phong nghiêm túc, công bằng khi làm trọng tài.', drills: 'Thi đấu tập theo bảng.' },
        { title: 'Ôn tập tổng hợp kỹ – chiến thuật Đá cầu lớp 9', kind: 'review', tech: 'Rà soát kỹ thuật chuẩn bị kiểm tra giữa kì II.', err: 'Chú trọng ép dẻo hông và gân kheo trước tập.', drills: 'Luyện tập 3 trạm.' },
        { title: 'Kiểm tra giữa Học kì II: Kỹ thuật đá tấn công và phối hợp qua lưới', kind: 'assessment', tech: 'Đánh giá thực hành phối hợp 3 chạm và đá tấn công qua lưới.', err: 'Khởi động kỹ toàn thân.', drills: 'Kiểm tra theo nhóm 3 HS.' },
        { title: 'Giải đấu giao hữu Đá cầu cấp lớp (Tiết 1)', kind: 'practice', tech: 'Thi đấu cọ xát phát triển thể lực chuyên môn.', err: 'Thả lỏng giữa các trận.', drills: 'Vòng loại các tổ.' },
        { title: 'Chung kết và tổng kết chủ đề Đá cầu THCS (Tiết 2)', kind: 'practice', tech: 'Khuyến khích duy trì môn đá cầu dân tộc rèn luyện sức khỏe lâu dài.', err: 'Thả lỏng hồi tĩnh đầy đủ.', drills: 'Chung kết và tổng kết.' },
      ],
    },
  };

  const baseList = bankBySportAndGrade[sport][grade];
  const result: RawSlotSpec[] = [];

  for (let i = 0; i < count; i++) {
    const item = baseList[i % baseList.length];
    const extraSuffix = i >= baseList.length ? ` (Ôn tập nâng cao)` : '';
    result.push({
      topic: topicLabel,
      title: `${item.title}${extraSuffix}`,
      kind: i >= baseList.length ? 'practice' : item.kind,
      domain: item.kind === 'assessment' ? 'assessment' : 'elective',
      equipment: sportMeta.equipment,
      integration:
        i % 3 === 0
          ? 'Tích hợp KNS: Hợp tác đồng đội, tuân thủ luật chơi và kiểm soát cảm xúc khi thi đấu.'
          : i % 3 === 1
          ? 'Tích hợp NLS: Quan sát video/tranh mô phỏng kỹ thuật để tự điều chỉnh động tác.'
          : 'Tích hợp BVMT & An toàn: Giữ sân bãi sạch sẽ, kiểm tra dụng cụ an toàn trước khi tập.',
      techniqueFocus: item.tech,
      commonErrors: item.err,
      practiceDrills: item.drills,
    });
  }

  return result;
}

function getCoreSlotsForGrade(grade: ThcsGradeLevel, sport: ThcsElectiveSport): RawSlotSpec[] {
  // Exact 70 periods (35 weeks × 2 periods/week) aligned with GDPT 2018 – Kết nối tri thức với cuộc sống
  // HK1: Periods 1..36 (Weeks 1..18) | HK2: Periods 37..70 (Weeks 19..35)
  const elective20 = buildElectiveSlots(grade, sport, 20);

  if (grade === 6) {
    const hk1: RawSlotSpec[] = [
      // W1 (1-2): Kiến thức chung + mở đầu
      {
        topic: 'PHẦN I. KIẾN THỨC CHUNG',
        title: 'Chế độ dinh dưỡng trong tập luyện thể dục thể thao (Tiết 1)',
        kind: 'theory',
        domain: 'theory',
        equipment: 'SGK GDTC 6 (KNTT), tranh tháp dinh dưỡng, bảng nhóm, phiếu học tập',
        integration: 'Tích hợp KNS & Khoa học tự nhiên: Lựa chọn thực phẩm lành mạnh và uống đủ nước khi vận động.',
        techniqueFocus: 'Nhận biết vai trò các nhóm chất dinh dưỡng (đạm, bột đường, chất béo, vitamin, khoáng chất, nước) đối với lứa tuổi học sinh THCS khi tập luyện TDTT.',
        commonErrors: 'Ăn quá no ngay trước giờ tập hoặc bỏ bữa sáng dẫn đến hạ đường huyết.',
        practiceDrills: 'Thảo luận nhóm 4 xây dựng thực đơn mẫu cho 1 ngày có tiết GDTC; trình bày bảng nhóm.',
      },
      {
        topic: 'PHẦN I. KIẾN THỨC CHUNG',
        title: 'Vận dụng chế độ dinh dưỡng và vệ sinh an toàn trong tập luyện TDTT (Tiết 2)',
        kind: 'theory',
        domain: 'theory',
        equipment: 'SGK GDTC 6 (KNTT), phiếu tình huống, còi, sân tập',
        integration: 'Tích hợp BVMT & Y tế học đường: Vệ sinh thân thể, trang phục thể thao và giữ gìn vệ sinh sân tập.',
        techniqueFocus: 'Biết cách bổ sung nước đúng thời điểm (trước – trong – sau tập), quy tắc khởi động và hồi tĩnh phòng tránh chấn thương.',
        commonErrors: 'Uống nước quá lạnh ngay khi vừa vận động cường độ cao.',
        practiceDrills: 'Xử lí tình huống thực tế theo nhóm; thực hành bài khởi động chuẩn sân bãi lớp 6.',
      },
      // W2-W6 (3-12): Chủ đề 1 – Chạy cự li ngắn (60m) - 10 tiết
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Bài 1: Các động tác bổ trợ chạy cự li ngắn (Chạy bước nhỏ, nâng cao đùi) (Tiết 1)',
        kind: 'new',
        domain: 'sprint',
        equipment: 'Còi, đồng hồ bấm giây, cọc tiêu, vạch sân 30m, tranh kỹ thuật',
        integration: 'Tích hợp GDQPAN: Tác phong nhanh nhẹn, chấp hành nghiêm hiệu lệnh còi và hàng ngũ.',
        techniqueFocus: 'Chạy bước nhỏ: tiếp đất bằng nửa trước bàn chân, miết nhẹ xuống sân, đánh tay nhịp nhàng; Chạy nâng cao đùi: đùi nâng song song mặt đất, thân trên thẳng, chống đẩy tích cực.',
        commonErrors: 'Ngả thân trên ra sau quá nhiều khi nâng cao đùi; tiếp đất bằng cả bàn chân gây tiếng động lớn.',
        practiceDrills: 'Thực hiện tại chỗ 2×15 giây → di chuyển 15–20m (3 tổ × 2 lượt); trò chơi "Chạy tiếp sức nhanh".',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Bài 1: Động tác bổ trợ chạy đạp sau và phối hợp các bài tập bổ trợ (Tiết 2)',
        kind: 'new',
        domain: 'sprint',
        equipment: 'Còi, cọc tiêu, vạch sân 30m, tranh kỹ thuật',
        techniqueFocus: 'Chạy đạp sau: chân sau duỗi thẳng hoàn toàn các khớp (hông – gối – cổ chân) đẩy thân người bay về trước, chân trước gập gối nâng đùi, hai tay đánh rộng hỗ trợ đà.',
        commonErrors: 'Chân đạp sau chưa duỗi hết khớp gối; thân người bật quá cao lên trên thay vì lao về trước.',
        practiceDrills: 'Tập đạp sau chậm 15m → kết hợp chuỗi bước nhỏ + nâng cao đùi + đạp sau 25m (3 lượt).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Bài 2: Kỹ thuật chạy giữa quãng và cách thở trong chạy ngắn (Tiết 1)',
        kind: 'new',
        domain: 'sprint',
        equipment: 'Còi, đồng hồ bấm giây, vạch chạy 40m, tranh kỹ thuật',
        techniqueFocus: 'Chạy giữa quãng: thân trên hơi ngả trước 5–7°, đánh tay tích cực theo hướng trước – sau, tiếp đất bằng nửa trước bàn chân, giữ tần số và độ dài bước chạy ổn định, hít thở tự nhiên.',
        commonErrors: 'Đánh tay ngang trước ngực làm xoay vai; gồng cứng cơ cổ và mặt.',
        practiceDrills: 'Đánh tay tại chỗ tăng dần tốc độ; chạy tăng tốc 30m → 40m theo hàng ngang (3 lượt, nghỉ 2 phút).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Bài 2: Luyện tập chạy giữa quãng cự li 30m – 50m (Tiết 2)',
        kind: 'practice',
        domain: 'sprint',
        equipment: 'Còi, đồng hồ bấm giây, vạch chạy 50m',
        techniqueFocus: 'Củng cố nhịp đánh tay – độ dài bước chạy và duy trì tốc độ tối đa trên đoạn giữa quãng.',
        commonErrors: 'Giảm tốc độ quá sớm trước vạch đích; chạy lệch làn.',
        practiceDrills: 'Chạy biến tốc 30m nhanh – 20m thả lỏng; chạy tốc độ cao 40–50m theo nhóm 4 HS.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Bài 3: Kỹ thuật xuất phát cao và chạy lao sau xuất phát (Tiết 1)',
        kind: 'new',
        domain: 'sprint',
        equipment: 'Còi, vạch xuất phát, cờ lệnh, đồng hồ bấm giây',
        techniqueFocus: 'Khẩu lệnh "Vào chỗ": chân khỏe đặt sát sau vạch, chân kia lùi 1–1,5 bàn chân; "Sẵn sàng": khuỵu gối, hạ trọng tâm dồn chân trước, thân ngả trước, tay ngược chiều chân trước đưa lên; "Chạy": đạp mạnh lao về trước tăng dần độ dài bước.',
        commonErrors: 'Đứng thẳng dậy quá sớm ngay sau lệnh "Chạy"; đặt tay cùng chiều với chân trước.',
        practiceDrills: 'Tập theo khẩu lệnh không chạy → xuất phát cao chạy lao 15–20m (4 lượt).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Bài 3: Luyện tập xuất phát cao – chạy lao – chạy giữa quãng 40m (Tiết 2)',
        kind: 'practice',
        domain: 'sprint',
        equipment: 'Còi, đồng hồ bấm giây, vạch chạy 50m',
        techniqueFocus: 'Chuyển tiếp mượt mà từ tư thế ngả người chạy lao sang tư thế chạy giữa quãng.',
        commonErrors: 'Xuất phát phạm quy (chạy trước lệnh); bước đầu tiên quá ngắn hoặc quá dài.',
        practiceDrills: 'Xuất phát cao chạy 40m tính thời gian nhóm 4 HS (3 lượt); trò chơi "Xuất phát phản xạ".',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Bài 3: Kỹ thuật đánh đích và phối hợp hoàn chỉnh chạy 60m (Tiết 3)',
        kind: 'new',
        domain: 'sprint',
        equipment: 'Còi, dây đích, đồng hồ bấm giây, vạch sân 60m',
        techniqueFocus: 'Khi còn cách đích 1 bước cuối, gập nhanh thân trên về trước (đánh ngực) hoặc xoay vai chạm mặt phẳng đích, chạy vượt qua đích 5–10m mới giảm tốc dần.',
        commonErrors: 'Nhảy bật lên ở vạch đích hoặc dừng đột ngột ngay sát vạch đích.',
        practiceDrills: 'Tập đánh đích chậm 15m → chạy hoàn chỉnh 60m tốc độ 80–90% (2 lượt).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
        title: 'Ôn tập hoàn chỉnh kỹ thuật chạy cự li ngắn 60m (Tiết 4)',
        kind: 'review',
        domain: 'sprint',
        equipment: 'Còi, đồng hồ bấm giây, đường chạy 60m',
        techniqueFocus: 'Rà soát toàn bộ 4 giai đoạn: Xuất phát cao – Chạy lao – Chạy giữa quãng – Về đích 60m.',
        commonErrors: 'Sửa lỗi cá nhân trước kì kiểm tra tốc độ.',
        practiceDrills: 'Chạy thử 60m bấm giờ tham khảo theo cặp nam/nữ.',
      },
      // W6-W11 (11-22): Chủ đề 2 – Ném bóng - 12 tiết (kèm KT Giữa HK1 ở Tiết 18)
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Bài 1: Cách cầm bóng và tư thế chuẩn bị, động tác bổ trợ ném bóng (Tiết 1)',
        kind: 'new',
        domain: 'throw',
        equipment: 'Bóng ném 150g (1 quả/2 HS), còi, vạch an toàn, tranh kỹ thuật',
        integration: 'Tích hợp An toàn tập luyện: Tuyệt đối tuân thủ hiệu lệnh ném và nhặt bóng đồng loạt.',
        techniqueFocus: 'Cầm bóng bằng các ngón tay (3 ngón giữa đặt sau bóng, ngón cái và út giữ hai bên, không ép sát lòng bàn tay); tập vung tay qua vai theo trục thẳng.',
        commonErrors: 'Cầm bóng lọt sâu vào lòng bàn tay; ném vung ngang hông thay vì qua vai.',
        practiceDrills: 'Tập cầm bóng và mô phỏng tại chỗ; ngồi/đứng ném bóng nhẹ vào đích cự li 8–10m.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Bài 1: Luyện tập cầm bóng và các động tác bổ trợ sức mạnh vai – tay (Tiết 2)',
        kind: 'practice',
        domain: 'throw',
        equipment: 'Bóng ném 150g, còi, cờ vạch đích',
        techniqueFocus: 'Củng cố đường đi của bóng qua trên vai và cảm giác miết đầu ngón tay khi rời bóng.',
        commonErrors: 'Gập khuỷu tay quá thấp khi đưa bóng qua đầu.',
        practiceDrills: 'Đứng chân trước chân sau ném bóng qua dây cao cự li 12–15m (3 tổ × 5 lượt).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Bài 2: Kỹ thuật ra sức cuối cùng và giữ thăng bằng sau khi ném (Tiết 1)',
        kind: 'new',
        domain: 'throw',
        equipment: 'Bóng ném 150g, thước dây, còi, tranh kỹ thuật',
        techniqueFocus: 'Tư thế "cánh cung" căng thân trước khi ném: chân phải sau khuỵu, thân ngả sau, tay cầm bóng duỗi thẳng sau; đạp mạnh chân sau xoay hông – ngực hướng ném, gập nhanh khuỷu – cổ tay phóng bóng góc 35–42°, nhảy đổi chân giữ thăng bằng sau vạch.',
        commonErrors: 'Chỉ dùng sức cánh tay mà không đạp chân xoay hông; bước dẫm vạch giới hạn sau khi ném.',
        practiceDrills: 'Tập tư thế cánh cung không bóng; đứng tại chỗ ra sức cuối cùng ném xa (3 tổ × 5 lượt).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Bài 2: Luyện tập ra sức cuối cùng và kiểm soát góc phóng bóng (Tiết 2)',
        kind: 'practice',
        domain: 'throw',
        equipment: 'Bóng ném 150g, dây căng tạo góc phóng, còi',
        techniqueFocus: 'Hoàn thiện góc phóng bóng 35–42° và động tác bật đổi chân không phạm quy.',
        commonErrors: 'Phóng bóng quá thấp (cắm đất sớm) hoặc quá cao thẳng đứng.',
        practiceDrills: 'Ném bóng qua dây căng cao 3m đặt cách vạch 4m; thi ném xa tại chỗ giữa các tổ.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Bài 3: Kỹ thuật chạy đà (4 bước chéo) kết hợp cầm bóng (Tiết 1)',
        kind: 'new',
        domain: 'throw',
        equipment: 'Bóng ném 150g, phấn kẻ dấu bước đà, còi',
        techniqueFocus: '4 bước đà cuối: Bước 1 kéo tay bóng ra sau, Bước 2 xoay vai, Bước 3 bước chéo vượt trước đưa hông về trước thân, Bước 4 đặt chân trụ phanh đà chuẩn bị ra sức cuối cùng.',
        commonErrors: 'Bị rối nhịp chân ở bước chéo thứ 3; chạy đà xong dừng hẳn rồi mới ném.',
        practiceDrills: 'Đi bộ tập nhịp 4 bước theo vạch phấn → chạy chậm 4 bước không ném bóng.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Bài 3: Luyện tập chạy đà 4 bước kết hợp ra sức cuối cùng (Tiết 2)',
        kind: 'practice',
        domain: 'throw',
        equipment: 'Bóng ném 150g, vạch giới hạn, còi',
        techniqueFocus: 'Kết nối đà chạy với động tác ra sức cuối cùng liên tục, giữ thăng bằng tốt.',
        commonErrors: 'Vượt quá vạch giới hạn do đà quá mạnh mà không bật đổi chân.',
        practiceDrills: 'Chạy đà 4 bước ném bóng tốc độ 70–85% (3 tổ × 4 lượt).',
      },
      {
        topic: 'KIỂM TRA ĐỊNH KÌ GIỮA HỌC KÌ I',
        title: 'Ôn tập chuẩn bị Kiểm tra giữa Học kì I (Chạy cự li ngắn 60m)',
        kind: 'review',
        domain: 'sprint',
        equipment: 'Còi, đồng hồ bấm giây, đường chạy 60m',
        techniqueFocus: 'Củng cố xuất phát cao, tăng tốc giữa quãng và đánh đích 60m.',
        commonErrors: 'Khởi động kỹ cơ đùi và khớp cổ chân tránh chuột rút.',
        practiceDrills: 'Chạy thử 60m theo cặp, nhận xét khắc phục lỗi cá nhân.',
      },
      {
        topic: 'KIỂM TRA ĐỊNH KÌ GIỮA HỌC KÌ I',
        title: 'Kiểm tra giữa Học kì I: Chạy cự li ngắn 60m',
        kind: 'assessment',
        domain: 'assessment',
        equipment: 'Còi, đồng hồ bấm giây (2 chiếc), biên bản kiểm tra, sân chạy 60m',
        techniqueFocus: 'Đánh giá kỹ thuật và thành tích chạy cự li ngắn 60m theo chuẩn Đạt / Chưa đạt.',
        commonErrors: 'Nhắc HS chạy qua vạch đích rồi mới giảm tốc, không dừng đột ngột.',
        practiceDrills: 'Kiểm tra từng cặp theo danh sách lớp (mỗi HS 1–2 lượt); nhóm xong thực hiện đi bộ hồi tĩnh.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Bài 3: Phối hợp chạy đà toàn bộ (6–8 bước) và ném bóng (Tiết 3)',
        kind: 'practice',
        domain: 'throw',
        equipment: 'Bóng ném 150g, thước dây, còi',
        techniqueFocus: 'Xác định điểm đặt dấu chạy đà cá nhân và phối hợp trơn tru toàn bộ giai đoạn ném bóng.',
        commonErrors: 'Đo đà chưa chuẩn dẫn đến bước cuối bị hụt hoặc dẫm vạch.',
        practiceDrills: 'Đo đà cá nhân và ném hoàn chỉnh 4–5 lượt/HS.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NÉM BÓNG',
        title: 'Ôn tập hoàn chỉnh kỹ thuật ném bóng & phát triển sức mạnh tay – vai (Tiết 4)',
        kind: 'review',
        domain: 'throw',
        equipment: 'Bóng ném 150g, thước dây, còi',
        techniqueFocus: 'Hoàn thiện kỹ thuật ném bóng và rèn bổ trợ sức mạnh tay – bụng.',
        commonErrors: 'Sửa lỗi thả bóng sớm hoặc muộn làm giảm cự li.',
        practiceDrills: 'Ném thử tính thành tích tham khảo theo tổ.',
      },
      // W11-W15 (21-28): Chủ đề 3 – Bài tập thể dục liên hoàn 30 nhịp - 8 tiết
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC',
        title: 'Bài thể dục liên hoàn 30 nhịp: Học từ nhịp 1 đến nhịp 11 (Tiết 1)',
        kind: 'new',
        domain: 'exercise',
        equipment: 'Còi, tranh ảnh bài thể dục liên hoàn 30 nhịp, loa nhạc nhịp đếm',
        integration: 'Tích hợp NLS & Âm nhạc: Phối hợp động tác đúng nhịp điệu, biên độ rộng và dứt khoát.',
        techniqueFocus: 'Học chuẩn biên độ, phương hướng tay – chân – thân người từ nhịp 1 đến nhịp 11 của bài thể dục liên hoàn lớp 6.',
        commonErrors: 'Động tác vươn tay chưa thẳng khuỷu; chuyển nhịp bị vội.',
        practiceDrills: 'Tập chậm theo nhịp hô của GV (3 lần) → tập nhóm 4 quay mặt vào nhau tự sửa.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC',
        title: 'Bài thể dục liên hoàn 30 nhịp: Ôn nhịp 1–11 và học nhịp 12 đến nhịp 20 (Tiết 2)',
        kind: 'new',
        domain: 'exercise',
        equipment: 'Còi, tranh ảnh bài TD liên hoàn, loa nhạc',
        techniqueFocus: 'Ôn chắc nhịp 1–11; học mới nhịp 12–20 chú trọng xoay thân, gập lườn và giữ thăng bằng chân.',
        commonErrors: 'Quên chuyển hướng nhịp 12; gập thân cong lưng.',
        practiceDrills: 'Tập phân đoạn nhịp 12–20 (3 lần) → ghép liên hoàn nhịp 1–20 theo tổ.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC',
        title: 'Bài thể dục liên hoàn 30 nhịp: Ôn nhịp 1–20 và học nhịp 21 đến nhịp 30 (Tiết 3)',
        kind: 'new',
        domain: 'exercise',
        equipment: 'Còi, tranh ảnh bài TD liên hoàn, loa nhạc',
        techniqueFocus: 'Học mới các nhịp bậc nhảy, phối hợp tay – chân kết thúc bài (nhịp 21–30) và ghép trọn bài 30 nhịp.',
        commonErrors: 'Hụt hơi ở các nhịp bật nhảy cuối bài; mất đều nhịp tập thể.',
        practiceDrills: 'Tập phân đoạn nhịp 21–30 → ghép trọn bài 1–30 nhịp tốc độ chậm và vừa.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC',
        title: 'Luyện tập hoàn chỉnh Bài thể dục liên hoàn 30 nhịp (Tiết 4)',
        kind: 'practice',
        domain: 'exercise',
        equipment: 'Còi, loa nhạc nền nhịp 4/4',
        techniqueFocus: 'Thực hiện thuộc lòng, đúng phương hướng, biên độ đẹp và đều giữa các thành viên trong tổ.',
        commonErrors: 'Nhầm thứ tự nhịp 15–22; không kết thúc về tư thế nghiêm.',
        practiceDrills: 'Luyện tập theo tổ có tổ trưởng hô nhịp; ghép nhạc toàn lớp.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC',
        title: 'Luyện tập nâng cao & trình diễn Bài thể dục liên hoàn 30 nhịp theo nhóm (Tiết 5)',
        kind: 'practice',
        domain: 'exercise',
        equipment: 'Còi, loa nhạc nền, bảng chấm điểm nhóm',
        techniqueFocus: 'Thể hiện sự khỏe khoắn, đồng đều, đội hình sáng tạo khi biểu diễn theo tổ.',
        commonErrors: 'Cười đùa mất tập trung làm lệch nhịp nhóm.',
        practiceDrills: 'Các tổ luân phiên trình diễn và nhận xét chéo theo tiêu chí.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC',
        title: 'Ôn tập Bài thể dục liên hoàn 30 nhịp kết hợp trò chơi vận động (Tiết 6)',
        kind: 'review',
        domain: 'exercise',
        equipment: 'Còi, loa nhạc, cọc tiêu',
        techniqueFocus: 'Củng cố vững chắc trọn bài 30 nhịp chuẩn bị kiểm tra cuối học kì I.',
        commonErrors: 'Sửa lỗi biên độ tay và thăng bằng cho từng HS chưa vững.',
        practiceDrills: 'Tập đồng loạt 2 lượt + trò chơi "Nhảy tiếp sức theo tổ".',
      },
      // W14-W17 (27-34): Chủ đề 4 – Chạy cự li trung bình - 8 tiết
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
        title: 'Bài 1: Các động tác bổ trợ và kỹ thuật thở trong chạy cự li trung bình (Tiết 1)',
        kind: 'new',
        domain: 'middle_run',
        equipment: 'Còi, đồng hồ bấm giây, sân chạy vòng, tranh kỹ thuật',
        integration: 'Tích hợp Sinh học & Chăm sóc sức khỏe: Hít thở nhịp nhàng 2–3 bước hít vào, 2–3 bước thở ra để cung cấp đủ ô-xi.',
        techniqueFocus: 'Kỹ thuật chạy thả lỏng, bước chạy vừa phải, đặt bàn chân lăn từ gót/cả bàn sang mũi, kết hợp nhịp thở sâu đều (hít mũi – thở miệng).',
        commonErrors: 'Thở gấp nông bằng miệng ngay từ 100m đầu gây xóc hông.',
        practiceDrills: 'Đi bộ tập nhịp thở → chạy chậm 200m giữ nhịp thở đều (2 lượt).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
        title: 'Bài 1: Luyện tập chạy trên địa hình tự nhiên & phân phối sức (Tiết 2)',
        kind: 'practice',
        domain: 'middle_run',
        equipment: 'Còi, đồng hồ bấm giây, cờ báo vòng',
        techniqueFocus: 'Biết điều chỉnh tốc độ vừa sức, không xuất phát quá nhanh gây hụt sức giữa chừng.',
        commonErrors: 'Chạy đua bứt tốc ngay vòng đầu rồi phải đi bộ ở vòng sau.',
        practiceDrills: 'Chạy đều 300m (nữ) – 400m (nam) theo nhóm sức bền.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
        title: 'Bài 2: Kỹ thuật xuất phát cao, chạy vòng và tăng tốc về đích (Tiết 1)',
        kind: 'new',
        domain: 'middle_run',
        equipment: 'Còi, vạch xuất phát vòng, đồng hồ bấm giây',
        techniqueFocus: 'Xuất phát cao không có lệnh "Sẵn sàng" (chỉ "Vào chỗ" – "Chạy"); chạy đường vòng hơi nghiêng thân vào tâm vòng, tay ngoài đánh rộng hơn tay trong; tăng tốc 50–80m cuối về đích.',
        commonErrors: 'Chạy quá sát nhau dễ vướng chân lúc xuất phát; dừng đột ngột ngay sau đích.',
        practiceDrills: 'Tập xuất phát nhóm 6–8 HS → chạy đường vòng 150m; chạy bền 400m (nữ) / 500m (nam).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
        title: 'Bài 2: Luyện tập chạy cự li trung bình 400m – 600m (Tiết 2)',
        kind: 'practice',
        domain: 'middle_run',
        equipment: 'Còi, đồng hồ bấm giây',
        techniqueFocus: 'Duy trì nhịp chạy ổn định và rèn ý chí vượt qua mệt mỏi ban đầu.',
        commonErrors: 'Gồng vai, đánh tay cao gây nhanh mỏi thân trên.',
        practiceDrills: 'Chạy biến tốc 100m nhanh – 100m chậm (2 vòng) kết hợp đi bộ hồi tĩnh 3 phút.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
        title: 'Luyện tập hoàn chỉnh chạy cự li trung bình & cách hồi tĩnh sau chạy (Tiết 3)',
        kind: 'practice',
        domain: 'middle_run',
        equipment: 'Còi, đồng hồ bấm giây',
        techniqueFocus: 'Hoàn thiện phân phối sức toàn cự li và thực hành đi bộ thả lỏng, hít thở sâu sau chạy.',
        commonErrors: 'Ngồi thụp xuống đất ngay sau khi về đích.',
        practiceDrills: 'Chạy hoàn chỉnh 500m (nữ) / 600m (nam) tốc độ ổn định.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
        title: 'Ôn tập Học kì I: Bài thể dục liên hoàn 30 nhịp & Ném bóng (Tiết 1)',
        kind: 'review',
        domain: 'exercise',
        equipment: 'Loa nhạc, bóng ném 150g, còi',
        techniqueFocus: 'Tổng ôn kỹ thuật trọng tâm HK1 chuẩn bị kiểm tra cuối Học kì I.',
        commonErrors: 'Rà soát tiêu chí đánh giá để HS tự tin thực hiện.',
        practiceDrills: 'Chia 2 khu vực ôn tập luân phiên: Bài TD 30 nhịp & Ném bóng.',
      },
      {
        topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ I',
        title: 'Kiểm tra cuối Học kì I: Bài thể dục liên hoàn 30 nhịp (Tiết 1)',
        kind: 'assessment',
        domain: 'assessment',
        equipment: 'Loa nhạc, còi, phiếu đánh giá',
        techniqueFocus: 'Đánh giá thực hành trọn bài thể dục liên hoàn 30 nhịp theo nhóm 4–6 HS.',
        commonErrors: 'Giữ khoảng cách đội hình đều, thực hiện nghiêm túc đến hết nhịp 30.',
        practiceDrills: 'Kiểm tra lần lượt từng nhóm; đánh giá theo tiêu chí Đạt / Chưa đạt.',
      },
      {
        topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ I',
        title: 'Kiểm tra cuối Học kì I: Kỹ thuật Ném bóng & bổ sung kiểm tra (Tiết 2)',
        kind: 'assessment',
        domain: 'assessment',
        equipment: 'Bóng ném 150g, thước dây, còi, biên bản kiểm tra',
        techniqueFocus: 'Đánh giá kỹ thuật chạy đà ném bóng và hoàn tất đánh giá định kì HK1.',
        commonErrors: 'Đảm bảo tuyệt đối quy tắc an toàn sân bãi khi ném và nhặt bóng.',
        practiceDrills: 'Kiểm tra theo danh sách lớp (mỗi HS 2 lượt tính thành tích tốt nhất).',
      },
      {
        topic: 'SƠ KẾT HỌC KÌ I',
        title: 'Trò chơi vận động phát triển thể lực & Sơ kết Học kì I (Tiết 1)',
        kind: 'practice',
        domain: 'exercise',
        equipment: 'Còi, cọc tiêu, dây nhảy, bóng',
        techniqueFocus: 'Củng cố thể lực chung qua trò chơi vận động tập thể vui khỏe.',
        commonErrors: 'Đảm bảo luật an toàn khi chạy tiếp sức.',
        practiceDrills: 'Trò chơi "Chạy tiếp sức vượt chướng ngại vật", "Kéo co đồng đội".',
      },
      {
        topic: 'SƠ KẾT HỌC KÌ I',
        title: 'Đánh giá tiến bộ thể lực Học kì I & định hướng tập luyện Học kì II (Tiết 2)',
        kind: 'review',
        domain: 'theory',
        equipment: 'Sổ theo dõi thể lực, còi',
        techniqueFocus: 'Tổng kết kết quả rèn luyện HK1, tuyên dương HS tiến bộ và phổ biến nội dung Thể thao tự chọn HK2.',
        commonErrors: 'Nhắc HS duy trì thói quen tập thể dục sáng trong dịp nghỉ.',
        practiceDrills: 'Trao đổi, chia sẻ mục tiêu rèn luyện HK2 và chơi trò chơi nhẹ nhàng.',
      },
    ];

    const hk2: RawSlotSpec[] = [
      // W19-W22 (37-44): Củng cố Chạy cự li trung bình & Thể lực đầu HK2 (8 tiết)
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHẠY CỰ LI TRUNG BÌNH & THỂ LỰC',
        title: 'Ôn tập chạy cự li trung bình và bài tập phát triển sức bền (Tiết 1)',
        kind: 'practice',
        domain: 'middle_run',
        equipment: 'Còi, đồng hồ bấm giây, sân chạy',
        techniqueFocus: 'Khôi phục nền tảng sức bền sau nghỉ giữa kì/Tết; giữ nhịp thở đều và tư thế chạy thả lỏng.',
        commonErrors: 'Khởi động sơ sài làm nhanh mỏi bắp chân.',
        practiceDrills: 'Chạy chậm 3 phút liên tục theo nhóm đều tốc độ; thả lỏng kỹ.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHẠY CỰ LI TRUNG BÌNH & THỂ LỰC',
        title: 'Luyện tập phân phối sức chạy cự li trung bình 500m – 600m (Tiết 2)',
        kind: 'practice',
        domain: 'middle_run',
        equipment: 'Còi, đồng hồ bấm giây',
        techniqueFocus: 'Phân chia hợp lí 3 chặng: xuất phát ổn định – duy trì nhịp – tăng tốc 60m cuối.',
        commonErrors: 'Đánh tay quá căng khi gần về đích.',
        practiceDrills: 'Chạy kiểm tra nhịp 400m (nữ) / 500m (nam) + trò chơi tiếp sức nhẹ.',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – PHÁT TRIỂN THỂ LỰC CHUNG',
        title: 'Bài tập phát triển sức nhanh và sự khéo léo (Chạy con thoi 4×10m) (Tiết 1)',
        kind: 'new',
        domain: 'sprint',
        equipment: 'Còi, đồng hồ bấm giây, 2 vật chuẩn (khối gỗ/cọc), vạch 10m',
        techniqueFocus: 'Kỹ thuật hạ thấp trọng tâm xoay chuyển nhanh ở vạch 10m, đặt vật gọn không ném vật.',
        commonErrors: 'Phanh gấp bằng gót chân dễ trượt; ném vật thay vì đặt vật.',
        practiceDrills: 'Tập quay đầu 10m chậm → chạy con thoi 4×10m (2 lượt/HS).',
      },
      {
        topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – PHÁT TRIỂN THỂ LỰC CHUNG',
        title: 'Bài tập phát triển sức mạnh chân (Bật xa tại chỗ) (Tiết 2)',
        kind: 'new',
        domain: 'long_jump',
        equipment: 'Thước dây, hố cát/thảm bật, còi',
        techniqueFocus: 'Hai chân rộng bằng vai, đánh tay từ trên xuống dưới – ra sau kết hợp khuỵu gối; bật mạnh hai chân về trước – lên cao, thu gối và tiếp đất êm bằng hai chân giữ thăng bằng.',
        commonErrors: 'Tiếp đất ngã người ra phía sau; chạm vạch xuất phát.',
        practiceDrills: 'Bật cóc ngắn 10m; bật xa tại chỗ 3 lượt/HS có đo tham khảo.',
      },
      // W21-W30 (41-60): Thể thao tự chọn (20 tiết)
      ...elective20,
      // W31-W35 (61-70): Ôn tập cuối năm, Kiểm tra cuối HK2 & Kiểm tra tiêu chuẩn RLTT (10 tiết)
      {
        topic: 'ÔN TẬP & ĐÁNH GIÁ CUỐI HỌC KÌ II',
        title: `Ôn tập tổng hợp môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 1)`,
        kind: 'review',
        domain: 'elective',
        equipment: getThcsElectiveSportMeta(sport).equipment,
        techniqueFocus: 'Hoàn thiện kỹ thuật cốt lõi môn Thể thao tự chọn chuẩn bị kiểm tra cuối kì II.',
        commonErrors: 'Sửa lỗi kỹ thuật cá nhân và ôn luật thi đấu cơ bản.',
        practiceDrills: 'Luyện tập theo nhóm trình độ và đấu tập áp dụng.',
      },
      {
        topic: 'ÔN TẬP & ĐÁNH GIÁ CUỐI HỌC KÌ II',
        title: `Ôn tập tổng hợp môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 2)`,
        kind: 'review',
        domain: 'elective',
        equipment: getThcsElectiveSportMeta(sport).equipment,
        techniqueFocus: 'Tăng độ ổn định kỹ thuật trong điều kiện thi đấu thực tế.',
        commonErrors: 'Giữ tâm lí thoải mái, tuân thủ khởi động kỹ.',
        practiceDrills: 'Thi thử theo tiêu chí đánh giá cuối học kì II.',
      },
      {
        topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ II',
        title: `Kiểm tra cuối Học kì II: Môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 1)`,
        kind: 'assessment',
        domain: 'assessment',
        equipment: getThcsElectiveSportMeta(sport).equipment,
        techniqueFocus: 'Đánh giá thực hành tổng hợp kỹ thuật và khả năng vận dụng môn Thể thao tự chọn.',
        commonErrors: 'Khởi động kỹ các khớp chuyên môn trước khi vào lượt kiểm tra.',
        practiceDrills: 'Kiểm tra theo danh sách lớp (nhóm 1–2).',
      },
      {
        topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ II',
        title: `Kiểm tra cuối Học kì II: Môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 2)`,
        kind: 'assessment',
        domain: 'assessment',
        equipment: getThcsElectiveSportMeta(sport).equipment,
        techniqueFocus: 'Hoàn tất đánh giá cuối HK2 cho toàn lớp và bổ sung kiểm tra cho HS vắng.',
        commonErrors: 'Nhận xét khách quan, khích lệ sự tiến bộ của từng HS.',
        practiceDrills: 'Kiểm tra nhóm 3–4; nhóm đã xong tham gia trò chơi nhẹ.',
      },
      {
        topic: 'KIỂM TRA TIÊU CHUẨN RÈN LUYỆN THỂ LỰC',
        title: 'Kiểm tra tiêu chuẩn RLTT: Chạy 30m XPC và Bật xa tại chỗ',
        kind: 'assessment',
        domain: 'assessment',
        equipment: 'Đồng hồ bấm giây, thước dây, hố cát/thảm, còi, biên bản RLTT',
        techniqueFocus: 'Đánh giá 2 nội dung sức nhanh và sức mạnh bột phát theo Quyết định 53/2008/QĐ-BGDĐT.',
        commonErrors: 'Đảm bảo khởi động kỹ cơ đùi và cổ chân.',
        practiceDrills: 'Tổ chức đo theo 2 trạm xoay vòng an toàn, chính xác.',
      },
      {
        topic: 'KIỂM TRA TIÊU CHUẨN RÈN LUYỆN THỂ LỰC',
        title: 'Kiểm tra tiêu chuẩn RLTT: Chạy con thoi 4×10m và Chạy tùy sức 5 phút',
        kind: 'assessment',
        domain: 'assessment',
        equipment: 'Đồng hồ bấm giây, vật chuẩn, sân vòng, còi',
        techniqueFocus: 'Đánh giá sự khéo léo và sức bền chung của học sinh lớp 6.',
        commonErrors: 'Nhắc HS phân phối sức đều trong 5 phút, không dừng đột ngột.',
        practiceDrills: 'Đo 4×10m trước → nghỉ 5 phút → chạy tùy sức 5 phút theo tốp.',
      },
      {
        topic: 'KIỂM TRA TIÊU CHUẨN RÈN LUYỆN THỂ LỰC',
        title: 'Kiểm tra bổ sung RLTT & Luyện tập trò chơi vận động dân gian',
        kind: 'practice',
        domain: 'exercise',
        equipment: 'Dây kéo co, cọc tiêu, còi',
        techniqueFocus: 'Hoàn thiện hồ sơ thể lực năm học và tạo không khí thi đua vui khỏe cuối năm.',
        commonErrors: 'Chú ý an toàn sân bãi khi chơi trò chơi tập thể.',
        practiceDrills: 'Kiểm tra bổ sung (nếu có) + trò chơi kéo co, nhảy bao bố/tiếp sức.',
      },
      {
        topic: 'TỔNG KẾT NĂM HỌC',
        title: 'Trò chơi thể thao giao lưu giữa các tổ',
        kind: 'practice',
        domain: 'elective',
        equipment: getThcsElectiveSportMeta(sport).equipment,
        techniqueFocus: 'Vận dụng tổng hợp kỹ năng vận động đã học trong năm vào giao lưu tập thể.',
        commonErrors: 'Đề cao tinh thần đoàn kết, fair-play.',
        practiceDrills: 'Giao lưu môn thể thao tự chọn và trò chơi vận động.',
      },
      {
        topic: 'TỔNG KẾT NĂM HỌC',
        title: 'Tổng kết đánh giá môn GDTC lớp 6 & hướng dẫn tự rèn luyện hè (Tiết 1)',
        kind: 'review',
        domain: 'theory',
        equipment: 'Sổ đánh giá, bảng tổng hợp thể lực',
        techniqueFocus: 'Đánh giá kết quả rèn luyện cả năm, biểu dương HS tiêu biểu và hướng dẫn bài tập tự tập trong dịp hè.',
        commonErrors: 'Lưu ý phòng chống đuối nước và an toàn thể thao mùa hè.',
        practiceDrills: 'Trao đổi kế hoạch tự rèn luyện thể thao dịp hè của mỗi HS.',
      },
      {
        topic: 'TỔNG KẾT NĂM HỌC',
        title: 'Hướng dẫn phòng chống đuối nước, an toàn tập luyện hè & Bế giảng môn học (Tiết 2)',
        kind: 'theory',
        domain: 'theory',
        equipment: 'Tranh tuyên truyền phòng chống đuối nước, phao mẫu/tình huống',
        integration: 'Tích hợp KNS & Phòng chống tai nạn thương tích: Nhận biết vùng nước nguy hiểm và kỹ năng cứu đuối gián tiếp an toàn.',
        techniqueFocus: 'Trang bị nguyên tắc 3 không khi gặp nước sâu và kỹ năng hô hoán, ném phao/sào cứu bạn an toàn.',
        commonErrors: 'Nhấn mạnh tuyệt đối không tự ý nhảy xuống cứu người khi không có kỹ năng bơi cứu hộ.',
        practiceDrills: 'Thực hành xử lí tình huống giả định theo nhóm; tổng kết năm học.',
      },
    ];

    return [...hk1, ...hk2].slice(0, 70);
  }

  // Grades 7, 8, 9 — Official GDPT 2018 KNTT progression (70 periods each)
  const gradeConfig: Record<7 | 8 | 9, {
    theoryTitle1: string;
    theoryTitle2: string;
    theoryFocus: string;
    sprintDistance: string;
    sprintTopic: string;
    sprintSlots: Array<{ title: string; kind: ThcsLessonKind; tech: string; err: string; drills: string }>;
    jumpTopic: string;
    jumpDomain: 'long_jump' | 'high_jump';
    jumpEquipment: string;
    jumpSlots: Array<{ title: string; kind: ThcsLessonKind; tech: string; err: string; drills: string }>;
    exerciseTopic: string;
    exerciseDomain: 'exercise' | 'aerobics';
    exerciseSlots: Array<{ title: string; kind: ThcsLessonKind; tech: string; err: string; drills: string }>;
    middleTopic: string;
    middleSlots: Array<{ title: string; kind: ThcsLessonKind; tech: string; err: string; drills: string }>;
  }> = {
    7: {
      theoryTitle1: 'Lựa chọn và sử dụng các yếu tố của môi trường tự nhiên trong tập luyện TDTT (Tiết 1)',
      theoryTitle2: 'Ứng dụng không khí, ánh sáng, nước để rèn luyện sức khỏe an toàn (Tiết 2)',
      theoryFocus: 'Biết chọn thời điểm tập luyện hợp lí (sáng sớm/chiều mát), không gian thoáng khí, tránh nắng gắt – gió lùa và giữ gìn vệ sinh môi trường sân tập.',
      sprintDistance: '60m',
      sprintTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (60m)',
      sprintSlots: [
        { title: 'Bài 1: Củng cố bổ trợ chạy ngắn, xuất phát cao và chạy lao sau xuất phát (Tiết 1)', kind: 'new', tech: 'Hoàn thiện góc ngả thân khi chạy lao 15–20m, đạp sau mạnh và tăng nhanh tần số bước chạy.', err: 'Đứng thẳng thân quá sớm sau lệnh "Chạy".', drills: 'Bổ trợ chạy ngắn 20m → xuất phát cao chạy lao 20m (4 lượt).' },
        { title: 'Bài 1: Luyện tập xuất phát cao ở các tư thế khác nhau (Tiết 2)', kind: 'practice', tech: 'Phát triển tốc độ phản xạ xuất phát và tăng tốc nhanh 25–30m.', err: 'Phản ứng chậm với tín hiệu còi.', drills: 'Xuất phát mặt/lưng hướng chạy 25m; chạy lao 30m theo nhóm.' },
        { title: 'Bài 2: Phối hợp chạy lao sau xuất phát với chạy giữa quãng (Tiết 1)', kind: 'new', tech: 'Chuyển đổi nhịp nhàng từ giai đoạn tăng tốc sang duy trì tốc độ tối đa trên đoạn giữa quãng 40–50m.', err: 'Bị khựng nhịp hoặc gồng vai khi đạt tốc độ cao.', drills: 'Xuất phát cao chạy 40m – 50m (3 lượt, nghỉ đủ 2–3 phút).' },
        { title: 'Bài 2: Luyện tập nâng cao tốc độ chạy giữa quãng (Tiết 2)', kind: 'practice', tech: 'Tối ưu độ dài bước chạy kết hợp đánh tay tích cực dọc trục thân.', err: 'Đánh tay ngang làm lắc thân trên.', drills: 'Chạy tốc độ cao 40m có đo thời gian; trò chơi tiếp sức con thoi.' },
        { title: 'Bài 3: Phối hợp các giai đoạn chạy cự li ngắn 60m & đánh đích (Tiết 1)', kind: 'new', tech: 'Kết nối hoàn chỉnh 4 giai đoạn chạy 60m, giữ tốc độ tối đa đến khi vượt qua vạch đích.', err: 'Giảm tốc độ trước vạch đích 3–5m.', drills: 'Chạy hoàn chỉnh 60m (2 lượt tốc độ 85–95%).' },
        { title: 'Bài 3: Ôn tập chuẩn bị kiểm tra chạy cự li ngắn 60m (Tiết 2)', kind: 'review', tech: 'Hoàn thiện kỹ thuật cá nhân và tâm lí thi đấu cự li 60m.', err: 'Khởi động kỹ cơ đùi sau và cổ chân.', drills: 'Chạy thử 60m theo cặp bấm giờ.' },
      ],
      jumpTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NHẢY XA KIỂU NGỒI',
      jumpDomain: 'long_jump',
      jumpEquipment: 'Hố cát, ván giậm nhảy, cào cát, thước dây, còi, tranh kỹ thuật nhảy xa kiểu ngồi',
      jumpSlots: [
        { title: 'Bài 1: Động tác bổ trợ giậm nhảy và bước bộ trên không (Tiết 1)', kind: 'new', tech: 'Đặt bàn chân giậm nhảy tích cực từ gót lăn nhanh sang mũi, duỗi thẳng chân giậm, đùi chân lăng nâng vuông góc tạo tư thế "bước bộ" trên không.', err: 'Chân giậm chưa duỗi hết đã thu về; mắt nhìn xuống hố cát.', drills: 'Đà 1–3 bước giậm nhảy bước bộ chạm vật chuẩn trên cao (3 tổ × 5 lượt).' },
        { title: 'Bài 1: Luyện tập giậm nhảy bước bộ vào hố cát (Tiết 2)', kind: 'practice', tech: 'Ổn định nhịp bước cuối nhanh hơn bước áp cuối và giữ tư thế bước bộ rõ nét trên không.', err: 'Giậm nhảy quá gần hoặc quá xa ván.', drills: 'Đà 3–5 bước giậm nhảy bước bộ rơi xuống hố cát (4 lượt/HS).' },
        { title: 'Bài 2: Kỹ thuật chạy đà và giậm nhảy (Tiết 1)', kind: 'new', tech: 'Chạy đà tăng dần tốc độ (5–7 bước đà), 2 bước cuối hạ nhẹ trọng tâm chuẩn bị đặt chân giậm chủ động vào ván.', err: 'Chạy đà đều đều không tăng tốc hoặc chững lại trước ván.', drills: 'Đo đà cá nhân 5–7 bước → tập chạy đà giậm nhảy qua ván.' },
        { title: 'Bài 2: Luyện tập đo đà và giậm nhảy chính xác (Tiết 2)', kind: 'practice', tech: 'Đảm bảo tỉ lệ giậm trúng ván cao mà không giảm tốc độ đà.', err: 'Cúi đầu nhìn ván giậm ở 3 bước cuối.', drills: 'Chạy đà 7–9 bước giậm nhảy không dẫm vạch (4–5 lượt/HS).' },
        { title: 'Bài 3: Kỹ thuật giai đoạn trên không và rơi xuống cát (Tiết 1)', kind: 'new', tech: 'Từ bước bộ thu chân giậm về trước sát chân lăng tạo tư thế "ngồi" trên không; trước khi chạm cát duỗi hai chân về trước, hai tay đánh ra sau – xuống dưới rồi vung mạnh ra trước giúp thân vượt qua điểm chạm gót.', err: 'Ngã người ra sau khi tiếp cát làm mất thành tích.', drills: 'Bật xa trên đệm/hố cát tập gập gối tiếp đất êm; đà 5 bước nhảy xa kiểu ngồi.' },
        { title: 'Bài 3: Luyện tập giai đoạn trên không và tiếp cát an toàn (Tiết 2)', kind: 'practice', tech: 'Gập gối đàn hồi giảm chấn và ngả thân về trước khi rơi xuống cát.', err: 'Tiếp cát cứng gối hoặc chống tay ra phía sau.', drills: 'Đà 5–7 bước thực hiện hoàn chỉnh tư thế ngồi và tiếp cát (4 lượt).' },
        { title: 'Bài 4: Phối hợp toàn bộ 4 giai đoạn Nhảy xa kiểu ngồi (Tiết 1)', kind: 'practice', tech: 'Kết nối liền mạch Chạy đà – Giậm nhảy – Trên không – Tiếp cát.', err: 'Mất đồng bộ giữa tay đánh và nhịp thu chân.', drills: 'Nhảy xa kiểu ngồi toàn phần (đà 7–9 bước) 4 lượt/HS.' },
        { title: 'Bài 4: Luyện tập hoàn thiện thành tích Nhảy xa kiểu ngồi (Tiết 2)', kind: 'review', tech: 'Củng cố kỹ thuật và phát triển sức bật chân.', err: 'Rà soát dấu chạy đà và luật phạm quy dẫm vạch.', drills: 'Nhảy thử có đo thành tích tham khảo theo tổ.' },
      ],
      exerciseTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC',
      exerciseDomain: 'exercise',
      exerciseSlots: [
        { title: 'Bài thể dục liên hoàn 30 nhịp lớp 7: Học từ nhịp 1 đến nhịp 10 (Tiết 1)', kind: 'new', tech: 'Thực hiện chuẩn tư thế khởi đầu, biên độ tay vai, nhịp chân từ nhịp 1 đến nhịp 10.', err: 'Chưa duỗi căng mũi chân và cánh tay ở các nhịp vươn.', drills: 'Tập theo nhịp đếm chậm → vừa (3 lượt) và sửa theo nhóm 4.' },
        { title: 'Bài thể dục liên hoàn 30 nhịp lớp 7: Ôn nhịp 1–10 và học nhịp 11 đến nhịp 20 (Tiết 2)', kind: 'new', tech: 'Học mới nhịp 11–20 (vặn mình, thăng bằng, phối hợp toàn thân) và ghép nối từ nhịp 1.', err: 'Mất thăng bằng ở nhịp kiễng/co chân.', drills: 'Tập phân đoạn nhịp 11–20 → ghép liên hoàn 1–20.' },
        { title: 'Bài thể dục liên hoàn 30 nhịp lớp 7: Học nhịp 21 đến nhịp 30 và ghép trọn bài (Tiết 3)', kind: 'new', tech: 'Hoàn thiện các nhịp bật nhảy kết hợp tay cuối bài và kết thúc dứt khoát về TTCB.', err: 'Hụt nhịp khi chuyển sang các nhịp bật nhảy.', drills: 'Tập phân đoạn 21–30 → ghép trọn bài 1–30 có nhạc nhịp.' },
        { title: 'Luyện tập hoàn chỉnh Bài thể dục liên hoàn 30 nhịp theo nhóm (Tiết 4)', kind: 'practice', tech: 'Thuộc bài, đều nhịp, đúng phương hướng và thể hiện sự khỏe khoắn.', err: 'Lệch nhịp giữa các thành viên trong hàng.', drills: 'Tập tổ tự quản và trình diễn thi đua giữa 4 tổ.' },
        { title: 'Ôn tập Bài thể dục liên hoàn 30 nhịp chuẩn bị kiểm tra (Tiết 5)', kind: 'review', tech: 'Chỉnh sửa chi tiết biên độ động tác và thần thái biểu diễn.', err: 'Sửa lỗi từng cá nhân còn lúng túng nhịp 15–25.', drills: 'Tổng duyệt trọn bài theo nhóm 6 HS trên nền nhạc.' },
      ],
      middleTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
      middleSlots: [
        { title: 'Bài 1: Kỹ thuật chạy giữa quãng và cách khắc phục hiện tượng "cực điểm" (Tiết 1)', kind: 'new', tech: 'Nhận biết dấu hiệu "cực điểm" (tức ngực, nặng chân, khó thở) và cách khắc phục: giảm nhẹ tốc độ, thả lỏng vai tay, tăng cường hít thở sâu (đặc biệt thở ra hết) để chuyển sang trạng thái "hô hấp lần hai".', err: 'Hoảng sợ dừng hẳn lại ngay khi xuất hiện cảm giác mệt ban đầu.', drills: 'Chạy đều 400m kết hợp thực hành điều chỉnh nhịp thở sâu (2 lượt).' },
        { title: 'Bài 1: Luyện tập chạy giữa quãng & xử lí nhịp thở 500m – 600m (Tiết 2)', kind: 'practice', tech: 'Giữ tần số bước chạy ổn định và nhịp thở 3 bước hít – 3 bước thở.', err: 'Gồng cứng cổ và nắm chặt bàn tay.', drills: 'Chạy liên tục 4–5 phút theo nhóm cùng thể lực.' },
        { title: 'Bài 2: Xuất phát, tăng tốc sau xuất phát và chạy đường vòng (Tiết 1)', kind: 'new', tech: 'Xuất phát cao chiếm vị trí thuận lợi không xô đẩy, nhanh chóng về nhịp chạy giữa quãng.', err: 'Tăng tốc quá dài 100m đầu dẫn đến nhanh xuống sức.', drills: 'Xuất phát nhóm 8 HS + chạy 400m (nữ) / 600m (nam).' },
        { title: 'Bài 3: Phối hợp các giai đoạn chạy cự li trung bình & về đích (Tiết 2)', kind: 'practice', tech: 'Biết giữ sức để bứt tốc 80–100m cuối và đi bộ hồi tĩnh sau đích.', err: 'Không thả lỏng sau khi chạy bền.', drills: 'Chạy hoàn chỉnh 600m (nữ) / 800m (nam) tốc độ vừa sức.' },
      ],
    },
    8: {
      theoryTitle1: 'Sử dụng chế độ dinh dưỡng thích hợp với bản thân trong tập luyện TDTT (Tiết 1)',
      theoryTitle2: 'Xây dựng chế độ dinh dưỡng và nghỉ ngơi phù hợp lứa tuổi lớp 8 (Tiết 2)',
      theoryFocus: 'Tính nhu cầu năng lượng theo thể trạng và cường độ vận động; phân biệt thực phẩm nên dùng và cần hạn chế (đồ uống có gas, thức ăn nhanh nhiều dầu mỡ) trong luyện tập thể thao.',
      sprintDistance: '100m',
      sprintTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (100m)',
      sprintSlots: [
        { title: 'Bài 1: Kỹ thuật xuất phát thấp và chạy lao sau xuất phát (Tiết 1)', kind: 'new', tech: 'Khẩu lệnh "Vào chỗ": đặt hai chân vào bàn đạp/vị trí 1,5 & 2,5 bàn chân sau vạch, chống hai tay sát sau vạch tạo vòm ngón cái – trỏ; "Sẵn sàng": nâng mông cao hơn vai nhẹ, trọng tâm dồn tay và chân trước; "Chạy": đạp mạnh hai chân lao về trước.', err: 'Nâng mông quá thấp hoặc quá cao; đặt tay dẫm lên vạch xuất phát.', drills: 'Đóng bàn đạp/đo vị trí xuất phát thấp → tập theo 3 khẩu lệnh + chạy lao 15m (4 lượt).' },
        { title: 'Bài 1: Luyện tập xuất phát thấp kết hợp chạy lao 20m – 30m (Tiết 2)', kind: 'practice', tech: 'Giữ thân ngả thấp những bước đầu và nâng dần thân lên tự nhiên theo gia tốc.', err: 'Ngẩng đầu nhìn thẳng quá sớm ngay bước đầu tiên.', drills: 'Xuất phát thấp chạy lao 25–30m theo nhóm 4 HS (4 lượt).' },
        { title: 'Bài 2: Phối hợp chạy lao sau xuất phát và chạy giữa quãng (Tiết 1)', kind: 'new', tech: 'Chuyển tiếp mượt mà từ bước chạy lao sang bước chạy giữa quãng rộng – thoáng ở tốc độ tối đa trên 50–60m.', err: 'Bị căng cứng cơ mặt, vai khi giữ tốc độ cao.', drills: 'Xuất phát thấp chạy 50–60m (3 lượt, nghỉ 3 phút).' },
        { title: 'Bài 2: Luyện tập duy trì tốc độ chạy giữa quãng 60m – 80m (Tiết 2)', kind: 'practice', tech: 'Phát triển sức bền tốc độ và giữ ổn định tần số bước chạy cuối quãng.', err: 'Bước chạy bị rút ngắn ở 20m cuối.', drills: 'Chạy biến tốc 60m + chạy tốc độ cao 70m (2–3 lượt).' },
        { title: 'Bài 3: Phối hợp hoàn chỉnh 4 giai đoạn chạy cự li ngắn 100m (Tiết 1)', kind: 'new', tech: 'Hoàn thiện toàn bộ cự li 100m: Xuất phát thấp – Chạy lao – Giữa quãng – Đánh đích (ngực/vai).', err: 'Xuất phát sai quy định hoặc giảm tốc trước vạch 100m.', drills: 'Chạy hoàn chỉnh 80m – 100m tốc độ 85–90% (2 lượt).' },
        { title: 'Bài 3: Ôn tập chạy cự li ngắn 100m chuẩn bị kiểm tra (Tiết 2)', kind: 'review', tech: 'Hoàn thiện kỹ thuật xuất phát thấp và chiến thuật chạy 100m.', err: 'Khởi động kỹ cơ đùi sau phòng căng cơ.', drills: 'Chạy thử 100m bấm giờ theo cặp.' },
      ],
      jumpTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NHẢY CAO KIỂU BƯỚC QUA',
      jumpDomain: 'high_jump',
      jumpEquipment: 'Cột xà, xà nhảy cao/dây thun, đệm nhảy cao/hố cát, thước đo, còi, tranh kỹ thuật',
      jumpSlots: [
        { title: 'Bài 1: Động tác bổ trợ giậm nhảy và đá lăng trong nhảy cao bước qua (Tiết 1)', kind: 'new', tech: 'Xác định chân giậm nhảy; tập đá lăng chân thẳng mạnh lên cao chếch trước, giữ thân thẳng, tay đánh phối hợp lên trên.', err: 'Chân đá lăng bị co gối; ngả lưng ra sau quá sớm.', drills: 'Tại chỗ đá lăng chân thẳng 2×10 lần; 1–3 bước đà giậm nhảy đá lăng qua dây thấp.' },
        { title: 'Bài 1: Luyện tập giậm nhảy đá lăng tại chỗ và 3 bước đà (Tiết 2)', kind: 'practice', tech: 'Đặt gót chân giậm hướng về trước, duỗi căng các khớp bật người lên cao thẳng đứng.', err: 'Giậm nhảy lao ngang về phía xà thay vì bật lên cao.', drills: 'Đà 3 bước góc 30–40° giậm nhảy đá lăng qua dây thun ngang gối/hông.' },
        { title: 'Bài 2: Kỹ thuật chạy đà (5–7 bước góc 30–40°) và giậm nhảy (Tiết 1)', kind: 'new', tech: 'Đo đà góc chếch 30–40° so với mặt phẳng xà; tăng tốc dần những bước cuối, bước cuối đặt chân giậm cách xà 60–80cm.', err: 'Chạy đà quá sát xà dẫn đến bật lên chạm xà hoặc quá xa xà.', drills: 'Đo dấu chạy đà cá nhân 5–7 bước → chạy đà giậm nhảy không xà và có dây thun.' },
        { title: 'Bài 2: Luyện tập chạy đà kết hợp giậm nhảy chính xác điểm giậm (Tiết 2)', kind: 'practice', tech: 'Ổn định điểm giậm nhảy và độ cao bật của hông.', err: 'Giảm tốc độ đột ngột trước bước giậm nhảy.', drills: 'Đà 5–7 bước giậm nhảy qua dây cao 75–90cm (5 lượt/HS).' },
        { title: 'Bài 3: Kỹ thuật qua xà và rơi xuống cát/đệm an toàn (Tiết 1)', kind: 'new', tech: 'Chân lăng duỗi thẳng vượt qua xà rồi nhanh chóng hạ xuống phía bên kia, đồng thời kéo gập – xoay mũi chân giậm vòng qua xà, thân hơi gập trước; tiếp đất bằng chân lăng trước rồi đến chân giậm khuỵu gối giảm chấn.', err: 'Mông hoặc chân giậm kéo rơi xà do không xoay mũi chân và gập thân.', drills: 'Tập động tác qua xà thấp (70–85cm) trên đệm an toàn.' },
        { title: 'Bài 3: Luyện tập qua xà và tiếp đệm đúng kỹ thuật (Tiết 2)', kind: 'practice', tech: 'Hoàn thiện nhịp "cắt kéo" hai chân qua xà và giữ an toàn khi tiếp đệm.', err: 'Ngồi bệt xuống đệm khi tiếp đất.', drills: 'Luyện tập nâng dần mức xà theo năng lực nhóm (80cm – 1m05).' },
        { title: 'Bài 4: Phối hợp hoàn chỉnh 4 giai đoạn Nhảy cao kiểu bước qua (Tiết 1)', kind: 'practice', tech: 'Kết nối mượt mà Chạy đà – Giậm nhảy – Qua xà – Rơi xuống đệm.', err: 'Sửa lỗi giậm sai điểm hoặc sợ xà cứng.', drills: 'Nhảy hoàn chỉnh qua xà chuẩn 4–5 lượt/HS.' },
        { title: 'Bài 4: Ôn tập nâng cao thành tích Nhảy cao kiểu bước qua (Tiết 2)', kind: 'review', tech: 'Củng cố tâm lí tự tin chinh phục mức xà mục tiêu.', err: 'Đảm bảo kiểm tra đệm và khoảng rơi an toàn trước mỗi lượt.', drills: 'Nhảy thử tính thành tích theo tổ.' },
      ],
      exerciseTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC (THỂ DỤC NHỊP ĐIỆU)',
      exerciseDomain: 'aerobics',
      exerciseSlots: [
        { title: 'Bài 1: Thể dục nhịp điệu – Động tác chạy tại chỗ, tay ngực, di chuyển ngang, vươn người, bật tách chụm chân (Tiết 1)', kind: 'new', tech: 'Thực hiện chuẩn 5 động tác phần 1 bài TD nhịp điệu lớp 8 theo nhịp đếm 4×8 dứt khoát, đàn hồi khớp gối.', err: 'Động tác tay thiếu lực, nhún gối không khớp nhịp nhạc.', drills: 'Tập chậm từng động tác theo nhịp hô → ghép 5 động tác với nhạc 120 BPM.' },
        { title: 'Bài 1: Luyện tập ghép nhạc phần 1 bài Thể dục nhịp điệu (Tiết 2)', kind: 'practice', tech: 'Chuyển tiếp mượt mà giữa 5 động tác không bị trễ nhịp.', err: 'Quên thứ tự chuyển sang động tác bật tách chụm chân.', drills: 'Tập theo tổ 2 lượt + ghép nhạc toàn lớp.' },
        { title: 'Bài 2: Thể dục nhịp điệu – Động tác lườn, bật nhảy co gối, di chuyển chéo, bật nhảy tay cao (Tiết 1)', kind: 'new', tech: 'Học chuẩn 4 động tác phần 2, giữ lưng thẳng khi nghiêng lườn và tiếp đất bằng mũi chân khi bật nhảy.', err: 'Tiếp đất bằng gót chân khi bật co gối.', drills: 'Tập phân đoạn từng động tác 2×8 nhịp → ghép phần 2.' },
        { title: 'Bài 2: Luyện tập hoàn chỉnh trọn bài Thể dục nhịp điệu lớp 8 với nhạc (Tiết 2)', kind: 'practice', tech: 'Ghép trọn phần 1 + phần 2 đều đẹp, khỏe khoắn và đúng tiết tấu âm nhạc.', err: 'Hụt hơi ở nửa cuối bài do không điều hòa nhịp thở.', drills: 'Tập nhóm sáng tạo đội hình trình diễn với nhạc.' },
        { title: 'Ôn tập trình diễn Bài Thể dục nhịp điệu chuẩn bị kiểm tra (Tiết 3)', kind: 'review', tech: 'Hoàn thiện biên độ, sự đồng đều và phong thái tự tin theo tổ.', err: 'Chỉnh nhịp đếm cho các nhóm chưa đồng bộ.', drills: 'Tổng duyệt biểu diễn giữa các tổ.' },
      ],
      middleTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
      middleSlots: [
        { title: 'Bài 1: Bổ trợ và kỹ thuật chạy giữa quãng cự li trung bình lớp 8 (Tiết 1)', kind: 'new', tech: 'Tối ưu độ dài bước chạy kết hợp thả lỏng vai và nhịp thở sâu 3:3.', err: 'Bước chạy quá gò bó, thở nông.', drills: 'Chạy đều 600m (nữ) / 800m (nam) tốc độ trung bình.' },
        { title: 'Bài 2: Xuất phát, tăng tốc sau xuất phát và chạy giữa quãng (Tiết 2)', kind: 'new', tech: 'Xuất phát cao chiếm làn an toàn, duy trì nhịp ổn định ở các vòng giữa.', err: 'Chạy bám sát dễ vấp chân bạn phía trước.', drills: 'Xuất phát nhóm 8 HS + chạy 600m – 800m.' },
        { title: 'Bài 3: Phối hợp các giai đoạn chạy cự li trung bình & bứt tốc về đích (Tiết 3)', kind: 'practice', tech: 'Phân phối sức khoa học để còn lực rút đích 100m cuối.', err: 'Bứt tốc quá sớm làm cạn sức trước đích.', drills: 'Chạy biến tốc 200m nhanh – 100m chậm (2 tổ).' },
        { title: 'Luyện tập nâng cao sức bền chạy 800m (nữ) / 1000m (nam) (Tiết 4)', kind: 'practice', tech: 'Rèn ý chí vượt cực điểm và kỹ năng hồi tĩnh tích cực sau chạy bền.', err: 'Không ngồi ngay sau khi hoàn thành cự li.', drills: 'Chạy hoàn chỉnh 600–800m (nữ) / 800–1000m (nam) theo nhóm trình độ.' },
      ],
    },
    9: {
      theoryTitle1: 'Sử dụng các yếu tố tự nhiên và dinh dưỡng để rèn luyện sức khỏe, phát triển thể chất (Tiết 1)',
      theoryTitle2: 'Lập kế hoạch tự rèn luyện thể lực và dinh dưỡng cá nhân cho học sinh lớp 9 (Tiết 2)',
      theoryFocus: 'Kết hợp khoa học giữa chế độ vận động, dinh dưỡng tuổi dậy thì, giấc ngủ và các yếu tố tự nhiên để phát triển chiều cao, sức bền và giảm căng thẳng học tập.',
      sprintDistance: '100m',
      sprintTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 1: CHẠY CỰ LI NGẮN (100m)',
      sprintSlots: [
        { title: 'Bài 1: Củng cố kỹ thuật xuất phát thấp và chạy lao sau xuất phát (Tiết 1)', kind: 'new', tech: 'Hoàn thiện kỹ thuật đóng bàn đạp, góc đạp chân tối ưu và bứt tốc mạnh trong 25–30m chạy lao.', err: 'Trọng tâm ở lệnh "Sẵn sàng" quá dồn về sau làm xuất phát chậm.', drills: 'Xuất phát thấp chạy lao 30m (4 lượt).' },
        { title: 'Bài 1: Luyện tập nâng cao phản xạ xuất phát và gia tốc đoạn đầu (Tiết 2)', kind: 'practice', tech: 'Phản ứng tức thì với lệnh xuất phát, giữ nhịp tăng tốc liên tục.', err: 'Đạp trượt bàn đạp do đặt bàn chân lỏng.', drills: 'Xuất phát thấp có đối thủ cạnh tranh 30m – 40m.' },
        { title: 'Bài 2: Củng cố chạy giữa quãng và kỹ thuật đánh đích 100m (Tiết 1)', kind: 'new', tech: 'Duy trì tốc độ đỉnh cao từ mét 30 đến mét 80, thả lỏng cơ đối kháng và đánh ngực/vai dứt khoát vào vạch 100m.', err: 'Cứng vai và giảm tần số bước ở 20m cuối.', drills: 'Chạy tốc độ cao 60m – 80m + tập đánh đích (3 lượt).' },
        { title: 'Bài 2: Luyện tập sức bền tốc độ cự li 80m – 100m (Tiết 2)', kind: 'practice', tech: 'Phát triển khả năng chống mệt mỏi tốc độ ở đoạn cuối đường chạy 100m.', err: 'Nín thở quá lâu suốt đoạn chạy.', drills: 'Chạy 80m tốc độ 90% (2 lượt, nghỉ 4 phút).' },
        { title: 'Phối hợp hoàn chỉnh 4 giai đoạn chạy 100m tốc độ cao (Tiết 3)', kind: 'practice', tech: 'Ổn định thành tích chạy 100m theo chuẩn học sinh lớp 9.', err: 'Đảm bảo khởi động đặc thù cơ đùi sau đầy đủ.', drills: 'Chạy 100m hoàn chỉnh theo cặp.' },
        { title: 'Ôn tập chạy cự li ngắn 100m chuẩn bị kiểm tra giữa Học kì I (Tiết 4)', kind: 'review', tech: 'Rà soát lỗi phạm quy xuất phát và chiến thuật giữ tốc độ về đích.', err: 'Tâm lí căng thẳng dẫn đến xuất phát lỗi.', drills: 'Chạy thử 100m bấm giờ.' },
      ],
      jumpTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 2: NHẢY CAO KIỂU NẰM NGHIÊNG',
      jumpDomain: 'high_jump',
      jumpEquipment: 'Cột xà, xà/dây thun, đệm nhảy cao dày chuẩn an toàn, thước đo, còi, tranh kỹ thuật nhảy cao nằm nghiêng',
      jumpSlots: [
        { title: 'Bài 1: Động tác bổ trợ giậm nhảy và chạy đà kết hợp giậm nhảy nằm nghiêng (Tiết 1)', kind: 'new', tech: 'Chạy đà góc 30–40° từ phía chân giậm nhảy; đặt chân giậm sát xà (phía trong), chân lăng đá mạnh thẳng lên cao – chếch vào xà, bật mạnh người lên cao.', err: 'Đặt nhầm hướng chạy đà (giống nhảy bước qua); giậm nhảy quá sát xà.', drills: 'Tập tại chỗ đá lăng chân ngoài → 3 bước đà giậm nhảy chạm vật trên cao.' },
        { title: 'Bài 1: Luyện tập chạy đà 5–7 bước kết hợp giậm nhảy kiểu nằm nghiêng (Tiết 2)', kind: 'practice', tech: 'Ổn định 3 bước đà cuối tăng tốc và đặt gót chân giậm tích cực.', err: 'Bước cuối chạy quá dài làm hãm đà.', drills: 'Đo đà cá nhân 5–7 bước → tập chạy đà giậm nhảy qua dây thấp.' },
        { title: 'Bài 2: Kỹ thuật trên không (nằm nghiêng qua xà) và rơi xuống đệm (Tiết 1)', kind: 'new', tech: 'Khi chân lăng vượt qua xà, co mạnh chân giậm sát thân và xoay nghiêng hông – thân người song song mặt phẳng xà (tư thế nằm nghiêng); hạ chân giậm và tay cùng bên tiếp đệm êm an toàn.', err: 'Không co gọn chân giậm làm vướng rơi xà; tiếp đệm cứng tay dễ chấn thương cổ tay.', drills: 'Tập tư thế nằm nghiêng trên đệm thấp → đà 3 bước qua dây thun 75–85cm.' },
        { title: 'Bài 2: Luyện tập động tác xoay hông nằm nghiêng trên không và tiếp đệm (Tiết 2)', kind: 'practice', tech: 'Làm chủ nhịp xoay thân trên đỉnh điểm bật và hạ người êm xuống đệm.', err: 'Ngửa lưng quá sớm khi chưa đủ độ cao.', drills: 'Đà 5 bước nhảy qua dây thun/xà mềm (5 lượt/HS).' },
        { title: 'Bài 3: Phối hợp hoàn chỉnh 4 giai đoạn Nhảy cao kiểu nằm nghiêng (Tiết 1)', kind: 'new', tech: 'Liên kết mượt mà Chạy đà – Giậm nhảy – Nằm nghiêng qua xà – Rơi xuống đệm an toàn.', err: 'Chạy đà không đều nhịp dẫn đến lệch điểm giậm.', drills: 'Nhảy hoàn chỉnh qua xà 85cm – 1m10 tùy nhóm sức bật.' },
        { title: 'Bài 3: Luyện tập nâng cao thành tích Nhảy cao kiểu nằm nghiêng (Tiết 2)', kind: 'practice', tech: 'Nâng dần mức xà theo năng lực cá nhân, chú trọng an toàn tiếp đệm.', err: 'Kiểm tra kỹ độ dày và vị trí đệm trước mỗi lượt nhảy.', drills: 'Thi nhảy cao theo mức xà phân bậc theo tổ.' },
        { title: 'Luyện tập củng cố kỹ thuật Nhảy cao kiểu nằm nghiêng (Tiết 3)', kind: 'practice', tech: 'Sửa lỗi từng cá nhân về điểm giậm và tư thế co chân giậm qua xà.', err: 'Tâm lí ngại xà cứng khi tăng chiều cao.', drills: 'Nhảy hoàn chỉnh 4–5 lượt/HS.' },
        { title: 'Ôn tập Nhảy cao kiểu nằm nghiêng chuẩn bị kiểm tra cuối Học kì I (Tiết 4)', kind: 'review', tech: 'Hoàn thiện quy trình thi đấu nhảy cao (3 lần/mức xà).', err: 'Quên đo lại dấu đà trước khi nhảy.', drills: 'Nhảy thử ghi thành tích tham khảo.' },
      ],
      exerciseTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC (THỂ DỤC NHỊP ĐIỆU)',
      exerciseDomain: 'aerobics',
      exerciseSlots: [
        { title: 'Bài 1: Thể dục nhịp điệu lớp 9 – Học Phần 1 (Động tác 1–4) (Tiết 1)', kind: 'new', tech: 'Thực hiện chính xác nhịp bật, di chuyển và phối hợp tay – chân – thân người Phần 1 theo tiết tấu nhạc sôi động.', err: 'Thiếu độ đàn hồi khớp cổ chân và gối.', drills: 'Tập chậm theo nhịp đếm → ghép nhạc phần 1.' },
        { title: 'Bài 1: Luyện tập hoàn thiện Phần 1 bài Thể dục nhịp điệu (Tiết 2)', kind: 'practice', tech: 'Tăng tính đồng đều, dứt khoát và biểu cảm khi tập theo đội hình nhóm.', err: 'Chuyển đội hình bị rối nhịp.', drills: 'Luyện tập theo tổ kết hợp nhạc nền.' },
        { title: 'Bài 2: Thể dục nhịp điệu lớp 9 – Học Phần 2 (Động tác 5–8) và ghép trọn bài (Tiết 3)', kind: 'new', tech: 'Học chuẩn các động tác xoay thân, bật nhảy tạo hình Phần 2 và ghép nối liên hoàn toàn bài.', err: 'Lệch nhịp ở đoạn chuyển nối giữa Phần 1 và Phần 2.', drills: 'Tập phân đoạn Phần 2 → ghép trọn bài theo nhạc.' },
        { title: 'Luyện tập trình diễn trọn bài Thể dục nhịp điệu lớp 9 theo tổ (Tiết 4)', kind: 'practice', tech: 'Phối hợp đội hình sáng tạo, năng động, phát triển sức bền tim mạch.', err: 'Mất đều khi thực hiện các nhịp xoay hướng.', drills: 'Các tổ luyện tập tự quản và diễn thử.' },
        { title: 'Ôn tập Thể dục nhịp điệu chuẩn bị kiểm tra cuối Học kì I (Tiết 5)', kind: 'review', tech: 'Hoàn thiện kỹ thuật, nhịp điệu và sự ăn ý tập thể.', err: 'Nhắc giữ nhịp thở đều suốt bài nhạc.', drills: 'Tổng duyệt chấm điểm thử giữa các tổ.' },
      ],
      middleTopic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – CHỦ ĐỀ 4: CHẠY CỰ LI TRUNG BÌNH',
      middleSlots: [
        { title: 'Bài 1: Củng cố kỹ thuật xuất phát và tăng tốc sau xuất phát (Tiết 1)', kind: 'new', tech: 'Xuất phát cao linh hoạt, nhanh chóng ổn định tốc độ chuẩn không bị cuốn theo nhóm chạy quá nhanh.', err: 'Đua tốc độ 100m đầu làm cạn năng lượng.', drills: 'Xuất phát nhóm 8 HS + chạy 600m (nữ) / 800m (nam).' },
        { title: 'Bài 2: Củng cố kỹ thuật chạy giữa quãng và về đích (Tiết 2)', kind: 'new', tech: 'Duy trì bước chạy kinh tế, vượt cực điểm bằng nhịp thở sâu và tăng tốc hợp lí 100–150m cuối.', err: 'Đánh tay quá thấp hoặc gồng cứng vai về cuối chặng.', drills: 'Chạy bền 800m (nữ) / 1000m (nam) tốc độ ổn định.' },
        { title: 'Luyện tập chiến thuật phân phối sức chạy 800m – 1000m (Tiết 3)', kind: 'practice', tech: 'Biết đọc thời gian từng vòng để giữ nhịp chạy đều và rút đích hiệu quả.', err: 'Dừng đột ngột ngay khi qua đích.', drills: 'Chạy biến tốc 300m vừa – 100m nhanh (2 tổ) + đi bộ hồi tĩnh 4 phút.' },
        { title: 'Hoàn thiện sức bền chạy cự li trung bình & hồi phục tim mạch (Tiết 4)', kind: 'practice', tech: 'Theo dõi nhịp tim trước/sau chạy để tự điều chỉnh lượng vận động.', err: 'Không giãn cơ bắp chân sau chạy bền.', drills: 'Chạy hoàn chỉnh cự li chuẩn theo nhóm thể lực.' },
      ],
    },
  };

  const cfg = gradeConfig[grade];
  const toRaw = (
    topic: string,
    domain: ThcsPpctItem['domain'],
    equipment: string,
    list: Array<{ title: string; kind: ThcsLessonKind; tech: string; err: string; drills: string }>
  ): RawSlotSpec[] =>
    list.map((x) => ({
      topic,
      title: x.title,
      kind: x.kind,
      domain,
      equipment,
      techniqueFocus: x.tech,
      commonErrors: x.err,
      practiceDrills: x.drills,
    }));

  const sprintRaw = toRaw(cfg.sprintTopic, 'sprint', `Còi, đồng hồ bấm giây, đường chạy ${cfg.sprintDistance}, bàn đạp/vạch xuất phát`, cfg.sprintSlots);
  const jumpRaw = toRaw(cfg.jumpTopic, cfg.jumpDomain, cfg.jumpEquipment, cfg.jumpSlots);
  const exRaw = toRaw(cfg.exerciseTopic, cfg.exerciseDomain, 'Còi, loa nhạc, tranh ảnh kỹ thuật bài thể dục', cfg.exerciseSlots);
  const midRaw = toRaw(cfg.middleTopic, 'middle_run', 'Còi, đồng hồ bấm giây, sân chạy vòng', cfg.middleSlots);

  const hk1: RawSlotSpec[] = [
    // 1-2: Theory
    {
      topic: 'PHẦN I. KIẾN THỨC CHUNG',
      title: cfg.theoryTitle1,
      kind: 'theory',
      domain: 'theory',
      equipment: `SGK GDTC ${grade} (KNTT), tranh ảnh minh họa, bảng nhóm, phiếu học tập`,
      integration: 'Tích hợp KNS & Chăm sóc sức khỏe: Xây dựng thói quen rèn luyện thể lực khoa học.',
      techniqueFocus: cfg.theoryFocus,
      commonErrors: 'Luyện tập quá sức hoặc bỏ qua khởi động – hồi tĩnh.',
      practiceDrills: 'Thảo luận nhóm 4 xử lí tình huống thực tiễn và trình bày trước lớp.',
    },
    {
      topic: 'PHẦN I. KIẾN THỨC CHUNG',
      title: cfg.theoryTitle2,
      kind: 'theory',
      domain: 'theory',
      equipment: `SGK GDTC ${grade} (KNTT), phiếu bài tập, còi`,
      integration: 'Tích hợp BVMT & An toàn: Giữ vệ sinh sân bãi và lựa chọn môi trường tập luyện an toàn.',
      techniqueFocus: cfg.theoryFocus,
      commonErrors: 'Không điều chỉnh cường độ tập khi thời tiết quá nóng hoặc quá lạnh.',
      practiceDrills: 'Lập kế hoạch tự rèn luyện cá nhân theo tuần; thực hành bài khởi động chuẩn.',
    },
    // 3-8: Sprint (6 periods)
    ...sprintRaw,
    // 9-16: Jump (8 periods)
    ...jumpRaw,
    // 17-18: Midterm HK1 (2 periods)
    {
      topic: 'KIỂM TRA ĐỊNH KÌ GIỮA HỌC KÌ I',
      title: `Ôn tập chuẩn bị Kiểm tra giữa Học kì I (Chạy cự li ngắn ${cfg.sprintDistance})`,
      kind: 'review',
      domain: 'sprint',
      equipment: `Còi, đồng hồ bấm giây, đường chạy ${cfg.sprintDistance}`,
      techniqueFocus: `Củng cố toàn diện 4 giai đoạn chạy cự li ngắn ${cfg.sprintDistance}.`,
      commonErrors: 'Khởi động kỹ cơ đùi sau và cổ chân tránh căng cơ.',
      practiceDrills: `Chạy thử ${cfg.sprintDistance} theo cặp và điều chỉnh lỗi xuất phát.`,
    },
    {
      topic: 'KIỂM TRA ĐỊNH KÌ GIỮA HỌC KÌ I',
      title: `Kiểm tra giữa Học kì I: Chạy cự li ngắn ${cfg.sprintDistance}`,
      kind: 'assessment',
      domain: 'assessment',
      equipment: `Còi, đồng hồ bấm giây, biên bản kiểm tra, đường chạy ${cfg.sprintDistance}`,
      techniqueFocus: `Đánh giá kỹ thuật và thành tích chạy cự li ngắn ${cfg.sprintDistance} theo tiêu chí Đạt / Chưa đạt.`,
      commonErrors: 'Không dừng đột ngột ngay sát vạch đích.',
      practiceDrills: 'Kiểm tra theo từng cặp theo danh sách lớp; đi bộ thả lỏng sau khi chạy.',
    },
    // 19-23: Exercise / Aerobics (5 periods)
    ...exRaw,
    // 24-27: Middle distance run (4 periods)
    ...midRaw,
    // 28-31: Extra practice consolidating Jump + Exercise (4 periods)
    {
      topic: cfg.jumpTopic,
      title: `Luyện tập nâng cao thành tích ${cfg.jumpDomain === 'long_jump' ? 'Nhảy xa kiểu ngồi' : grade === 8 ? 'Nhảy cao kiểu bước qua' : 'Nhảy cao kiểu nằm nghiêng'} (Tiết 1)`,
      kind: 'practice',
      domain: cfg.jumpDomain,
      equipment: cfg.jumpEquipment,
      techniqueFocus: 'Củng cố tốc độ đà cuối, điểm giậm chuẩn xác và tư thế trên không.',
      commonErrors: 'Giảm tốc độ trước vạch/điểm giậm.',
      practiceDrills: 'Luyện tập nhảy hoàn chỉnh 4–5 lượt/HS kết hợp bổ trợ bật bục.',
    },
    {
      topic: cfg.jumpTopic,
      title: `Ôn tập tổng hợp ${cfg.jumpDomain === 'long_jump' ? 'Nhảy xa kiểu ngồi' : grade === 8 ? 'Nhảy cao kiểu bước qua' : 'Nhảy cao kiểu nằm nghiêng'} (Tiết 2)`,
      kind: 'review',
      domain: cfg.jumpDomain,
      equipment: cfg.jumpEquipment,
      techniqueFocus: 'Rà soát tiêu chí kỹ thuật và luật thi đấu chuẩn bị kiểm tra cuối Học kì I.',
      commonErrors: 'Đảm bảo an toàn hố cát/đệm nhảy trước từng lượt.',
      practiceDrills: 'Nhảy thử tính thành tích theo tổ.',
    },
    {
      topic: cfg.exerciseTopic,
      title: `Tổng ôn ${cfg.exerciseDomain === 'aerobics' ? 'Bài Thể dục nhịp điệu' : 'Bài thể dục liên hoàn 30 nhịp'} kết hợp nhạc (Tiết 1)`,
      kind: 'review',
      domain: cfg.exerciseDomain,
      equipment: 'Loa nhạc, còi',
      techniqueFocus: 'Thực hiện trọn bài đều đẹp, đúng tiết tấu, đầy đủ biên độ.',
      commonErrors: 'Lệch nhịp chuyển đoạn giữa các tổ.',
      practiceDrills: 'Biểu diễn thử theo tổ và góp ý chéo.',
    },
    {
      topic: cfg.middleTopic,
      title: 'Luyện tập tổng hợp chạy cự li trung bình & phát triển sức bền (Tiết 2)',
      kind: 'practice',
      domain: 'middle_run',
      equipment: 'Còi, đồng hồ bấm giây',
      techniqueFocus: 'Phân phối sức hợp lí và làm chủ nhịp thở sâu.',
      commonErrors: 'Bắt đầu quá nhanh dẫn đến hụt hơi sớm.',
      practiceDrills: 'Chạy đều 5–6 phút theo nhóm thể lực.',
    },
    // 32-36: Final HK1 assessment + summary (5 periods)
    {
      topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ I',
      title: `Kiểm tra cuối Học kì I: ${cfg.exerciseDomain === 'aerobics' ? 'Bài Thể dục nhịp điệu' : 'Bài thể dục liên hoàn 30 nhịp'}`,
      kind: 'assessment',
      domain: 'assessment',
      equipment: 'Loa nhạc, còi, phiếu đánh giá',
      techniqueFocus: 'Đánh giá thực hành trọn bài thể dục theo nhóm 4–6 HS.',
      commonErrors: 'Giữ cự li đội hình hợp lí và kết thúc dứt khoát.',
      practiceDrills: 'Kiểm tra lần lượt từng nhóm theo danh sách.',
    },
    {
      topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ I',
      title: `Kiểm tra cuối Học kì I: ${cfg.jumpDomain === 'long_jump' ? 'Nhảy xa kiểu ngồi' : grade === 8 ? 'Nhảy cao kiểu bước qua' : 'Nhảy cao kiểu nằm nghiêng'} (Tiết 1)`,
      kind: 'assessment',
      domain: 'assessment',
      equipment: cfg.jumpEquipment,
      techniqueFocus: 'Đánh giá kỹ thuật và thành tích nhảy (nhóm 1–2).',
      commonErrors: 'Khởi động kỹ gối, cổ chân và kiểm tra hố cát/đệm an toàn.',
      practiceDrills: 'Kiểm tra theo danh sách lớp (mỗi HS 2–3 lượt).',
    },
    {
      topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ I',
      title: `Kiểm tra cuối Học kì I: ${cfg.jumpDomain === 'long_jump' ? 'Nhảy xa kiểu ngồi' : grade === 8 ? 'Nhảy cao kiểu bước qua' : 'Nhảy cao kiểu nằm nghiêng'} (Tiết 2 & bổ sung)`,
      kind: 'assessment',
      domain: 'assessment',
      equipment: cfg.jumpEquipment,
      techniqueFocus: 'Hoàn tất đánh giá cuối HK1 cho toàn lớp.',
      commonErrors: 'Khích lệ sự tiến bộ của từng học sinh.',
      practiceDrills: 'Kiểm tra nhóm 3–4 và kiểm tra bổ sung.',
    },
    {
      topic: 'SƠ KẾT HỌC KÌ I',
      title: 'Trò chơi vận động phát triển thể lực chung cuối Học kì I',
      kind: 'practice',
      domain: 'exercise',
      equipment: 'Còi, cọc tiêu, dây kéo co',
      techniqueFocus: 'Phát triển sức nhanh, sức mạnh và sự gắn kết tập thể.',
      commonErrors: 'Đảm bảo luật an toàn sân bãi.',
      practiceDrills: 'Trò chơi tiếp sức tốc độ, kéo co giao lưu giữa các tổ.',
    },
    {
      topic: 'SƠ KẾT HỌC KÌ I',
      title: `Sơ kết môn GDTC lớp ${grade} Học kì I & triển khai Thể thao tự chọn Học kì II`,
      kind: 'review',
      domain: 'theory',
      equipment: 'Sổ theo dõi kết quả, còi',
      techniqueFocus: 'Đánh giá ưu/nhược điểm HK1, giới thiệu môn Thể thao tự chọn HK2.',
      commonErrors: 'Nhắc duy trì vận động 30 phút mỗi ngày.',
      practiceDrills: 'Tổng kết nhóm và chơi trò chơi nhẹ.',
    },
  ];

  const hk2: RawSlotSpec[] = [
    // 37-40: Đầu HK2 – Chạy bền & Thể lực chung (4 periods)
    {
      topic: cfg.middleTopic,
      title: 'Ôn tập chạy cự li trung bình & phục hồi nền tảng sức bền đầu Học kì II (Tiết 1)',
      kind: 'practice',
      domain: 'middle_run',
      equipment: 'Còi, đồng hồ bấm giây',
      techniqueFocus: 'Khôi phục sức bền tim mạch, giữ nhịp thở đều và thả lỏng tốt.',
      commonErrors: 'Tăng cường độ quá đột ngột ngay buổi đầu kì II.',
      practiceDrills: 'Chạy chậm đều 4–5 phút theo nhóm thể lực.',
    },
    {
      topic: cfg.middleTopic,
      title: 'Luyện tập phân phối sức chạy cự li trung bình & đánh giá nhịp tim (Tiết 2)',
      kind: 'practice',
      domain: 'middle_run',
      equipment: 'Còi, đồng hồ bấm giây',
      techniqueFocus: 'Biết tự bắt mạch đếm nhịp tim 10 giây trước và sau chạy để kiểm soát lượng vận động.',
      commonErrors: 'Không đi bộ hồi tĩnh sau chạy bền.',
      practiceDrills: 'Chạy biến tốc nhẹ 600–800m + đo nhịp tim hồi phục.',
    },
    {
      topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – PHÁT TRIỂN THỂ LỰC',
      title: 'Bài tập phát triển sức nhanh – khéo léo (Chạy con thoi 4×10m) (Tiết 1)',
      kind: 'practice',
      domain: 'sprint',
      equipment: 'Còi, đồng hồ bấm giây, vật chuẩn, vạch 10m',
      techniqueFocus: 'Hạ trọng tâm nhanh khi đổi chiều ở vạch 10m và bứt tốc mạnh.',
      commonErrors: 'Trượt chân do phanh bằng gót khi quay đầu.',
      practiceDrills: 'Chạy con thoi 4×10m (2–3 lượt/HS).',
    },
    {
      topic: 'PHẦN II. VẬN ĐỘNG CƠ BẢN – PHÁT TRIỂN THỂ LỰC',
      title: 'Bài tập phát triển sức mạnh bột phát (Bật xa tại chỗ & Gập bụng) (Tiết 2)',
      kind: 'practice',
      domain: 'long_jump',
      equipment: 'Thước dây, thảm thể dục, còi',
      techniqueFocus: 'Phối hợp đánh tay mạnh khi bật xa và gập bụng đúng kỹ thuật không giật cổ.',
      commonErrors: 'Gập cổ quá mạnh bằng tay khi gập bụng.',
      practiceDrills: 'Luyện tập theo 2 trạm: Bật xa tại chỗ & Gập bụng 30 giây.',
    },
    // 41-60: Elective Sport (20 periods)
    ...elective20,
    // 61-70: End of year review, HK2 Assessment, RLTT & Closing (10 periods)
    {
      topic: 'ÔN TẬP & ĐÁNH GIÁ CUỐI HỌC KÌ II',
      title: `Ôn tập tổng hợp môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 1)`,
      kind: 'review',
      domain: 'elective',
      equipment: getThcsElectiveSportMeta(sport).equipment,
      techniqueFocus: 'Hoàn thiện kỹ thuật cốt lõi và vận dụng đấu tập chuẩn bị kiểm tra cuối kì II.',
      commonErrors: 'Sửa lỗi kỹ thuật cá nhân.',
      practiceDrills: 'Luyện tập theo trạm và đấu tập áp dụng.',
    },
    {
      topic: 'ÔN TẬP & ĐÁNH GIÁ CUỐI HỌC KÌ II',
      title: `Ôn tập tổng hợp môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 2)`,
      kind: 'review',
      domain: 'elective',
      equipment: getThcsElectiveSportMeta(sport).equipment,
      techniqueFocus: 'Tổng duyệt kiểm tra cuối kì II và củng cố luật thi đấu.',
      commonErrors: 'Khởi động kỹ các khớp chuyên môn.',
      practiceDrills: 'Thi thử theo tiêu chí đánh giá.',
    },
    {
      topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ II',
      title: `Kiểm tra cuối Học kì II: Môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 1)`,
      kind: 'assessment',
      domain: 'assessment',
      equipment: getThcsElectiveSportMeta(sport).equipment,
      techniqueFocus: 'Đánh giá thực hành kỹ thuật và khả năng vận dụng thi đấu (nhóm 1–2).',
      commonErrors: 'Giữ bình tĩnh và khởi động kỹ.',
      practiceDrills: 'Kiểm tra thực hành theo danh sách lớp.',
    },
    {
      topic: 'KIỂM TRA ĐỊNH KÌ CUỐI HỌC KÌ II',
      title: `Kiểm tra cuối Học kì II: Môn Thể thao tự chọn (${getThcsElectiveSportMeta(sport).name}) (Tiết 2)`,
      kind: 'assessment',
      domain: 'assessment',
      equipment: getThcsElectiveSportMeta(sport).equipment,
      techniqueFocus: 'Hoàn tất đánh giá cuối HK2 cho toàn lớp.',
      commonErrors: 'Nhận xét cụ thể điểm mạnh và hướng rèn luyện tiếp theo.',
      practiceDrills: 'Kiểm tra nhóm 3–4 và bổ sung.',
    },
    {
      topic: 'KIỂM TRA TIÊU CHUẨN RÈN LUYỆN THỂ LỰC',
      title: 'Kiểm tra tiêu chuẩn RLTT: Chạy 30m XPC và Bật xa tại chỗ',
      kind: 'assessment',
      domain: 'assessment',
      equipment: 'Đồng hồ bấm giây, thước dây, hố cát/thảm, còi',
      techniqueFocus: 'Đánh giá tiêu chuẩn thể lực theo Quyết định 53/2008/QĐ-BGDĐT (sức nhanh & sức mạnh chân).',
      commonErrors: 'Khởi động kỹ cơ đùi và cổ chân.',
      practiceDrills: 'Đo theo 2 trạm xoay vòng an toàn.',
    },
    {
      topic: 'KIỂM TRA TIÊU CHUẨN RÈN LUYỆN THỂ LỰC',
      title: 'Kiểm tra tiêu chuẩn RLTT: Nằm ngửa gập bụng (30 giây) & Chạy con thoi 4×10m',
      kind: 'assessment',
      domain: 'assessment',
      equipment: 'Thảm thể dục, đồng hồ bấm giây, vật chuẩn, còi',
      techniqueFocus: 'Đánh giá sức mạnh cơ bụng và sự khéo léo.',
      commonErrors: 'Nhắc kỹ thuật gập bụng chuẩn không dùng đà giật đầu.',
      practiceDrills: 'Tổ chức đo theo cặp hỗ trợ giữ chân và đếm chính xác.',
    },
    {
      topic: 'KIỂM TRA TIÊU CHUẨN RÈN LUYỆN THỂ LỰC',
      title: 'Kiểm tra tiêu chuẩn RLTT: Chạy tùy sức 5 phút & bổ sung kiểm tra',
      kind: 'assessment',
      domain: 'assessment',
      equipment: 'Đồng hồ bấm giây, sân chạy vòng, còi',
      techniqueFocus: 'Đánh giá sức bền chung cuối năm học cho học sinh lớp ' + grade + '.',
      commonErrors: 'Phân phối sức đều suốt 5 phút, đi bộ thả lỏng sau chạy.',
      practiceDrills: 'Chạy theo tốp nam/nữ riêng, ghi cự li đạt được.',
    },
    {
      topic: 'TỔNG KẾT NĂM HỌC',
      title: `Giao lưu thi đấu thể thao cuối năm (${getThcsElectiveSportMeta(sport).name})`,
      kind: 'practice',
      domain: 'elective',
      equipment: getThcsElectiveSportMeta(sport).equipment,
      techniqueFocus: 'Tạo sân chơi lành mạnh, nâng cao tinh thần đoàn kết cuối năm học.',
      commonErrors: 'Tôn trọng đối thủ và tuân thủ trọng tài.',
      practiceDrills: 'Thi đấu giao hữu giữa các tổ.',
    },
    {
      topic: 'TỔNG KẾT NĂM HỌC',
      title: `Tổng kết môn GDTC lớp ${grade} & hướng dẫn tự rèn luyện thể thao dịp hè`,
      kind: 'review',
      domain: 'theory',
      equipment: 'Sổ theo dõi thể lực, phiếu nhận xét',
      techniqueFocus: 'Tổng kết kết quả rèn luyện năm học và hướng dẫn bài tập tăng chiều cao, sức bền tại nhà.',
      commonErrors: 'Lưu ý phòng tránh chấn thương khi tự tập luyện.',
      practiceDrills: 'Đánh giá tổng kết và chia sẻ kế hoạch tập luyện hè.',
    },
    {
      topic: 'TỔNG KẾT NĂM HỌC',
      title: 'Giáo dục kỹ năng phòng chống đuối nước, an toàn hè & Bế giảng môn học',
      kind: 'theory',
      domain: 'theory',
      equipment: 'Tranh kỹ năng an toàn dưới nước, tình huống mẫu',
      integration: 'Tích hợp KNS & Phòng chống tai nạn thương tích: Quy tắc an toàn khi bơi lội và cứu đuối gián tiếp.',
      techniqueFocus: 'Nắm vững nguyên tắc cứu đuối an toàn (hô hoán – dùng sào/phao/dây – gọi người lớn), không tự ý bơi nơi ao hồ sâu nguy hiểm.',
      commonErrors: 'Tuyệt đối không lao xuống nước cứu trực tiếp khi không có chuyên môn.',
      practiceDrills: 'Xử lí tình huống theo nhóm và kết thúc năm học.',
    },
  ];

  return [...hk1, ...hk2].slice(0, 70);
}

/**
 * Returns the full 70-period (35-week) PPCT for any THCS grade (6, 7, 8, 9)
 * with dynamic Elective Sport selection.
 */
export function getThcsPpctCatalog(
  grade: ThcsGradeLevel,
  electiveSport: ThcsElectiveSport = 'cau_long'
): ThcsPpctItem[] {
  const raw = getCoreSlotsForGrade(grade, electiveSport);
  return raw.map((slot, idx) => {
    const period = idx + 1;
    const week = Math.ceil(period / 2);
    const semester: 1 | 2 = week <= 18 ? 1 : 2;
    const defaultIntegration =
      slot.integration ||
      (period % 4 === 1
        ? 'Tích hợp GDQPAN: Rèn tác phong nhanh nhẹn, ý thức tổ chức kỷ luật và chấp hành hiệu lệnh.'
        : period % 4 === 2
        ? 'Tích hợp NLS: Quan sát tranh/video kỹ thuật để nhận diện đúng trình tự động tác.'
        : period % 4 === 3
        ? 'Tích hợp KNS: Biết hợp tác theo nhóm, hỗ trợ bạn chỉnh sửa động tác và tự điều chỉnh lượng vận động.'
        : 'Tích hợp BVMT & An toàn: Kiểm tra an toàn dụng cụ, giữ gìn vệ sinh sân bãi trước và sau tiết học.');

    return {
      grade,
      week,
      period,
      semester,
      topic: slot.topic,
      lessonTitle: slot.title,
      lessonKind: slot.kind,
      domain: slot.domain,
      equipment: slot.equipment,
      integrationNotes: defaultIntegration,
      techniqueFocus:
        slot.techniqueFocus ||
        `Thực hiện đúng kỹ thuật trọng tâm của bài "${slot.title}", đảm bảo nhịp điệu, biên độ và an toàn tập luyện.`,
      commonErrors:
        slot.commonErrors ||
        'Sai tư thế chuẩn bị hoặc phối hợp tay – chân chưa nhịp nhàng; cần tập chậm sửa sai trước khi tăng tốc độ.',
      practiceDrills:
        slot.practiceDrills ||
        'Tập đồng loạt theo khẩu lệnh GV → chia 4 nhóm luyện tập quay vòng → thi đua vận dụng giữa các tổ.',
    };
  });
}

export function getThcsPpctItem(
  grade: ThcsGradeLevel,
  period: number,
  electiveSport: ThcsElectiveSport = 'cau_long'
): ThcsPpctItem {
  const catalog = getThcsPpctCatalog(grade, electiveSport);
  const clamped = Math.max(1, Math.min(70, Math.round(period)));
  return catalog[clamped - 1];
}

export function getThcsWeekPpctItems(
  grade: ThcsGradeLevel,
  week: number,
  electiveSport: ThcsElectiveSport = 'cau_long'
): [ThcsPpctItem, ThcsPpctItem] {
  const safeWeek = Math.max(1, Math.min(35, Math.round(week)));
  const p1 = (safeWeek - 1) * 2 + 1;
  const p2 = p1 + 1;
  return [
    getThcsPpctItem(grade, p1, electiveSport),
    getThcsPpctItem(grade, p2, electiveSport),
  ];
}

/**
 * Generates a realistic default 7-column THCS Weekly Schedule for the selected grades & week.
 */
export function getDefaultThcsWeeklySchedule(
  week: number,
  selectedGrades: ThcsGradeLevel[] = [6, 7, 8, 9],
  electiveSport: ThcsElectiveSport = 'cau_long'
): ThcsWeeklyScheduleRow[] {
  const safeWeek = Math.max(1, Math.min(35, Math.round(week)));
  const grades = selectedGrades.length > 0 ? [...selectedGrades].sort((a, b) => a - b) : ([6, 7, 8, 9] as ThcsGradeLevel[]);
  const rows: ThcsWeeklyScheduleRow[] = [];

  const slotsByGrade: Record<ThcsGradeLevel, Array<{ day: string; slotPeriod: number; className: string; isSecond: boolean }>> = {
    6: [
      { day: 'Thứ 2 – Sáng', slotPeriod: 1, className: '6A1', isSecond: false },
      { day: 'Thứ 2 – Sáng', slotPeriod: 2, className: '6A2', isSecond: false },
      { day: 'Thứ 4 – Sáng', slotPeriod: 1, className: '6A1', isSecond: true },
      { day: 'Thứ 4 – Sáng', slotPeriod: 2, className: '6A2', isSecond: true },
    ],
    7: [
      { day: 'Thứ 2 – Sáng', slotPeriod: 3, className: '7A1', isSecond: false },
      { day: 'Thứ 2 – Sáng', slotPeriod: 4, className: '7A2', isSecond: false },
      { day: 'Thứ 5 – Sáng', slotPeriod: 1, className: '7A1', isSecond: true },
      { day: 'Thứ 5 – Sáng', slotPeriod: 2, className: '7A2', isSecond: true },
    ],
    8: [
      { day: 'Thứ 3 – Sáng', slotPeriod: 1, className: '8A1', isSecond: false },
      { day: 'Thứ 3 – Sáng', slotPeriod: 2, className: '8A2', isSecond: false },
      { day: 'Thứ 5 – Sáng', slotPeriod: 3, className: '8A1', isSecond: true },
      { day: 'Thứ 5 – Sáng', slotPeriod: 4, className: '8A2', isSecond: true },
    ],
    9: [
      { day: 'Thứ 3 – Sáng', slotPeriod: 3, className: '9A1', isSecond: false },
      { day: 'Thứ 3 – Sáng', slotPeriod: 4, className: '9A2', isSecond: false },
      { day: 'Thứ 6 – Sáng', slotPeriod: 1, className: '9A1', isSecond: true },
      { day: 'Thứ 6 – Sáng', slotPeriod: 2, className: '9A2', isSecond: true },
    ],
  };

  grades.forEach((g) => {
    const [item1, item2] = getThcsWeekPpctItems(g, safeWeek, electiveSport);
    slotsByGrade[g].forEach((slot, idx) => {
      const ppctItem = slot.isSecond ? item2 : item1;
      rows.push({
        id: `thcs_w${safeWeek}_g${g}_${idx + 1}`,
        dayOfWeek: slot.day,
        period: slot.slotPeriod,
        className: slot.className,
        grade: g,
        lessonTitle: ppctItem.lessonTitle,
        ppct: ppctItem.period,
        integrationNotes: ppctItem.integrationNotes,
        equipment: ppctItem.equipment,
      });
    });
  });

  // Sort chronologically by day of week, then period
  const dayRank = (d: string) => {
    const m = d.match(/thứ\s*(\d)/i);
    const base = m ? parseInt(m[1], 10) * 10 : 90;
    const isAfternoon = /chiều/i.test(d) ? 5 : 0;
    return base + isAfternoon;
  };

  return rows.sort((a, b) => dayRank(a.dayOfWeek) - dayRank(b.dayOfWeek) || a.period - b.period);
}

/**
 * Parses a pasted or uploaded THCS weekly teaching schedule (tab-separated text,
 * CSV/pipe lines, or Word HTML table) into structured ThcsWeeklyScheduleRow items.
 */
export function parseUploadedThcsWeeklyPlan(
  rawContent: string,
  fallbackWeek: number = 9,
  electiveSport: ThcsElectiveSport = 'cau_long'
): {
  week: number;
  dateRange?: string;
  rows: ThcsWeeklyScheduleRow[];
} {
  let detectedWeek = fallbackWeek;
  let detectedDateRange: string | undefined;

  const weekMatch = rawContent.match(/tuần\s*(\d{1,2})/i);
  if (weekMatch) {
    const parsed = parseInt(weekMatch[1], 10);
    if (parsed >= 1 && parsed <= 35) detectedWeek = parsed;
  }

  const dateMatch = rawContent.match(/(từ ngày[^\n\)]+)/i);
  if (dateMatch) {
    detectedDateRange = dateMatch[1].trim();
  }

  const rows: ThcsWeeklyScheduleRow[] = [];
  const detectGrade = (classText: string, fallback: ThcsGradeLevel = 6): ThcsGradeLevel => {
    const m = classText.match(/\b([6-9])\s*[A-Za-zÀ-ỹ\/\-0-9]*/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n === 6 || n === 7 || n === 8 || n === 9) return n;
    }
    return fallback;
  };

  if (rawContent.includes('<table') && typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawContent, 'text/html');
    const trs = Array.from(doc.querySelectorAll('tr'));
    let currentDay = 'Thứ 2 – Sáng';

    trs.forEach((tr, idx) => {
      const tds = Array.from(tr.querySelectorAll('td, th')).map((td) => td.textContent?.trim() || '');
      if (tds.length < 3) return;
      if (/thứ/i.test(tds[0]) && /tiết/i.test(tds[1])) return;

      let offset = 0;
      if (/thứ|chủ nhật|sáng|chiều/i.test(tds[0])) {
        currentDay = tds[0];
        offset = 1;
      }
      const period = parseInt(tds[offset] || '1', 10) || 1;
      const className = tds[offset + 1] || '6A1';
      const grade = detectGrade(className);
      const ppctFallback = (detectedWeek - 1) * 2 + 1;
      const ppct = parseInt(tds[offset + 3] || String(ppctFallback), 10) || ppctFallback;
      const refItem = getThcsPpctItem(grade, ppct, electiveSport);

      rows.push({
        id: `thcs_imp_${Date.now()}_${idx}`,
        dayOfWeek: currentDay,
        period,
        className,
        grade,
        lessonTitle: tds[offset + 2] || refItem.lessonTitle,
        ppct,
        integrationNotes: tds[offset + 4] || refItem.integrationNotes,
        equipment: tds[offset + 5] || refItem.equipment,
      });
    });
  }

  if (rows.length === 0) {
    const lines = rawContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    let currentDay = 'Thứ 2 – Sáng';

    lines.forEach((line, idx) => {
      if (/^(tuần|kế hoạch|thứ\s*[\t|,]\s*tiết)/i.test(line)) return;
      if (/^thứ\s*[2-7]/i.test(line) && !line.includes('\t') && !line.includes('|')) {
        currentDay = line;
        return;
      }

      const sep = line.includes('\t') ? '\t' : line.includes('|') ? '|' : null;
      if (!sep) return;
      const parts = line.split(sep).map((p) => p.trim()).filter((_, i, arr) => !(sep === '|' && (i === 0 || i === arr.length - 1) && arr[i] === ''));
      if (parts.length < 3) return;

      let offset = 0;
      if (/thứ\s*[2-7]/i.test(parts[0])) {
        currentDay = parts[0];
        offset = 1;
      }

      const period = parseInt(parts[offset] || '1', 10) || 1;
      const className = parts[offset + 1] || '6A1';
      const grade = detectGrade(className);
      const ppctFallback = (detectedWeek - 1) * 2 + 1;
      const ppct = parseInt(parts[offset + 3] || String(ppctFallback), 10) || ppctFallback;
      const refItem = getThcsPpctItem(grade, ppct, electiveSport);

      rows.push({
        id: `thcs_txt_${Date.now()}_${idx}`,
        dayOfWeek: currentDay,
        period,
        className,
        grade,
        lessonTitle: parts[offset + 2] || refItem.lessonTitle,
        ppct,
        integrationNotes: parts[offset + 4] || refItem.integrationNotes,
        equipment: parts[offset + 5] || refItem.equipment,
      });
    });
  }

  return {
    week: detectedWeek,
    dateRange: detectedDateRange,
    rows: rows.length > 0 ? rows : getDefaultThcsWeeklySchedule(detectedWeek, [6, 7, 8, 9], electiveSport),
  };
}

function getWarmupSpecializedByDomain(domain: ThcsPpctItem['domain']): string {
  switch (domain) {
    case 'sprint':
      return 'Khởi động chuyên môn: Chạy bước nhỏ, chạy nâng cao đùi, chạy gót chạm mông (15m × 2 lượt); ép dọc – ép ngang làm nóng cơ đùi sau và cổ chân.';
    case 'middle_run':
      return 'Khởi động chuyên môn: Chạy chậm nhẹ nhàng 1 vòng sân, xoay kỹ khớp cổ chân – gối – hông, tập nhịp thở sâu 3 bước hít – 3 bước thở.';
    case 'throw':
      return 'Khởi động chuyên môn: Xoay kỹ khớp vai (biên độ rộng), khuỷu tay, cổ tay; căng cơ lưng – vai – cánh tay và động tác vặn mình căng thân.';
    case 'long_jump':
    case 'high_jump':
      return 'Khởi động chuyên môn: Ép dọc – ép ngang sâu, đá lăng chân thẳng trước/ngang (2×8 nhịp), bật nhảy tại chỗ 10 lần và chạy bước đệm nhẹ.';
    case 'exercise':
    case 'aerobics':
      return 'Khởi động chuyên môn: Đi/chạy nhẹ theo nhịp nhạc, nhún gối đàn hồi, xoay khớp vai – hông – cổ chân kết hợp đánh tay theo nhịp 4/4.';
    case 'elective':
      return 'Khởi động chuyên môn: Di chuyển ngang – lùi bước nhỏ, xoay kỹ cổ tay – vai – hông – gối – cổ chân, ép dẻo và làm quen cảm giác dụng cụ (cầu/bóng).';
    case 'theory':
      return 'Khởi động tạo tâm thế: Trò chơi khởi động nhanh "Hỏi nhanh – Đáp gọn" về thói quen vận động và sức khỏe học đường.';
    case 'assessment':
      return 'Khởi động chuyên môn kỹ lưỡng: Chạy nhẹ 1 vòng sân, xoay toàn bộ các khớp, ép dọc – ép ngang và thực hiện 2–3 động tác mô phỏng kỹ thuật kiểm tra ở cường độ 70%.';
  }
}

function getCooldownByDomain(domain: ThcsPpctItem['domain']): string {
  if (domain === 'theory') {
    return 'Hệ thống hóa kiến thức trọng tâm bài học bằng sơ đồ ngắn; dặn dò vận dụng vào sinh hoạt hằng ngày.';
  }
  return 'Đi bộ thả lỏng quanh sân, rung lắc tay chân, hít thở sâu điều hòa nhịp tim (hít mũi – thở miệng); thực hiện các động tác giãn cơ tĩnh (cơ đùi, bắp chân, vai, lưng).';
}

export interface GenerateThcsLessonOptions {
  electiveSport?: ThcsElectiveSport;
  settings?: Partial<SchoolSettings>;
  customDateRange?: string;
  customApprovalDate?: string;
  overrideTitle?: string;
  overrideIntegration?: string;
  overrideEquipment?: string;
  classList?: string;
}

/**
 * Generates a complete, authentic Công văn 5512/BGDĐT-GDTrH THCS lesson plan (45 minutes)
 * following the user's strict pedagogical rule:
 * - Detailed step-by-step technique ONLY when introducing a new movement (`lessonKind === 'new'`).
 * - Concise technique recall + error correction & richer practice progression for review/practice/assessment periods.
 */
export function generateThcsLessonPlan5512(
  grade: ThcsGradeLevel,
  week: number,
  period: number,
  options: GenerateThcsLessonOptions = {}
): ThcsLessonPlan5512 {
  const electiveSport = options.electiveSport || 'cau_long';
  const item = getThcsPpctItem(grade, period, electiveSport);
  const resolvedDates = getResolvedDatesForWeek(week);
  const dateRange = (options.customDateRange || '').trim() || resolvedDates.dateRange;
  const approvalDate = stripLocationFromApprovalDate(options.customApprovalDate || resolvedDates.approvalDate);

  const rawSchoolName = (options.settings?.schoolName || 'TRƯỜNG THCS ...').trim();
  const schoolName = /tiểu học/i.test(rawSchoolName)
    ? rawSchoolName.replace(/tiểu học/gi, 'THCS')
    : rawSchoolName;
  const teacherName = (options.settings?.teacherName || 'Giáo viên GDTC').trim();
  const title = (options.overrideTitle || item.lessonTitle).trim();
  const integrationText = (options.overrideIntegration || item.integrationNotes).trim();
  const equipmentText = (options.overrideEquipment || item.equipment).trim();
  const classList = options.classList || `${grade}A1, ${grade}A2`;

  const isNewSkill = item.lessonKind === 'new';
  const isTheory = item.lessonKind === 'theory';
  const isAssessment = item.lessonKind === 'assessment';

  const warmupSpecial = getWarmupSpecializedByDomain(item.domain);
  const cooldownText = getCooldownByDomain(item.domain);

  const act1: ThcsActivity5512 = {
    id: 'act_1',
    code: 'HĐ1',
    title: 'Hoạt động 1: Mở đầu (Khởi động)',
    durationLabel: isTheory ? '5 phút' : '6–8 phút',
    goal: isTheory
      ? 'Tạo hứng thú học tập, kết nối trải nghiệm thực tế của học sinh với nội dung bài học mới.'
      : 'Ổn định tổ chức lớp, kiểm tra sĩ số – sức khỏe, làm nóng cơ thể, tăng độ linh hoạt khớp và sẵn sàng tâm thế bước vào lượng vận động chính.',
    content: isTheory
      ? `1. Ổn định lớp, điểm danh, phổ biến mục tiêu bài học.\n2. ${warmupSpecial}`
      : `1. Nhận lớp: Cán sự tập hợp lớp, báo cáo sĩ số; GV kiểm tra trang phục, tình hình sức khỏe HS và phổ biến mục tiêu, yêu cầu bài học.\n2. Khởi động chung: Xoay kỹ các khớp (cổ, vai, khuỷu tay, cổ tay, hông, gối, cổ chân); ép dọc, ép ngang.\n3. ${warmupSpecial}`,
    lvd: isTheory ? '5 phút' : '6–8 phút (mỗi động tác 2×8 nhịp)',
    product: isTheory
      ? 'HS chia sẻ được trải nghiệm cá nhân và xác định rõ nhiệm vụ học tập của tiết học.'
      : 'HS tập hợp nhanh, nghiêm túc; hoàn thành đầy đủ khởi động chung và chuyên môn, cơ thể ấm lên sẵn sàng tập luyện.',
    step1Transfer: isTheory
      ? 'GV nêu câu hỏi gợi mở gắn với thực tiễn tập luyện TDTT hằng ngày của học sinh THCS.'
      : 'GV nhận lớp, giao nhiệm vụ cho cán sự điều khiển khởi động chung và GV trực tiếp điều khiển khởi động chuyên môn.',
    step2Execute: isTheory
      ? 'HS suy nghĩ cá nhân và xung phong trả lời nhanh trong 2 phút.'
      : 'HS dàn hàng cự li 1 sải tay, thực hiện đồng loạt, đúng biên độ động tác khởi động theo nhịp hô.',
    step3Report: isTheory
      ? 'Đại diện 2–3 HS trình bày ý kiến, các bạn khác bổ sung.'
      : 'Cán sự báo cáo tình hình thực hiện của các tổ; HS báo ngay nếu có dấu hiệu mệt hoặc chấn thương nhẹ.',
    step4Conclude: isTheory
      ? 'GV ghi nhận câu trả lời, dẫn dắt trực tiếp vào nội dung bài mới.'
      : 'GV nhận xét tinh thần khởi động, nhấn mạnh quy tắc an toàn sân bãi và chuyển sang Hoạt động 2.',
    formationNote: isTheory
      ? 'Đội hình lớp học ngồi theo nhóm 4 bàn.'
      : 'Đội hình 4 hàng ngang so le, cự li giãn cách 1 sải tay; GV đứng chính diện quan sát bao quát.',
  };

  const act2: ThcsActivity5512 = isTheory
    ? {
        id: 'act_2',
        code: 'HĐ2',
        title: 'Hoạt động 2: Hình thành kiến thức mới',
        durationLabel: '18 phút',
        goal: `HS nắm vững nội dung cốt lõi của bài "${title}" và biết vận dụng vào thực tiễn rèn luyện sức khỏe.`,
        content: `1. Kiến thức trọng tâm: ${item.techniqueFocus}\n2. Lưu ý sai lầm thường gặp cần tránh: ${item.commonErrors}\n3. Liên hệ thực tiễn: ${integrationText}`,
        lvd: '18 phút (thảo luận nhóm 8 phút, báo cáo 10 phút)',
        product: 'Phiếu học tập / bảng nhóm hoàn chỉnh trình bày nguyên tắc áp dụng khoa học cho học sinh lớp ' + grade + '.',
        step1Transfer: 'GV chia lớp thành 4 nhóm, giao phiếu nhiệm vụ nghiên cứu SGK và tranh minh họa.',
        step2Execute: 'Các nhóm thảo luận, phân tích tình huống và ghi kết quả lên bảng phụ/phiếu học tập.',
        step3Report: 'Đại diện từng nhóm báo cáo kết quả; các nhóm khác đặt câu hỏi phản biện và bổ sung.',
        step4Conclude: 'GV chuẩn hóa kiến thức trọng tâm, nhấn mạnh các nguyên tắc an toàn và liên hệ thói quen sinh hoạt của HS.',
        formationNote: '4 nhóm thảo luận quay mặt vào nhau; trình bày sản phẩm lên bảng lớp.',
      }
    : isNewSkill
    ? {
        id: 'act_2',
        code: 'HĐ2',
        title: 'Hoạt động 2: Hình thành kiến thức mới (Học kỹ thuật mới)',
        durationLabel: '10–12 phút',
        goal: `HS hiểu cấu trúc động tác, nhận biết đúng tư thế chuẩn bị – diễn biến – kết thúc của "${title}" và thực hiện được ở mức độ cơ bản.`,
        content: `1. Phân tích & thị phạm kỹ thuật mới:\n- Trọng tâm kỹ thuật: ${item.techniqueFocus}\n2. Những lỗi sai thường gặp và cách sửa:\n- ${item.commonErrors}\n3. Tập mô phỏng chậm không dụng cụ / có dụng cụ dưới sự điều khiển của GV.`,
        lvd: '10–12 phút (Thị phạm 3 lần; tập thử 2–3 lượt chậm)',
        product: 'HS mô tả lại được trình tự động tác chính xác và thực hiện thử bước đầu đúng phương hướng, biên độ.',
        step1Transfer: 'GV sử dụng tranh ảnh kỹ thuật kết hợp thị phạm mẫu (1 lần tốc độ bình thường, 1 lần chậm có phân tích chi tiết từng giai đoạn), nêu rõ tiêu chí đúng và lỗi sai cần tránh.',
        step2Execute: 'HS quan sát kỹ, tự mô phỏng chậm tại chỗ theo nhịp đếm của GV để hình thành biểu tượng vận động đúng.',
        step3Report: 'GV mời 2 HS (1 thực hiện tốt, 1 còn lỗi nhẹ) lên thực hiện mẫu trước lớp để cả lớp quan sát, nhận xét.',
        step4Conclude: 'GV phân tích, sửa sai trực tiếp ngay tại chỗ, chốt lại 3 điểm mấu chốt cần nhớ trước khi bước vào luyện tập.',
        formationNote: 'Đội hình chữ U (hoặc 4 hàng ngang 2 hàng trước ngồi) đảm bảo 100% HS quan sát rõ động tác thị phạm của GV.',
      }
    : {
        id: 'act_2',
        code: 'HĐ2',
        title: isAssessment
          ? 'Hoạt động 2: Phổ biến quy chế, tiêu chí đánh giá & khởi động thử'
          : 'Hoạt động 2: Ôn lại kiến thức trọng tâm & chẩn đoán lỗi sai',
        durationLabel: isAssessment ? '5–6 phút' : '6–8 phút',
        goal: isAssessment
          ? 'HS nắm rõ trình tự, luật quy định và tiêu chí đánh giá (Đạt / Chưa đạt) trước khi vào kiểm tra.'
          : 'HS nhanh chóng tái hiện kỹ thuật đã học (không lặp lại dài dòng), nhận diện lỗi sai cá nhân để tập trung sửa trong giờ luyện tập.',
        content: isAssessment
          ? `1. Tiêu chí đánh giá: ${item.techniqueFocus}\n2. Quy định an toàn & lượt thực hiện: ${item.commonErrors}`
          : `1. Gợi nhớ nhanh trọng tâm kỹ thuật: ${item.techniqueFocus}\n2. Lưu ý lỗi sai cần khắc phục: ${item.commonErrors}`,
        lvd: isAssessment ? '5–6 phút (1 lượt thử nhẹ)' : '6–8 phút (2 lượt ôn nhanh)',
        product: isAssessment
          ? 'HS nắm rõ tiêu chí kiểm tra, ổn định tâm lí và sẵn sàng vào lượt đánh giá.'
          : 'HS tự xác định được lỗi sai cá nhân và cách khắc phục ngay từ đầu phần luyện tập.',
        step1Transfer: isAssessment
          ? 'GV công bố rõ tiêu chí đánh giá, thứ tự kiểm tra và quy định an toàn khu vực sân bãi.'
          : 'GV đặt câu hỏi gợi nhớ ngắn gọn, mời 1–2 HS thực hiện mẫu nhanh và chỉ ra điểm cần nâng cao.',
        step2Execute: isAssessment
          ? 'HS thực hiện 1 lượt làm quen vạch/dụng cụ ở cường độ trung bình.'
          : 'HS thực hiện nhanh 2 lượt củng cố cảm giác động tác theo khẩu lệnh.',
        step3Report: 'HS nêu các thắc mắc (nếu có) hoặc nhận xét nhanh phần thực hiện mẫu của bạn.',
        step4Conclude: 'GV chốt trọng tâm điều chỉnh và triển khai ngay sang Hoạt động 3.',
        formationNote: 'Đội hình 4 hàng ngang tập trung hoặc chữ U tại khu vực sân tập.',
      };

  const act3: ThcsActivity5512 = {
    id: 'act_3',
    code: 'HĐ3',
    title: isAssessment
      ? 'Hoạt động 3: Tổ chức kiểm tra đánh giá thực hành'
      : isTheory
      ? 'Hoạt động 3: Luyện tập xử lí tình huống thực tế'
      : 'Hoạt động 3: Luyện tập (Đồng loạt – Nhóm/Tổ – Cặp đôi – Trò chơi)',
    durationLabel: isAssessment ? '25–27 phút' : isTheory ? '14 phút' : isNewSkill ? '18–20 phút' : '22–24 phút',
    goal: isAssessment
      ? `Đánh giá khách quan, chính xác mức độ đạt được của học sinh về "${title}", khích lệ tinh thần vượt khó.`
      : isTheory
      ? 'HS vận dụng kiến thức vừa học để giải quyết các tình huống tập luyện và dinh dưỡng thực tế.'
      : `HS thực hiện thuần thục dần kỹ thuật "${title}", tăng dần lượng vận động, biết sửa lỗi cho bạn và phối hợp thi đua nhóm.`,
    content: isAssessment
      ? `1. Triển khai kiểm tra: ${item.practiceDrills}\n2. Nhóm chưa đến lượt tự ôn luyện nhẹ ở khu vực quy định; nhóm đã hoàn thành hỗ trợ nhặt dụng cụ/cổ vũ đúng trật tự.\n3. Lồng ghép: ${integrationText}`
      : isTheory
      ? `1. Bài tập vận dụng theo nhóm: ${item.practiceDrills}\n2. Tích hợp thực tiễn: ${integrationText}`
      : `1. Luyện tập đồng loạt & phân nhóm/cặp đôi:\n- ${item.practiceDrills}\n2. Sửa sai chuyên sâu: Tập trung khắc phục lỗi "${item.commonErrors}"\n3. Trò chơi vận động / Thi đua giữa các tổ ứng dụng nội dung bài học.\n4. Lồng ghép tích hợp: ${integrationText}`,
    lvd: isAssessment
      ? '25–27 phút (mỗi HS 1–2 lượt chính thức)'
      : isTheory
      ? '14 phút (làm bài & trình bày)'
      : '18–24 phút (3–4 tổ/lượt tập, quãng nghỉ 1–2 phút giữa các lượt)',
    product: isAssessment
      ? 'Hoàn thành biên bản đánh giá năng lực học sinh; 100% HS tham gia nghiêm túc, an toàn.'
      : 'HS hoàn thành đủ lượng vận động, kỹ thuật tiến bộ rõ so với đầu tiết, hợp tác tích cực trong nhóm.',
    step1Transfer: isAssessment
      ? 'GV gọi tên từng nhóm/cặp vào vị trí kiểm tra, phân công tổ trưởng quản lí trật tự khu vực chờ.'
      : 'GV phân chia 4 khu vực tập luyện tương ứng 4 tổ (hoặc tập theo cặp/trạm), quy định rõ cự li, số lần lặp lại và tín hiệu xoay vòng.',
    step2Execute: isAssessment
      ? 'Từng HS thực hiện nội dung kiểm tra hết khả năng, đúng luật và đảm bảo an toàn.'
      : 'HS luân phiên tập luyện dưới sự điều hành của tổ trưởng; các bạn trong cặp quan sát, góp ý sửa động tác cho nhau; GV di chuyển bao quát uốn nắn riêng cho HS còn yếu và nâng yêu cầu cho HS khá giỏi.',
    step3Report: isAssessment
      ? 'GV công bố ngay nhận xét sơ bộ (Đạt / cần rèn thêm) sau mỗi lượt để HS nắm kết quả.'
      : 'Đại diện các tổ trình diễn / tham gia lượt thi đua cuối phần luyện tập; HS tự đánh giá và đánh giá đồng đẳng.',
    step4Conclude: isAssessment
      ? 'GV tổng hợp kết quả kiểm tra, biểu dương những HS có thành tích tốt và tinh thần nỗ lực.'
      : 'GV nhận xét chất lượng luyện tập của từng tổ, tuyên dương nhóm tiến bộ và nhắc những điểm cần tiếp tục hoàn thiện.',
    formationNote: isTheory
      ? '4 nhóm học tập tại lớp.'
      : isAssessment
      ? 'Khu vực kiểm tra chuẩn ở giữa sân; các tổ chờ ngồi trật tự cách khu vực an toàn 5m.'
      : 'Chia 4 tổ luyện tập theo 4 khu vực / 4 hàng dọc xoay vòng; khoảng cách an toàn tối thiểu 2m giữa các tổ.',
  };

  const act4: ThcsActivity5512 = {
    id: 'act_4',
    code: 'HĐ4',
    title: 'Hoạt động 4: Vận dụng – Hồi tĩnh & Kết thúc',
    durationLabel: isTheory ? '8 phút' : '5–7 phút',
    goal: isTheory
      ? 'HS lập được cam kết thực hành rèn luyện sức khỏe tại nhà và chuẩn bị bài học tuần sau.'
      : 'Đưa cơ thể từ trạng thái vận động về trạng thái hồi phục bình thường; củng cố bài học và giao nhiệm vụ tự tập luyện tại nhà.',
    content: `1. Hồi tĩnh – Thả lỏng: ${cooldownText}\n2. Nhận xét giờ học: Đánh giá ý thức, kỷ luật, mức độ hoàn thành mục tiêu và an toàn tập luyện.\n3. Vận dụng tại nhà: Hướng dẫn HS tự rèn luyện 10–15 phút mỗi ngày nội dung "${title.replace(/\s*\(Tiết\s*\d+\)/gi, '')}" phù hợp không gian gia đình; chuẩn bị trang phục và dụng cụ cho tiết học tiếp theo.`,
    lvd: isTheory ? '8 phút' : '5–7 phút (thả lỏng 3 phút, nhận xét & giao bài 3 phút)',
    product: 'Nhịp thở, nhịp tim HS ổn định trở lại; HS ghi nhớ nhiệm vụ tự rèn luyện thể lực hằng ngày và thu dọn dụng cụ ngăn nắp.',
    step1Transfer: 'GV tập hợp lớp, hướng dẫn bài tập hồi tĩnh và giao nhiệm vụ vận dụng thực tiễn ở nhà.',
    step2Execute: 'HS thực hiện nghiêm túc các động tác thả lỏng, hít thở sâu; lắng nghe nhận xét và ghi nhớ bài tập tự rèn luyện.',
    step3Report: 'HS nêu cảm nhận về mức độ vừa sức của tiết học; cán sự tổ báo cáo việc thu dọn dụng cụ và vệ sinh sân bãi.',
    step4Conclude: 'GV khen ngợi tinh thần tập luyện của lớp, nhắc nhở giữ gìn vệ sinh cá nhân sau vận động và hô giải tán.',
    formationNote: 'Đội hình 4 hàng ngang tập trung trước mặt GV (giãn cách 1 sải tay khi thả lỏng, sau đó thu hàng báo cáo kết thúc).',
  };

  const gradeLevelOutcomePhrase =
    grade === 6
      ? 'bước đầu hình thành đúng kỹ thuật cơ bản'
      : grade === 7
      ? 'thực hiện ổn định kỹ thuật và phối hợp các giai đoạn'
      : grade === 8
      ? 'thực hiện thành thạo kỹ thuật và biết vận dụng vào thi đấu/tập luyện'
      : 'hoàn thiện kỹ thuật, chủ động vận dụng chiến thuật và tự điều chỉnh lượng vận động';

  return {
    id: `thcs_plan_g${grade}_w${week}_p${period}_${electiveSport}`,
    grade,
    week,
    period,
    semester: item.semester,
    electiveSport,
    topic: item.topic,
    title,
    lessonKind: item.lessonKind,
    dateRange,
    approvalDate,
    schoolName,
    departmentName: 'TỔ GIÁO DỤC THỂ CHẤT – NGHỆ THUẬT',
    teacherName,
    classList,
    durationMinutes: 45,
    objectives: {
      knowledge: `- Nắm được kiến thức trọng tâm về ${title}.\n- ${item.techniqueFocus}\n- Hiểu các quy tắc an toàn, vệ sinh sân bãi và lỗi sai thường gặp cần tránh.`,
      generalCompetencies:
        '- Tự chủ và tự học: Chủ động quan sát tranh/video, tự điều chỉnh tư thế động tác và tự tập luyện theo hướng dẫn.\n- Giao tiếp và hợp tác: Phối hợp nhịp nhàng với bạn trong tập cặp đôi, nhóm tổ; biết nhận xét, hỗ trợ bạn sửa lỗi.\n- Giải quyết vấn đề và sáng tạo: Vận dụng linh hoạt động tác vào trò chơi vận động, tình huống đấu tập phù hợp thể lực.',
      specificCompetencies:
        `- Năng lực chăm sóc sức khỏe: Biết thực hiện khởi động, hồi tĩnh đúng cách, giữ vệ sinh cá nhân và đảm bảo an toàn tập luyện.\n- Năng lực vận động cơ bản: ${gradeLevelOutcomePhrase} đối với nội dung "${title}".\n- Năng lực hoạt động TDTT: Tham gia tích cực bài tập nhóm, trò chơi vận động / thi đấu tập và duy trì thói quen rèn luyện thể lực hằng ngày.`,
      qualities:
        '- Chăm chỉ: Tích cực, tự giác hoàn thành đủ lượng vận động trong tiết học.\n- Trung thực: Tự giác báo cáo kết quả, tôn trọng luật chơi và đánh giá khách quan.\n- Trách nhiệm: Giữ gìn dụng cụ tập luyện, bảo vệ vệ sinh sân bãi và hỗ trợ đồng đội.',
      integration: integrationText,
    },
    equipment: {
      teacher: `${equipmentText}, giáo án chuẩn CV 5512, sổ theo dõi học sinh.`,
      student: `Trang phục thể thao gọn gàng, giày bata/giày thể thao đúng quy định, nước uống cá nhân, SGK GDTC ${grade} (KNTT).`,
      venue: isTheory
        ? 'Phòng học bộ môn / lớp học sạch sẽ, thoáng mát (có bảng, tivi/máy chiếu nếu có).'
        : 'Sân tập thể dục nhà trường bằng phẳng, thoáng mát, đã được kiểm tra vệ sinh và an toàn trước tiết học.',
    },
    activities: [act1, act2, act3, act4],
    postLessonReflection:
      '- Ưu điểm:\n- Tồn tại, hạn chế:\n- Hướng điều chỉnh cho các tiết dạy tiếp theo:',
  };
}

export function getThcsLessonKindBadge(kind: ThcsLessonKind): { label: string; colorClass: string } {
  switch (kind) {
    case 'new':
      return { label: 'Học kỹ thuật mới', colorClass: 'bg-blue-100 text-blue-800 border-blue-200' };
    case 'practice':
      return { label: 'Luyện tập', colorClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'review':
      return { label: 'Ôn tập', colorClass: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'assessment':
      return { label: 'Kiểm tra đánh giá', colorClass: 'bg-rose-100 text-rose-800 border-rose-200' };
    case 'theory':
      return { label: 'Kiến thức chung', colorClass: 'bg-violet-100 text-violet-800 border-violet-200' };
  }
}
