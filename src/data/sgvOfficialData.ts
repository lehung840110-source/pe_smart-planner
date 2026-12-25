/**
 * Official Teacher's Guide (Sách Giáo Viên - SGV) Verbatim Lesson-Unit Database
 * Bộ sách: Kết nối tri thức với cuộc sống (GDPT 2018)
 *
 * Bao gồm 100% nguyên văn theo đơn vị bài học từ:
 * - SGV Giáo dục Thể chất 1 (KNTT): 21 bài học (ĐHĐN, Bài tập thể dục, Tư thế & KNVĐ cơ bản, Bóng rổ, Bơi)
 * - SGV Giáo dục Thể chất 3 (KNTT): 20 bài học (ĐHĐN, Bài tập thể dục, Tư thế & KNVĐ cơ bản, Bóng rổ, Bơi)
 * - SGV Giáo dục Thể chất 5 (KNTT): 16 bài học (ĐHĐN, Bài tập thể dục với gậy, Tư thế & KNVĐ cơ bản, Bóng rổ, Bơi)
 * - Hỗ trợ lưu thêm các bài học trích xuất từ PDF SGV Lớp 2, 4 (hoặc bổ sung) qua localStorage.
 *
 * Mục tiêu: Triệt tiêu việc AI/hệ thống tự sáng tạo kỹ thuật động tác và trò chơi ngoài Sách Giáo Viên.
 */
import { SGV_GRADE_1_LESSONS, SGV_GRADE_1_PDF_URL } from './sgvGrade1Data';
import { SGV_GRADE_2_LESSONS, SGV_GRADE_4_LESSONS } from './sgvGrade24Data';
import { detectLessonContextDomain, LessonContextDomain } from '../utils/keywordImageMatcher';
export { SGV_GRADE_1_LESSONS, SGV_GRADE_1_PDF_URL, SGV_GRADE_2_LESSONS, SGV_GRADE_4_LESSONS };

export interface SgvGameSpec {
  name: string;
  purpose: string;
  preparation: string;
  rules: string;
  fouls?: string;
}

export interface SgvMovementSpec {
  name: string;
  ttcb?: string;
  command?: string;
  execution: string;
}

export interface SgvEvaluationRubric {
  htt: string; // Hoàn thành tốt
  ht: string;  // Hoàn thành
  cht: string; // Chưa hoàn thành
}

export interface SgvLessonUnit {
  id: string;
  grade: 1 | 2 | 3 | 4 | 5;
  topic: string;
  lessonNumber: number;
  title: string;
  periods: number;
  sgvPages: string;
  source: 'official-sgv' | 'uploaded-sgv-pdf';
  pdfAssetUrl?: string;
  keywords: string[];
  objectives: string[];
  preparation: string[];
  warmupExercises: string;
  warmupGame: SgvGameSpec;
  movements: SgvMovementSpec[];
  introQuestions?: string;
  formationSteps?: string;
  practiceOrg: string;
  practiceGame: SgvGameSpec;
  fitnessExercises: string[];
  applicationGuide: string;
  evaluationRubric: SgvEvaluationRubric;
}

export const SGV_PDF_ASSETS: Partial<Record<1 | 2 | 3 | 4 | 5, { label: string; url: string; totalPages: number }>> = {
  1: {
    label: 'SGV Giáo dục Thể chất 1 (KNTT)',
    url: SGV_GRADE_1_PDF_URL,
    totalPages: 113
  },
  3: {
    label: 'SGV Giáo dục Thể chất 3 (KNTT)',
    url: '/assets/aistudio/SGV_Gi_o_d_c_Th__ch_t_3_K_t_n_i_tri_th_c_v_i_cu_c_s_ng_edadb26f.pdf',
    totalPages: 110
  },
  5: {
    label: 'SGV Giáo dục Thể chất 5 (KNTT)',
    url: '/assets/aistudio/SGV_GDTC_5-KNTT_d514184d.pdf',
    totalPages: 114
  }
};

export const SGV_CUSTOM_STORAGE_KEY = 'sgv_custom_lessons_v1';
export const SGV_LESSONS_UPDATED_EVENT = 'sgv-lessons-updated';

const PDF_G3 = SGV_PDF_ASSETS[3]!.url;
const PDF_G5 = SGV_PDF_ASSETS[5]!.url;

// ============================================================================
// SGV GIÁO DỤC THỂ CHẤT LỚP 3 — KẾT NỐI TRI THỨC VỚI CUỘC SỐNG (20 BÀI)
// ============================================================================
export const SGV_GRADE_3_LESSONS: SgvLessonUnit[] = [
  // ---------- CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ (4 BÀI - 14 TIẾT) ----------
  {
    id: 'sgv_g3_c1_b1',
    grade: 3,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 1,
    title: 'Bài 1: Biến đổi đội hình từ một hàng dọc thành hai, ba hàng dọc và ngược lại',
    periods: 4,
    sgvPages: 'Tr. 23–26',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'một hàng dọc thành hai, ba hàng dọc',
      'một hàng dọc thành hai hàng dọc',
      'một hàng dọc thành ba hàng dọc',
      'biến đổi đội hình hàng dọc',
      'hai hàng dọc thành một hàng dọc',
      'ba hàng dọc thành một hàng dọc',
      'hàng dọc thành hai, ba'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Biết quan sát tranh ảnh và động tác làm mẫu của GV để biết cách biến đổi đội hình từ một hàng dọc thành hai, ba hàng dọc và ngược lại.',
      'Thực hiện được cách biến đổi đội hình từ một hàng dọc thành hai, ba hàng dọc và ngược lại; vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu, đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'Tại chỗ xoay các khớp; chạy nhẹ nhàng chuyển sang chạy nâng cao đùi tại chỗ làm nóng cơ thể.',
    warmupGame: {
      name: 'Làm theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, rèn sự tập trung chú ý, phản xạ nhanh và tạo hứng thú tiếp nhận bài học.',
      preparation: 'Sân bằng phẳng kẻ vạch xuất phát và vạch đích cách nhau 20 – 25 m. Xếp thành 2 – 4 hàng dọc, hàng cách hàng 2 m, em sau cách em trước một cánh tay.',
      rules: 'Khi nghe 1 tiếng còi, em đầu hàng hô "Tay trái, tay trái", các em phía sau đặt tay trái lên vai em đứng trước, tay phải đánh tự nhiên, cả hàng di chuyển lên trước. Nghe 2 tiếng còi, em đầu hàng hô "Tay phải, tay phải" và đổi tay. Hàng về đích trước, ít phạm quy là thắng cuộc.'
    },
    movements: [
      {
        name: 'Biến đổi đội hình từ một hàng dọc thành hai hàng dọc',
        command: 'Khẩu lệnh 1: "Theo 1, 2; 1, 2 – Điểm số!" | Khẩu lệnh 2: "Thành hai hàng dọc – Bước!"',
        execution: 'Lần lượt từ em đầu hàng quay mặt qua trái, ra sau, hô to số của mình theo thứ tự 1, 2; 1, 2;... rồi quay về tư thế ban đầu, em cuối hô "Hết!". Khi có khẩu lệnh 2: Em số 1 đứng tại chỗ. Em số 2 bước chân trái lên một bước chếch sang trái về ngang em số 1, sau đó thu chân phải lên thành tư thế đứng nghiêm.'
      },
      {
        name: 'Biến đổi đội hình từ hai hàng dọc thành một hàng dọc',
        command: 'Khẩu lệnh: "Về vị trí cũ – Bước!"',
        execution: 'Em số 1 đứng tại chỗ. Em số 2 bước chân phải lùi một bước chếch sang phải về vị trí cũ, sau đó thu chân trái xuống thành tư thế đứng nghiêm.'
      },
      {
        name: 'Biến đổi đội hình từ một hàng dọc thành ba hàng dọc',
        command: 'Khẩu lệnh 1: "Theo 1, 2, 3; 1, 2, 3 – Điểm số!" | Khẩu lệnh 2: "Thành ba hàng dọc – Bước!"',
        execution: 'Em số 2 đứng tại chỗ. Em số 1 bước chân phải lùi một bước chếch sang phải về ngang em số 2, sau đó thu chân trái xuống thành tư thế đứng nghiêm. Em số 3 bước chân trái lên một bước chếch sang trái về ngang em số 2, sau đó thu chân phải lên thành tư thế đứng nghiêm.'
      },
      {
        name: 'Biến đổi đội hình từ ba hàng dọc thành một hàng dọc',
        command: 'Khẩu lệnh: "Về vị trí cũ – Bước!"',
        execution: 'Em số 2 đứng tại chỗ. Em số 1 bước chân trái lên một bước chếch sang trái về vị trí cũ, thu chân phải lên đứng nghiêm. Em số 3 bước chân phải lùi một bước chếch sang phải về vị trí cũ, thu chân trái xuống đứng nghiêm.'
      }
    ],
    introQuestions: 'Đây là đội hình biến đổi gì? Các bạn số bao nhiêu sẽ di chuyển? Các bạn di chuyển sang bên nào?',
    formationSteps: 'Bước 1: GV chia lớp thành 2 – 4 nhóm, hô cho cả lớp tập từng cách biến đổi 2 – 4 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương tổ làm đúng và sửa động tác cho tổ làm chưa đúng.',
    practiceOrg: 'Luyện tập đồng loạt, theo tổ/nhóm và cặp đôi; GV quan sát, hướng dẫn chậm cho nhóm tiếp thu chưa tốt và tổ chức trình diễn, thi đua giữa các tổ.',
    practiceGame: {
      name: 'Đi qua suối',
      purpose: 'Rèn khả năng giữ thăng bằng, sự tập trung chú ý, phối hợp khéo léo, chính xác, cẩn thận và tạo hứng thú khi tập luyện.',
      preparation: 'Kẻ vạch chuẩn bị, vạch xuất phát và vạch đích cách vạch xuất phát 8 – 12 m. Ở giữa vẽ các hình tượng trưng viên đá kích thước khác nhau (hoặc đặt vòng tròn nhựa). Xếp thành 2 hàng dọc đứng sau vạch chuẩn bị.',
      rules: 'Các em lần lượt bước vào các hình để sang bờ bên kia (vạch đích), được phép chọn hình để bước. Đội có thời gian di chuyển ngắn nhất, ít phạm quy là thắng cuộc.',
      fouls: 'Bước chân ra ngoài hình.'
    },
    fitnessExercises: [
      'Bài tập 1: Tại chỗ, bật chùng gối tách và chụm chân 15 – 20 lần, lặp lại 2 lần (nghỉ 30 giây đi lại hít thở sâu).',
      'Bài tập 2: Chạy xuất phát cao đổi chỗ 2 × 10 m, lặp lại 2 lần (nghỉ 1 phút đi lại hít thở sâu).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A; Bài 2: Hình A (Biến đổi từ ba hàng dọc thành một hàng dọc), Hình B (Biến đổi từ hai hàng dọc thành một hàng dọc); Bài 3: Vận dụng chia nhóm vui chơi ngoài giờ và lựa chọn môi trường tự nhiên có lợi khi tập luyện.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các cách biến đổi đội hình từ một hàng dọc thành hai, ba hàng dọc và ngược lại; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được hai cách biến đổi trở lên; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được một cách biến đổi hoặc chưa thực hiện được cách biến đổi nào.'
    }
  },
  {
    id: 'sgv_g3_c1_b2',
    grade: 3,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 2,
    title: 'Bài 2: Biến đổi đội hình từ một hàng ngang thành hai, ba hàng ngang và ngược lại',
    periods: 4,
    sgvPages: 'Tr. 27–30',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'một hàng ngang thành hai, ba hàng ngang',
      'một hàng ngang thành hai hàng ngang',
      'một hàng ngang thành ba hàng ngang',
      'biến đổi đội hình hàng ngang',
      'hai hàng ngang thành một hàng ngang',
      'ba hàng ngang thành một hàng ngang',
      'hàng ngang thành hai, ba'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Biết quan sát tranh ảnh và động tác làm mẫu của GV để biết cách biến đổi đội hình từ một hàng ngang thành hai, ba hàng ngang và ngược lại.',
      'Thực hiện được cách biến đổi đội hình từ một hàng ngang thành hai, ba hàng ngang và ngược lại; vận dụng được vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu, đảm bảo vệ sinh và an toàn.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó đi theo vòng tròn, vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Chọi gà',
      purpose: 'Làm nóng cơ thể, rèn luyện khả năng thăng bằng, sự nhanh nhẹn, phát triển sức mạnh của chân và tạo hứng thú.',
      preparation: 'Xếp thành 2 hàng ngang quay mặt vào nhau, mỗi hàng em cách em 1 m. Cứ hai em đối diện tạo một cặp (có thể vẽ vòng tròn). Đứng trên một chân, chân kia co tự nhiên, hai tay co trước ngực.',
      rules: 'Khi có hiệu lệnh, các em nhảy lò cò và dùng một tay hoặc hai tay đẩy hoặc né tránh bạn cùng cặp. Nếu chân co chạm đất thì được co lên chơi tiếp. Trong 1 – 2 phút, em nào có số lần chân co chạm đất ít hơn là thắng cuộc.'
    },
    movements: [
      {
        name: 'Biến đổi đội hình từ một hàng ngang thành hai hàng ngang',
        command: 'Khẩu lệnh 1: "Theo 1, 2; 1, 2 – Điểm số!" | Khẩu lệnh 2: "Thành hai hàng ngang – Bước!"',
        execution: 'Lần lượt từ em đầu hàng quay mặt qua trái, hô to số 1, 2;... em cuối hô "Hết". Khi có khẩu lệnh 2: Em số 1 đứng tại chỗ. Em số 2 bước chân phải lùi một bước chếch sang phải về sau em số 1, sau đó thu chân trái xuống thành tư thế đứng nghiêm.'
      },
      {
        name: 'Biến đổi đội hình từ hai hàng ngang thành một hàng ngang',
        command: 'Khẩu lệnh: "Về vị trí cũ – Bước!"',
        execution: 'Em số 1 đứng tại chỗ. Em số 2 bước chân trái lên một bước chếch sang trái về vị trí cũ, sau đó thu chân phải lên thành tư thế đứng nghiêm.'
      },
      {
        name: 'Biến đổi đội hình từ một hàng ngang thành ba hàng ngang',
        command: 'Khẩu lệnh 1: "Theo 1, 2, 3; 1, 2, 3 – Điểm số!" | Khẩu lệnh 2: "Thành ba hàng ngang – Bước!"',
        execution: 'Em số 2 đứng tại chỗ. Em số 1 bước chân trái tiến một bước chếch sang trái lên trước em số 2, thu chân phải lên đứng nghiêm. Em số 3 bước chân phải lùi một bước chếch sang phải về sau em số 2, thu chân trái xuống đứng nghiêm.'
      },
      {
        name: 'Biến đổi đội hình từ ba hàng ngang thành một hàng ngang',
        command: 'Khẩu lệnh: "Về vị trí cũ – Bước!"',
        execution: 'Em số 2 đứng tại chỗ. Em số 1 bước chân phải lùi một bước chếch sang phải về vị trí cũ, thu chân trái xuống đứng nghiêm. Em số 3 bước chân trái lên một bước chếch sang trái về vị trí cũ, thu chân phải lên đứng nghiêm.'
      }
    ],
    introQuestions: 'Đây là đội hình biến đổi gì? Các bạn số bao nhiêu sẽ di chuyển? Các bạn di chuyển sang bên nào? Ai là người đứng yên?',
    formationSteps: 'Bước 1: Chia lớp thành 2 – 4 nhóm, hô cho cả lớp tập mỗi cách biến đổi 2 – 4 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai chung.',
    practiceOrg: 'Luyện tập đồng loạt, theo tổ/nhóm và cặp đôi theo gợi ý SGK; hướng dẫn chậm cho nhóm tiếp thu chưa tốt.',
    practiceGame: {
      name: 'Nhảy ô',
      purpose: 'Rèn khả năng tập trung chú ý, phối hợp khéo léo, chính xác khi nhảy ô và tạo hứng thú khi tập luyện.',
      preparation: 'Kẻ vạch chuẩn bị cách vạch xuất phát 50 cm, vạch đích cách vạch xuất phát 3 m. Vẽ các hình vuông cạnh 40 cm (ô 1 đơn, ô 2–3 kép, ô 4 đơn, ô 5–6 kép, ô 7 đơn). Xếp 2 hàng dọc sau vạch chuẩn bị.',
      rules: 'Khi có hiệu lệnh, em đầu hàng bật nhảy chụm chân vào ô số 1, tách chân vào ô 2–3, chụm chân vào ô 4, tách chân vào ô 5–6, chụm chân vào ô 7, bật về vạch đích rồi chạy về chạm tay bạn tiếp theo và xuống cuối hàng. Em cuối giơ tay hô "Hết".',
      fouls: 'Bật tách, chụm chân không đúng quy định.'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng lên, ngồi xuống tại chỗ, hai tay để sau gáy 15 – 20 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Tại chỗ chạy nâng cao đùi khoảng 30 nhịp, lặp lại 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A; Bài 2: Hình A (Biến đổi từ hai hàng ngang thành một hàng ngang), Hình B (Biến đổi từ ba hàng ngang thành một hàng ngang); Bài 3: Vận dụng trong thực tiễn sinh hoạt tập thể.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các cách biến đổi đội hình từ một hàng ngang thành hai, ba hàng ngang và ngược lại; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được hai cách biến đổi trở lên; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được một cách biến đổi hoặc chưa thực hiện được cách biến đổi nào.'
    }
  },
  {
    id: 'sgv_g3_c1_b3',
    grade: 3,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 3,
    title: 'Bài 3: Biến đổi đội hình từ một vòng tròn thành hai vòng tròn và ngược lại',
    periods: 3,
    sgvPages: 'Tr. 31–34',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'một vòng tròn thành hai vòng tròn',
      'hai vòng tròn thành một vòng tròn',
      'biến đổi đội hình vòng tròn',
      'vòng tròn thành hai vòng tròn'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được cách biến đổi đội hình từ một vòng tròn thành hai vòng tròn và ngược lại; vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu, đảm bảo an toàn.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó giậm chân tại chỗ, vỗ tay hoặc vừa đi theo vòng tròn vừa vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Chạy nhanh theo số',
      purpose: 'Làm nóng cơ thể, rèn luyện khả năng tập trung, sự nhanh nhẹn, khéo léo và tạo hứng thú.',
      preparation: 'Xếp thành những hàng dọc số người bằng nhau, hàng cách hàng 2 m, em cách em 1 m. Điểm số từ 1 đến hết và nhớ số của mình.',
      rules: 'Khi chỉ huy gọi số nào thì em mang số đó chạy vòng qua các bạn trong cùng hàng rồi về vị trí của mình. Hàng nào có nhiều em về vị trí trước, ít phạm quy là thắng cuộc.'
    },
    movements: [
      {
        name: 'Biến đổi đội hình từ một vòng tròn thành hai vòng tròn',
        command: 'Khẩu lệnh 1: "Bạn A làm chuẩn, theo 1, 2; 1, 2 – Điểm số!" | Khẩu lệnh 2: "Thành hai vòng tròn – Bước!"',
        execution: 'Lần lượt từ em A quay mặt qua trái, hô to số 1, 2; 1, 2;... em cuối hô "Hết". Khi có khẩu lệnh 2: Em số 1 đứng tại chỗ. Em số 2 bước chân phải lùi một bước chếch sang phải về sau em số 1, sau đó thu chân trái xuống thành tư thế đứng nghiêm.'
      },
      {
        name: 'Biến đổi đội hình từ hai vòng tròn thành một vòng tròn',
        command: 'Khẩu lệnh: "Về vị trí cũ – Bước!"',
        execution: 'Em số 1 đứng tại chỗ. Em số 2 bước chân trái lên một bước chếch sang trái về vị trí cũ, sau đó thu chân phải lên thành tư thế đứng nghiêm.'
      }
    ],
    introQuestions: 'Đây là đội hình biến đổi gì? Các bạn di chuyển tiến hay lùi? Ai là người đứng yên?',
    formationSteps: 'Bước 1: Chia lớp thành hai tổ, hô cho cả lớp tập cách biến đổi từ một vòng tròn thành hai vòng tròn và ngược lại, mỗi cách tập 2 – 3 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg: 'Luyện tập theo tổ/nhóm và toàn lớp theo gợi ý SGK; hướng dẫn chậm cho HS tiếp thu chưa tốt.',
    practiceGame: {
      name: 'Vòng tròn',
      purpose: 'Rèn luyện cách điểm số, cách chuyển đội hình từ một vòng tròn thành hai vòng tròn và ngược lại, rèn tác phong nhanh nhẹn, khẩn trương, tinh thần tập thể.',
      preparation: 'Xếp thành vòng tròn, chỉ huy đứng trong vòng tròn, chỉ định 1 em làm chuẩn điểm số theo 1, 2; 1, 2;... đến hết.',
      rules: 'Đi ngược chiều kim đồng hồ, vừa vỗ tay vừa đọc: "Vòng tròn, vòng tròn / Từ một vòng tròn / Chúng ta cùng chuyển / Thành hai vòng tròn" (em số 1 nhảy sang phải 1 bước, số 2 nhảy sang trái 1 bước tạo 2 vòng tròn). Đọc tiếp đoạn chuyển về một vòng tròn thì nhảy ngược lại. Lặp lại 5 – 6 lần.',
      fouls: 'Nhảy chưa đúng vị trí (phải chạy một vòng quanh sân tập).'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy về phía trước, hai tay duỗi thẳng, vung tự nhiên theo nhịp 10 – 12 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy dích dắc 3 × 5 m, lặp lại 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A là biến đổi từ một vòng tròn thành hai vòng tròn; Hình B là biến đổi từ hai vòng tròn thành một vòng tròn. Bài 2: Tự tổ chức trò chơi ngoài giờ học.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các cách biến đổi đội hình từ một vòng tròn thành hai vòng tròn và ngược lại; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc cả hai cách biến đổi; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được cách biến đổi đội hình nào.'
    }
  },
  {
    id: 'sgv_g3_c1_b4',
    grade: 3,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 4,
    title: 'Bài 4: Động tác đi đều, đứng lại',
    periods: 3,
    sgvPages: 'Tr. 34–38',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'động tác đi đều, đứng lại',
      'đi đều, đứng lại',
      'đi đều đứng lại',
      'động tác đi đều',
      'động tác đứng lại'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập động tác đi đều, đứng lại.',
      'Thực hiện được động tác đi đều, đứng lại và vận dụng được vào các hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó thực hiện đi theo vòng tròn, vỗ tay theo nhịp 1 – 2 làm nóng cơ thể.',
    warmupGame: {
      name: 'Người cuối cùng',
      purpose: 'Làm nóng cơ thể, phát triển sức nhanh, mạnh, sự khéo léo và tạo hứng thú tiếp nhận nội dung mới.',
      preparation: 'Xếp thành 2 – 4 hàng dọc, hàng cách hàng 2 m, em trước cách em sau 1 m.',
      rules: 'Khi có hiệu lệnh, em đứng cuối cùng của mỗi hàng chạy theo đường dích dắc qua từng khoảng cách giữa các em đứng trước, khi chạy hết qua các bạn thì đứng lại ở đầu hàng. Trò chơi kết thúc khi tất cả các em trong hàng chơi xong; hàng xong trước, ít phạm quy là thắng cuộc.'
    },
    movements: [
      {
        name: 'Động tác đi đều',
        command: 'Khẩu lệnh: "Đi đều – Bước!"',
        execution: 'Nhịp 1: Bước chân trái ra trước khoảng 20 – 30 cm, chạm đất (đúng vào nhịp 1), đồng thời nâng đùi phải lên, tay phải đánh thẳng ra sau, tay trái gập trước ngực.\nNhịp 2: Tiếp theo nhịp 1, bước chân phải ra trước chạm đất (đúng vào nhịp 2), đồng thời nâng đùi trái lên, tay trái đánh thẳng ra sau, tay phải gập trước ngực.'
      },
      {
        name: 'Động tác đứng lại',
        command: 'Khẩu lệnh: "Đứng lại – Đứng!"',
        execution: 'Dự lệnh "Đứng lại" khi bàn chân phải chạm đất, tiếp tục thực hiện nhịp 1. Động lệnh "Đứng!" vào nhịp 2 kế tiếp (bàn chân phải chạm đất), thực hiện tiếp nhịp 1 rồi thu chân phải về thành tư thế đứng nghiêm.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang làm gì? Khi thực hiện động tác đi đều, chân nào bước lên trước? Độ dài bước chân là bao nhiêu? Tay nào đánh lên trước? Khi đứng lại, sau động lệnh "Đứng", chân trái và chân phải có bước lên trước không?',
    formationSteps: 'Bước 1: GV làm mẫu, cả lớp quan sát, sau đó hô cho cả lớp tập 1 – 2 lần. Bước 2: GV vừa hướng dẫn vừa cho tập tới khi cơ bản đúng. Bước 3: Gọi vài HS lên tập, cả lớp nhận xét. Bước 4: Cán sự lớp hô, cả lớp tập, GV sửa sai.',
    practiceOrg: 'Luyện tập đồng loạt, theo tổ/nhóm và cặp đôi; cuối tiết tổ chức trình diễn, thi đua kèm nhận xét theo tiêu chí.',
    practiceGame: {
      name: 'Chạy theo hình tam giác',
      purpose: 'Rèn luyện kĩ năng chạy, nhảy, sự khéo léo, nhanh nhẹn, giáo dục tinh thần tập thể, tính đoàn kết.',
      preparation: 'Kẻ vạch chuẩn bị, xuất phát; cách vạch xuất phát 1 m vẽ 2 hình tam giác giống nhau cạnh 8 – 10 m, tại một đỉnh để cây nấm cắm 5 lá cờ. Xếp 2 hàng dọc sau vạch chuẩn bị.',
      rules: 'Khi có hiệu lệnh, em đầu hàng chạy lên rút 1 lá cờ, chạy nhanh theo các cạnh hình tam giác và cắm cờ lại vào cây nấm, chạy về chạm tay em tiếp theo rồi xuống cuối hàng. Em cuối giơ tay hô "Hết".',
      fouls: 'Chưa có lệnh đã chạy khỏi vạch xuất phát, không chạy theo các cạnh của hình tam giác, không cắm cờ lại vào cây nấm.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy tại chỗ bước nhỏ, hai tay chống hông 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Nâng cao đùi (hoặc bật nhảy tại chỗ) hai tay đánh tự nhiên 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình B; Bài 2: Hình A. Bài 3: Vận dụng giậm chân, đi đều lúc nghỉ giải lao, vui chơi hoặc khi học bài mệt mỏi để rèn sức khoẻ; phối hợp làm vệ sinh sân chơi.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác đi đều, đứng lại; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được động tác đi đều, đứng lại, có thể tay đánh chưa đều với chân; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  // ---------- CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC (3 BÀI - 7 TIẾT) ----------
  {
    id: 'sgv_g3_c2_b1',
    grade: 3,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 1,
    title: 'Bài 1: Động tác vươn thở, động tác tay',
    periods: 2,
    sgvPages: 'Tr. 39–43',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'động tác vươn thở, động tác tay',
      'vươn thở, động tác tay',
      'động tác vươn thở và tay',
      'động tác vươn thở',
      'động tác tay'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được động tác vươn thở, động tác tay và vận dụng được vào các hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó chạy tại chỗ, vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Chui qua "hầm"',
      purpose: 'Phát triển sự khéo léo, tăng khả năng phản xạ, nhanh nhẹn, tạo hứng thú tiếp nhận nội dung mới.',
      preparation: 'Đứng thành 2 hàng dọc quay mặt vào nhau; hai em đối diện tạo một cặp, đưa tay ra trước cao ngang vai chạm vào nhau tạo thành "hầm".',
      rules: 'Khi có lệnh chơi, cặp ở cuối hàng dắt tay nhau chui qua "hầm" (người không chạm vào "hầm"), lên đầu hàng dừng lại đưa tay tạo thành "hầm". Lần lượt các cặp khác tiếp tục đến hết.'
    },
    movements: [
      {
        name: 'Động tác vươn thở',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa ra trước, bàn tay sấp, hít sâu vào bằng mũi.\nNhịp 2: Về TTCB, thở ra từ từ bằng miệng.\nNhịp 3: Chân trái bước lên trước, chân phải kiễng gót, hai tay đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau, đầu ngửa, hít sâu vào bằng mũi.\nNhịp 4: Về TTCB, thở ra từ từ bằng miệng.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5, 7 đổi chân.'
      },
      {
        name: 'Động tác tay',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa ra trước vỗ vào nhau.\nNhịp 2: Hai tay đưa sang ngang – lên cao chếch chữ V, lòng bàn tay hướng vào nhau, đầu hơi ngửa.\nNhịp 3: Hai tay hạ xuống dang ngang, bàn tay sấp, mắt nhìn thẳng.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      }
    ],
    introQuestions: 'Động tác thầy/cô thực hiện hoặc các bạn trong tranh là gì? Hoạt động của tay hay chân, hướng đưa ra trước hay sau, vỗ vào nhau ở trên hay dưới vai?',
    formationSteps: 'Lần 1: GV làm mẫu, hô cho cả lớp tập 2 lần 8 nhịp và sửa sai. Lần 2: Vừa hướng dẫn vừa tập tới khi cơ bản đúng. Lần 3: Gọi vài HS lên tập liên hoàn 2 động tác (1 lần 8 nhịp), cả lớp nhận xét. Lần 4: Cán sự lớp hô, cả lớp tập 2 lần 8 nhịp.',
    practiceOrg: 'Luyện tập đồng loạt, theo tổ/nhóm và cặp đôi; cuối tiết tổ chức trình diễn, thi đua kèm nhận xét theo tiêu chí.',
    practiceGame: {
      name: 'Đua ô tô',
      purpose: 'Rèn luyện kĩ năng chạy, nhảy, sự khéo léo, nhanh nhẹn, giáo dục tinh thần tập thể, tính đoàn kết.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 50 cm, vạch đích cách vạch xuất phát 4 – 6 m, đặt 2 cây nấm cách nhau 2 m ở vạch đích; 2 chiếc vòng nhựa. Xếp 2 hàng dọc, hai em đầu hàng cầm vòng.',
      rules: 'Khi có hiệu lệnh, em đầu hàng cầm vòng chạy nhanh về phía cây nấm, vừa chạy vừa xoay vòng và phát ra âm thanh bắt chước tiếng ô tô; vòng qua cây nấm chạy về trao vòng cho bạn tiếp theo rồi xuống cuối hàng. Em cuối giơ tay hô "Hết".',
      fouls: 'Chưa có lệnh đã chạy khỏi vạch xuất phát, khi chạy buông một tay, không bắt chước tiếng ô tô.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy tại chỗ gót chạm mông, hai tay chống hông 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Nâng cao đùi, hai tay đánh tự nhiên hai bên hông 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình B; Bài 2: Hình B. Bài 3: Tập động tác vươn thở, động tác tay lúc nghỉ giải lao hoặc khi học bài mệt mỏi để rèn sức khoẻ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả hai động tác vươn thở, động tác tay; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác vươn thở, động tác tay; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },
  {
    id: 'sgv_g3_c2_b2',
    grade: 3,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 2,
    title: 'Bài 2: Động tác chân, động tác lườn, động tác bụng',
    periods: 2,
    sgvPages: 'Tr. 43–48',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'động tác chân, động tác lườn, động tác bụng',
      'chân, động tác lườn, động tác bụng',
      'động tác chân',
      'động tác lườn',
      'động tác bụng'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được động tác chân, động tác lườn, động tác bụng và vận dụng vào các hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Tại chỗ xoay các khớp, sau đó thực hiện động tác tay chống hông, đứng lên, ngồi xuống làm nóng cơ thể.',
    warmupGame: {
      name: 'Chạy ngược chiều theo tín hiệu',
      purpose: 'Rèn luyện kĩ năng chạy, phản xạ nhanh trong các hoạt động, tạo hứng thú tiếp nhận nội dung mới.',
      preparation: 'Đứng thành vòng tròn cách nhau một sải tay; chỉ huy đứng trong vòng tròn.',
      rules: 'Khi có hiệu lệnh, các em chạy chậm theo vòng tròn cùng chiều kim đồng hồ. Khi có hiệu lệnh tiếp theo, chạy theo chiều ngược lại (chơi 2 – 3 lần theo còi). Em thực hiện chưa đúng phải chạy lò cò quanh sân một vòng.'
    },
    movements: [
      {
        name: 'Động tác chân',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Chân trái đưa sang ngang (bàn chân không chạm đất), hai tay dang ngang, bàn tay sấp.\nNhịp 2: Hạ chân trái chạm đất khoảng cách rộng hơn vai, khuỵu gối, chân phải thẳng, hai tay chống hông.\nNhịp 3: Về nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      },
      {
        name: 'Động tác lườn',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay dang ngang, bàn tay ngửa.\nNhịp 2: Nghiêng lườn sang trái, đồng thời hai tay gập, bàn tay để sau đầu, trọng tâm dồn vào chân phải, kiễng gót chân trái.\nNhịp 3: Về nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân, nhịp 6 đổi hướng nghiêng lườn.'
      },
      {
        name: 'Động tác bụng',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng hơn vai, hai tay đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau, đầu hơi ngửa.\nNhịp 2: Cúi người, gập thân, hai chân thẳng, hai tay với mũi bàn chân.\nNhịp 3: Đứng thẳng, hai tay dang ngang, bàn tay ngửa, mắt nhìn thẳng.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      }
    ],
    introQuestions: 'Động tác thầy/cô thực hiện là gì? Hướng đưa của tay, chân như thế nào, ra trước hay sang bên trái, phải? Trên vai hay dưới vai?',
    formationSteps: 'Lần 1: GV làm mẫu, hô cho cả lớp tập 2 lần 8 nhịp và sửa sai. Lần 2: Vừa hướng dẫn vừa tập tới khi cơ bản đúng. Lần 3: Gọi vài HS tập liên hoàn 3 động tác (chân, lườn, bụng) 1 lần 8 nhịp. Lần 4: Cán sự lớp hô, cả lớp tập 2 lần 8 nhịp.',
    practiceOrg: 'Luyện tập đồng loạt, theo tổ/nhóm và cặp đôi; cuối tiết tổ chức trình diễn, thi đua kèm nhận xét.',
    practiceGame: {
      name: 'Chim về tổ',
      purpose: 'Rèn luyện sức nhanh, phản xạ, linh hoạt, khéo léo, tinh thần đoàn kết.',
      preparation: 'Đứng thành từng cặp đối diện cầm tay nhau tạo thành "tổ chim" xếp thành vòng tròn. Chọn một số em đóng vai "chim" đứng giữa vòng tròn (số "chim" nhiều hơn số "tổ chim").',
      rules: 'Khi có hiệu lệnh "Chim về tổ", các em làm "tổ chim" đưa hai tay lên cao đón "chim" về tổ; "chim" nhanh chóng chạy vào tổ, sau đó "tổ chim" hạ tay xuống. Những "chim" chưa tìm được tổ nhảy lò cò một vòng quanh các bạn. Chơi 3 – 4 lần.',
      fouls: '"Chim" không chạy vào tổ khi có lệnh; "tổ chim" không buông tay thả chim; chơi trước hiệu lệnh.'
    },
    fitnessExercises: [
      'Bài tập 1: Giậm chân tại chỗ, hai tay vung tự nhiên 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật cao tại chỗ, hai tay chống hông 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A; Bài 2: Hình A là nhịp 2 động tác lườn, Hình B là nhịp 2 động tác bụng. Bài 3: Tập động tác chân, lườn, bụng lúc nghỉ giải lao hoặc khi học bài mệt mỏi.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng ba động tác chân, lườn và bụng; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được hai hoặc ba động tác chân, lườn và bụng; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },
  {
    id: 'sgv_g3_c2_b3',
    grade: 3,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 3,
    title: 'Bài 3: Động tác phối hợp, động tác nhảy, động tác điều hoà',
    periods: 3,
    sgvPages: 'Tr. 48–52',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'động tác phối hợp, động tác nhảy, động tác điều hoà',
      'động tác phối hợp, động tác nhảy, động tác điều hòa',
      'động tác phối hợp',
      'động tác nhảy',
      'động tác điều hoà',
      'động tác điều hòa'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được động tác phối hợp, động tác nhảy, động tác điều hoà và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó đứng tại chỗ cúi gập thân, vặn mình sang trái, sang phải làm nóng cơ thể.',
    warmupGame: {
      name: 'Sẵn sàng chờ lệnh',
      purpose: 'Rèn luyện khả năng tập trung chú ý, sức nhanh, khéo léo, tinh thần tập thể và tạo hứng thú.',
      preparation: 'Đứng thành vòng tròn quay mặt vào trong, chỉ huy đứng giữa vòng tròn; lấy 1 em làm chuẩn điểm số từ 1 đến hết.',
      rules: 'Khi có hiệu lệnh, chỉ huy gọi những số nào thì tất cả các em mang số đó chạy hoặc lò cò một vòng quanh các bạn rồi về vị trí cũ.'
    },
    movements: [
      {
        name: 'Động tác phối hợp',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Chân trái bước lên một bước chếch sang trái, đồng thời khuỵu gối, chân phải thẳng, hai tay chống hông, thân thẳng, trọng tâm dồn vào chân trái.\nNhịp 2: Chân trái thu về sát chân phải, cúi người, gập thân, hai chân thẳng, hai tay với mũi bàn chân.\nNhịp 3: Khuỵu hai gối, lưng thẳng, hai tay dang ngang, bàn tay ngửa.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      },
      {
        name: 'Động tác nhảy',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Bật nhảy tách chân, hai chân rơi xuống đứng rộng bằng vai, hai tay đưa ra trước vỗ vào nhau.\nNhịp 2: Bật nhảy lên về TTCB.\nNhịp 3: Như nhịp 1 nhưng hai tay đưa sang ngang – lên cao vỗ vào nhau, đầu hơi ngửa.\nNhịp 4: Bật nhảy lên về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.'
      },
      {
        name: 'Động tác điều hoà',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa ra trước, bàn tay sấp, lắc cổ tay, hít vào.\nNhịp 2: Cúi người, gập thân, hai tay buông tự nhiên, lắc cổ tay, thở ra.\nNhịp 3: Đứng thẳng, hai tay dang ngang, bàn tay ngửa, lắc cổ tay, hít vào.\nNhịp 4: Về TTCB, thở ra.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      }
    ],
    introQuestions: 'Động tác thầy/cô thực hiện là gì? Thân người, đầu gối ở tư thế nào? Sự phối hợp các nhịp của các động tác như thế nào?',
    formationSteps: 'Lần 1: GV làm mẫu, hô cho cả lớp tập 2 lần 8 nhịp và sửa sai. Lần 2: Vừa hướng dẫn vừa tập. Lần 3: Gọi vài HS tập liên hoàn 3 động tác (phối hợp, nhảy, điều hoà) 1 lần 8 nhịp. Lần 4: Cán sự lớp hô, cả lớp tập 2 lần 8 nhịp.',
    practiceOrg: 'Luyện tập đồng loạt, theo tổ/nhóm và cặp đôi; cuối tiết tổ chức trình diễn, thi đua và nhận xét.',
    practiceGame: {
      name: 'Chuyển đồ vật',
      purpose: 'Rèn kĩ năng chạy, phát triển sức nhanh, khéo léo, ý thức và tinh thần tập thể.',
      preparation: 'Hai quả bóng, hai khối nhựa. Vạch chuẩn bị cách vạch xuất phát 50 cm; cách vạch xuất phát 5 – 7 m vẽ 2 hình tròn (đặt bóng); cách hình tròn 5 – 7 m vẽ 2 hình vuông (đặt khối nhựa). Xếp 2 hàng dọc sau vạch chuẩn bị.',
      rules: 'Khi có hiệu lệnh, em đầu hàng chạy lên lấy bóng chuyển từ hình tròn đặt vào hình vuông, rồi lấy khối nhựa mang về đặt vào hình tròn, chạy về chạm tay bạn tiếp theo và xuống cuối hàng. Em cuối giơ tay hô "Hết".',
      fouls: 'Để khối nhựa hoặc bóng lăn ra ngoài (phải nhặt đặt đúng vị trí mới tiếp tục), xuất phát trước hiệu lệnh.'
    },
    fitnessExercises: [
      'Bài tập 1: Đá lăng trước, hai tay chống hông 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy bước nhỏ tại chỗ, đánh tay tự nhiên 20 – 25 lần, lặp lại 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A (Nhịp 3 động tác phối hợp), Hình B (Nhịp 2 động tác phối hợp), Hình C (Nhịp 1 động tác phối hợp); Bài 2: Hình B. Bài 3: Tập giải lao giữa giờ hoặc khi học bài mệt mỏi.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng ba động tác phối hợp, nhảy, điều hoà; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Bước đầu thực hiện được hai hoặc ba động tác phối hợp, nhảy và điều hoà; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },

  // ---------- CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN (5 BÀI - 24 TIẾT) ----------
  {
    id: 'sgv_g3_c3_b1',
    grade: 3,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 1,
    title: 'Bài 1: Bài tập phối hợp di chuyển vượt qua chướng ngại vật trên đường thẳng',
    periods: 4,
    sgvPages: 'Tr. 54–58',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'vượt qua chướng ngại vật trên đường thẳng',
      'chướng ngại vật trên đường thẳng',
      'di chuyển vượt qua chướng ngại vật nhỏ trên đường thẳng',
      'di chuyển vượt qua chướng ngại vật lớn trên đường thẳng'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được bài tập phối hợp di chuyển vượt qua chướng ngại vật trên đường thẳng và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học; chuẩn bị chướng ngại vật nhỏ và lớn an toàn.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó chạy theo vòng tròn làm nóng cơ thể (có thể kết hợp nhịp nhạc hoặc nhịp hô).',
    warmupGame: {
      name: 'Làm theo lời nói, không làm theo hành động',
      purpose: 'Làm nóng cơ thể, tăng khả năng phán đoán, tạo không khí vui vẻ để tiếp nhận nội dung sẽ học.',
      preparation: 'Xếp thành vòng tròn, quay mặt vào trong, chỉ huy đứng giữa.',
      rules: 'Chỉ huy vừa hô vừa hành động (lời nói và hành động có thể khớp hoặc không khớp), các em thực hiện theo lời nói, không thực hiện theo hành động (VD: giơ 2 tay lên cao nhưng hô "Tay đưa ra trước"). Em làm sai chạy lò cò quanh sân một vòng.'
    },
    movements: [
      {
        name: 'Di chuyển vượt qua chướng ngại vật nhỏ trên đường thẳng',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo đường thẳng, khi gặp chướng ngại vật nhỏ thì bước qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      },
      {
        name: 'Di chuyển vượt qua chướng ngại vật lớn trên đường thẳng',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo đường thẳng, khi gặp chướng ngại vật lớn thì vòng qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      },
      {
        name: 'Bài tập phối hợp di chuyển vượt qua chướng ngại vật trên đường thẳng',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo đường thẳng, khi gặp chướng ngại vật nhỏ thì bước qua, gặp chướng ngại vật lớn thì vòng qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      }
    ],
    introQuestions: 'Nếu đang đi trên đường, có một vật cản nhỏ thì em thực hiện động tác nào để vượt qua? Gặp chướng ngại vật lớn khi đang di chuyển thì các em làm gì?',
    formationSteps: 'Bước 1: Tập từng động tác di chuyển vượt chướng ngại vật nhỏ/lớn 2 – 4 lần. Bước 2: Từng hàng/tổ thực hiện, biểu dương và sửa sai. Với bài tập phối hợp: Lần 1 GV làm mẫu và cho cả lớp tập; Lần 2 sửa sai cơ bản đúng; Lần 3 cán sự điều khiển, GV nhận xét.',
    practiceOrg: 'Chia nhóm luyện tập chủ động; GV đến từng nhóm hỗ trợ và tổ chức thi đua trình diễn giữa các nhóm.',
    practiceGame: {
      name: 'Chạy tiếp sức',
      purpose: 'Giáo dục tinh thần đoàn kết, rèn luyện sức nhanh, tăng cường thể lực.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 1 m, cách vạch xuất phát 10 – 12 m đặt một vật làm đích. Xếp hàng dọc sau vạch chuẩn bị, em đầu hàng đứng chân trước chân sau.',
      rules: 'Khi có hiệu lệnh, em đầu hàng mỗi đội chạy nhanh vòng qua vật đích về chạm tay em tiếp theo rồi di chuyển xuống cuối hàng. Em cuối giơ tay lên cao và hô "Hết". Đội xong trước, ít phạm quy là thắng cuộc.',
      fouls: 'Đứng chạm chân vạch xuất phát; không vòng qua vật đích; không chạm tay bạn đã xuất phát hoặc xuất phát trước lệnh; không giơ tay hô "Hết".'
    },
    fitnessExercises: [
      'Bài tập 1: Hai em đan tay/cầm cổ tay đứng chân trước chân sau kéo tay qua lại 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Hai em một cặp cõng bạn di chuyển 5 m rồi đổi vai, lặp 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Ngồi bệt duỗi chân thẳng, tay chống sau, hai chân luân phiên nâng hạ 10 lần × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A. Bài 2: Vận dụng vượt chướng ngại vật an toàn trong thực tiễn và vui chơi; chọn đồ vật an toàn làm chướng ngại vật.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các bài tập di chuyển vượt qua chướng ngại vật trên đường thẳng; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của bài tập; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của bài tập.'
    }
  },
  {
    id: 'sgv_g3_c3_b2',
    grade: 3,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 2,
    title: 'Bài 2: Bài tập phối hợp di chuyển vượt qua chướng ngại vật trên đường gấp khúc',
    periods: 6,
    sgvPages: 'Tr. 58–62',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'vượt qua chướng ngại vật trên đường gấp khúc',
      'chướng ngại vật trên đường gấp khúc',
      'đường gấp khúc'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được bài tập phối hợp di chuyển vượt qua chướng ngại vật trên đường gấp khúc và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ đường gấp khúc và chuẩn bị chướng ngại vật nhỏ/lớn an toàn trên sân.',
      'Còi, cờ, tranh ảnh, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó chạy tại chỗ làm nóng cơ thể (có thể khởi động theo nhịp nhạc).',
    warmupGame: {
      name: 'Lộn cầu vồng',
      purpose: 'Làm nóng cơ thể, tạo không khí vui vẻ để tiếp nhận nội dung sẽ học.',
      preparation: 'Đứng thành từng cặp, quay mặt vào nhau, nắm tay nhau.',
      rules: 'Khi có hiệu lệnh, cùng đưa tay sang hai bên theo nhịp và đọc đồng dao: "Lộn cầu vồng / Nước trong nước chảy / Có cô mười bảy / Có chị mười ba / Hai chị em ta / Cùng lộn cầu vồng". Đến "cùng lộn cầu vồng", cả hai xoay người vòng tay qua đầu quay lưng vào nhau, rồi tiếp tục lộn về vị trí cũ (5 – 6 lần).'
    },
    movements: [
      {
        name: 'Di chuyển vượt qua chướng ngại vật nhỏ trên đường gấp khúc',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo đường gấp khúc, khi gặp chướng ngại vật nhỏ thì bước qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      },
      {
        name: 'Di chuyển vượt qua chướng ngại vật lớn trên đường gấp khúc',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo đường gấp khúc, khi gặp chướng ngại vật lớn thì vòng qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      },
      {
        name: 'Bài tập phối hợp di chuyển vượt qua chướng ngại vật trên đường gấp khúc',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo đường gấp khúc, khi gặp chướng ngại vật nhỏ thì bước qua, gặp chướng ngại vật lớn thì vòng qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      }
    ],
    introQuestions: 'Động tác thầy/cô hoặc bạn trong tranh thực hiện là gì? Các em thường gặp đường gấp khúc khi nào?',
    formationSteps: 'Tập từng động tác 2 – 4 lần; sau đó tập bài tập phối hợp theo 4 lần (GV làm mẫu → tập sửa sai → HS làm mẫu nhận xét → cán sự điều khiển).',
    practiceOrg: 'Tập theo nhóm do nhóm trưởng điều khiển, lần lượt từng em lên điều khiển; cử mỗi nhóm lên trình diễn và nhận xét.',
    practiceGame: {
      name: 'Trao đồ vật tiếp sức',
      purpose: 'Giáo dục tinh thần đoàn kết, rèn luyện phản xạ, tố chất khéo léo, tăng cường thể lực.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 1 m, cách vạch xuất phát 10 – 12 m đặt một vật làm đích. Xếp hàng dọc sau vạch chuẩn bị, em đầu hàng cầm một đồ vật.',
      rules: 'Khi có hiệu lệnh, em đầu hàng chạy nhanh vòng qua vật đích về trao đồ vật cho em tiếp theo rồi xuống cuối hàng. Em cuối cùng sau khi thực hiện xong giơ tay lên cao và hô "Hết".',
      fouls: 'Chạm chân vạch xuất phát; không vòng qua vật đích; xuất phát khi chưa nhận đồ vật hoặc trước hiệu lệnh; không giơ tay hô "Hết".'
    },
    fitnessExercises: [
      'Bài tập 1: Hai tay chống hông ngồi xuống, đứng lên 5 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Hai em một cặp cầm tay nhau chạy 5 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Ngồi bệt duỗi chân thẳng, tay đan sau gáy vặn mình hai bên 8 nhịp × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A thể hiện động tác vượt qua chướng ngại vật nhỏ trên đường gấp khúc; Hình B là động tác vượt qua chướng ngại vật lớn trên đường gấp khúc. Bài 2: Vận dụng thực tiễn rèn sức khoẻ, chọn đồ vật an toàn.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các bài tập di chuyển vượt qua chướng ngại vật trên đường gấp khúc; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của bài tập; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của bài tập.'
    }
  },
  {
    id: 'sgv_g3_c3_b3',
    grade: 3,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 3,
    title: 'Bài 3: Bài tập phối hợp di chuyển vượt qua chướng ngại vật trên địa hình',
    periods: 6,
    sgvPages: 'Tr. 63–67',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'vượt qua chướng ngại vật trên địa hình',
      'nhiều chướng ngại vật trên địa hình',
      'chướng ngại vật trên địa hình'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được bài tập phối hợp di chuyển vượt qua chướng ngại vật trên địa hình và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Bố trí địa hình với các chướng ngại vật nhỏ, lớn an toàn trên sân.',
      'Còi, cờ, tranh ảnh, bảng địa hình, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó giậm chân tại chỗ, vỗ tay làm nóng cơ thể (có thể theo nhịp nhạc).',
    warmupGame: {
      name: 'Trời nắng, trời mưa',
      purpose: 'Làm nóng cơ thể, làm quen với vận động, tạo không khí vui vẻ tiếp nhận nội dung sẽ học.',
      preparation: 'Vẽ các hình tròn cách nhau 50 cm, số hình tròn ít hơn số bạn chơi; đứng thành vòng tròn quanh các hình tròn, chỉ huy đứng giữa.',
      rules: 'Đi theo vòng tròn đọc đồng dao "Lạy trời mưa xuống / Lấy nước tôi uống / Lấy ruộng tôi cày / Lấy bát cơm đầy / Lấy rơm đun bếp / Lấy ông nắng lên / Cho trẻ con chơi / Cho già vui vẻ / Cho tôi đi cày". Chỉ huy hô "Trời mưa" thì nhanh chóng chạy vào hình tròn "trú mưa"; hô "Trời nắng" thì đi đọc tiếp. Em không kịp vào hình tròn là thua cuộc.'
    },
    movements: [
      {
        name: 'Di chuyển vượt qua nhiều chướng ngại vật nhỏ trên địa hình',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo địa hình. Khi gặp chướng ngại vật nhỏ thì bước qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      },
      {
        name: 'Di chuyển vượt qua nhiều chướng ngại vật lớn trên địa hình',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo địa hình. Khi gặp chướng ngại vật lớn thì vòng qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      },
      {
        name: 'Bài tập phối hợp di chuyển vượt qua nhiều chướng ngại vật trên địa hình',
        ttcb: 'Đứng chân trước chân sau, hai tay buông tự nhiên.',
        execution: 'Từ vạch xuất phát, di chuyển theo địa hình. Khi gặp chướng ngại vật nhỏ thì bước qua, khi gặp chướng ngại vật lớn thì vòng qua, hai tay phối hợp tự nhiên, mắt nhìn đường đi.'
      }
    ],
    introQuestions: 'Động tác thầy/cô hoặc bạn trong tranh là gì? Khi đang di chuyển gặp vũng nước thì em làm thế nào để vượt qua?',
    formationSteps: 'Bước 1: Tập vượt chướng ngại vật 2 – 3 lần. Bước 2: Từng hàng/tổ thực hiện, biểu dương và nhắc nhở. Bài tập phối hợp: GV làm mẫu và tập 3 lần theo tiến trình tới khi cán sự điều khiển.',
    practiceOrg: 'Điểm số chia nhóm tự điều khiển luyện tập; các nhóm thi đua trước lớp, bình chọn và giúp nhau khắc phục nhược điểm.',
    practiceGame: {
      name: 'Di chuyển tiếp sức theo cặp',
      purpose: 'Giáo dục tinh thần đoàn kết, rèn luyện phản xạ, tố chất khéo léo, sự liên kết đồng đội và thể lực.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 1 m; cách vạch xuất phát 5 – 8 m đặt vật đích. Chia 2 đội xếp hàng dọc (mỗi đội 2 hàng), hai em nắm tay nhau thành một cặp.',
      rules: 'Khi có hiệu lệnh, cặp đầu hàng mỗi đội nắm tay nhau nhảy lò cò vòng qua vật đích, chạy về chạm tay vào một trong hai bạn của cặp tiếp theo rồi xuống cuối hàng. Cặp cuối giơ tay lên cao và hô "Hết".',
      fouls: 'Chạm chân vạch xuất phát; không vòng qua vật đích; rời tay trước khi chạm cặp tiếp theo; xuất phát trước lệnh; không giơ tay hô "Hết".'
    },
    fitnessExercises: [
      'Bài tập 1: Hai em một cặp khoác tay đi bộ nhanh 8 – 10 m rồi cầm tay chạy về vị trí ban đầu × 2 lần.',
      'Bài tập 2: Hai tay đưa ra trước ngồi xuống, dang ngang đứng lên tuỳ sức × 2 lần.',
      'Bài tập 3: Ngồi bệt duỗi chân thẳng, tay giơ cao gập thân với mũi chân 5 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Gặp vật cản thứ nhất thì bước qua, gặp vật cản thứ hai và thứ ba thì vòng qua. Bài 2: Vận dụng vượt vật cản an toàn trong cuộc sống.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các bài tập phối hợp di chuyển vượt qua chướng ngại vật trên địa hình; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của bài tập; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của bài tập.'
    }
  },
  {
    id: 'sgv_g3_c3_b4',
    grade: 3,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 4,
    title: 'Bài 4: Bài tập tại chỗ tung – bắt bóng bằng hai tay',
    periods: 4,
    sgvPages: 'Tr. 67–71',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'tại chỗ tung – bắt bóng bằng hai tay',
      'tại chỗ tung - bắt bóng bằng hai tay',
      'tại chỗ tung bắt bóng',
      'tung – bắt bóng bằng hai tay theo cặp'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được các bài tập tại chỗ tung – bắt bóng bằng hai tay và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học; bóng đủ cho HS tập luyện.',
      'Còi, cờ, tranh ảnh, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó chạy theo vòng tròn, vỗ tay làm nóng cơ thể (có thể theo nhịp nhạc).',
    warmupGame: {
      name: 'Thi xếp hàng',
      purpose: 'Làm nóng cơ thể, làm quen với vận động, tạo không khí vui vẻ tiếp nhận nội dung sẽ học.',
      preparation: 'Chia lớp thành các đội số người bằng nhau, xếp hàng dọc nhớ vị trí của mình, sau đó đi lại tự do.',
      rules: 'Khi có hiệu lệnh, nhanh chóng di chuyển về đúng vị trí trong hàng vừa đọc vần điệu: "Nào các bạn ơi! / Xếp hàng thứ tự / Xin nhớ đừng quên / Mời bạn nhanh lên / Đứng vào đúng chỗ". Đội xong trước, ít phạm quy là thắng cuộc.'
    },
    movements: [
      {
        name: 'Tại chỗ tung – bắt bóng bằng hai tay',
        ttcb: 'Đứng hai chân rộng bằng vai, hai tay cầm bóng trước bụng.',
        execution: 'Tung bóng bằng hai tay lên cao qua đầu, khi bóng rơi xuống thì đưa hai tay ra trước bắt bóng lại.'
      },
      {
        name: 'Tại chỗ tung – bắt bóng bằng hai tay theo cặp',
        ttcb: 'Hai em đứng đối diện, cách nhau 2 – 4 m, hai chân rộng bằng vai, một em cầm bóng bằng hai tay trước bụng.',
        execution: 'Em cầm bóng tung bóng về phía bạn. Em đón bóng đưa hai tay ra bắt bóng, sau đó tung bóng lại cho bạn.'
      }
    ],
    introQuestions: 'Có những hoạt động nào trong bức tranh? Chọn hai em xung phong lên thực hiện động tác như trong tranh? Những tình huống nguy hiểm nào có thể xảy ra và cách né tránh?',
    formationSteps: 'Bước 1: Tập không có bóng (cầm bóng, tung – bắt bóng) 2 – 3 lần. Bước 2: Cầm bóng tại chỗ tung – bắt bóng. Bước 3: Từng hàng/tổ thực hiện, động viên và sửa sai. Bước 4: Luyện tập cơ bản đúng rồi chuyển sang tung – bắt bóng theo cặp. Bước 5: Cán sự điều khiển, GV nhận xét.',
    practiceOrg: 'Tập theo nhóm và cặp đôi; cử đại diện từng nhóm trình diễn trước lớp, bình chọn và hỗ trợ nhau sửa lỗi.',
    practiceGame: {
      name: 'Lăn bóng theo đường dích dắc',
      purpose: 'Tăng sức mạnh đôi chân, giáo dục tinh thần đoàn kết, tính kiên trì, tố chất khéo léo và thể lực.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 1 m, cách vạch xuất phát 5 – 8 m đặt vật đích; vẽ đường dích dắc từ vạch xuất phát đến đích. Xếp hàng dọc, em đầu hàng cầm bóng.',
      rules: 'Khi có hiệu lệnh, em đầu hàng lăn bóng theo đường dích dắc vòng qua vật đích, ôm bóng chạy theo đường dích dắc về chuyển bóng cho em tiếp theo rồi xuống cuối hàng. Em cuối giơ bóng lên cao hô "Hết".',
      fouls: 'Chạm chân vạch xuất phát; không đi theo đường dích dắc; không vòng qua đích; xuất phát trước lệnh hoặc không trao bóng; không giơ bóng hô "Hết".'
    },
    fitnessExercises: [
      'Bài tập 1: Đi nhanh chuyển sang chạy 10 – 15 m, lặp lại 2 – 3 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy co gối trước tuỳ sức × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Đứng rộng bằng vai chống hai tay xuống sàn, di chuyển tay ra trước và lùi lại rồi đứng lên × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A (Tại chỗ tung – bắt bóng bằng hai tay), Hình B (Tại chỗ tung – bắt bóng bằng hai tay theo cặp). Bài 2: Vận dụng thực tiễn chống mệt mỏi, tăng sự khéo léo linh hoạt của tay và mắt.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các bài tập tại chỗ tung – bắt bóng bằng hai tay; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của bài tập; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của bài tập.'
    }
  },
  {
    id: 'sgv_g3_c3_b5',
    grade: 3,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 5,
    title: 'Bài 5: Bài tập di chuyển tung – bắt bóng bằng hai tay',
    periods: 4,
    sgvPages: 'Tr. 71–75',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'di chuyển tung – bắt bóng bằng hai tay',
      'di chuyển tung - bắt bóng bằng hai tay',
      'di chuyển tung bắt bóng'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được các bài tập di chuyển tung – bắt bóng bằng hai tay và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung bài học; bóng đủ cho HS tập luyện.',
      'Còi, cờ, tranh ảnh, băng nhạc, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, sau đó chạy nâng cao đùi tại chỗ làm nóng cơ thể (có thể theo nhịp nhạc).',
    warmupGame: {
      name: 'Mèo đuổi chuột',
      purpose: 'Làm nóng cơ thể, làm quen với vận động, tạo không khí vui vẻ để tiếp nhận nội dung sẽ học.',
      preparation: 'Đứng thành vòng tròn quay mặt vào trong, nắm tay nhau giơ cao tạo "lỗ hổng". Chọn 2 em đóng vai "mèo" và "chuột" đứng trong vòng tròn cách nhau 2 – 3 m.',
      rules: 'Đọc đồng dao: "Mời bạn ra đây / Tay nắm chặt tay / Đứng thành vòng rộng / Chuột luồn lỗ hổng / Chạy vội, chạy mau / Mèo đuổi đằng sau / Trốn đâu cho thoát". "Chuột" luồn qua lỗ hổng, "mèo" đuổi theo; chạm được thì đổi vai (hoặc đổi cặp sau 1 – 2 phút).'
    },
    movements: [
      {
        name: 'Di chuyển tung – bắt bóng bằng hai tay',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Di chuyển kết hợp với tung – bắt bóng bằng hai tay.'
      },
      {
        name: 'Di chuyển tung – bắt bóng bằng hai tay theo cặp',
        ttcb: 'Hai em đứng đối diện, cách nhau 2 – 3 m, hai chân rộng bằng vai, một em cầm bóng bằng hai tay trước bụng.',
        execution: 'Hai em cùng di chuyển ngang về một hướng và tung – bắt bóng cho nhau.'
      }
    ],
    introQuestions: 'Tung gồm có hoạt động vận động nào? Để dễ bắt bóng và không rơi bóng vào người, em tung bóng lên cao, ra sau hay ra trước?',
    formationSteps: 'Bước 1: Tập không bóng 2 – 3 lần. Bước 2: Cầm bóng tập di chuyển tung – bắt bóng 2 – 3 lần. Bước 3: Từng hàng/tổ thực hiện (cá nhân, 2 người) 3 lần. Bước 4: Cả lớp tập tới cơ bản đúng. Bước 5: Cán sự lớp điều khiển mỗi nội dung 2 lần, GV nhận xét.',
    practiceOrg: 'Tập theo nhóm do nhóm trưởng điều khiển; nhấn mạnh cách cầm và tung bóng an toàn; trình diễn và đánh giá lẫn nhau.',
    practiceGame: {
      name: 'Chạy dích dắc trao bóng tiếp sức',
      purpose: 'Tăng sức mạnh đôi chân, giáo dục tinh thần đoàn kết, sức nhanh, tinh thần đồng đội và thể lực.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 1 m, cách vạch xuất phát 5 – 8 m đặt vật đích; vẽ đường dích dắc. Xếp hàng dọc sau vạch chuẩn bị, em đầu hàng ôm bóng.',
      rules: 'Khi có hiệu lệnh, em đầu hàng ôm bóng chạy theo đường dích dắc vòng qua vật đích rồi chạy theo đường dích dắc về trao bóng cho em tiếp theo và xuống cuối hàng. Em cuối giơ bóng lên cao hô "Hết".',
      fouls: 'Chạm chân vạch xuất phát; không trao bóng; không vòng qua đích; xuất phát trước lệnh; làm rơi bóng khi chạy; không giơ bóng hô "Hết".'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy lăng gót sau di chuyển khoảng 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy tại chỗ tuỳ sức tốc độ nhanh dần rồi giảm dần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Đứng rộng bằng vai dang tay ngang vai xoay toàn thân 1 vòng trái sang phải và ngược lại × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A (Di chuyển tung – bắt bóng bằng hai tay), Hình B (Di chuyển tung – bắt bóng bằng hai tay theo cặp). Bài 2: Cùng bạn hoặc người thân tạo cặp tập di chuyển tung – bắt bóng rèn tay, mắt và sự dẻo dai của chân.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các bài tập di chuyển tung – bắt bóng bằng hai tay; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của bài tập; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của bài tập.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN — CHỦ ĐỀ 1: MÔN BÓNG RỔ (4 BÀI - 18 TIẾT) ----------
  {
    id: 'sgv_g3_br_b1',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 1,
    title: 'Bài 1: Bài tập bổ trợ với bóng',
    periods: 4,
    sgvPages: 'Tr. 77–80',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'bài tập bổ trợ với bóng',
      'nhồi bóng bằng hai tay liên tục',
      'chuyền bóng cho nhau trên cao ngang đầu',
      'lăn bóng qua lại theo cặp'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được bài tập bổ trợ với bóng trong bóng rổ và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Sân tập, nhà tập, phòng đa năng (hoặc sân trường).',
      'Còi, cờ, tranh ảnh, bảng địa hình, quả bóng rổ và dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp, chạy theo vòng tròn, vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Thỏ nhảy',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú tiếp nhận nội dung sẽ học.',
      preparation: 'Kẻ vạch xuất phát và vạch đích cách nhau 5 – 7 m. Chia 2 – 4 đội xếp thành hàng dọc đứng sau vạch xuất phát.',
      rules: 'Khi có hiệu lệnh, em đầu hàng mỗi đội nhảy chụm chân về phía trước (kiểu con thỏ nhảy), đến đích thì chạy về đứng cuối hàng. Em cuối giơ tay lên cao hô "Hết". Đội xong trước, ít phạm quy là thắng cuộc.'
    },
    movements: [
      {
        name: 'Tại chỗ hai tay chuyền bóng cho nhau trên cao ngang đầu',
        ttcb: 'Đứng hai chân rộng bằng vai, hai tay cầm bóng trước bụng.',
        execution: 'Đưa bóng lên cao ngang đầu, chuyền bóng liên tục từ tay này sang tay kia.'
      },
      {
        name: 'Tại chỗ nhồi bóng bằng hai tay liên tục',
        ttcb: 'Đứng hai chân rộng bằng vai, hai gối khuỵu, hai tay cầm bóng trước bụng.',
        execution: 'Hai tay nhồi bóng xuống mặt sân, khi bóng nảy lên ngang hông tiếp tục nhồi xuống.'
      },
      {
        name: 'Di chuyển lên trước kết hợp hai tay chuyền bóng cho nhau',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Di chuyển lên trước kết hợp chuyền bóng liên tục từ tay này sang tay kia.'
      },
      {
        name: 'Lăn bóng qua lại theo cặp',
        ttcb: 'Hai em đứng đối diện cách nhau 2 – 3 m, hai chân rộng bằng vai, hai gối khuỵu, một em cầm bóng bằng hai tay trước bụng.',
        execution: 'Em cầm bóng cúi người đặt bóng xuống mặt sân, dùng một tay lăn bóng cho bạn. Khi bóng đến, em đối diện dùng hai tay giữ bóng lại, rồi chuyển bóng sang một tay và lăn ngược lại cho bạn.'
      }
    ],
    introQuestions: 'Quan sát tranh SGK, gọi tên từng động tác bổ trợ với bóng rổ và mô tả cách thực hiện.',
    formationSteps: 'GV làm mẫu 2 – 3 lần kết hợp giải thích; cho cả lớp tập đồng loạt 2 – 3 lần mỗi động tác theo nhịp còi/vỗ tay, quan sát sửa sai kịp thời.',
    practiceOrg: 'Tập đồng loạt, sau đó chia tập theo cặp đôi và tổ/nhóm tự sửa sai; cuối tiết tổ chức thi đua trình diễn.',
    practiceGame: {
      name: 'Lăn bóng qua vật cản tiếp sức',
      purpose: 'Rèn luyện sự khéo léo của tay, sức mạnh của chân, sự nhanh nhẹn và khả năng phối hợp vận động.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 50 cm, vạch đích cách vạch xuất phát 12 m; ở giữa đặt 3 vật cản (vật 1 cách vạch XP 5 m, các vật sau cách nhau 3 m). Mỗi hàng 1 quả bóng, xếp 2 hàng dọc.',
      rules: 'Khi có hiệu lệnh, em đầu hàng dùng tay lăn bóng di chuyển vòng qua từng vật cản; đến đích ôm bóng nhảy lò cò về vạch xuất phát trao bóng cho em tiếp theo rồi xuống cuối hàng. Em cuối giơ bóng lên cao hô "Hết".',
      fouls: 'Không dùng tay lăn bóng mà dùng chân hoặc ôm bóng chạy; không lăn bóng vòng qua các vật cản.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy 10 m xuất phát ở các tư thế vai hướng chạy × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật cóc 10 – 15 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Di chuyển ngang 5 × 5 m × 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Động tác di chuyển lên trước kết hợp hai tay chuyền bóng cho nhau. Bài 2: Vận dụng bài tập bổ trợ với bóng để tăng sức mạnh và sự linh hoạt của tay.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng bài tập bổ trợ với bóng; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được bài tập bổ trợ với bóng; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được bài tập.'
    }
  },
  {
    id: 'sgv_g3_br_b2',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 2,
    title: 'Bài 2: Động tác dẫn bóng theo hướng thẳng, dẫn bóng đổi hướng',
    periods: 4,
    sgvPages: 'Tr. 81–84',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'dẫn bóng theo hướng thẳng, dẫn bóng đổi hướng',
      'dẫn bóng theo hướng thẳng',
      'dẫn bóng đổi hướng'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được động tác dẫn bóng theo hướng thẳng, dẫn bóng đổi hướng trong bóng rổ.'
    ],
    preparation: [
      'Sân tập, nhà tập hoặc sân trường; quả bóng rổ, vật cản/cờ đích.',
      'Còi, tranh ảnh, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, chạy tại chỗ làm nóng cơ thể.',
    warmupGame: {
      name: 'Di chuyển theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú tiếp nhận nội dung sẽ học.',
      preparation: 'Xếp thành 2 – 4 hàng ngang, chỉ huy đứng đối diện phía trước hô hiệu lệnh.',
      rules: 'Chỉ huy hô "Trước" (bước lên 1 bước), "Sau" (lùi 1 bước), "Phải" (bước sang phải 1 bước), "Trái" (bước sang trái 1 bước). Em di chuyển sai chạy một vòng quanh các bạn.'
    },
    movements: [
      {
        name: 'Dẫn bóng theo hướng thẳng',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Đưa bóng về một tay, dẫn bóng di chuyển theo hướng thẳng.'
      },
      {
        name: 'Dẫn bóng đổi hướng',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Đưa bóng về một tay, dẫn bóng lên trước, khi gặp vật cản thì dẫn bóng đổi hướng đến vật cản kế tiếp. Tiếp tục thực hiện như thế đến hết.'
      }
    ],
    introQuestions: 'Quan sát tranh và động tác mẫu dẫn bóng theo hướng thẳng và dẫn bóng đổi hướng; nhận xét sự khác nhau khi gặp vật cản.',
    formationSteps: 'GV làm mẫu 2 – 3 lần; điều khiển cả lớp tập dẫn bóng theo hướng thẳng 20 m (3 – 5 lần) và dẫn bóng đổi hướng (3 – 5 lần) theo tín hiệu còi/vỗ tay.',
    practiceOrg: 'Tập đồng loạt, sau đó chia cặp đôi và tổ/nhóm tự sửa sai; cuối tiết tổ chức thi đua trình diễn.',
    practiceGame: {
      name: 'Dẫn bóng qua vật cản tiếp sức',
      purpose: 'Rèn luyện kĩ năng dẫn bóng, sự nhanh nhẹn và khéo léo, nâng cao khả năng phối hợp vận động.',
      preparation: '2 quả bóng rổ, 2 lá cờ, 8 vật cản. Vạch CB cách vạch XP 50 cm; cách XP 15 m cắm cờ đích; giữa đặt 4 vật cản cách nhau 3 m. Xếp 2 hàng dọc, em đầu hàng cầm bóng.',
      rules: 'Khi có hiệu lệnh, em đầu hàng dùng tay dẫn bóng di chuyển vòng qua từng vật cản; đến đích ôm bóng vòng qua đích chạy về vạch XP trao bóng cho em tiếp theo rồi xuống cuối hàng. Em cuối giơ bóng hô "Hết".',
      fouls: 'Không dùng tay dẫn bóng mà dùng chân hoặc ôm bóng chạy; không dẫn bóng vòng qua các vật cản.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy con thoi 2 × 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Nằm ngửa gập bụng liên tục 20 giây × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Đứng thẳng rộng bằng vai, tay để sau gáy, ngồi xuống đứng lên liên tục 15 lần × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Động tác dẫn bóng đổi hướng. Bài 2: Thực hiện dẫn bóng theo hướng thẳng. Bài 3: Vận dụng động tác dẫn bóng để phát triển sự linh hoạt của tay.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác dẫn bóng theo hướng thẳng, dẫn bóng đổi hướng; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác dẫn bóng theo hướng thẳng, dẫn bóng đổi hướng; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },
  {
    id: 'sgv_g3_br_b3',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 3,
    title: 'Bài 3: Động tác chuyền bóng bằng hai tay trước ngực',
    periods: 5,
    sgvPages: 'Tr. 84–88',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'chuyền bóng bằng hai tay trước ngực',
      'chuyền bóng trước ngực'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được động tác chuyền bóng bằng hai tay trước ngực trong bóng rổ và vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Sân tập, nhà tập hoặc sân trường; quả bóng rổ.',
      'Còi, cờ, tranh ảnh, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, giậm chân tại chỗ, vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Hoàng Anh – Hoàng Yến',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, khéo léo, tạo hứng thú tiếp nhận nội dung sẽ học.',
      preparation: 'Kẻ 2 vạch xuất phát cách nhau 50 cm, 2 vạch đích cách vạch xuất phát 5 m sang hai bên. Chia 2 đội Hoàng Anh và Hoàng Yến xếp 2 hàng ngang quay lưng vào nhau trên vạch xuất phát.',
      rules: 'Chỉ huy hô tên đội nào thì đội đó chạy nhanh về vạch đích của mình, đội kia chạy đuổi theo. Chạm được vào người bạn trước khi qua vạch đích tính 1 điểm. Chơi 4 – 6 lượt, đội nhiều điểm hơn thắng.'
    },
    movements: [
      {
        name: 'Động tác chuyền bóng bằng hai tay trước ngực',
        ttcb: 'Đứng chân trước chân sau, hai gối khuỵu, hai tay cầm bóng trước bụng.',
        execution: 'Hai tay đưa bóng từ dưới lên, khi đến ngang ngực thì chuyền bóng đi.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang thực hiện động tác gì? Để phối hợp với các đồng đội trong thi đấu bóng rổ cần phải làm gì?',
    formationSteps: 'GV làm mẫu 2 – 3 lần; cho cả lớp tập mô phỏng không bóng 5 – 7 lần rồi tập chuyền bóng bằng hai tay trước ngực kết hợp bắt bóng bằng hai tay theo tín hiệu còi/vỗ tay.',
    practiceOrg: 'Tập đồng loạt không bóng và có bóng, sau đó tập cặp đôi và tổ/nhóm tự sửa sai; cuối tiết thi đua.',
    practiceGame: {
      name: 'Chuyền bóng 20',
      purpose: 'Rèn luyện khả năng phản xạ, sự khéo léo của tay, sự nhanh nhẹn và khả năng phối hợp vận động.',
      preparation: 'Kẻ hai vạch giới hạn A, B cách nhau 3 m; 2 quả bóng rổ. Xếp 4 hàng dọc (mỗi đội 2 hàng đứng đối diện nhau sau vạch A, B), hai em đầu hàng bên A cầm bóng.',
      rules: 'Khi có hiệu lệnh, số 1 bên A chuyền bóng cho số 1 bên B rồi xuống cuối hàng A (tính 1 lần chuyền); số 1 bên B bắt bóng chuyền cho số 2 bên A rồi xuống cuối hàng B (lần thứ 2). Đội nào thực hiện đủ 20 lần chuyền xong trước là thắng cuộc.',
      fouls: 'Dùng chân đá hoặc lăn bóng (không tính); để bóng rơi phải nhặt về đúng vị trí chuyền.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy dích dắc 25 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Tại chỗ bật nhảy chụm chân và tách chân liên tục 15 – 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Nhảy dây liên tục 30 giây × 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Động tác chuyền bóng bằng hai tay trước ngực. Bài 2–3: Thực hiện và vận dụng phối hợp với đồng đội khi tập luyện bóng rổ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác chuyền bóng bằng hai tay trước ngực; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được động tác chuyền bóng bằng hai tay trước ngực; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác chuyền bóng bằng hai tay trước ngực.'
    }
  },
  {
    id: 'sgv_g3_br_b4',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 4,
    title: 'Bài 4: Bài tập phối hợp dẫn bóng – ném rổ bằng hai tay trước ngực',
    periods: 5,
    sgvPages: 'Tr. 88–91',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'dẫn bóng – ném rổ bằng hai tay trước ngực',
      'dẫn bóng - ném rổ bằng hai tay trước ngực',
      'ném rổ bằng hai tay trước ngực'
    ],
    objectives: [
      'Bước đầu biết lựa chọn môi trường tự nhiên có lợi trong tập luyện.',
      'Thực hiện được bài tập phối hợp dẫn bóng – ném rổ bằng hai tay trước ngực.'
    ],
    preparation: [
      'Sân tập bóng rổ có bảng rổ phù hợp chiều cao HS lớp 3; quả bóng rổ.',
      'Còi, tranh ảnh, dụng cụ tập luyện.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp; đứng tại chỗ cúi gập thân, vặn mình sang trái, sang phải làm nóng cơ thể.',
    warmupGame: {
      name: 'Tìm người chỉ huy',
      purpose: 'Làm nóng cơ thể, tăng khả năng quan sát, tạo hứng thú tiếp nhận nội dung sẽ học.',
      preparation: 'Đứng thành vòng tròn cách nhau 1 sải tay, cử 1 em đứng giữa vòng tròn làm người đi tìm chỉ huy.',
      rules: 'Em ở giữa nhắm mắt, GV chỉ định 1 em trong vòng làm chỉ huy làm các động tác (vỗ tay, co chân, sờ tai...) để cả lớp làm theo. Em ở giữa mở mắt tìm chỉ huy; phát hiện được thì đổi vai (hoặc sau 1 – 2 phút đổi em khác).'
    },
    movements: [
      {
        name: 'Bài tập phối hợp dẫn bóng – ném rổ bằng hai tay trước ngực',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Đưa bóng về một tay, dẫn bóng đến gần rổ, dừng lại bắt bóng. Sau đó, chùng gối, duỗi chân, đồng thời dùng sức hai tay ném bóng vào rổ.'
      }
    ],
    introQuestions: 'Quan sát GV làm mẫu phối hợp dẫn bóng – dừng lại bắt bóng – chùng gối ném rổ bằng hai tay trước ngực.',
    formationSteps: 'GV làm mẫu, phân tích, cho HS xung phong thực hiện mẫu; điều khiển cả lớp tập và chia nhóm sửa sai chung/cá biệt.',
    practiceOrg: 'Tập đồng loạt, cặp đôi và theo tổ/nhóm về các bảng rổ; cuối tiết tổ chức thi đua.',
    practiceGame: {
      name: 'Bóng chuyền 4',
      purpose: 'Rèn luyện kĩ năng chuyền, bắt bóng, khả năng phối hợp đồng đội, sự nhanh nhẹn, khéo léo.',
      preparation: 'Chia 2 đội số người bằng nhau, mỗi đội chọn 1 đội trưởng; 1 quả bóng rổ.',
      rules: 'Chỉ huy tung bóng ở giữa sân, 2 đội trưởng nhảy tranh bóng rồi chuyền cho đồng đội. Đội nào chuyền được 4 lần liên tục mà không bị đối phương bắt mất bóng thì được 1 điểm rồi giao bóng cho đội bạn. Chơi trong 10 phút, đội nhiều điểm hơn thắng.',
      fouls: 'Dùng chân đá bóng; cầm bóng hoặc chuyền bóng ra khỏi khu vực sân quy định.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy tại chỗ tăng tốc theo nhịp vỗ tay liên tục 20 giây × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật nhảy tiến lùi qua vật cản cao 20 cm liên tục 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Xuất phát cao chạy nhanh 15 m × 2 lần (nghỉ 1 phút).'
    ],
    applicationGuide: 'Bài 1–2 SGK: Thực hành và vận dụng bài tập phối hợp dẫn bóng – ném rổ bằng hai tay trước ngực để nâng cao khả năng phối hợp trong tập luyện bóng rổ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng bài tập phối hợp dẫn bóng – ném rổ bằng hai tay trước ngực; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được bài tập phối hợp dẫn bóng – ném rổ bằng hai tay trước ngực; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được bài tập phối hợp dẫn bóng – ném rổ bằng hai tay trước ngực.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN — CHỦ ĐỀ 2: MÔN BƠI (4 BÀI - 18 TIẾT) ----------
  {
    id: 'sgv_g3_boi_b1',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 1,
    title: 'Bài 1: Đạp đáy bể (hồ) bơi nhô đầu kết hợp thở trong nước',
    periods: 4,
    sgvPages: 'Tr. 93–96',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'đạp đáy bể',
      'nhô đầu kết hợp thở trong nước',
      'thở trong nước'
    ],
    objectives: [
      'Thực hiện được động tác đạp đáy bể (hồ) bơi nhô đầu kết hợp thở trong nước.',
      'Tuân thủ tuyệt đối quy tắc an toàn khi học bơi.'
    ],
    preparation: [
      'Kiểm tra bể (hồ) bơi, độ sâu nước chỉ tới ngang ngực HS, có nhân viên cứu hộ và phao/sào cứu hộ.',
      'Còi, tranh ảnh, dụng cụ tập luyện, trang phục bơi phù hợp.'
    ],
    warmupExercises: 'Trên cạn: xoay các khớp, sau đó đi theo vòng tròn, vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Di chuyển tiếp sức theo cặp',
      purpose: 'Làm nóng cơ thể, rèn luyện sự phối hợp, tăng khả năng linh hoạt của chân.',
      preparation: 'Vạch CB, vạch XP cách vật đích 5 m. Chia 2 đội xếp hàng dọc, mỗi đội 2 em nắm tay thành 1 cặp.',
      rules: 'Khi có hiệu lệnh, cặp đầu hàng nắm tay nhau di chuyển vòng qua vật đích về chạm tay cặp tiếp theo rồi xuống cuối hàng. Cặp cuối giơ tay hô "Hết".'
    },
    movements: [
      {
        name: 'Đạp đáy bể (hồ) bơi nhô đầu kết hợp thở trong nước',
        ttcb: 'Đứng thẳng, hai tay buông tự nhiên.',
        execution: 'Hít một hơi thật sâu, ngồi xuống chìm đầu trong nước rồi thở ra từ từ (bằng miệng hoặc mũi). Khi thở ra gần hết thì đạp chân vào đáy bể (hồ), bật nhảy nhô đầu lên khỏi mặt nước, hít hơi vào.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang thực hiện động tác gì? Đạp đáy bể (hồ) bơi nhô đầu kết hợp thở trong nước để làm gì?',
    formationSteps: 'Bước 1: GV hô hiệu lệnh cho cả lớp tập 3 – 5 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai từng động tác.',
    practiceOrg: 'Tập đồng loạt, theo nhóm/tổ trong khu vực quy định; đảm bảo quan sát đủ sĩ số và an toàn tuyệt đối.',
    practiceGame: {
      name: 'Cá lặn',
      purpose: 'Rèn luyện kĩ năng lặn ngụp trong nước.',
      preparation: 'Chia 2 đội, cử 6 – 10 em đứng từng cặp cầm tay quay mặt vào nhau duỗi thẳng tay ngang mặt nước cách nhau 2 m làm vật cản; các em đóng vai "cá" xếp hàng dọc.',
      rules: 'Khi có hiệu lệnh, em đầu hàng nhún gối cúi đầu lặn qua tay hai bạn làm vật cản rồi đứng lên lặn tiếp đến phao đích; chạm phao đích thì bạn tiếp theo xuất phát. Em cuối đứng lên giơ tay hô "Hết".',
      fouls: '"Cá" đi vòng qua người làm vật cản; bỏ lượt chơi; cản trở đội bạn.'
    },
    fitnessExercises: [
      'Bài tập 1: Đánh tay nhanh tại chỗ 12 – 15 lần × 2 lần.',
      'Bài tập 2: Chạy 3 – 5 bước bật với cao khoảng cách 15 – 20 m × 2 lần.',
      'Bài tập 3: Bật cóc có vung tay 12 m × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A. Bài 2: Vận dụng thực hiện khi đi bơi cùng người thân (luôn có người lớn đi kèm).',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác đạp đáy bể (hồ) bơi nhô đầu kết hợp thở trong nước; biết và khắc phục được lỗi sai.',
      ht: 'Thực hiện được động tác đạp đáy bể (hồ) bơi nhô đầu kết hợp thở trong nước; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác đạp đáy bể (hồ) bơi nhô đầu kết hợp thở trong nước.'
    }
  },
  {
    id: 'sgv_g3_boi_b2',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 2,
    title: 'Bài 2: Khua tay trong nước',
    periods: 4,
    sgvPages: 'Tr. 96–99',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'khua tay trong nước',
      'đứng tại chỗ khua tay trong nước',
      'di chuyển khua tay trong nước'
    ],
    objectives: [
      'Thực hiện được động tác đứng tại chỗ và di chuyển khua tay trong nước.'
    ],
    preparation: [
      'Kiểm tra bể (hồ) bơi, phao cứu hộ, còi, tranh ảnh, trang phục bơi phù hợp.'
    ],
    warmupExercises: 'Trên cạn: xoay các khớp, chạy theo vòng tròn, vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Di chuyển ngang',
      purpose: 'Làm nóng cơ thể, tăng khả năng di chuyển đổi hướng khi vận động.',
      preparation: 'Vạch CB, vạch XP cách vật đích 5 m; chia 2 đội xếp hàng dọc.',
      rules: 'Khi có hiệu lệnh, em đầu hàng tiến lên bằng cách di chuyển ngang (bước chéo hoặc bước dồn), vòng qua vật đích về chạm tay bạn tiếp theo rồi xuống cuối hàng. Em cuối giơ tay hô "Hết".'
    },
    movements: [
      {
        name: 'Đứng tại chỗ khua tay trong nước',
        ttcb: 'Hai chân đứng rộng bằng vai, người hơi cúi, hai tay đưa ra trước ngang mặt nước, bàn tay sấp, các ngón tay khép.',
        execution: 'Hai tay đưa sang hai bên rộng hơn vai, lòng bàn tay hơi chếch ra ngoài. Sau đó thu hai bàn tay về trước ngực, lòng bàn tay hướng vào nhau.'
      },
      {
        name: 'Di chuyển khua tay trong nước',
        ttcb: 'Hai chân đứng rộng bằng vai, người hơi cúi, hai tay đưa ra trước ngang mặt nước, bàn tay sấp, các ngón tay khép.',
        execution: 'Di chuyển lên trước kết hợp khua tay trong nước.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang làm gì? Khi nào thì khua tay trong nước? Khua tay trong nước có tác dụng gì?',
    formationSteps: 'Bước 1: Hô hiệu lệnh cho cả lớp tập 3 – 5 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg: 'Tập đồng loạt và theo nhóm trong khu vực nước nông an toàn; cuối tiết trình diễn, thi đua.',
    practiceGame: {
      name: 'Xoay vòng đổi hướng',
      purpose: 'Rèn luyện khả năng di chuyển và phối hợp với đồng đội ở trong nước.',
      preparation: 'Chia nhóm đứng thành vòng tròn (8 – 10 em/nhóm), cầm tay quay mặt vào nhau; buộc khăn đỏ vào tay 1 bạn làm mốc đếm vòng.',
      rules: 'Khi có hiệu lệnh, các nhóm di chuyển theo vòng tròn ngược chiều kim đồng hồ 2 vòng rồi quay ngược lại 2 vòng. Trong 1 – 2 phút, đội quay được nhiều vòng hơn, ít phạm quy thắng cuộc.',
      fouls: 'Đứt vòng không nối lại vẫn quay; cản trở đội bạn.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy chụm chân di chuyển 12 – 15 m × 2 lần.',
      'Bài tập 2: Nhảy lò cò 10 m (đổi chân sau 5 m) × 2 lần.',
      'Bài tập 3: Nâng cao đùi 5 nhịp rồi chạy nhanh 10 m × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A. Bài 2: Vận dụng thực hiện di chuyển khua tay trong nước khi đi bơi cùng người thân.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác khua tay trong nước; biết được lỗi sai và khắc phục được.',
      ht: 'Thực hiện được động tác khua tay trong nước; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác khua tay trong nước.'
    }
  },
  {
    id: 'sgv_g3_boi_b3',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 3,
    title: 'Bài 3: Đập chân trong nước',
    periods: 5,
    sgvPages: 'Tr. 100–103',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'đập chân trong nước',
      'ngồi trên thành bể',
      'đạp thành bể'
    ],
    objectives: [
      'Thực hiện được động tác ngồi/nằm sấp trên thành bể tập đập chân và đạp thành bể đập chân di chuyển trong nước.'
    ],
    preparation: [
      'Kiểm tra bể (hồ) bơi, phao cứu hộ, còi, tranh ảnh, trang phục bơi phù hợp.'
    ],
    warmupExercises: 'Trên cạn: xoay các khớp, chạy tại chỗ, vỗ tay làm nóng cơ thể.',
    warmupGame: {
      name: 'Kéo cưa lừa xẻ',
      purpose: 'Làm nóng cơ thể, phối hợp đồng đội, tăng lực cơ tay và chân, tạo hứng thú.',
      preparation: 'Ngồi thành 2 hàng dọc quay mặt vào nhau thành từng cặp, nắm chặt tay nhau, hai lòng bàn chân tì vào nhau.',
      rules: 'Khi có lệnh, vừa đọc đồng dao "Kéo cưa lừa xẻ / Kéo cho thật khoẻ / Kéo cho dẻo dai / Chân tay cứng cáp / Hò dô hò dô" vừa co kéo nhịp nhàng giả làm người xẻ gỗ.'
    },
    movements: [
      {
        name: 'Ngồi trên thành bể (hồ) bơi tập đập chân trong nước',
        ttcb: 'Ngồi trên thành bể (hồ) bơi, hai tay chống ra sau, người hơi ngửa, nâng bàn chân ngang bằng với mặt nước, duỗi thẳng chân và mũi bàn chân.',
        execution: 'Hai chân luân phiên nâng lên, hạ xuống đập vào nước.'
      },
      {
        name: 'Nằm sấp trên thành bể (hồ) bơi tập đập chân trong nước',
        ttcb: 'Nằm sấp trên thành bể (hồ) bơi; thân người và bụng nằm ở trên; đùi và chân ở dưới nước; duỗi thẳng chân.',
        execution: 'Hai chân luân phiên nâng lên, hạ xuống đập vào nước.'
      },
      {
        name: 'Đạp thành bể (hồ) bơi tập đập chân di chuyển trong nước',
        ttcb: 'Đứng gần thành bể (hồ) bơi, hai tay đưa ra trước.',
        execution: 'Hít một hơi thật sâu, nín thở ngồi chìm đầu trong nước, người đổ về trước, hai chân co lên đạp mạnh vào thành bể (hồ) bơi, lướt ra rồi thực hiện đập chân, khi gần hết hơi thì đứng lên.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang làm gì? Khi nào thì đập chân trong nước? Đập chân trong nước có tác dụng gì?',
    formationSteps: 'Bước 1: Hô hiệu lệnh cho cả lớp tập 3 – 5 lần mỗi động tác. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg: 'Tập đồng loạt trên thành bể và dưới nước theo nhóm; cuối tiết trình diễn, thi đua.',
    practiceGame: {
      name: 'Thám hiểm đại dương',
      purpose: 'Làm quen với động tác đập chân di chuyển trong nước.',
      preparation: 'Rải các đồ vật chìm xuống đáy bể trong khu vực quy định; chia 2 nhóm số người bằng nhau.',
      rules: 'Khi có hiệu lệnh, các "nhà thám hiểm" tản ra tìm và trục vớt đồ vật. Trong 3 – 5 phút, đội lấy được nhiều đồ vật hơn, ít phạm quy thắng cuộc.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật đổi chân tại chỗ (trước – sau) 10 – 15 lần × 2 lần.',
      'Bài tập 2: Bật nhảy lên cao 3 lần tại vạch XP rồi chạy nhanh 10 m × 2 lần.',
      'Bài tập 3: Di chuyển ngang con thoi 5 lần khoảng cách 5 m × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A. Bài 2: Vận dụng thực hiện đạp thành bể đập chân di chuyển khi đi bơi cùng người thân.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả ba động tác đập chân trong nước; biết và khắc phục được lỗi sai.',
      ht: 'Thực hiện được hai hoặc ba động tác đập chân trong nước; biết được lỗi sai.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },
  {
    id: 'sgv_g3_boi_b4',
    grade: 3,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 4,
    title: 'Bài 4: Đập chân, khua tay di chuyển trong nước',
    periods: 5,
    sgvPages: 'Tr. 103–107',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G3,
    keywords: [
      'đập chân, khua tay di chuyển trong nước',
      'đứng gập thân khua tay trong nước',
      'đập chân, khua tay'
    ],
    objectives: [
      'Thực hiện được động tác đứng gập thân khua tay trong nước và đập chân, khua tay di chuyển trong nước.'
    ],
    preparation: [
      'Kiểm tra bể (hồ) bơi, 2 phao cứu sinh, còi, tranh ảnh, trang phục bơi phù hợp.'
    ],
    warmupExercises: 'Trên cạn: xoay các khớp, đi theo vòng tròn vỗ tay theo nhịp 1 – 2 làm nóng cơ thể.',
    warmupGame: {
      name: 'Đi chân vịt',
      purpose: 'Làm nóng cơ thể, tăng khả năng linh hoạt và sức mạnh của chân, tạo hứng thú.',
      preparation: 'Vạch CB, XP cách vật đích 5 m; xếp 2 hàng dọc sau vạch chuẩn bị.',
      rules: 'Khi có hiệu lệnh, em đầu hàng di chuyển bắt chước vịt (hai chân rộng hơn vai, hai tay chống hông, hạ thấp người, thẳng lưng, không đứng lên), vòng qua vật đích chạy về chạm tay bạn tiếp theo rồi xuống cuối hàng. Em cuối giơ tay hô "Hết".'
    },
    movements: [
      {
        name: 'Đứng gập thân khua tay trong nước',
        ttcb: 'Đứng thẳng, hai chân rộng bằng vai, hai tay đưa ra trước, bàn tay sấp.',
        execution: 'Hít một hơi thật sâu, gập thân chìm mặt vào trong nước, sau đó khua tay, khi gần hết hơi thì đứng lên.'
      },
      {
        name: 'Đập chân, khua tay di chuyển trong nước',
        ttcb: 'Đứng thẳng, hai tay đưa ra trước, bàn tay sấp.',
        execution: 'Hít một hơi thật sâu rồi đạp thành bể (hồ) bơi thực hiện lướt nước, sau đó đập chân, khua tay để cơ thể di chuyển trong nước, khi gần hết hơi thì đứng lên.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang làm gì? Khi nào thì đập chân, khua tay trong nước? Động tác đó có tác dụng gì?',
    formationSteps: 'Bước 1: Hô hiệu lệnh cho cả lớp tập 3 – 5 lần mỗi động tác. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg: 'Tập đồng loạt và theo nhóm trong khu vực nước nông an toàn; cuối tiết trình diễn, thi đua.',
    practiceGame: {
      name: 'Đội nào nhanh hơn',
      purpose: 'Làm quen với động tác đập chân, khua tay di chuyển trong nước, tăng khả năng phối hợp vận động.',
      preparation: '2 phao cứu sinh làm đích; chia 2 đội số người bằng nhau, mỗi đội chia 2 nhóm đứng ở hai bên đầu bể.',
      rules: 'Khi có hiệu lệnh, em đầu hàng mỗi đội đập chân, khua tay trong nước di chuyển sang đội mình bên kia, chạm tay bạn đầu hàng rồi đứng cuối hàng bên đó (hết hơi được dừng lấy hơi rồi đi tiếp). Em cuối giơ tay hô "Hết".'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng lên ngồi xuống 10 – 15 lần × 2 lần.',
      'Bài tập 2: Chạy xuất phát cao 25 m × 2 lần.',
      'Bài tập 3: Bật cao tại chỗ có vung tay 5 – 6 lần × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình B. Bài 2: Vận dụng đập chân, khua tay di chuyển trong nước khi đi bơi cùng người thân.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác đứng gập thân khua tay và đập chân, khua tay di chuyển trong nước; biết và khắc phục được lỗi sai.',
      ht: 'Thực hiện được một hoặc hai động tác trên; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  }
];

// ============================================================================
// SGV GIÁO DỤC THỂ CHẤT LỚP 5 — KẾT NỐI TRI THỨC VỚI CUỘC SỐNG (16 BÀI)
// ============================================================================
export const SGV_GRADE_5_LESSONS: SgvLessonUnit[] = [
  // ---------- CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ (3 BÀI - 14 TIẾT) ----------
  {
    id: 'sgv_g5_c1_b1',
    grade: 5,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 1,
    title: 'Bài 1: Bài tập phối hợp đội hình đội ngũ',
    periods: 4,
    sgvPages: 'Tr. 23–28',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'bài tập phối hợp đội hình đội ngũ',
      'phối hợp đội hình hàng dọc và quay các hướng',
      'phối hợp đội hình hàng ngang',
      'đội hình đội ngũ'
    ],
    objectives: [
      'Biết thực hiện chế độ ăn uống đảm bảo dinh dưỡng trong tập luyện.',
      'Thực hiện được bài tập phối hợp đội hình hàng dọc, quay các hướng và đội hình hàng ngang; vận dụng vào hoạt động tập thể.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập, chuẩn bị còi, tranh ảnh, cây nấm và vòng nhựa (đường kính 20 – 30 cm).',
      'Trang phục thể thao, giày tập hoặc dép quai hậu.'
    ],
    warmupExercises: 'Xoay các khớp; chạy một vòng quanh sân tập (80 – 100 m); chạy tại chỗ, vỗ tay.',
    warmupGame: {
      name: 'Con thỏ',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nhanh, sự tập trung và tạo hứng thú cho tiết học.',
      preparation: 'Đứng thành vòng tròn, chỉ huy đứng giữa vòng tròn.',
      rules: 'Chỉ huy hô và làm mẫu: "Con thỏ" (đưa 2 tay lên cao), "Con thỏ ăn cỏ" (tay phải chỉ lòng bàn tay trái, ngón tay chụm), "Con thỏ uống nước" (2 tay chụm sát miệng, đầu hơi ngửa), "Con thỏ vào hang" (2 bàn tay áp sát 2 tai), "Con thỏ đi ngủ" (2 tay che 2 mắt). Em làm sai chạy quanh sân 1 vòng.'
    },
    movements: [
      {
        name: 'Bài tập phối hợp đội hình hàng dọc và quay các hướng',
        ttcb: 'Đứng tự nhiên.',
        command: '"Thành 1 (2, 3, 4,...) hàng dọc – Tập hợp!"; "Nhìn trước – Thẳng!"; "Thôi!"; "Từ 1 đến hết – Điểm số!"; "Nghỉ!"; "Nghiêm!"; "Bên trái – Quay!"; "Bên phải – Quay!"; "Đằng sau – Quay!"',
        execution: 'Nghe và thực hiện lần lượt, liên hoàn, dứt khoát theo từng khẩu lệnh tập hợp hàng dọc, gióng hàng, điểm số, nghỉ, nghiêm và quay trái, quay phải, quay đằng sau.'
      },
      {
        name: 'Bài tập phối hợp đội hình hàng ngang',
        ttcb: 'Đứng tự nhiên.',
        command: '"Thành 1 (2, 3, 4,...) hàng ngang – Tập hợp!"; "Nhìn phải – Thẳng!"; "Thôi!"; "Từ 1 đến hết – Điểm số!"; "Bạn A làm chuẩn, cách một sải tay – Dàn hàng!"; "Bạn A làm chuẩn – Dồn hàng!"',
        execution: 'Nghe và thực hiện lần lượt, liên hoàn, chính xác theo từng khẩu lệnh tập hợp hàng ngang, gióng hàng, điểm số, dàn hàng và dồn hàng.'
      }
    ],
    introQuestions: 'Quan sát tranh SGK và cho biết trình tự các khẩu lệnh trong bài tập phối hợp hàng dọc và hàng ngang.',
    formationSteps: 'GV làm mẫu kết hợp phân tích; hô cho cả lớp tập liên hoàn 2 – 4 lần; gọi tổ làm mẫu, nhận xét và sửa lỗi sai.',
    practiceOrg: 'Tập đồng loạt cả lớp, tập theo tổ/nhóm do tổ trưởng hô khẩu lệnh, tập cặp đôi và trình diễn thi đua giữa các tổ.',
    practiceGame: {
      name: 'Ném vòng',
      purpose: 'Rèn sự khéo léo, chính xác, tinh thần đồng đội và khả năng phối hợp vận động.',
      preparation: 'Vạch chuẩn bị cách vạch xuất phát 50 cm; cách vạch xuất phát 2 – 3 m đặt cây nấm; vòng nhựa đường kính 20 – 30 cm. Xếp 2 – 4 hàng dọc sau vạch chuẩn bị.',
      rules: 'Khi có hiệu lệnh, em số 1 bước lên vạch xuất phát ném vòng vào cây nấm rồi di chuyển xuống cuối hàng, lần lượt đến em cuối cùng. Đội ném được nhiều vòng vào đích nhất, đúng cách chơi là thắng cuộc.',
      fouls: 'Ném trước hiệu lệnh, bước chân lên vạch xuất phát, ném xong không di chuyển xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy tại chỗ nâng cao đùi 25 – 30 lần × 2 lần (nghỉ 30 giây).',
      'Bài tập 2: Chạy bước nhỏ tại chỗ 25 – 30 lần × 2 lần (nghỉ 30 giây).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: a) Chọn A; b) Chọn C. Bài 2: Hình B. Bài 3: Vận dụng vào hoạt động tập thể, nghỉ giải lao giữa giờ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả hai bài tập phối hợp đội hình hàng dọc, quay các hướng và đội hình hàng ngang; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được một hoặc cả hai bài tập phối hợp; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được bài tập phối hợp.'
    }
  },
  {
    id: 'sgv_g5_c1_b2',
    grade: 5,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 2,
    title: 'Bài 2: Bài tập phối hợp biến đổi đội hình',
    periods: 6,
    sgvPages: 'Tr. 28–33',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'bài tập phối hợp biến đổi đội hình',
      'phối hợp biến đổi đội hình',
      'hàng dọc – vòng tròn – hàng ngang',
      '1 hàng dọc – 2 hàng dọc',
      '1 hàng ngang – 3 hàng ngang'
    ],
    objectives: [
      'Biết thực hiện chế độ ăn uống đảm bảo dinh dưỡng trong tập luyện.',
      'Thực hiện được bài tập phối hợp biến đổi đội hình hàng dọc – vòng tròn – hàng ngang, 1–2 hàng dọc – 1–2 vòng tròn, 1–3 hàng ngang – vòng tròn và ngược lại.'
    ],
    preparation: [
      'Kẻ sân tập, còi, khăn quàng/khăn tiếp sức, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, ép dọc, ép ngang; đi theo vòng tròn, vỗ tay theo nhịp 1 – 2.',
    warmupGame: {
      name: 'Cá bơi, cá nhảy',
      purpose: 'Làm nóng cơ thể, rèn sức mạnh bật nhảy, sự linh hoạt và phản xạ nhanh.',
      preparation: 'Đứng thành vòng tròn, chỉ huy ở giữa.',
      rules: 'Hô "Mặt nước" (đưa 2 tay ra trước nói to theo chỉ huy); "Cá nhảy" (khuỵu gối bật nhảy cao, 2 tay lên cao); "Cá lặn" (ngồi xuống, 2 tay sang ngang – xuống dưới). Em làm sai thực hiện ngồi xuống đứng lên 10 lần.'
    },
    movements: [
      {
        name: 'Biến đổi đội hình hàng dọc – vòng tròn – hàng ngang và ngược lại',
        ttcb: 'Tập hợp đội hình hàng dọc.',
        command: '"Thành vòng tròn đi thường (chạy thường) – Bước (Chạy)!"; "Đứng lại – Đứng!"; "Thành 1 (2, 3, 4,...) hàng ngang đi thường (chạy thường) – Bước (Chạy)!"',
        execution: 'Thực hiện biến đổi liên hoàn từ đội hình hàng dọc sang vòng tròn, sang hàng ngang và ngược lại nhịp nhàng, đúng cự ly.'
      },
      {
        name: 'Biến đổi đội hình 1 hàng dọc – 2 hàng dọc – 1 hàng dọc – 1 vòng tròn – 2 vòng tròn và ngược lại',
        ttcb: 'Tập hợp 1 hàng dọc, điểm số theo chu kì 1, 2.',
        command: '"Thành 2 hàng dọc – Bước!"; "Về vị trí cũ – Bước!"; "Thành 1 vòng tròn đi thường (chạy thường) – Bước (Chạy)!"; "Đứng lại – Đứng!"; "Bên trái – Quay!"; "Thành 2 vòng tròn – Bước!"',
        execution: 'Thực hiện chính xác bước di chuyển theo số điểm 1, 2 để biến đổi qua lại giữa 1 hàng dọc, 2 hàng dọc, 1 vòng tròn và 2 vòng tròn.'
      },
      {
        name: 'Biến đổi đội hình 1 hàng ngang – 3 hàng ngang – 1 vòng tròn và ngược lại',
        ttcb: 'Tập hợp 1 hàng ngang, điểm số theo chu kì 1, 2, 3.',
        command: '"Thành 3 hàng ngang – Bước!"; "Thành 1 vòng tròn đi thường (chạy thường) – Bước (Chạy)!"; "Đứng lại – Đứng!"; "Bên trái – Quay!"',
        execution: 'Thực hiện chính xác bước di chuyển theo số điểm 1, 2, 3 để biến đổi qua lại giữa 1 hàng ngang, 3 hàng ngang và 1 vòng tròn.'
      }
    ],
    introQuestions: 'Quan sát tranh SGK và xác định trình tự biến đổi đội hình và bạn nào di chuyển trước.',
    formationSteps: 'GV giới thiệu từng tổ hợp biến đổi; cả lớp tập 2 – 3 lần theo nhịp hô của GV, sau đó cán sự điều hành, GV sửa sai.',
    practiceOrg: 'Tập đồng loạt, chia nhóm/tổ luyện tập phối hợp và tổ chức trình diễn thi đua giữa các tổ.',
    practiceGame: {
      name: 'Đội nào nhanh hơn',
      purpose: 'Rèn tốc độ chạy, phản xạ phối hợp và tinh thần đồng đội.',
      preparation: 'Hai vạch A, B cách nhau 8 – 10 m; mỗi đội xếp 2 hàng dọc đối diện sau hai vạch, em số 1 bên A cầm khăn.',
      rules: 'Khi có hiệu lệnh, số 1 bên A chạy sang đưa khăn cho số 1 bên B rồi xuống cuối hàng B; số 1 bên B chạy đưa khăn cho số 2 bên A rồi xuống cuối hàng A; tiếp tục đến em cuối cùng giơ khăn hô "Hết".',
      fouls: 'Xuất phát trước hiệu lệnh, xuất phát khi chưa nhận khăn, không chạy xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy bước nhỏ tại chỗ kết hợp bật cao 25 – 30 lần × 2 lần.',
      'Bài tập 2: Di chuyển ngang bước dồn 4 – 5 m (2 – 4 lần mỗi bên trái/phải).'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Bạn đầu hàng của tổ 1 di chuyển trước. Bài 2, 3: Vận dụng vào vui chơi giữa giờ và hoạt động tập thể.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các bài tập phối hợp biến đổi đội hình; biết và khắc phục được lỗi sai.',
      ht: 'Thực hiện được ít nhất hai cách phối hợp biến đổi đội hình; biết được lỗi sai.',
      cht: 'Chưa thực hiện được bài tập phối hợp biến đổi đội hình.'
    }
  },
  {
    id: 'sgv_g5_c1_b3',
    grade: 5,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 3,
    title: 'Bài 3: Bài tập phối hợp đi đều vòng các hướng',
    periods: 4,
    sgvPages: 'Tr. 33–38',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'đi đều vòng các hướng',
      'đi đều vòng sau',
      'giậm chân tại chỗ, đi đều, đi đều vòng sau',
      'đi đều vòng phải',
      'đi đều vòng trái'
    ],
    objectives: [
      'Biết thực hiện chế độ ăn uống đảm bảo dinh dưỡng trong tập luyện.',
      'Thực hiện được bài tập phối hợp đi đều vòng các hướng và giậm chân tại chỗ, đi đều, đi đều vòng sau.'
    ],
    preparation: [
      'Kẻ sân tập, vẽ ô nhảy tiếp sức, còi, cây nấm đích, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, ép dọc, ép ngang, chạy bước nhỏ, bật cao tại chỗ.',
    warmupGame: {
      name: 'Cây sen',
      purpose: 'Làm nóng cơ thể, rèn sự tập trung chú ý, khả năng phản xạ và tạo hứng thú.',
      preparation: 'Xếp thành vòng tròn, chỉ huy đứng giữa.',
      rules: 'Hô "Nụ sen" (đứng thẳng, úp 2 lòng bàn tay vào nhau); "Hoa sen" (khuỵu gối, 2 tay đặt sát cổ tay, xoè cong như hoa sen); "Lá sen" (đứng thẳng, duỗi tay sang 2 bên xoè bàn tay); "Củ sen" (khuỵu gối, 2 tay đan nắm giơ trước). Sai: nhảy lò cò quanh các bạn 1 vòng.'
    },
    movements: [
      {
        name: 'Bài tập phối hợp đi đều vòng các hướng',
        ttcb: 'Tập hợp đội hình hàng dọc.',
        command: '"Đi đều – Bước!"; "Vòng bên phải – Bước!"; "Vòng bên trái – Bước!"; "Đứng lại – Đứng!"',
        execution: 'Đi đều đúng nhịp 1–2, giữ cự ly hàng dọc; khi nghe động lệnh "Bước!" ở khẩu lệnh vòng phải/trái thì em đầu hàng chuyển hướng vòng 90° sang phải/trái, các em sau đến điểm vòng mới chuyển hướng theo.'
      },
      {
        name: 'Bài tập phối hợp giậm chân tại chỗ, đi đều, đi đều vòng sau',
        ttcb: 'Tập hợp đội hình hàng dọc.',
        command: '"Giậm chân – Giậm!"; "Đi đều – Bước!"; "Bên phải, vòng sau – Bước!" (hoặc "Bên trái, vòng sau – Bước!"); "Đứng lại – Đứng!"',
        execution: 'Thực hiện giậm chân tại chỗ chuyển sang đi đều; khi có khẩu lệnh vòng sau, thực hiện vòng 180° theo hướng bên phải (hoặc bên trái) về hướng ngược lại, giữ đều bước và thẳng hàng.'
      }
    ],
    introQuestions: 'Quan sát tranh SGK và nhận xét sự khác nhau giữa đi đều vòng phải/trái và đi đều vòng sau.',
    formationSteps: 'GV làm mẫu chậm kết hợp phân tích điểm vòng; cho từng tổ và cả lớp tập 2 – 4 lần, sửa sai về nhịp chân và cự ly khi vòng.',
    practiceOrg: 'Tập đồng loạt, tập theo tổ do tổ trưởng điều khiển, tập cặp đôi và trình diễn thi đua giữa các tổ.',
    practiceGame: {
      name: 'Nhảy ô tiếp sức',
      purpose: 'Rèn sức mạnh bật nhảy, sự khéo léo, chính xác và tinh thần đồng đội.',
      preparation: 'Vạch CB cách XP 50 cm, XP cách cây nấm 5 m; ở giữa vẽ 10 ô trống (gồm 2 cặp ô đặt cạnh nhau). Xếp 2 – 4 hàng dọc sau vạch chuẩn bị.',
      rules: 'Khi có hiệu lệnh, số 1 nhảy lò cò 1 chân vào ô đơn, nhảy 2 chân vào cặp ô cạnh nhau, vòng cây nấm chạy về chạm tay số 2 rồi xuống cuối hàng; em cuối giơ tay hô "Hết".',
      fouls: 'Xuất phát trước lệnh, nhảy ra ngoài ô, không nhảy 2 chân ở cặp ô cạnh nhau, không vòng qua cây nấm.'
    },
    fitnessExercises: [
      'Bài tập 1: Giậm chân tại chỗ kết hợp đi đều đánh tay 25 – 30 lần × 2 lần.',
      'Bài tập 2: Nhảy lò cò 10 m × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình B. Bài 2: Sau động lệnh "Bước!", em vòng bên trái – ra sau theo hướng ngược lại, khi đã vòng đúng hướng tiếp tục đi đều thẳng. Bài 3: Chọn C.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng bài tập phối hợp đi đều vòng các hướng và đi đều vòng sau; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được một hoặc cả hai bài tập phối hợp; biết được lỗi sai.',
      cht: 'Chưa thực hiện được bài tập phối hợp đi đều vòng các hướng.'
    }
  },

  // ---------- CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI GẬY (3 BÀI - 7 TIẾT) ----------
  {
    id: 'sgv_g5_c2_b1',
    grade: 5,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 1,
    title: 'Bài 1: Động tác vươn thở, động tác tay, động tác chân với gậy',
    periods: 2,
    sgvPages: 'Tr. 39–44',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'vươn thở, động tác tay, động tác chân với gậy',
      'vươn thở với gậy',
      'động tác tay với gậy',
      'động tác chân với gậy',
      'vươn thở, tay, chân với gậy'
    ],
    objectives: [
      'Biết thực hiện chế độ ăn uống đảm bảo dinh dưỡng trong tập luyện.',
      'Thực hiện được động tác vươn thở, động tác tay, động tác chân với gậy.'
    ],
    preparation: [
      'Sân tập sạch sẽ, gậy thể dục đủ cho mỗi HS, cây nấm, còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, chạy nâng cao đùi tại chỗ.',
    warmupGame: {
      name: 'Ai kéo khoẻ hơn',
      purpose: 'Làm nóng cơ thể, rèn sức mạnh tay, sự khéo léo và tinh thần thi đua.',
      preparation: 'Kẻ hai vạch song song cách nhau 30 – 50 cm; xếp 2 hàng ngang tạo cặp tương đương (nam – nam, nữ – nữ) đứng đối diện sau hai vạch.',
      rules: 'Hai bạn dùng tay thuận nắm cổ tay nhau, khi có lệnh cố gắng kéo để bàn chân đối thủ bước qua 2 vạch sang sân mình là thắng (1 – 3 lần). Bạn thua chạy lò cò 1 vòng.'
    },
    movements: [
      {
        name: 'Động tác vươn thở với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Kiễng hai gót chân, hai tay đưa gậy ra trước, hít sâu vào bằng mũi.\nNhịp 2: Về TTCB, thở ra từ từ bằng miệng.\nNhịp 3: Chân trái bước lên trước, chân phải kiễng gót, hai tay đưa gậy ra trước – lên cao, mắt nhìn theo gậy, hít sâu vào bằng mũi.\nNhịp 4: Về TTCB, thở ra từ từ bằng miệng.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 7 đổi chân.'
      },
      {
        name: 'Động tác tay với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa gậy ra trước.\nNhịp 2: Hai tay đưa gậy lên cao, mắt nhìn theo gậy.\nNhịp 3: Về nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      },
      {
        name: 'Động tác chân với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Chân trái đá sang ngang, hai tay đưa gậy ra trước – lên cao, mắt nhìn theo gậy.\nNhịp 2: Khuỵu gối chân trái, chân phải thẳng, hai tay hạ xuống cầm gậy phía trước ngang vai.\nNhịp 3: Về nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      }
    ],
    introQuestions: 'Quan sát tranh SGK: Cách cầm gậy và vị trí gậy ở từng nhịp của động tác vươn thở, tay, chân như thế nào?',
    formationSteps: 'GV làm mẫu từng động tác và phân tích; cho cả lớp tập từng động tác 2 lần 8 nhịp, sau đó tập liên hoàn 3 động tác và sửa sai.',
    practiceOrg: 'Tập đồng loạt, tập theo tổ/nhóm, cặp đôi sửa sai và trình diễn thi đua giữa các tổ.',
    practiceGame: {
      name: 'Nhảy lò cò tiếp sức',
      purpose: 'Rèn sức mạnh chân, khả năng giữ thăng bằng và tinh thần đồng đội.',
      preparation: 'Vạch CB cách XP 50 cm, XP cách cây nấm 5 m; xếp 2 – 4 hàng dọc sau vạch chuẩn bị.',
      rules: 'Khi có hiệu lệnh, số 1 nhảy lò cò về đích, vòng qua cây nấm, chạy về chạm tay số 2 rồi xuống cuối hàng; lần lượt đến em cuối giơ tay hô "Hết".',
      fouls: 'Xuất phát trước lệnh, đi hoặc chạy thay vì nhảy lò cò, không vòng qua cây nấm.'
    },
    fitnessExercises: [
      'Bài tập 1: Tại chỗ bật chùng gối tách và chụm chân 20 – 25 lần × 2 lần.',
      'Bài tập 2: Chạy tại chỗ gót chạm mông 20 giây × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A (Nhịp 1 động tác tay với gậy); Hình B (Nhịp 2 động tác chân với gậy). Bài 2: Chọn B. Bài 3: Tập giờ giải lao hoặc khi học bài mệt mỏi.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng ba động tác vươn thở, tay, chân với gậy; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được hai hoặc ba động tác với gậy; biết được lỗi sai.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },
  {
    id: 'sgv_g5_c2_b2',
    grade: 5,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 2,
    title: 'Bài 2: Động tác bụng, động tác vặn mình, động tác toàn thân với gậy',
    periods: 3,
    sgvPages: 'Tr. 44–49',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'động tác bụng, động tác vặn mình, động tác toàn thân với gậy',
      'bụng với gậy',
      'vặn mình với gậy',
      'toàn thân với gậy',
      'bụng, vặn mình, toàn thân'
    ],
    objectives: [
      'Biết thực hiện chế độ ăn uống đảm bảo dinh dưỡng trong tập luyện.',
      'Thực hiện được động tác bụng, động tác vặn mình, động tác toàn thân với gậy.'
    ],
    preparation: [
      'Sân tập, gậy thể dục đủ cho mỗi HS, cây nấm đích, còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp; đứng tại chỗ cúi gập thân, vặn mình sang trái, sang phải; chạy chậm theo địa hình tự nhiên.',
    warmupGame: {
      name: 'Đội nào nhanh nhất',
      purpose: 'Làm nóng cơ thể, rèn tốc độ di chuyển ngang và tinh thần tập thể.',
      preparation: 'Mỗi đội xếp 1 hàng ngang, bạn cách bạn 0,5 – 1 m.',
      rules: 'Em đầu hàng bước lên, di chuyển ngang vỗ nhẹ lòng bàn tay từng bạn rồi chạy vòng sau về vị trí ban đầu chạm bạn tiếp theo; lần lượt đến em cuối giơ tay hô "Hết".'
    },
    movements: [
      {
        name: 'Động tác bụng với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng hơn vai, hai tay đưa gậy ra trước – lên cao, mắt nhìn theo gậy.\nNhịp 2: Cúi người, gập thân, hai chân thẳng, hai tay đưa gậy xuống chạm mũi bàn chân, mắt nhìn theo gậy.\nNhịp 3: Về nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      },
      {
        name: 'Động tác vặn mình với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa gậy ra trước.\nNhịp 2: Giữ nguyên chân, vặn mình sang trái, hai tay cầm gậy đưa ngang sang trái – ra sau, mắt nhìn theo gậy.\nNhịp 3: Về nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân, nhịp 6 đổi hướng vặn mình sang phải.'
      },
      {
        name: 'Động tác toàn thân với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Khuỵu gối, thẳng lưng, hai tay đưa gậy ra trước.\nNhịp 2: Duỗi gối, cúi người, gập thân, hai chân thẳng, hai tay đưa gậy xuống chạm mũi bàn chân, mắt nhìn theo gậy.\nNhịp 3: Đứng thẳng, chân trái đưa ra sau, kiễng gót, tì mũi bàn chân, trọng tâm dồn vào chân phải, hai tay đưa gậy ra trước – lên cao, mắt nhìn theo gậy.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 7 đổi chân.'
      }
    ],
    introQuestions: 'So sánh tư thế hai chân ở nhịp 2 động tác bụng với gậy và nhịp 2 động tác toàn thân với gậy.',
    formationSteps: 'GV làm mẫu, phân tích rõ biên độ gập thân và vặn mình; cho cả lớp tập từng động tác và tập liên hoàn 2 lần 8 nhịp.',
    practiceOrg: 'Tập đồng loạt, theo tổ/nhóm, cặp đôi sửa sai và trình diễn thi đua giữa các tổ.',
    practiceGame: {
      name: 'Trao gậy tiếp sức',
      purpose: 'Rèn tốc độ chạy, kĩ năng trao nhận gậy khéo léo và tinh thần đồng đội.',
      preparation: 'Vạch CB cách XP 50 cm, XP cách cây nấm 10 – 15 m; xếp 2 – 4 hàng dọc, mỗi em đầu hàng cầm 1 gậy.',
      rules: 'Khi có hiệu lệnh, số 1 cầm gậy chạy nhanh vòng qua cây nấm về trao gậy cho số 2 rồi xuống cuối hàng; lần lượt đến em cuối giơ gậy lên cao hô "Hết".',
      fouls: 'Xuất phát trước hiệu lệnh hoặc khi chưa nhận gậy, không vòng qua cây nấm.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy nâng cao đùi 15 – 20 giây × 2 lần.',
      'Bài tập 2: Nằm sấp chống hai tay giữ tư thế 30 giây – 1 phút × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A tác động thân mình (cột sống), Hình B tác động lưng và bụng, Hình C tác động toàn thân. Bài 2: Nhịp 2 bụng với gậy hai chân rộng hơn vai còn nhịp 2 toàn thân với gậy hai chân khép.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng ba động tác bụng, vặn mình, toàn thân với gậy; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được hai hoặc ba động tác với gậy; biết được lỗi sai.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },
  {
    id: 'sgv_g5_c2_b3',
    grade: 5,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 3,
    title: 'Bài 3: Động tác nhảy, động tác điều hoà với gậy',
    periods: 2,
    sgvPages: 'Tr. 50–54',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'động tác nhảy, động tác điều hoà với gậy',
      'động tác nhảy, động tác điều hòa với gậy',
      'động tác nhảy với gậy',
      'động tác điều hoà với gậy',
      'động tác điều hòa với gậy',
      'nhảy, điều hoà với gậy'
    ],
    objectives: [
      'Biết thực hiện chế độ ăn uống đảm bảo dinh dưỡng trong tập luyện.',
      'Thực hiện được động tác nhảy, động tác điều hoà với gậy và hoàn thiện bài thể dục 8 động tác với gậy.'
    ],
    preparation: [
      'Sân tập sạch sẽ, gậy thể dục đủ cho mỗi HS, còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp; giậm chân tại chỗ, vỗ tay; chạy một vòng quanh sân tập.',
    warmupGame: {
      name: 'Người thừa thứ hai',
      purpose: 'Làm nóng cơ thể, rèn tốc độ chạy, phản xạ nhanh và tạo không khí sôi nổi.',
      preparation: 'Đứng vòng tròn cách nhau 1 sải tay, mặt quay vào trong; 2 em đuổi bắt đứng ngoài vòng tròn cách nhau 2 – 3 m.',
      rules: 'Em chạy và em đuổi chạy ngược chiều kim đồng hồ ngoài vòng tròn. Em chạy đứng vào trước mặt bạn nào thì bạn đứng sau lập tức thành "người thừa thứ hai" và phải chạy đuổi ngược lại.'
    },
    movements: [
      {
        name: 'Động tác nhảy với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Bật nhảy tách chân, khi rơi xuống hai chân rộng bằng vai, hai tay đưa gậy lên, gập khuỷu tay.\nNhịp 2: Bật nhảy chụm chân, khi rơi xuống hai chân đặt cạnh nhau, hai tay đưa gậy lên cao, mắt nhìn theo gậy.\nNhịp 3: Về nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.'
      },
      {
        name: 'Động tác điều hoà với gậy',
        ttcb: 'Đứng thẳng, hai tay cầm gậy trước đùi.',
        execution: 'Nhịp 1: Nâng đùi chân trái lên, cẳng chân thả lỏng, hai tay đưa gậy ra trước.\nNhịp 2: Về TTCB.\nNhịp 3: Nâng đùi chân phải lên, cẳng chân thả lỏng, hai tay đưa gậy ra trước – lên cao, mắt nhìn theo gậy.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5, 7 đổi chân.'
      }
    ],
    introQuestions: 'Nhận xét nhịp độ và mục đích của động tác nhảy so với động tác điều hoà với gậy.',
    formationSteps: 'GV làm mẫu, hướng dẫn bật nhảy nhẹ nhàng bằng mũi bàn chân và thả lỏng nhịp nhàng khi điều hoà; tập 2 lần 8 nhịp và ghép liên hoàn bài thể dục với gậy.',
    practiceOrg: 'Tập đồng loạt, tập theo tổ/nhóm, cặp đôi và tổ chức trình diễn thi đua toàn bài thể dục với gậy.',
    practiceGame: {
      name: 'Con sâu đo',
      purpose: 'Rèn sức mạnh tay, cơ bụng, sự dẻo dai và phối hợp khéo léo.',
      preparation: 'Vạch CB cách XP 1 m, XP cách vạch đích 7 – 10 m; xếp 2 – 4 hàng dọc.',
      rules: 'Khi có hiệu lệnh, số 1 ngồi hai tay chống sau, mông không chạm sàn, dùng tay và chân di chuyển tới vạch đích rồi đứng dậy chạy về chạm đầu gối bạn tiếp theo; em cuối hô "Hết".',
      fouls: 'Xuất phát trước lệnh, không di chuyển bằng cả tay và chân, đứng lên trước khi tới vạch đích.'
    },
    fitnessExercises: [
      'Bài tập 1: Ngồi xuống đứng lên 30 – 40 lần × 2 lần.',
      'Bài tập 2: Ngồi bệt tay chống sau nâng hạ hai chân 20 – 25 lần × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A giúp điều hoà cơ thể về trạng thái bình thường; Hình B tác động sức mạnh hai chân. Bài 2: Chọn D.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác nhảy và động tác điều hoà với gậy; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được một hoặc cả hai động tác nhảy, điều hoà với gậy; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  // ---------- CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN (4 BÀI - 24 TIẾT) ----------
  {
    id: 'sgv_g5_c3_b1',
    grade: 5,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 1,
    title: 'Bài 1: Bài tập rèn luyện kĩ năng lăn',
    periods: 6,
    sgvPages: 'Tr. 55–61',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'kĩ năng lăn',
      'kỹ năng lăn',
      'lăn phải nửa vòng',
      'lăn trái nửa vòng',
      'lăn phải một vòng',
      'lăn trái một vòng',
      'lăn nửa vòng',
      'lăn một vòng'
    ],
    objectives: [
      'Thực hiện được kĩ năng lăn phải/trái nửa vòng và lăn phải/trái một vòng đúng tư thế, an toàn.'
    ],
    preparation: [
      'Thảm thể dục (đệm tập) sạch sẽ, an toàn; còi, tranh ảnh SGK, phấn vẽ ô.',
      'Trang phục thể thao gọn gàng, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, ép dọc, ép ngang; chạy 1 vòng quanh sân.',
    warmupGame: {
      name: 'Kết tượng nhóm ba, nhóm năm',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nhanh, tinh thần tập thể và tạo không khí vui vẻ.',
      preparation: 'Đứng vòng tròn di chuyển ngược chiều kim đồng hồ kết hợp vỗ tay.',
      rules: 'Chỉ huy hô "Kết tượng nhóm ba" (hoặc "nhóm năm"), HS nhanh chóng kết thành nhóm 3 (hoặc 5) người và giữ nguyên tư thế như pho tượng cho đến lệnh "Thôi!". Ai không kết được nhóm chạy len lỏi giữa các nhóm không chạm vào tượng.'
    },
    movements: [
      {
        name: 'Lăn phải nửa vòng',
        ttcb: 'Nằm sấp, khép chân, hai tay thẳng áp sát tai, bàn tay sấp.',
        execution: 'Từ TTCB, nghiêng người sang phải, tay trái co và đẩy người sang bên phải thành tư thế nằm ngửa.'
      },
      {
        name: 'Lăn trái nửa vòng',
        ttcb: 'Nằm sấp, khép chân, hai tay thẳng áp sát tai, bàn tay sấp.',
        execution: 'Từ TTCB, nghiêng người sang trái, tay phải co và đẩy người sang bên trái thành tư thế nằm ngửa.'
      },
      {
        name: 'Lăn phải một vòng',
        ttcb: 'Nằm ngửa, khép chân, hai tay thẳng áp sát tai, bàn tay ngửa.',
        execution: 'Từ TTCB, dùng lực của thân lăn sang phải một vòng về TTCB.'
      },
      {
        name: 'Lăn trái một vòng',
        ttcb: 'Nằm ngửa, khép chân, hai tay thẳng áp sát tai, bàn tay ngửa.',
        execution: 'Từ TTCB, dùng lực của thân lăn sang trái một vòng về TTCB.'
      }
    ],
    introQuestions: 'Phân biệt tư thế chuẩn bị và góc xoay của lăn nửa vòng so với lăn một vòng.',
    formationSteps: 'GV làm mẫu trên đệm; cho HS lần lượt thực hiện lăn nửa vòng rồi lăn một vòng, chú ý giữ thẳng người, khép chân và tay sát tai.',
    practiceOrg: 'Chia tổ luyện tập lần lượt trên từng thảm đệm, có bạn quan sát hỗ trợ an toàn; cuối tiết trình diễn thi đua.',
    practiceGame: {
      name: 'Chân tay khéo khoẻ',
      purpose: 'Rèn sức mạnh bật nhảy, khả năng định hướng và phối hợp khéo léo tay chân.',
      preparation: 'Vạch CB cách XP 50 cm, XP cách đích 5 m; ở giữa vẽ 15 ô vuông (5 × 3, cạnh 30 cm) có vẽ hình bàn tay/bàn chân.',
      rules: 'Khi có hiệu lệnh, số 1 bật nhảy đặt chân và chạm bàn tay đúng hình vẽ qua các hàng ô, vòng qua vạch đích chạy về chạm tay bạn tiếp theo rồi xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Nằm sấp chống tay (tuỳ sức).',
      'Bài tập 2: Chạy địa hình tự nhiên quanh sân.',
      'Bài tập 3: Nhảy dây qua từng chân 1 phút.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Lăn trái nửa vòng là lăn cơ thể sang trái 90° (từ nằm sấp sang nằm ngửa hoặc ngược lại); lăn trái một vòng là lăn 180° (từ nằm ngửa/sấp lăn sang trái một vòng về tư thế ban đầu).',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các kĩ năng lăn phải/trái nửa vòng và một vòng; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được ít nhất hai kĩ năng lăn; biết được lỗi sai.',
      cht: 'Chưa thực hiện được kĩ năng lăn.'
    }
  },
  {
    id: 'sgv_g5_c3_b2',
    grade: 5,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 2,
    title: 'Bài 2: Bài tập rèn luyện kĩ năng lộn xuôi',
    periods: 6,
    sgvPages: 'Tr. 61–66',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'kĩ năng lộn xuôi',
      'kỹ năng lộn xuôi',
      'lộn xuôi'
    ],
    objectives: [
      'Thực hiện được kĩ năng lộn xuôi đúng kĩ thuật, biết cúi đầu thu cằm và cuộn tròn thân bảo đảm an toàn.'
    ],
    preparation: [
      'Thảm thể dục dày, êm, sạch sẽ; vòng tròn, cây nấm đích, còi, tranh ảnh SGK.',
      'Trang phục thể thao gọn gàng.'
    ],
    warmupExercises: 'Xoay các khớp (chú ý khởi động kỹ khớp cổ, vai, cổ tay, lưng), ép dọc, ép ngang; chạy 1 vòng quanh sân.',
    warmupGame: {
      name: 'Ai nhanh và đúng',
      purpose: 'Làm nóng cơ thể, rèn phản xạ trí nhớ và sự linh hoạt các nhóm cơ thân mình.',
      preparation: 'Đứng vòng tròn cách nhau 1 sải tay.',
      rules: 'Chỉ huy hô số: Số 1 (gập thân về trước), Số 2 (ngả thân ra sau), Số 3 (tiến 1 bước), Số 4 (lùi 1 bước), Số 5 (đứng tại chỗ, 2 tay lên cao nghiêng người 2 bên). Sai: nhảy lò cò 1 vòng.'
    },
    movements: [
      {
        name: 'Lộn xuôi',
        ttcb: 'Ngồi kiễng gót, hai tay chống trước, các ngón tay xoè rộng trên thảm.',
        execution: 'Từ TTCB, chuyển trọng tâm về hai tay, đồng thời gập hai khuỷu tay, cúi đầu về trước, thực hiện lộn (đầu tiên là vùng chẩm tiếp xúc với thảm, rồi đến vai). Khi vai chạm thảm, nhanh chóng co gối cuộn tròn thân lộn người về trước, hai tay ôm gối, về TTCB.'
      }
    ],
    introQuestions: 'Khi thực hiện lộn xuôi, bộ phận nào của đầu tiếp xúc với thảm trước? Vì sao phải cúi đầu và co gối cuộn tròn thân?',
    formationSteps: 'GV làm mẫu kết hợp hướng dẫn kĩ thuật bảo hiểm (đỡ gáy/lưng); cho HS tập lăn bập bênh cuộn tròn thân trước khi thực hiện lộn xuôi trên đệm có GV hỗ trợ.',
    practiceOrg: 'Chia tổ tập lần lượt từng em trên thảm đệm có bảo hiểm an toàn; tổ chức nhận xét và trình diễn.',
    practiceGame: {
      name: 'Tuyển phi công',
      purpose: 'Rèn khả năng thăng bằng tiền đình, định hướng không gian và sự nhanh nhẹn.',
      preparation: 'Vạch CB cách XP 50 cm, XP cách cây nấm 10 m, ở giữa đặt 2 vòng tròn cách nhau 3 m.',
      rules: 'Khi có hiệu lệnh, số 1 chạy đến vòng 1 kiễng gót, hai tay dang ngang xoay 1 vòng từ phải sang trái; chạy đến vòng 2 xoay 1 vòng từ trái sang phải; vòng qua cây nấm chạy về chạm tay bạn tiếp theo rồi xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Đi bằng 2 chân 2 tay tuỳ sức.',
      'Bài tập 2: Chạy địa hình tự nhiên.',
      'Bài tập 3: Nhảy dây chụm chân 1 phút.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Chọn C. Bài 2: Rèn kĩ năng lộn xuôi giúp giảm chóng mặt, bớt say tàu xe và hình thành phản xạ cuộn người bảo vệ khi vấp ngã.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng kĩ năng lộn xuôi (biết cúi đầu, tiếp xúc vùng chẩm – vai, cuộn tròn thân về TTCB); biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được kĩ năng lộn xuôi (có thể cần hỗ trợ nhẹ); biết được lỗi sai.',
      cht: 'Chưa thực hiện được kĩ năng lộn xuôi.'
    }
  },
  {
    id: 'sgv_g5_c3_b3',
    grade: 5,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 3,
    title: 'Bài 3: Bài tập rèn luyện kĩ năng leo',
    periods: 6,
    sgvPages: 'Tr. 66–72',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'kĩ năng leo',
      'kỹ năng leo',
      'leo từng chân',
      'leo đổi chân luân phiên',
      'thang chữ a'
    ],
    objectives: [
      'Thực hiện được kĩ năng leo từng chân và leo đổi chân luân phiên lên, xuống thang chữ A an toàn.'
    ],
    preparation: [
      'Thang chữ A vững chắc có trải đệm an toàn hai bên; cây nấm đích, còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập bám tốt.'
    ],
    warmupExercises: 'Xoay các khớp, ép dọc, ép ngang; chạy tại chỗ đá lăng cẳng chân ra trước, chuyển gót chạm mông.',
    warmupGame: {
      name: 'Cùng nhau ta đi lên',
      purpose: 'Làm nóng cơ thể, tăng cường phối hợp tay chân và tạo hứng thú.',
      preparation: 'Vạch xuất phát cách vạch đích 15 m, chia làm 3 đoạn bằng nhau.',
      rules: 'Đoạn 1 đi bộ tự nhiên; đoạn 2 đi như đạp xe đạp (2 tay cầm ghi đông, gối luân phiên co cao); đoạn 3 đi kết hợp 2 tay như đang bơi.'
    },
    movements: [
      {
        name: 'Leo từng chân lên, xuống thang chữ A',
        ttcb: 'Đứng tự nhiên trước thang chữ A.',
        execution: 'Leo lên: Hai tay bám bậc thang vừa tầm, đặt chân phải (trái) lên bậc đầu tiên, co tay giữ chặt, duỗi thẳng chân nâng người, đưa chân kia đặt cạnh; tiếp tục lên từng chân cho đến khi hai tay chạm đỉnh thang, đỉnh thang ngang đùi.\nLeo xuống: Hạ chân phải (trái) xuống 1 bậc rồi hạ chân kia đặt cạnh, hạ từng tay nắm bậc thấp hơn cho đến khi chạm đất về TTCB.'
      },
      {
        name: 'Leo đổi chân luân phiên lên, xuống thang chữ A',
        ttcb: 'Đứng tự nhiên trước thang chữ A.',
        execution: 'Leo lên: Hai tay bám bậc vừa tầm, đặt chân phải (trái) lên bậc đầu, tay phải (trái) với giữ bậc tiếp theo, duỗi chân nâng cơ thể; tiếp tục đặt chân trái (phải) lên bậc tiếp theo và tay trái (phải) chuyển lên bậc cao hơn cho đến khi đỉnh thang ngang đùi.\nLeo xuống: Hạ chân phải (trái) và tay phải (trái) xuống 1 bậc, sau đó hạ chân trái (phải) và tay trái (phải) xuống bậc tiếp theo cho đến khi chạm đất về TTCB.'
      }
    ],
    introQuestions: 'Phân biệt cách đặt chân và tay khi leo từng chân so với leo đổi chân luân phiên trên thang chữ A.',
    formationSteps: 'GV làm mẫu, nhấn mạnh nguyên tắc 3 điểm tựa và nắm chắc bậc thang; cho HS tập từng người có GV/bạn đứng bảo hiểm sát thang.',
    practiceOrg: 'Chia tổ lần lượt thực hiện tại khu vực thang chữ A có trải đệm bảo vệ; quan sát sửa sai và bảo đảm an toàn tuyệt đối.',
    practiceGame: {
      name: 'Đội nào nhanh hơn',
      purpose: 'Rèn sức mạnh chân, kĩ năng bật nhảy và tinh thần đồng đội.',
      preparation: 'Vạch CB cách XP 50 cm, CB cách cây nấm 10 – 12 m chia làm 3 đoạn.',
      rules: 'Khi có hiệu lệnh, số 1 thực hiện: đoạn 1 nhảy lò cò, đoạn 2 bật nhảy 2 chân, đoạn 3 chạy vòng cây nấm về chạm tay bạn tiếp theo rồi xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Nằm sấp chống tay 5 lần.',
      'Bài tập 2: Chạy tại chỗ co gối.',
      'Bài tập 3: Nhảy dây qua từng chân 1 phút.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Leo từng chân xuống là hạ từng chân xuống cùng 1 bậc thang rồi hạ từng tay vào cùng 1 bậc thấp hơn; leo đổi chân luân phiên xuống là hạ đồng thời chân và tay cùng bên xuống 1 bậc rồi hạ chân và tay kia xuống bậc tiếp theo.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng kĩ năng leo từng chân và leo đổi chân luân phiên lên, xuống thang chữ A an toàn; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được một hoặc cả hai cách leo thang chữ A; biết được lỗi sai.',
      cht: 'Chưa thực hiện được kĩ năng leo thang chữ A.'
    }
  },
  {
    id: 'sgv_g5_c3_b4',
    grade: 5,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 4,
    title: 'Bài 4: Bài tập rèn luyện kĩ năng trèo',
    periods: 6,
    sgvPages: 'Tr. 72–77',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'kĩ năng trèo',
      'kỹ năng trèo',
      'trèo qua vật cản',
      'trèo qua thang chữ a',
      'phối hợp kĩ năng leo, trèo',
      'leo, trèo'
    ],
    objectives: [
      'Thực hiện được kĩ năng trèo qua vật cản, trèo qua thang chữ A và bài tập phối hợp kĩ năng leo, trèo an toàn.'
    ],
    preparation: [
      'Vật cản an toàn, thang chữ A có trải đệm bảo vệ, 2 giỏ đựng "báu vật", cây nấm đích, còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập bám tốt.'
    ],
    warmupExercises: 'Xoay các khớp, ép dọc, ép ngang; chạy theo vòng tròn, vỗ tay.',
    warmupGame: {
      name: 'Di chuyển và dừng',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nhanh, khả năng kiểm soát tư thế và tạo hứng thú.',
      preparation: 'Đứng trong vòng tròn rộng.',
      rules: 'Nghe 1 tiếng còi ("Bắt đầu"): di chuyển tự do trong vòng tròn không va chạm nhau; nghe 2 tiếng còi ("Dừng lại"): lập tức dừng đứng yên giữ nguyên tư thế. Sai: chạy lò cò 1 vòng.'
    },
    movements: [
      {
        name: 'Trèo qua vật cản',
        ttcb: 'Đứng tự nhiên bên cạnh vật cản.',
        execution: 'Hai tay ôm và vắt một chân qua vật cản; đưa chân kia sang theo rồi với chân đứng xuống sàn; khi đứng vững thả lỏng tay thành tư thế đứng thẳng.'
      },
      {
        name: 'Trèo qua thang chữ A',
        ttcb: 'Đứng tự nhiên trước thang chữ A.',
        execution: 'Leo lên thang chữ A đến bậc cao nhất ngang đùi, chuyển hai tay nắm chặt một đầu bậc thang bên trái (phải), đưa chân phải (trái) sang bậc thang đối diện; chuyển tay trái (phải) về đầu bậc thang còn lại – hai tay nắm chặt hai đầu bậc thang, đưa chân còn lại sang cùng chân kia và leo xuống thang chữ A.'
      },
      {
        name: 'Bài tập phối hợp kĩ năng leo, trèo',
        ttcb: 'Đứng tự nhiên trước vật cản.',
        execution: 'Di chuyển theo đường thẳng gặp vật cản thì trèo qua, tiếp tục đến thang chữ A thực hiện leo lên, trèo qua và leo xuống.'
      }
    ],
    introQuestions: 'Quan sát tranh SGK: Khi chuyển chân qua đỉnh thang chữ A, hai tay cần bám vị trí nào để bảo đảm an toàn?',
    formationSteps: 'GV làm mẫu, nhấn mạnh thao tác nắm chắc đầu bậc thang khi chuyển chân; cho từng HS tập có GV trực tiếp bảo hiểm.',
    practiceOrg: 'Chia tổ luân phiên tập trèo qua vật cản, trèo qua thang chữ A và bài tập phối hợp leo – trèo dưới sự giám sát an toàn của GV.',
    practiceGame: {
      name: 'Chuyển kho báu',
      purpose: 'Rèn tốc độ, sự khéo léo và tinh thần hợp tác đồng đội.',
      preparation: 'Vạch CB cách XP 50 cm, XP cách cây nấm 10 m; ở giữa đặt 2 giỏ (giỏ 1 đựng các "báu vật", giỏ 2 để trống).',
      rules: 'Khi có hiệu lệnh, số 1 chạy lên nhặt 1 "báu vật" từ giỏ 1 đặt vào giỏ 2, vòng qua cây nấm chạy về chạm tay số 2 rồi xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Đi bằng 2 chân 2 tay.',
      'Bài tập 2: Bật đổi chân 1 phút.',
      'Bài tập 3: Nhảy dây chụm chân 1 phút.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A (Trèo qua thang chữ A), Hình B (Trèo qua vật cản). Bài 2: Em vận dụng động tác trèo qua vật cản trong tình huống thực tế an toàn.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng kĩ năng trèo qua vật cản, trèo qua thang chữ A và bài tập phối hợp leo, trèo an toàn; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được một hoặc hai kĩ năng trèo; biết được lỗi sai.',
      cht: 'Chưa thực hiện được kĩ năng trèo.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN — CHỦ ĐỀ 1: MÔN BÓNG RỔ (3 BÀI - 18 TIẾT) ----------
  {
    id: 'sgv_g5_br_b1',
    grade: 5,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 1,
    title: 'Bài 1: Dẫn bóng thay đổi tốc độ, dẫn bóng theo đường vòng',
    periods: 6,
    sgvPages: 'Tr. 78–83',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'dẫn bóng thay đổi tốc độ',
      'dẫn bóng theo đường vòng',
      'đường vòng bên phải',
      'đường vòng bên trái'
    ],
    objectives: [
      'Thực hiện được kĩ thuật dẫn bóng thay đổi tốc độ và dẫn bóng theo đường vòng bên phải, bên trái trong bóng rổ.'
    ],
    preparation: [
      'Sân bóng rổ, bóng rổ đủ cho HS, phấn vẽ hình số 8 (2 vòng tròn r = 150 cm), còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, chạy tại chỗ + khởi động với bóng (chuyền bóng từ dưới lên trên – ngang đầu; dẫn bóng hình chữ V tại chỗ; chuyền bóng vòng quanh chân).',
    warmupGame: {
      name: 'Làm theo chỉ huy',
      purpose: 'Làm nóng cơ thể, tăng cảm giác bóng và khả năng quan sát, phản xạ.',
      preparation: 'Đứng vòng tròn, chỉ huy cầm bóng rổ đứng ở giữa.',
      rules: 'Chỉ huy thực hiện các động tác bổ trợ với bóng, cả lớp thực hiện theo. Ai làm sai nhảy lò cò 1 vòng.'
    },
    movements: [
      {
        name: 'Dẫn bóng thay đổi tốc độ',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Đưa bóng về một tay, dẫn bóng lên trước thay đổi tốc độ. Khi dẫn bóng chậm, điểm tiếp xúc tay ở trên bóng và điểm bóng chạm sân gần người; khi dẫn bóng nhanh, điểm tiếp xúc ở nửa sau bóng, điểm bóng chạm sân xa người.'
      },
      {
        name: 'Dẫn bóng theo đường vòng bên phải',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Đưa bóng về tay trái, dẫn bóng lên trước, tay tiếp xúc nửa sau và hơi sang trái bóng, chân và thân hướng theo đường vòng bên phải.'
      },
      {
        name: 'Dẫn bóng theo đường vòng bên trái',
        ttcb: 'Đứng chân trước chân sau, hai tay cầm bóng trước bụng.',
        execution: 'Đưa bóng về tay phải, dẫn bóng lên trước, tay tiếp xúc nửa sau và hơi sang phải bóng, chân và thân hướng theo đường vòng bên trái.'
      }
    ],
    introQuestions: 'Điểm tiếp xúc của tay trên bóng khác nhau như thế nào giữa dẫn bóng chậm, dẫn bóng nhanh và dẫn bóng theo đường vòng?',
    formationSteps: 'GV làm mẫu, phân tích điểm tiếp xúc trên bóng; cho cả lớp tập dẫn bóng thay đổi tốc độ và dẫn bóng theo đường vòng phải/trái 3 – 5 lần.',
    practiceOrg: 'Tập đồng loạt, tập theo tổ/nhóm, cặp đôi và thi đua dẫn bóng đúng kĩ thuật.',
    practiceGame: {
      name: 'Dẫn bóng theo hình số 8 tiếp sức',
      purpose: 'Rèn kĩ năng dẫn bóng theo đường vòng linh hoạt, nhanh nhẹn và tinh thần đồng đội.',
      preparation: 'Vạch CB cách XP 50 cm; cách vạch XP 1 m vẽ 2 vòng tròn bán kính 150 cm tiếp xúc nhau tạo hình số 8.',
      rules: 'Khi có hiệu lệnh, em đầu hàng dẫn bóng di chuyển theo đường hình số 8 rồi chạy về trao bóng cho bạn tiếp theo và xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Dẫn bóng nhanh 25 m × 2 lần.',
      'Bài tập 2: Chạy đổi hướng 15 – 20 m × 2 lần.',
      'Bài tập 3: Nhảy dây tốc độ nhanh 20 giây × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Dẫn bóng thẳng tay tiếp xúc nửa sau bóng; dẫn bóng đường vòng tay tiếp xúc nửa sau và hơi sang trái (vòng phải) hoặc hơi sang phải (vòng trái) của bóng.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng dẫn bóng thay đổi tốc độ và dẫn bóng theo đường vòng phải/trái; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được một hoặc cả hai kĩ thuật dẫn bóng; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác dẫn bóng.'
    }
  },
  {
    id: 'sgv_g5_br_b2',
    grade: 5,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 2,
    title: 'Bài 2: Động tác chuyền, bắt bóng bằng hai tay trên cao',
    periods: 4,
    sgvPages: 'Tr. 83–88',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'chuyền, bắt bóng bằng hai tay trên cao',
      'chuyền bóng bằng hai tay trên cao',
      'bắt bóng bằng hai tay trên cao'
    ],
    objectives: [
      'Thực hiện được động tác chuyền bóng và bắt bóng bằng hai tay trên cao trong bóng rổ.'
    ],
    preparation: [
      'Sân bóng rổ, bóng rổ, kẻ 2 vạch A – B cách nhau 3 – 4 m, còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, giậm chân vỗ tay + khởi động với bóng (chuyền bóng quanh thân, lăn bóng qua 2 chân, tung bóng cao bắt bóng nảy).',
    warmupGame: {
      name: 'Chuyền bóng qua đầu và qua hai chân',
      purpose: 'Làm nóng cơ thể, rèn sự linh hoạt của lưng – tay và tinh thần phối hợp đồng đội.',
      preparation: 'Xếp 2 – 4 hàng dọc, mỗi em đầu hàng cầm 1 quả bóng rổ.',
      rules: 'Khi có hiệu lệnh, số 1 chuyền bóng qua đầu cho số 2, số 2 cúi đưa bóng qua giữa hai chân cho số 3 luân phiên đến hết hàng; em cuối chạy lên đầu hàng giơ bóng hô "Xong".'
    },
    movements: [
      {
        name: 'Chuyền bóng bằng hai tay trên cao',
        ttcb: 'Đứng chân trước chân sau, hai gối hơi khuỵu, hai tay cầm bóng trước bụng.',
        execution: 'Hai tay đưa bóng từ dưới lên trên, khi đến ngang đầu, dùng lực đạp hai chân, vươn người ra trước và duỗi thẳng hai tay từ sau ra trước – lên cao chuyền bóng đi.'
      },
      {
        name: 'Bắt bóng bằng hai tay trên cao',
        ttcb: 'Đứng chân trước chân sau, hai gối hơi khuỵu, hai tay co tự nhiên, bàn tay mở, mắt hướng bóng đến.',
        execution: 'Khi bóng đến, hai tay đưa lên cao trên đầu, hai bàn tay tạo hình túi bắt bóng, sau đó nhanh chóng kéo bóng về trước ngực.'
      }
    ],
    introQuestions: 'Quan sát tranh SGK: Khi bắt bóng trên cao, hai bàn tay mở thế nào và thu bóng về đâu?',
    formationSteps: 'GV làm mẫu; cho cả lớp tập mô phỏng không bóng, sau đó ghép cặp chuyền – bắt bóng bằng hai tay trên cao ở cự ly 3 – 4 m.',
    practiceOrg: 'Tập đồng loạt không bóng, tập theo cặp đôi và theo nhóm/tổ tự sửa sai; cuối tiết thi đua.',
    practiceGame: {
      name: 'Chuyền, bắt bóng nhanh',
      purpose: 'Rèn kĩ thuật chuyền, bắt bóng bằng hai tay trên cao nhanh, chính xác và phối hợp đồng đội.',
      preparation: 'Kẻ hai vạch A, B cách nhau 3 – 4 m; mỗi đội xếp 2 hàng dọc đối diện sau hai vạch.',
      rules: 'Khi có hiệu lệnh, số 1 bên A chuyền bóng trên cao cho số 1 bên B rồi chạy xuống cuối hàng B; số 1 bên B bắt bóng chuyền cho số 2 bên A rồi xuống cuối hàng A; tiếp tục đến khi mỗi bạn thực hiện đủ 2 lần chuyền.'
    },
    fitnessExercises: [
      'Bài tập 1: Nằm sấp chống đẩy 10 – 15 lần × 2 lần.',
      'Bài tập 2: Chuyền bóng trúng đích 30 giây × 2 lần.',
      'Bài tập 3: Bật bục cao 30 cm đổi chân 30 giây × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình vẽ mô tả hai bạn đang thực hiện động tác chuyền, bắt bóng bằng hai tay trên cao.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác chuyền và bắt bóng bằng hai tay trên cao; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được động tác chuyền, bắt bóng bằng hai tay trên cao; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác chuyền, bắt bóng bằng hai tay trên cao.'
    }
  },
  {
    id: 'sgv_g5_br_b3',
    grade: 5,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 3,
    title: 'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai',
    periods: 8,
    sgvPages: 'Tr. 88–93',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'hai bước ném rổ bằng một tay trên vai',
      'ném rổ bằng một tay trên vai',
      'hai bước ném rổ'
    ],
    objectives: [
      'Thực hiện được động tác hai bước ném rổ bằng một tay trên vai trong bóng rổ.'
    ],
    preparation: [
      'Sân bóng rổ, bảng rổ phù hợp chiều cao HS lớp 5, bóng rổ, còi, tranh ảnh SGK.',
      'Trang phục thể thao, giày tập.'
    ],
    warmupExercises: 'Xoay các khớp, chạy vòng tròn vỗ tay + khởi động với bóng (chuyền bóng qua 2 chân, di chuyển chuyền bóng, hai người lăn bóng qua lại).',
    warmupGame: {
      name: 'Phản xạ nhanh',
      purpose: 'Làm nóng cơ thể, rèn phản xạ phối hợp quan sát và định hướng trái – phải.',
      preparation: 'Đứng thành vòng tròn, chỉ huy cầm bóng đứng ở giữa.',
      rules: 'Chỉ huy chuyền bóng cho 1 em bất kì; em đứng bên phải người bắt bóng giơ tay trái lên cao, em đứng bên trái người bắt bóng giơ tay phải lên cao. Làm sai nhảy lò cò 1 vòng.'
    },
    movements: [
      {
        name: 'Hai bước ném rổ bằng một tay trên vai',
        ttcb: 'Đứng chân trái (phải) trước, chân phải (trái) sau, hai tay cầm bóng trước bụng.',
        execution: 'Chuyển bóng qua tay phải (trái) đập bóng xuống sân, đồng thời hai chân đạp mạnh đưa người ra trước – lên cao, hai tay bắt bóng thu về trước bụng và rơi xuống sân bằng chân phải (trái). Chân trái (phải) bước tiếp 1 bước ngắn thực hiện giậm nhảy, đùi chân phải (trái) nâng lên cao – ra trước, kết hợp hai tay đưa bóng lên trên vai. Khi ở điểm cao nhất duỗi cẳng tay ném bóng vào rổ. Kết thúc hạ đùi rơi xuống sân bằng hai chân cùng lúc.'
      }
    ],
    introQuestions: 'So sánh điểm khác nhau giữa tại chỗ ném rổ và hai bước ném rổ bằng một tay trên vai.',
    formationSteps: 'GV làm mẫu; cho HS tập phân chia từng nhịp bước chân (bước dài – bước ngắn giậm nhảy – nâng đùi) không bóng, sau đó ghép dẫn bóng hai bước ném rổ.',
    practiceOrg: 'Tập không bóng đồng loạt, sau đó chia tổ luyện tập hai bước ném rổ tại bảng rổ và thi đua giữa các tổ.',
    practiceGame: {
      name: 'Tiếp sức ném rổ',
      purpose: 'Rèn kĩ thuật hai bước ném rổ bằng một tay trên vai trong điều kiện thi đua và tinh thần đồng đội.',
      preparation: 'Kẻ vạch xuất phát cách bảng rổ 5 m; xếp hàng dọc sau vạch xuất phát, em đầu hàng cầm bóng.',
      rules: 'Khi có hiệu lệnh, số 1 dẫn bóng thực hiện hai bước ném rổ bằng một tay trên vai, nhặt bóng chuyền về cho số 2 rồi xuống cuối hàng.'
    },
    fitnessExercises: [
      'Bài tập 1: Nằm ngửa gập bụng 15 lần × 2 lần.',
      'Bài tập 2: Chạy dích dắc 20 m × 2 lần.',
      'Bài tập 3: Bật nhảy tiến lùi qua vật cản cao 30 cm 20 giây × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Tại chỗ ném rổ là đứng tại chỗ cầm bóng ném vào rổ; hai bước ném rổ là bắt bóng di chuyển 2 bước ném bóng vào rổ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng nhịp hai bước giậm nhảy và ném rổ bằng một tay trên vai; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được động tác hai bước ném rổ bằng một tay trên vai; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác hai bước ném rổ.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN — CHỦ ĐỀ 2: MÔN BƠI TRƯỜN SẤP (3 BÀI - 18 TIẾT) ----------
  {
    id: 'sgv_g5_boi_b1',
    grade: 5,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 1,
    title: 'Bài 1: Động tác chân kiểu bơi trườn sấp',
    periods: 6,
    sgvPages: 'Tr. 96–100',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'động tác chân kiểu bơi trườn sấp',
      'chân kiểu bơi trườn sấp',
      'bơi trườn sấp'
    ],
    objectives: [
      'Thực hiện được động tác chân kiểu bơi trườn sấp trên cạn và dưới nước (có điểm tựa và không có điểm tựa).'
    ],
    preparation: [
      'Bể bơi đạt chuẩn an toàn, phao tay/phao tấm, còi, tranh ảnh SGK, nhân viên cứu hộ trực bể.'
    ],
    warmupExercises: 'Trên cạn: xoay các khớp, ép dẻo cổ chân – khớp hông, chạy tại chỗ làm nóng cơ thể.',
    warmupGame: {
      name: 'Cặp đôi nhanh khéo',
      purpose: 'Làm nóng cơ thể, rèn sự khéo léo và phối hợp nhịp nhàng giữa các cặp.',
      preparation: 'Chia cặp đứng sau vạch xuất phát.',
      rules: 'Các cặp phối hợp di chuyển nhanh khéo về đích và quay về chạm tay cặp tiếp theo.'
    },
    movements: [
      {
        name: 'Động tác chân kiểu bơi trườn sấp',
        ttcb: 'Nằm sấp, thân người duỗi thẳng, hai chân duỗi thẳng tự nhiên, mũi bàn chân duỗi.',
        execution: 'Thực hiện theo 4 bước (trên ghế băng/bục xuất phát → bám thành bể → di động có điểm tựa/phao → di động không có điểm tựa). Giai đoạn 1: Đùi nâng lên hất cẳng chân lên gần mặt nước (góc gối khoảng 160°). Giai đoạn 2: Đạp mạnh chân từ trên xuống dưới bằng mu bàn chân, biên độ đập chân 20 – 30 cm, hai chân luân phiên đều đặn.'
      }
    ],
    introQuestions: 'Khi đập chân bơi trườn sấp, biên độ đập chân là bao nhiêu và dùng phần nào của bàn chân để đẩy nước?',
    formationSteps: 'Tập trên cạn (ghế băng/thành bể), sau đó xuống nước bám thành bể đập chân, tiếp đến dùng phao ván và không dùng phao.',
    practiceOrg: 'Tập đồng loạt trên cạn, chia làn/nhóm tập dưới nước dưới sự giám sát an toàn tuyệt đối của GV và cứu hộ.',
    practiceGame: {
      name: 'Đẩy phao qua vạch',
      purpose: 'Rèn lực đập chân trườn sấp và tăng hứng thú tập luyện dưới nước.',
      preparation: 'Phao tập bơi cho mỗi đội; đánh dấu vạch đích dưới nước.',
      rules: 'Hai tay giữ phao, dùng lực đập chân trườn sấp đẩy phao di chuyển nhanh qua vạch đích và tiếp sức cho bạn.'
    },
    fitnessExercises: [
      'Bài tập 1: Nằm sấp trên cạn đập chân trườn sấp 30 giây × 2 lần.',
      'Bài tập 2: Bật nhảy tại chỗ vung tay 15 – 20 lần × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình A. Vận dụng luyện tập chân trườn sấp an toàn khi đi bơi cùng người lớn.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác chân kiểu bơi trườn sấp (duỗi mũi chân, biên độ 20 – 30 cm, nhịp đều); biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được động tác chân kiểu bơi trườn sấp; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác chân kiểu bơi trườn sấp.'
    }
  },
  {
    id: 'sgv_g5_boi_b2',
    grade: 5,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 2,
    title: 'Bài 2: Động tác tay kiểu bơi trườn sấp',
    periods: 6,
    sgvPages: 'Tr. 101–106',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'động tác tay kiểu bơi trườn sấp',
      'tay kiểu bơi trườn sấp',
      'quạt nước'
    ],
    objectives: [
      'Thực hiện được 5 giai đoạn động tác tay kiểu bơi trườn sấp trên cạn và dưới nước.'
    ],
    preparation: [
      'Bể bơi đạt chuẩn an toàn, phao hỗ trợ, còi, tranh ảnh SGK, nhân viên cứu hộ.'
    ],
    warmupExercises: 'Trên cạn: xoay kĩ khớp vai, khuỷu tay, cổ tay, thân mình, chạy tại chỗ.',
    warmupGame: {
      name: 'Nói và làm ngược',
      purpose: 'Làm nóng cơ thể, rèn phản xạ thần kinh nhanh nhạy và tạo không khí vui vẻ.',
      preparation: 'Đứng vòng tròn quay mặt vào trong, chỉ huy đứng giữa.',
      rules: 'Chỉ huy hô một động tác, HS phải thực hiện động tác ngược lại (VD: hô "Ngồi xuống" thì đứng lên, hô "Đưa tay lên cao" thì hạ tay xuống thấp).'
    },
    movements: [
      {
        name: 'Động tác tay kiểu bơi trườn sấp',
        ttcb: 'Đứng cúi gập thân (trên cạn) hoặc nằm sấp lướt nước (dưới nước), hai tay duỗi thẳng về trước.',
        execution: 'Thực hiện theo 6 bước (sân tập → thành bể → tại chỗ trong nước → đi trong nước → có điểm tựa → không có điểm tựa) gồm 5 giai đoạn:\n- GĐ 1 (Vào nước): Tay duỗi chếch vào nước trước vai, các ngón tay khép.\n- GĐ 2 (Tì nước): Gập cổ tay và khuỷu tay tì vào nước.\n- GĐ 3 (Quạt nước – kéo và đẩy): Kéo tay dọc dưới thân xuống bụng rồi đẩy mạnh nước ra sau về phía đùi.\n- GĐ 4 (Rút tay khỏi nước): Nâng khuỷu tay cao rút tay khỏi mặt nước.\n- GĐ 5 (Vung tay trên không): Vung tay thả lỏng qua trên mặt nước về trước vào chu kì mới.'
      }
    ],
    introQuestions: 'Động tác tay bơi trườn sấp gồm mấy giai đoạn? Giai đoạn nào tạo lực đẩy cơ thể tiến về trước nhiều nhất?',
    formationSteps: 'Tập mô phỏng 5 giai đoạn trên cạn, chuyển xuống đứng/đi trong nước quạt tay và lướt nước quạt tay có/không có phao.',
    practiceOrg: 'Tập đồng loạt trên cạn và chia nhóm luyện tập theo làn dưới nước có bảo đảm an toàn.',
    practiceGame: {
      name: 'Ai khoẻ hơn',
      purpose: 'Rèn sức mạnh quạt nước của hai tay và tinh thần thi đua.',
      preparation: 'Chuẩn bị làn tập ngắn dưới nước nông có vạch xuất phát và đích.',
      rules: 'Khi có hiệu lệnh, các em dùng lực quạt tay tiến nhanh về phía đích theo đúng kĩ thuật.'
    },
    fitnessExercises: [
      'Bài tập 1: Mô phỏng quạt tay trườn sấp trên cạn 20 – 25 lần × 2 lần.',
      'Bài tập 2: Chống đẩy tư thế nghiêng/thẳng 10 lần × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình B. Vận dụng rèn động tác tay trườn sấp khi đi bơi có người lớn giám sát.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng 5 giai đoạn động tác tay kiểu bơi trườn sấp; biết và khắc phục lỗi sai.',
      ht: 'Thực hiện được động tác tay kiểu bơi trườn sấp; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác tay kiểu bơi trườn sấp.'
    }
  },
  {
    id: 'sgv_g5_boi_b3',
    grade: 5,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 3,
    title: 'Bài 3: Động tác phối hợp trong bơi trườn sấp',
    periods: 6,
    sgvPages: 'Tr. 106–111',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G5,
    keywords: [
      'phối hợp trong bơi trườn sấp',
      'phối hợp bơi trườn sấp',
      'phối hợp tay thở chân'
    ],
    objectives: [
      'Thực hiện được động tác phối hợp tay – thở và phối hợp chân – tay – thở trong bơi trườn sấp.'
    ],
    preparation: [
      'Bể bơi đạt chuẩn an toàn, phao cứu sinh, phao tập bơi, còi, tranh ảnh SGK.'
    ],
    warmupExercises: 'Trên cạn: xoay các khớp, mô phỏng phối hợp tay – thở trườn sấp.',
    warmupGame: {
      name: 'Tàu qua núi',
      purpose: 'Làm nóng cơ thể, rèn sự khéo léo và tinh thần phối hợp đồng đội.',
      preparation: 'Xếp thành hàng dọc đặt tay lên vai nhau tạo thành đoàn tàu; dựng các cổng/vật mốc.',
      rules: 'Đoàn tàu di chuyển nhịp nhàng lượn qua các "ngọn núi" theo hiệu lệnh không bị đứt toa.'
    },
    movements: [
      {
        name: 'Động tác phối hợp trong bơi trườn sấp',
        ttcb: 'Đứng gần thành bể, hai tay duỗi thẳng về trước.',
        execution: 'Thực hiện theo 6 bước từ phối hợp tay – thở (trên cạn và trong nước) đến phối hợp hoàn chỉnh chân – tay – thở: Đạp thành bể lướt nước, hai chân đập trườn sấp đều đặn, hai tay luân phiên quạt nước; khi tay bên thở đẩy nước về đùi và rút khỏi nước thì nghiêng đầu sang bên đó há miệng hít hơi vào nhanh, úp mặt xuống nước thở ra từ từ bằng mũi và miệng.'
      }
    ],
    introQuestions: 'Khi phối hợp bơi trườn sấp, em nghiêng đầu hít vào ở thời điểm nào của động tác tay?',
    formationSteps: 'Ôn phối hợp tay – thở trên cạn và đi dưới nước; sau đó đạp thành bể lướt nước phối hợp chân – tay – thở ở cự ly ngắn tăng dần.',
    practiceOrg: 'Chia làn luyện tập phối hợp theo trình độ; GV quan sát sửa nhịp thở và phối hợp tay chân.',
    practiceGame: {
      name: 'Cứu đuối bằng phao',
      purpose: 'Rèn kĩ năng bơi trườn sấp phối hợp và nâng cao ý thức, kĩ năng hỗ trợ an toàn dưới nước.',
      preparation: 'Phao cứu sinh và khu vực bể nông an toàn.',
      rules: 'Các đội thực hiện bơi phối hợp tiếp cận và kéo/đưa phao an toàn về đích theo hướng dẫn của GV.'
    },
    fitnessExercises: [
      'Bài tập 1: Bơi phối hợp cự ly ngắn 10 – 15 m × 2 lần (nghỉ 1 – 2 phút).',
      'Bài tập 2: Đứng lên ngồi xuống 20 lần × 2 lần.'
    ],
    applicationGuide: 'Đáp án SGK: Bài 1: Hình B. Vận dụng bơi trườn sấp rèn luyện sức khoẻ và phòng tránh đuối nước khi đi bơi cùng người lớn.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác phối hợp chân – tay – thở trong bơi trườn sấp; biết và khắc phục lỗi sai.',
      ht: 'Bước đầu thực hiện được phối hợp chân – tay – thở ở cự ly ngắn; biết được lỗi sai.',
      cht: 'Chưa thực hiện được động tác phối hợp bơi trườn sấp.'
    }
  }
];

export const OFFICIAL_SGV_LESSONS: SgvLessonUnit[] = [
  ...SGV_GRADE_1_LESSONS,
  ...SGV_GRADE_2_LESSONS,
  ...SGV_GRADE_3_LESSONS,
  ...SGV_GRADE_4_LESSONS,
  ...SGV_GRADE_5_LESSONS
];

// ============================================================================
// CUSTOM SGV PERSISTENCE (LỚP 1, 2, 4 HOẶC BỔ SUNG TỪ PDF SGV)
// ============================================================================
export function loadCustomSgvLessons(): SgvLessonUnit[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SGV_CUSTOM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomSgvLesson(lesson: SgvLessonUnit): SgvLessonUnit[] {
  const existing = loadCustomSgvLessons();
  const normalized: SgvLessonUnit = {
    ...lesson,
    id: lesson.id || `sgv_custom_g${lesson.grade}_${Date.now()}`,
    source: 'uploaded-sgv-pdf'
  };
  const next = [normalized, ...existing.filter((item) => item.id !== normalized.id)];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SGV_CUSTOM_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(SGV_LESSONS_UPDATED_EVENT, { detail: { count: next.length } }));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function deleteCustomSgvLesson(lessonId: string): SgvLessonUnit[] {
  const existing = loadCustomSgvLessons();
  const next = existing.filter((item) => item.id !== lessonId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SGV_CUSTOM_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(SGV_LESSONS_UPDATED_EVENT, { detail: { count: next.length } }));
    } catch {
      // ignore
    }
  }
  return next;
}

export function getAllSgvLessons(grade?: number): SgvLessonUnit[] {
  const custom = loadCustomSgvLessons();
  // Custom lessons with same ID override official ones if teacher edited/replaced
  const customIds = new Set(custom.map((l) => l.id));
  const combined = [...custom, ...OFFICIAL_SGV_LESSONS.filter((l) => !customIds.has(l.id))];
  if (typeof grade === 'number') {
    return combined.filter((l) => l.grade === grade);
  }
  return combined;
}

// ============================================================================
// SMART DETERMINISTIC MATCHING (PPCT / TITLE / TOPIC → EXACT SGV LESSON UNIT)
// ============================================================================
function normalizeViText(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/hoà/g, 'hòa')
    .replace(/kĩ/g, 'kỹ')
    .replace(/[–—]/g, '-')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findOfficialSgvLesson(
  grade: number,
  title: string = '',
  topic: string = ''
): SgvLessonUnit | undefined {
  const normTitle = normalizeViText(title);
  const normTopic = normalizeViText(topic);
  if (!normTitle && !normTopic) return undefined;

  // Never override orientation / assessment / semester review & summary lessons with a random movement lesson
  if (
    /kiểm tra|đánh giá|tổng kết|sơ kết|xếp loại|tiêu chuẩn rèn luyện|giới thiệu nội dung chương trình|nội dung chương trình môn học/i.test(normTitle) ||
    /^ôn tập\s+(?:học\s*k[ìỳ]|cuối\s*năm|giữa\s*k[ìỳ])\s*(?:i|ii|1|2)?$/i.test(normTitle)
  ) {
    return undefined;
  }

  const candidates = getAllSgvLessons(grade);
  if (candidates.length === 0) return undefined;

  const combinedQuery = `${normTitle} ${normTopic}`.trim();

  // Authoritative 4-topic Domain Guard (prevents ANY cross-topic collision across all 5 grades:
  // Chủ đề 1 ĐHĐN vs Chủ đề 2 Bài tập thể dục vs Chủ đề 3 Tư thế & KNVĐ cơ bản vs Thể thao tự chọn Bóng rổ/Bơi)
  const queryDomain: LessonContextDomain = detectLessonContextDomain(title, topic);

  const titleIsSwim = /\bbơi\b|làm quen nước|trong nước|thành bể|đáy bể|khua tay|đập chân|trườn sấp|tập thở|điểm tì|\blặn\b|nhịn thở/.test(normTitle);
  const topicIsTtknvdcb = queryDomain === 'tu_the_vdcb';
  const titleIsBasketball =
    !topicIsTtknvdcb &&
    /bóng rổ|dẫn bóng|ném rổ|chuyền bóng|chuyền.*bắt bóng|tung.*bắt bóng|điều khiển bóng|nhồi bóng|bổ trợ với bóng|làm quen với bóng|di chuyển không bóng/.test(
      normTitle
    );
  const isSwimQuery = titleIsSwim || (!titleIsBasketball && /\bmôn bơi\b/.test(normTopic));
  const isBasketballQuery = titleIsBasketball && !titleIsSwim;

  const getUnitDomain = (u: SgvLessonUnit): LessonContextDomain => {
    const ut = normalizeViText(u.topic);
    if (ut.includes('môn bơi') || ut.includes('bóng rổ') || ut.includes('thể thao tự chọn')) return 'tttc';
    if (ut.includes('chủ đề 3') || ut.includes('tư thế') || ut.includes('kỹ năng vận động cơ bản')) return 'tu_the_vdcb';
    if (ut.includes('chủ đề 2') || ut.includes('bài tập thể dục') || ut.includes('bài thể dục')) return 'bai_the_duc';
    if (ut.includes('chủ đề 1') || ut.includes('đội hình')) return 'dhdn';
    return 'other';
  };

  let bestMatch: SgvLessonUnit | undefined;
  let bestScore = 0;

  for (const unit of candidates) {
    const unitTopicNorm = normalizeViText(unit.topic);
    const unitDomain = getUnitDomain(unit);
    const unitIsSwim = unitTopicNorm.includes('môn bơi');
    const unitIsBasketball = unitTopicNorm.includes('bóng rổ');

    // HARD DOMAIN BARRIER: NEVER let Chủ đề 2 (Bài tập thể dục) match Chủ đề 3 (Tư thế & KNVĐ cơ bản) or vice versa!
    if (queryDomain === 'tu_the_vdcb' && unitDomain !== 'tu_the_vdcb') continue;
    if (queryDomain === 'bai_the_duc' && unitDomain !== 'bai_the_duc') continue;
    if (queryDomain === 'dhdn' && unitDomain !== 'dhdn') continue;
    if (isSwimQuery && !unitIsSwim) continue;
    if (!isSwimQuery && unitIsSwim && !normTitle.includes('bơi')) continue;
    if (isBasketballQuery && !unitIsBasketball) continue;
    if (queryDomain === 'tttc' && unitDomain !== 'tttc') continue;

    let score = 0;
    const unitTitleNorm = normalizeViText(unit.title.replace(/^bài\s*\d+\s*[:\.\-]?\s*/i, ''));

    // Exact or strong title containment
    if (normTitle && unitTitleNorm && (normTitle.includes(unitTitleNorm) || unitTitleNorm.includes(normTitle))) {
      score += 120;
    }

    // Keyword matches (weighted by phrase length so specific phrases win over generic words)
    for (const kw of unit.keywords || []) {
      const nkw = normalizeViText(kw);
      if (!nkw) continue;
      if (normTitle.includes(nkw)) {
        score += 45 + Math.min(nkw.length, 40);
      } else if (combinedQuery.includes(nkw)) {
        score += 18 + Math.min(nkw.length, 20);
      }
    }

    // Movement name matches
    for (const mv of unit.movements || []) {
      const nmv = normalizeViText(mv.name);
      if (nmv && normTitle.includes(nmv)) {
        score += 65;
      }
    }

    // Topic alignment bonus
    if (queryDomain !== 'other' && unitDomain === queryDomain) {
      score += 25;
    } else if (normTopic) {
      if (normTopic.includes('đội hình') && unitTopicNorm.includes('đội hình')) score += 15;
      if ((normTopic.includes('thể dục') || normTopic.includes('bài tập thể dục')) && unitTopicNorm.includes('bài tập thể dục')) score += 15;
      if (normTopic.includes('tư thế') && unitTopicNorm.includes('tư thế')) score += 15;
      if (normTopic.includes('bóng rổ') && unitTopicNorm.includes('bóng rổ')) score += 15;
      if (normTopic.includes('bơi') && unitTopicNorm.includes('môn bơi')) score += 15;
    }

    // Token overlap fallback on title
    const titleTokens = unitTitleNorm.split(' ').filter((w) => w.length >= 2 && !['bài', 'tập', 'động', 'tác', 'với', 'của', 'các', 'và', 'trên', 'bằng'].includes(w));
    if (titleTokens.length > 0) {
      let overlap = 0;
      for (const tok of titleTokens) {
        if (normTitle.includes(tok)) overlap++;
      }
      const ratio = overlap / titleTokens.length;
      if (ratio >= 0.7) score += Math.round(ratio * 40);
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = unit;
    }
  }

  return bestScore >= 40 ? bestMatch : undefined;
}

// ============================================================================
// VERBATIM FORMATTERS FOR LESSON PLAN ROWS (NO FABRICATION)
// ============================================================================

/**
 * Selects the exact subset of movements if the period title explicitly narrows down
 * to specific movements (e.g., Tiết 1: "Động tác vươn thở, động tác tay"), otherwise
 * returns all movements of the SGV lesson unit.
 */
export function selectSgvMovementsForTitle(
  unit: SgvLessonUnit,
  periodTitle: string = ''
): SgvMovementSpec[] {
  if (!unit.movements || unit.movements.length <= 1 || !periodTitle) {
    return unit.movements || [];
  }
  const norm = normalizeViText(periodTitle);
  // Check if title explicitly mentions a strict subset of movement names
  const matched = unit.movements.filter((m) => {
    const coreName = normalizeViText(m.name)
      .replace(/^động tác\s+/, '')
      .replace(/\s+với gậy$/, '')
      .trim();
    if (!coreName) return false;
    return norm.includes(coreName);
  });

  if (matched.length > 0 && matched.length < unit.movements.length) {
    return matched;
  }
  return unit.movements;
}

/**
 * Formats verbatim SGV movements for Column 1 (Section 2.1 Kiến thức mới).
 * Preserves exact TTCB, Khẩu lệnh, and Nhịp 1–8 / Cách thực hiện from SGV.
 */
export function formatSgvMovementSteps(
  unit: SgvLessonUnit,
  periodTitle: string = ''
): string {
  const selected = selectSgvMovementsForTitle(unit, periodTitle);
  if (selected.length === 0) return '';

  return selected
    .map((m) => {
      const lines: string[] = [`* ${m.name}:`];
      if (m.ttcb) lines.push(`- TTCB: ${m.ttcb}`);
      if (m.command) lines.push(`- ${m.command}`);
      const execLines = m.execution
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => (l.startsWith('-') ? l : `- ${l}`));
      lines.push(...execLines);
      return lines.join('\n');
    })
    .join('\n');
}

/**
 * Formats verbatim SGV practice game for Column 1 (Section 3.4 Trò chơi vận động).
 * Keeps it concise & faithful to SGV (Mục đích, Chuẩn bị, Cách chơi, Phạm quy) so page count stays compact.
 */
export function formatSgvPracticeGameContent(game: SgvGameSpec): string {
  const lines: string[] = [`3.4. Trò chơi vận động: "${game.name}":`];
  if (game.purpose) lines.push(`- Mục đích: ${game.purpose}`);
  if (game.preparation) lines.push(`- Chuẩn bị: ${game.preparation}`);
  if (game.rules) lines.push(`- Cách chơi: ${game.rules}`);
  if (game.fouls) lines.push(`- Phạm quy: ${game.fouls}`);
  return lines.join('\n');
}

/**
 * Formats concise verbatim SGV warmup game summary for Column 1 (Section 1.3 Trò chơi khởi động).
 */
export function formatSgvWarmupGameLine(game: SgvGameSpec): string {
  const parts: string[] = [`1.3. Trò chơi bổ trợ khởi động: "${game.name}":`];
  if (game.preparation) parts.push(`- Chuẩn bị: ${game.preparation}`);
  if (game.rules) parts.push(`- Cách chơi: ${game.rules}`);
  return parts.join('\n');
}
