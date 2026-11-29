/**
 * Structured KNTT GDTC Grade 2 & Grade 4 Lesson-Unit Database
 * Đồng bộ cấu trúc SgvLessonUnit với Lớp 1, 3, 5 để sgvPeriodSplitter tự động chia tiết PPCT (Tiết 1/N .. Tiết N/N):
 * - Mỗi tiết 1–2 động tác mới + ôn động tác cũ
 * - Đồng bộ trò chơi khởi động, trò chơi vận động (theo SGK KNTT Lớp 2 & Lớp 4)
 * - Đồng bộ bài tập phát triển thể lực, bài tập vận dụng và tiêu chí đánh giá TT27.
 */
import type { SgvLessonUnit } from './sgvOfficialData';

// ============================================================================
// GIÁO DỤC THỂ CHẤT LỚP 2 — KẾT NỐI TRI THỨC VỚI CUỘC SỐNG (15 ĐƠN VỊ BÀI HỌC)
// ============================================================================
export const SGV_GRADE_2_LESSONS: SgvLessonUnit[] = [
  // ---------- CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ ----------
  {
    id: 'sgv_g2_c1_b1',
    grade: 2,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 1,
    title: 'Bài 1: Chuyển đội hình hàng dọc thành đội hình vòng tròn và ngược lại',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: [
      'chuyển đội hình hàng dọc thành đội hình vòng tròn',
      'hàng dọc thành đội hình vòng tròn',
      'vòng tròn thành đội hình hàng dọc'
    ],
    objectives: [
      'Biết khẩu lệnh và thực hiện được cách chuyển đội hình hàng dọc thành đội hình vòng tròn và ngược lại.',
      'Chủ động quan sát, giữ khoảng cách an toàn, phối hợp nhịp nhàng cùng tập thể.'
    ],
    preparation: ['Sân tập sạch, kẻ vạch chuẩn hoặc dấu vòng tròn; còi, tranh ảnh minh họa.'],
    warmupExercises: 'Xoay kỹ các khớp cổ, vai, khuỷu tay, cổ tay, hông, gối, cổ chân; chạy nhẹ nhàng theo vòng tròn.',
    warmupGame: {
      name: 'Làm theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nhanh theo khẩu lệnh và sự tập trung.',
      preparation: 'Đội hình vòng tròn hoặc 4 hàng ngang giãn cách 1 sải tay.',
      rules: 'Nghe tín hiệu còi/khẩu lệnh thực hiện đúng động tác quy ước; ai làm sai hoặc chậm nhịp sẽ bị nhắc nhở vui.'
    },
    movements: [
      {
        name: 'Chuyển đội hình hàng dọc thành đội hình vòng tròn',
        ttcb: 'Đứng theo đội hình 1 hoặc nhiều hàng dọc, tư thế đứng nghiêm.',
        command: 'Khẩu lệnh: "Thành vòng tròn... đi thường (chạy thường) bước!"',
        execution: 'Em đầu hàng đi (chạy) vòng sang trái (hoặc phải) tạo thành vòng tròn, các em sau đi nối tiếp giữ đều khoảng cách. Khi tạo thành vòng tròn cân đối thì hô "Đứng lại... đứng!", sau đó quay vào tâm vòng tròn.'
      },
      {
        name: 'Chuyển đội hình vòng tròn thành đội hình hàng dọc',
        ttcb: 'Đứng trên vòng tròn mặt hướng vào tâm (hoặc quay theo chiều di chuyển).',
        command: 'Khẩu lệnh: "Thành một (hai, ba, bốn) hàng dọc... đi thường bước!"',
        execution: 'Quay người theo hướng quy định, em đầu hàng dẫn đầu đi thẳng tách khỏi vòng tròn về vị trí tập hợp hàng dọc ban đầu; các em sau lần lượt nối tiếp giữ thẳng hàng, đúng cự ly và đứng lại theo hiệu lệnh.'
      }
    ],
    practiceOrg: 'Tập đồng loạt theo khẩu lệnh, chia tổ luân phiên thực hiện chuyển đội hình và tự chỉnh khoảng cách.',
    practiceGame: {
      name: 'Lò cò tiếp sức',
      purpose: 'Rèn sức mạnh chân, giữ thăng bằng và tinh thần đoàn kết đồng đội.',
      preparation: 'Chia các đội bằng nhau xếp hàng dọc sau vạch xuất phát, đặt cờ đích cách 6–8 m.',
      rules: 'Khi có lệnh, số 1 bật lò cò bằng một chân vòng qua cờ đích rồi chạy nhẹ về chạm tay số 2 và xuống cuối hàng. Đội hoàn thành đúng luật trước thắng.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy tại chỗ chụm – tách chân 10 – 12 lần × 2 lần.',
      'Bài tập 2: Chạy nâng cao đùi tại chỗ 10 giây × 2 lần.'
    ],
    applicationGuide: 'Vận dụng xếp đội hình vòng tròn và hàng dọc ngay ngắn khi sinh hoạt tập thể, chơi trò chơi giờ ra chơi.',
    evaluationRubric: {
      htt: 'Thực hiện nhanh nhẹn, đúng hướng chuyển đội hình hàng dọc – vòng tròn, giữ đều cự ly và hỗ trợ bạn chỉnh hàng.',
      ht: 'Thực hiện cơ bản đúng cách chuyển đội hình hàng dọc thành vòng tròn và ngược lại theo khẩu lệnh.',
      cht: 'Còn nhầm hướng di chuyển hoặc xô lệch khoảng cách khi chuyển đội hình.'
    }
  },
  {
    id: 'sgv_g2_c1_b2',
    grade: 2,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 2,
    title: 'Bài 2: Chuyển đội hình hàng ngang thành đội hình vòng tròn và ngược lại',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: [
      'chuyển đội hình hàng ngang thành đội hình vòng tròn',
      'hàng ngang thành đội hình vòng tròn',
      'vòng tròn thành đội hình hàng ngang'
    ],
    objectives: [
      'Thực hiện được chuyển đội hình hàng ngang thành đội hình vòng tròn và ngược lại đúng khẩu lệnh.',
      'Rèn tính kỷ luật, trật tự và định hướng không gian trong tập thể.'
    ],
    preparation: ['Sân tập thoáng, kẻ vạch chuẩn hàng ngang và vòng tròn; còi, tranh ảnh SGK.'],
    warmupExercises: 'Xoay kỹ các khớp cổ, vai, hông, gối, cổ tay – cổ chân; bước chạy nhỏ nâng cao đùi nhẹ.',
    warmupGame: {
      name: 'Kết bạn',
      purpose: 'Tạo không khí vui vẻ, rèn phản xạ nghe lệnh và hợp tác nhóm nhanh nhẹn.',
      preparation: 'Xếp thành vòng tròn rộng, di chuyển nhẹ nhàng theo nhịp vỗ tay.',
      rules: 'Khi hô "Kết bạn theo nhóm 2 (3, 4)!", nhanh chóng nắm tay tạo nhóm đúng số lượng quy định.'
    },
    movements: [
      {
        name: 'Chuyển đội hình hàng ngang thành đội hình vòng tròn',
        ttcb: 'Đứng đội hình hàng ngang, tư thế nghiêm.',
        command: 'Khẩu lệnh: "Thành vòng tròn... đi thường (chạy thường) bước!"',
        execution: 'Từ hàng ngang, quay phải (hoặc trái) nối đuôi nhau đi thành vòng tròn khép kín đều khoảng cách; khi có lệnh "Đứng lại... đứng!" thì dừng lại và quay mặt vào trong tâm vòng tròn.'
      },
      {
        name: 'Chuyển đội hình vòng tròn thành đội hình hàng ngang',
        ttcb: 'Đứng trên vòng tròn quay mặt vào trong.',
        command: 'Khẩu lệnh: "Thành hàng ngang... đi thường bước!"',
        execution: 'Quay theo chiều quy định, bạn đầu hàng dẫn cả hàng đi tách khỏi vòng tròn xếp thẳng về vạch hàng ngang ban đầu; dừng lại, quay mặt về phía trước và dóng hàng ngay ngắn.'
      }
    ],
    practiceOrg: 'Tập chuyển đội hình đồng loạt, chia tổ luyện tập do tổ trưởng điều hành và tự nhận xét độ thẳng hàng.',
    practiceGame: {
      name: 'Bịt mắt bắt dê',
      purpose: 'Rèn khả năng định hướng thính giác, phản xạ né tránh khéo léo và tuân thủ luật chơi.',
      preparation: 'Xếp đội hình vòng tròn nắm tay tạo khu vực an toàn; chọn 1 bạn đóng vai người bắt và 1–2 bạn làm dê.',
      rules: 'Người bắt bịt mắt nghe tiếng "be be" để di chuyển chạm vào dê trong phạm vi vòng tròn; không chạy ra ngoài vòng và đảm bảo an toàn.'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng lên ngồi xuống đúng tư thế 10 – 12 lần × 2 lần.',
      'Bài tập 2: Chạy con thoi cự ly ngắn 5 m × 2 lần.'
    ],
    applicationGuide: 'Vận dụng chuyển đổi hàng ngang – vòng tròn nhanh gọn khi tổ chức trò chơi tập thể và sinh hoạt lớp.',
    evaluationRubric: {
      htt: 'Chuyển đổi linh hoạt, thẳng hàng, tròn vòng, phản xạ nhanh theo khẩu lệnh và nhắc bạn giữ cự ly.',
      ht: 'Thực hiện được chuyển đội hình hàng ngang thành vòng tròn và ngược lại cơ bản đúng nhịp.',
      cht: 'Còn lúng túng khi tách vòng tròn về hàng ngang hoặc chưa giữ đều khoảng cách.'
    }
  },
  {
    id: 'sgv_g2_c1_b3',
    grade: 2,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 3,
    title: 'Bài 3: Giậm chân tại chỗ, đứng lại',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['giậm chân tại chỗ', 'giậm chân tại chỗ đứng lại', 'đứng lại'],
    objectives: [
      'Thực hiện được động tác giậm chân tại chỗ và đứng lại đúng nhịp 1–2, phối hợp nhịp nhàng giữa tay và chân.',
      'Rèn tác phong nhanh nhẹn, kỷ luật đồng đều và khả năng tự nhận ra lỗi cùng tay cùng chân.'
    ],
    preparation: ['Sân tập bằng phẳng, kẻ vạch hàng dọc/hàng ngang; còi, tranh ảnh SGK.'],
    warmupExercises: 'Xoay các khớp vai, khuỷu tay, hông, gối, cổ chân; đi thường vung tay tự nhiên.',
    warmupGame: {
      name: 'Nhóm ba, nhóm bảy',
      purpose: 'Khởi động nhanh nhẹn, rèn sự tập trung lắng nghe và tinh thần đoàn kết.',
      preparation: 'Cả lớp đi nhẹ nhàng thành vòng tròn theo nhịp vỗ tay.',
      rules: 'Nghe hô "Nhóm ba!" hoặc "Nhóm bảy!", nhanh chóng tụm lại đúng số lượng quy định.'
    },
    movements: [
      {
        name: 'Động tác Giậm chân tại chỗ',
        ttcb: 'Đứng nghiêm, thân thẳng, mắt nhìn thẳng.',
        command: 'Khẩu lệnh: "Giậm chân... giậm!" — Hô nhịp: "Một – Hai, Một – Hai".',
        execution: 'Nhịp 1: Nâng đùi trái lên (bàn chân cách đất khoảng 15–20 cm), đồng thời tay phải đánh ra trước gập khuỷu, tay trái đánh thẳng ra sau; đặt chân trái xuống đất.\nNhịp 2: Nâng đùi phải lên, đổi chiều đánh tay (tay trái trước, tay phải sau) và đặt chân phải xuống. Giữ thân thẳng, không đung đưa vai.'
      },
      {
        name: 'Động tác Đứng lại',
        ttcb: 'Đang thực hiện giậm chân tại chỗ đều nhịp 1–2.',
        command: 'Khẩu lệnh: "Đứng lại... đứng!" (dự lệnh "Đứng lại" và động lệnh "Đứng" rơi vào chân phải).',
        execution: 'Sau động lệnh "Đứng" (rơi vào nhịp chân phải), thực hiện thêm 1 nhịp chân trái (nhịp 1), rồi đưa chân phải về sát chân trái thành tư thế đứng nghiêm (nhịp 2), hai tay hạ thẳng áp sát đùi.'
      }
    ],
    practiceOrg: 'Tập chậm theo nhịp đếm 1–2 đồng loạt, chia tổ hô nhịp luân phiên sửa lỗi cùng tay cùng chân.',
    practiceGame: {
      name: 'Chạy đổi chỗ, vỗ tay nhau',
      purpose: 'Rèn tốc độ phản xạ, phối hợp nhịp nhàng theo đôi và ý thức an toàn tránh va chạm.',
      preparation: 'Kẻ 2 vạch song song cách nhau 6–8 m; xếp 2 hàng ngang đứng đối diện nhau theo từng cặp.',
      rules: 'Nghe hiệu lệnh, hai bạn đối diện chạy tiến vào giữa vỗ nhẹ hai bàn tay nhau rồi chạy lùi/quay về vạch xuất phát nhanh và an toàn.'
    },
    fitnessExercises: [
      'Bài tập 1: Nâng cao đùi tại chỗ theo nhịp đếm 12 – 15 lần × 2 lần.',
      'Bài tập 2: Bật nhảy tách chụm chân kết hợp vỗ tay trên cao 10 lần × 2 lần.'
    ],
    applicationGuide: 'Vận dụng giậm chân tại chỗ – đứng lại đều đẹp trong giờ chào cờ, diễu hành và hoạt động tập thể.',
    evaluationRubric: {
      htt: 'Giậm chân đúng nhịp 1–2, phối hợp tay – chân chuẩn không cùng tay cùng chân, đứng lại dứt khoát đúng nhịp.',
      ht: 'Thực hiện cơ bản đúng động tác giậm chân tại chỗ và đứng lại; nhận ra khi bị sai nhịp để tự chỉnh.',
      cht: 'Còn nhầm nhịp chân trái/phải hoặc đánh cùng tay cùng chân, dừng lại chưa đúng nhịp.'
    }
  },

  // ---------- CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC (8 ĐỘNG TÁC) ----------
  {
    id: 'sgv_g2_c2_b1',
    grade: 2,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 1,
    title: 'Bài 1: Động tác vươn thở, động tác tay',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['động tác vươn thở động tác tay', 'vươn thở động tác tay'],
    objectives: [
      'Thực hiện được động tác vươn thở và động tác tay đúng phương hướng, biên độ và nhịp đếm 2×8 nhịp.',
      'Biết kết hợp hít thở sâu ở động tác vươn thở và giữ tay thẳng căng ở động tác tay.'
    ],
    preparation: ['Sân tập sạch thoáng, còi, tranh minh họa động tác vươn thở và động tác tay Lớp 2.'],
    warmupExercises: 'Xoay kỹ các khớp cổ tay, cổ chân, vai, khuỷu tay, hông, gối; chạy bước nhỏ tại chỗ.',
    warmupGame: {
      name: 'Đèn xanh, đèn đỏ',
      purpose: 'Làm nóng cơ thể, rèn phản xạ quan sát tín hiệu và ý thức tuân thủ luật giao thông.',
      preparation: 'Đội hình vòng tròn hoặc hàng ngang rộng.',
      rules: 'Hô "Đèn xanh" di chuyển chạy nhẹ; "Đèn vàng" đi chậm; "Đèn đỏ" dừng ngay tư thế đứng nghiêm.'
    },
    movements: [
      {
        name: 'Động tác Vươn thở',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Bước chân trái ra trước một bước, trọng tâm dồn chân trái, chân phải kiễng gót; hai tay đưa từ dưới lên cao chếch chữ V, lòng bàn tay hướng vào nhau, mặt ngửa nhìn theo tay, hít sâu bằng mũi.\nNhịp 2: Thu chân trái về, hai tay hạ xuống dọc thân, cúi đầu nhẹ thở ra chậm bằng miệng.\nNhịp 3: Như nhịp 1 nhưng đổi chân phải bước ra trước.\nNhịp 4: Về TTCB. Nhịp 5–8 lặp lại như nhịp 1–4.'
      },
      {
        name: 'Động tác Tay',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Bước chân trái sang ngang rộng bằng vai, đồng thời hai tay đưa thẳng ra trước ngang vai, lòng bàn tay hướng vào nhau.\nNhịp 2: Hai tay đưa lên cao thẳng, vỗ tay trên đầu, mắt nhìn theo tay.\nNhịp 3: Hai tay hạ xuống dang ngang bàn tay sấp, mắt nhìn thẳng.\nNhịp 4: Thu chân trái về TTCB. Nhịp 5–8 lặp lại nhưng nhịp 5 bước chân phải.'
      }
    ],
    practiceOrg: 'Tập chậm theo nhịp đếm 2×8 đồng loạt, chia tổ luyện tập sửa biên độ tay và nhịp thở.',
    practiceGame: {
      name: 'Ném trúng đích',
      purpose: 'Rèn sự khéo léo của tay, khả năng ước lượng lực – hướng và tinh thần trung thực.',
      preparation: 'Kẻ vạch ném cách vòng tròn/rổ đích 3–4 m; bóng nhỏ hoặc túi cát cho từng tổ.',
      rules: 'Lần lượt từng bạn đứng sau vạch ném bóng vào đích rồi nhặt bóng chuyển cho bạn tiếp theo; tính điểm theo số lần trúng đích.'
    },
    fitnessExercises: [
      'Bài tập 1: Gập duỗi tay nhanh theo nhịp 12 – 15 lần × 2 lần.',
      'Bài tập 2: Bật nhảy tại chỗ vung tay lên cao 10 – 12 lần × 2 lần.'
    ],
    applicationGuide: 'Vận dụng động tác vươn thở và động tác tay vào bài thể dục buổi sáng và thư giãn giữa giờ học.',
    evaluationRubric: {
      htt: 'Thực hiện chuẩn 2×8 nhịp, kết hợp hít thở đều ở vươn thở, tay thẳng dứt khoát ở động tác tay và hỗ trợ bạn sửa biên độ.',
      ht: 'Thực hiện cơ bản đúng thứ tự nhịp và biên độ động tác vươn thở, động tác tay.',
      cht: 'Còn quên nhịp, chưa kết hợp hơi thở hoặc tay còn trùng khuỷu.'
    }
  },
  {
    id: 'sgv_g2_c2_b2',
    grade: 2,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 2,
    title: 'Bài 2: Động tác chân, động tác lườn, động tác bụng',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['động tác chân động tác lườn động tác bụng', 'chân lườn bụng'],
    objectives: [
      'Thực hiện được động tác chân, động tác lườn và động tác bụng đúng nhịp 2×8, đúng biên độ và giữ thăng bằng tốt.',
      'Phối hợp ôn ghép nối liền mạch với động tác vươn thở, động tác tay đã học.'
    ],
    preparation: ['Sân tập bằng phẳng, còi, tranh minh họa động tác chân – lườn – bụng Lớp 2.'],
    warmupExercises: 'Xoay kỹ khớp cổ chân, gối, hông, vai; ép dọc – ép ngang nhẹ nhàng.',
    warmupGame: {
      name: 'Tàu hoả chạy',
      purpose: 'Khởi động nhịp nhàng, rèn phối hợp bước chạy theo hàng và tinh thần đồng đội.',
      preparation: 'Chia các tổ xếp hàng dọc, bạn sau đặt nhẹ tay lên vai bạn trước tạo đoàn tàu.',
      rules: 'Nghe tiếng còi/hiệu lệnh, đoàn tàu di chuyển vòng quanh sân theo nhịp nhanh – chậm mà không bị đứt toa.'
    },
    movements: [
      {
        name: 'Động tác Chân',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Kiễng hai gót chân, hai tay dang ngang bàn tay sấp, thân thẳng.\nNhịp 2: Hạ gót khuỵu gối (lưng thẳng), hai tay đưa ra trước song song cao ngang vai, lòng bàn tay hướng vào nhau.\nNhịp 3: Đứng thẳng kiễng gót, hai tay dang ngang như nhịp 1.\nNhịp 4: Về TTCB. Nhịp 5–8 lặp lại như nhịp 1–4.'
      },
      {
        name: 'Động tác Lườn',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Bước chân trái sang ngang rộng bằng vai, hai tay dang ngang lòng bàn tay ngửa.\nNhịp 2: Nghiêng lườn sang trái, tay trái chống hông, tay phải duỗi thẳng áp sát tai đưa qua đầu, giữ hai chân thẳng.\nNhịp 3: Trở về tư thế như nhịp 1.\nNhịp 4: Thu chân về TTCB. Nhịp 5–8 lặp lại nhưng đổi nghiêng sang phải.'
      },
      {
        name: 'Động tác Bụng',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Bước chân trái sang ngang rộng hơn vai, hai tay đưa lên cao thẳng lòng bàn tay hướng vào nhau.\nNhịp 2: Cúi gập thân về trước (giữ thẳng gối), hai tay vươn chạm mũi bàn chân (hoặc vỗ nhẹ trước cẳng chân).\nNhịp 3: Đứng thẳng thân, hai tay dang ngang bàn tay sấp.\nNhịp 4: Thu chân về TTCB. Nhịp 5–8 lặp lại nhưng đổi bước chân phải.'
      }
    ],
    practiceOrg: 'Tập đồng loạt theo nhịp đếm, chia tổ ghép nối động tác mới với động tác cũ và quan sát sửa lỗi chùng gối/lệch hông.',
    practiceGame: {
      name: 'Chèo thuyền',
      purpose: 'Phát triển cơ bụng – cơ lưng, sức bền tay và sự phối hợp đồng đều theo nhịp nhóm.',
      preparation: 'Chia các đội ngồi thẳng chân thành hàng dọc trên thảm/sân sạch, bạn sau đặt tay ngang hông bạn trước.',
      rules: 'Cả đội đồng loạt gập thân về trước – ngả nhẹ về sau phối hợp mô phỏng động tác chèo thuyền theo nhịp hô đều.'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng lên ngồi xuống thẳng lưng 10 – 12 lần × 2 lần.',
      'Bài tập 2: Nghiêng lườn luân phiên hai bên 12 lần × 2 lần.',
      'Bài tập 3: Bật nhảy tại chỗ khép chân 12 lần × 2 lần.'
    ],
    applicationGuide: 'Tự tập ghép 5 động tác thể dục đã học vào buổi sáng giúp dẻo dai cơ chân, lườn, bụng.',
    evaluationRubric: {
      htt: 'Thực hiện đúng biên độ, giữ thẳng gối khi nghiêng lườn – gập bụng, chuyển nhịp mượt và giúp bạn chỉnh tư thế.',
      ht: 'Thực hiện cơ bản đúng động tác chân, lườn, bụng theo nhịp 2×8.',
      cht: 'Còn mất thăng bằng ở động tác chân, chùng gối khi gập bụng hoặc nhầm nhịp.'
    }
  },
  {
    id: 'sgv_g2_c2_b3',
    grade: 2,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 3,
    title: 'Bài 3: Động tác phối hợp, động tác nhảy, động tác điều hoà',
    periods: 8,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: [
      'động tác phối hợp động tác nhảy động tác điều hòa',
      'động tác phối hợp',
      'động tác nhảy',
      'động tác điều hòa'
    ],
    objectives: [
      'Thực hiện được động tác phối hợp, động tác nhảy và động tác điều hoà đúng kỹ thuật, đúng nhịp 2×8.',
      'Ghép nối hoàn chỉnh bài thể dục phát triển chung 8 động tác Lớp 2 đều đẹp, nhịp nhàng và tự giác rèn luyện hằng ngày.'
    ],
    preparation: ['Sân tập sạch, còi, tranh ảnh minh họa 3 động tác và sơ đồ bài thể dục 8 động tác Lớp 2.'],
    warmupExercises: 'Xoay kỹ khớp cổ, vai, hông, gối, cổ chân; chạy nhẹ nhàng kết hợp đánh tay thả lỏng.',
    warmupGame: {
      name: 'Lái ô tô',
      purpose: 'Làm nóng cơ thể, rèn phản xạ quan sát không gian và giữ khoảng cách an toàn khi di chuyển.',
      preparation: 'Cả lớp đứng phân tán trên sân, hai tay cầm "vô lăng" tưởng tượng.',
      rules: 'Di chuyển nhanh/chậm/rẽ trái/rẽ phải theo tín hiệu còi và không để va chạm vào "xe" bạn khác.'
    },
    movements: [
      {
        name: 'Động tác Phối hợp',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Bước chân trái ra trước khuỵu gối (chân phải thẳng phía sau), hai tay đưa ra trước ngang vai bàn tay sấp.\nNhịp 2: Đưa chân trái về sát chân phải, gập thân về trước hai tay hướng xuống mũi chân (thẳng gối).\nNhịp 3: Đứng thẳng, xoay thân nhẹ sang trái, hai tay dang ngang bàn tay ngửa.\nNhịp 4: Về TTCB. Nhịp 5–8 lặp lại nhưng đổi bước chân phải và xoay sang phải.'
      },
      {
        name: 'Động tác Nhảy',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Bật nhảy tách hai chân rộng bằng vai, đồng thời hai tay đưa ra trước vỗ nhẹ ngang ngực, tiếp đất êm bằng nửa trước bàn chân.\nNhịp 2: Bật nhảy khép hai chân về TTCB, hai tay hạ dọc thân.\nNhịp 3: Bật nhảy tách hai chân rộng bằng vai, hai tay đưa lên cao vỗ tay trên đầu.\nNhịp 4: Bật nhảy khép chân về TTCB. Nhịp 5–8 lặp lại như nhịp 1–4.'
      },
      {
        name: 'Động tác Điều hoà',
        ttcb: 'Đứng nghiêm.',
        execution: 'Nhịp 1: Nâng gối chân trái lên cao ngang hông, đồng thời hai tay đưa lên cao thả lỏng, lắc nhẹ cổ tay, hít sâu.\nNhịp 2: Hạ chân trái xuống TTCB, hai tay hạ xuống dọc thân rũ nhẹ, thở ra chậm.\nNhịp 3: Nâng gối chân phải lên cao, hai tay đưa dang ngang thả lỏng lắc cổ tay, hít sâu.\nNhịp 4: Về TTCB, thở ra đều. Nhịp 5–8 lặp lại khoan thai giúp hồi phục nhịp tim.'
      }
    ],
    practiceOrg: 'Tập từng động tác mới chậm rõ nhịp, sau đó ghép nối dần với 5 động tác trước để hoàn thiện bài thể dục 8 động tác.',
    practiceGame: {
      name: 'Mèo đuổi chuột',
      purpose: 'Phát triển sức nhanh, sự linh hoạt đổi hướng và tinh thần hợp tác vui vẻ.',
      preparation: 'Cả lớp nắm tay tạo vòng tròn rộng, chọn 1 bạn làm Mèo và 1 bạn làm Chuột.',
      rules: 'Chuột chạy luồn qua các khoảng trống vòng tròn, Mèo đuổi theo đúng đường Chuột vừa chạy; các bạn vòng tròn cổ vũ và giữ an toàn.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy tách – chụm chân tiếp đất êm 12 – 15 lần × 2 lần.',
      'Bài tập 2: Chạy nâng cao đùi tại chỗ 12 giây × 2 lần.',
      'Bài tập 3: Đứng lên ngồi xuống nhịp đều 12 lần × 2 lần.'
    ],
    applicationGuide: 'Tự tập hoàn chỉnh bài thể dục 8 động tác Lớp 2 vào buổi sáng và giữa giờ để nâng cao thể lực, giữ vóc dáng cân đối.',
    evaluationRubric: {
      htt: 'Thực hiện thuần thục 3 động tác và ghép liền mạch cả bài thể dục 8 động tác đúng nhịp, tiếp đất êm ở động tác nhảy, hô nhịp hỗ trợ tổ.',
      ht: 'Thực hiện cơ bản đúng động tác phối hợp, nhảy, điều hoà và ghép được bài thể dục 8 động tác theo nhịp hô.',
      cht: 'Còn quên thứ tự nhịp khi ghép liên hoàn hoặc tiếp đất cứng ở động tác nhảy.'
    }
  },

  // ---------- CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN ----------
  {
    id: 'sgv_g2_c3_b1',
    grade: 2,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 1,
    title: 'Bài 1: Bài tập di chuyển theo vạch kẻ thẳng',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['di chuyển theo vạch kẻ thẳng', 'đi thường theo vạch kẻ thẳng'],
    objectives: [
      'Thực hiện được đi thường, đi kiễng gót và bài tập phối hợp di chuyển theo vạch kẻ thẳng đúng tư thế, giữ thăng bằng.',
      'Rèn khả năng định hướng đường đi, mắt nhìn thẳng và tác phong gọn gàng.'
    ],
    preparation: ['Kẻ 4 vạch thẳng song song dài 8–10 m trên sân; còi, cọc mốc đích, tranh SGK.'],
    warmupExercises: 'Xoay kỹ cổ chân, gối, hông, vai; đi thường vung tay tự nhiên theo vòng tròn.',
    warmupGame: {
      name: 'Đứng ngồi theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nhanh theo tín hiệu và giữ thăng bằng tốt.',
      preparation: 'Đội hình 4 hàng ngang giãn cách 1 sải tay.',
      rules: 'Nghe khẩu lệnh "Đứng!" hoặc "Ngồi!" thực hiện nhanh dứt khoát đúng tư thế.'
    },
    movements: [
      {
        name: 'Đi thường theo vạch kẻ thẳng (hai tay tự nhiên, dang ngang, giơ cao) & Đi kiễng gót',
        ttcb: 'Đứng chân trước chân sau sát vạch xuất phát, thân thẳng, mắt nhìn thẳng theo vạch kẻ.',
        execution: 'Lần lượt đi bước đều chân đặt sát dọc vạch kẻ thẳng với 3 tư thế tay (đánh tay tự nhiên, hai tay dang ngang, hai tay giơ cao) và đi kiễng hai gót chân giữ thăng bằng ổn định, không cúi gằm nhìn xuống đất.'
      },
      {
        name: 'Bài tập phối hợp di chuyển theo vạch kẻ thẳng',
        ttcb: 'Đứng sẵn sàng sau vạch xuất phát.',
        execution: 'Kết hợp liên hoàn trên cùng một vạch thẳng: nửa đoạn đầu đi thường hai tay dang ngang (hoặc giơ cao), đến vạch giữa chuyển sang đi kiễng gót về đích, giữ thân thẳng đều bước.'
      }
    ],
    practiceOrg: 'Chia 4 hàng dọc tương ứng 4 vạch kẻ thẳng; tập từng kiểu di chuyển rồi ghép phối hợp và quan sát sửa tư thế thân.',
    practiceGame: {
      name: 'Nhảy đúng, nhảy nhanh',
      purpose: 'Phát triển sức bật chân, khả năng định hướng ô nhảy và sự nhanh nhẹn.',
      preparation: 'Kẻ chuỗi ô vuông đánh số thẳng hàng cho mỗi tổ.',
      rules: 'Bật nhảy đúng thứ tự ô quy định bằng hai chân/một chân chạm mốc quay về tiếp sức cho bạn tiếp theo.'
    },
    fitnessExercises: [
      'Bài tập 1: Đi kiễng gót nhanh trên đoạn thẳng 8 m × 2 lần.',
      'Bài tập 2: Bật nhảy liên tiếp qua 4 vạch kẻ 2 lượt.'
    ],
    applicationGuide: 'Giữ tư thế đi thẳng lưng, mắt nhìn phía trước khi đi học, lên xuống cầu thang và đi trên vỉa hè an toàn.',
    evaluationRubric: {
      htt: 'Di chuyển thẳng theo vạch, giữ thăng bằng vững khi đi kiễng gót, đầu – lưng thẳng tự nhiên và nhắc bạn không cúi nhìn đất.',
      ht: 'Thực hiện được đi thường, đi kiễng gót và bài tập phối hợp theo vạch kẻ thẳng cơ bản đúng tư thế.',
      cht: 'Còn đi lệch vạch, chao đảo khi kiễng gót hoặc cúi gằm mặt.'
    }
  },
  {
    id: 'sgv_g2_c3_b2',
    grade: 2,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 2,
    title: 'Bài 2: Bài tập phối hợp di chuyển vòng trái, vòng phải',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['di chuyển vòng trái vòng phải', 'vòng trái vòng phải'],
    objectives: [
      'Thực hiện được đi thường, đi kiễng gót vòng trái, vòng phải và bài tập phối hợp giữ vững thăng bằng khi đổi hướng.',
      'Biết điều chỉnh độ nghiêng thân và tốc độ bước khi vào khúc vòng an toàn.'
    ],
    preparation: ['Kẻ vạch vòng trái, vòng phải hoặc đặt cọc tiêu uốn lượn cho 4 tổ; còi, tranh SGK.'],
    warmupExercises: 'Xoay khớp cổ chân, gối, hông, vai; đi thường kết hợp chuyển hướng nhẹ nhàng.',
    warmupGame: {
      name: 'Tìm tên theo chủ đề',
      purpose: 'Tạo tâm thế hứng thú, rèn tư duy phản xạ nhanh và giao tiếp tự tin.',
      preparation: 'Đội hình vòng tròn ngồi hoặc đứng thoải mái.',
      rules: 'Chuyền bóng/vỗ tay theo nhịp, ai nhận tín hiệu nêu nhanh tên một môn thể thao hoặc con vật theo chủ đề.'
    },
    movements: [
      {
        name: 'Đi thường theo vạch kẻ vòng trái, vòng phải (tay tự nhiên, dang ngang)',
        ttcb: 'Đứng sau vạch xuất phát, thân thẳng, mắt quan sát hướng vạch kẻ phía trước.',
        execution: 'Đi thường bước đều men theo vạch vòng sang trái và vòng sang phải với tay đánh tự nhiên rồi tay dang ngang; thân hơi nghiêng nhẹ vào tâm vòng để giữ thăng bằng.'
      },
      {
        name: 'Đi kiễng gót vòng trái, vòng phải & Bài tập phối hợp',
        ttcb: 'Đứng sau vạch xuất phát sẵn sàng di chuyển.',
        execution: 'Thực hiện đi kiễng hai gót chân bám theo đường vòng trái/phải giữ trục thân thẳng; sau đó ghép liên hoàn đi thường đổi sang đi kiễng gót khi vòng qua mốc về đích.'
      }
    ],
    practiceOrg: 'Chia 4 đường tập có mốc vòng trái – phải rõ ràng; luân phiên thực hiện và nhận xét tư thế giữ thăng bằng.',
    practiceGame: {
      name: 'Bỏ khăn',
      purpose: 'Rèn tốc độ phản xạ vòng quanh vòng tròn, sự tập trung quan sát và vui chơi hòa đồng.',
      preparation: 'Cả lớp ngồi thành vòng tròn rộng, chuẩn bị 1 chiếc khăn sạch.',
      rules: 'Một bạn chạy nhẹ bên ngoài vòng thả khăn sau lưng bạn khác rồi chạy hết vòng về ngồi vào chỗ trống; bạn được thả khăn nhanh chóng cầm khăn đuổi chạm nhẹ.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy vòng số 8 qua hai cọc mốc cách 5 m × 2 lượt.',
      'Bài tập 2: Bật lò cò đổi chân 8 m × 2 lần.'
    ],
    applicationGuide: 'Vận dụng kiểm soát tốc độ và thăng bằng khi đi vòng tránh chướng ngại vật ở sân trường và nơi đông người.',
    evaluationRubric: {
      htt: 'Di chuyển bám sát đường vòng trái – phải mượt mà, giữ thăng bằng tốt khi kiễng gót và hỗ trợ bạn căn hướng vòng.',
      ht: 'Thực hiện được đi thường, đi kiễng gót vòng trái – phải cơ bản đúng đường kẻ.',
      cht: 'Còn bước chệch khỏi vạch vòng hoặc mất thăng bằng khi chuyển hướng.'
    }
  },
  {
    id: 'sgv_g2_c3_b3',
    grade: 2,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 3,
    title: 'Bài 3: Bài tập phối hợp di chuyển nhanh dần theo vạch kẻ thẳng',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['di chuyển nhanh dần theo vạch kẻ thẳng', 'đi nhanh chuyển sang chạy'],
    objectives: [
      'Thực hiện được đi nhanh dần theo vạch kẻ thẳng, đi nhanh chuyển sang chạy và bài tập phối hợp đúng tư thế đánh tay dọc thân.',
      'Biết điều tiết nhịp bước tăng tốc êm, không cứng vai và giảm tốc an toàn sau đích.'
    ],
    preparation: ['Kẻ 4 đường chạy thẳng dài 12–15 m có vạch chuyển tiếp ở giữa; còi, cọc mốc.'],
    warmupExercises: 'Xoay khớp cổ chân, gối, hông, vai; chạy bước nhỏ và nâng cao đùi tại chỗ.',
    warmupGame: {
      name: 'Kéo cưa, lừa xẻ',
      purpose: 'Làm nóng khớp vai – lưng – chân, rèn phối hợp nhịp nhàng theo cặp đôi.',
      preparation: 'Xếp đội hình cặp đôi đứng/ngồi đối diện cầm nhẹ hai tay nhau.',
      rules: 'Đọc đồng dao và phối hợp kéo đẩy tay nhịp nhàng đều đặn, không giật mạnh gây ngã.'
    },
    movements: [
      {
        name: 'Đi nhanh dần theo vạch kẻ thẳng & Đi nhanh chuyển sang chạy',
        ttcb: 'Đứng chân trước chân sau sát vạch xuất phát, hai tay co tự nhiên, mắt nhìn thẳng.',
        execution: 'Bước đi thường rồi tăng dần tần số bước thành đi nhanh theo vạch thẳng (đánh tay dọc thân, thân hơi đổ trước). Khi đến vạch quy định, chuyển nhịp êm từ đi nhanh sang chạy thẳng về đích, qua đích giảm tốc từ từ.'
      },
      {
        name: 'Bài tập phối hợp di chuyển nhanh dần theo vạch kẻ thẳng',
        ttcb: 'Đứng chuẩn bị sau vạch xuất phát.',
        execution: 'Kết hợp liên hoàn: đi thường (3–4 m) → đi nhanh dần (4 m) → chạy thẳng qua vạch đích (5–6 m), giữ thẳng hướng đường chạy và thở đều.'
      }
    ],
    practiceOrg: 'Chia 4 làn thẳng an toàn; tập tuần tự theo hàng giữ khoảng cách đủ rộng, sửa lỗi đánh tay ngang và phanh gấp.',
    practiceGame: {
      name: 'Con cóc là cậu ông Trời',
      purpose: 'Phát triển sức mạnh chân, phản xạ bật nhảy và không khí vui chơi gắn kết.',
      preparation: 'Kẻ vạch xuất phát và vạch đích cách nhau 6–8 m cho các tổ.',
      rules: 'Đọc câu đồng dao và bật nhảy hai chân mô phỏng chú cóc tiến về đích, tiếp đất mềm gối rồi chạy nhẹ về tiếp sức.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy bước nhỏ tăng tốc 10 m × 2 lần.',
      'Bài tập 2: Bật nhảy tại chỗ nâng gối 10 lần × 2 lần.'
    ],
    applicationGuide: 'Vận dụng đi nhanh chuyển sang chạy đúng tư thế để rèn sức bền hằng ngày và giữ khoảng cách an toàn khi chạy chơi.',
    evaluationRubric: {
      htt: 'Chuyển nhịp từ đi nhanh sang chạy mượt mà, đánh tay dọc thân chuẩn, giữ thẳng làn và nhắc bạn giảm tốc an toàn.',
      ht: 'Thực hiện cơ bản đúng đi nhanh dần và chuyển sang chạy theo vạch kẻ thẳng.',
      cht: 'Còn chạy lệch vạch, đánh tay ngang thân hoặc dừng đột ngột sau đích.'
    }
  },
  {
    id: 'sgv_g2_c3_b4',
    grade: 2,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 4,
    title: 'Bài 4: Bài tập phối hợp di chuyển nhanh dần theo vạch kẻ sang trái và sang phải',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['di chuyển nhanh dần theo vạch kẻ sang trái và sang phải', 'nhanh dần theo vạch kẻ sang trái'],
    objectives: [
      'Thực hiện được đi nhanh dần và đi nhanh chuyển sang chạy theo vạch kẻ vòng sang trái, sang phải an toàn, giữ thăng bằng.',
      'Phát triển sự linh hoạt đổi hướng và khả năng kiểm soát tốc độ cơ thể.'
    ],
    preparation: ['Kẻ vạch cong/dích dắc sang trái – phải dài 12–15 m với cọc tiêu mềm; còi, tranh SGK.'],
    warmupExercises: 'Xoay khớp cổ chân, gối, hông, vai; chạy nhẹ nhàng đổi hướng theo tín hiệu.',
    warmupGame: {
      name: 'Kết bạn',
      purpose: 'Khởi động nhanh nhẹn, tạo tâm thế hứng khởi và phối hợp nhóm ăn ý.',
      preparation: 'Chạy nhẹ theo vòng tròn rộng.',
      rules: 'Khi có lệnh hô số lượng, nhanh chóng ghép nhóm đúng số bạn và giữ trật tự.'
    },
    movements: [
      {
        name: 'Đi nhanh dần theo vạch kẻ vòng trái, vòng phải',
        ttcb: 'Đứng chân trước chân sau sau vạch xuất phát, mắt quan sát khúc vòng phía trước.',
        execution: 'Đi tăng tốc dần dọc theo vạch kẻ uốn vòng sang trái và sang phải; phối hợp đánh tay dọc thân, hơi nghiêng thân về phía tâm vòng giữ thăng bằng không văng ra ngoài vạch.'
      },
      {
        name: 'Đi nhanh chuyển sang chạy hướng trái/phải & Bài tập phối hợp',
        ttcb: 'Đứng sẵn sàng sau vạch xuất phát.',
        execution: 'Xuất phát đi nhanh theo vạch thẳng rồi chuyển êm sang chạy vòng qua các mốc sang trái và sang phải về đích; kiểm soát bước ngắn gọn khi vào góc cua để không mất thăng bằng.'
      }
    ],
    practiceOrg: 'Chia 4 đường chạy có mốc trái/phải; tập tốc độ vừa rồi tăng dần, nhận xét khả năng giữ cân bằng khi chuyển hướng.',
    practiceGame: {
      name: 'Di chuyển tiếp sức',
      purpose: 'Vận dụng kỹ năng chạy vòng trái – phải linh hoạt trong thi đua đồng đội.',
      preparation: '4 làn chạy có cọc mốc chuyển hướng và cờ đích cách 10 m.',
      rules: 'Lần lượt từng bạn chạy lượn qua cọc mốc vòng về chạm tay bạn kế tiếp; không làm đổ cọc mốc và xuất phát đúng vạch.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy dích dắc qua 4 cọc mốc × 2 lượt.',
      'Bài tập 2: Bật nhảy sang trái – sang phải qua vạch kẻ 12 lần × 2 lần.'
    ],
    applicationGuide: 'Biết giảm bước và giữ thăng bằng khi chạy rẽ hướng trong sân chơi, phòng tránh trượt ngã va chạm.',
    evaluationRubric: {
      htt: 'Chuyển hướng trái – phải nhanh, mượt, không đổ cọc mốc, kiểm soát tốt tốc độ và hướng dẫn bạn căn bước.',
      ht: 'Thực hiện được đi nhanh dần chuyển sang chạy theo vạch vòng trái, phải cơ bản đúng hướng.',
      cht: 'Còn phanh gấp, văng khỏi đường kẻ hoặc dễ mất thăng bằng khi đổi hướng.'
    }
  },
  {
    id: 'sgv_g2_c3_b5',
    grade: 2,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 5,
    title: 'Bài 5: Các động tác quỳ, ngồi cơ bản',
    periods: 2,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['các động tác quỳ ngồi cơ bản', 'quỳ ngồi cơ bản', 'quỳ cao', 'quỳ thấp'],
    objectives: [
      'Nhận biết và thực hiện được các tư thế ngồi xổm, ngồi kiễng gót, ngồi bệt thẳng chân, quỳ thấp và quỳ cao đúng kỹ thuật, giữ thẳng lưng.',
      'Rèn khả năng cảm nhận trục thân, bảo vệ khớp gối và sự khéo léo.'
    ],
    preparation: ['Thảm tập êm hoặc sân cỏ sạch, còi, tranh ảnh minh họa các tư thế quỳ – ngồi Lớp 2.'],
    warmupExercises: 'Xoay kỹ khớp gối, cổ chân, hông, vai; gập duỗi gối nhẹ nhàng tại chỗ.',
    warmupGame: {
      name: 'Mèo và chim sẻ',
      purpose: 'Làm nóng cơ thể, rèn phản xạ ngồi/đứng nhanh và sự linh hoạt.',
      preparation: 'Vẽ vòng tròn "tổ chim" trên sân; phân vai Mèo và Chim sẻ.',
      rules: 'Chim sẻ nhảy kiếm ăn ngoài tổ; khi nghe tín hiệu Mèo xuất hiện thì nhanh chóng chạy về ngồi gọn trong tổ an toàn.'
    },
    movements: [
      {
        name: 'Ngồi xổm, Ngồi kiễng hai gót chân, Ngồi bệt thẳng chân, Quỳ thấp',
        ttcb: 'Đứng nghiêm trên thảm/sân tập sạch.',
        execution: '- Ngồi xổm: Khuỵu sâu hai gối, mông hạ sát gót, hai tay đặt nhẹ trên gối hoặc chống trước, giữ thẳng lưng.\n- Ngồi kiễng gót: Tựa trên nửa trước hai bàn chân, gót nhấc cao giữ thăng bằng.\n- Ngồi bệt thẳng chân: Ngồi trên thảm hai chân duỗi khép thẳng về trước, lưng thẳng, hai tay chống nhẹ sau hông.\n- Quỳ thấp: Quỳ hai gối trên thảm, mông ngồi trên hai gót chân, thân thẳng.'
      },
      {
        name: 'Động tác Quỳ cao',
        ttcb: 'Từ tư thế quỳ thấp trên thảm.',
        execution: 'Đẩy hông nâng thân lên thẳng (đùi và thân tạo thành đường thẳng vuông góc với cẳng chân), hai tay chống hông hoặc thả lỏng dọc thân, mắt nhìn thẳng, giữ thăng bằng ổn định.'
      }
    ],
    practiceOrg: 'Tập chậm từng tư thế trên thảm theo hiệu lệnh; kiểm tra chéo cặp đôi tư thế lưng thẳng và đặt gối êm.',
    practiceGame: {
      name: 'Vượt hố tiếp sức',
      purpose: 'Phát triển sức bật chân, sự khéo léo và tinh thần cổ vũ đồng đội.',
      preparation: 'Kẻ 2 vạch song song cách nhau 50–60 cm làm "hố" trên đường chạy của các tổ.',
      rules: 'Lần lượt bật nhảy qua hố tiếp đất mềm gối, vòng qua mốc chạy về chạm tay bạn kế tiếp.'
    },
    fitnessExercises: [
      'Bài tập 1: Chuyển từ quỳ thấp lên quỳ cao nhịp đều 10 lần × 2 lần.',
      'Bài tập 2: Ngồi bệt thẳng chân vươn tay chạm mũi chân 10 lần × 2 lần.'
    ],
    applicationGuide: 'Giữ lưng thẳng khi ngồi học, ngồi sinh hoạt trên thảm và biết hạ gối nhẹ nhàng tránh chấn thương.',
    evaluationRubric: {
      htt: 'Thực hiện chính xác, mềm mại tất cả các tư thế ngồi – quỳ cơ bản, giữ trục lưng thẳng và hỗ trợ bạn sửa tư thế.',
      ht: 'Thực hiện cơ bản đúng các động tác ngồi xổm, ngồi kiễng gót, ngồi bệt, quỳ thấp và quỳ cao.',
      cht: 'Còn gù lưng, mất thăng bằng khi ngồi kiễng gót hoặc hạ gối mạnh xuống sân.'
    }
  },
  {
    id: 'sgv_g2_c3_b6',
    grade: 2,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 6,
    title: 'Bài 6: Bài tập phối hợp các tư thế quỳ, ngồi cơ bản',
    periods: 2,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['phối hợp các tư thế quỳ ngồi cơ bản', 'bài tập phối hợp các tư thế quỳ'],
    objectives: [
      'Thực hiện được các bài tập phối hợp chuyển đổi nhịp nhàng giữa các tư thế quỳ cao, quỳ thấp, ngồi xổm và ngồi bệt.',
      'Rèn độ dẻo dai khớp gối – thân mình, khả năng ghi nhớ trình tự và tự điều chỉnh thăng bằng.'
    ],
    preparation: ['Thảm tập sạch, còi, tranh minh họa Bài tập 1, 2, 3 phối hợp quỳ – ngồi Lớp 2.'],
    warmupExercises: 'Xoay khớp gối, cổ chân, hông, vai; ôn nhanh tư thế ngồi xổm, quỳ thấp, quỳ cao.',
    warmupGame: {
      name: 'Ếch nhảy',
      purpose: 'Làm nóng cơ đùi – khớp gối và tạo không khí vui vẻ trước khi tập.',
      preparation: 'Đội hình hàng ngang đứng giãn cách sau vạch xuất phát.',
      rules: 'Từ tư thế ngồi xổm bật nhảy nhẹ như chú ếch về phía trước 4–5 bước, tiếp đất êm gối.'
    },
    movements: [
      {
        name: 'Bài tập 1 (Quỳ cao – quỳ thấp gập thân) & Bài tập 2 (Ngồi xổm – tì gối kiễng gót)',
        ttcb: 'Quỳ thấp (Bài 1) / Đứng nghiêm (Bài 2) trên thảm tập.',
        execution: '- Bài tập 1: Nhịp 1 nâng thân lên quỳ cao hai tay dang ngang; nhịp 2 hạ mông quỳ thấp gập thân vươn tay về trước; nhịp 3 trở về quỳ cao; nhịp 4 về TTCB.\n- Bài tập 2: Nhịp 1 ngồi xổm hai tay chống trước; nhịp 2 chuyển tì gối nhẹ về trước kiễng gót giữ thẳng lưng; nhịp 3 về ngồi xổm; nhịp 4 đứng thẳng về TTCB.'
      },
      {
        name: 'Bài tập 3: Ngồi bệt thẳng chân đá chân lên cao – co gối',
        ttcb: 'Ngồi bệt trên thảm, hai chân duỗi thẳng, hai tay chống nhẹ phía sau hông, lưng thẳng.',
        execution: 'Nhịp 1: Co hai gối kéo gót chân về gần mông.\nNhịp 2: Duỗi thẳng nâng nhẹ hai chân (hoặc luân phiên từng chân) lên cao cách thảm 20–30 cm giữ chắc cơ bụng.\nNhịp 3: Co gối như nhịp 1.\nNhịp 4: Duỗi chân hạ êm về TTCB.'
      }
    ],
    practiceOrg: 'Tập chậm từng bài tập trên thảm theo nhịp 2×4, chia tổ luân phiên trình diễn và nhận xét độ mềm dẻo.',
    practiceGame: {
      name: 'Tung vòng vào đích',
      purpose: 'Rèn sự khéo léo tay – mắt, ước lượng khoảng cách và tinh thần trung thực.',
      preparation: 'Cọc đích đặt cách vạch tung 2,5–3 m; mỗi tổ 3–5 vòng nhựa.',
      rules: 'Lần lượt đứng sau vạch tung vòng sao cho vòng tròng vào cọc đích; tính tổng số vòng trúng đích của mỗi đội.'
    },
    fitnessExercises: [
      'Bài tập 1: Ngồi bệt co – duỗi chân theo nhịp 10 lần × 2 lần.',
      'Bài tập 2: Đứng lên ngồi xuống kết hợp vươn tay 10 lần × 2 lần.'
    ],
    applicationGuide: 'Tự tập các bài tập phối hợp quỳ, ngồi trên thảm ở nhà giúp tăng độ dẻo dai cơ chân và cơ bụng.',
    evaluationRubric: {
      htt: 'Chuyển đổi nhịp nhàng giữa các tư thế quỳ – ngồi, giữ lưng thẳng, kiểm soát cơ bụng tốt và hỗ trợ bạn chỉnh nhịp.',
      ht: 'Thực hiện cơ bản đúng trình tự các bài tập phối hợp quỳ, ngồi theo nhịp đếm.',
      cht: 'Còn nhầm trình tự chuyển tư thế hoặc mất thăng bằng khi co duỗi chân.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN: BÓNG RỔ & BƠI LỚP 2 ----------
  {
    id: 'sgv_g2_br_b12',
    grade: 2,
    topic: 'Thể thao tự chọn: Bóng rổ',
    lessonNumber: 1,
    title: 'Bài 1-2: Động tác di chuyển không bóng & Động tác dẫn bóng',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['di chuyển không bóng', 'động tác dẫn bóng', 'nhảy dừng'],
    objectives: [
      'Thực hiện được nhảy bằng hai chân, một chân, nhảy dừng không bóng và làm quen lăn bóng, dẫn bóng cao tay tại chỗ – di chuyển.',
      'Hình thành cảm giác bóng bằng các đầu ngón tay và ý thức phối hợp đồng đội.'
    ],
    preparation: ['Sân tập phẳng, bóng rổ cỡ nhỏ (số 5) cho các tổ, cọc mốc, còi, tranh SGK.'],
    warmupExercises: 'Xoay kỹ khớp cổ tay, ngón tay, vai, hông, gối, cổ chân; chạy nhẹ vòng sân.',
    warmupGame: {
      name: 'Phản xạ nhanh',
      purpose: 'Khởi động nhanh nhẹn, rèn tốc độ xử lý tín hiệu và giữ thăng bằng tốt.',
      preparation: 'Đứng đối diện theo cặp hoặc 4 hàng ngang.',
      rules: 'Nghe khẩu lệnh bật nhảy, dừng nhanh hoặc chạm tay vào bóng trước khi đối phương kịp phản ứng.'
    },
    movements: [
      {
        name: 'Nhảy bằng hai chân, nhảy bằng một chân & Động tác nhảy dừng',
        ttcb: 'Đứng hai chân rộng bằng vai, gối hơi khuỵu, thân hơi đổ trước, hai tay co tự nhiên.',
        execution: 'Thực hiện bật nhảy nhẹ bằng hai chân và luân phiên từng chân về trước; khi nghe tín hiệu thực hiện nhảy dừng tiếp đất đồng thời hai chân rộng bằng vai, hạ thấp trọng tâm giữ thăng bằng vững không bước trượt.'
      },
      {
        name: 'Lăn bóng qua lại, chuyền vòng quanh eo & Dẫn bóng cao tay tại chỗ',
        ttcb: 'Đứng hai chân rộng bằng vai, gối khuỵu nhẹ, các ngón tay mở tự nhiên ôm bóng.',
        execution: 'Lăn bóng bằng đầu ngón tay qua lại trước thân, chuyền bóng vòng quanh eo; sau đó dùng các đầu ngón tay ấn bóng nảy thẳng đứng ngang thắt lưng tại chỗ (không đập bằng lòng bàn tay), mắt ngẩng quan sát.'
      },
      {
        name: 'Dẫn bóng di chuyển nhanh dần lên trước',
        ttcb: 'Đứng chân trước chân sau, tay thuận đặt trên bóng sẵn sàng di chuyển.',
        execution: 'Đẩy bóng chếch nhẹ về trước phía ngoài bàn chân cùng bên, phối hợp đi nhanh dần theo nhịp nảy của bóng, giữ bóng cao ngang thắt lưng và ngẩng đầu quan sát phía trước.'
      }
    ],
    practiceOrg: 'Tập không bóng đồng loạt, sau đó chia nhóm luân phiên tập cảm giác bóng và dẫn bóng tại chỗ – di chuyển ngắn.',
    practiceGame: {
      name: 'Dẫn bóng tiếp sức',
      purpose: 'Vận dụng kỹ thuật dẫn bóng kiểm soát tốt nhịp nảy trong thi đua đồng đội.',
      preparation: '4 hàng dọc sau vạch xuất phát, cờ mốc cách 8 m, mỗi đội 1 quả bóng.',
      rules: 'Dẫn bóng vòng qua mốc quay về chuyền cho bạn kế tiếp; nếu bóng lăn xa phải nhặt lại tiếp tục từ chỗ rơi bóng.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy tại chỗ hai chân chạm bóng trên cao 10 lần × 2 lần.',
      'Bài tập 2: Chạy bước nhỏ luân phiên đổi hướng 8 m × 2 lần.'
    ],
    applicationGuide: 'Vận dụng tập nhảy dừng và dẫn bóng rổ lành mạnh cùng bạn bè trong giờ ra chơi, rèn sự khéo léo.',
    evaluationRubric: {
      htt: 'Nhảy dừng chắc trọng tâm, dẫn bóng êm bằng đầu ngón tay, mắt quan sát tốt và hỗ trợ bạn chỉnh lực tay.',
      ht: 'Thực hiện cơ bản đúng nhảy dừng và dẫn bóng tại chỗ, bước đầu dẫn bóng di chuyển ngắn.',
      cht: 'Còn đập bóng bằng lòng bàn tay, cúi gằm nhìn bóng hoặc dễ để mất bóng.'
    }
  },
  {
    id: 'sgv_g2_br_b34',
    grade: 2,
    topic: 'Thể thao tự chọn: Bóng rổ',
    lessonNumber: 3,
    title: 'Bài 3-4: Động tác tung – bắt bóng bằng hai tay & Ném rổ hai tay trước ngực',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['tung bắt bóng bằng hai tay', 'ném rổ hai tay trước ngực', 'tung – bắt bóng'],
    objectives: [
      'Thực hiện được tung – bắt bóng bằng hai tay tại chỗ, di chuyển và bước đầu thực hiện ném rổ hai tay trước ngực cự li gần.',
      'Rèn khả năng ước lượng lực, phối hợp tay – mắt và tinh thần chia sẻ, hợp tác.'
    ],
    preparation: ['Bóng rổ nhỏ (số 5), bảng rổ thấp/vòng đích cự li gần, còi, tranh ảnh SGK.'],
    warmupExercises: 'Xoay khớp cổ tay, ngón tay, vai, khuỷu tay, hông, gối; tung bắt bóng nhẹ tại chỗ.',
    warmupGame: {
      name: 'Biểu tượng',
      purpose: 'Khởi động vui tươi, tăng khả năng quan sát và phản xạ phối hợp.',
      preparation: 'Cả lớp đứng đội hình vòng tròn rộng.',
      rules: 'Quan sát ký hiệu động tác thể thao được nêu và mô phỏng thật nhanh, chính xác.'
    },
    movements: [
      {
        name: 'Tại chỗ tung bóng ra trước bằng hai tay & Di chuyển tung – bắt bóng',
        ttcb: 'Đứng hai chân rộng bằng vai, gối hơi khuỵu, hai tay mở ngón cầm hai bên bóng trước ngực.',
        execution: 'Hạ nhẹ bóng rồi đẩy duỗi tay tung bóng theo đường vòng cung ra trước cho bạn; khi bắt bóng vươn hai tay mở ngón đón bóng và thu nhẹ về ngực giảm lực. Tiếp theo tập di chuyển chậm phối hợp tung – bắt cặp đôi.'
      },
      {
        name: 'Tại chỗ ném rổ hai tay trước ngực cự li gần',
        ttcb: 'Đứng chân trước chân sau (hoặc hai chân rộng bằng vai) đối diện bảng rổ cự li gần, hai tay cầm bóng trước ngực, mắt hướng mục tiêu.',
        execution: 'Khuỵu nhẹ hai gối hạ trọng tâm, sau đó đạp mạnh hai chân kết hợp duỗi thẳng hai tay đẩy bóng theo hình vòng cung lên cao vào bảng/vòng rổ, các ngón tay miết nhẹ theo bóng.'
      }
    ],
    practiceOrg: 'Tập cặp đôi tung – bắt bóng cự li 2–3 m, sau đó chia nhóm xếp hàng tập ném rổ cự li gần an toàn.',
    practiceGame: {
      name: 'Chuyển nhanh, nhảy nhanh',
      purpose: 'Phát triển phối hợp chuyền – bắt bóng nhịp nhàng và phản xạ bật nhảy.',
      preparation: 'Chia các đội xếp hàng dọc cầm bóng, đánh dấu vạch đích cách 6 m.',
      rules: 'Chuyền bóng dọc hàng bằng hai tay đúng kỹ thuật; bạn cuối hàng nhận bóng chạy lên đầu hàng tiếp tục chu kì.'
    },
    fitnessExercises: [
      'Bài tập 1: Tung bóng lên cao vỗ tay 1 nhịp rồi bắt bóng 10 lần × 2 lần.',
      'Bài tập 2: Đứng lên ngồi xuống cầm bóng trước ngực 10 lần × 2 lần.'
    ],
    applicationGuide: 'Tập tung – bắt bóng cùng người thân hoặc bạn bè giúp tăng phản xạ mắt – tay và gắn kết tình bạn.',
    evaluationRubric: {
      htt: 'Tung – bắt bóng êm tay, đúng tầm ngực, ném rổ đúng tư thế vòng cung và chủ động nhắc bạn mở ngón tay đón bóng.',
      ht: 'Thực hiện cơ bản đúng tung – bắt bóng bằng hai tay và tư thế ném rổ hai tay trước ngực cự li gần.',
      cht: 'Còn đón bóng cứng tay dễ rơi hoặc đẩy bóng thẳng ngang thiếu vòng cung.'
    }
  },
  {
    id: 'sgv_g2_boi_all',
    grade: 2,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 1,
    title: 'Thực hành kĩ năng làm quen nước / Ôn tập trò chơi vận động phát triển thể lực',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 2 (KNTT)',
    source: 'official-sgv',
    keywords: ['làm quen nước', 'ôm gối nổi người', 'nổi người duỗi thẳng', 'đạp thành bể'],
    objectives: [
      'Biết nguyên tắc an toàn môi trường nước và thực hiện được kĩ năng làm quen nước (ôm gối nổi, duỗi thẳng nổi, đạp thành bể lướt nước) hoặc mô phỏng trên cạn kết hợp trò chơi phát triển thể lực.',
      'Rèn sự bình tĩnh, kỷ luật an toàn tuyệt đối và ý thức phòng chống đuối nước.'
    ],
    preparation: ['Bể bơi nông an toàn có cứu hộ (hoặc thảm tập mô phỏng trên cạn), phao hỗ trợ, còi, tranh SGK.'],
    warmupExercises: 'Trên cạn: xoay kỹ các khớp cổ, vai, hông, gối, cổ chân; tập hít bằng miệng – thở ra từ từ.',
    warmupGame: {
      name: 'Chim bay, cò bay',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nghe lệnh và sự tập trung an toàn.',
      preparation: 'Đứng vòng tròn rộng trên sân khô/thành bể an toàn.',
      rules: 'Nghe hô tên loài biết bay thì giang hai tay vẫy; hô vật không biết bay phải đứng yên.'
    },
    movements: [
      {
        name: 'Ôm gối nổi người & Nổi người duỗi thẳng chân tay (hoặc mô phỏng nhịp thở – giữ nổi trên cạn)',
        ttcb: 'Đứng vững nơi nước nông ngang ngực (hoặc tư thế mô phỏng trên thảm), tinh thần bình tĩnh.',
        execution: 'Hít hơi sâu bằng miệng, nín thở cúi mặt xuống nước, co hai gối thu tay ôm sát cẳng chân để thân nổi tự nhiên hình "quả bóng", sau đó duỗi thẳng hai tay – hai chân thả lỏng nổi ngang mặt nước rồi co chân đứng dậy từ từ.'
      },
      {
        name: 'Đạp thành bể / Đạp đáy bể lướt nước (hoặc mô phỏng tư thế lướt nước trên cạn)',
        ttcb: 'Lưng tựa thành bể, một chân co đặt bàn chân vào thành bể, hai tay duỗi thẳng khép sát tai.',
        execution: 'Hít sâu úp mặt xuống nước, đạp duỗi mạnh chân đẩy thân lướt thẳng về trước thành tư thế mũi tên gọn gàng, giữ thẳng đầu giữa hai cánh tay rồi nhẹ nhàng hạ chân đứng lên.'
      }
    ],
    practiceOrg: 'Tập mô phỏng nhịp thở và tư thế mũi tên trên cạn trước; thực hành theo nhóm nhỏ có giám sát an toàn tuyệt đối.',
    practiceGame: {
      name: 'Tên lửa',
      purpose: 'Tạo hứng thú thực hành tư thế lướt thẳng gọn và nâng cao sự mạnh dạn.',
      preparation: 'Đường lướt ngắn trong vùng nước nông an toàn (hoặc đường bật lướt mô phỏng trên sân).',
      rules: 'Thực hiện tư thế mũi tên duỗi thẳng lướt nhẹ về đích theo hiệu lệnh; đảm bảo khoảng cách an toàn.'
    },
    fitnessExercises: [
      'Bài tập 1: Mô phỏng nằm sấp vươn tay mũi tên – đập chân nhẹ 15 giây × 2 lần.',
      'Bài tập 2: Đứng lên ngồi xuống kết hợp hít thở đều 10 lần × 2 lần.'
    ],
    applicationGuide: 'Ghi nhớ tuyệt đối không tự ý xuống ao hồ, sông suối; chỉ đi bơi cùng người lớn tại nơi có cứu hộ.',
    evaluationRubric: {
      htt: 'Bình tĩnh điều tiết nhịp thở đúng, giữ tư thế nổi và lướt thẳng gọn, tuân thủ tuyệt đối nội quy an toàn.',
      ht: 'Thực hiện cơ bản đúng kỹ thuật làm quen nước/mô phỏng tư thế nổi và lướt nước.',
      cht: 'Còn rụt rè, gồng cứng người hoặc chưa nắm chắc nhịp hít – thở an toàn.'
    }
  }
];

// ============================================================================
// GIÁO DỤC THỂ CHẤT LỚP 4 — KẾT NỐI TRI THỨC VỚI CUỘC SỐNG (13 ĐƠN VỊ BÀI HỌC)
// ============================================================================
export const SGV_GRADE_4_LESSONS: SgvLessonUnit[] = [
  // ---------- CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ ----------
  {
    id: 'sgv_g4_c1_b1',
    grade: 4,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 1,
    title: 'Bài 1: Đi đều vòng bên phải',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['đi đều vòng bên phải', 'vòng bên phải'],
    objectives: [
      'Thực hiện được động tác đi đều vòng bên phải theo đội hình một hàng dọc và nhiều hàng dọc đúng khẩu lệnh, giữ thẳng hàng ngang – hàng dọc.',
      'Rèn tính kỷ luật tập thể, tự chủ nhịp bước 1–2 và khả năng quan sát điều chỉnh độ dài bước chân.'
    ],
    preparation: ['Sân tập rộng, kẻ vạch chuẩn góc vòng phải 90°; còi, cờ mốc, tranh ảnh SGK Lớp 4.'],
    warmupExercises: 'Xoay kỹ khớp cổ, vai, hông, gối, cổ chân; ôn nhanh giậm chân tại chỗ và đi đều thẳng.',
    warmupGame: {
      name: 'Gió thổi',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nhanh theo khẩu lệnh định hướng và sự tập trung.',
      preparation: 'Đội hình 4 hàng ngang giãn cách rộng.',
      rules: 'Nghe hô "Gió thổi sang phải / sang trái / về trước!", cả lớp đồng loạt nghiêng người hoặc bước đổi hướng nhanh theo lệnh.'
    },
    movements: [
      {
        name: 'Đi đều vòng bên phải (từ đội hình một hàng dọc)',
        ttcb: 'Đội hình một hàng dọc đang đi đều nhịp 1–2 thẳng hướng.',
        command: 'Khẩu lệnh: "Vòng bên phải... bước!" (động lệnh "Bước" rơi vào chân phải).',
        execution: 'Sau động lệnh "Bước", em đầu hàng bước thêm chân trái một bước rồi lấy mũi chân trái làm trụ xoay thân 90° sang phải, tiếp tục đi đều theo hướng mới. Các em sau đi đến đúng điểm mốc mới thực hiện vòng phải.'
      },
      {
        name: 'Nhiều hàng dọc đi đều vòng bên phải',
        ttcb: 'Đội hình 2–4 hàng dọc đang đi đều thẳng hàng ngang và hàng dọc.',
        command: 'Khẩu lệnh: "Vòng bên phải... bước!"',
        execution: 'Khi vòng phải, hàng trong cùng (bên phải) bước ngắn lại để làm trục xoay; các hàng phía ngoài bước dài hơn một chút để giữ thẳng hàng ngang khi quay 90°, sau khi vòng hết góc thì cả khối tiếp tục đi đều bình thường.'
      }
    ],
    practiceOrg: 'Tập đi đều vòng phải từng hàng dọc rồi ghép 2–4 hàng dọc; tổ trưởng hô nhịp 1–2 và tự nhận xét độ thẳng hàng.',
    practiceGame: {
      name: 'Chạy tiếp sức theo vòng tròn',
      purpose: 'Phát triển tốc độ chạy đường vòng, kỹ năng trao nhận tín hiệu và tinh thần đồng đội.',
      preparation: 'Kẻ đường chạy vòng tròn có vạch xuất phát và cờ/gậy tiếp sức cho các đội.',
      rules: 'Lần lượt chạy vòng tròn đúng chiều quy định, trao gậy tiếp sức đúng khu vực không làm rơi gậy.'
    },
    fitnessExercises: [
      'Bài tập 1: Nâng cao đùi tại chỗ nhịp nhanh 15 giây × 2 lần.',
      'Bài tập 2: Chạy con thoi 10 m × 2 lần.'
    ],
    applicationGuide: 'Vận dụng đi đều vòng phải ngay ngắn khi diễu hành, tập hợp toàn trường và sinh hoạt Đội.',
    evaluationRubric: {
      htt: 'Đi đều đúng nhịp 1–2, biết tự điều chỉnh bước ngắn (hàng trong) – bước dài (hàng ngoài) giữ thẳng hàng và nhắc bạn chỉnh cự ly.',
      ht: 'Thực hiện cơ bản đúng kỹ thuật một hàng dọc và nhiều hàng dọc đi đều vòng bên phải.',
      cht: 'Còn vòng sớm trước mốc, xô hàng ngang khi quay góc hoặc bị lệch nhịp 1–2.'
    }
  },
  {
    id: 'sgv_g4_c1_b2',
    grade: 4,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 2,
    title: 'Bài 2: Đi đều vòng bên trái',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['đi đều vòng bên trái', 'vòng bên trái'],
    objectives: [
      'Thực hiện được đi đều vòng bên trái theo đội hình một hàng dọc và nhiều hàng dọc đúng động lệnh chân trái, thẳng hàng, đều nhịp.',
      'Biết so sánh điều chỉnh bước hàng trong – hàng ngoài giữa vòng phải và vòng trái.'
    ],
    preparation: ['Sân tập rộng, kẻ vạch chuẩn góc vòng trái 90°; còi, cọc mốc, tranh ảnh SGK.'],
    warmupExercises: 'Xoay khớp cổ, vai, hông, gối, cổ chân; ôn nhanh đi đều và đứng lại.',
    warmupGame: {
      name: 'Số chẵn, số lẻ',
      purpose: 'Rèn tốc độ phản xạ tư duy, sự tập trung và khởi động cơ chân.',
      preparation: 'Chia 2 hàng ngang đứng quay lưng (hoặc đối diện) cách nhau 2 m.',
      rules: 'Quy ước 1 bên là Số chẵn, 1 bên là Số lẻ; nghe hô số nào thì đội đó nhanh chóng chạy về vạch an toàn, đội kia đuổi chạm nhẹ.'
    },
    movements: [
      {
        name: 'Đi đều vòng bên trái (từ đội hình một hàng dọc)',
        ttcb: 'Đội hình một hàng dọc đang đi đều nhịp 1–2.',
        command: 'Khẩu lệnh: "Vòng bên trái... bước!" (động lệnh "Bước" rơi vào chân trái).',
        execution: 'Sau động lệnh "Bước", em đầu hàng bước thêm chân phải một bước rồi xoay thân 90° sang trái đi đều theo hướng mới; các em phía sau đi tới đúng vị trí điểm vòng mới chuyển hướng.'
      },
      {
        name: 'Nhiều hàng dọc đi đều vòng bên trái',
        ttcb: 'Đội hình 2–4 hàng dọc đang đi đều giữ thẳng hàng.',
        command: 'Khẩu lệnh: "Vòng bên trái... bước!"',
        execution: 'Hàng bên trái (hàng trong) bước ngắn làm trục xoay 90°; các hàng bên phải (hàng ngoài) chủ động bước rộng hơn để giữ thẳng hàng ngang suốt quá trình vòng rồi đồng loạt đi đều theo hướng mới.'
      }
    ],
    practiceOrg: 'Tập một hàng dọc rồi ghép nhiều hàng dọc đi đều vòng trái kết hợp ôn vòng phải; tự đánh giá độ đều nhịp.',
    practiceGame: {
      name: 'Vượt rào tiếp sức',
      purpose: 'Phát triển sức bật, sự khéo léo vượt chướng ngại vật và tinh thần đồng đội.',
      preparation: 'Đặt 2–3 rào thấp an toàn (cao 20–25 cm) trên đường chạy của các tổ.',
      rules: 'Lần lượt chạy bật vượt qua các rào thấp không làm đổ rào, vòng qua cờ mốc chạy về chạm tay bạn kế tiếp.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy tiến về trước 2 chân qua 4 vạch × 2 lượt.',
      'Bài tập 2: Chạy gót chạm mông tại chỗ 15 giây × 2 lần.'
    ],
    applicationGuide: 'Vận dụng đi đều vòng trái – vòng phải chuẩn mực trong nghi thức Đội và hoạt động diễu hành tập thể.',
    evaluationRubric: {
      htt: 'Vòng trái đúng điểm mốc, điều chỉnh độ dài bước hàng trong/ngoài khéo léo giữ thẳng hàng ngang và hỗ trợ tổ giữ nhịp.',
      ht: 'Thực hiện cơ bản đúng đi đều vòng bên trái một hàng dọc và nhiều hàng dọc.',
      cht: 'Còn nhầm hướng trái/phải, cắt góc vòng sớm hoặc bị lệch nhịp 1–2.'
    }
  },
  {
    id: 'sgv_g4_c1_b3',
    grade: 4,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 3,
    title: 'Bài 3: Đi đều vòng sau',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['đi đều vòng sau', 'vòng sau bên phải', 'vòng sau bên trái'],
    objectives: [
      'Thực hiện được đi đều vòng sau (180°) theo đội hình một hàng dọc và nhiều hàng dọc giữ cự ly an toàn, không xô lệch.',
      'Phát triển khả năng quan sát không gian, tự kiểm soát nhịp chân và kỷ luật đội hình.'
    ],
    preparation: ['Sân tập rộng, kẻ vạch vòng 180° và đặt mốc rõ ràng; còi, tranh ảnh SGK.'],
    warmupExercises: 'Xoay kỹ các khớp, ôn nhanh đi đều vòng trái, vòng phải và đổi chân khi đi đều sai nhịp.',
    warmupGame: {
      name: 'Sáng – Tối',
      purpose: 'Rèn tốc độ phản xạ theo tín hiệu đối lập và khởi động linh hoạt.',
      preparation: 'Đội hình 4 hàng ngang giãn cách rộng.',
      rules: 'Hô "Sáng" thì vươn tay đứng kiễng gót; hô "Tối" thì ngồi xổm khép tay thật nhanh và chính xác.'
    },
    movements: [
      {
        name: 'Một hàng dọc đi đều vòng sau bên phải / bên trái',
        ttcb: 'Đội hình một hàng dọc đang đi đều nhịp 1–2.',
        command: 'Khẩu lệnh: "Vòng sau (bên phải / bên trái)... bước!"',
        execution: 'Em đầu hàng đi vòng cung 180° sang phải (hoặc trái) cách hàng cũ khoảng 1–1,5 m để đi ngược chiều song song với đội hình đang tiến tới; các em sau lần lượt vòng theo đúng quỹ đạo, không va chạm.'
      },
      {
        name: 'Nhiều hàng dọc đi đều vòng sau bên phải / bên trái',
        ttcb: 'Đội hình 2–4 hàng dọc đang đi đều thẳng hàng.',
        command: 'Khẩu lệnh: "Vòng sau (bên phải / bên trái)... bước!"',
        execution: 'Hàng phía trong thu ngắn bước làm trục xoay cung 180°, các hàng phía ngoài mở rộng bước giữ thẳng hàng ngang song song; sau khi hoàn thành vòng 180° thì toàn khối tiếp tục đi đều theo hướng ngược lại.'
      }
    ],
    practiceOrg: 'Tập chậm theo từng tổ trước khi ghép nhiều hàng dọc; tổ trưởng điều hành hô nhịp và kiểm tra khoảng cách vòng.',
    practiceGame: {
      name: 'Đội nào nhanh hơn',
      purpose: 'Rèn tốc độ di chuyển vòng qua mốc 180° và tinh thần thi đua trung thực.',
      preparation: 'Chia các tổ xếp hàng dọc sau vạch xuất phát, cờ mốc đặt cách 10 m.',
      rules: 'Xuất phát đúng lệnh, chạy nhanh vòng 180° quanh cờ mốc quay về chạm tay bạn kế tiếp.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy con thoi 10 m × 3 lượt.',
      'Bài tập 2: Đứng lên ngồi xuống kết hợp bật nhẹ 12 lần × 2 lần.'
    ],
    applicationGuide: 'Vận dụng đi đều vòng phải, vòng trái, vòng sau linh hoạt trong các hoạt động nghi thức Đội và lễ hội trường.',
    evaluationRubric: {
      htt: 'Thực hiện đi đều vòng sau 180° gọn, giữ đúng khoảng cách an toàn không va chạm và dẫn dắt tổ giữ thẳng hàng.',
      ht: 'Thực hiện cơ bản đúng động tác đi đều vòng sau một hàng dọc và nhiều hàng dọc.',
      cht: 'Còn vòng quá hẹp gây va chạm với hàng sau hoặc đánh mất nhịp 1–2.'
    }
  },

  // ---------- CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI VÒNG ----------
  {
    id: 'sgv_g4_c2_b1',
    grade: 4,
    topic: 'Chủ đề 2: Bài tập thể dục với vòng',
    lessonNumber: 1,
    title: 'Bài 1: Động tác vươn thở, động tác tay, động tác chân với vòng',
    periods: 6,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['vươn thở động tác tay động tác chân với vòng', 'vươn thở với vòng', 'tay với vòng', 'chân với vòng'],
    objectives: [
      'Thực hiện được động tác vươn thở, động tác tay và động tác chân với vòng đúng nhịp 2×8, đúng biên độ và giữ khoảng cách an toàn.',
      'Biết cách cầm vòng chắc chắn, điều khiển quỹ đạo vòng hài hòa với hơi thở và nhịp chân.'
    ],
    preparation: ['Vòng thể dục nhựa nhẹ đủ cho cả lớp, còi, tranh ảnh minh họa 3 động tác với vòng Lớp 4.'],
    warmupExercises: 'Xoay kỹ khớp cổ tay, khuỷu tay, vai, hông, gối, cổ chân; làm quen cầm vòng xoay nhẹ cổ tay.',
    warmupGame: {
      name: 'Làm theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, rèn phản xạ nhanh khi cầm vòng và ý thức giữ khoảng cách an toàn.',
      preparation: 'Đội hình 4 hàng ngang giãn cách rộng, mỗi bạn cầm 1 vòng thể dục.',
      rules: 'Nghe khẩu lệnh đưa vòng lên cao, ra trước, đặt xuống đất bước vào/ra vòng thật nhanh và không chạm vào bạn.'
    },
    movements: [
      {
        name: 'Động tác Vươn thở với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm hai bên mép vòng (vòng áp nhẹ trước đùi).',
        execution: 'Nhịp 1: Bước chân trái ra trước, dồn trọng tâm chân trái, kiễng gót chân phải; hai tay đưa vòng lên cao chếch trước, ngẩng mặt nhìn vòng, hít sâu bằng mũi.\nNhịp 2: Thu chân trái về, hạ vòng xuống trước đùi, thở ra chậm bằng miệng.\nNhịp 3: Như nhịp 1 đổi bước chân phải.\nNhịp 4: Về TTCB. Nhịp 5–8 lặp lại nhịp nhàng.'
      },
      {
        name: 'Động tác Tay với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm hai bên mép vòng trước đùi.',
        execution: 'Nhịp 1: Bước chân trái sang ngang rộng bằng vai, hai tay đưa vòng thẳng ra trước ngang vai.\nNhịp 2: Đưa vòng thẳng lên cao trên đầu, mắt nhìn theo vòng.\nNhịp 3: Hạ vòng thẳng ra trước ngang vai như nhịp 1.\nNhịp 4: Thu chân trái, hạ vòng về TTCB. Nhịp 5–8 lặp lại đổi bước chân phải.'
      },
      {
        name: 'Động tác Chân với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm vòng trước đùi.',
        execution: 'Nhịp 1: Kiễng hai gót chân, hai tay đưa vòng lên cao thẳng, giữ thân vững.\nNhịp 2: Hạ gót khuỵu gối (lưng thẳng), hai tay đưa vòng thẳng ra trước ngang ngực.\nNhịp 3: Đứng thẳng kiễng gót, đưa vòng lên cao như nhịp 1.\nNhịp 4: Về TTCB. Nhịp 5–8 lặp lại đều nhịp.'
      }
    ],
    practiceOrg: 'Giãn cách rộng an toàn, tập từng động tác với vòng chậm rồi ghép liên hoàn 3 động tác theo tổ.',
    practiceGame: {
      name: 'Nhảy lướt sóng',
      purpose: 'Phát triển sức bật chân, khả năng phối hợp nhịp bật theo tín hiệu và tinh thần tập thể.',
      preparation: 'Xếp hàng ngang cách nhau 1 sải tay, dùng dây/gậy mềm lướt thấp sát mặt sân (hoặc vòng đặt hàng).',
      rules: 'Khi "con sóng" lướt tới, bật nhảy hai chân nhịp nhàng vượt qua không chạm dây, tiếp đất mềm gối.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy vào – ra vòng đặt dưới sân 15 lần × 2 lần.',
      'Bài tập 2: Nâng cao đùi tại chỗ cầm vòng trước ngực 15 giây × 2 lần.',
      'Bài tập 3: Đứng lên ngồi xuống đưa vòng ra trước 12 lần × 2 lần.'
    ],
    applicationGuide: 'Tự tập 3 động tác với vòng vào buổi sáng hoặc giờ ra chơi; giữ gìn, thu dọn vòng gọn gàng sau tập.',
    evaluationRubric: {
      htt: 'Cầm vòng chắc, thực hiện dứt khoát đúng biên độ 2×8 nhịp cả 3 động tác, giữ khoảng cách an toàn và giúp bạn chỉnh hướng vòng.',
      ht: 'Thực hiện cơ bản đúng động tác vươn thở, tay, chân với vòng theo nhịp đếm.',
      cht: 'Còn cầm lỏng vòng, lệch mặt phẳng vòng hoặc mất thăng bằng khi kiễng gót.'
    }
  },
  {
    id: 'sgv_g4_c2_b2',
    grade: 4,
    topic: 'Chủ đề 2: Bài tập thể dục với vòng',
    lessonNumber: 2,
    title: 'Bài 2: Động tác lườn, động tác lưng – bụng, động tác toàn thân với vòng',
    periods: 6,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['lườn động tác lưng bụng động tác toàn thân với vòng', 'lườn với vòng', 'lưng bụng với vòng', 'toàn thân với vòng'],
    objectives: [
      'Thực hiện được động tác lườn, động tác lưng – bụng và động tác toàn thân với vòng đúng kỹ thuật, đúng nhịp 2×8.',
      'Ghép nối liền mạch với 3 động tác trước, tăng cường độ dẻo dai cơ thân mình và kiểm soát dụng cụ an toàn.'
    ],
    preparation: ['Vòng thể dục đủ cho cả lớp, còi, tranh minh họa động tác lườn, lưng – bụng, toàn thân với vòng.'],
    warmupExercises: 'Xoay khớp cổ tay, vai, hông, gối, cổ chân; ép lườn và vặn mình nhẹ với vòng.',
    warmupGame: {
      name: 'Quân xanh, quân đỏ',
      purpose: 'Khởi động nhanh nhẹn, rèn tốc độ phản xạ và tinh thần đồng đội.',
      preparation: 'Chia 2 đội đứng đối diện vạch giữa sân, đặt vạch an toàn phía sau mỗi đội.',
      rules: 'Nghe hô "Quân xanh!" hoặc "Quân đỏ!", đội được gọi nhanh chóng chạy về vạch an toàn, đội kia đuổi chạm nhẹ.'
    },
    movements: [
      {
        name: 'Động tác Lườn với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm hai bên mép vòng trước đùi.',
        execution: 'Nhịp 1: Bước chân trái sang ngang rộng bằng vai, hai tay đưa vòng lên cao thẳng.\nNhịp 2: Nghiêng lườn sang trái (hai chân thẳng, hai tay thẳng giữ vòng chếch sang trái).\nNhịp 3: Đứng thẳng thân, vòng trên cao như nhịp 1.\nNhịp 4: Thu chân, hạ vòng về TTCB. Nhịp 5–8 lặp lại đổi nghiêng sang phải.'
      },
      {
        name: 'Động tác Lưng – bụng với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm vòng trước đùi.',
        execution: 'Nhịp 1: Bước chân trái sang ngang rộng hơn vai, hai tay đưa vòng lên cao thẳng, ưỡn nhẹ ngực.\nNhịp 2: Cúi gập sâu thân về trước (giữ thẳng hai gối), đưa vòng chạm gần mũi chân.\nNhịp 3: Đứng thẳng thân, đưa vòng thẳng ra trước ngang vai.\nNhịp 4: Thu chân về TTCB. Nhịp 5–8 lặp lại đổi bước chân phải.'
      },
      {
        name: 'Động tác Toàn thân với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm vòng trước đùi.',
        execution: 'Nhịp 1: Bước chân trái ra trước khuỵu gối (chân phải thẳng phía sau), hai tay đưa vòng thẳng lên cao.\nNhịp 2: Rút chân trái về sát chân phải, cúi gập thân sâu đưa vòng xuống trước cẳng chân (thẳng gối).\nNhịp 3: Ngồi xổm (kiễng gót, thẳng lưng), hai tay đưa vòng thẳng ra trước ngang vai.\nNhịp 4: Đứng lên về TTCB. Nhịp 5–8 lặp lại đổi bước chân phải.'
      }
    ],
    practiceOrg: 'Tập chậm đúng biên độ với vòng đồng loạt, chia tổ luyện tập ghép 6 động tác và nhận xét lỗi chùng gối/lệch vòng.',
    practiceGame: {
      name: 'Chạy đổi vòng',
      purpose: 'Phát triển tốc độ di chuyển, sự nhanh nhạy quan sát và tinh thần vui chơi công bằng.',
      preparation: 'Đặt các vòng thể dục trên sân ít hơn số người chơi 1 vòng (hoặc theo đội hình vòng tròn).',
      rules: 'Chạy nhẹ quanh các vòng theo nhịp vỗ tay; nghe tiếng còi nhanh chóng bước đứng gọn vào một vòng trống.'
    },
    fitnessExercises: [
      'Bài tập 1: Nghiêng lườn cầm vòng trên cao luân phiên 12 lần × 2 lần.',
      'Bài tập 2: Nằm ngửa gập bụng cầm vòng 10 – 12 lần × 2 lần.',
      'Bài tập 3: Bật nhảy liên hoàn qua 4 vòng đặt thẳng hàng × 2 lượt.'
    ],
    applicationGuide: 'Tự ôn ghép 6 động tác với vòng giúp tăng sức dẻo dai cột sống và rèn thói quen tập thể dục mỗi ngày.',
    evaluationRubric: {
      htt: 'Thực hiện đúng kỹ thuật, căng biên độ lườn – lưng bụng – toàn thân, giữ thẳng gối khi gập thân và hỗ trợ bạn sửa nhịp.',
      ht: 'Thực hiện cơ bản đúng 3 động tác với vòng theo nhịp 2×8 và bước đầu ghép nối được với bài trước.',
      cht: 'Còn chùng gối khi gập thân, mất thăng bằng ở nhịp ngồi xổm hoặc quên thứ tự nhịp.'
    }
  },
  {
    id: 'sgv_g4_c2_b3',
    grade: 4,
    topic: 'Chủ đề 2: Bài tập thể dục với vòng',
    lessonNumber: 3,
    title: 'Bài 3: Động tác nhảy, động tác điều hoà với vòng',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['nhảy động tác điều hòa với vòng', 'nhảy với vòng', 'điều hòa với vòng'],
    objectives: [
      'Thực hiện được động tác nhảy và động tác điều hoà với vòng đúng nhịp 2×8, tiếp đất êm an toàn và điều tiết nhịp thở sâu.',
      'Hoàn thiện ghép nối liên hoàn toàn bộ bài thể dục 8 động tác với vòng Lớp 4 đều đẹp, dứt khoát.'
    ],
    preparation: ['Vòng thể dục đủ cho cả lớp, còi, tranh minh họa động tác nhảy, điều hoà và sơ đồ 8 động tác với vòng.'],
    warmupExercises: 'Xoay khớp cổ tay, cổ chân, gối, hông, vai; chạy bước nhỏ và bật nhảy nhẹ tại chỗ.',
    warmupGame: {
      name: 'Nghe số chạy đổi chỗ',
      purpose: 'Làm nóng toàn thân, rèn phản xạ lắng nghe và khả năng quan sát tránh va chạm.',
      preparation: 'Đứng vòng tròn rộng đánh số thứ tự lặp lại (1–4) hoặc đặt vòng đánh dấu vị trí.',
      rules: 'Nghe gọi số nào thì các bạn mang số đó chạy nhanh đổi chỗ cho nhau qua vòng tròn an toàn.'
    },
    movements: [
      {
        name: 'Động tác Nhảy với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm hai bên mép vòng trước đùi.',
        execution: 'Nhịp 1: Bật nhảy tách hai chân rộng bằng vai, đồng thời hai tay đưa vòng thẳng ra trước ngang ngực, tiếp đất êm bằng nửa trước bàn chân.\nNhịp 2: Bật nhảy khép chân về TTCB, hạ vòng trước đùi.\nNhịp 3: Bật nhảy tách hai chân rộng bằng vai, hai tay đưa vòng thẳng lên cao trên đầu.\nNhịp 4: Bật nhảy khép chân về TTCB. Nhịp 5–8 lặp lại nhịp nhàng, giữ chắc vòng.'
      },
      {
        name: 'Động tác Điều hoà với vòng',
        ttcb: 'Đứng nghiêm, hai tay cầm vòng trước đùi.',
        execution: 'Nhịp 1: Bước chân trái sang ngang rộng bằng vai, đưa vòng chậm lên cao thả lỏng vai, hít sâu bằng mũi.\nNhịp 2: Hạ nhẹ trọng tâm khuỵu nhẹ gối, đưa vòng ra trước thả lỏng, thở ra từ từ bằng miệng.\nNhịp 3: Đứng thẳng đưa vòng lên cao hít sâu.\nNhịp 4: Thu chân trái hạ vòng về TTCB thở ra đều. Nhịp 5–8 lặp lại chậm rãi đổi chân phải.'
      }
    ],
    practiceOrg: 'Tập riêng 2 động tác mới đảm bảo tiếp đất mềm gối và hít thở đều, sau đó ghép liên hoàn cả bài thể dục 8 động tác với vòng.',
    practiceGame: {
      name: 'Chuyền vòng tiếp sức',
      purpose: 'Rèn sự khéo léo toàn thân, tinh thần phối hợp ăn ý và cổ vũ đồng đội.',
      preparation: 'Chia các tổ xếp hàng ngang nắm tay nhau (hoặc hàng dọc), mỗi đội 1–2 vòng thể dục.',
      rules: 'Không buông tay, khéo léo luồn người đưa vòng đi từ đầu hàng đến cuối hàng rồi quay ngược lại; đội hoàn thành trước thắng.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy tách – chụm chân cầm vòng 15 lần × 2 lần.',
      'Bài tập 2: Chạy nâng cao đùi tại chỗ 15 giây × 2 lần.'
    ],
    applicationGuide: 'Vận dụng biểu diễn và tự tập hoàn chỉnh bài thể dục 8 động tác với vòng vào buổi sáng và giờ thể dục giữa giờ.',
    evaluationRubric: {
      htt: 'Thực hiện chuẩn động tác nhảy – điều hoà và ghép liền mạch bài 8 động tác với vòng đẹp mắt, tiếp đất êm và hỗ trợ bạn giữ nhịp.',
      ht: 'Thực hiện cơ bản đúng 2 động tác mới và ghép được bài thể dục 8 động tác với vòng theo nhịp hô.',
      cht: 'Còn tiếp đất cứng ở động tác nhảy, quên nhịp khi ghép liên hoàn hoặc cầm vòng lỏng.'
    }
  },

  // ---------- CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN ----------
  {
    id: 'sgv_g4_c3_b1',
    grade: 4,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 1,
    title: 'Bài 1: Bài tập rèn luyện kĩ năng thăng bằng',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['rèn luyện kĩ năng thăng bằng', 'kĩ năng thăng bằng', 'kỹ năng thăng bằng'],
    objectives: [
      'Thực hiện được các bài tập thăng bằng tĩnh (đứng kiễng gót, đứng một chân) và thăng bằng động khi di chuyển trên vạch kẻ/ghế thấp an toàn.',
      'Biết cảm nhận trục trọng tâm cơ thể, điều chỉnh tay – mắt để giữ vững thăng bằng.'
    ],
    preparation: ['Kẻ vạch thẳng/vạch hẹp (hoặc ghế băng thể dục thấp an toàn), còi, tranh ảnh SGK Lớp 4.'],
    warmupExercises: 'Xoay kỹ khớp cổ chân, gối, hông, vai, cổ; kiễng gót giữ thăng bằng nhẹ tại chỗ.',
    warmupGame: {
      name: 'Chạy đổi chỗ, bắt khăn',
      purpose: 'Làm nóng cơ thể, rèn tốc độ phản xạ và kiểm soát dừng thăng bằng.',
      preparation: 'Đứng cặp đôi hoặc hàng ngang đối diện cách 6 m, đặt khăn ở vạch giữa.',
      rules: 'Nghe hiệu lệnh chạy nhanh về giữa giật khăn và quay về vạch xuất phát an toàn.'
    },
    movements: [
      {
        name: 'Đứng kiễng gót rộng bằng vai, chân trước sau & Đứng thăng bằng trên một chân',
        ttcb: 'Đứng nghiêm, thân thẳng, mắt tập trung nhìn cố định một điểm phía trước.',
        execution: 'Thực hiện tuần tự: đứng hai chân rộng bằng vai kiễng gót giữ 5–8 giây → đứng chân trước chân sau kiễng gót hai tay dang ngang → đứng trụ một chân, chân kia co gối nâng đùi (hoặc đưa thẳng ra sau thăng bằng sấp), giữ trục thân ổn định không chao đảo.'
      },
      {
        name: 'Bài tập rèn luyện kĩ năng thăng bằng khi di chuyển',
        ttcb: 'Đứng đầu vạch kẻ thẳng/đường hẹp, hai tay dang ngang giữ cân bằng.',
        execution: 'Đi bước nối gót (mũi chân sau chạm gót chân trước) dọc vạch thẳng 6–8 m; kết hợp dừng giữa đoạn co một chân giữ thăng bằng 3 giây rồi bước tiếp về đích.'
      }
    ],
    practiceOrg: 'Tập thăng bằng tĩnh đồng loạt rồi chia 4 làn tập thăng bằng động; quan sát chéo cặp đôi giúp bạn chỉnh ánh mắt và trụ chân.',
    practiceGame: {
      name: 'Di chuyển giữ thăng bằng tiếp sức',
      purpose: 'Vận dụng kĩ năng thăng bằng động trong điều kiện thi đua nhẹ nhàng, bình tĩnh.',
      preparation: '4 vạch hẹp dài 8 m, mỗi đội 1 vật nhẹ (túi cát/quyển vở nhẹ hoặc vòng nhỏ).',
      rules: 'Di chuyển bước đều trên vạch hẹp (có thể giữ túi cát trên tay dang ngang) về mốc quay lại trao cho bạn kế tiếp mà không bước ra ngoài vạch.'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng thăng bằng trên từng chân 10 – 15 giây × 2 lần mỗi chân.',
      'Bài tập 2: Bật nhảy lò cò đổi chân giữ thăng bằng khi dừng 8 m × 2 lần.'
    ],
    applicationGuide: 'Vận dụng kiểm soát trọng tâm giữ thăng bằng khi đi qua đường hẹp, lên xuống cầu thang và vui chơi thể thao an toàn.',
    evaluationRubric: {
      htt: 'Giữ thăng bằng tĩnh và động vững vàng, ánh mắt tập trung, bước nối gót chính xác và hỗ trợ bạn điều chỉnh trụ.',
      ht: 'Thực hiện cơ bản đúng các bài tập thăng bằng tại chỗ và khi di chuyển trên vạch.',
      cht: 'Còn chao đảo, nhanh hạ chân trụ hoặc bước chệch khỏi vạch thẳng.'
    }
  },
  {
    id: 'sgv_g4_c3_b2',
    grade: 4,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 2,
    title: 'Bài 2: Bài tập rèn luyện kĩ năng bật xa',
    periods: 6,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['rèn luyện kĩ năng bật xa', 'kĩ năng bật xa', 'bật xa'],
    objectives: [
      'Thực hiện được tại chỗ bật xa và di chuyển một bước bật xa (giậm nhảy hai chân và một chân), phối hợp đánh tay – đạp chân và tiếp đất mềm gối an toàn.',
      'Biết ước lượng lực bật vừa sức, tự phát hiện và sửa lỗi tiếp đất cứng gối.'
    ],
    preparation: ['Hố cát mềm/thảm đệm an toàn, kẻ vạch giậm nhảy, thước dây, còi, tranh ảnh SGK Lớp 4.'],
    warmupExercises: 'Xoay thật kỹ cổ chân, gối, hông, vai; chạy bước nhỏ, bật nhảy nhẹ tại chỗ làm nóng cơ đùi.',
    warmupGame: {
      name: 'Đếm sao',
      purpose: 'Khởi động cơ chân và khả năng bật vươn tay nhẹ nhàng, vui vẻ.',
      preparation: 'Đội hình 4 hàng ngang giãn cách 1 sải tay.',
      rules: 'Nghe hô số ngôi sao, bật nhảy tại chỗ vươn tay chạm không khí đúng số lần và tiếp đất êm gối.'
    },
    movements: [
      {
        name: 'Tại chỗ bật xa',
        ttcb: 'Đứng hai chân rộng bằng vai sát sau vạch giậm nhảy, thân thẳng.',
        execution: 'Tạo đà: Đưa hai tay lên cao kiễng gót, rồi vung tay ra sau đồng thời khuỵu gối hạ trọng tâm thân đổ trước.\nGiậm nhảy – bay: Đạp mạnh hai chân kết hợp đánh mạnh hai tay ra trước – lên cao đưa người bật xa về trước.\nTiếp đất: Chạm đất đồng thời bằng nửa trước hai bàn chân rồi hạ gót chùng gối giảm chấn, hai tay đưa ra trước giữ thăng bằng.'
      },
      {
        name: 'Di chuyển một bước bật xa (giậm nhảy hai chân)',
        ttcb: 'Đứng cách vạch giậm nhảy 1 bước chân.',
        execution: 'Bước một chân lên sát vạch, nhanh chóng thu chân sau lên ngang chân trước hạ thấp trọng tâm vung tay ra sau rồi đạp mạnh hai chân bật xa về trước, tiếp đất mềm hai gối giữ vững thăng bằng.'
      },
      {
        name: 'Di chuyển một bước bật xa (giậm nhảy bằng một chân)',
        ttcb: 'Đứng chân trước chân sau cách vạch giậm nhảy 1 bước.',
        execution: 'Bước chân giậm nhảy vào vạch, đạp mạnh chân giậm kết hợp nâng đùi chân lăng và đánh tay đưa cơ thể bay về trước; tiếp đất đồng thời bằng hai chân chùng gối giảm chấn an toàn.'
      }
    ],
    practiceOrg: 'Tập mô phỏng vung tay – chùng gối tiếp đất êm trước; sau đó chia tổ thực hành bật xa trên thảm/hố cát theo lượt an toàn.',
    practiceGame: {
      name: 'Bật nhảy xoay người tiếp sức',
      purpose: 'Phát triển sức mạnh bật chân, định hướng không gian và tinh thần đồng đội.',
      preparation: 'Kẻ 4 vạch xuất phát và mốc quay cách 6–8 m trên sân phẳng.',
      rules: 'Bật nhảy tiến tới vạch giữa xoay người 180° tiếp đất vững rồi chạy nhẹ vòng mốc về chạm tay bạn kế tiếp.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật cóc liên tiếp 5 – 6 bước × 2 lượt (nghỉ 1 phút).',
      'Bài tập 2: Đứng lên ngồi xuống bật nhẹ tại chỗ 12 lần × 2 lần.',
      'Bài tập 3: Lò cò đổi chân 10 m × 2 lần.'
    ],
    applicationGuide: 'Biết cách bật nhảy và tiếp đất chùng gối giảm chấn an toàn khi vui chơi thể thao và vượt rãnh nhỏ ngoài thực tế.',
    evaluationRubric: {
      htt: 'Phối hợp nhịp nhàng tạo đà – đánh tay – đạp chân bật xa đạt cự li tốt, tiếp đất mềm gối vững vàng và nhắc bạn sửa lỗi tiếp đất.',
      ht: 'Thực hiện cơ bản đúng kỹ thuật tại chỗ bật xa và một bước bật xa, tiếp đất an toàn.',
      cht: 'Còn phạm vạch giậm, chưa phối hợp đánh tay hoặc tiếp đất thẳng gối ngã về sau.'
    }
  },
  {
    id: 'sgv_g4_c3_b3',
    grade: 4,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 3,
    title: 'Bài 3: Bài tập rèn luyện kĩ năng bật cao',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['rèn luyện kĩ năng bật cao', 'kĩ năng bật cao', 'bật cao'],
    objectives: [
      'Thực hiện được tại chỗ bật cao và di chuyển một bước bật cao vươn tay chạm vật chuẩn, tiếp đất mềm gối đúng kỹ thuật.',
      'Rèn sức mạnh bột phát cơ chân, khả năng định hướng mục tiêu trên cao và ý thức bảo vệ khớp gối.'
    ],
    preparation: ['Vật chuẩn treo mềm trên cao (quả bóng/dải ruy băng điều chỉnh độ cao phù hợp), thảm mềm, còi, tranh SGK.'],
    warmupExercises: 'Xoay kỹ khớp cổ chân, gối, hông, vai; chạy bước nhỏ và bật nhảy vươn tay nhẹ tại chỗ.',
    warmupGame: {
      name: 'Thoát hiểm',
      purpose: 'Làm nóng toàn thân, rèn phản xạ nhanh và khả năng định hướng di chuyển an toàn.',
      preparation: 'Đặt các vòng/khu vực an toàn trên sân.',
      rules: 'Di chuyển tự do trên sân; khi có tín hiệu khẩn cấp nhanh chóng di chuyển gọn vào vùng an toàn không xô đẩy.'
    },
    movements: [
      {
        name: 'Tại chỗ bật cao',
        ttcb: 'Đứng hai chân rộng bằng vai dưới vật chuẩn, mắt nhìn lên mục tiêu.',
        execution: 'Khuỵu gối hạ thấp trọng tâm, hai tay vung ra sau; nhanh chóng đạp thẳng mạnh hai chân kết hợp vung mạnh hai tay thẳng lên cao vươn chạm vật chuẩn ở điểm cao nhất; rơi xuống tiếp đất êm bằng nửa trước hai bàn chân và chùng gối giảm chấn.'
      },
      {
        name: 'Di chuyển một bước bật cao',
        ttcb: 'Đứng cách điểm giậm nhảy dưới vật chuẩn 1 bước chân.',
        execution: 'Bước một bước dứt khoát tới điểm giậm, nhanh chóng đặt chân trụ (một chân hoặc thu hai chân) khuỵu gối tạo đà rồi đạp mạnh bật thẳng lên cao vươn tay chạm vật chuẩn; tiếp đất đồng thời hai chân mềm gối giữ thăng bằng.'
      }
    ],
    practiceOrg: 'Tập tại chỗ vươn tay không vật chuẩn rồi chia tổ theo chiều cao bật chạm vật chuẩn mềm ở mức phù hợp sức mình.',
    practiceGame: {
      name: 'Bật nhảy theo cặp tiếp sức',
      purpose: 'Phát triển sức bật chân, sự phối hợp đồng nhịp theo cặp và tinh thần đoàn kết.',
      preparation: 'Chia các tổ thành từng cặp đứng sau vạch xuất phát, mốc đích cách 6–8 m.',
      rules: 'Hai bạn nắm nhẹ tay nhau (hoặc bật song song) cùng nhịp bật nhảy tiến về mốc, quay về chạm tay cặp tiếp theo.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy tại chỗ vươn hai tay chạm cao 12 lần × 2 lần.',
      'Bài tập 2: Nâng cao đùi tại chỗ 15 giây × 2 lần.'
    ],
    applicationGuide: 'Vận dụng kĩ thuật bật cao và tiếp đất mềm gối vào các môn thể thao như bóng rổ, bóng chuyền và sinh hoạt hằng ngày.',
    evaluationRubric: {
      htt: 'Phối hợp đạp chân – đánh tay vươn cao tối đa chạm mục tiêu, tiếp đất nhẹ nhàng vững vàng và góp ý sửa tiếp đất cho bạn.',
      ht: 'Thực hiện cơ bản đúng tại chỗ bật cao và di chuyển một bước bật cao an toàn.',
      cht: 'Còn bật lệch phương thẳng đứng, thiếu đánh tay hoặc tiếp đất cứng gối.'
    }
  },
  {
    id: 'sgv_g4_c3_b4',
    grade: 4,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 4,
    title: 'Bài 4: Nhảy dây',
    periods: 6,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['nhảy dây', 'nhảy dây chụm chân', 'nhảy dây qua từng chân', 'so dây chao dây'],
    objectives: [
      'Biết cách so dây, chao dây và thực hiện được nhảy dây kiểu chụm hai chân và nhảy dây qua từng chân đúng nhịp, tiếp đất êm.',
      'Phát triển sức bền, sự khéo léo phối hợp cổ tay – bước bật và ý thức tự rèn luyện thể lực hằng ngày.'
    ],
    preparation: ['Dây nhảy cá nhân phù hợp chiều cao cho cả lớp, còi, tranh ảnh minh họa kỹ thuật nhảy dây Lớp 4.'],
    warmupExercises: 'Xoay thật kỹ cổ tay, cổ chân, gối, vai, hông; bật nhảy nhẹ tại chỗ không dây.',
    warmupGame: {
      name: 'Đi vòng tròn',
      purpose: 'Làm nóng khớp chân, rèn nhịp điệu bước đi và tạo tâm thế thoải mái.',
      preparation: 'Đội hình vòng tròn giãn cách đều.',
      rules: 'Di chuyển theo nhịp vỗ tay nhanh – chậm và chuyển nhanh sang tư thế bật nhẹ tại chỗ khi có hiệu lệnh.'
    },
    movements: [
      {
        name: 'So dây, chao dây & Nhảy dây kiểu chụm hai chân',
        ttcb: 'Hai tay cầm hai đầu dây; đặt một chân giữa dây kéo hai tay ngang ngực để so dây vừa chiều cao. Chao dây hình số 8 sang hai bên tạo đà.',
        execution: 'Quay dây từ sau lên cao ra trước xuống dưới bằng lực xoay cổ tay (khuỷu tay khép gần thân); khi dây gần chạm đất trước mũi chân thì bật nhẹ bằng hai chân chụm cho dây lọt qua dưới chân, tiếp đất êm bằng nửa trước bàn chân.'
      },
      {
        name: 'Nhảy dây kiểu qua từng chân',
        ttcb: 'Cầm dây tư thế chuẩn bị, dây đặt phía sau gót chân.',
        execution: 'Quay dây đều bằng cổ tay; khi dây lướt qua phía trước, lần lượt bước nhảy qua dây từng chân một (chân trái qua trước rồi chân phải nối tiếp như chạy bước nhỏ nhẹ nhàng tại chỗ), giữ nhịp thở đều.'
      }
    ],
    practiceOrg: 'Giãn cách thật rộng an toàn; tập so dây – chao dây, nhảy chụm chân rồi nhảy qua từng chân theo năng lực từng nhóm.',
    practiceGame: {
      name: 'Nhảy dây tiếp sức',
      purpose: 'Vận dụng kỹ năng nhảy dây nhanh, đều nhịp trong thi đua đồng đội vui vẻ.',
      preparation: 'Chia 4 tổ xếp hàng dọc, mỗi tổ 1 dây nhảy và cờ mốc cách 6–8 m.',
      rules: 'Lần lượt từng bạn thực hiện nhảy dây đủ số lần quy định tại vạch (hoặc vừa nhảy vừa tiến tới mốc) rồi chuyền dây cho bạn tiếp theo.'
    },
    fitnessExercises: [
      'Bài tập 1: Nhảy dây kiểu chụm chân (hoặc qua từng chân) liên tục 20 – 30 giây × 2 lần.',
      'Bài tập 2: Bật nhảy tại chỗ không dây tốc độ đều 20 lần × 2 lần.'
    ],
    applicationGuide: 'Tự tập nhảy dây 5–10 phút mỗi ngày ở nhà hoặc giờ ra chơi để tăng chiều cao, sức bền tim mạch.',
    evaluationRubric: {
      htt: 'So dây chuẩn, quay dây gọn bằng cổ tay, nhảy liên tục đều nhịp cả hai kiểu chụm chân – từng chân và hướng dẫn bạn chỉnh nhịp quay dây.',
      ht: 'Biết so dây, chao dây và thực hiện được nhảy dây chụm chân, nhảy qua từng chân ở nhịp cơ bản.',
      cht: 'Còn quay dây bằng cả cánh tay rộng, lệch nhịp giữa tay quay và chân bật hoặc dễ vướng dây.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN: BÓNG RỔ & BƠI LỚP 4 ----------
  {
    id: 'sgv_g4_br_b12',
    grade: 4,
    topic: 'Thể thao tự chọn: Bóng rổ',
    lessonNumber: 1,
    title: 'Bài 1-2: Điều khiển bóng & Tại chỗ dẫn bóng chữ V, vượt chướng ngại vật',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['điều khiển bóng', 'dẫn bóng chữ v', 'dẫn bóng vượt chướng ngại vật'],
    objectives: [
      'Thực hiện được các bài tập tăng khả năng điều khiển bóng (chuyển bóng quanh thân, số 8) và dẫn bóng chữ V tại chỗ, dẫn bóng vượt chướng ngại vật.',
      'Phát triển cảm giác bóng linh hoạt hai tay, mắt quan sát không gian và tinh thần hợp tác.'
    ],
    preparation: ['Bóng rổ số 5 cho các nhóm, cọc tiêu mềm làm chướng ngại vật, còi, tranh ảnh SGK Lớp 4.'],
    warmupExercises: 'Xoay khớp cổ tay, ngón tay, vai, khuỷu tay, hông, gối; chạy nhẹ vòng sân.',
    warmupGame: {
      name: 'Chuyền bóng qua hầm',
      purpose: 'Khởi động lưng – tay, rèn phối hợp chuyền bóng nhanh và tinh thần đồng đội.',
      preparation: 'Chia các tổ xếp hàng dọc đứng chân rộng bằng vai, bạn đầu hàng cầm bóng.',
      rules: 'Lần lượt chuyền bóng qua dưới gầm chân về cuối hàng; bạn cuối nhận bóng chạy lên đầu hàng tiếp tục.'
    },
    movements: [
      {
        name: 'Các động tác làm tăng khả năng điều khiển bóng (quanh đầu, thân, số 8 qua hai chân)',
        ttcb: 'Đứng hai chân rộng hơn vai, gối hơi khuỵu, hai tay mở ngón cầm bóng.',
        execution: 'Thực hiện liên tiếp: chuyền bóng bằng đầu ngón tay từ dưới lên ngang đầu, vòng quanh thân, vòng quanh từng chân và chuyển bóng hình số 8 luồn qua giữa hai chân đều tay không rơi bóng.'
      },
      {
        name: 'Tại chỗ dẫn bóng theo hình chữ V & Dẫn bóng vượt chướng ngại vật',
        ttcb: 'Đứng hai chân rộng hơn vai, hạ thấp trọng tâm, lưng thẳng, mắt nhìn về trước.',
        execution: '- Dẫn bóng chữ V: Dùng các đầu ngón tay phải đẩy bóng đập chếch xuống điểm giữa trước hai mũi chân nảy sang tay trái, tay trái đón và đẩy ngược lại tạo quỹ đạo chữ V liên tục.\n- Vượt chướng ngại vật: Dẫn bóng di chuyển luồn qua hàng cọc tiêu đặt thẳng hàng, đổi tay dẫn bóng ở phía xa cọc để bảo vệ bóng và giữ nhịp ổn định.'
      }
    ],
    practiceOrg: 'Tập cảm giác bóng tại chỗ đồng loạt, sau đó chia 4 làn tập dẫn bóng chữ V và luồn qua 4 cọc tiêu.',
    practiceGame: {
      name: 'Dẫn bóng qua vật cản tiếp sức',
      purpose: 'Vận dụng kĩ thuật dẫn bóng đổi tay vượt chướng ngại vật trong thi đua đồng đội.',
      preparation: '4 làn có 3–4 cọc tiêu cách nhau 2 m, mỗi đội 1 bóng rổ.',
      rules: 'Dẫn bóng luồn qua các cọc tiêu không làm đổ cọc, vòng qua mốc quay về chuyền cho bạn tiếp theo.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy dích dắc không bóng qua 4 cọc mốc × 2 lượt.',
      'Bài tập 2: Bật nhảy tại chỗ hai tay giữ bóng 12 lần × 2 lần.'
    ],
    applicationGuide: 'Tự tập chuyền bóng số 8 và dẫn bóng chữ V trong giờ ra chơi giúp tăng sự khéo léo hai tay và phản xạ thể thao.',
    evaluationRubric: {
      htt: 'Điều khiển bóng linh hoạt hai tay, dẫn bóng chữ V đều nhịp ngẩng đầu quan sát, luồn cọc mượt và hỗ trợ bạn chỉnh lực tay.',
      ht: 'Thực hiện cơ bản đúng bài tập điều khiển bóng, dẫn bóng chữ V và vượt chướng ngại vật tốc độ vừa.',
      cht: 'Còn đập bóng bằng lòng bàn tay, cúi gằm nhìn bóng hoặc dễ làm rơi bóng/đổ cọc.'
    }
  },
  {
    id: 'sgv_g4_br_b34',
    grade: 4,
    topic: 'Thể thao tự chọn: Bóng rổ',
    lessonNumber: 3,
    title: 'Bài 3-4: Chuyền, bắt bóng bật đất & Ném rổ bằng một tay trên vai',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['chuyền bắt bóng bật đất', 'bóng bật đất', 'ném rổ bằng một tay trên vai'],
    objectives: [
      'Thực hiện được chuyền – bắt bóng bật đất bằng hai tay trước ngực và tại chỗ ném rổ bằng một tay trên vai cơ bản đúng kỹ thuật.',
      'Rèn khả năng ước lượng điểm rơi – lực ném, tinh thần chia sẻ và trung thực thi đấu.'
    ],
    preparation: ['Bóng rổ số 5, bảng rổ vừa tầm (hoặc vòng đích), còi, tranh ảnh SGK Lớp 4.'],
    warmupExercises: 'Xoay khớp cổ tay, ngón tay, vai, khuỷu tay, hông, gối; ôn chuyền bóng nhẹ cặp đôi.',
    warmupGame: {
      name: 'Tung – bắt bóng nhanh',
      purpose: 'Làm nóng khớp tay, tăng phản xạ bắt bóng và sự tập trung phối hợp.',
      preparation: 'Các cặp đôi đứng đối diện cách 3 m (hoặc đứng vòng tròn).',
      rules: 'Chuyền nhanh bóng theo nhịp đếm không để rơi bóng; tăng dần tốc độ theo hiệu lệnh.'
    },
    movements: [
      {
        name: 'Chuyền bóng bật đất & Bắt bóng bật đất bằng hai tay trước ngực',
        ttcb: 'Đứng chân trước chân sau (hoặc rộng bằng vai), gối khuỵu nhẹ, hai tay mở ngón cầm bóng trước ngực.',
        execution: 'Chuyền bóng: Đạp chân sau chuyển trọng tâm lên trước, duỗi mạnh hai tay đẩy bóng xuống mặt sân tại điểm cách người nhận khoảng 1/3 quãng đường để bóng nảy lên tầm thắt lưng – ngực bạn.\nBắt bóng: Mắt quan sát hướng nảy, vươn hai tay mở ngón đón bóng khi bóng nảy lên rồi thu nhẹ về ngực giảm lực.'
      },
      {
        name: 'Tại chỗ ném rổ bằng một tay trên vai',
        ttcb: 'Đứng chân cùng bên tay ném bước trước nửa bàn chân, gối hơi khuỵu; tay thuận nâng dưới bóng đưa lên ngang trên vai (cẳng tay vuông góc mặt sân), tay còn lại đỡ nhẹ bên hông bóng.',
        execution: 'Đạp thẳng hai chân từ dưới lên, đồng thời đẩy thẳng khuỷu tay thuận hướng lên rổ và miết nhẹ cổ tay – các đầu ngón tay tạo độ xoáy ngược đưa bóng bay vòng cung vào bảng/vòng rổ.'
      }
    ],
    practiceOrg: 'Tập cặp đôi chuyền – bắt bóng bật đất ở cự li 3–4 m, sau đó chia nhóm xếp hàng tập ném rổ một tay trên vai.',
    practiceGame: {
      name: 'Dẫn bóng ném rổ tiếp sức',
      purpose: 'Vận dụng tổng hợp dẫn bóng, chuyền bật đất và ném rổ trong tinh thần đồng đội.',
      preparation: 'Chia đội xếp hàng dọc cách bảng rổ 5–6 m, mỗi đội 1 bóng.',
      rules: 'Dẫn bóng tới vạch quy định thực hiện tại chỗ ném rổ một tay trên vai, nhặt bóng chuyền bật đất về cho bạn tiếp theo.'
    },
    fitnessExercises: [
      'Bài tập 1: Chống đẩy tư thế nhẹ (tựa ghế/gối) 8 – 10 lần × 2 lần.',
      'Bài tập 2: Bật nhảy tại chỗ vươn tay mô phỏng ném rổ 12 lần × 2 lần.'
    ],
    applicationGuide: 'Vận dụng chuyền bóng bật đất và ném rổ một tay trên vai khi chơi bóng rổ cùng bạn bè, đề cao tinh thần đồng đội.',
    evaluationRubric: {
      htt: 'Chuyền bật đất đúng điểm nảy 2/3, bắt bóng êm, ném rổ đúng trục khuỷu tay tạo vòng cung đẹp và hỗ trợ bạn chỉnh tay đỡ bóng.',
      ht: 'Thực hiện cơ bản đúng chuyền – bắt bóng bật đất và tư thế ném rổ bằng một tay trên vai.',
      cht: 'Còn ném bóng quá gần chân làm bóng nảy thấp hoặc đẩy bóng lệch khuỷu tay.'
    }
  },
  {
    id: 'sgv_g4_boi_all',
    grade: 4,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 1,
    title: 'Kĩ thuật chân, tay, phối hợp bơi ếch / Ôn tập trò chơi vận động bóng rổ',
    periods: 4,
    sgvPages: 'SGK/SGV GDTC 4 (KNTT)',
    source: 'official-sgv',
    keywords: ['bơi ếch', 'chân tay phối hợp bơi ếch', 'động tác chân kiểu bơi ếch', 'động tác tay kiểu bơi ếch'],
    objectives: [
      'Thực hiện được các bước cơ bản động tác chân ếch, tay ếch và phối hợp tay – thở – chân bơi ếch (trên cạn và dưới nước an toàn).',
      'Nâng cao kỹ năng tự bảo vệ, phòng chống đuối nước và kỷ luật an toàn tuyệt đối.'
    ],
    preparation: ['Bể bơi đạt chuẩn có cứu hộ trực (hoặc ghế băng/thảm tập mô phỏng trên cạn), phao tập bơi, còi, tranh SGK.'],
    warmupExercises: 'Trên cạn: xoay kỹ khớp cổ chân, gối, khớp háng, vai, cổ tay; ép dẻo khớp cổ chân và hông.',
    warmupGame: {
      name: 'Chuyển phao phải, trái',
      purpose: 'Làm nóng thân mình và khớp vai, rèn phối hợp nhanh nhẹn theo đội hình.',
      preparation: 'Chia các đội đứng giãn cách hàng dọc, mỗi đội 1 phao tập bơi.',
      rules: 'Xoay thân chuyền phao luân phiên bên phải – bên trái từ đầu hàng xuống cuối hàng không làm rơi phao.'
    },
    movements: [
      {
        name: 'Động tác chân kiểu bơi ếch (Co – Bẻ – Đạp – Khép)',
        ttcb: 'Nằm sấp trên ghế băng/thành bể hoặc bám thành bể dưới nước, hai chân duỗi thẳng khép sát.',
        execution: 'Thực hiện 4 nhịp liên hoàn: Co gót chân về gần mông (hai gối tách rộng bằng vai) → Bẻ xoay hai mũi bàn chân hướng ra hai bên → Đạp mạnh đẩy nước vòng ra sau tạo lực tiến → Khép thẳng hai chân duỗi mũi chân lướt nước 1–2 giây.'
      },
      {
        name: 'Động tác tay kiểu bơi ếch & Phối hợp chân – tay – thở trong bơi ếch',
        ttcb: 'Đứng gập thân trên cạn hoặc nằm lướt nước, hai tay duỗi thẳng về trước khép sát.',
        execution: '- Tay ếch: Quạt nước mở hai tay sang hai bên ngang vai (lòng bàn tay chếch ra ngoài – xuống dưới) → Thu khép hai khuỷu tay kéo bàn tay về trước ngực → Vươn duỗi thẳng hai tay về trước.\n- Phối hợp: Quạt tay đồng thời ngẩng đầu há miệng hít hơi nhanh → Thu tay duỗi thẳng về trước úp mặt thở ra, tiếp ngay sau đó co – đạp – khép chân ếch rồi lướt thẳng.'
      }
    ],
    practiceOrg: 'Tập thuần thục nhịp chân – tay – thở trên cạn trước; thực hành dưới nước nông có phao dưới sự giám sát an toàn tuyệt đối.',
    practiceGame: {
      name: 'Di chuyển tiếp sức bằng phao',
      purpose: 'Rèn lực đạp chân ếch và tạo hứng thú tập luyện an toàn.',
      preparation: 'Phao tập bơi cho các làn tập ngắn an toàn.',
      rules: 'Hai tay giữ phao duỗi thẳng, dùng lực đạp chân ếch đúng 4 nhịp đẩy người về đích tiếp sức cho bạn.'
    },
    fitnessExercises: [
      'Bài tập 1: Mô phỏng động tác chân ếch trên cạn 15 lần × 2 lần.',
      'Bài tập 2: Đứng lên ngồi xuống bật nhẹ 12 lần × 2 lần.'
    ],
    applicationGuide: 'Ghi nhớ quy tắc an toàn nước, luyện tập bơi ếch nơi có người lớn và cứu hộ để rèn sức khỏe, phòng chống đuối nước.',
    evaluationRubric: {
      htt: 'Thực hiện rõ 4 nhịp chân ếch (co – bẻ – đạp – khép), phối hợp nhịp tay – thở đúng thứ tự và tuân thủ tuyệt đối an toàn.',
      ht: 'Thực hiện cơ bản đúng động tác chân ếch, tay ếch và bước đầu phối hợp tay – thở.',
      cht: 'Còn quên bẻ mũi chân khi đạp ếch hoặc phối hợp nhầm thứ tự tay – chân.'
    }
  }
];
