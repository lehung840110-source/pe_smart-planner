import { DiagramAttachment, SchoolSettings, SecondaryActivityTableRow } from '../types/gdtc';
import { getResolvedDatesForWeek, stripLocationFromApprovalDate } from '../utils/academicCalendar';

export type ThptGradeLevel = 10 | 11 | 12;

export type ThptSportId = 'bong_chuyen' | 'cau_long' | 'bong_da' | 'bong_ro' | 'da_cau';

export type ThptLessonKind = 'new' | 'practice' | 'review' | 'assessment' | 'theory';

export interface ThptSportMeta {
  id: ThptSportId;
  name: string;
  bookTitlePrefix: string;
  equipment: string;
  venue: string;
  warmupSpecial: string;
}

export const THPT_SPORTS: ThptSportMeta[] = [
  {
    id: 'bong_chuyen',
    name: 'Bóng chuyền',
    bookTitlePrefix: 'GDTC – Bóng chuyền',
    equipment: 'Bóng chuyền tiêu chuẩn (1 quả/2–4 HS), lưới & trụ bóng chuyền, còi, đồng hồ bấm giây, tranh kỹ thuật',
    venue: 'Sân bóng chuyền tiêu chuẩn nhà trường (9m × 18m), đảm bảo mặt sân bằng phẳng, khô ráo và lưới căng đúng chiều cao.',
    warmupSpecial: 'Khởi động chuyên môn: Xoay kỹ các khớp ngón tay, cổ tay, vai, hông, gối, cổ chân; di chuyển bước trượt ngang – tiến – lùi và tập cảm giác đệm/chuyền bóng nhẹ.',
  },
  {
    id: 'cau_long',
    name: 'Cầu lông',
    bookTitlePrefix: 'GDTC – Cầu lông',
    equipment: 'Vợt cầu lông, ống cầu tiêu chuẩn, lưới & cột cầu lông, còi, đồng hồ bấm giây, tranh kỹ thuật',
    venue: 'Sân cầu lông nhà đa năng hoặc sân ngoài trời khuất gió, kẻ vạch sân rõ ràng và lưới đúng độ cao quy định.',
    warmupSpecial: 'Khởi động chuyên môn: Xoay kỹ cổ tay – khớp vai – hông – cổ chân, ép dọc – ép ngang và di chuyển bộ chân đơn/đa bước 4 góc sân.',
  },
  {
    id: 'bong_da',
    name: 'Bóng đá',
    bookTitlePrefix: 'GDTC – Bóng đá',
    equipment: 'Bóng đá số 5 (1 quả/2–4 HS), cọc tiêu (cone), áo bib phân đội, cầu môn mini/chuẩn, còi, đồng hồ bấm giây',
    venue: 'Sân bóng đá cỏ nhân tạo / sân tập nhà trường thoáng rộng, bằng phẳng, không vật sắc nhọn.',
    warmupSpecial: 'Khởi động chuyên môn: Chạy bước nhỏ, nâng cao đùi, mở – khép khớp hông, đá lăng chân dọc/ngang và khởi động chuyền – đỡ bóng chạm nhẹ theo cặp.',
  },
  {
    id: 'bong_ro',
    name: 'Bóng rổ',
    bookTitlePrefix: 'GDTC – Bóng rổ',
    equipment: 'Bóng rổ số 7/6 (1 quả/2–4 HS), bảng rổ tiêu chuẩn THPT, cọc tiêu, áo bib, còi, đồng hồ bấm giây',
    venue: 'Sân bóng rổ tiêu chuẩn nhà trường, mặt sân sạch chống trơn trượt, rổ và lưới chắc chắn.',
    warmupSpecial: 'Khởi động chuyên môn: Xoay kỹ 10 đầu ngón tay, cổ tay, vai, gối, cổ chân; di chuyển trượt phòng thủ ngang và nhồi bóng cảm giác tại chỗ.',
  },
  {
    id: 'da_cau',
    name: 'Đá cầu',
    bookTitlePrefix: 'GDTC – Đá cầu',
    equipment: 'Quả cầu đá tiêu chuẩn (1 quả/2 HS), lưới & trụ đá cầu, còi, thước dây, tranh kỹ thuật',
    venue: 'Sân đá cầu nhà trường kẻ vạch rõ ràng, mặt sân phẳng và khuất gió.',
    warmupSpecial: 'Khởi động chuyên môn: Ép dẻo sâu khớp hông – cơ gân kheo, xoay kỹ cổ chân – gối – hông và tâng cầu làm nóng cảm giác bàn chân.',
  },
];

export function getThptSportMeta(sport: ThptSportId): ThptSportMeta {
  return THPT_SPORTS.find((s) => s.id === sport) || THPT_SPORTS[0];
}

export interface ThptPpctItem {
  grade: ThptGradeLevel;
  sport: ThptSportId;
  week: number; // 1..35
  period: number; // 1..70
  semester: 1 | 2;
  topic: string;
  lessonTitle: string;
  lessonKind: ThptLessonKind;
  equipment: string;
  integrationNotes: string;
  techniqueFocus: string;
  commonErrors: string;
  practiceDrills: string;
}

export interface ThptWeeklyScheduleRow {
  id: string;
  dayOfWeek: string;
  period: number;
  className: string;
  grade: ThptGradeLevel;
  lessonTitle: string;
  ppct: number;
  integrationNotes: string;
  equipment: string;
}

export interface ThptActivity5512 {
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

export interface ThptLessonPlan5512 {
  id: string;
  grade: ThptGradeLevel;
  sport: ThptSportId;
  week: number;
  period: number;
  semester: 1 | 2;
  topic: string;
  title: string;
  lessonKind: ThptLessonKind;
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
  activities: ThptActivity5512[];
  postLessonReflection: string;
}

interface RawThptUnit {
  topic: string;
  title: string;
  periods: number;
  kindPattern: ThptLessonKind[];
  tech: string;
  err: string;
  drills: string;
  integration?: string;
}

function getCommonKnowledgeUnits(grade: ThptGradeLevel): RawThptUnit[] {
  if (grade === 10) {
    return [
      {
        topic: 'PHẦN I. KIẾN THỨC CHUNG',
        title: 'Sử dụng các yếu tố tự nhiên, dinh dưỡng để rèn luyện sức khỏe và phát triển thể chất',
        periods: 2,
        kindPattern: ['theory', 'theory'],
        tech: 'Biết lựa chọn và vận dụng khoa học các yếu tố tự nhiên (không khí, ánh sáng, nước) kết hợp chế độ dinh dưỡng cân đối các nhóm chất để nâng cao thể lực học sinh lớp 10.',
        err: 'Tập luyện dưới thời tiết khắc nghiệt (nắng gắt, gió lùa) hoặc ăn uống thất thường trước và sau vận động.',
        drills: 'Thảo luận nhóm 4 phân tích tình huống chọn thời điểm tập luyện và xây dựng khẩu phần ăn ngày có tiết GDTC.',
        integration: 'Tích hợp KNS & Sinh học: Tự chăm sóc sức khỏe, uống đủ nước và cân bằng dinh dưỡng tuổi THPT.',
      },
    ];
  }
  if (grade === 11) {
    return [
      {
        topic: 'PHẦN I. KIẾN THỨC CHUNG',
        title: 'Ảnh hưởng của môi trường tự nhiên và tác dụng của dinh dưỡng trong rèn luyện thể chất',
        periods: 2,
        kindPattern: ['theory', 'theory'],
        tech: 'Hiểu cơ chế thích nghi của cơ thể với môi trường tự nhiên khi tập luyện TDTT và cách điều chỉnh năng lượng – điện giải phù hợp cường độ vận động lớp 11.',
        err: 'Chủ quan không bù nước – điện giải khi tập luyện cường độ cao gây chuột rút, mệt lả.',
        drills: 'Lập bảng theo dõi chế độ dinh dưỡng – nghỉ ngơi 1 tuần cá nhân; báo cáo và phản biện theo nhóm.',
        integration: 'Tích hợp KNS & BVMT: Chủ động bảo vệ môi trường tập luyện xanh – sạch – an toàn.',
      },
    ];
  }
  return [
    {
      topic: 'PHẦN I. KIẾN THỨC CHUNG',
      title: 'Vận dụng tổng hợp yếu tố tự nhiên, dinh dưỡng và lập kế hoạch tự rèn luyện thể chất',
      periods: 2,
      kindPattern: ['theory', 'theory'],
      tech: 'Xây dựng được kế hoạch tự rèn luyện thể lực, phòng tránh chấn thương, hồi phục sau vận động và giữ thói quen TDTT suốt đời cho học sinh lớp 12.',
      err: 'Bỏ vận động trong giai đoạn ôn thi cuối cấp dẫn đến suy giảm sức bền và căng thẳng thần kinh.',
      drills: 'Thiết kế lịch rèn luyện thể thao 30 phút/ngày kết hợp ôn thi khoa học; chia sẻ trước lớp.',
      integration: 'Tích hợp KNS & Hướng nghiệp: Quản lí thời gian, giải tỏa áp lực học tập bằng vận động lành mạnh.',
    },
  ];
}

function getSportCurriculumUnits(grade: ThptGradeLevel, sport: ThptSportId): RawThptUnit[] {
  const sportMeta = getThptSportMeta(sport);

  if (sport === 'bong_chuyen') {
    if (grade === 10) {
      return [
        {
          topic: 'CHỦ ĐỀ 1: LỊCH SỬ, VAI TRÒ VÀ LUẬT BÓNG CHUYỀN CƠ BẢN',
          title: 'Lịch sử ra đời, phát triển và một số điều luật cơ bản về sân, dụng cụ, thi đấu bóng chuyền',
          periods: 2,
          kindPattern: ['theory', 'theory'],
          tech: 'Nắm được lịch sử phát triển môn Bóng chuyền, kích thước sân (9m×18m), chiều cao lưới, quy định 3 chạm, xoay vòng cầu thủ và cách tính điểm 25 điểm/hiệp.',
          err: 'Nhầm chiều xoay vòng cầu thủ (theo chiều kim đồng hồ) và lỗi chạm lưới, vượt vạch 3m.',
          drills: 'Vẽ sơ đồ 6 vị trí trên sân và thực hành mô phỏng di chuyển xoay vòng vị trí.',
        },
        {
          topic: 'CHỦ ĐỀ 2: TƯ THẾ CHUẨN BỊ, DI CHUYỂN VÀ CHUYỀN BÓNG CƠ BẢN',
          title: 'Bài 1: Tư thế chuẩn bị và các bước di chuyển cơ bản trong bóng chuyền',
          periods: 4,
          kindPattern: ['new', 'practice', 'practice', 'review'],
          tech: 'Tư thế chuẩn bị trung bình và thấp (hai chân rộng hơn vai, gối khuỵu, trọng tâm dồn nửa trước bàn chân); các bước di chuyển tiến, lùi, trượt ngang và bước chéo.',
          err: 'Đứng thẳng gối, trọng tâm dồn vào gót chân làm phản xạ di chuyển chậm.',
          drills: 'Di chuyển theo tín hiệu tay GV (4 hướng); chạy trượt ngang chạm vạch biên 3 tổ × 30 giây.',
        },
        {
          topic: 'CHỦ ĐỀ 2: TƯ THẾ CHUẨN BỊ, DI CHUYỂN VÀ CHUYỀN BÓNG CƠ BẢN',
          title: 'Bài 2: Kỹ thuật chuyền bóng thấp tay bằng hai tay trước mặt (Đệm bóng)',
          periods: 6,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'review'],
          tech: 'Hai bàn tay nắm chồng khít, hai ngón cái song song ép chặt cổ tay xuống dưới tạo mặt phẳng cẳng tay; tiếp xúc bóng ở phần 1/3 cẳng tay trên cổ tay, đạp chân – nâng vai đẩy bóng đều.',
          err: 'Gập khuỷu tay khi đệm bóng; tiếp xúc bóng vào nắm tay làm bóng văng loạn hướng.',
          drills: 'Tự tâng đệm bóng liên tục; tung – đệm bóng theo cặp cự li 4–6m (3 tổ × 15 lượt); đệm bóng nhóm 4 hình tròn.',
        },
        {
          topic: 'KIỂM TRA GIỮA HỌC KÌ I',
          title: 'Ôn tập & Kiểm tra giữa Học kì I: Kỹ thuật di chuyển và đệm bóng thấp tay',
          periods: 4,
          kindPattern: ['review', 'review', 'assessment', 'assessment'],
          tech: 'Đánh giá đúng tư thế đệm bóng thấp tay, mặt tiếp xúc cẳng tay và khả năng duy trì số lần đệm liên tục hoặc chuyền vào đích.',
          err: 'Khởi động kỹ cổ tay, vai và gối trước khi kiểm tra.',
          drills: 'Ôn theo cặp và kiểm tra thực hành theo danh sách lớp (mỗi HS 2 lượt).',
        },
        {
          topic: 'CHỦ ĐỀ 2: TƯ THẾ CHUẨN BỊ, DI CHUYỂN VÀ CHUYỀN BÓNG CƠ BẢN',
          title: 'Bài 3: Kỹ thuật chuyền bóng cao tay bằng hai tay trước mặt',
          periods: 6,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'review'],
          tech: 'Hai bàn tay mở tự nhiên hình túi bóng (ngón cái và trỏ tạo hình tam giác trước trán), đón bóng bằng các đầu ngón tay đàn hồi, đạp chân – duỗi khuỷu – miết cổ tay đưa bóng vòng cung lên cao.',
          err: 'Đón bóng bằng lòng bàn tay (lỗi dính bóng) hoặc khuỷu tay dang quá rộng.',
          drills: 'Tự chuyền thấp trên trán; chuyền bóng cao tay qua lại theo cặp cự li 4–6m (3 tổ × 15 lượt).',
        },
        {
          topic: 'CHỦ ĐỀ 2: TƯ THẾ CHUẨN BỊ, DI CHUYỂN VÀ CHUYỀN BÓNG CƠ BẢN',
          title: 'Bài 4: Phối hợp di chuyển đệm bóng và chuyền bóng cao tay',
          periods: 6,
          kindPattern: ['new', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Di chuyển chọn vị trí hợp lí đón bóng thấp bằng đệm bóng, bóng cao bằng chuyền cao tay giữ bóng sống liên tục.',
          err: 'Đứng tại chỗ rướn tay đón bóng thay vì di chuyển chân tới dưới bóng.',
          drills: 'Nhóm 3–4 HS phối hợp đệm – chuyền liên tục; trò chơi "Giữ bóng không chạm sân".',
        },
        {
          topic: 'KIỂM TRA CUỐI HỌC KÌ I',
          title: 'Ôn tập & Kiểm tra cuối Học kì I: Kỹ thuật chuyền bóng cao tay và phối hợp di chuyển',
          periods: 6,
          kindPattern: ['review', 'review', 'assessment', 'assessment', 'practice', 'review'],
          tech: 'Đánh giá thực hành chuyền bóng cao tay đúng kỹ thuật và phối hợp di chuyển – đệm – chuyền.',
          err: 'Lưu ý khởi động kỹ các đốt ngón tay tránh chấn thương đầu ngón.',
          drills: 'Kiểm tra theo cặp/nhóm 4 HS và sơ kết Học kì I.',
        },
        // HK2 (34 periods)
        {
          topic: 'CHỦ ĐỀ 3: PHÁT BÓNG, ĐẬP BÓNG VÀ CHẮN BÓNG CƠ BẢN',
          title: 'Bài 1: Kỹ thuật phát bóng thấp tay trước mặt và thấp tay nghiêng mình',
          periods: 8,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Chân trái trước, tay trái cầm bóng ngang thắt lưng tung nhẹ lên 20–30cm; tay phải duỗi thẳng vung từ sau ra trước tiếp xúc phần sau – dưới tâm bóng bằng bàn tay khum/nắm chặt đưa bóng qua lưới vào sân đối phương.',
          err: 'Tung bóng quá cao hoặc quá xa thân; gập khuỷu tay khi đánh bóng.',
          drills: 'Phát bóng cự li 6m → 9m qua lưới vào các ô mục tiêu (3 tổ × 8 quả); thi phát bóng chính xác.',
        },
        {
          topic: 'CHỦ ĐỀ 3: PHÁT BÓNG, ĐẬP BÓNG VÀ CHẮN BÓNG CƠ BẢN',
          title: 'Bài 2: Kỹ thuật đập bóng chính diện cơ bản (chạy đà, giậm nhảy, đánh bóng)',
          periods: 8,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Chạy đà 2–3 bước (bước cuối đặt gót hai chân phanh đà, đánh tay ra sau), bật mạnh lên cao ưỡn thân, đánh tay thuận từ sau lên đỉnh đầu tiếp xúc phần trên – sau bóng bằng cả bàn tay mở gập cổ tay, tiếp đất bằng hai mũi chân giảm chấn.',
          err: 'Giậm nhảy một chân như nhảy xa; bật nhảy lao người chạm lưới.',
          drills: 'Tập 3 bước đà giậm nhảy không bóng; đập bóng vào tường; đập bóng chuyền hai chuẩn qua lưới thấp/chuẩn.',
        },
        {
          topic: 'KIỂM TRA GIỮA HỌC KÌ II',
          title: 'Ôn tập & Kiểm tra giữa Học kì II: Kỹ thuật phát bóng qua lưới',
          periods: 4,
          kindPattern: ['review', 'review', 'assessment', 'assessment'],
          tech: 'Đánh giá kỹ thuật phát bóng thấp tay/cao tay qua lưới vào sân hợp lệ (mỗi HS 5 quả).',
          err: 'Chú ý không dẫm vạch biên ngang cuối sân khi phát bóng.',
          drills: 'Ôn phát bóng vào mục tiêu và kiểm tra thực hành theo danh sách lớp.',
        },
        {
          topic: 'CHỦ ĐỀ 3: PHÁT BÓNG, ĐẬP BÓNG VÀ CHẮN BÓNG CƠ BẢN',
          title: 'Bài 3: Kỹ thuật chắn bóng đơn cơ bản & Đấu tập 6v6',
          periods: 6,
          kindPattern: ['new', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Đứng cách lưới 30–40cm, khuỵu gối bật thẳng đứng, hai tay vươn sát đỉnh lưới xòe rộng bàn tay hơi gập cổ tay che hướng đập bóng; tiếp đất mềm không chạm lưới.',
          err: 'Vung tay rộng sang hai bên gây chạm lưới hoặc bật quá sớm.',
          drills: 'Tập chắn bóng đơn không bóng → chắn bóng có người tung/đập nhẹ; đấu tập 6v6 áp dụng luật.',
        },
        {
          topic: 'KIỂM TRA CUỐI HỌC KÌ II & TIÊU CHUẨN RLTT',
          title: 'Kiểm tra cuối Học kì II (Phối hợp thi đấu Bóng chuyền) & Kiểm tra RLTT lớp 10',
          periods: 8,
          kindPattern: ['review', 'review', 'assessment', 'assessment', 'assessment', 'assessment', 'practice', 'review'],
          tech: 'Đánh giá tổng hợp kỹ thuật Bóng chuyền lớp 10 trong thi đấu tập và hoàn thành kiểm tra tiêu chuẩn RLTT (QĐ 53/2008).',
          err: 'Khởi động kỹ toàn thân và thực hiện hồi tĩnh sau kiểm tra.',
          drills: 'Đấu tập đánh giá thực hành 6v6; đo các nội dung RLTT và tổng kết năm học.',
        },
      ];
    }

    if (grade === 11) {
      return [
        {
          topic: 'CHỦ ĐỀ 1: VAI TRÒ BÓNG CHUYỀN & LUẬT THI ĐẤU',
          title: 'Vai trò, tác dụng của môn Bóng chuyền và luật thi đấu về vị trí, chạm lưới, hàng sau',
          periods: 2,
          kindPattern: ['theory', 'theory'],
          tech: 'Nắm vững luật tấn công hàng sau (sau vạch 3m), vai trò Libero, lỗi vị trí khi phát bóng và hiệu lệnh trọng tài chính.',
          err: 'Cầu thủ hàng sau dẫm vạch 3m khi bật nhảy đập bóng.',
          drills: 'Phân tích tình huống luật thi đấu theo nhóm và thực hành hiệu lệnh trọng tài.',
        },
        {
          topic: 'CHỦ ĐỀ 2: KỸ THUẬT DI CHUYỂN VÀ CHUYỀN BÓNG NÂNG CAO',
          title: 'Đệm bóng di chuyển ngang/lùi và chuyền bóng cao tay ra sau đầu (Chuyền ngửa)',
          periods: 10,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'new', 'practice', 'practice', 'practice', 'review'],
          tech: 'Chuyền bóng ra sau đầu: đứng dưới bóng, ngửa nhẹ thân trên – cổ tay, đạp chân duỗi tay đẩy bóng theo quỹ đạo vòng cung ra phía sau cho đồng đội tấn công.',
          err: 'Ngả lưng quá sớm làm mất thăng bằng hoặc đẩy bóng bay quá sát lưới.',
          drills: 'Nhóm 3 người thẳng hàng tập chuyền thuận – chuyền ngửa luân phiên; đệm bóng cứu bóng xa.',
        },
        {
          topic: 'KIỂM TRA GIỮA HỌC KÌ I',
          title: 'Ôn tập & Kiểm tra giữa Học kì I: Đệm bóng và chuyền bóng cao tay phối hợp',
          periods: 4,
          kindPattern: ['review', 'review', 'assessment', 'assessment'],
          tech: 'Đánh giá chất lượng chuyền bước 1 – chuyền bước 2 chính xác vào khu vực tấn công.',
          err: 'Khởi động kỹ cổ tay, ngón tay và khớp gối.',
          drills: 'Kiểm tra thực hành phối hợp theo nhóm 3 HS.',
        },
        {
          topic: 'CHỦ ĐỀ 3: KỸ THUẬT PHÁT BÓNG CAO TAY VÀ ĐẬP BÓNG',
          title: 'Kỹ thuật phát bóng cao tay trước mặt (Phát bóng đứng & phát bóng bay)',
          periods: 8,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Tung bóng trước vai thuận cao hơn tầm với 40–50cm, kéo khuỷu tay đánh ra sau, ưỡn thân xoay vai đánh mạnh vào tâm sau bóng bằng bàn tay mở chắc tay.',
          err: 'Tung bóng lệch sang bên hoặc quá sau đầu làm đánh bóng mất lực.',
          drills: 'Tập tung bóng chuẩn 2×10 lần; phát bóng cao tay qua lưới vào 6 khu vực sân (3 tổ × 8 quả).',
        },
        {
          topic: 'CHỦ ĐỀ 3: KỸ THUẬT PHÁT BÓNG CAO TAY VÀ ĐẬP BÓNG',
          title: 'Kỹ thuật đập bóng chính diện theo phương lấy đà từ biên 4 và biên 2',
          periods: 6,
          kindPattern: ['new', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Phối hợp nhịp chạy đà 3 bước với đường chuyền hai tầm cao/trung bình từ biên 4 và biên 2, tiếp xúc bóng ở điểm cao nhất.',
          err: 'Vào đà quá sớm dẫn đến bóng ở phía sau đầu khi bật nhảy.',
          drills: 'Phối hợp chuyền hai (vị trí 3) – đập bóng biên 4 & biên 2.',
        },
        {
          topic: 'KIỂM TRA CUỐI HỌC KÌ I',
          title: 'Ôn tập & Kiểm tra cuối Học kì I: Phát bóng cao tay & Đập bóng chính diện',
          periods: 4,
          kindPattern: ['review', 'assessment', 'assessment', 'review'],
          tech: 'Đánh giá thực hành phát bóng cao tay qua lưới và kỹ thuật chạy đà đập bóng.',
          err: 'Giữ an toàn vùng lưới khi tiếp đất.',
          drills: 'Kiểm tra theo danh sách lớp và sơ kết HK1.',
        },
        // HK2 (34 periods)
        {
          topic: 'CHỦ ĐỀ 4: CHIẾN THUẬT THI ĐẤU CƠ BẢN',
          title: 'Chiến thuật đỡ phát bóng bước 1 (Đội hình chữ W / 5 người) và tổ chức tấn công biên',
          periods: 10,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Bố trí 5 người đỡ phát bóng hình chữ W (chuyền hai ở vị trí 3), đưa bước 1 cao đẹp về vị trí 3 để tổ chức tấn công biên 4 hoặc biên 2.',
          err: 'Các cầu thủ đứng che tầm nhìn nhau hoặc bỏ trống khu vực giữa sân.',
          drills: 'Tập chuỗi: Phát bóng → Đỡ bước 1 chữ W → Chuyền hai → Đập bóng biên.',
        },
        {
          topic: 'CHỦ ĐỀ 4: CHIẾN THUẬT THI ĐẤU CƠ BẢN',
          title: 'Chiến thuật phòng thủ hàng sau (bọc lót chắn bóng) & chuyển trạng thái phản công',
          periods: 8,
          kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'review'],
          tech: 'Phân công người chắn bóng lưới, cầu thủ bọc lót bỏ nhỏ sau hàng chắn và hàng sau phòng thủ bóng đập dọc biên/chéo sân.',
          err: 'Đứng thẳng người khi đối phương chuẩn bị đập bóng.',
          drills: 'Tập phòng thủ phản công 6v6 theo tình huống định hướng.',
        },
        {
          topic: 'KIỂM TRA GIỮA HỌC KÌ II',
          title: 'Ôn tập & Kiểm tra giữa Học kì II: Phối hợp chiến thuật tấn công 3 chạm',
          periods: 4,
          kindPattern: ['review', 'review', 'assessment', 'assessment'],
          tech: 'Đánh giá khả năng phối hợp nhóm 3 chạm (Đỡ bước 1 – Chuyền 2 – Tấn công qua lưới).',
          err: 'Giao tiếp gọi bóng rõ ràng giữa các thành viên.',
          drills: 'Kiểm tra thực hành theo tổ 6 HS.',
        },
        {
          topic: 'VẬN DỤNG THI ĐẤU & KIỂM TRA CUỐI NĂM',
          title: 'Đấu tập ứng dụng luật Bóng chuyền 6v6, Kiểm tra cuối HK2 & RLTT lớp 11',
          periods: 12,
          kindPattern: ['practice', 'practice', 'practice', 'review', 'assessment', 'assessment', 'assessment', 'assessment', 'assessment', 'practice', 'review', 'theory'],
          tech: 'Vận dụng toàn diện kỹ – chiến thuật Bóng chuyền lớp 11 vào giải đấu cấp lớp và hoàn thành tiêu chuẩn RLTT.',
          err: 'Đảm bảo khởi động kỹ, tôn trọng trọng tài và hồi tĩnh sau thi đấu.',
          drills: 'Giải đấu giao hữu giữa các tổ, kiểm tra cuối HK2, kiểm tra RLTT và tổng kết năm học.',
        },
      ];
    }

    // Grade 12 Bóng chuyền
    return [
      {
        topic: 'CHỦ ĐỀ 1: PHÁT TRIỂN THỂ LỰC CHUYÊN MÔN & LUẬT THI ĐẤU NÂNG CAO',
        title: 'Vai trò Bóng chuyền với sức khỏe cộng đồng & Luật thi đấu, phương pháp trọng tài',
        periods: 2,
        kindPattern: ['theory', 'theory'],
        tech: 'Nắm vững phương pháp tổ chức giải đấu vòng tròn/loại trực tiếp, biên bản ghi điểm và điều hành trận đấu bóng chuyền.',
        err: 'Nhầm lẫn thứ tự ghi điểm và quy định thay người/hội ý (30 giây).',
        drills: 'Thực hành ghi phiếu tỉ số và làm trọng tài chính/biên giả định.',
      },
      {
        topic: 'CHỦ ĐỀ 2: KỸ THUẬT TẤN CÔNG NÂNG CAO',
        title: 'Kỹ thuật đập bóng đổi hướng (dọc biên – chéo sân) và bỏ nhỏ vượt hàng chắn',
        periods: 10,
        kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'new', 'practice', 'practice', 'practice', 'review'],
        tech: 'Chạy đà giậm nhảy bình thường để giấu ý đồ, trên không xoay cổ tay – thân trên đánh đổi hướng dọc biên hoặc dùng các đầu ngón tay đẩy nhẹ bỏ nhỏ qua đầu chắn.',
        err: 'Lộ hướng đánh quá sớm hoặc chạm bóng sai luật (đẩy bóng giữ lâu).',
        drills: 'Đập bóng vào ô mục tiêu dọc biên và chéo sân; kết hợp đập mạnh – bỏ nhỏ luân phiên.',
      },
      {
        topic: 'KIỂM TRA GIỮA HỌC KÌ I',
        title: 'Ôn tập & Kiểm tra giữa Học kì I: Kỹ thuật đập bóng / bỏ nhỏ chiến thuật',
        periods: 4,
        kindPattern: ['review', 'review', 'assessment', 'assessment'],
        tech: 'Đánh giá hiệu quả đập bóng qua lưới có định hướng và kỹ thuật tiếp đất an toàn.',
        err: 'Khởi động kỹ cơ vai, lưng và cổ chân.',
        drills: 'Kiểm tra thực hành theo danh sách lớp.',
      },
      {
        topic: 'CHỦ ĐỀ 3: KỸ THUẬT CHẮN BÓNG ĐÔI VÀ PHÒNG THỦ CỨU BÓNG',
        title: 'Kỹ thuật chắn bóng đôi trên lưới và ngã lăn/trượt cứu bóng xa',
        periods: 10,
        kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'new', 'practice', 'practice', 'practice', 'review'],
        tech: 'Hai VĐV hàng trước phối hợp di chuyển khép kín khoảng trống giữa 4 bàn tay trên lưới, bật nhảy đồng thời che hướng đập chính; phòng thủ bọc lót góc trống.',
        err: 'Hai người chắn nhảy lệch nhịp hoặc va chạm nhau khi tiếp đất.',
        drills: 'Chắn bóng đôi biên 4 & biên 2 không bóng → có đập bóng thực tế.',
      },
      {
        topic: 'KIỂM TRA CUỐI HỌC KÌ I',
        title: 'Ôn tập & Kiểm tra cuối Học kì I: Chắn bóng đôi & phối hợp phòng thủ – phản công',
        periods: 8,
        kindPattern: ['review', 'review', 'practice', 'practice', 'assessment', 'assessment', 'practice', 'review'],
        tech: 'Đánh giá phối hợp chắn bóng đôi và chuyển đổi sang tấn công phản công.',
        err: 'Tuân thủ an toàn tiếp đất khu vực đường giữa sân.',
        drills: 'Đấu tập đánh giá theo đội 6 người và sơ kết HK1.',
      },
      // HK2 (34 periods)
      {
        topic: 'CHỦ ĐỀ 4: CHIẾN THUẬT ĐỘI HÌNH 4–2 VÀ 5–1 TRONG THI ĐẤU',
        title: 'Chiến thuật đội hình 4–2 (2 chuyền hai, 4 chủ công) và phối hợp tấn công đa dạng',
        periods: 12,
        kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'new', 'practice', 'practice', 'practice', 'practice', 'review'],
        tech: 'Tổ chức đội hình 4–2 đổi vị trí sau phát bóng để chuyền hai luôn chiếm vị trí 3/2, triển khai đa dạng tấn công biên 4, biên 2 và lao ngắn vị trí 3.',
        err: 'Đổi vị trí trước khi đối phương chạm tay phát bóng (phạm lỗi vị trí).',
        drills: 'Tập sơ đồ xoay vòng 6 vị trí đội hình 4–2 và đấu tập áp dụng.',
      },
      {
        topic: 'KIỂM TRA GIỮA HỌC KÌ II',
        title: 'Ôn tập & Kiểm tra giữa Học kì II: Vận dụng đội hình chiến thuật 4–2 trong thi đấu',
        periods: 4,
        kindPattern: ['review', 'review', 'assessment', 'assessment'],
        tech: 'Đánh giá năng lực đảm nhận vai trò vị trí trong đội hình chiến thuật 6v6.',
        err: 'Phối hợp bọc lót và giữ kỷ luật đội hình.',
        drills: 'Thi đấu kiểm tra giữa các tổ có phân tích chiến thuật.',
      },
      {
        topic: 'GIẢI ĐẤU ỨNG DỤNG, KIỂM TRA CUỐI NĂM & RLTT LỚP 12',
        title: 'Giải đấu Bóng chuyền lớp 12, Kiểm tra cuối HK2, RLTT & Tổng kết cấp THPT',
        periods: 18,
        kindPattern: [
          'practice', 'practice', 'practice', 'practice', 'practice', 'review',
          'review', 'assessment', 'assessment', 'assessment', 'assessment',
          'assessment', 'assessment', 'practice', 'practice', 'review', 'review', 'theory',
        ],
        tech: 'Tổng hợp toàn bộ kỹ – chiến thuật Bóng chuyền THPT, kỹ năng tổ chức trọng tài và hoàn thành chuẩn RLTT lớp 12.',
        err: 'Giữ an toàn thi đấu, không chấn thương trước kỳ thi tốt nghiệp THPT.',
        drills: 'Giải đấu vòng bảng – chung kết cấp lớp; kiểm tra cuối HK2; đo RLTT và định hướng rèn luyện sức khỏe suốt đời.',
      },
    ];
  }

  // Generic rich progression generator for the other 4 official THPT sports (Cầu lông, Bóng đá, Bóng rổ, Đá cầu)
  const thematicTracks: Record<
    Exclude<ThptSportId, 'bong_chuyen'>,
    Record<
      ThptGradeLevel,
      {
        lawTopic: string;
        lawTech: string;
        c2Title: string;
        c2Tech: string;
        c2Err: string;
        c2Drills: string;
        c3Title: string;
        c3Tech: string;
        c3Err: string;
        c3Drills: string;
        c4Title: string;
        c4Tech: string;
        c4Err: string;
        c4Drills: string;
        c5Title: string;
        c5Tech: string;
        c5Err: string;
        c5Drills: string;
        c6Title: string;
        c6Tech: string;
        c6Err: string;
        c6Drills: string;
      }
    >
  > = {
    cau_long: {
      10: {
        lawTopic: 'Lịch sử phát triển môn Cầu lông và Luật thi đấu cơ bản (sân đơn/đôi, phát cầu, tính điểm 21)',
        lawTech: 'Nắm vững kích thước sân đơn – sân đôi, quy định chiều cao phát cầu dưới 1,15m, cách tính điểm 21 và đổi sân.',
        c2Title: 'Kỹ thuật di chuyển đơn bước và di chuyển nhiều bước (đa bước) trên sân cầu lông',
        c2Tech: 'Kết hợp bước đệm, bước lướt và bước chéo di chuyển nhanh tới 4 góc sân rồi thu ngay về vị trí trung tâm.',
        c2Err: 'Bước chân nặng nề, không khuỵu gối hoặc không quay về trung tâm sau khi đánh.',
        c2Drills: 'Di chuyển 4 góc – 6 điểm không cầu theo tín hiệu (3 tổ × 30 giây); tiếp sức di chuyển nhặt cầu.',
        c3Title: 'Kỹ thuật đánh cầu thấp thuận tay, thấp trái tay và phối hợp di chuyển tiến/ngang',
        c3Tech: 'Mở mặt vợt đúng góc, xoay cổ tay mềm mại đưa cầu sâu cuối sân hoặc trả sát lưới khi di chuyển tiến – ngang.',
        c3Err: 'Cầm vợt sai góc chữ V; đánh cầu trái tay không tì ngón cái lên cạnh rộng cán vợt.',
        c3Drills: 'Tung cầu 2 góc trước tập đánh cầu thấp thuận/trái tay (3 tổ × 10 quả); đánh cầu qua lại theo cặp.',
        c4Title: 'Kỹ thuật giao cầu (cao sâu thuận tay & thấp gần trái tay) và đánh cầu cao thuận tay (Phông cầu)',
        c4Tech: 'Đánh cầu cao thuận tay ở điểm cao nhất chếch trước trán, xoay hông – vai và gập cổ tay đưa cầu vòng cung sâu cuối sân.',
        c4Err: 'Tiếp xúc cầu quá thấp sau đầu; phát cầu trái tay đi quá cao qua lưới.',
        c4Drills: 'Phát cầu vào ô mục tiêu; phông cầu liên tục qua lưới theo cặp (15–20 nhịp).',
        c5Title: 'Kỹ thuật bỏ nhỏ sát lưới và cắt cầu (chặt cầu) thuận tay',
        c5Tech: 'Giả động tác phông cầu nhưng hãm nhẹ lực cổ tay miết mặt vợt cho cầu rơi sát lưới bên sân đối phương.',
        c5Err: 'Mặt vợt mở quá ngửa làm cầu đi bổng dễ bị đối phương chụp lưới.',
        c5Drills: 'Tập phông sâu kết hợp cắt cầu/bỏ nhỏ theo nhóm 3 người.',
        c6Title: 'Phối hợp kỹ thuật vào đấu tập đánh đơn và đánh đôi cơ bản',
        c6Tech: 'Vận dụng chuỗi giao cầu → phông sâu → bỏ nhỏ và phân công vị trí cơ bản trong đánh đôi.',
        c6Err: 'Đứng im quan sát sau khi đánh cầu; nhầm biên đơn và biên đôi.',
        c6Drills: 'Đấu tập đơn/đôi 15–21 điểm theo bảng tổ.',
      },
      11: {
        lawTopic: 'Vai trò môn Cầu lông với phát triển thể lực & Luật thi đấu đánh đôi, trọng tài',
        lawTech: 'Nắm vững luật giao cầu đánh đôi, phạm lỗi chạm lưới/vượt lưới, lỗi 2 chạm và cách điều hành bảng điểm.',
        c2Title: 'Kỹ thuật đánh cầu cao trái tay và lùi góc trái xử lí cầu bị động',
        c2Tech: 'Xoay lưng hướng lưới, đổi nhanh sang cầm vợt trái tay, khuỷu tay dẫn hướng bật cổ tay đưa cầu sâu qua sân đối phương.',
        c2Err: 'Không kịp đổi cách cầm vợt; đánh bằng cả cánh tay gây yếu lực.',
        c2Drills: 'Mô phỏng không cầu → tung cầu góc trái tập đánh cao trái tay (3 tổ × 10 quả).',
        c3Title: 'Kỹ thuật đập cầu thuận tay tại chỗ và đập cầu có bước di chuyển',
        c3Tech: 'Lùi nhanh chọn vị trí phía sau điểm rơi cầu, xoay hông – vai gập mạnh cổ tay hướng mặt vợt chúc xuống tạo cú đập uy lực.',
        c3Err: 'Tiếp xúc cầu quá sau đầu khiến cầu đi ngang hoặc bay ra ngoài biên cuối sân.',
        c3Drills: '1 bạn phông cầu – 1 bạn đập cầu vào mục tiêu; kết hợp phòng thủ đỡ đập.',
        c4Title: 'Kỹ thuật đỡ đập cầu thuận tay, trái tay và phản tạt cầu ngang (Drive)',
        c4Tech: 'Hạ thấp trọng tâm, cầm vợt lỏng sẵn sàng trước ngực, bật nhanh cổ tay trả cầu sâu cuối sân hoặc phản tạt ngang lưới.',
        c4Err: 'Vung vợt quá rộng khi đỡ đập dẫn đến chậm nhịp.',
        c4Drills: 'Tập đôi công – thủ luân phiên; phản tạt cầu ngang nhanh giữa sân (20 chạm).',
        c5Title: 'Chiến thuật đánh đơn cơ bản: Điều cầu 4 góc và chuyển công – thủ',
        c5Tech: 'Kết hợp phông sâu 2 góc cuối sân với bỏ nhỏ sát lưới để kéo giãn đối phương tạo khoảng trống dứt điểm.',
        c5Err: 'Đánh cầu liên tục vào giữa sân nơi đối phương đứng sẵn.',
        c5Drills: 'Bài tập chuỗi 4 góc sân; đấu tập đánh đơn áp dụng chiến thuật.',
        c6Title: 'Đấu tập đánh đơn – đánh đôi nâng cao & Tổ chức giải mini lớp 11',
        c6Tech: 'Vận dụng hoàn chỉnh hệ thống kỹ thuật Cầu lông lớp 11 và phân phối thể lực hợp lí.',
        c6Err: 'Thiếu kiên nhẫn điều cầu trong các pha giằng co dài.',
        c6Drills: 'Thi đấu vòng bảng cấp lớp theo luật 21 điểm.',
      },
      12: {
        lawTopic: 'Kế hoạch rèn luyện sức bền chuyên môn Cầu lông & Phương pháp tổ chức giải đấu',
        lawTech: 'Biết lập lịch tập thể lực bổ trợ (nhảy dây, bước di chuyển tốc độ) và tổ chức bốc thăm chia bảng thi đấu.',
        c2Title: 'Kỹ thuật bật nhảy đập cầu thuận tay và bật nhảy cắt cầu trên cao',
        c2Tech: 'Phối hợp bật nhảy hai chân, ưỡn thân hình cánh cung trên không, gập mạnh cổ tay đập cầu góc cắm sâu và tiếp đất mềm bằng hai mũi chân.',
        c2Err: 'Bật nhảy lệch thời điểm rơi của cầu; tiếp đất cứng gối dễ chấn thương.',
        c2Drills: 'Tập bật nhảy đập cầu 3 tổ × 6 quả; kết hợp đánh nối trên lưới.',
        c3Title: 'Kỹ thuật kéo lưới (ve lưới), bỏ nhỏ xoáy và chụp cầu trên lưới',
        c3Tech: 'Miết nhẹ mặt vợt tạo độ xoáy cho cầu lăn sát mép lưới; chủ động giơ vợt cao bắt bài chụp cầu lỏng của đối phương.',
        c3Err: 'Chạm vợt vào lưới khi chụp cầu; vung tay quá lớn khi kéo lưới.',
        c3Drills: 'Tập kéo lưới – chụp lưới theo cặp; thi đấu mini khu vực nửa sân trước.',
        c4Title: 'Chiến thuật đánh đôi chuyên sâu: Đội hình tấn công (trước – sau) & phòng thủ (song song)',
        c4Tech: 'Chuyển đổi linh hoạt từ đội hình song song khi phòng thủ sang đội hình trước – sau ngay khi có cơ hội tấn công.',
        c4Err: 'Hai đồng đội giẫm chân vị trí nhau ở giữa sân hoặc không bọc lót sau cú đập.',
        c4Drills: 'Tập xoay đội hình 2v2 theo tình huống cầu cao – cầu thấp.',
        c5Title: 'Chiến thuật đánh đơn nâng cao & Tâm lí thi đấu',
        c5Tech: 'Đọc điểm yếu đối thủ, thay đổi nhịp độ đánh nhanh – chậm và giữ bình tĩnh ở các điểm số quyết định.',
        c5Err: 'Mất bình tĩnh tự đánh hỏng liên tiếp ở cuối hiệp.',
        c5Drills: 'Đấu tập đơn/đôi tính 21 điểm (3 hiệp thắng 2).',
        c6Title: 'Giải đấu tổng kết Cầu lông THPT & Định hướng rèn luyện suốt đời',
        c6Tech: 'Tổng hợp toàn diện kỹ – chiến thuật Cầu lông phổ thông và vai trò trọng tài chính/biên.',
        c6Err: 'Thực hiện nghiêm túc giãn cơ vai, cổ tay và bắp chân sau thi đấu.',
        c6Drills: 'Chung kết giải Cầu lông cấp lớp 12 và tổng kết.',
      },
    },
    bong_da: {
      10: {
        lawTopic: 'Lịch sử phát triển môn Bóng đá và Luật thi đấu cơ bản (5 người, 7 người, 11 người)',
        lawTech: 'Nắm vững luật sân bãi, việt vị, phạt trực tiếp/gián tiếp, ném biên và tinh thần fair-play.',
        c2Title: 'Kỹ thuật di chuyển không bóng (chạy tăng tốc, dừng đột ngột, chuyển hướng) & cảm giác bóng',
        c2Tech: 'Hạ trọng tâm khi chuyển hướng, chạy zíc-zắc tách người kèm và làm quen khống chế bóng đa mặt chân.',
        c2Err: 'Chuyển hướng thân người quá cao dễ trượt ngã mất đà.',
        c2Drills: 'Chạy chuyển hướng hình chữ T/Z không bóng; tâng bóng luân phiên 2 chân.',
        c3Title: 'Kỹ thuật đá bóng bằng lòng bàn chân và mu trong bàn chân',
        c3Tech: 'Đặt chân trụ ngang bóng vững vàng, mở hông khóa cổ chân chuyền bóng chính xác bằng lòng và chuyền bổng/sút bằng mu trong.',
        c3Err: 'Chân trụ đặt quá sau bóng; cổ chân thả lỏng làm bóng đi yếu và lệch hướng.',
        c3Drills: 'Chuyền – đỡ theo cặp 10–15m; chuyền tam giác 1–2 chạm; sút mục tiêu bằng mu trong.',
        c4Title: 'Kỹ thuật dừng bóng lăn sệt, bóng nảy và dẫn bóng thẳng/đổi hướng',
        c4Tech: 'Thu chân êm theo chiều bóng đến bằng lòng/gầm/mu trong; dẫn bóng sát chân bằng mu giữa và ngoặt bóng bằng lòng/mu ngoài.',
        c4Err: 'Cứng bàn chân khi dừng bóng làm bóng nảy xa tầm kiểm soát.',
        c4Drills: 'Dẫn bóng qua 6 cọc tiêu tốc độ tăng dần; phối hợp chuyền – dừng – dẫn bóng.',
        c5Title: 'Kỹ thuật tranh cướp bóng hợp lệ và kỹ thuật thủ môn cơ bản',
        c5Tech: 'Hạ trọng tâm giữ khoảng cách kèm người, chọc bóng đúng thời điểm không phạm lỗi; thủ môn bắt bóng sệt/ngang ngực an toàn.',
        c5Err: 'Lao vào tranh bóng quá vội dễ bị qua người hoặc phạm lỗi va chạm.',
        c5Drills: 'Tập 1v1 bán chủ động; luân phiên tập bắt bóng cơ bản theo nhóm.',
        c6Title: 'Phối hợp nhóm 3–4 người và Đấu tập Bóng đá 5v5 / 7v7',
        c6Tech: 'Vận dụng chuyền – di chuyển tìm khoảng trống và giữ cự li đội hình hợp lí.',
        c6Err: 'Cả đội dồn cục theo bóng bỏ trống vị trí.',
        c6Drills: 'Đấu tập 5v5 / 7v7 áp dụng luật thi đấu.',
      },
      11: {
        lawTopic: 'Vai trò Bóng đá với sức khỏe & Luật việt vị, phạt đền, lỗi hành vi trên sân',
        lawTech: 'Phân tích chính xác tình huống việt vị, phạm lỗi trong vòng cấm và quy định thẻ phạt.',
        c2Title: 'Kỹ thuật dẫn bóng tốc độ cao kết hợp động tác giả qua người',
        c2Tech: 'Hạ thấp vai làm động tác giả đánh lừa trọng tâm hậu vệ rồi đẩy bóng nhanh sang hướng ngược lại bằng mu ngoài.',
        c2Err: 'Động tác giả quá chậm hoặc đẩy bóng quá xa chân.',
        c2Drills: 'Tập động tác giả qua cọc tiêu → đối kháng 1v1 trong ô 10m×15m.',
        c3Title: 'Kỹ thuật đá bóng bằng mu giữa và mu ngoài bàn chân',
        c3Tech: 'Khóa cổ chân duỗi mũi sút căng bằng mu giữa; xoay mũi chân vào trong thực hiện đường chuyền/sút xoáy bằng mu ngoài.',
        c3Err: 'Sút bằng mũi giày hoặc ngả thân sau làm bóng bay vọt xà.',
        c3Drills: 'Dẫn bóng + sút cầu môn bằng mu giữa; chuyền chuyển cánh bằng mu ngoài.',
        c4Title: 'Kỹ thuật dừng bóng bổng bằng đùi, ngực và mu giữa bàn chân',
        c4Tech: 'Phán đoán điểm rơi, thu đùi/ngực/mu bàn chân theo quỹ đạo rơi để hãm bóng nằm gọn trong 1 nhịp.',
        c4Err: 'Đón bóng bằng đầu gối hoặc gồng cứng ngực.',
        c4Drills: 'Tung bóng bổng theo cặp/nhóm 3 tập khống chế 1 chạm + chuyền ngay.',
        c5Title: 'Kỹ thuật đánh đầu bằng trán giữa, trán bên và chiến thuật cá nhân',
        c5Tech: 'Mở mắt quan sát bóng, ưỡn thân gập mạnh cổ – thân trên đánh đầu bằng trán giữa/bên; di chuyển không bóng tách kèm.',
        c5Err: 'Nhắm mắt hoặc để bóng rơi trúng đỉnh đầu.',
        c5Drills: 'Tập đánh đầu bóng mềm theo cặp và nhóm 3 người.',
        c6Title: 'Chiến thuật phối hợp nhóm (bật tường 1–2, chồng biên) & Đấu tập 7v7',
        c6Tech: 'Thực hiện nhuần nhuyễn phối hợp bật tường tam giác và chồng biên tạt cánh dứt điểm.',
        c6Err: 'Chuyền bóng xong đứng yên không di chuyển hỗ trợ.',
        c6Drills: 'Đấu tập 7v7 áp dụng bài phối hợp nhóm.',
      },
      12: {
        lawTopic: 'Phát triển thể lực chuyên môn Bóng đá & Tổ chức giải đấu, trọng tài sân 7/11',
        lawTech: 'Nắm vững phương pháp tập sức bền tốc độ đặc thù bóng đá và điều hành trận đấu công bằng.',
        c2Title: 'Hoàn thiện kỹ thuật đá bóng mu giữa/mu ngoài & sút phạt cố định',
        c2Tech: 'Điều chỉnh góc chạy đà và điểm chạm bóng để thực hiện cú sút căng chính xác hoặc sút phạt vòng cung qua hàng rào.',
        c2Err: 'Đặt chân trụ quá xa bóng khi sút phạt.',
        c2Drills: 'Sút cầu môn đa góc độ (3 tổ × 6 quả); thực hành đá phạt cố định.',
        c3Title: 'Phối hợp khống chế bóng tốc độ cao – qua người – dứt điểm',
        c3Tech: 'Nhận bóng đang di chuyển tốc độ, xử lí một chạm mở hướng thoát kèm rồi tung cú sút ngay nhịp 2.',
        c3Err: 'Mất quá nhiều nhịp chạm làm lỡ thời cơ dứt điểm.',
        c3Drills: 'Tổ hợp chuyền dài → khống chế mở góc → dẫn bóng dứt điểm.',
        c4Title: 'Chiến thuật tấn công trung lộ, tấn công biên và phản công nhanh',
        c4Tech: 'Chuyển trạng thái nhanh từ phòng ngự sang phản công 3v2, 4v3 bằng các đường chuyền dọc tuyến chính xác.',
        c4Err: 'Phản công rườm rà giữ bóng quá lâu.',
        c4Drills: 'Bài tập chuyển đổi trạng thái nửa sân và toàn sân.',
        c5Title: 'Chiến thuật phòng ngự khu vực, kèm người bọc lót và đá phạt góc',
        c5Tech: 'Giữ cự li khối đội hình phòng ngự (2–3–1 sân 7 hoặc 4–4–2 sân 11), bọc lót hợp lí khi đồng đội bị vượt qua.',
        c5Err: 'Đuổi theo bóng bỏ vị trí khu vực phụ trách.',
        c5Drills: 'Tập phòng ngự theo tuyến 6v6 / 7v7.',
        c6Title: 'Giải đấu Bóng đá cấp lớp 12 & Tổng kết môn GDTC THPT',
        c6Tech: 'Vận dụng tổng hợp kỹ – chiến thuật và tinh thần thể thao cao thượng.',
        c6Err: 'Tuyệt đối không vào bóng nguy hiểm, đảm bảo an toàn sức khỏe cuối cấp.',
        c6Drills: 'Giải đấu vòng bảng – chung kết cấp lớp và tổng kết.',
      },
    },
    bong_ro: {
      10: {
        lawTopic: 'Lịch sử phát triển môn Bóng rổ và Một số điều luật thi đấu cơ bản',
        lawTech: 'Nắm vững luật chạy bước, hai lần dẫn bóng, lỗi 3 giây, 8 giây, 24 giây và cách tính điểm 1–2–3 điểm.',
        c2Title: 'Kỹ thuật di chuyển không bóng: Tư thế chuẩn bị, trượt phòng thủ, dừng 1–2 nhịp và xoay trụ',
        c2Tech: 'Hạ thấp trọng tâm, trượt ngang không chéo chân, dừng 1–2 nhịp giữ vững chân trụ xoay bảo vệ bóng.',
        c2Err: 'Nhấc chân trụ trước khi nhồi bóng dẫn đến phạm luật chạy bước.',
        c2Drills: 'Di chuyển trượt ngang theo tín hiệu; chạy – bắt bóng – dừng 2 nhịp – xoay trụ.',
        c3Title: 'Kỹ thuật chuyền và bắt bóng hai tay trước ngực, đập đất và một tay trên vai',
        c3Tech: 'Bước chân tạo lực, đẩy bóng thẳng miết đầu ngón tay xoay úp cổ tay; bắt bóng vươn tay đón và thu êm về ngực.',
        c3Err: 'Đứng thẳng chân chuyền yếu lực; bắt bóng cứng ngón dễ chấn thương.',
        c3Drills: 'Chuyền – bắt theo cặp và di chuyển 2–3 làn dọc sân.',
        c4Title: 'Kỹ thuật dẫn bóng tại chỗ, di chuyển thẳng và đổi hướng trước mặt (Crossover)',
        c4Tech: 'Dùng đầu ngón tay điều khiển bóng ngang hông, mắt quan sát sân, hạ vai đẩy bóng chéo đổi tay dứt khoát.',
        c4Err: 'Vỗ bóng bằng lòng bàn tay; cúi đầu chỉ nhìn xuống bóng.',
        c4Drills: 'Dẫn bóng zíc-zắc qua 6 cọc tiêu; đổi tốc độ nhanh – chậm dọc sân.',
        c5Title: 'Kỹ thuật ném rổ một tay trên vai tại chỗ và hai bước lên rổ cơ bản',
        c5Tech: 'Khuỷu tay ném tạo góc 90° thẳng trục rổ, đạp chân vươn tay gập cổ tay tạo xoáy ngược; nhịp 2 bước bật cao đặt bảng.',
        c5Err: 'Phạm luật 3 bước khi lên rổ hoặc bật lao ngang thay vì bật lên cao.',
        c5Drills: 'Ném rổ 5 góc quanh hình thang; dẫn bóng hai bước lên rổ bên phải.',
        c6Title: 'Phối hợp kỹ thuật vào đấu tập 3v3 nửa sân và 5v5 cơ bản',
        c6Tech: 'Vận dụng chuyền – cắt rổ (Give & Go) và tranh bóng bật bảng (Rebound).',
        c6Err: 'Dẫn bóng quá nhiều không quan sát đồng đội trống trải.',
        c6Drills: 'Đấu tập 3v3 nửa sân áp dụng luật FIBA 3x3.',
      },
      11: {
        lawTopic: 'Vai trò Bóng rổ phát triển chiều cao – sức bật & Luật phát bóng biên, ném phạt',
        lawTech: 'Nắm vững quy định phát bóng biên 5 giây, đứng vị trí ném phạt và lỗi cá nhân/đồng đội.',
        c2Title: 'Kỹ thuật nhảy dừng bắt bóng, xoay chân trụ và bật nhảy ném rổ (Jump Shot)',
        c2Tech: 'Bật nhảy thẳng đứng giữ thăng bằng trên không, thả bóng tại điểm cao nhất với cổ tay mềm dẻo.',
        c2Err: 'Ném bóng khi thân người đã rơi xuống làm bóng đi yếu.',
        c2Drills: 'Chuyền – chạy đón bóng – nhảy dừng – bật nhảy ném rổ cự li 3–4m.',
        c3Title: 'Kỹ thuật hai bước lên rổ cả hai bên phải và trái',
        c3Tech: 'Linh hoạt sử dụng tay phải bên phải và tay trái bên trái để bảo vệ bóng khỏi người chắn.',
        c3Err: 'Bên trái vẫn cố lên bằng tay phải dẫn đến sai chân trụ và dễ bị block.',
        c3Drills: 'Lên rổ luân phiên hai cánh phải – trái (3 tổ × 6 lượt).',
        c4Title: 'Phối hợp động tác giả dẫn bóng (nhá ném / nhá bước) và đột phá lên rổ',
        c4Tech: 'Từ tư thế 3 mối đe dọa, thực hiện động tác giả buộc hậu vệ lệch trọng tâm rồi bứt tốc đột phá qua người.',
        c4Err: 'Động tác giả thiếu chân thực hoặc nhấc chân trụ phạm lỗi chạy bước.',
        c4Drills: 'Bài tập 1v1 nửa sân từ 3 vị trí đỉnh và hai cánh.',
        c5Title: 'Chiến thuật tấn công yểm trợ (Pick & Roll) và phòng thủ kèm người 1v1',
        c5Tech: 'Đặt tường chắn đứng vững hai chân hợp lệ, người cầm bóng dẫn sát vai đồng đội rồi chọn đột phá hoặc chuyền cắt rổ.',
        c5Err: 'Di chuyển thân người khi đang yểm trợ (lỗi tấn công).',
        c5Drills: 'Tập Pick & Roll 2v2, 3v3 nửa sân.',
        c6Title: 'Đấu tập 3v3 – 5v5 ứng dụng chiến thuật lớp 11',
        c6Tech: 'Phối hợp tấn công đồng đội và phòng thủ kèm người bọc lót chặt chẽ.',
        c6Err: 'Bỏ quên người cắt sau lưng khi mải nhìn bóng.',
        c6Drills: 'Giải đấu 3v3 / 5v5 theo bảng tổ.',
      },
      12: {
        lawTopic: 'Tổ chức giải đấu Bóng rổ học đường & Trọng tài bàn, trọng tài sân',
        lawTech: 'Nắm vững ký hiệu trọng tài bóng rổ, quản lí đồng hồ 24 giây và tổ chức thi đấu 5v5/3x3.',
        c2Title: 'Kỹ thuật đột phá bước thuận, đột phá bước chéo và dẫn bóng đổi tay sau lưng/qua chân',
        c2Tech: 'Che chắn bóng chắc chắn bằng vai ngoài khi đột phá tốc độ cao vượt qua hậu vệ kèm sát.',
        c2Err: 'Để bóng nảy quá cao dễ bị cướp hoặc vi phạm chạy bước.',
        c2Drills: 'Đột phá bước thuận – bước chéo qua cọc tiêu kết hợp nhảy ném/lên rổ.',
        c3Title: 'Nâng cao kỹ thuật nhảy ném cự li trung bình, ném 3 điểm và ném phạt',
        c3Tech: 'Ổn định nhịp thở, lực đạp chân và điểm rời bóng cao để tăng tỉ lệ thành công cự li xa.',
        c3Err: 'Thiếu lực chân phải đẩy bóng từ ngực làm lệch quỹ đạo.',
        c3Drills: 'Chuỗi ném rổ 5 điểm quanh vòng cung và thi ném phạt cuối buổi.',
        c4Title: 'Chiến thuật phản công nhanh (Fast Break 3v2, 2v1) và tranh bóng bật bảng Box-out',
        c4Tech: 'Xoay lưng chắn người (box-out) bắt rebound → chuyền phát động một tay trên vai → chạy 3 làn phản công nhanh.',
        c4Err: 'Chạy trùng làn với đồng đội cầm bóng.',
        c4Drills: 'Bài tập phản công 3v2 toàn sân liên hoàn.',
        c5Title: 'Chiến thuật phòng ngự khu vực (2–3 / 1–2–2) và phá phòng ngự khu vực',
        c5Tech: 'Di chuyển đồng bộ cả khối 5 người theo bóng trong phòng ngự 2–3; phá khu vực bằng chuyền nhanh và đột phá khe giữa.',
        c5Err: 'Đứng cố định một chỗ không dịch chuyển theo đường chuyền bóng.',
        c5Drills: 'Đấu tập 5v5 triển khai đội hình phòng ngự 2–3.',
        c6Title: 'Giải đấu Bóng rổ lớp 12 & Tổng kết môn GDTC THPT',
        c6Tech: 'Vận dụng toàn diện kỹ – chiến thuật Bóng rổ THPT và bản lĩnh thi đấu.',
        c6Err: 'Chú trọng an toàn cổ chân, gối khi bật nhảy tranh chấp.',
        c6Drills: 'Chung kết giải Bóng rổ lớp 12 và tổng kết.',
      },
    },
    da_cau: {
      10: {
        lawTopic: 'Lịch sử phát triển môn Đá cầu Việt Nam và Luật thi đấu cơ bản',
        lawTech: 'Nắm vững kích thước sân đá cầu, chiều cao lưới, luật phát cầu, quy định tối đa 3 chạm và tính điểm 21.',
        c2Title: 'Kỹ thuật tâng cầu bằng mu bàn chân, đùi và má trong bàn chân',
        c2Tech: 'Giữ cổ chân chắc, mặt bàn chân phẳng khi tâng mu/má trong và đùi song song mặt đất khi tâng đùi.',
        c2Err: 'Đứng cứng một chỗ không di chuyển bước nhỏ theo điểm rơi của cầu.',
        c2Drills: 'Tâng cầu cá nhân 30–50 quả; tâng vòng tròn nhóm 4 giữ cầu không rơi.',
        c3Title: 'Kỹ thuật chuyền cầu bằng mu bàn chân, má trong và ngực',
        c3Tech: 'Hãm cầu êm bước 1 bằng đùi/má trong/ngực rồi chuyền cầu vòng cung vừa tầm cho đồng đội.',
        c3Err: 'Chuyền cầu quá thấp hoặc quá sát lưới.',
        c3Drills: 'Chuyền cầu theo cặp cự li 4–5m; phối hợp nhóm 3 người.',
        c4Title: 'Kỹ thuật phát cầu thấp chân chính diện và nghiêng mình qua lưới',
        c4Tech: 'Thả cầu đúng tầm trước hông, vung chân mạnh tiếp xúc tâm đế cầu đưa cầu đi sâu vào ô sân đối phương.',
        c4Err: 'Thả cầu quá gần thân người hoặc dẫm vạch cuối sân khi phát.',
        c4Drills: 'Phát cầu vào 4 ô mục tiêu trên sân (3 tổ × 10 quả).',
        c5Title: 'Kỹ thuật đỡ phát cầu bước 1 và tổ chức chuyền hai qua lưới',
        c5Tech: 'Hạ trọng tâm chọn điểm rơi sớm, dùng má trong/đùi đưa cầu lên trung tâm gần lưới cho người chuyền hai.',
        c5Err: 'Đỡ cầu quá mạnh làm cầu bay thẳng sang sân đối phương mất quyền tấn công.',
        c5Drills: 'Tập chuỗi 3 chạm: Phát cầu → Đỡ bước 1 → Chuyền 2 → Đá qua lưới.',
        c6Title: 'Đấu tập Đá cầu đơn, đôi và đồng đội 3 người cơ bản',
        c6Tech: 'Vận dụng luật 3 chạm và phối hợp đồng đội cơ bản.',
        c6Err: 'Thiếu giao tiếp gọi cầu giữa các thành viên.',
        c6Drills: 'Đấu tập 2v2 / 3v3 tính 15 điểm theo tổ.',
      },
      11: {
        lawTopic: 'Vai trò Đá cầu phát triển sự dẻo dai – khéo léo & Luật thi đấu đồng đội 3 người',
        lawTech: 'Nắm vững vị trí giao cầu, đổi vị trí và lỗi chạm lưới, lỗi đá cầu bằng tay/cánh tay.',
        c2Title: 'Kỹ thuật phát cầu cao chân nghiêng mình (phát cầu tấn công)',
        c2Tech: 'Tung cầu ngang vai, xoay hông đá chân cao tiếp xúc tâm cầu giúp cầu bay căng, tốc độ lớn gây khó cho đối thủ.',
        c2Err: 'Khởi động ép dẻo hông chưa kỹ làm hạn chế độ cao chân đá.',
        c2Drills: 'Ép dẻo khớp hông → phát cầu cao chân vào hai góc cuối sân.',
        c3Title: 'Kỹ thuật đá cầu tấn công bằng mu bàn chân (đá bổ/móc) và má trong (đá quét)',
        c3Tech: 'Nâng cao gối ngang mép lưới, vung nhanh cẳng chân gập mu/má trong đưa cầu cắm sâu sang sân đối phương.',
        c3Err: 'Chân trụ không vững làm ngã người ra sau khi đá cao.',
        c3Drills: 'Tập đá cầu treo/cầu tung sát lưới (3 tổ × 8 quả).',
        c4Title: 'Kỹ thuật phòng thủ đỡ cầu tấn công và chắn cầu trên lưới',
        c4Tech: 'Bật nhảy/nâng chân thẳng hợp lệ sát lưới chắn hướng đá chính; hai đồng đội sau hạ trọng tâm bọc lót.',
        c4Err: 'Đưa chân chạm lưới hoặc vượt sang không gian sân đối phương.',
        c4Drills: 'Tập tình huống công – chắn – bọc lót theo nhóm 4–6 HS.',
        c5Title: 'Chiến thuật phối hợp 3 chạm tấn công biên và giữa lưới',
        c5Tech: 'Chuyền hai biến hóa tầm cầu cho chủ công tấn công góc chéo hoặc đẩy cầu sâu cuối sân.',
        c5Err: 'Chuyền hai quá sát mép lưới gây khó cho người tấn công.',
        c5Drills: 'Phối hợp nhóm 3 người đánh bài tấn công trên lưới.',
        c6Title: 'Đấu tập Đá cầu đồng đội 3 người & Giải giao hữu lớp 11',
        c6Tech: 'Áp dụng đội hình tam giác công – thủ linh hoạt trong thi đấu.',
        c6Err: 'Mất tập trung sau khi ghi điểm dẫn đến lỗi phát cầu.',
        c6Drills: 'Thi đấu vòng bảng 3v3 tính 21 điểm.',
      },
      12: {
        lawTopic: 'Phát triển độ dẻo, sức bật chuyên môn Đá cầu & Phương pháp trọng tài',
        lawTech: 'Thành thạo điều hành trận đấu Đá cầu theo luật hiện hành và xây dựng bài tập ép dẻo an toàn.',
        c2Title: 'Kỹ thuật nhảy đá tấn công mu bàn chân trên cao (Jump Spike)',
        c2Tech: 'Phối hợp bước đà bật nhảy một chân/hai chân, xoay thân trên không đá gập cầu cắm mạnh từ trên mép lưới.',
        c2Err: 'Bật nhảy quá sát lưới hoặc tiếp đất không vững cổ chân.',
        c2Drills: 'Ép dẻo sâu → tập nhảy đá tấn công với bóng/cầu treo và chuyền hai thực tế.',
        c3Title: 'Kỹ thuật cứu cầu xa (xoạc cứu cầu) và phản công chuyển trạng thái',
        c3Tech: 'Rướn nhanh chân dùng mũi/mu bàn chân hất cầu bổng trở lại trung tâm sân để đồng đội tổ chức tấn công lại.',
        c3Err: 'Xoạc cứu cầu khi chưa khởi động kỹ cơ gân kheo.',
        c3Drills: 'Bài tập phòng thủ cứu cầu góc xa + chuyền hai phản công.',
        c4Title: 'Chiến thuật phát cầu đa dạng kết hợp chắn cầu đôi trên lưới',
        c4Tech: 'Phát cầu ngắn – dài – chéo góc phá bước 1 đối phương, chủ động đón lõng chắn cầu trên lưới.',
        c4Err: 'Phát cầu quá sát mép lưới dễ hỏng mất điểm trực tiếp.',
        c4Drills: 'Tập phát cầu chiến thuật + chắn lưới theo đội 3 người.',
        c5Title: 'Chiến thuật thi đấu đơn và đồng đội 3 người nâng cao',
        c5Tech: 'Điều cầu bền bỉ kết hợp tung đòn dứt điểm dứt khoát và kiểm soát tâm lí thi đấu.',
        c5Err: 'Phân phối sức chưa đều trong trận đấu 3 hiệp.',
        c5Drills: 'Đấu tập 1v1 và 3v3 theo chuẩn 21 điểm.',
        c6Title: 'Giải đấu Đá cầu lớp 12 & Tổng kết môn GDTC THPT',
        c6Tech: 'Phát huy nét đẹp môn thể thao thế mạnh Việt Nam và duy trì tập luyện suốt đời.',
        c6Err: 'Thả lỏng cơ đùi, hông và cổ chân kỹ lưỡng sau thi đấu.',
        c6Drills: 'Chung kết giải Đá cầu lớp 12 và tổng kết.',
      },
    },
  };

  const tr = thematicTracks[sport][grade];
  return [
    {
      topic: `CHỦ ĐỀ 1: NHỮNG VẤN ĐỀ CHUNG & LUẬT THI ĐẤU ${sportMeta.name.toUpperCase()}`,
      title: tr.lawTopic,
      periods: 2,
      kindPattern: ['theory', 'theory'],
      tech: tr.lawTech,
      err: 'Nhầm lẫn quy định sân bãi, cách tính điểm và các lỗi kỹ thuật cơ bản trong thi đấu.',
      drills: 'Thảo luận nhóm xử lí tình huống luật thi đấu và thực hành ký hiệu trọng tài cơ bản.',
    },
    {
      topic: `CHỦ ĐỀ 2: KỸ THUẬT NỀN TẢNG ${sportMeta.name.toUpperCase()} LỚP ${grade}`,
      title: tr.c2Title,
      periods: 10,
      kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'practice', 'review', 'review'],
      tech: tr.c2Tech,
      err: tr.c2Err,
      drills: tr.c2Drills,
    },
    {
      topic: 'KIỂM TRA GIỮA HỌC KÌ I',
      title: `Ôn tập & Kiểm tra giữa Học kì I (${sportMeta.name} lớp ${grade})`,
      periods: 4,
      kindPattern: ['review', 'review', 'assessment', 'assessment'],
      tech: `Đánh giá thực hành chuẩn kỹ thuật Chủ đề 2 (${tr.c2Title}).`,
      err: 'Khởi động kỹ các khớp chuyên môn trước khi vào lượt kiểm tra.',
      drills: 'Ôn theo nhóm và kiểm tra thực hành theo danh sách lớp.',
    },
    {
      topic: `CHỦ ĐỀ 3: KỸ THUẬT TRỌNG TÂM ${sportMeta.name.toUpperCase()} LỚP ${grade}`,
      title: tr.c3Title,
      periods: 10,
      kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'practice', 'review', 'review'],
      tech: tr.c3Tech,
      err: tr.c3Err,
      drills: tr.c3Drills,
    },
    {
      topic: 'KIỂM TRA CUỐI HỌC KÌ I',
      title: `Ôn tập & Kiểm tra cuối Học kì I (${sportMeta.name} lớp ${grade}) & Sơ kết HK1`,
      periods: 8,
      kindPattern: ['review', 'review', 'practice', 'practice', 'assessment', 'assessment', 'practice', 'review'],
      tech: `Đánh giá tổng hợp kỹ thuật Học kì I môn ${sportMeta.name} lớp ${grade}.`,
      err: 'Giữ tâm lí ổn định, khởi động đầy đủ và tuân thủ quy định an toàn.',
      drills: 'Kiểm tra thực hành theo tổ/cặp, đấu tập nhẹ và sơ kết Học kì I.',
    },
    // HK2 (34 periods)
    {
      topic: `CHỦ ĐỀ 4: KỸ THUẬT PHỐI HỢP ${sportMeta.name.toUpperCase()} LỚP ${grade}`,
      title: tr.c4Title,
      periods: 10,
      kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'practice', 'review', 'review'],
      tech: tr.c4Tech,
      err: tr.c4Err,
      drills: tr.c4Drills,
    },
    {
      topic: 'KIỂM TRA GIỮA HỌC KÌ II',
      title: `Ôn tập & Kiểm tra giữa Học kì II (${sportMeta.name} lớp ${grade})`,
      periods: 4,
      kindPattern: ['review', 'review', 'assessment', 'assessment'],
      tech: `Đánh giá kỹ thuật phối hợp Chủ đề 4 (${tr.c4Title}).`,
      err: 'Khởi động kỹ toàn thân trước khi kiểm tra.',
      drills: 'Kiểm tra thực hành theo danh sách lớp.',
    },
    {
      topic: `CHỦ ĐỀ 5: CHIẾN THUẬT THI ĐẤU ${sportMeta.name.toUpperCase()} LỚP ${grade}`,
      title: tr.c5Title,
      periods: 8,
      kindPattern: ['new', 'new', 'practice', 'practice', 'practice', 'practice', 'practice', 'review'],
      tech: tr.c5Tech,
      err: tr.c5Err,
      drills: tr.c5Drills,
    },
    {
      topic: `CHỦ ĐỀ 6: VẬN DỤNG THI ĐẤU, KIỂM TRA CUỐI NĂM & RLTT LỚP ${grade}`,
      title: tr.c6Title,
      periods: 12,
      kindPattern: [
        'practice', 'practice', 'practice', 'review',
        'assessment', 'assessment', 'assessment', 'assessment',
        'assessment', 'practice', 'review', 'theory',
      ],
      tech: tr.c6Tech,
      err: tr.c6Err,
      drills: tr.c6Drills,
    },
  ];
}

/**
 * Generates exact 70-period (35-week) PPCT for THPT Grade (10, 11, 12) and selected Sport.
 */
export function getThptPpctCatalog(
  grade: ThptGradeLevel,
  sport: ThptSportId = 'bong_chuyen'
): ThptPpctItem[] {
  const sportMeta = getThptSportMeta(sport);
  const units = [...getCommonKnowledgeUnits(grade), ...getSportCurriculumUnits(grade, sport)];
  const items: ThptPpctItem[] = [];

  units.forEach((unit) => {
    for (let i = 0; i < unit.periods; i++) {
      const period = items.length + 1;
      if (period > 70) break;
      const week = Math.ceil(period / 2);
      const semester: 1 | 2 = week <= 18 ? 1 : 2;
      const kind = unit.kindPattern[i] || (i === 0 ? 'new' : 'practice');

      const suffix =
        unit.periods > 1
          ? kind === 'assessment'
            ? ` (Kiểm tra – Tiết ${i + 1}/${unit.periods})`
            : kind === 'review' && unit.periods >= 8 && i === unit.periods - 1
            ? ` (Tổng kết – Tiết ${i + 1}/${unit.periods})`
            : ` (Tiết ${i + 1}/${unit.periods})`
          : '';

      const defaultIntegration =
        unit.integration ||
        (period % 4 === 1
          ? 'Tích hợp GDQPAN: Tác phong khẩn trương, ý thức tổ chức kỷ luật và tinh thần đồng đội.'
          : period % 4 === 2
          ? 'Tích hợp NLS: Xem video/tranh mô phỏng kỹ – chiến thuật để tự phân tích và điều chỉnh động tác.'
          : period % 4 === 3
          ? 'Tích hợp KNS: Hợp tác nhóm, tôn trọng trọng tài, kiểm soát cảm xúc và phòng tránh chấn thương.'
          : 'Tích hợp BVMT & An toàn: Giữ vệ sinh sân bãi, bảo quản dụng cụ chung và đảm bảo an toàn tập luyện.');

      items.push({
        grade,
        sport,
        week,
        period,
        semester,
        topic: unit.topic,
        lessonTitle: `${unit.title}${suffix}`,
        lessonKind: kind,
        equipment: kind === 'theory' ? `SGK ${sportMeta.bookTitlePrefix} ${grade} (KNTT), máy chiếu/tranh ảnh, phiếu học tập` : sportMeta.equipment,
        integrationNotes: defaultIntegration,
        techniqueFocus: unit.tech,
        commonErrors: unit.err,
        practiceDrills: unit.drills,
      });
    }
  });

  // Pad to exact 70 if any rounding shortfall
  while (items.length < 70) {
    const period = items.length + 1;
    const week = Math.ceil(period / 2);
    items.push({
      grade,
      sport,
      week,
      period,
      semester: 2,
      topic: 'TỔNG KẾT NĂM HỌC & ĐỊNH HƯỚNG TỰ RÈN LUYỆN',
      lessonTitle: `Tổng kết môn GDTC (${sportMeta.name}) lớp ${grade} & hướng dẫn rèn luyện hè`,
      lessonKind: 'review',
      equipment: sportMeta.equipment,
      integrationNotes: 'Tích hợp KNS: Xây dựng kế hoạch tự rèn luyện thể lực và phòng chống tai nạn thương tích dịp hè.',
      techniqueFocus: 'Đánh giá kết quả rèn luyện năm học và duy trì thói quen vận động hằng ngày.',
      commonErrors: 'Lưu ý khởi động và hồi tĩnh khi tự tập luyện.',
      practiceDrills: 'Giao lưu thể thao nhẹ nhàng và tổng kết cuối năm.',
    });
  }

  return items.slice(0, 70);
}

export function getThptPpctItem(
  grade: ThptGradeLevel,
  period: number,
  sport: ThptSportId = 'bong_chuyen'
): ThptPpctItem {
  const catalog = getThptPpctCatalog(grade, sport);
  const idx = Math.max(1, Math.min(70, Math.round(period))) - 1;
  return catalog[idx];
}

export function getThptWeekPpctItems(
  grade: ThptGradeLevel,
  week: number,
  sport: ThptSportId = 'bong_chuyen'
): [ThptPpctItem, ThptPpctItem] {
  const safeWeek = Math.max(1, Math.min(35, Math.round(week)));
  const p1 = (safeWeek - 1) * 2 + 1;
  return [getThptPpctItem(grade, p1, sport), getThptPpctItem(grade, p1 + 1, sport)];
}

export function getDefaultThptWeeklySchedule(
  week: number,
  selectedGrades: ThptGradeLevel[] = [10, 11, 12],
  sport: ThptSportId = 'bong_chuyen'
): ThptWeeklyScheduleRow[] {
  const safeWeek = Math.max(1, Math.min(35, Math.round(week)));
  const grades =
    selectedGrades.length > 0
      ? [...selectedGrades].sort((a, b) => a - b)
      : ([10, 11, 12] as ThptGradeLevel[]);

  const slotsByGrade: Record<
    ThptGradeLevel,
    Array<{ day: string; slotPeriod: number; className: string; isSecond: boolean }>
  > = {
    10: [
      { day: 'Thứ 2 – Sáng', slotPeriod: 1, className: '10A1', isSecond: false },
      { day: 'Thứ 2 – Sáng', slotPeriod: 2, className: '10A2', isSecond: false },
      { day: 'Thứ 4 – Sáng', slotPeriod: 1, className: '10A1', isSecond: true },
      { day: 'Thứ 4 – Sáng', slotPeriod: 2, className: '10A2', isSecond: true },
    ],
    11: [
      { day: 'Thứ 3 – Sáng', slotPeriod: 1, className: '11A1', isSecond: false },
      { day: 'Thứ 3 – Sáng', slotPeriod: 2, className: '11A2', isSecond: false },
      { day: 'Thứ 5 – Sáng', slotPeriod: 1, className: '11A1', isSecond: true },
      { day: 'Thứ 5 – Sáng', slotPeriod: 2, className: '11A2', isSecond: true },
    ],
    12: [
      { day: 'Thứ 4 – Sáng', slotPeriod: 3, className: '12A1', isSecond: false },
      { day: 'Thứ 4 – Sáng', slotPeriod: 4, className: '12A2', isSecond: false },
      { day: 'Thứ 6 – Sáng', slotPeriod: 1, className: '12A1', isSecond: true },
      { day: 'Thứ 6 – Sáng', slotPeriod: 2, className: '12A2', isSecond: true },
    ],
  };

  const rows: ThptWeeklyScheduleRow[] = [];
  grades.forEach((g) => {
    const [it1, it2] = getThptWeekPpctItems(g, safeWeek, sport);
    slotsByGrade[g].forEach((slot, idx) => {
      const ref = slot.isSecond ? it2 : it1;
      rows.push({
        id: `thpt_w${safeWeek}_g${g}_${idx + 1}`,
        dayOfWeek: slot.day,
        period: slot.slotPeriod,
        className: slot.className,
        grade: g,
        lessonTitle: ref.lessonTitle,
        ppct: ref.period,
        integrationNotes: ref.integrationNotes,
        equipment: ref.equipment,
      });
    });
  });

  const dayRank = (d: string) => {
    const m = d.match(/thứ\s*(\d)/i);
    const base = m ? parseInt(m[1], 10) * 10 : 90;
    return base + (/chiều/i.test(d) ? 5 : 0);
  };

  return rows.sort((a, b) => dayRank(a.dayOfWeek) - dayRank(b.dayOfWeek) || a.period - b.period);
}

export function parseUploadedThptWeeklyPlan(
  rawContent: string,
  fallbackWeek: number = 9,
  sport: ThptSportId = 'bong_chuyen'
): {
  week: number;
  dateRange?: string;
  rows: ThptWeeklyScheduleRow[];
} {
  let detectedWeek = fallbackWeek;
  let detectedDateRange: string | undefined;

  const weekMatch = rawContent.match(/tuần\s*(\d{1,2})/i);
  if (weekMatch) {
    const w = parseInt(weekMatch[1], 10);
    if (w >= 1 && w <= 35) detectedWeek = w;
  }
  const dateMatch = rawContent.match(/(từ ngày[^\n\)]+)/i);
  if (dateMatch) detectedDateRange = dateMatch[1].trim();

  const detectGrade = (classText: string, fallback: ThptGradeLevel = 10): ThptGradeLevel => {
    const m = classText.match(/\b(10|11|12)\b|\b(10|11|12)[A-Za-zÀ-ỹ\/\-0-9]/);
    const val = m ? parseInt(m[1] || m[2], 10) : fallback;
    if (val === 10 || val === 11 || val === 12) return val;
    return fallback;
  };

  const rows: ThptWeeklyScheduleRow[] = [];

  if (rawContent.includes('<table') && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(rawContent, 'text/html');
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
      const className = tds[offset + 1] || '10A1';
      const grade = detectGrade(className);
      const ppctFallback = (detectedWeek - 1) * 2 + 1;
      const ppct = parseInt(tds[offset + 3] || String(ppctFallback), 10) || ppctFallback;
      const ref = getThptPpctItem(grade, ppct, sport);

      rows.push({
        id: `thpt_imp_${Date.now()}_${idx}`,
        dayOfWeek: currentDay,
        period,
        className,
        grade,
        lessonTitle: tds[offset + 2] || ref.lessonTitle,
        ppct,
        integrationNotes: tds[offset + 4] || ref.integrationNotes,
        equipment: tds[offset + 5] || ref.equipment,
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
      const parts = line
        .split(sep)
        .map((p) => p.trim())
        .filter((_, i, arr) => !(sep === '|' && (i === 0 || i === arr.length - 1) && arr[i] === ''));
      if (parts.length < 3) return;

      let offset = 0;
      if (/thứ\s*[2-7]/i.test(parts[0])) {
        currentDay = parts[0];
        offset = 1;
      }
      const period = parseInt(parts[offset] || '1', 10) || 1;
      const className = parts[offset + 1] || '10A1';
      const grade = detectGrade(className);
      const ppctFallback = (detectedWeek - 1) * 2 + 1;
      const ppct = parseInt(parts[offset + 3] || String(ppctFallback), 10) || ppctFallback;
      const ref = getThptPpctItem(grade, ppct, sport);

      rows.push({
        id: `thpt_txt_${Date.now()}_${idx}`,
        dayOfWeek: currentDay,
        period,
        className,
        grade,
        lessonTitle: parts[offset + 2] || ref.lessonTitle,
        ppct,
        integrationNotes: parts[offset + 4] || ref.integrationNotes,
        equipment: parts[offset + 5] || ref.equipment,
      });
    });
  }

  return {
    week: detectedWeek,
    dateRange: detectedDateRange,
    rows: rows.length > 0 ? rows : getDefaultThptWeeklySchedule(detectedWeek, [10, 11, 12], sport),
  };
}

export interface GenerateThptLessonOptions {
  sport?: ThptSportId;
  settings?: Partial<SchoolSettings>;
  customDateRange?: string;
  customApprovalDate?: string;
  overrideTitle?: string;
  overrideIntegration?: string;
  overrideEquipment?: string;
  classList?: string;
}

export function generateThptLessonPlan5512(
  grade: ThptGradeLevel,
  week: number,
  period: number,
  options: GenerateThptLessonOptions = {}
): ThptLessonPlan5512 {
  const sport = options.sport || 'bong_chuyen';
  const sportMeta = getThptSportMeta(sport);
  const item = getThptPpctItem(grade, period, sport);
  const resolvedDates = getResolvedDatesForWeek(week);
  const dateRange = (options.customDateRange || '').trim() || resolvedDates.dateRange;
  const approvalDate = stripLocationFromApprovalDate(
    options.customApprovalDate || resolvedDates.approvalDate
  );

  const rawSchoolName = (options.settings?.schoolName || 'TRƯỜNG THPT ...').trim();
  const schoolName = /tiểu học|thcs/i.test(rawSchoolName)
    ? rawSchoolName.replace(/tiểu học|thcs/gi, 'THPT')
    : rawSchoolName;
  const teacherName = (options.settings?.teacherName || 'Giáo viên GDTC').trim();
  const title = (options.overrideTitle || item.lessonTitle).trim();
  const integrationText = (options.overrideIntegration || item.integrationNotes).trim();
  const equipmentText = (options.overrideEquipment || item.equipment).trim();
  const classList = options.classList || `${grade}A1, ${grade}A2`;

  const isNewSkill = item.lessonKind === 'new';
  const isTheory = item.lessonKind === 'theory';
  const isAssessment = item.lessonKind === 'assessment';

  const act1: ThptActivity5512 = {
    id: 'act_1',
    code: 'HĐ1',
    title: 'Hoạt động 1: Mở đầu (Khởi động)',
    durationLabel: isTheory ? '5 phút' : '6–8 phút',
    goal: isTheory
      ? 'Kích hoạt kiến thức nền, tạo hứng thú và dẫn dắt học sinh THPT vào trọng tâm bài học.'
      : 'Ổn định tổ chức lớp, kiểm tra sĩ số – sức khỏe, làm nóng hệ vận động – tim mạch và phòng ngừa chấn thương chuyên môn.',
    content: isTheory
      ? `1. Ổn định lớp, điểm danh, nêu mục tiêu bài học.\n2. Khởi động tư duy: Đặt câu hỏi thảo luận nhanh liên quan trực tiếp đến thực tiễn tập luyện môn ${sportMeta.name} và sức khỏe học đường.`
      : `1. Nhận lớp: Cán sự tập hợp lớp báo cáo sĩ số; GV kiểm tra trang phục, tình hình sức khỏe và phổ biến mục tiêu, yêu cầu giờ học.\n2. Khởi động chung: Chạy chậm 1–2 vòng sân, xoay kỹ toàn bộ các khớp, ép dọc – ép ngang.\n3. ${sportMeta.warmupSpecial}`,
    lvd: isTheory ? '5 phút' : '6–8 phút (mỗi động tác 2×8 nhịp)',
    product: isTheory
      ? 'HS chia sẻ được hiểu biết thực tiễn và xác định rõ nhiệm vụ học tập.'
      : 'HS hoàn thành đầy đủ khởi động chung & chuyên môn, trạng thái cơ thể sẵn sàng tiếp nhận lượng vận động chính.',
    step1Transfer: isTheory
      ? 'GV nêu tình huống thực tiễn gắn với rèn luyện thể chất tuổi THPT.'
      : 'GV nhận lớp, giao cán sự điều khiển khởi động chung và GV hướng dẫn khởi động chuyên môn.',
    step2Execute: isTheory
      ? 'HS trao đổi nhanh theo cặp và xung phong phát biểu.'
      : 'HS dàn đội hình cự li rộng 1 sải tay, thực hiện nghiêm túc, đúng biên độ động tác.',
    step3Report: isTheory
      ? '2–3 HS nêu quan điểm cá nhân; các bạn bổ sung.'
      : 'Cán sự báo cáo tình hình tổ; HS có vấn đề sức khỏe chủ động báo GV điều chỉnh lượng vận động.',
    step4Conclude: isTheory
      ? 'GV tổng hợp ý kiến, kết nối trực tiếp vào nội dung bài học.'
      : 'GV nhận xét tinh thần khởi động, quán triệt quy tắc an toàn và chuyển sang Hoạt động 2.',
    formationNote: isTheory
      ? 'Lớp học bố trí theo 4 nhóm thảo luận.'
      : 'Đội hình 4 hàng ngang so le giãn cách 1 sải tay; GV đứng chính diện quan sát toàn lớp.',
  };

  const act2: ThptActivity5512 = isTheory
    ? {
        id: 'act_2',
        code: 'HĐ2',
        title: 'Hoạt động 2: Hình thành kiến thức mới',
        durationLabel: '18 phút',
        goal: `HS phân tích và nắm vững nội dung cốt lõi của bài "${title}", biết áp dụng khoa học vào thực tế tập luyện môn ${sportMeta.name}.`,
        content: `1. Kiến thức cốt lõi: ${item.techniqueFocus}\n2. Sai lầm phổ biến cần tránh: ${item.commonErrors}\n3. Liên hệ tích hợp: ${integrationText}`,
        lvd: '18 phút (nghiên cứu nhóm 8 phút, báo cáo & chuẩn hóa 10 phút)',
        product: `Sản phẩm nhóm / phiếu học tập hoàn chỉnh về "${title}" dành cho học sinh lớp ${grade}.`,
        step1Transfer: 'GV chia 4 nhóm, giao phiếu nhiệm vụ phân tích tài liệu SGK KNTT và tình huống thực tiễn.',
        step2Execute: 'Các nhóm thảo luận, thống nhất phương án và ghi kết quả lên bảng phụ.',
        step3Report: 'Đại diện nhóm trình bày; các nhóm khác đặt câu hỏi phản biện.',
        step4Conclude: 'GV chuẩn hóa kiến thức khoa học, chốt nguyên tắc vận dụng an toàn và hiệu quả.',
        formationNote: '4 nhóm học tập quay mặt vào nhau; trình bày trước lớp.',
      }
    : isNewSkill
    ? {
        id: 'act_2',
        code: 'HĐ2',
        title: 'Hoạt động 2: Hình thành kiến thức mới (Phân tích & Học kỹ thuật mới)',
        durationLabel: '10–12 phút',
        goal: `HS nắm vững cơ chế kỹ thuật (TTCB – diễn biến – kết thúc) của "${title}" và bước đầu thực hiện đúng cấu trúc động tác.`,
        content: `1. Phân tích & thị phạm kỹ thuật mới:\n- Trọng tâm kỹ thuật: ${item.techniqueFocus}\n2. Sai lầm thường gặp & cách phòng tránh:\n- ${item.commonErrors}\n3. Tập mô phỏng chậm không dụng cụ / có dụng cụ dưới sự điều khiển của GV.`,
        lvd: '10–12 phút (Thị phạm chuẩn 2–3 lần; tập thử 3–4 lượt chậm)',
        product: 'HS mô tả chuẩn trình tự kỹ thuật và thực hiện được động tác ở tốc độ chậm – trung bình đúng biên độ.',
        step1Transfer: 'GV phân tích ngắn gọn cơ sở cơ sinh học động tác kết hợp thị phạm mẫu (1 lần hoàn chỉnh, 1 lần chậm phân tách giai đoạn) và chỉ rõ tiêu chí đúng/sai.',
        step2Execute: 'HS quan sát, tự tập mô phỏng tại chỗ và làm quen với dụng cụ ở tốc độ chậm theo nhịp điều khiển của GV.',
        step3Report: 'Mời 2 HS đại diện lên thực hiện mẫu; cả lớp quan sát, nhận xét theo tiêu chí kỹ thuật.',
        step4Conclude: 'GV chỉnh sửa trực tiếp các lỗi phổ biến ngay tại chỗ, nhấn mạnh điểm mấu chốt trước khi phân nhóm luyện tập.',
        formationNote: 'Đội hình chữ U hoặc 4 hàng ngang (2 hàng trước ngồi) đảm bảo 100% HS quan sát rõ kỹ thuật thị phạm.',
      }
    : {
        id: 'act_2',
        code: 'HĐ2',
        title: isAssessment
          ? 'Hoạt động 2: Phổ biến quy chế, thang tiêu chí đánh giá & tập thử'
          : 'Hoạt động 2: Củng cố nhanh kỹ thuật trọng tâm & nhận diện lỗi sai',
        durationLabel: isAssessment ? '5 phút' : '6–7 phút',
        goal: isAssessment
          ? 'HS nắm rõ yêu cầu, tiêu chí đánh giá (Đạt / Chưa đạt), thứ tự thực hiện và quy định an toàn sân bãi.'
          : 'Tái hiện ngắn gọn yêu cầu kỹ thuật (không giảng lại dài dòng), tập trung chẩn đoán lỗi sai cần khắc phục và mục tiêu nâng cao trong tiết.',
        content: isAssessment
          ? `1. Tiêu chí kiểm tra: ${item.techniqueFocus}\n2. Lưu ý quy định & an toàn: ${item.commonErrors}`
          : `1. Nhắc nhanh điểm mấu chốt kỹ thuật: ${item.techniqueFocus}\n2. Lỗi sai trọng tâm cần sửa trong buổi tập: ${item.commonErrors}`,
        lvd: isAssessment ? '5 phút (1–2 lượt làm quen dụng cụ)' : '6–7 phút (2 lượt ôn cảm giác)',
        product: isAssessment
          ? 'HS nắm vững quy trình đánh giá và ổn định tâm lí trước lượt kiểm tra.'
          : 'HS tự nhận diện điểm yếu kỹ thuật của bản thân để ưu tiên sửa trong Hoạt động 3.',
        step1Transfer: isAssessment
          ? 'GV phổ biến tiêu chí, cách ghi nhận kết quả và phân chia khu vực chờ an toàn.'
          : 'GV hỏi nhanh trọng tâm động tác, gọi 1–2 HS thực hiện mẫu ôn lại nhịp kỹ thuật.',
        step2Execute: 'HS thực hiện nhanh 1–2 lượt làm quen cảm giác bóng/cầu và vạch sân.',
        step3Report: 'HS trao đổi nhanh những vướng mắc kỹ thuật còn gặp từ tiết trước.',
        step4Conclude: 'GV chốt hướng sửa lỗi phân hóa theo trình độ và chuyển nhanh sang Hoạt động 3.',
        formationNote: 'Đội hình tập trung 4 hàng ngang / chữ U tại sân tập.',
      };

  const act3: ThptActivity5512 = {
    id: 'act_3',
    code: 'HĐ3',
    title: isAssessment
      ? 'Hoạt động 3: Tổ chức kiểm tra đánh giá thực hành'
      : isTheory
      ? 'Hoạt động 3: Luyện tập vận dụng xử lí tình huống'
      : 'Hoạt động 3: Luyện tập (Cá nhân – Cặp đôi – Nhóm/Trạm – Đấu tập ứng dụng)',
    durationLabel: isAssessment ? '26–28 phút' : isTheory ? '14 phút' : isNewSkill ? '18–20 phút' : '23–25 phút',
    goal: isAssessment
      ? `Đánh giá khách quan năng lực thực hành của học sinh lớp ${grade} đối với "${title}", phát huy tinh thần tự giác và trung thực.`
      : isTheory
      ? 'HS vận dụng kiến thức lý thuyết giải quyết bài tập tình huống thực tế của lứa tuổi THPT.'
      : `HS nâng cao độ ổn định và hiệu quả thực hiện "${title}", phát triển thể lực chuyên môn và khả năng phối hợp nhóm trong đấu tập.`,
    content: isAssessment
      ? `1. Tổ chức đánh giá: ${item.practiceDrills}\n2. Nhóm chờ tự tập bổ trợ nhẹ tại khu vực an toàn; nhóm hoàn thành hỗ trợ nhặt dụng cụ và cổ vũ văn minh.\n3. Lồng ghép: ${integrationText}`
      : isTheory
      ? `1. Thực hành tình huống: ${item.practiceDrills}\n2. Tích hợp: ${integrationText}`
      : `1. Chuỗi bài tập luyện tập phân bậc:\n- ${item.practiceDrills}\n2. Tập trung sửa sai: Khắc phục dứt điểm lỗi "${item.commonErrors}"\n3. Thi đua / Đấu tập nhóm ứng dụng kỹ – chiến thuật môn ${sportMeta.name}.\n4. Nội dung tích hợp: ${integrationText}`,
    lvd: isAssessment
      ? '26–28 phút (mỗi HS thực hiện đủ lượt quy định)'
      : isTheory
      ? '14 phút'
      : '18–25 phút (3–4 tổ/lượt tập, tăng dần tốc độ & độ khó, nghỉ hợp lí 1–2 phút)',
    product: isAssessment
      ? 'Hoàn tất hồ sơ đánh giá định kì công bằng, khách quan và tuyệt đối an toàn.'
      : 'HS hoàn thành lượng vận động phù hợp giới tính/thể lực, kỹ thuật tiến bộ rõ và phối hợp tốt trong nhóm.',
    step1Transfer: isAssessment
      ? 'GV điều hành gọi danh sách từng cặp/nhóm vào sân kiểm tra; phân công tổ trưởng duy trì kỷ luật khu vực chờ.'
      : 'GV chia lớp thành 4 nhóm/trạm theo sân bãi và trình độ (nam/nữ), giao rõ khối lượng, tiêu chí và hiệu lệnh xoay vòng.',
    step2Execute: isAssessment
      ? 'Từng HS hoàn thành nội dung đánh giá nghiêm túc, đúng luật.'
      : 'HS chủ động luyện tập dưới sự điều phối của nhóm trưởng, quan sát góp ý đồng đẳng; GV trực tiếp thị phạm sửa sai cho nhóm yếu và nâng cao tốc độ/tình huống cho nhóm khá giỏi.',
    step3Report: isAssessment
      ? 'GV thông báo kết quả sơ bộ và nhận xét cụ thể điểm đạt/cần cải thiện sau mỗi lượt.'
      : 'Các nhóm trình diễn/đấu tập ngắn cuối phần luyện tập; tự đánh giá hiệu quả phối hợp của tổ mình.',
    step4Conclude: isAssessment
      ? 'GV tổng hợp nhận xét chung, biểu dương ý thức kỷ luật và những HS đạt kết quả xuất sắc.'
      : 'GV đánh giá chất lượng tập luyện từng nhóm, chỉ rõ ưu điểm và kỹ thuật cần tiếp tục củng cố ở tiết sau.',
    formationNote: isTheory
      ? '4 nhóm làm việc tại lớp.'
      : isAssessment
      ? 'Sân kiểm tra trung tâm; các tổ chờ ngồi trật tự cách biên an toàn tối thiểu 3–5m.'
      : `Chia 4 nhóm luyện tập phân khu theo sân ${sportMeta.name} (cự li an toàn giữa các nhóm, luân phiên sân chính đấu tập).`,
  };

  const act4: ThptActivity5512 = {
    id: 'act_4',
    code: 'HĐ4',
    title: 'Hoạt động 4: Vận dụng – Hồi tĩnh & Kết thúc',
    durationLabel: isTheory ? '8 phút' : '5–7 phút',
    goal: isTheory
      ? 'HS xây dựng cam kết tự áp dụng kiến thức vào sinh hoạt hằng ngày và chuẩn bị cho tiết thực hành tiếp theo.'
      : 'Hồi phục nhịp tim – hô hấp, giãn cơ phòng đau mỏi; tổng kết tiết học và giao nhiệm vụ tự rèn luyện thể lực tại nhà.',
    content: isTheory
      ? `1. Hệ thống hóa nội dung trọng tâm bằng sơ đồ tóm tắt.\n2. Giao nhiệm vụ tự tìm hiểu luật và chuẩn bị trang phục thực hành môn ${sportMeta.name}.`
      : `1. Hồi tĩnh – Thả lỏng: Đi bộ chậm quanh sân, hít thở sâu (hít mũi – thở miệng), rung lắc và giãn cơ tĩnh (cơ đùi, bắp chân, vai, lưng, cổ tay).\n2. Đánh giá giờ học: Nhận xét mức độ hoàn thành mục tiêu, ý thức kỷ luật và tinh thần hợp tác.\n3. Vận dụng thực tiễn: Giao HS tự tập bổ trợ thể lực 15 phút/ngày (nhảy dây, bật nhảy, cảm giác cầu/bóng) và vận dụng kỹ năng môn ${sportMeta.name} vào hoạt động CLB thể thao trường/địa phương.`,
    lvd: isTheory ? '8 phút' : '5–7 phút (thả lỏng 3 phút, nhận xét & giao bài 3 phút)',
    product: 'Cơ thể HS hồi phục ổn định; dụng cụ được thu dọn đầy đủ; HS nắm rõ kế hoạch tự rèn luyện ngoài giờ.',
    step1Transfer: 'GV tập hợp lớp, điều khiển bài tập thả lỏng và giao nhiệm vụ vận dụng tự tập luyện.',
    step2Execute: 'HS thực hiện nghiêm túc động tác giãn cơ – điều hòa nhịp thở và lắng nghe nhận xét.',
    step3Report: 'HS tự đánh giá mức độ vừa sức của lượng vận động; cán sự báo cáo thu dọn đủ dụng cụ và vệ sinh sân bãi.',
    step4Conclude: 'GV tuyên dương tinh thần học tập, dặn dò giữ vệ sinh cá nhân, uống đủ nước và hô giải tán.',
    formationNote: 'Đội hình 4 hàng ngang tập trung trước GV (giãn cách 1 sải tay khi thả lỏng, thu hàng kết thúc).',
  };

  const masteryText =
    grade === 10
      ? 'thực hiện đúng và ổn định kỹ thuật nền tảng'
      : grade === 11
      ? 'thực hiện thuần thục kỹ thuật nâng cao và phối hợp nhóm'
      : 'làm chủ kỹ – chiến thuật chuyên sâu, chủ động tổ chức và điều hành đấu tập';

  return {
    id: `thpt_plan_g${grade}_w${week}_p${period}_${sport}`,
    grade,
    sport,
    week,
    period,
    semester: item.semester,
    topic: item.topic,
    title,
    lessonKind: item.lessonKind,
    dateRange,
    approvalDate,
    schoolName,
    departmentName: 'TỔ GIÁO DỤC THỂ CHẤT – GDQP&AN',
    teacherName,
    classList,
    durationMinutes: 45,
    objectives: {
      knowledge: `- Nắm vững kiến thức và cơ sở kỹ – chiến thuật của nội dung "${title}".\n- ${item.techniqueFocus}\n- Hiểu rõ quy định luật thi đấu liên quan, lỗi sai phổ biến và nguyên tắc phòng ngừa chấn thương.`,
      generalCompetencies:
        '- Tự chủ và tự học: Chủ động nghiên cứu SGK/video kỹ thuật, tự theo dõi sức khỏe và điều chỉnh lượng vận động phù hợp thể trạng.\n- Giao tiếp và hợp tác: Phối hợp hiệu quả trong tập nhóm, đấu tập đồng đội và biết nhận xét, hỗ trợ bạn sửa sai.\n- Giải quyết vấn đề và sáng tạo: Linh hoạt lựa chọn giải pháp kỹ – chiến thuật phù hợp tình huống thi đấu thực tế.',
      specificCompetencies:
        `- Năng lực chăm sóc sức khỏe: Thực hiện tốt khởi động, hồi tĩnh, dinh dưỡng hợp lí và phòng tránh chấn thương thể thao.\n- Năng lực vận động cơ bản & chuyên môn: ${masteryText} môn ${sportMeta.name} lớp ${grade}.\n- Năng lực hoạt động TDTT: Tham gia tích cực đấu tập, hiểu luật trọng tài và duy trì thói quen rèn luyện thể thao lâu dài.`,
      qualities:
        '- Chăm chỉ: Tự giác, bền bỉ hoàn thành khối lượng vận động và rèn luyện thể lực hằng ngày.\n- Trung thực: Tôn trọng luật thi đấu, chấp hành quyết định trọng tài và đánh giá khách quan.\n- Trách nhiệm: Giữ gìn cơ sở vật chất sân bãi, đoàn kết hỗ trợ đồng đội và đảm bảo an toàn tập luyện.',
      integration: integrationText,
    },
    equipment: {
      teacher: `${equipmentText}, giáo án chuẩn CV 5512, sổ theo dõi đánh giá HS.`,
      student: `Trang phục thể thao gọn gàng, giày thể thao đúng chuẩn sân, nước uống cá nhân, SGK ${sportMeta.bookTitlePrefix} ${grade} (KNTT).`,
      venue: isTheory
        ? 'Phòng học bộ môn / lớp học sạch sẽ, thoáng mát (có bảng, tivi/máy chiếu nếu có).'
        : sportMeta.venue,
    },
    activities: [act1, act2, act3, act4],
    postLessonReflection:
      '- Ưu điểm:\n- Tồn tại, hạn chế:\n- Hướng điều chỉnh cho các tiết dạy tiếp theo:',
  };
}

export function getThptLessonKindBadge(kind: ThptLessonKind): { label: string; colorClass: string } {
  switch (kind) {
    case 'new':
      return { label: 'Học kỹ thuật mới', colorClass: 'bg-teal-100 text-teal-900 border-teal-200' };
    case 'practice':
      return { label: 'Luyện tập / Đấu tập', colorClass: 'bg-emerald-100 text-emerald-900 border-emerald-200' };
    case 'review':
      return { label: 'Ôn tập', colorClass: 'bg-amber-100 text-amber-900 border-amber-200' };
    case 'assessment':
      return { label: 'Kiểm tra đánh giá', colorClass: 'bg-rose-100 text-rose-900 border-rose-200' };
    case 'theory':
      return { label: 'Kiến thức chung / Luật', colorClass: 'bg-violet-100 text-violet-900 border-violet-200' };
  }
}
