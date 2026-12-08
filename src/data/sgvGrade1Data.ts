import type { SgvLessonUnit } from './sgvOfficialData';

export const SGV_GRADE_1_PDF_URL =
  '/assets/aistudio/hieusach24h.com-SGV-Giao-duc-The-chat-1-KNTT-78928c37-d922-4836-9d05-3736307140c5__1__d7454758.pdf';

const PDF_G1 = SGV_GRADE_1_PDF_URL;

// ============================================================================
// SGV GIÁO DỤC THỂ CHẤT LỚP 1 — KẾT NỐI TRI THỨC VỚI CUỘC SỐNG (21 BÀI)
// ============================================================================
export const SGV_GRADE_1_LESSONS: SgvLessonUnit[] = [
  // ---------- CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ (4 BÀI – 14 TIẾT) ----------
  {
    id: 'sgv_g1_c1_b1',
    grade: 1,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 1,
    title: 'Bài 1: Các tư thế đứng nghiêm, đứng nghỉ',
    periods: 3,
    sgvPages: 'Tr. 22–25',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'các tư thế đứng nghiêm, đứng nghỉ',
      'đứng nghiêm, đứng nghỉ',
      'tư thế đứng nghiêm',
      'tư thế đứng nghỉ',
      'đứng nghiêm',
      'đứng nghỉ'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập các tư thế đứng nghiêm và đứng nghỉ.',
      'Thực hiện được các tư thế đứng nghiêm, đứng nghỉ và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực.',
      'Hoàn thành lượng vận động theo yêu cầu, phát triển thể lực; nghiêm túc, tích cực trong tập luyện và hoạt động tập thể; hình thành thói quen tập luyện thể dục thể thao.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Đứng ngồi theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp theo vòng tròn, chỉ huy đứng trong vòng tròn.',
      rules:
        'Chỉ huy đứng trong vòng tròn hô hiệu lệnh (“Đứng lên” hoặc “Ngồi xuống”), các em cần thực hiện đúng theo hiệu lệnh. Chỉ huy có thể hô hiệu lệnh theo tốc độ nhanh, chậm khác nhau. Em nào làm chưa đúng sẽ phải chạy một vòng quanh các bạn.'
    },
    movements: [
      {
        name: 'Tư thế đứng nghiêm',
        command: 'Khẩu lệnh: “Nghiêm!”.',
        execution:
          'Thân người ngay ngắn, hai gót chân chạm vào nhau, hai mũi bàn chân hướng sang hai bên tạo thành chữ V, hai tay duỗi thẳng dọc thân, lòng bàn tay áp nhẹ vào hai bên đùi, các ngón tay khép lại, lưng thẳng, mắt nhìn thẳng. (* Lưu ý: Đây là TTCB chủ yếu cho các động tác thể dục.)'
      },
      {
        name: 'Tư thế đứng nghỉ',
        command: 'Khẩu lệnh: “Nghỉ!”.',
        execution:
          'Từ tư thế đứng nghiêm, chùng gối chân trái (hoặc chân phải), đứng dồn trọng tâm lên chân còn lại, hai tay buông tự nhiên, thân người thả lỏng. Khi mỏi, có thể đổi chân. (* Lưu ý: Trước khi hô khẩu lệnh, GV có thể thổi một hồi còi hoặc hô to “Cả lớp chú ý!” để tập trung sự chú ý của HS.)'
      }
    ],
    introQuestions:
      'Từng bạn trong tranh đang thực hiện động tác gì? Đứng nghiêm là đứng như thế nào? Đứng nghỉ là đứng như thế nào? Em thích động tác nào nhất? Hãy thử thực hiện động tác đó.',
    formationSteps:
      'Bước 1: GV hô cho cả lớp tập các động tác đứng nghiêm, đứng nghỉ, mỗi động tác tập từ 2 – 4 lần. Bước 2: GV gọi một hàng (hoặc một tổ) lên thực hiện động tác, biểu dương HS làm đúng và sửa từng động tác cho HS làm chưa đúng.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK (đồng loạt, theo tổ/nhóm, cặp đôi). Quan tâm giúp đỡ HS chưa đúng, hướng dẫn tốc độ chậm kết hợp diễn giải lời nói với thao tác.',
    practiceGame: {
      name: 'Làm theo hiệu lệnh',
      purpose: 'Rèn luyện khả năng thực hiện động tác theo sự chỉ dẫn bằng lời, khả năng tập trung chú ý cao, khả năng định hướng và thăng bằng.',
      preparation:
        'Tập hợp HS thành 2 – 4 hàng dọc hoặc hàng ngang hoặc 1 – 2 vòng tròn, mặt quay vào trong, khoảng cách giữa hai em liền nhau là một sải tay. Cử một em làm chỉ huy (hoặc GV làm chỉ huy).',
      rules:
        'Cả lớp tự giác nhắm mắt lại và thực hiện đúng các động tác theo lời chỉ dẫn của chỉ huy: “Nghiêm!”, “Tiến (hoặc lùi) 1 bước (hoặc 2, 3,... bước) – Bước!”, “Sang trái (hoặc sang phải) 1 bước – Bước!”, “Hai tay dang ngang”, “Hai tay đưa lên cao”, “Cúi người xuống”, “Tay hướng xuống đất”,... Sau một số lần, chỉ huy cho cả lớp mở mắt để kiểm tra khả năng định hướng. Em nào định hướng sai, đứng sai hướng phải chạy một vòng quanh các bạn.'
    },
    fitnessExercises: [
      'Bài tập 1: Giậm chân tại chỗ, hai tay vung tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Bật cao tại chỗ, hai tay chống hông 5 – 10 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy xuất phát cao 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1, 2 trong SGK (Đáp án: Bài 1: Hình A; Bài 2: Hình A). Bài 3: Chỉ cho HS biết cách vận dụng tư thế đứng nghiêm, đứng nghỉ trong thực tiễn (chào cờ, xếp hàng, hoạt động tập thể). Nhắc HS phối hợp làm vệ sinh sân chơi và chuẩn bị dụng cụ tập luyện.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả hai động tác đứng nghiêm, đứng nghỉ; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một trong hai động tác đứng nghiêm, đứng nghỉ; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  {
    id: 'sgv_g1_c1_b2',
    grade: 1,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 2,
    title: 'Bài 2: Tập hợp đội hình hàng dọc, dóng hàng, điểm số',
    periods: 4,
    sgvPages: 'Tr. 25–29',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'tập hợp đội hình hàng dọc, dóng hàng, điểm số',
      'tập hợp hàng dọc',
      'dóng hàng dọc',
      'điểm số hàng dọc',
      'đội hình hàng dọc'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập động tác tập hợp đội hình hàng dọc, dóng hàng, điểm số.',
      'Thực hiện được các động tác tập hợp đội hình hàng dọc, dóng hàng, điểm số và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, nghiêm túc tích cực tập luyện.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Nhóm ba, nhóm bảy',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp theo vòng tròn, chỉ huy đứng trong vòng tròn.',
      rules:
        'Chỉ huy đứng trong vòng tròn hô hiệu lệnh (“Nhóm ba” hoặc “Nhóm bảy”), các em cần ghép thành nhóm ba người hoặc nhóm bảy người theo tốc độ nhanh, chậm khác nhau. Em nào chưa ghép được nhóm sẽ phải chạy một vòng quanh các bạn.'
    },
    movements: [
      {
        name: 'Tập hợp đội hình hàng dọc',
        command: 'Khẩu lệnh: “Thành 1 (2, 3, 4,...) hàng dọc – Tập hợp!”; kết thúc: “Thôi!”.',
        execution:
          'Sau khẩu lệnh, GV đứng quay người về phía dự định cho HS tập hợp, đưa tay phải chỉ hướng cho các em tập hợp. Tổ trưởng tổ 1 nhanh chóng chạy đến, đứng đối diện với GV và cách GV khoảng một cánh tay. Các tổ trưởng tổ 2, 3, 4,... lần lượt đứng bên trái tổ trưởng tổ 1, em này cách em kia một khuỷu tay. Các thành viên của từng tổ lần lượt tập hợp sau tổ trưởng tổ mình theo thứ tự từ thấp đến cao, em này cách em kia một cánh tay. Khi nghe “Thôi!”, buông tay xuống, tất cả về tư thế đứng nghiêm.'
      },
      {
        name: 'Dóng hàng dọc',
        command: 'Khẩu lệnh: “Nhìn trước – Thẳng!”; kết thúc: “Thôi!”.',
        execution:
          'Tổ trưởng tổ 1 đứng ngay ngắn, tay trái áp nhẹ vào đùi, tay phải giơ lên cao. Các tổ trưởng tổ 2, 3, 4,... chống tay phải vào hông và dịch chuyển sao cho khuỷu tay vừa chạm vào cánh tay trái bạn đứng bên phải mình, đồng thời chỉnh hàng ngang cho thẳng. Các thành viên tổ 1 đưa tay trái ra trước, sao cho đầu ngón tay chạm vai bạn phía trước, mắt nhìn vào gáy bạn để dóng hàng cho thẳng. Các thành viên tổ 2, 3, 4,... nhìn các tổ viên của tổ 1 để dóng hàng ngang và nhìn bạn đứng trước để dóng hàng dọc (không cần giơ tay ra trước). Khi nghe “Thôi!”, buông tay xuống (tổ 1), tất cả về tư thế đứng nghiêm.'
      },
      {
        name: 'Điểm số theo đội hình hàng dọc',
        command: 'Khẩu lệnh: “Từ 1 đến hết – Điểm số!”.',
        execution:
          'Sau khẩu lệnh, tổ trưởng của từng tổ quay mặt qua trái, ra sau rồi hô to số của mình: 1, sau đó quay mặt về tư thế ban đầu. Em đứng sau tổ trưởng quay mặt qua trái, ra sau rồi hô to: 2, sau đó quay mặt về tư thế ban đầu. Những em tiếp theo lần lượt điểm số như vậy cho đến hết tổ. Riêng em cuối cùng không quay mặt ra sau, mà hô to số của mình, sau đó hô “Hết”. Ví dụ “10. Hết”.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang làm gì? Khi nào phải tập hợp đội hình hàng dọc? Xếp hàng dọc là xếp như thế nào?',
    formationSteps:
      'Bước 1: GV hô cho cả lớp tập các động tác tập hợp hàng dọc, dóng hàng, điểm số, mỗi động tác tập từ 1 – 2 lần. Bước 2: GV gọi 1 – 2 tổ lên thực hiện, biểu dương HS làm đúng và sửa động tác cho HS làm chưa đúng.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK (đồng loạt, tổ/nhóm), quan tâm giúp đỡ HS chưa đúng và khuyến khích HS thực hiện đúng.',
    practiceGame: {
      name: 'Chạy đổi chỗ, vỗ tay nhau',
      purpose: 'Rèn luyện sức nhanh, sức mạnh và khéo léo.',
      preparation:
        'Kẻ 2 vạch giới hạn song song, cách nhau 8 – 10m. Tập hợp HS đứng thành 2 hàng dọc sát bên ngoài 2 vạch giới hạn, mỗi hàng điểm số theo đội hình hàng dọc rồi quay trái hoặc phải để 2 hàng hướng mặt vào nhau. Hai em có cùng số đếm tạo thành một đôi.',
      rules:
        'HS đồng thanh đọc: “Chạy đổi chỗ, / Vỗ tay nhau, / Một! Hai! Ba!”. Sau tiếng “Ba”, các em cùng chạy về trước, đổi chỗ cho nhau theo từng đôi một. Khi sắp gặp nhau, từng em đưa tay trái vỗ vào tay trái bạn cùng cặp để chào nhau, sau đó chạy tiếp về trước, đến vạch giới hạn thì dừng lại, quay sau để chuẩn bị chơi lần tiếp theo. (Lưu ý: Không chạy quá nhanh và chạy phía bên trái bạn, tức chạy bên phải đường của mình.)'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng nhón gót (kiễng – hạ gót), hai tay chống hông 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Chạy xuất phát cao 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Đứng lên ngồi xuống, hai tay duỗi thẳng, vung tự nhiên theo nhịp 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1, 2 trong SGK (Đáp án: Bài 1: Hình A; Bài 2: Hình B). Bài 3: Chỉ cho HS biết các tình huống thực tiễn vận dụng đội hình hàng dọc (xếp hàng ra vào lớp, tập thể dục giữa giờ). Nhắc HS làm vệ sinh sân chơi và chuẩn bị dụng cụ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả ba động tác tập hợp hàng dọc, dóng hàng, điểm số; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được hai hoặc ba động tác tập hợp hàng dọc, dóng hàng, điểm số; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },

  {
    id: 'sgv_g1_c1_b3',
    grade: 1,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 3,
    title: 'Bài 3: Tập hợp đội hình hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng',
    periods: 4,
    sgvPages: 'Tr. 30–34',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'tập hợp đội hình hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng',
      'tập hợp hàng ngang',
      'dóng hàng ngang',
      'điểm số hàng ngang',
      'dàn hàng ngang',
      'dồn hàng ngang',
      'dàn hàng, dồn hàng',
      'đội hình hàng ngang'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập động tác tập hợp đội hình hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng.',
      'Thực hiện được các động tác tập hợp đội hình hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, nghiêm túc tích cực tập luyện.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Mèo và chim sẻ',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Vẽ 2 – 3 vòng tròn làm tổ.',
      rules:
        'Tập hợp lớp đứng trong các vòng tròn. Chọn 2 – 3 em đóng vai “mèo”, đi lại, chạy nhảy ngoài vòng tròn để rình bắt “chim sẻ”. Các em còn lại đóng vai “chim sẻ” đi lại, chạy nhảy trong vòng tròn “tổ”. Khi “chim sẻ” đi kiếm mồi ở ngoài vòng tròn “tổ” thì “mèo” xuất hiện, “chim sẻ” phải chạy thật nhanh vào vòng tròn “tổ”. Bạn “chim sẻ” nào bị “mèo” bắt phải đổi vai làm “mèo”. Dừng chơi sau khi có 3 – 5 bạn bị đổi vai.'
    },
    movements: [
      {
        name: 'Tập hợp đội hình hàng ngang',
        command: 'Khẩu lệnh: “Thành 1 (2, 3, 4,...) hàng ngang – Tập hợp!”; kết thúc: “Thôi!”.',
        execution:
          'Sau khẩu lệnh, GV đứng ngay ngắn, đưa tay trái sang ngang (bàn tay sấp). Tổ trưởng tổ 1 đứng sát vào ngón tay chỉ hướng của GV, tổ trưởng tổ 2, 3, 4,... lần lượt đứng sau tổ trưởng tổ 1, em này cách em kia một cánh tay. Các thành viên của từng tổ lần lượt tập hợp theo thứ tự từ thấp đến cao ở phía bên trái tổ trưởng, em này cách em kia một khuỷu tay. Khi nghe “Thôi!”, buông tay xuống, tất cả về tư thế đứng nghiêm.'
      },
      {
        name: 'Dóng hàng ngang',
        command: 'Khẩu lệnh: “Nhìn phải – Thẳng!”; kết thúc: “Thôi!”.',
        execution:
          'Tổ trưởng tổ 1 đứng nghiêm làm chuẩn, các thành viên tổ 1 đánh mặt sang phải (quay đầu chếch và liếc nhìn) để dóng hàng cho thẳng; đảm bảo khoảng cách bằng cách chống tay phải vào hông, tiến/lùi/qua phải/trái sao cho khuỷu tay phải vừa chạm vào tay trái bạn đứng bên phải. Thành viên tổ 2, 3, 4,... không quay đầu chếch mà chỉ đánh mặt nhìn về phía tổ trưởng và các bạn bên phải để dóng hàng ngang, đồng thời nhìn bạn tổ trước để dóng thẳng hàng dọc. Khi nghe “Thôi!”, tổ 1 quay mặt về trước, cả lớp về tư thế đứng nghiêm.'
      },
      {
        name: 'Điểm số theo đội hình hàng ngang',
        command: 'Khẩu lệnh: “Từ 1 đến hết – Điểm số!”.',
        execution:
          'Sau khẩu lệnh, tổ trưởng của từng tổ quay mặt qua trái, hô to số của mình: 1, sau đó quay mặt về tư thế ban đầu. Em đứng bên trái tổ trưởng quay mặt qua trái, hô to: 2, rồi quay mặt về tư thế ban đầu. Lần lượt như vậy đến hết tổ. Riêng em cuối cùng không quay mặt qua trái mà hô to số của mình rồi hô “Hết” (ví dụ: “10. Hết”).'
      },
      {
        name: 'Dàn hàng ngang',
        command: 'Khẩu lệnh: “Bạn A làm chuẩn, cách một sải tay – Dàn hàng!”; kết thúc: “Thôi!”.',
        execution:
          'Sau khẩu lệnh, em A giơ tay phải lên cao, hô “Có”, sau đó hai tay dang ngang (nếu đứng giữa hai bạn khác; nếu đứng đầu hàng thì chỉ dang ngang tay về phía có bạn đứng bên cạnh, tay kia buông tự nhiên sát thân người). Các em khác di chuyển về hai phía của em A, cách nhau một sải tay. Khi nghe “Thôi!”, buông tay xuống, cả lớp về tư thế đứng nghiêm.'
      },
      {
        name: 'Dồn hàng ngang',
        command: 'Khẩu lệnh: “Bạn A làm chuẩn – Dồn hàng!”; kết thúc: “Thôi!”.',
        execution:
          'Em A giơ tay phải lên cao, hô “Có”. Các em khác di chuyển về phía em A sao cho hai em liền nhau cách nhau một khuỷu tay. Khi nghe “Thôi!”, buông tay xuống, tất cả về tư thế đứng nghiêm.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang làm gì? Khi nào phải tập hợp đội hình hàng ngang? Xếp hàng ngang là xếp như thế nào?',
    formationSteps:
      'Bước 1: GV hô cho cả lớp tập các động tác tập hợp hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng, mỗi động tác 1 – 2 lần. Bước 2: Gọi 1 – 2 tổ lên thực hiện, biểu dương HS làm đúng và sửa lỗi cho HS làm chưa đúng.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK (đồng loạt, tổ/nhóm), hướng dẫn chậm và kết hợp diễn giải lời nói với thao tác cho HS tiếp thu chưa tốt.',
    practiceGame: {
      name: 'Ếch nhảy',
      purpose: 'Phát triển sức mạnh, rèn sự phối hợp khéo léo, nhịp nhàng, tác phong nhanh nhẹn, tinh thần tập thể và ý thức kỉ luật.',
      preparation:
        'Kẻ một vạch xuất phát và một vạch đích cách nhau 4m. Chia lớp thành 2 – 4 đội, xếp thành hàng dọc, đứng sau vạch xuất phát, hàng này cách hàng kia tối thiểu 1m.',
      rules:
        'Khi có lệnh, các em số 1 của mỗi đội ngồi xổm trên hai nửa bàn chân trên, nhanh chóng bắt chước cách nhảy của ếch, nhảy về phía vạch đích sau đó quay lại nhảy về phía vạch xuất phát, đưa tay chạm tay em số 2 của đội mình rồi đi thường về tập hợp ở cuối hàng. Em số 2 thực hiện như em số 1 rồi về chạm tay em số 3... Cứ tiếp tục cho đến em cuối cùng của mỗi đội. Đội nào về nhanh, ít em phạm quy, hàng ngũ ngay ngắn là đội đó thắng cuộc.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy tại chỗ, đánh gót chân ra sau, đánh tay tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Bật xa tại chỗ có đánh tay 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy tại chỗ, nâng cao đùi, đánh tay tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1, 2 trong SGK (Đáp án: Bài 1: Hình A; Bài 2: Hình B). Bài 3: Chỉ cho HS biết cách vận dụng đội hình hàng ngang trong thực tiễn. Nhắc HS phối hợp làm vệ sinh sân chơi và chuẩn bị dụng cụ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các động tác tập hợp hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất ba trong năm động tác tập hợp hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới ba trong năm động tác tập hợp hàng ngang, dóng hàng, điểm số, dàn hàng, dồn hàng.'
    }
  },

  {
    id: 'sgv_g1_c1_b4',
    grade: 1,
    topic: 'Chủ đề 1: Đội hình đội ngũ',
    lessonNumber: 4,
    title: 'Bài 4: Động tác quay các hướng',
    periods: 3,
    sgvPages: 'Tr. 35–38',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'động tác quay các hướng',
      'quay các hướng',
      'quay trái, quay phải, quay sau',
      'quay trái',
      'quay phải',
      'quay sau'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập các động tác quay trái, quay phải, quay sau.',
      'Thực hiện được các động tác quay trái, quay phải, quay sau và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, nghiêm túc tích cực tập luyện.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Diệt con vật có hại',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp theo vòng tròn, chỉ huy đứng trong vòng tròn.',
      rules:
        'Chỉ huy đứng trong vòng tròn hô tên con vật (có lợi và có hại), các em thực hiện đúng theo quy ước (chẳng hạn: nếu là con vật có lợi thì giơ hai tay lên cao, nếu là con vật có hại thì chỉ tay xuống và hô “Diệt!...”). Chỉ huy hô theo tốc độ nhanh, chậm khác nhau. Em nào làm chưa đúng sẽ phải chạy một vòng quanh các bạn.'
    },
    movements: [
      {
        name: 'Quay trái',
        command: 'Khẩu lệnh: “Bên trái – Quay!”.',
        execution:
          'HS đứng nghiêm, dùng gót chân trái làm trụ và nửa trên bàn chân phải làm điểm tì, quay người sang trái (90 độ), đưa chân phải về tư thế đứng nghiêm.'
      },
      {
        name: 'Quay phải',
        command: 'Khẩu lệnh: “Bên phải – Quay!”.',
        execution:
          'HS đứng nghiêm, dùng gót chân phải làm trụ và nửa trên bàn chân trái làm điểm tì, quay người sang phải (90 độ), đưa chân trái về tư thế đứng nghiêm.'
      },
      {
        name: 'Quay sau',
        command: 'Khẩu lệnh: “Đằng sau – Quay!”.',
        execution:
          'HS đứng nghiêm, dùng gót chân phải làm trụ và nửa trên bàn chân trái làm điểm tì, quay người sang phải – ra sau (180 độ), đưa chân trái về tư thế đứng nghiêm.'
      }
    ],
    introQuestions:
      'Các bạn trong tranh đang thực hiện động tác gì? Quay trái thực hiện như thế nào? Quay phải thực hiện như thế nào? Quay sau thực hiện như thế nào? Em thích động tác nào nhất?',
    formationSteps:
      'Bước 1: GV hô cho cả lớp tập các động tác quay trái, quay phải, quay sau, mỗi động tác 1 – 2 lần. Bước 2: Gọi 3 – 5 HS làm đúng nhất và 3 – 5 HS làm chưa đúng/lúng túng lên thực hiện để biểu dương và sửa sai từng động tác.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK (đồng loạt, tổ/nhóm, cặp đôi), chú ý phân biệt rõ hướng trái/phải và chân làm trụ.',
    practiceGame: {
      name: 'Bịt mắt bắt dê',
      purpose: 'Rèn luyện khả năng định hướng, tập trung chú ý, sự nhanh nhẹn, khéo léo.',
      preparation:
        'Tập hợp lớp đứng thành vòng tròn, em này cách em kia khoảng một sải tay, mặt hướng vào trong. Chọn ba em vào trong vòng tròn: hai em đóng vai “dê” bị lạc và một em đóng vai người đi bắt dê (bịt mắt em đóng vai người đi bắt dê).',
      rules:
        'Khi có lệnh, cả ba em cùng di chuyển trong vòng tròn, các em đóng vai “dê” thỉnh thoảng kêu “be, be,...”, em đi bắt chạy đến chỗ có tiếng kêu để bắt; các em đứng xung quanh hò reo cổ vũ. Sau khoảng 1 – 2 phút chơi, nếu bắt được “dê” thì người đi bắt dê thắng và ngược lại. Tiếp theo đổi vai chơi hoặc cho đôi bạn khác vào thay.'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng lên ngồi xuống, hai tay duỗi thẳng, vung tự nhiên theo nhịp 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Chạy xuất phát cao 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy con thoi cự li 4 × 5m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Quay trái: Hình C; Quay phải: Hình B; Quay sau: Hình A). Bài 2: Cho HS tự hô và tự tập ba động tác quay. Nhắc HS phối hợp vệ sinh sân chơi và chuẩn bị dụng cụ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng (xoay đúng hướng) cả ba động tác quay trái, quay phải, quay sau; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được hai hoặc ba động tác quay trái, quay phải, quay sau; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },

  // ---------- CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC (3 BÀI – 7 TIẾT) ----------
  {
    id: 'sgv_g1_c2_b1',
    grade: 1,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 1,
    title: 'Bài 1: Động tác vươn thở, động tác tay',
    periods: 2,
    sgvPages: 'Tr. 39–43',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'động tác vươn thở, động tác tay',
      'động tác vươn thở',
      'động tác tay',
      'vươn thở và tay',
      'vươn thở'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập động tác vươn thở và động tác tay.',
      'Thực hiện được động tác vươn thở, động tác tay và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Đứng ngồi theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp theo vòng tròn, chỉ huy đứng trong vòng tròn.',
      rules:
        'Chỉ huy hô khẩu lệnh (“Đứng lên” hoặc “Ngồi xuống”) theo tốc độ nhanh, chậm khác nhau, các em thực hiện đúng theo hiệu lệnh. Em nào làm chưa đúng phải chạy một vòng quanh các bạn.'
    },
    movements: [
      {
        name: 'Động tác vươn thở',
        ttcb: 'Đứng nghiêm.',
        execution:
          'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa sang hai bên – lên cao chếch chữ V, lòng bàn tay hướng vào nhau, đồng thời ngửa đầu, mắt nhìn lên cao, hít sâu vào bằng mũi.\nNhịp 2: Hai tay đưa xuống theo chiều ngược lại với nhịp 1, sau đó bắt chéo trước bụng (tay trái để trên), cúi đầu, từ từ thở ra bằng miệng.\nNhịp 3: Hai tay như nhịp 1, ngửa đầu, hít vào.\nNhịp 4: Về TTCB, thở ra.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân, ở nhịp 6 đổi tay.'
      },
      {
        name: 'Động tác tay',
        ttcb: 'Đứng nghiêm.',
        execution:
          'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, đồng thời vỗ hai bàn tay vào nhau phía trước ngực (ngang vai), mắt nhìn theo tay.\nNhịp 2: Hai tay dang ngang, bàn tay ngửa.\nNhịp 3: Vỗ hai bàn tay vào nhau phía trước ngực (như nhịp 1).\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      }
    ],
    introQuestions:
      'Động tác thầy/cô thực hiện hoặc các bạn trong tranh thể hiện là gì? Đó là hoạt động của tay hay chân, hướng đưa ra trước hay sau, trên hay dưới vai? Hãy thử thực hiện động tác giống mẫu.',
    formationSteps:
      'Lần 1: GV làm mẫu, cả lớp quan sát rồi tập 2 lần 8 nhịp theo nhịp hô của GV, GV sửa sai. Lần 2: GV vừa hướng dẫn vừa cho HS tập tới khi cơ bản đúng. Lần 3: Gọi vài HS lên tập liên hoàn 2 động tác (1 lần 8 nhịp), cả lớp nhận xét. Lần 4: Cán sự lớp hô cho cả lớp tập 2 lần 8 nhịp.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK (đồng loạt, tổ/nhóm, cặp đôi). Cuối tiết tổ chức trình diễn, thi đua kèm đánh giá, nhận xét.',
    practiceGame: {
      name: 'Thỏ nhường hang',
      purpose: 'Rèn luyện sự khéo léo, nhanh nhẹn, phát triển sức mạnh.',
      preparation:
        'Chọn 1 – 4 em đóng vai “thỏ” chưa có hang, một em đóng vai “người đi săn”. Với những em còn lại, cứ bốn em tạo thành một nhóm: ba em nắm tay nhau tạo thành “hang”, em thứ tư đứng vào trong vòng tay của ba em kia đóng vai “thỏ” có hang.',
      rules:
        'Những em đóng vai “thỏ” chưa có hang chạy tự do ở ngoài, cách “người đi săn” 3 – 5m. “Người đi săn” chạy đuổi bắt “thỏ” chưa có hang. “Thỏ” chưa có hang phải chạy trốn bằng cách cố chui vào một hang nào đó; khi đó “thỏ” ở trong hang phải nhường hang cho “thỏ” mới và chạy ra ngoài thành “thỏ” chưa có hang. “Thỏ” chưa có hang bị bắt là thua, phải nhảy lò cò một vòng quanh các bạn. Có thể đổi vai “người đi săn” để chơi tiếp.'
    },
    fitnessExercises: [
      'Bài tập 1: Giậm chân tại chỗ, hai tay vung tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Bật cao tại chỗ, hai tay chống hông 5 – 10 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1, 2 trong SGK (Đáp án: Bài 1: Hình A; Bài 2: Hình B). Bài 3: Vận dụng tập động tác vươn thở và tay vào buổi sáng/chiều hoặc lúc nghỉ giải lao khi học bài mệt mỏi để rèn luyện sức khoẻ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả hai động tác vươn thở, tay; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác vươn thở, tay; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  {
    id: 'sgv_g1_c2_b2',
    grade: 1,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 2,
    title: 'Bài 2: Động tác chân, động tác vặn mình, động tác bụng',
    periods: 3,
    sgvPages: 'Tr. 44–48',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'động tác chân, động tác vặn mình, động tác bụng',
      'động tác chân',
      'động tác vặn mình',
      'động tác bụng',
      'chân, vặn mình, bụng'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập động tác chân, động tác vặn mình và động tác bụng.',
      'Thực hiện được động tác chân, động tác vặn mình, động tác bụng và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Kết bạn',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp theo vòng tròn.',
      rules:
        'Khi có hiệu lệnh của GV, HS giậm chân, vỗ tay đọc vần điệu: “Kết bạn, kết bạn là đoàn kết. / Kết bạn là sức mạnh. / Chúng ta cùng nhau kết bạn...”. Kết thúc vần điệu, GV hô “Kết hai” (hoặc “Kết ba”, “Kết bốn”,...), HS kết thành các nhóm theo yêu cầu. Em nào không kết được nhóm sẽ phải đứng lên ngồi xuống 5 lần.'
    },
    movements: [
      {
        name: 'Động tác chân',
        ttcb: 'Đứng nghiêm.',
        execution:
          'Nhịp 1: Kiễng hai gót chân, hai tay dang ngang, bàn tay sấp.\nNhịp 2: Khuỵu hai gối, hai tay chống hông.\nNhịp 3: Như nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.'
      },
      {
        name: 'Động tác vặn mình',
        ttcb: 'Đứng nghiêm.',
        execution:
          'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa ra trước gập trước ngực, mở vai, bàn tay sấp.\nNhịp 2: Vặn mình sang trái, hai chân giữ nguyên, tay trái đưa sang trái, bàn tay ngửa, tay phải gập trước ngực, bàn tay sấp, đầu quay sang trái, mắt nhìn bàn tay trái.\nNhịp 3: Hai chân giữ nguyên, hai tay như nhịp 1.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân, ở nhịp 6 đổi tay và hướng vặn mình.'
      },
      {
        name: 'Động tác bụng',
        ttcb: 'Đứng nghiêm.',
        execution:
          'Nhịp 1: Chân trái bước sang ngang rộng hơn vai, đồng thời hai tay đưa ra trước vỗ vào nhau, mắt nhìn theo tay.\nNhịp 2: Cúi người, gập thân, hai tay đưa xuống dưới, duỗi thẳng ngón tay, lòng bàn tay hướng vào trong ở dưới thấp, với mũi bàn chân (thấp sát mặt đất càng tốt), chân thẳng, mắt nhìn theo tay.\nNhịp 3: Đứng thẳng, hai tay dang ngang, bàn tay ngửa, mắt nhìn thẳng.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      }
    ],
    introQuestions:
      'Động tác thầy/cô thực hiện hoặc các bạn trong tranh thể hiện là gì? Hướng đưa của tay, chân như thế nào (ra trước hay về sau, sang bên trái/phải, trên hay dưới vai)? Em thích động tác nào nhất?',
    formationSteps:
      'Lần 1: GV làm mẫu, cả lớp quan sát và tập 2 lần 8 nhịp. Lần 2: GV vừa hướng dẫn vừa cho tập tới khi cơ bản đúng. Lần 3: Gọi vài HS lên tập liên hoàn ba động tác chân, vặn mình, bụng (1 lần 8 nhịp), cả lớp nhận xét. Lần 4: Cán sự lớp hô cho cả lớp tập 2 lần 8 nhịp.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK (đồng loạt, tổ/nhóm, cặp đôi). Cuối tiết tổ chức trình diễn, thi đua kèm nhận xét, tự đánh giá.',
    practiceGame: {
      name: 'Lò cò tiếp sức',
      purpose: 'Phát triển sức mạnh chân, khả năng phối hợp nhanh nhẹn, khéo léo.',
      preparation:
        'Kẻ vạch xuất phát. Với mỗi đội chơi, vẽ 5 vòng tròn liên tiếp (có thể dùng vòng tròn nhựa), ở cuối đặt vật đích. Chia lớp thành 4 đội, xếp thành hàng dọc, đứng sau vạch xuất phát.',
      rules:
        'Khi có lệnh, em số 1 chạy bước từng chân (hoặc nhảy lò cò một chân) vào trong các vòng tròn, đến đích, vòng qua vật đích, sau đó chạy nhanh về đập nhẹ tay vào em số 2. Em số 2 thực hiện như em số 1 rồi đập nhẹ tay vào em số 3... Cứ tiếp tục cho đến em cuối cùng của mỗi đội. Đội nào xong trước, ít phạm quy là thắng cuộc.'
    },
    fitnessExercises: [
      'Bài tập 1: Giậm chân tại chỗ, hai tay vung tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Chạy tại chỗ, đánh gót chân ra sau, đánh tay tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1, 2, 3 trong SGK (Đáp án: Bài 1: Hình B; Bài 2: Hình A; Bài 3: Hình A). Bài 4: Vận dụng tập động tác chân, vặn mình, bụng vào buổi sáng/chiều hoặc khi ngồi học mệt mỏi cần nghỉ ngơi.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả ba động tác chân, vặn mình, bụng; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được hai hoặc ba động tác chân, vặn mình, bụng; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được một động tác hoặc chưa thực hiện được động tác nào.'
    }
  },

  {
    id: 'sgv_g1_c2_b3',
    grade: 1,
    topic: 'Chủ đề 2: Bài tập thể dục',
    lessonNumber: 3,
    title: 'Bài 3: Động tác phối hợp, động tác điều hoà',
    periods: 2,
    sgvPages: 'Tr. 49–53',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'động tác phối hợp, động tác điều hoà',
      'động tác phối hợp, động tác điều hòa',
      'động tác phối hợp',
      'động tác điều hoà',
      'động tác điều hòa',
      'phối hợp và điều hoà',
      'phối hợp và điều hòa'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập động tác phối hợp và động tác điều hoà.',
      'Thực hiện được động tác phối hợp, động tác điều hoà và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Chồng đống chồng đe',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation:
        'GV chia lớp thành các nhóm, mỗi nhóm 4 – 6 HS, ngồi theo vòng tròn. Mỗi HS nắm tay mình thành những quả đấm, tay em này chồng lên tay em kia; cử một em đứng trong vòng tròn.',
      rules:
        'Em đứng trong vòng tròn vừa hát bài đồng dao: “Chồng đống chồng đe / Con chim lè lưỡi / Nó chỉ người nào? / Nó chỉ người này!” vừa chỉ vào nắm tay từng bạn (mỗi tiếng chỉ vào một tay). Tiếng cuối cùng “này!” rơi vào nắm tay của ai thì người đó phải chạy đuổi bắt các bạn; em nào bị bắt phải nhảy lò cò một vòng. Đổi người chơi tiếp 2 – 3 lần.'
    },
    movements: [
      {
        name: 'Động tác phối hợp',
        ttcb: 'Đứng nghiêm.',
        execution:
          'Nhịp 1: Khuỵu hai gối, lưng thẳng, hai tay đưa ra trước vỗ vào nhau, thân người thẳng, mắt nhìn phía trước.\nNhịp 2: Cúi người, gập thân, chân thẳng, hai tay đưa xuống dưới, duỗi thẳng ngón tay, lòng bàn tay hướng vào trong với mũi bàn chân, mắt nhìn theo tay.\nNhịp 3: Đứng thẳng, hai tay dang ngang, bàn tay ngửa, mặt hướng phía trước.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.'
      },
      {
        name: 'Động tác điều hoà',
        ttcb: 'Đứng nghiêm.',
        execution:
          'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau, lắc cổ tay.\nNhịp 2: Hai tay hạ xuống dang ngang bằng vai, bàn tay sấp, lắc cổ tay.\nNhịp 3: Hai tay đưa ra trước, bàn tay sấp, lắc cổ tay.\nNhịp 4: Về TTCB.\nNhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4, nhưng ở nhịp 5 đổi chân.'
      }
    ],
    introQuestions:
      'Động tác thầy/cô vừa thực hiện hoặc các bạn trong tranh là động tác gì? Hoạt động của cổ tay và sự phối hợp các nhịp như thế nào? Hãy thử thực hiện động tác em thích nhất.',
    formationSteps:
      'Lần 1: GV làm mẫu, cả lớp quan sát và tập 2 lần 8 nhịp. Lần 2: GV vừa hướng dẫn vừa cho tập đến khi cơ bản đúng. Lần 3: Gọi vài HS lên tập liên hoàn hai động tác phối hợp và điều hoà (1 lần 8 nhịp). Lần 4: Cán sự lớp hô cả lớp tập 2 lần 8 nhịp.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK (đồng loạt, tổ/nhóm, cặp đôi) và ghép toàn bài thể dục 7 động tác; cuối tiết tổ chức trình diễn, thi đua.',
    practiceGame: {
      name: 'Tiếp sức con thoi',
      purpose: 'Rèn luyện kĩ năng chạy, phát triển sức nhanh, sự phối hợp khéo léo, nhanh nhẹn.',
      preparation:
        'Kẻ 2 vạch giới hạn song song, cách nhau 8 – 10m, mỗi vạch dài 3 – 4m. Chia lớp thành 2 đội có số người bằng nhau, xếp thành hàng dọc, cùng đứng ở một bên vạch giới hạn. Hai em đứng đầu hàng, mỗi em cầm một tín gậy (hoặc chiếc khăn).',
      rules:
        'Khi có lệnh, em số 1 ở mỗi đội nhanh chóng chạy qua vạch giới hạn, vòng lại trao tín gậy cho em số 2 của đội mình rồi chạy xuống cuối hàng. Em số 2 thực hiện như em số 1 rồi trao tín gậy cho em số 3... Cứ tiếp tục cho đến em cuối cùng của mỗi đội. Đội nào xong trước, ít phạm quy là thắng cuộc (nếu tín gậy bị rơi thì được nhặt lên và chơi tiếp).'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng lên ngồi xuống, hai tay duỗi thẳng, vung tự nhiên theo nhịp 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Chạy tại chỗ, đánh gót chân ra sau, đánh tay tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1, 2 trong SGK (Đáp án: Bài 1: Hình B; Bài 2: Hình A). Bài 3: Vận dụng tập động tác phối hợp, điều hoà vào buổi sáng/chiều hoặc khi ngồi học bài mệt mỏi cần nghỉ ngơi.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả hai động tác phối hợp, điều hoà; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác phối hợp, điều hoà; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  // ---------- CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN (5 BÀI – 24 TIẾT) ----------
  {
    id: 'sgv_g1_c3_b1',
    grade: 1,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 1,
    title: 'Bài 1: Vận động của đầu, cổ',
    periods: 3,
    sgvPages: 'Tr. 55–60',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'vận động của đầu, cổ',
      'vận động đầu, cổ',
      'tư thế vận động cơ bản của đầu, cổ',
      'tư thế vận động cơ bản của đầu và cổ',
      'tư thế cơ bản của đầu, cổ',
      'đầu, cổ',
      'cúi đầu',
      'ngửa đầu',
      'nghiêng đầu',
      'quay đầu',
      'xoay đầu'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập luyện.',
      'Thực hiện được nội dung các tư thế, kĩ năng vận động của đầu, cổ và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Làm theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp thành 2 – 4 hàng ngang hoặc 1 – 2 vòng tròn, mặt quay vào trong, cách nhau một sải tay.',
      rules:
        'Cả lớp nhắm mắt và thực hiện đúng các động tác theo lời chỉ dẫn của chỉ huy (Nghiêm, tiến/lùi/sang trái/sang phải bước, đưa tay lên cao/dang ngang, cúi người...). Sau vài lần mở mắt kiểm tra; em nào làm sai hướng chạy một vòng quanh các bạn.'
    },
    movements: [
      {
        name: '2.1.1. Động tác cúi đầu',
        ttcb: 'Hai chân rộng bằng vai, hai tay chống hông, thân thẳng, mắt nhìn thẳng.',
        execution:
          'Từ TTCB, thực hiện cúi đầu. Khi cúi đầu, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.2. Động tác ngửa đầu',
        ttcb: 'Như TTCB ở động tác cúi đầu (hai chân rộng bằng vai, hai tay chống hông, thân thẳng, mắt nhìn thẳng).',
        execution:
          'Từ TTCB, thực hiện ngửa đầu. Khi ngửa đầu, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.3. Động tác nghiêng đầu sang trái',
        ttcb: 'Như TTCB ở động tác cúi đầu.',
        execution:
          'Từ TTCB, thực hiện nghiêng đầu sang trái. Khi nghiêng đầu sang trái, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.4. Động tác nghiêng đầu sang phải',
        ttcb: 'Như TTCB ở động tác cúi đầu.',
        execution:
          'Từ TTCB, thực hiện nghiêng đầu sang phải. Khi nghiêng đầu sang phải, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.5. Động tác quay đầu sang trái',
        ttcb: 'Như TTCB ở động tác cúi đầu.',
        execution:
          'Từ TTCB, thực hiện quay đầu sang trái. Khi quay đầu sang trái, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.6. Động tác quay đầu sang phải',
        ttcb: 'Như TTCB ở động tác cúi đầu.',
        execution:
          'Từ TTCB, thực hiện quay đầu sang phải. Khi quay đầu sang phải, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.7. Động tác xoay đầu một vòng từ trái sang phải',
        ttcb: 'Như TTCB ở động tác cúi đầu.',
        execution:
          'Từ TTCB, thực hiện nghiêng và xoay đầu một vòng từ trái sang phải. Khi xoay đầu, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.8. Động tác xoay đầu một vòng từ phải sang trái',
        ttcb: 'Như TTCB ở động tác cúi đầu.',
        execution:
          'Từ TTCB, thực hiện nghiêng và xoay đầu một vòng từ phải sang trái. Khi xoay đầu, thân người giữ nguyên như TTCB. Kết thúc động tác, đầu về tư thế thẳng, mắt nhìn thẳng.'
      },
      {
        name: '2.1.9. Bài tập phối hợp các động tác đầu và cổ (Bài tập 1 & Bài tập 2)',
        ttcb: 'Hai chân rộng bằng vai, hai tay chống hông, thân thẳng, mắt nhìn thẳng.',
        command: 'Khẩu lệnh: “Bài tập – Bắt đầu!”.',
        execution:
          '* Bài tập 1:\n+ Nhịp 1: Cúi đầu.\n+ Nhịp 2: Ngửa đầu.\n+ Nhịp 3: Nghiêng đầu sang trái.\n+ Nhịp 4: Nghiêng đầu sang phải.\n+ Nhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.\n* Bài tập 2:\n+ Nhịp 1: Quay đầu sang trái.\n+ Nhịp 2: Quay đầu sang phải.\n+ Nhịp 3: Xoay đầu một vòng từ trái sang phải.\n+ Nhịp 4: Xoay đầu một vòng từ phải sang trái.\n+ Nhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.'
      }
    ],
    introQuestions:
      '- GV làm mẫu động tác hoặc cho HS quan sát tranh thể hiện động tác mẫu (trong SGK). Với mỗi động tác, GV có thể tham khảo câu hỏi: “Động tác thầy/cô thực hiện hoặc bạn trong tranh thể hiện là động tác gì?”.\n- GV mô tả động tác, phân tích, hướng dẫn cách thực hiện động tác (có thể vừa làm mẫu, vừa giảng giải, nhấn mạnh những yêu cầu của động tác).\n- GV cho HS xung phong thực hiện từng động tác nói trên.\n- GV cùng HS đánh giá xem bạn nào thực hiện động tác giống mẫu nhất, đồng thời có hình thức động viên, cổ vũ phù hợp.',
    formationSteps:
      '* Với các động tác:\n- Bước 1: GV hô cho cả lớp tập từng động tác, mỗi động tác tập từ 2 – 4 lần.\n- Bước 2: GV gọi một hàng (hoặc một tổ) lên thực hiện các động tác. GV biểu dương những HS làm đúng và sửa từng động tác cho những HS làm chưa đúng. Cả lớp chú ý quan sát để ghi nhớ, chuẩn bị bước vào tập luyện chính thức.\n* Với các bài tập phối hợp:\n- Lần 1: GV làm mẫu, cả lớp quan sát. Sau đó, GV hô cho cả lớp tập, chú ý quan sát và sửa sai cho HS (HS tập 2 lần 8 nhịp).\n- Lần 2: GV vừa hướng dẫn vừa cho HS tập cho tới khi các em tập cơ bản đúng.\n- Lần 3: GV gọi một vài HS lên tập. Cả lớp quan sát và nhận xét bạn tập (HS tập 1 lần 8 nhịp).\n- Lần 4: GV cho cán sự lớp hô, cả lớp tập, GV quan sát và sửa sai cho HS, lưu ý sau mỗi lần tập có nhận xét (HS tập 2 lần 8 nhịp).',
    practiceOrg:
      '- GV cho HS luyện tập theo các hình thức như gợi ý trong SGK.\n- Chia HS thành các nhóm (có thể cho các em tự kết bạn thành nhóm) và để các em tự điều khiển nhau tập luyện các động tác vận động của đầu và cổ.\n- GV đến các nhóm hỗ trợ, nếu nhóm nào có nhiều bạn tập chưa đúng, có thể yêu cầu các em kèm và giúp đỡ nhau.\n- GV yêu cầu từng nhóm lên tập luyện các động tác trước lớp. GV tuyên dương nhóm tập đạt yêu cầu, động viên nhóm tập chưa đạt yêu cầu, chỉ ra những điểm cần khắc phục, đồng thời cho HS ở nhóm tập đạt giúp đỡ HS ở nhóm tập chưa đạt để khắc phục nhược điểm.\n- GV chỉ tranh ảnh hoặc làm mẫu, nhấn mạnh những chi tiết về tư thế và vận động của đầu, cổ. GV cũng có thể cử một vài nhóm lên trình diễn, rồi nêu những khó khăn khi tập luyện. Sau đó, GV cùng cả lớp nêu các phương án khắc phục.',
    practiceGame: {
      name: 'Dung dăng dung dẻ',
      purpose: 'Rèn khả năng phản xạ, sự nhanh nhẹn và giúp cơ thể được vận động nhẹ nhàng,...',
      preparation:
        'Chơi theo nhóm hoặc tổ. GV đứng giữa, HS đứng hai bên nắm tay nhau (nếu dùng luật nâng cao: vẽ các vòng tròn có số lượng ít hơn số HS).',
      rules:
        'Tất cả nắm tay nhau vừa đi vừa đung đưa ra phía trước rồi ra sau theo nhịp bài đồng dao:\n“Dung dăng dung dẻ / Dắt trẻ đi chơi / Đến cửa nhà trời / Lạy cậu lạy mợ / Cho cháu về quê / Cho dê đi học / Cho cóc ở nhà / Cho gà bới bếp / Ù à ù ập / Ngồi sập xuống đây.”\nĐến câu “Ngồi sập xuống đây” thì tất cả cùng ngồi xuống thật nhanh, rồi đứng dậy vừa đi vừa hát tiếp.\nLuật chơi mở rộng: Vẽ các vòng tròn (ít hơn số HS); đến câu “Ngồi sập xuống đây”, mỗi HS nhanh chóng tìm và ngồi vào một vòng tròn (1 HS/vòng tròn), em nào không tìm được chỗ ngồi thì bị loại, coi như thua. Trò chơi lại bắt đầu từ đầu.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy lăng gót sau 10 – 15 lần, lặp lại 2 lần; sau mỗi lần, cần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Tại chỗ bật nhảy chụm chân 10 lần, rồi chạy nhanh 10m, sau đó chạy chậm về nơi xuất phát, lặp lại 2 lần; sau mỗi lần, cần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Đi bộ thể thao 10m, sau đó chạy nhanh về vị trí ban đầu, lặp lại 2 lần; sau mỗi lần, cần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      '- GV hướng dẫn HS làm các bài 1, 2 trong SGK.\nĐáp án Bài 1: Hình A: Ngửa đầu; Hình B: Cúi đầu; Hình C: Nghiêng đầu sang phải; Hình D: Nghiêng đầu sang trái.\nĐáp án Bài 2: Hình A: Xoay đầu một vòng từ trái sang phải; Hình B: Quay đầu sang trái; Hình C: Xoay đầu một vòng từ phải sang trái; Hình D: Quay đầu sang phải.\n- Bài 3: GV cho HS thực hiện hai bài tập phối hợp các động tác đầu và cổ ở mục 9, phần Kiến thức mới trong SGK.\n- Với bài 4, GV chỉ cho HS biết đây là một cách vận dụng trong thực tiễn để phòng tránh mỏi cổ khi học bài. GV có thể kể thêm một số trường hợp có vận dụng vận động của đầu và cổ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các tư thế vận động của đầu, cổ; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của đầu, cổ; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của đầu, cổ.'
    }
  },

  {
    id: 'sgv_g1_c3_b2',
    grade: 1,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 2,
    title: 'Bài 2: Vận động của tay',
    periods: 4,
    sgvPages: 'Tr. 61–66',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'vận động của tay',
      'tư thế cơ bản vận động của tay',
      'tư thế vận động cơ bản của tay',
      'tư thế cơ bản của tay',
      'vận động cơ bản của tay',
      'đưa hai tay ra trước',
      'đưa hai tay lên cao',
      'đưa hai tay dang ngang',
      'đưa hai tay ra sau',
      'hai tay chếch sau'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập luyện.',
      'Thực hiện được nội dung các tư thế, kĩ năng vận động của tay và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Chim bay, cò bay',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'HS đứng thành vòng tròn, người điều khiển trò chơi đứng ở giữa.',
      rules:
        'Người điều khiển hô “Chim bay”, đồng thời dang hai cánh tay như chim đang bay; hô “Cò bay” rồi dang hai tay lên cao lắc cổ tay, HS làm và hô theo. Nếu người điều khiển hô vật không bay được (“Nhà bay”, “Bàn bay”) mà em nào làm động tác bay, hoặc hô vật bay được mà không làm, sẽ phải nhảy lò cò một vòng ngoài vòng tròn (cả lớp vỗ tay hát: “Nhảy lò cò cho cái giò nó khoẻ / Nhảy khe khẽ cho nó khoẻ đôi chân”). Có thể biến tấu thêm “Cá lặn”, “Tàu lặn”, “Vịt lặn”.'
    },
    movements: [
      {
        name: 'Các tư thế cơ bản vận động của tay (4 động tác)',
        ttcb: 'Đứng nghiêm.',
        execution:
          '- Đưa hai tay ra trước: Từ TTCB, đưa hai tay ra trước bằng vai, bàn tay sấp, thân thẳng, mắt nhìn thẳng; kết thúc đưa hai tay về TTCB.\n- Đưa hai tay lên cao: Từ TTCB, từ từ đưa hai tay sang ngang – lên cao và dừng lại ở tư thế chếch chữ V, lòng bàn tay hướng vào nhau, ngửa đầu; kết thúc đưa về TTCB.\n- Đưa hai tay dang ngang: Từ TTCB, từ từ đưa hai tay sang ngang và dừng lại ở tư thế dang ngang bằng vai, bàn tay sấp; kết thúc đưa về TTCB.\n- Đưa hai tay ra sau (hai tay chếch sau): Từ TTCB, từ từ đưa hai tay ra sau chếch dưới, lòng bàn tay hướng vào nhau và dừng ở tư thế hai tay đưa thẳng ra sau hết cỡ; kết thúc đưa về TTCB.'
      },
      {
        name: 'Bài tập phối hợp các động tác tay (Bài tập 1 & Bài tập 2)',
        ttcb: 'Đứng nghiêm.',
        command: 'Khẩu lệnh: “Bài tập – Bắt đầu!”.',
        execution:
          '* Bài tập 1: Nhịp 1: Hai tay đưa ra trước bằng vai, bàn tay sấp; Nhịp 2: Hai tay đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau, ngửa đầu, mắt nhìn theo tay; Nhịp 3: Hai tay hạ xuống dang ngang bằng vai, bàn tay sấp, thân thẳng, mắt nhìn thẳng; Nhịp 4: Về TTCB; Nhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.\n* Bài tập 2: Nhịp 1: Hai tay đưa chếch sau, lòng bàn tay hướng vào nhau, thân thẳng, mắt nhìn thẳng; Nhịp 2: Hai tay đưa ra trước bằng vai, bàn tay sấp; Nhịp 3: Hai tay dang ngang, bàn tay sấp; Nhịp 4: Về TTCB; Nhịp 5, 6, 7, 8: Như nhịp 1, 2, 3, 4.'
      }
    ],
    introQuestions: 'Quan sát tranh ảnh, thảo luận cách tập các động tác vận động của tay; xung phong tập động tác theo tranh.',
    formationSteps:
      'Với từng động tác: GV hô cả lớp tập 2 – 4 lần, gọi 1 hàng/tổ lên thực hiện và sửa sai. Với bài tập phối hợp: GV làm mẫu và hô tập 2x8 nhịp -> sửa sai -> gọi vài HS tập 1x8 nhịp -> cán sự lớp hô cả lớp tập 2x8 nhịp.',
    practiceOrg:
      'Chia HS thành các nhóm tự điều khiển nhau tập các động tác tay; GV đến từng nhóm hỗ trợ, cho từng nhóm lên tập trước lớp và trình diễn nhận xét.',
    practiceGame: {
      name: 'Giành cờ chiến thắng',
      purpose: 'Rèn luyện kĩ năng chạy, trí thông minh, sự nhanh nhẹn, khéo léo và khả năng phản xạ.',
      preparation:
        'Kẻ 2 vạch giới hạn cách nhau 8m. Ở giữa kẻ một vòng tròn đường kính 0,5 – 1m và cắm một lá cờ nhỏ. Hai tổ có số người bằng nhau tập hợp thành hai hàng ngang ở hai bên vạch giới hạn, mặt quay vào phía cờ, điểm số để nhận biết số của mình.',
      rules:
        'Khi trò chơi bắt đầu, GV gọi đến số nào thì hai em ở số đó trong hai hàng nhanh chóng chạy lên giành lấy cờ mang về cho đội mình. Nếu người đội bạn đã cầm cờ thì em cùng số phải chạy đuổi theo giành lại cờ; nếu chạm tay được vào người cầm cờ thì em đuổi thắng cuộc, nếu người cầm cờ chạy về qua vạch giới hạn thì người cầm cờ thắng cuộc. Sau đó để cờ vào vòng tròn và tiếp tục chơi.'
    },
    fitnessExercises: [
      'Bài tập 1: Tại chỗ chạy lăng gót, sau đó di chuyển khoảng 15m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Bật nhảy chụm chân di chuyển 10m, lặp lại 3 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Đi bộ thể thao 10m, sau đó chạy nhanh về vị trí ban đầu, lặp lại 3 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình A: Hai tay dang ngang; Hình B: Hai tay ra trước; Hình C: Hai tay lên cao). Bài 2: Cho HS thực hiện hai bài tập phối hợp các động tác tay ở mục 5 phần Kiến thức mới.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các tư thế vận động của tay; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của tay; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của tay.'
    }
  },

  {
    id: 'sgv_g1_c3_b3',
    grade: 1,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 3,
    title: 'Bài 3: Vận động của chân',
    periods: 5,
    sgvPages: 'Tr. 66–71',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'vận động của chân',
      'tư thế cơ bản vận động của chân',
      'tư thế vận động cơ bản của chân',
      'tư thế cơ bản của chân',
      'vận động cơ bản của chân',
      'đứng kiễng gót',
      'đứng đưa một chân ra trước',
      'đứng đưa một chân sang ngang',
      'đứng đưa một chân ra sau'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập luyện.',
      'Thực hiện được nội dung các tư thế, kĩ năng vận động của chân và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Mèo và chim sẻ',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Vẽ 2 – 3 vòng tròn làm tổ.',
      rules:
        'Tập hợp lớp đứng trong các vòng tròn. Chọn 2 – 3 em đóng vai “mèo” rình bắt “chim sẻ” ngoài vòng tròn; các em còn lại đóng vai “chim sẻ” ra kiếm mồi rồi chạy nhanh về “tổ” khi “mèo” xuất hiện. Bạn bị bắt đổi vai làm “mèo”; dừng chơi sau 3 – 5 bạn đổi vai.'
    },
    movements: [
      {
        name: 'Các tư thế cơ bản vận động của chân (4 động tác)',
        ttcb: 'Hai chân khép, mũi chân chếch chữ V, hai tay chống hông, thân thẳng, mắt nhìn thẳng.',
        execution:
          '- Đứng kiễng gót: Từ TTCB, kiễng hai gót chân; kết thúc hạ hai chân về TTCB.\n- Đứng đưa một chân ra trước: Đứng trên chân phải (hoặc chân trái), chân trái (hoặc chân phải) đưa ra trước; kết thúc đưa chân về TTCB.\n- Đứng đưa một chân sang ngang: Đứng trên chân phải (hoặc chân trái), chân trái (hoặc chân phải) đưa sang ngang; kết thúc đưa chân về TTCB.\n- Đứng đưa một chân ra sau: Đứng trên chân phải (hoặc chân trái), chân trái (hoặc chân phải) đưa ra sau; kết thúc đưa chân về TTCB.'
      },
      {
        name: 'Bài tập phối hợp các động tác chân (Bài tập 1 & Bài tập 2)',
        ttcb: 'Hai chân khép, mũi chân chếch chữ V, hai tay chống hông, thân thẳng, mắt nhìn thẳng.',
        command: 'Khẩu lệnh: “Bài tập – Bắt đầu!”.',
        execution:
          '* Bài tập 1: Nhịp 1: Đưa chân trái sang ngang; Nhịp 2: Về TTCB; Nhịp 3: Đưa chân phải sang ngang; Nhịp 4: Về TTCB; Nhịp 5: Đưa chân trái ra trước; Nhịp 6: Về TTCB; Nhịp 7: Đưa chân phải ra trước; Nhịp 8: Về TTCB.\n* Bài tập 2: Nhịp 1: Kiễng hai gót chân; Nhịp 2: Về TTCB; Nhịp 3: Như nhịp 1; Nhịp 4: Về TTCB; Nhịp 5: Đưa chân trái ra sau; Nhịp 6: Về TTCB; Nhịp 7: Đưa chân phải ra sau; Nhịp 8: Về TTCB.'
      }
    ],
    introQuestions: 'Quan sát tranh ảnh, thảo luận cách tập các động tác vận động của chân; 3 – 4 nhóm xung phong tập theo tranh.',
    formationSteps:
      'Lần 1: GV làm mẫu, cả lớp tập và sửa sai từng động tác. Lần 2: GV vừa hướng dẫn vừa cho tập cơ bản đúng. Lần 3: GV hô nhịp cho HS tập bài tập phối hợp động tác chân. Lần 4: Cán sự lớp hoặc HS xung phong hô cho cả lớp tập.',
    practiceOrg:
      'Chia HS thành các nhóm tự điều khiển nhau tập các động tác chân; GV hỗ trợ từng nhóm, gọi các nhóm lên thực hiện và trình diễn trước lớp.',
    practiceGame: {
      name: 'Vượt hố tiếp sức',
      purpose: 'Rèn luyện, phát triển sức nhanh, sức mạnh, sự khéo léo của đôi chân.',
      preparation:
        'Chia số HS trong lớp thành 4 đội, xếp thành hàng dọc đứng sau vạch xuất phát. Từ vạch xuất phát đến đích vẽ 5 vòng tròn liên tiếp tượng trưng là “hố” (có thể dùng vòng tròn nhựa màu).',
      rules:
        'Khi có lệnh, em số 1 của mỗi đội bật hai chân vào trong từng vòng tròn, đến đích vòng qua đích, sau đó chạy về đập nhẹ tay vào em số 2. Em số 2 thực hiện như em số 1 rồi đập nhẹ tay vào em số 3... Cứ tiếp tục cho đến em cuối cùng của mỗi đội. Đội nào xong trước, ít phạm quy là thắng cuộc.'
    },
    fitnessExercises: [
      'Bài tập 1: Tại chỗ chạy lăng gót, sau đó di chuyển 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Bật nhảy chụm chân di chuyển 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Đi bộ tự do 15m sau đó chạy nhanh về vị trí ban đầu, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình A: Đưa chân trái ra trước; Hình B: Đưa chân trái sang ngang; Hình C: Đứng kiễng gót; Hình D: Đưa chân phải ra sau). Bài 2: Cho HS thực hiện hai bài tập phối hợp các động tác chân.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các tư thế vận động của chân; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các tư thế vận động của chân; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các tư thế vận động của chân.'
    }
  },

  {
    id: 'sgv_g1_c3_b4',
    grade: 1,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 4,
    title: 'Bài 4: Vận động phối hợp của cơ thể',
    periods: 6,
    sgvPages: 'Tr. 71–75',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'vận động phối hợp của cơ thể',
      'tư thế vận động phối hợp của cơ thể',
      'tư thế vận động cơ bản phối hợp của cơ thể',
      'bài tập vận động phối hợp của cơ thể',
      'bài 4 vận động phối hợp'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập luyện.',
      'Thực hiện được nội dung các vận động phối hợp của cơ thể và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Tránh ô tô',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Cả lớp đứng trong khoảng sân được quy định sẵn; GV (hoặc chỉ huy) đóng vai “ô tô”.',
      rules:
        'GV (hoặc chỉ huy) đóng vai “ô tô”, di chuyển vào vị trí có HS. Các em cần tránh để không chạm vào “ô tô”. Nếu HS nào chạm vào “ô tô” thì phải làm động tác ngã, nằm xuống và cứ nằm như thế cho đến khi có bạn đến “cứu” mới được đứng lên để di chuyển tiếp.'
    },
    movements: [
      {
        name: 'Bài tập 1 (Vận động phối hợp của cơ thể)',
        ttcb: 'Đứng thẳng, hai chân khép, hai tay thả lỏng tự nhiên, thân thẳng, mắt nhìn thẳng.',
        command: 'Khẩu lệnh: “Bài tập – Bắt đầu!”.',
        execution:
          'Nhịp 1: Chân trái bước sang ngang rộng bằng vai, hai tay đưa ra trước, bàn tay sấp.\nNhịp 2: Về TTCB.\nNhịp 3: Chân phải bước sang ngang rộng bằng vai, hai tay dang ngang, bàn tay sấp.\nNhịp 4: Về TTCB.\nNhịp 5: Đứng trên chân phải, đưa chân trái ra trước, hai tay dang ngang, bàn tay sấp.\nNhịp 6: Về TTCB.\nNhịp 7: Như nhịp 5 nhưng đổi chân.\nNhịp 8: Về TTCB.'
      },
      {
        name: 'Bài tập 2 (Vận động phối hợp của cơ thể)',
        ttcb: 'Đứng thẳng, hai chân khép, hai tay thả lỏng tự nhiên, thân thẳng, mắt nhìn thẳng.',
        command: 'Khẩu lệnh: “Bài tập – Bắt đầu!”.',
        execution:
          'Nhịp 1: Chùng gối chân phải, đưa chân trái sang ngang, tay trái dang ngang, tay phải gập trước ngực.\nNhịp 2: Về TTCB.\nNhịp 3: Như nhịp 1 nhưng đổi tay, đổi chân.\nNhịp 4: Về TTCB.\nNhịp 5: Đứng trên chân phải, đưa chân trái ra sau, hai tay đưa ra trước – lên cao chếch chữ V, ngửa đầu.\nNhịp 6: Về TTCB.\nNhịp 7: Như nhịp 5 nhưng đổi chân.\nNhịp 8: Về TTCB.'
      }
    ],
    introQuestions: 'GV vận động cùng HS từ động tác đơn giản đến khó, tạo không khí vui vẻ làm quen các bài tập liên hoàn.',
    formationSteps:
      'Đây là các bài tập liên hoàn từ các động tác cơ bản đã học nên GV gợi ý hoặc làm mẫu từng nhịp để HS quan sát và tập theo.',
    practiceOrg:
      'GV cùng HS tập luyện theo từng động tác rồi ghép bài tập theo các hình thức gợi ý trong SGK (đồng loạt, tổ/nhóm), tuyên dương nhóm đạt và hỗ trợ nhóm chưa đạt.',
    practiceGame: {
      name: 'Phối hợp nhảy chụm, tách chân qua vòng tròn',
      purpose: 'Rèn luyện, phát triển sức nhanh, sức mạnh, sự khéo léo của đôi chân.',
      preparation:
        'Chia số HS trong lớp thành 4 đội, các đội đứng sau vạch xuất phát. Từ vạch xuất phát đến đích vẽ 5 vòng tròn liên tiếp theo các cỡ to, nhỏ xen kẽ nhau (có thể dùng vòng tròn nhựa màu).',
      rules:
        'Khi có lệnh, em số 1 của mỗi đội bật nhảy chụm hai chân vào trong vòng to, rồi tách hai chân qua vòng tròn nhỏ, đến hết thì vòng qua đích, sau đó chạy về đập nhẹ tay vào em số 2. Em số 2 thực hiện như em số 1 rồi đập nhẹ tay vào em số 3... Cứ tiếp tục cho đến em cuối cùng của mỗi đội. Đội nào xong trước, ít phạm quy là thắng cuộc.'
    },
    fitnessExercises: [
      'Tăng thời gian vận động khi chơi trò chơi Phối hợp nhảy chụm, tách chân qua vòng tròn (điều chỉnh lượng vận động và quãng nghỉ phù hợp).',
      'Lựa chọn các bài tập bổ trợ phát triển thể lực và kĩ năng vận động như chạy, nhảy, leo trèo, mang vác, ném đẩy,...'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình B). Bài 2: Cho HS thực hiện Bài tập 2 phần Kiến thức mới. Bài 3: Chỉ cho HS cách vận dụng vận động phối hợp của cơ thể trong thực tiễn.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các bài tập phát triển năng lực phối hợp vận động của cơ thể; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các bài tập phát triển năng lực phối hợp vận động của cơ thể; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các bài tập phát triển năng lực phối hợp vận động của cơ thể.'
    }
  },

  {
    id: 'sgv_g1_c3_b5',
    grade: 1,
    topic: 'Chủ đề 3: Tư thế và kĩ năng vận động cơ bản',
    lessonNumber: 5,
    title: 'Bài 5: Vận động phối hợp của cơ thể (tiếp theo)',
    periods: 6,
    sgvPages: 'Tr. 75–78',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'vận động phối hợp của cơ thể (tiếp theo)',
      'vận động phối hợp của cơ thể tiếp theo',
      'bài tập phát triển năng lực phối hợp vận động của cơ thể',
      'bài 5 vận động phối hợp'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để tập luyện.',
      'Thực hiện được nội dung các vận động phối hợp của cơ thể và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Kẻ, vẽ sân tập theo nội dung của bài học.',
      'Còi, cờ, tranh ảnh, băng đĩa hình, dụng cụ tập luyện,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Dung dăng dung dẻ',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Chơi theo nhóm hoặc tổ; GV đứng giữa, HS đứng hai bên nắm tay nhau.',
      rules:
        'Tất cả nắm tay nhau vừa đi vừa đung đưa tay ra trước rồi ra sau đọc bài đồng dao “Dung dăng dung dẻ... Ngồi sập xuống đây”; đến câu cuối cả nhóm ngồi xuống thật nhanh rồi đứng dậy tiếp tục.'
    },
    movements: [
      {
        name: 'Bài tập phát triển năng lực phối hợp vận động của cơ thể (16 nhịp)',
        ttcb: 'Đứng thẳng, hai chân khép, hai tay thả lỏng tự nhiên, thân thẳng, mắt nhìn thẳng.',
        command: 'Khẩu lệnh: “Bài tập – Bắt đầu!”.',
        execution:
          'Nhịp 1: Chùng gối, hai tay đưa ra trước, bàn tay sấp, cúi đầu.\nNhịp 2: Về TTCB.\nNhịp 3: Chùng gối, hai tay đưa chếch sau, lòng bàn tay hướng vào nhau, ngửa đầu.\nNhịp 4: Về TTCB.\nNhịp 5: Đứng trên chân phải, đưa chân trái sang ngang, tay trái dang ngang, bàn tay sấp, tay phải gập trước ngực, mắt nhìn sang trái.\nNhịp 6: Về TTCB.\nNhịp 7: Như nhịp 5 nhưng đổi tay, đổi chân, mắt nhìn sang phải.\nNhịp 8: Về TTCB.\nNhịp 9: Hai tay đưa lên cao chếch chữ V, ngửa đầu.\nNhịp 10: Cúi người, gập thân về trước, hai tay với mũi bàn chân.\nNhịp 11: Về nhịp 9.\nNhịp 12: Đứng trên chân phải, đưa chân trái ra trước, hai tay đưa ra trước – xuống dưới – chếch sau.\nNhịp 13: Về nhịp 9.\nNhịp 14: Như nhịp 12 nhưng đổi chân.\nNhịp 15: Về nhịp 9.\nNhịp 16: Về TTCB.'
      }
    ],
    introQuestions: 'GV vận động cùng HS từ các động tác đơn giản đến khó, tạo không khí vui vẻ và khuyến khích HS tìm hiểu chuỗi động tác.',
    formationSteps:
      'GV gợi ý hoặc làm mẫu để HS quan sát và tập từng động tác một. Khi tương đối thuần thục thì ghép thành chuỗi 16 nhịp; tạo điều kiện cho HS giao lưu, học hỏi nhau.',
    practiceOrg:
      'GV cùng HS tập luyện từng động tác bằng kí hiệu, thao tác đơn giản rồi tập theo tổ/nhóm, chọn nhóm lên trình diễn và cùng cả lớp khắc phục khó khăn.',
    practiceGame: {
      name: 'Ong về tổ',
      purpose: 'Rèn luyện sự khéo léo, nhanh nhẹn, phát triển sức mạnh của chân.',
      preparation:
        'Vẽ một số vòng tròn tượng trưng cho tổ ong. Một rổ hoa hoặc một cây hoa đặt ở vị trí thích hợp. Mỗi HS đóng vai một con ong.',
      rules:
        'GV (hoặc chỉ huy) thổi một hồi còi hoặc hô “Ong bay đi tìm nhuỵ”, các con ong bay ra khỏi tổ đến nhặt một bông hoa tượng trưng cho việc hút mật. GV thổi một hồi còi tiếp theo hoặc hô “Hai ong một tổ về làm mật”, các con ong cầm hoa nhanh chóng bay về tổ (lưu ý không được quá hai ong vào một tổ). Con ong nào không tìm được hoa hoặc không vào được tổ sẽ thua cuộc, phải chạy một vòng quanh các bạn.'
    },
    fitnessExercises: [
      'Tăng thời gian vận động cho HS khi chơi trò chơi Ong về tổ (chủ động điều chỉnh lượng vận động và quãng nghỉ).',
      'Lựa chọn các bài tập phù hợp phát triển thể lực và kĩ năng vận động như chạy, nhảy, leo trèo, mang vác, ném đẩy,...'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình B). Bài 2: Chỉ cho HS biết cách vận dụng vận động phối hợp của cơ thể trong thực tiễn (tập bài tập chống mệt mỏi, bài thể dục giữa giờ,...).',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng các động tác trong bài tập phát triển năng lực phối hợp vận động của cơ thể; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất một nửa các động tác trong bài tập phát triển năng lực phối hợp vận động của cơ thể; biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới một nửa các động tác trong bài tập phát triển năng lực phối hợp vận động của cơ thể.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN – CHỦ ĐỀ 1: MÔN BÓNG RỔ (4 BÀI – 18 TIẾT) ----------
  {
    id: 'sgv_g1_br_b1',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 1,
    title: 'Bài 1: Làm quen với bóng',
    periods: 4,
    sgvPages: 'Tr. 80–83',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'làm quen với bóng',
      'hai tay chuyền bóng cho nhau',
      'tung bóng lên cao, bắt bóng',
      'tung bóng lên cao, đón bóng nảy',
      'chuyền bóng qua lại',
      'bóng rổ bài 1'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, làm mẫu của GV để thực hiện các động tác làm quen với bóng.',
      'Thực hiện được các động tác làm quen với bóng trong bóng rổ và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Sân tập, nhà tập, phòng đa năng (hoặc sân trường).',
      'Còi, cờ, tranh ảnh, băng đĩa hình, quả bóng rổ và các dụng cụ tập luyện khác,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Tiếp sức con thoi',
      purpose: 'Rèn luyện kĩ năng chạy, phát triển sức nhanh, sự phối hợp khéo léo, nhanh nhẹn.',
      preparation:
        'Kẻ 2 vạch giới hạn song song cách nhau 8 – 10m, mỗi vạch dài 3 – 4m. Chia lớp thành 2 đội bằng nhau, xếp hàng dọc cùng một bên vạch giới hạn; hai em đứng đầu hàng mỗi em cầm một quả bóng.',
      rules:
        'Khi có lệnh, em số 1 ở mỗi đội nhanh chóng chạy qua vạch giới hạn, vòng lại trao bóng cho em số 2 rồi chạy xuống cuối hàng. Em số 2 thực hiện như em số 1 rồi trao bóng cho em số 3... Cứ tiếp tục đến em cuối cùng. Đội nào xong trước, ít phạm quy là thắng cuộc (nếu bóng rơi được nhặt lên chơi tiếp).'
    },
    movements: [
      {
        name: 'Hai tay chuyền bóng cho nhau',
        execution:
          'Đứng thẳng, hai tay cầm bóng đưa ra trước mặt. Sử dụng lực của cổ tay và các ngón tay chuyền bóng liên tục từ tay này sang tay kia. Có thể thay đổi độ cao, tốc độ chuyền bóng. Yêu cầu khi thực hiện không để bóng rơi xuống đất.'
      },
      {
        name: 'Tung bóng lên cao, bắt bóng',
        execution:
          'Đứng thẳng, hai chân rộng bằng vai hoặc chân trước chân sau, hai tay cầm bóng. Sử dụng lực của cổ tay và ngón tay tung bóng lên cao, sau đó bắt bóng lại.'
      },
      {
        name: 'Tung bóng lên cao, đón bóng nảy',
        execution:
          'Đứng thẳng, hai chân rộng bằng vai hoặc chân trước chân sau, hai tay cầm bóng. Sử dụng lực của cổ tay và ngón tay tung bóng lên cao, để bóng rơi xuống đất rồi bắt bóng nảy.'
      },
      {
        name: 'Chuyền bóng qua lại',
        execution:
          'Đứng theo cặp, hai chân rộng bằng vai và quay lưng vào nhau, cách nhau khoảng một cánh tay. Em thứ nhất cầm bóng bằng hai tay trước ngực, xoay thân trên sang trái – ra sau chuyền bóng cho em thứ hai, đồng thời em thứ hai xoay thân trên sang phải – ra sau để nhận bóng. Sau khi nhận bóng, em thứ hai đưa bóng qua người rồi xoay thân trên sang trái – ra sau chuyền bóng, em thứ nhất xoay thân trên sang phải – ra sau nhận bóng. Cứ tiếp tục một số lần rồi đổi bên. (Lưu ý: Chỉ xoay thân trên và hông; còn chân giữ nguyên.)'
      }
    ],
    introQuestions: 'GV gọi đúng tên từng động tác, làm mẫu 2 – 3 lần hoặc cho HS quan sát tranh SGK, mô tả phân tích và cho HS xung phong thực hiện.',
    formationSteps:
      'GV điều khiển cả lớp tập với tín hiệu còi, nhịp đếm hoặc vỗ tay, mỗi động tác 2 – 3 lần; quan sát sửa sai chung và cá biệt, nhận xét khích lệ kịp thời.',
    practiceOrg:
      'Cho HS luyện tập theo các hình thức gợi ý trong SGK (cá nhân, cặp đôi, tổ/nhóm tuỳ số lượng bóng); dành nhiều thời gian nâng cao cảm giác tay với bóng và cuối tiết tổ chức thi đua.',
    practiceGame: {
      name: 'Chuyền bóng tiếp sức',
      purpose: 'Phát triển sức nhanh, rèn luyện sự phối hợp khéo léo, nhanh nhẹn.',
      preparation:
        '2 – 4 quả bóng rổ. Chia lớp thành 2 – 4 đội có số người bằng nhau, xếp thành hàng dọc. Em đứng đầu hàng của mỗi đội cầm một quả bóng.',
      rules:
        'Khi có hiệu lệnh, em đầu hàng mỗi đội đồng loạt quay người sang trái – ra sau chuyền bóng cho bạn đứng ngay sau mình, tiếp tục đến em cuối hàng. Em cuối hàng chuyền bóng ngược trở lại ra trước về phía tay phải cho bạn ngay trước mình cho đến em đầu hàng. Em đầu hàng nhận bóng, giơ cao và hô to “Xong”. Đội nào xong trước, ít phạm quy là thắng cuộc.',
      fouls: 'Chuyền bóng không lần lượt mà cách quãng; bóng rơi xuống đất.'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng thẳng, hai tay đan chéo nhau để sau gáy, đứng lên ngồi xuống liên tục 10 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Đứng thẳng, hai tay chống hông, bật cao tại chỗ 5 – 10 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Đứng nhún gót (kiễng – hạ gót), hai tay chống hông 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1, 2 trong SGK (Đáp án: Bài 1: Hình A; Bài 2: Chuyền bóng qua lại). Bài 3: Chỉ cho HS biết cách vận dụng trong thực tiễn để tạo hứng thú, giúp học tốt các môn học khác.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng bốn động tác làm quen với bóng, biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được ít nhất hai động tác làm quen với bóng, biết được lỗi sai trong tập luyện.',
      cht: 'Thực hiện được dưới hai động tác làm quen với bóng.'
    }
  },

  {
    id: 'sgv_g1_br_b2',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 2,
    title: 'Bài 2: Động tác di chuyển không bóng',
    periods: 4,
    sgvPages: 'Tr. 84–87',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'động tác di chuyển không bóng',
      'di chuyển không bóng',
      'chạy theo đường thẳng',
      'chạy đổi hướng',
      'bóng rổ bài 2'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, làm mẫu của GV để thực hiện động tác chạy theo đường thẳng, chạy đổi hướng.',
      'Thực hiện được các động tác chạy theo đường thẳng, chạy đổi hướng trong bóng rổ và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Sân tập, nhà tập, phòng đa năng (hoặc sân trường).',
      'Còi, cờ, tranh ảnh, băng đĩa hình, quả bóng rổ và các dụng cụ tập luyện khác,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Chạy đổi chỗ, vỗ tay nhau',
      purpose: 'Làm nóng cơ thể, tăng cường sức nhanh và khéo léo, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation:
        'Kẻ 2 vạch giới hạn song song cách nhau 8 – 10m. Tập hợp HS thành 2 hàng đối diện nhau sau 2 vạch giới hạn, điểm số ghép đôi theo cùng số đếm.',
      rules:
        'HS đồng thanh đọc “Chạy đổi chỗ, vỗ tay nhau, Một! Hai! Ba!” rồi chạy về trước đổi chỗ cho nhau theo từng đôi, vỗ tay trái vào tay trái bạn cùng cặp khi gặp nhau rồi chạy về vạch đối diện.'
    },
    movements: [
      {
        name: 'Chạy theo đường thẳng',
        execution: 'Khi chạy, người hơi ngả về trước, hai tay đánh tự nhiên, mắt nhìn phía trước. Thực hiện chạy theo đường thẳng.'
      },
      {
        name: 'Chạy đổi hướng',
        execution:
          'Động tác thay đổi hướng di chuyển nhằm mục đích thoát khỏi người kèm. Khi chạy, muốn đổi hướng, cần sử dụng chân đối diện với hướng muốn di chuyển (nếu muốn di chuyển sang phải thì dùng chân trái và ngược lại) đạp xuống đất ngược hướng với đường di chuyển, xoay người theo hướng muốn đổi rồi tiếp tục chạy.'
      }
    ],
    introQuestions: 'GV gọi đúng tên động tác, làm mẫu 2 – 3 lần hoặc cho HS quan sát tranh SGK, mô tả phân tích và cho HS xung phong thực hiện.',
    formationSteps:
      'GV điều khiển cả lớp tập với tín hiệu còi, nhịp đếm hoặc vỗ tay, mỗi động tác 2 – 3 lần; quan sát sửa sai chung và cá biệt, nhận xét khích lệ kịp thời.',
    practiceOrg:
      'GV cho HS luyện tập theo hình thức gợi ý trong SGK; chia tổ (nhóm) tự sửa sai cho nhau khi đã nắm cơ bản, cuối tiết tổ chức thi đua.',
    practiceGame: {
      name: 'Lăn bóng bằng tay',
      purpose: 'Rèn luyện kĩ năng lăn bóng, sự khéo léo và nhanh nhẹn.',
      preparation:
        '2 – 4 quả bóng rổ. Kẻ vạch xuất phát và vạch chuẩn bị cách nhau 1,5m; cách vạch xuất phát 10m đặt một vật làm đích. Chia lớp thành 2 – 4 đội bằng nhau, xếp hàng dọc sau vạch xuất phát thẳng hướng đích, em đầu hàng cầm một quả bóng.',
      rules:
        'Khi có hiệu lệnh, em đầu hàng mỗi đội nhanh chóng di chuyển, dùng tay lăn bóng về đích, vòng qua vật đích rồi vòng trở lại tiếp tục lăn bóng về trao bóng cho em tiếp theo và trở về cuối hàng. Cứ tiếp tục đến em cuối cùng của mỗi đội. Đội nào xong trước, ít phạm quy là thắng cuộc.',
      fouls:
        'Không dùng tay lăn bóng mà dùng chân hoặc ôm bóng chạy; không vòng qua vật đích; người lăn bóng trước chưa về đến vạch xuất phát người tiếp theo đã rời vạch hoặc xuất phát khi chưa có lệnh.'
    },
    fitnessExercises: [
      'Bài tập 1: Chạy xuất phát cao 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Bật nhảy đổi chân trên bục cao 20cm liên tục 10 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy tại chỗ, đánh gót chân ra sau, đánh tay tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình A). Bài 2: Cho HS thực hiện động tác chạy đổi hướng.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả hai động tác chạy theo đường thẳng, chạy đổi hướng; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác chạy theo đường thẳng, chạy đổi hướng; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  {
    id: 'sgv_g1_br_b3',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 3,
    title: 'Bài 3: Động tác dẫn bóng',
    periods: 5,
    sgvPages: 'Tr. 87–91',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'động tác dẫn bóng',
      'dẫn bóng tại chỗ',
      'nhồi bóng',
      'dẫn bóng di chuyển lên trước',
      'bóng rổ bài 3'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, làm mẫu của GV để thực hiện các động tác dẫn bóng tại chỗ và dẫn bóng di chuyển lên trước.',
      'Thực hiện được các động tác dẫn bóng tại chỗ, dẫn bóng di chuyển lên trước và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Sân tập, nhà tập, phòng đa năng (hoặc sân trường).',
      'Còi, cờ, tranh ảnh, băng đĩa hình, quả bóng rổ và các dụng cụ tập luyện khác,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Đi tàu hoả',
      purpose: 'Làm nóng cơ thể, tăng cường kĩ năng vận động của tay, chân và toàn thân, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp thành hàng dọc. Em đứng sau để hai tay lên vai em đứng trước làm tàu hoả.',
      rules:
        'Em đứng đầu hàng vừa chạy vừa hô “Tàu lên dốc” hoặc “Tàu xuống dốc”. Khi nghe “Tàu lên dốc”, tất cả chạy chậm, bàn chân nhón lên, chạy bằng mũi bàn chân; khi nghe “Tàu xuống dốc”, tất cả chạy nhanh bằng gót chân. Trong khi chạy hai tay em đứng sau vẫn phải để trên vai bạn đứng trước. Em nào làm không đúng động tác phải chạy một vòng quanh cả lớp.'
    },
    movements: [
      {
        name: 'Động tác dẫn bóng tại chỗ (nhồi bóng) và dẫn bóng di chuyển lên trước',
        execution:
          'Khi dẫn bóng, hai gối gập, người hạ thấp hơi xoay về phía có bóng, mắt quan sát trên sân. Bàn tay xoè rộng, lấy khuỷu tay làm trụ, cẳng tay lên xuống, dùng các ngón tay ấn đẩy và khống chế bóng.\n- Khi dẫn bóng tại chỗ, điểm tiếp xúc của tay ở trên bóng.\n- Khi dẫn bóng di chuyển lên trước, điểm tiếp xúc của tay ở nửa sau bóng.'
      }
    ],
    introQuestions: 'GV gọi đúng tên động tác, làm mẫu 2 – 3 lần hoặc cho HS quan sát tranh SGK, phân tích điểm tiếp xúc tay với bóng và cho HS xung phong thực hiện.',
    formationSteps:
      'GV điều khiển cả lớp tập với tín hiệu còi, nhịp đếm hoặc vỗ tay, mỗi động tác 2 – 3 lần; quan sát sửa sai chung và cá biệt, nhận xét khích lệ kịp thời.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK; khi HS nắm yêu cầu cơ bản thì chia tổ (nhóm) tập luyện và tự sửa sai cho nhau, cuối tiết tổ chức thi đua.',
    practiceGame: {
      name: 'Dẫn bóng tiếp sức',
      purpose: 'Rèn luyện kĩ năng dẫn bóng, sự khéo léo và nhanh nhẹn.',
      preparation:
        '2 – 4 quả bóng rổ. Kẻ vạch xuất phát và vạch chuẩn bị cách nhau 1,5m; cách vạch xuất phát 10m vẽ 2 – 4 vòng tròn đường kính 0,5m, trong mỗi vòng tròn để một quả bóng rổ. Chia lớp thành 2 – 4 đội bằng nhau, xếp hàng dọc sau vạch xuất phát thẳng hướng vòng tròn.',
      rules:
        'Khi có hiệu lệnh, em đầu hàng mỗi đội nhanh chóng chạy lên lấy bóng, dùng tay dẫn bóng về vạch xuất phát rồi trao bóng cho em số 2. Em số 2 vừa chạy vừa dẫn bóng về phía trước, đặt bóng vào vòng tròn, sau đó chạy về vạch xuất phát đập nhẹ tay vào em số 3. Em số 3 thực hiện như em số 1... Cứ tiếp tục đến em cuối cùng của mỗi đội. Đội nào xong trước, ít phạm quy là thắng cuộc.',
      fouls:
        'Không dẫn bóng mà dùng chân đá hoặc ôm bóng chạy; người trước chưa về đến vạch xuất phát người tiếp theo đã rời vạch hoặc xuất phát khi chưa có lệnh.'
    },
    fitnessExercises: [
      'Bài tập 1: Đứng lên ngồi xuống, hai tay duỗi thẳng, vung tự nhiên theo nhịp 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Chạy tại chỗ, nâng cao đùi, đánh tay tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Tại chỗ bật nhảy chụm chân 10 lần rồi chạy nhanh 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình B). Bài 2: Cho HS thực hiện động tác dẫn bóng di chuyển lên trước. Bài 3: Chỉ cho HS biết cách vận dụng tập luyện với bóng để nâng cao sức khoẻ và phát triển chiều cao.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng cả hai động tác dẫn bóng tại chỗ, dẫn bóng di chuyển lên trước; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác dẫn bóng tại chỗ, dẫn bóng di chuyển lên trước; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác dẫn bóng nào.'
    }
  },

  {
    id: 'sgv_g1_br_b4',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bóng rổ',
    lessonNumber: 4,
    title: 'Bài 4: Động tác ném rổ hai tay trước ngực',
    periods: 5,
    sgvPages: 'Tr. 91–94',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'động tác ném rổ hai tay trước ngực',
      'ném rổ hai tay trước ngực',
      'tại chỗ ném rổ hai tay trước ngực',
      'bóng rổ bài 4'
    ],
    objectives: [
      'Biết thực hiện vệ sinh sân tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, làm mẫu của GV để thực hiện động tác ném rổ hai tay trước ngực.',
      'Thực hiện được động tác ném rổ hai tay trước ngực và vận dụng được vào trong các hoạt động tập thể.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, hình thành thói quen tập luyện TDTT.'
    ],
    preparation: [
      'Sân tập, nhà tập, phòng đa năng (hoặc sân trường).',
      'Còi, cờ, tranh ảnh, băng đĩa hình, quả bóng rổ và các dụng cụ tập luyện khác,...',
      'Trang phục thể thao, giày tập hoặc dép quai hậu; đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Tín hiệu đèn giao thông',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'GV cho HS xếp thành 2 – 4 hàng ngang; GV cầm tín hiệu đèn giao thông.',
      rules:
        'Nếu GV giơ đèn xanh thì HS chạy nhanh; đèn vàng thì HS chạy chậm; đèn đỏ thì HS dừng lại. HS có thể đổi đội hình thành hàng dọc chạy theo hình vuông hoặc hình tròn quanh GV. Em nào làm sai sẽ phải đứng lên ngồi xuống 5 lần.'
    },
    movements: [
      {
        name: 'Động tác ném rổ hai tay trước ngực',
        ttcb: 'Hai chân đứng rộng bằng vai, hai gối khuỵu, hai tay cầm bóng trước ngực, hai khuỷu tay co, ép sát hai bên sườn, mắt nhìn hướng ném.',
        execution:
          'Khi ném, hai chân đạp đất vươn người lên cao về phía trước, đồng thời đưa bóng theo một đường vòng cung nhỏ từ dưới lên trên. Khi bóng lên tới trước ngực, nhanh chóng duỗi cẳng tay đưa bóng về trước, chếch lên cao và hướng về rổ.'
      }
    ],
    introQuestions: 'GV gọi đúng tên động tác “Ném rổ hai tay trước ngực”, làm mẫu 2 – 3 lần hoặc cho HS quan sát tranh SGK, phân tích cách thực hiện và cho HS xung phong tập thử.',
    formationSteps:
      'GV điều khiển cả lớp tập với tín hiệu còi, nhịp đếm hoặc vỗ tay, tập từ 2 – 3 lần; quan sát sửa sai chung và cá biệt, nhận xét động viên kịp thời.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK; chia tổ (nhóm) tập luyện và tự sửa sai cho nhau, cuối tiết tổ chức thi đua.',
    practiceGame: {
      name: 'Chuyền bóng qua đầu',
      purpose: 'Phát triển sức nhanh, rèn luyện sự phối hợp khéo léo, nhanh nhẹn.',
      preparation:
        '2 – 4 quả bóng rổ. Chia lớp thành 2 – 4 đội có số người bằng nhau, xếp thành hàng dọc. Em đứng đầu hàng của mỗi đội cầm một quả bóng.',
      rules:
        'Khi có hiệu lệnh, em đầu hàng mỗi đội cầm bóng bằng hai tay, giơ lên cao rồi ngửa người đưa bóng cho bạn đứng ngay sau mình; cứ tiếp tục đến em cuối hàng. Em cuối hàng nhận được bóng thì chạy nhanh lên đứng vào đầu hàng, đưa bóng lên cao và hô “Xong”. Đội nào xong trước, ít phạm quy là thắng cuộc.',
      fouls: 'Chuyền bóng không lần lượt mà cách quãng; bóng rơi xuống đất.'
    },
    fitnessExercises: [
      'Bài tập 1: Đi thường 3m, sau đó chạy tăng tốc độ 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Nhảy lò cò 10m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy con thoi cự li 4 – 5m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình B). Bài 2: Cho HS thực hiện động tác ném rổ hai tay trước ngực. Bài 3: Vận dụng các động tác khởi động với bóng trước giờ học môn Bóng rổ.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác ném rổ hai tay trước ngực, biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được động tác ném rổ hai tay trước ngực, biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác ném rổ hai tay trước ngực.'
    }
  },

  // ---------- THỂ THAO TỰ CHỌN – CHỦ ĐỀ 2: MÔN BƠI (5 BÀI – 18 TIẾT) ----------
  {
    id: 'sgv_g1_boi_b1',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 1,
    title: 'Bài 1: Đi trong nước',
    periods: 3,
    sgvPages: 'Tr. 96–99',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'đi trong nước',
      'di chuyển lên trước trong nước',
      'di chuyển sang ngang trong nước',
      'bơi bài 1'
    ],
    objectives: [
      'Biết thực hiện vệ sinh nơi tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để thực hiện các động tác di chuyển trong nước.',
      'Thực hiện được động tác di chuyển lên trước, di chuyển sang ngang trong nước.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, tuân thủ quy tắc an toàn bể bơi.'
    ],
    preparation: [
      'Kiểm tra bể bơi (khoanh vùng tập luyện rõ ràng, độ sâu nước chỉ tới ngang ngực HS, có cứu hộ/phao cứu sinh).',
      'Còi, tranh ảnh, băng đĩa hình, dụng cụ tập luyện.',
      'Trang phục phù hợp, đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'Trên cạn, GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Tín hiệu đèn giao thông',
      purpose: 'Làm nóng cơ thể, tăng cường sức nhanh và khéo léo, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Trên cạn, xếp thành 2 – 4 hàng ngang; GV cầm tín hiệu đèn giao thông.',
      rules:
        'GV giơ đèn xanh HS chạy nhanh; đèn vàng chạy chậm; đèn đỏ dừng lại. Em nào làm sai đứng lên ngồi xuống 5 lần.'
    },
    movements: [
      {
        name: 'Di chuyển lên trước trong nước',
        execution:
          'Khi có hiệu lệnh, từ TTCB đứng trong nước, người hơi đổ về trước, đi thường lên trước, hai tay có thể dang rộng sang hai bên để giữ thăng bằng hoặc có thể cào nước để đi.'
      },
      {
        name: 'Di chuyển sang ngang trong nước',
        execution:
          'Khi có hiệu lệnh, từ TTCB đứng trong nước, di chuyển sang trái hoặc sang phải (theo yêu cầu của GV), hai tay có thể dang rộng sang hai bên để giữ thăng bằng.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang thực hiện động tác gì? Khi nào ta đi trong nước? Đi trong nước để làm gì? Em thích động tác nào nhất?',
    formationSteps:
      'Bước 1: GV hô hiệu lệnh cho cả lớp thực hiện động tác di chuyển lên trước, sang ngang trong nước, mỗi động tác 3 – 5 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương HS làm đúng và sửa lỗi sai.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK, luôn đảm bảo an toàn bể bơi và giám sát đủ sĩ số; cuối tiết tổ chức trình diễn, thi đua.',
    practiceGame: {
      name: 'Đánh trống nước',
      purpose: 'Phát triển sức mạnh, rèn luyện sự phối hợp khéo léo, nhanh nhẹn.',
      preparation: 'Cử một bạn làm chỉ huy hô hiệu lệnh. Chia lớp thành 2 – 4 đội, xếp thành hàng ngang trong nước.',
      rules:
        'Khi nghe hô tiếng “Tùng” thứ nhất, các em vung tay trái lên đập xuống nước tạo nên tiếng kêu. Khi nghe hô tiếng “Tùng” thứ hai, vung tay phải lên đập xuống nước. Khi nghe hô “Tùng, tùng, tùng,...” liên tiếp, vung tay trái – phải luân phiên liên tiếp đập xuống nước. Mỗi lượt chơi diễn ra trong 1 – 2 phút.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật cao tại chỗ, hai tay vung tự nhiên 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Chạy xuất phát cao 20m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Bật xa tại chỗ có vung tay 3 – 5 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình A: Di chuyển sang ngang; Hình B: Di chuyển lên trước). Bài 2: Cho HS thực hiện động tác di chuyển lên trước trong nước.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng hai động tác di chuyển lên trước và di chuyển sang ngang trong nước; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác di chuyển lên trước và di chuyển sang ngang trong nước; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  {
    id: 'sgv_g1_boi_b2',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 2,
    title: 'Bài 2: Chạy, nhảy trong nước',
    periods: 3,
    sgvPages: 'Tr. 99–102',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'chạy, nhảy trong nước',
      'chạy trong nước',
      'nhảy trong nước',
      'bơi bài 2'
    ],
    objectives: [
      'Biết thực hiện vệ sinh nơi tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để thực hiện các động tác chạy, nhảy trong nước.',
      'Thực hiện được động tác chạy, nhảy trong nước.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, tuân thủ quy tắc an toàn bể bơi.'
    ],
    preparation: [
      'Kiểm tra bể bơi.',
      'Còi, tranh ảnh, băng đĩa hình, dụng cụ tập luyện.',
      'Trang phục phù hợp, đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'Trên cạn, GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Di chuyển theo hiệu lệnh',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Tập hợp lớp thành 2 – 4 hàng ngang, chỉ huy đứng đối diện phía trước hô khẩu lệnh.',
      rules:
        'Nếu chỉ huy hô “Trước” thì các em bước lên trước một bước; hô “Sau” bước lùi sau một bước; hô “Phải” bước sang phải một bước; hô “Trái” bước sang trái một bước theo tốc độ nhanh, chậm khác nhau. Em nào làm chưa đúng phải đi một vòng quanh các bạn.'
    },
    movements: [
      {
        name: 'Chạy trong nước',
        execution:
          'Khi có hiệu lệnh, từ TTCB đứng trong nước, người hơi đổ về trước, thực hiện động tác chạy, hai tay có thể dang rộng sang hai bên để giữ thăng bằng hoặc có thể cào nước để chạy.'
      },
      {
        name: 'Nhảy trong nước',
        execution:
          'Khi có hiệu lệnh, từ TTCB đứng trong nước, người hơi đổ về trước, thực hiện động tác nhảy (nhảy bằng một chân hoặc hai chân), hai tay có thể dang rộng sang hai bên để giữ thăng bằng.'
      }
    ],
    introQuestions: 'Các bạn trong tranh đang thực hiện động tác gì? Khi nào ta chạy, nhảy trong nước? Chạy, nhảy trong nước để làm gì?',
    formationSteps:
      'Bước 1: GV hô hiệu lệnh cho cả lớp thực hiện động tác chạy, nhảy trong nước, mỗi động tác 5 – 7 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK, hỗ trợ HS tiếp thu chậm và cuối tiết tổ chức trình diễn, thi đua.',
    practiceGame: {
      name: 'Kéo lưới bắt cá',
      purpose: 'Rèn luyện kĩ năng đi, chạy, nhảy trong nước, phối hợp nhóm, sự khéo léo, nhanh nhẹn và tinh thần đoàn kết.',
      preparation: 'Chọn một phần góc bể làm sân chơi. Chia lớp thành hai đội: một đội làm cá, một đội làm lưới.',
      rules:
        'Các con cá chạy nhảy, bơi tung tăng trong khu vực giới hạn, tránh bị lưới bắt, không chạy lên bờ. Các bạn làm lưới nắm tay nhau dang rộng vòng thành nửa vòng tròn và vây bắt cá (không được bỏ tay làm đứt lưới). Con cá nào bị bắt phải nối vào làm lưới để bắt các con cá còn lại. Chơi 2 hiệp, mỗi hiệp 5 phút rồi đổi vai.'
    },
    fitnessExercises: [
      'Bài tập 1: Bật nhảy đổi chân trên bục cao 20cm liên tục 25 – 30 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 2: Chạy xuất phát cao 20m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình A: Chạy trong nước; Hình B: Nhảy trong nước). Bài 2: Cho HS thực hiện động tác chạy trong nước.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng hai động tác chạy, nhảy trong nước; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được một hoặc hai động tác chạy, nhảy trong nước; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác nào.'
    }
  },

  {
    id: 'sgv_g1_boi_b3',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 3,
    title: 'Bài 3: Lặn, nhịn thở trong nước',
    periods: 4,
    sgvPages: 'Tr. 102–105',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'lặn, nhịn thở trong nước',
      'nhịn thở trong nước có điểm tì',
      'lặn trong nước có điểm tì',
      'nhịn thở trong nước',
      'bơi bài 3'
    ],
    objectives: [
      'Biết thực hiện vệ sinh nơi tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để thực hiện các động tác lặn, nhịn thở trong nước.',
      'Thực hiện được động tác lặn, nhịn thở trong nước.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, tuân thủ quy tắc an toàn bể bơi.'
    ],
    preparation: [
      'Kiểm tra bể bơi.',
      'Còi, tranh ảnh, băng đĩa hình, dụng cụ tập luyện.',
      'Trang phục phù hợp, đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'Trên cạn, GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Chim bay, cò bay',
      purpose: 'Làm nóng cơ thể, tăng khả năng phản xạ, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Trên cạn, HS đứng thành vòng tròn, người điều khiển đứng ở giữa.',
      rules:
        'Người điều khiển hô tên vật bay được (“Chim bay”, “Cò bay”) thì làm động tác bay; hô vật không bay được thì không làm. Ai làm sai nhảy lò cò một vòng ngoài vòng tròn.'
    },
    movements: [
      {
        name: 'Nhịn thở trong nước có điểm tì',
        execution:
          'Khi có hiệu lệnh, từ TTCB đứng trong nước, bám một hoặc hai tay vào bể, hít một hơi thật sâu rồi úp mặt xuống nước, nhịn thở, sau đó ngẩng mặt lên. (Lưu ý: Nhịn thở trong nước, đếm nhẩm trong đầu từ 1 – 10 và tăng dần số đếm vào các lần tiếp theo.)'
      },
      {
        name: 'Lặn trong nước có điểm tì',
        execution:
          'Khi có hiệu lệnh, từ TTCB đứng trong nước, bám một hoặc hai tay vào thành bể, hít một hơi thật sâu rồi ngồi xuống, nhịn thở, sau đó đứng lên.'
      }
    ],
    introQuestions: 'Bạn trong tranh đang thực hiện động tác gì? Khi nào ta lặn, nhịn thở trong nước? Lặn, nhịn thở trong nước để làm gì?',
    formationSteps:
      'Bước 1: GV hô hiệu lệnh cho cả lớp thực hiện động tác lặn, nhịn thở trong nước, mỗi động tác 5 – 7 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK; động viên HS còn nhút nhát tập chậm từng bước, cuối tiết tổ chức trình diễn, thi đua.',
    practiceGame: {
      name: 'Tiếp sức chuyền bóng',
      purpose: 'Rèn luyện kĩ năng chạy trong nước, sự phối hợp khéo léo và nhanh nhẹn.',
      preparation:
        '2 – 4 quả bóng nhỏ. Cột hai chiếc phao vào bờ đánh dấu vạch xuất phát và vạch đích cách nhau khoảng 10m. Chia lớp thành 2 – 4 đội bằng nhau, xếp hàng dọc sau vạch xuất phát, em đầu hàng cầm bóng.',
      rules:
        'Khi có hiệu lệnh, em đầu hàng mỗi đội nhanh chóng chạy lên trước trong nước, đến đích vòng lại vạch xuất phát trao bóng cho em số 2 rồi đi về cuối hàng. Em số 2 thực hiện như em số 1 rồi trao bóng cho em số 3... Em cuối cùng chạy về đầu hàng giơ bóng lên cao hô “Xong”. Đội nào xong trước, ít phạm quy là thắng cuộc.'
    },
    fitnessExercises: [
      'Bài tập 1: Tại chỗ bật chụm chân và bật tách chân 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút (thực hiện dưới nước).',
      'Bài tập 2: Chạy xuất phát cao 20m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy chuyền bóng tiếp sức trong nước.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình B). Bài 2: Cho HS thực hiện động tác nhịn thở trong nước có điểm tì.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác lặn, nhịn thở trong nước có điểm tì; biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được động tác lặn, nhịn thở trong nước có điểm tì; biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác lặn, nhịn thở trong nước có điểm tì.'
    }
  },

  {
    id: 'sgv_g1_boi_b4',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 4,
    title: 'Bài 4: Tập thở có điểm tì',
    periods: 4,
    sgvPages: 'Tr. 106–108',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'tập thở có điểm tì',
      'úp mặt tập thở',
      'lặn tập thở',
      'bơi bài 4'
    ],
    objectives: [
      'Biết thực hiện vệ sinh nơi tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để thực hiện động tác tập thở có điểm tì.',
      'Thực hiện được động tác tập thở có điểm tì.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, tuân thủ quy tắc an toàn bể bơi.'
    ],
    preparation: [
      'Kiểm tra bể bơi.',
      'Còi, tranh ảnh, băng đĩa hình, dụng cụ tập luyện.',
      'Trang phục phù hợp, đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'Trên cạn, GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Đi tàu hoả',
      purpose: 'Làm nóng cơ thể, tăng cường kĩ năng vận động của tay, chân và toàn thân, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Trên cạn, xếp thành hàng dọc, em đứng sau đặt hai tay lên vai em đứng trước.',
      rules:
        'Em đầu hàng hô “Tàu lên dốc” thì cả hàng chạy chậm bằng mũi bàn chân; hô “Tàu xuống dốc” chạy nhanh bằng gót chân, tay vẫn giữ trên vai bạn trước. Em nào làm sai chạy một vòng quanh cả lớp.'
    },
    movements: [
      {
        name: 'Úp mặt tập thở',
        execution:
          'Đứng dưới nước ở độ sâu từ ngang bụng hoặc ngực, tay bám thành bể (hoặc bám vai, cầm tay người khác), hít một hơi thật sâu bằng miệng, úp mặt xuống nước rồi thở ra bằng mũi hoặc bằng miệng, sau đó ngẩng mặt lên.'
      },
      {
        name: 'Lặn tập thở',
        execution:
          'Đứng dưới nước ở độ sâu từ ngang bụng hoặc ngực, tay bám thành bể (hoặc bám vai, cầm tay người khác), hít một hơi thật sâu bằng miệng, ngồi xuống rồi thở ra bằng mũi hoặc bằng miệng, sau đó đứng lên.'
      }
    ],
    introQuestions: 'Bạn trong tranh đang thực hiện động tác gì? Khi tập thở tại sao phải bám thành bể? Tập thở để làm gì?',
    formationSteps:
      'Bước 1: GV hô hiệu lệnh cho cả lớp thực hiện động tác tập thở có điểm tì (tay bám thành bể) trong nước, mỗi động tác 10 – 15 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK; hỗ trợ HS tập chậm và kiểm soát nhịp hít vào bằng miệng – thở ra dưới nước, cuối tiết tổ chức trình diễn, thi đua.',
    practiceGame: {
      name: 'Kéo lưới bắt cá',
      purpose: 'Rèn luyện kĩ năng đi, chạy, nhảy trong nước, phối hợp nhóm, sự khéo léo, nhanh nhẹn và tinh thần đoàn kết.',
      preparation: 'Chọn một phần góc bể làm sân chơi. Chia lớp thành hai đội: một đội làm cá, một đội làm lưới.',
      rules:
        'Đội làm lưới nắm tay nhau thành nửa vòng tròn vây bắt cá trong khu vực giới hạn (không làm đứt lưới); cá bị bắt nối vào làm lưới. Chơi 2 hiệp, mỗi hiệp 5 phút rồi đổi vai.'
    },
    fitnessExercises: [
      'Bài tập 1: Tại chỗ bật chụm chân và bật tách chân 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút (thực hiện dưới nước).',
      'Bài tập 2: Chạy xuất phát cao 20m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy chuyền bóng tiếp sức trong nước.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình A). Bài 2: Cho HS thực hiện động tác tập thở có điểm tì. Bài 3: Chỉ cho HS biết cách vận dụng trong thực tiễn khi bắt đầu làm quen với nước.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác tập thở có điểm tì, biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được động tác tập thở có điểm tì, biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác tập thở có điểm tì.'
    }
  },

  {
    id: 'sgv_g1_boi_b5',
    grade: 1,
    topic: 'Thể thao tự chọn: Môn Bơi',
    lessonNumber: 5,
    title: 'Bài 5: Tập thở không có điểm tì',
    periods: 4,
    sgvPages: 'Tr. 109–111',
    source: 'official-sgv',
    pdfAssetUrl: PDF_G1,
    keywords: [
      'tập thở không có điểm tì',
      'tập thở không điểm tì',
      'bơi bài 5'
    ],
    objectives: [
      'Biết thực hiện vệ sinh nơi tập, chuẩn bị dụng cụ trong tập luyện thể dục thể thao.',
      'Biết quan sát tranh ảnh, động tác làm mẫu của GV để thực hiện động tác tập thở không có điểm tì.',
      'Thực hiện được động tác tập thở không có điểm tì.',
      'Tham gia tích cực các trò chơi vận động và bài tập phát triển thể lực; hoàn thành lượng vận động, tuân thủ quy tắc an toàn bể bơi.'
    ],
    preparation: [
      'Kẻ vẽ sân tập theo nội dung của bài học, kiểm tra bể bơi.',
      'Còi, tranh ảnh, băng đĩa hình, dụng cụ tập luyện.',
      'Trang phục phù hợp, đảm bảo vệ sinh và an toàn trong tập luyện.'
    ],
    warmupExercises: 'Trên cạn, GV cho HS thực hiện xoay các khớp giúp các em làm nóng cơ thể.',
    warmupGame: {
      name: 'Ếch nhảy',
      purpose: 'Làm nóng cơ thể, tăng cường kĩ năng vận động của tay, chân và toàn thân, tạo hứng thú để tiếp nhận nội dung sẽ học.',
      preparation: 'Trên cạn, chia lớp thành 2 – 4 hàng dọc đứng sau vạch xuất phát, cách vạch đích 4m.',
      rules:
        'Khi có hiệu lệnh, em đứng đầu mỗi hàng ngồi xổm trên hai nửa bàn chân, nhanh chóng bắt chước cách nhảy của ếch nhảy về phía vạch đích rồi quay lại nhảy về vạch xuất phát, đập nhẹ tay vào bạn tiếp theo rồi đứng lên đi thường vòng về cuối hàng. Hàng nào xong trước, ít phạm quy thắng cuộc.'
    },
    movements: [
      {
        name: 'Tập thở không có điểm tì',
        execution:
          'Đứng dưới nước ở độ sâu từ ngang bụng hoặc ngực, tay để tự nhiên hoặc chống hông, hít một hơi thật sâu bằng miệng, ngồi xuống rồi thở ra bằng mũi hoặc bằng miệng, sau đó đứng lên.'
      }
    ],
    introQuestions: 'Bạn trong tranh đang thực hiện động tác gì? Tập thở để làm gì? Em hãy thử thực hiện động tác đó.',
    formationSteps:
      'Bước 1: GV hô hiệu lệnh cho cả lớp thực hiện động tác tập thở không có điểm tì trong nước, mỗi động tác 10 – 15 lần. Bước 2: Gọi một hàng/tổ lên thực hiện, biểu dương và sửa sai.',
    practiceOrg:
      'GV cho HS luyện tập theo các hình thức gợi ý trong SGK; hỗ trợ HS tập chậm giữ thăng bằng dưới nước, cuối tiết tổ chức trình diễn, thi đua.',
    practiceGame: {
      name: 'Thổi bóng tiếp sức',
      purpose: 'Rèn luyện kĩ năng đi, chạy trong nước, sự khéo léo và nhanh nhẹn.',
      preparation:
        '2 – 4 quả bóng nhỏ (bóng nổi được trên mặt nước). Cột hai chiếc phao vào bờ đánh dấu vạch xuất phát và vạch đích cách nhau khoảng 3 – 5m. Chia lớp thành 2 – 4 đội bằng nhau, xếp hàng dọc sau vạch xuất phát, em đầu hàng cầm bóng.',
      rules:
        'Khi có hiệu lệnh, em đầu hàng mỗi đội nhanh chóng đặt bóng trên mặt nước, dùng miệng thổi bóng di chuyển lên trước, đến đích thì cầm bóng chạy về vạch xuất phát trao bóng cho em số 2 rồi đi về cuối hàng. Em số 2 thực hiện như em số 1 rồi trao bóng cho em số 3... Em cuối cùng chạy về đầu hàng giơ bóng lên cao hô “Xong”. Đội nào xong trước, ít phạm quy là thắng cuộc.'
    },
    fitnessExercises: [
      'Bài tập 1: Tại chỗ bật chụm chân và bật tách chân 10 – 15 lần, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút (thực hiện dưới nước).',
      'Bài tập 2: Chạy xuất phát cao 20m, lặp lại 2 lần; sau mỗi lần đi lại và hít thở sâu trong vòng 1 phút.',
      'Bài tập 3: Chạy chuyền bóng tiếp sức trong nước.'
    ],
    applicationGuide:
      'Hướng dẫn HS làm bài 1 trong SGK (Đáp án: Hình A). Bài 2: Cho HS thực hiện động tác tập thở không có điểm tì.',
    evaluationRubric: {
      htt: 'Thực hiện cơ bản đúng động tác tập thở không có điểm tì, biết được lỗi sai và cơ bản khắc phục được trong tập luyện.',
      ht: 'Thực hiện được động tác tập thở không có điểm tì, biết được lỗi sai trong tập luyện.',
      cht: 'Chưa thực hiện được động tác tập thở không có điểm tì.'
    }
  }
];
