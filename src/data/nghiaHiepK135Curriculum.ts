/**
 * DỮ LIỆU CHUẨN KẾ HOẠCH DẠY HỌC MÔN GIÁO DỤC THỂ CHẤT KHỐI 1, 3, 5
 * Trường TH & THCS Nghĩa Hiệp – Tổ GDTC – NT (Năm học 2026 – 2027)
 *
 * Nguồn đồng bộ 100% từng tuần (Tuần 1 – 35), từng tiết (Tiết 1 – 70),
 * tên chủ đề, tên bài học và nội dung tích hợp (NLS/AI theo TT 02/2025/TT-BGDĐT,
 * GDQPAN, ATGT, KNS, BVMT) từ 3 file kế hoạch chính thức:
 * - KHGD MÔN GDTC KHỐI 1 (2026 - 2027)
 * - KHGD GDTC LỚP 3 (2026 - 2027)
 * - KHGD MÔN GDTC LỚP 5 (2026 - 2027)
 */

export type NghiaHiepPeriodTuple = [
  period: number,
  topic: string,
  lessonTitle: string,
  integrationNotes: string,
  equipment: string
];

// Equipment presets
const EQ_BASIC = 'SGK, Tranh ảnh, còi, dụng cụ TL';
const EQ_VIDEO = 'SGK, Tranh ảnh, video/màn hình trình chiếu, còi, dụng cụ TL';
const EQ_OBSTACLE = 'SGK, Cọc tiêu, chướng ngại vật thấp, vạch kẻ, còi';
const EQ_OBSTACLE_VIDEO = 'SGK, Video/màn hình trình chiếu, cọc tiêu, chướng ngại vật thấp, còi';
const EQ_BALL_PASS = 'SGK, Bóng tập, tranh ảnh, còi, vạch kẻ';
const EQ_BALL_PASS_VIDEO = 'SGK, Video/màn hình trình chiếu, bóng tập, tranh ảnh, còi';
const EQ_BASKETBALL = 'SGK, Bóng rổ thiếu nhi, rổ tập, còi, cọc tiêu';
const EQ_BASKETBALL_VIDEO = 'SGK, Video/màn hình trình chiếu, bóng rổ thiếu nhi, rổ tập, còi';
const EQ_STICK = 'SGK, Gậy thể dục, tranh ảnh, còi, dụng cụ TL';
const EQ_STICK_VIDEO = 'SGK, Video/màn hình trình chiếu, gậy thể dục, tranh ảnh, còi';
const EQ_MAT = 'SGK, Nệm/thảm tập an toàn, tranh ảnh, còi';
const EQ_MAT_VIDEO = 'SGK, Video/màn hình trình chiếu, nệm/thảm tập an toàn, còi';
const EQ_CLIMB = 'SGK, Dụng cụ rèn luyện leo/trèo an toàn, thảm đệm, còi';
const EQ_CLIMB_VIDEO = 'SGK, Video/màn hình trình chiếu, dụng cụ leo/trèo an toàn, thảm đệm, còi';

// ============================================================================
// KHỐI LỚP 1 — KẾ HOẠCH DẠY HỌC MÔN GDTC LỚP 1 (2026 – 2027 · 70 TIẾT)
// ============================================================================
const K1_T0 = 'Nội dung chương trình môn học';
const K1_T1 = 'Đội hình đội ngũ';
const K1_T2 = 'Tư thế và kĩ năng vận động cơ bản';
const K1_T3 = 'Bài thể dục phát triển chung';
const K1_T4 = 'Bóng rổ';

export const NGHIA_HIEP_K1_ROWS: NghiaHiepPeriodTuple[] = [
  // Tuần 1 (Tiết 1, 2)
  [
    1,
    K1_T0,
    'GIỚI THIỆU NỘI DUNG CHƯƠNG TRÌNH MÔN HỌC',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về nội dung chương trình môn Giáo dục thể chất và các quy định an toàn từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_VIDEO
  ],
  [
    2,
    K1_T1,
    'CÁC TƯ THẾ ĐỨNG NGHIÊM, ĐỨNG NGHỈ',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế đứng, vị trí trong hàng, hướng quay, cự li và hiệu lệnh đúng/sai mà giáo viên giới thiệu.',
    EQ_VIDEO
  ],
  // Tuần 2 (Tiết 3, 4)
  [
    3,
    K1_T1,
    'ÔN CÁC TƯ THẾ ĐỨNG NGHIÊM, ĐỨNG NGHỈ (tiết 2)',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về tư thế đứng, vị trí trong hàng, hướng quay, cự li và hiệu lệnh từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_VIDEO
  ],
  [
    4,
    K1_T1,
    'ÔN CÁC TƯ THẾ ĐỨNG NGHIÊM, ĐỨNG NGHỈ (tiết 3)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  // Tuần 3 (Tiết 5, 6)
  [
    5,
    K1_T1,
    'TẬP HỢP ĐỘI HÌNH HÀNG DỌC, DÓNG HÀNG, ĐIỂM SỐ (tiết 1)',
    'Tích hợp năng lực số (1.2TC1a): Học sinh bước đầu so sánh được hai hình ảnh hoặc đoạn video về tư thế đứng, vị trí trong hàng, hướng quay, cự li và hiệu lệnh, nhận biết mẫu phù hợp hơn và nêu lí do đơn giản.',
    EQ_VIDEO
  ],
  [
    6,
    K1_T1,
    'ÔN TẬP HỢP ĐỘI HÌNH HÀNG DỌC, DÓNG HÀNG - ĐIỂM SỐ (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết xếp hàng, giữ khoảng cách, quan sát hướng di chuyển và chấp hành hiệu lệnh; liên hệ đi đúng hàng, không chen lấn khi tham gia giao thông.',
    EQ_BASIC
  ],
  // Tuần 4 (Tiết 7, 8)
  [
    7,
    K1_T1,
    'ÔN TẬP HỢP ĐỘI HÌNH HÀNG DỌC, DÓNG HÀNG, ĐIỂM SỐ (tiết 3)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế đứng, vị trí trong hàng, hướng quay, cự li và hiệu lệnh đúng/sai mà giáo viên giới thiệu.',
    EQ_VIDEO
  ],
  [
    8,
    K1_T1,
    'ÔN TẬP HỢP ĐỘI HÌNH HÀNG DỌC, DÓNG HÀNG, ĐIỂM SỐ (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết lắng nghe hiệu lệnh, chờ đến lượt, phối hợp với nhóm và nhắc bạn bằng lời lịch sự khi đội hình chưa đúng.',
    EQ_BASIC
  ],
  // Tuần 5 (Tiết 9, 10)
  [
    9,
    K1_T1,
    'TẬP HỢP ĐỘI HÌNH HÀNG NGANG, DÓNG HÀNG (tiết 1)',
    'Tích hợp năng lực số (4.3TC1a): Học sinh biết quan sát học liệu số về tư thế đứng, vị trí trong hàng, hướng quay, cự li và hiệu lệnh trong thời gian ngắn, giữ khoảng cách phù hợp với màn hình và chuyển sang vận động để bảo vệ sức khỏe.',
    EQ_VIDEO
  ],
  [
    10,
    K1_T1,
    'ÔN TẬP HỢP ĐỘI HÌNH HÀNG NGANG, DÓNG HÀNG - ĐIỂM SỐ (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 6 (Tiết 11, 12)
  [
    11,
    K1_T1,
    'TẬP HỢP ĐỘI HÌNH HÀNG NGANG, DÓNG HÀNG, ĐIỂM SỐ, DÀN HÀNG, DỒN HÀNG (tiết 3)',
    'Tích hợp năng lực số (5.2TC1a): Học sinh nhận biết tranh, sơ đồ hoặc video là công cụ số phù hợp để hỗ trợ tìm hiểu tư thế đứng, vị trí trong hàng, hướng quay, cự li và hiệu lệnh.',
    EQ_VIDEO
  ],
  [
    12,
    K1_T1,
    'ÔN TẬP HỢP ĐỘI HÌNH HÀNG NGANG, DÓNG HÀNG, ĐIỂM SỐ, DÀN HÀNG, DỒN HÀNG (tiết 4)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  // Tuần 7 (Tiết 13, 14)
  [
    13,
    K1_T1,
    'ĐỘNG TÁC QUAY TRÁI, QUAY PHẢI - TRÒ CHƠI VẬN ĐỘNG (tiết 1)',
    'Tích hợp năng lực số (2.5TC1a): Học sinh biết nhận xét lịch sự khi cùng xem hình ảnh/video luyện tập về tư thế đứng, vị trí trong hàng, hướng quay, cự li và hiệu lệnh; không chê cười, không tự ý quay/chụp hoặc chia sẻ hình ảnh của bạn.',
    EQ_VIDEO
  ],
  [
    14,
    K1_T1,
    'ÔN ĐỘNG TÁC QUAY TRÁI, QUAY PHẢI - ĐỘNG TÁC QUAY SAU (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết xếp hàng, giữ khoảng cách, quan sát hướng di chuyển và chấp hành hiệu lệnh; liên hệ đi đúng hàng, không chen lấn khi tham gia giao thông.',
    EQ_BASIC
  ],
  // Tuần 8 (Tiết 15, 16)
  [
    15,
    K1_T1,
    'ÔN TẬP ĐỘNG TÁC QUAY CÁC HƯỚNG (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết kiên trì luyện tập, chờ đến lượt, phối hợp với bạn, nhận xét lịch sự và chủ động báo khi cơ thể mệt hoặc khó chịu.',
    EQ_BASIC
  ],
  [
    16,
    K1_T2,
    'ĐỘNG TÁC CÚI ĐẦU, NGỬA ĐẦU - TRÒ CHƠI VẬN ĐỘNG (tiết 1)',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về vị trí đầu, cổ, hướng nhìn và biên độ vận động từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_VIDEO
  ],
  // Tuần 9 (Tiết 17, 18)
  [
    17,
    K1_T2,
    'ÔN CÁC ĐỘNG TÁC VẬN ĐỘNG CỦA ĐẦU, CỔ - ĐỘNG TÁC NGHIÊNG ĐẦU SANG TRÁI - SANG PHẢI, ĐỘNG TÁC QUAY ĐẦU SANG TRÁI - SANG PHẢI (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  [
    18,
    K1_T2,
    'ÔN CÁC ĐỘNG TÁC VẬN ĐỘNG CỦA ĐẦU, CỔ - ĐỘNG TÁC XOAY ĐẦU MỘT VÒNG TỪ TRÁI SANG PHẢI - TỪ PHẢI SANG TRÁI, BÀI TẬP CÁC ĐỘNG TÁC PHỐI HỢP ĐẦU VÀ CỔ (tiết 3)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp với bạn và bình tĩnh khi xử lí tình huống.',
    EQ_BASIC
  ],
  // Tuần 10 (Tiết 19, 20)
  [
    19,
    K1_T2,
    'ĐỘNG TÁC ĐƯA HAI TAY RA TRƯỚC, ĐƯA HAI TAY LÊN CAO (tiết 1)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích vị trí cánh tay, bàn tay và hướng đưa tay đúng/sai mà giáo viên giới thiệu.',
    EQ_VIDEO
  ],
  [
    20,
    K1_T2,
    'ÔN CÁC ĐỘNG TÁC VẬN ĐỘNG CỦA TAY - ĐỘNG TÁC ĐƯA HAI TAY DANG NGANG, ĐƯA HAI TAY RA SAU (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết giữ khoảng cách, di chuyển trật tự, không vui chơi ở lòng đường và chấp hành tín hiệu khi ra vào sân trường.',
    EQ_BASIC
  ],
  // Tuần 11 (Tiết 21, 22)
  [
    21,
    K1_T2,
    'BÀI TẬP PHỐI HỢP CÁC ĐỘNG TÁC CỦA TAY (tiết 3)',
    'Tích hợp năng lực số (3.1TC1a): Dưới sự hướng dẫn của giáo viên, học sinh biết sắp xếp một số hình ảnh số đơn giản theo đúng trình tự của vị trí cánh tay, bàn tay và hướng đưa tay.',
    EQ_VIDEO
  ],
  [
    22,
    K1_T2,
    'ÔN TẬP CÁC TƯ THẾ CƠ BẢN VẬN ĐỘNG CỦA TAY (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết kiên trì luyện tập, chờ đến lượt, phối hợp với bạn, nhận xét lịch sự và chủ động báo khi cơ thể mệt hoặc khó chịu.',
    EQ_BASIC
  ],
  // Tuần 12 (Tiết 23, 24)
  [
    23,
    K1_T2,
    'ĐỘNG TÁC ĐỨNG KIỄNG GÓT, ĐỨNG ĐƯA MỘT CHÂN RA TRƯỚC (tiết 1)',
    'Tích hợp năng lực số (4.1TC1a): Học sinh biết sử dụng thiết bị số an toàn khi quan sát học liệu về tư thế chân, hướng đưa chân và khả năng giữ thăng bằng: không chạm thiết bị khi tay ướt, không tự ý bấm và báo giáo viên khi cần hỗ trợ.',
    EQ_VIDEO
  ],
  [
    24,
    K1_T2,
    'ÔN TẬP TƯ THẾ CƠ BẢN VẬN ĐỘNG CỦA CHÂN - ĐỘNG TÁC ĐỨNG ĐƯA MỘT CHÂN SANG NGANG (tiết 2)',
    'Tích hợp năng lực số (1.2TC1a): Học sinh bước đầu so sánh được hai hình ảnh hoặc đoạn video về tư thế chân, hướng đưa chân và khả năng giữ thăng bằng, nhận biết mẫu phù hợp hơn và nêu lí do đơn giản.',
    EQ_VIDEO
  ],
  // Tuần 13 (Tiết 25, 26)
  [
    25,
    K1_T2,
    'ÔN TẬP TƯ THẾ CƠ BẢN VẬN ĐỘNG CỦA CHÂN - ĐỘNG TÁC ĐỨNG ĐƯA MỘT CHÂN RA SAU (tiết 3)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  [
    26,
    K1_T2,
    'ÔN TẬP TƯ THẾ CƠ BẢN VẬN ĐỘNG CỦA CHÂN - ĐỘNG TÁC ĐỨNG ĐƯA MỘT CHÂN RA SAU (tiết 4)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp với bạn và bình tĩnh khi xử lí tình huống.',
    EQ_BASIC
  ],
  // Tuần 14 (Tiết 27, 28)
  [
    27,
    K1_T2,
    'ÔN TẬP TƯ THẾ CƠ BẢN VẬN ĐỘNG CỦA CHÂN - BÀI TẬP PHỐI HỢP CÁC ĐỘNG TÁC CỦA CHÂN (tiết 5)',
    'Tích hợp năng lực số (5.1TC1a): Học sinh nhận biết được một số vấn đề đơn giản khi hình ảnh hoặc video không mở được; biết thử lại theo hướng dẫn hoặc nhờ giáo viên hỗ trợ.',
    EQ_VIDEO
  ],
  [
    28,
    K1_T2,
    'VẬN ĐỘNG PHỐI HỢP CƠ THỂ - BÀI TẬP 1 (tiết 1)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích thứ tự nhịp, sự phối hợp tay - chân và hướng vận động đúng/sai mà giáo viên giới thiệu.',
    EQ_VIDEO
  ],
  // Tuần 15 (Tiết 29, 30)
  [
    29,
    K1_T2,
    'ÔN VẬN ĐỘNG PHỐI HỢP CƠ THỂ BÀI TẬP 1 (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết quan sát trước khi di chuyển hoặc đổi hướng, giữ khoảng cách, không vượt ẩu và dừng lại khi có hiệu lệnh.',
    EQ_BASIC
  ],
  [
    30,
    K1_T2,
    'VẬN ĐỘNG PHỐI HỢP CƠ THỂ - BÀI TẬP 2 (tiết 3)',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về thứ tự nhịp, sự phối hợp tay - chân và hướng vận động từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_VIDEO
  ],
  // Tuần 16 (Tiết 31, 32)
  [
    31,
    K1_T2,
    'ÔN VẬN ĐỘNG PHỐI HỢP CƠ THỂ BÀI TẬP 2 (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết kiên trì luyện tập, chờ đến lượt, phối hợp với bạn, nhận xét lịch sự và chủ động báo khi cơ thể mệt hoặc khó chịu.',
    EQ_BASIC
  ],
  [
    32,
    K1_T2,
    'ÔN CÁC BÀI TẬP VẬN ĐỘNG PHỐI HỢP CỦA CƠ THỂ (tiết 5)',
    'Tích hợp năng lực số (5.2TC1a): Học sinh nhận biết tranh, sơ đồ hoặc video là công cụ số phù hợp để hỗ trợ tìm hiểu thứ tự nhịp, sự phối hợp tay - chân và hướng vận động.',
    EQ_VIDEO
  ],
  // Tuần 17 (Tiết 33, 34)
  [
    33,
    K1_T2,
    'ÔN CÁC BÀI TẬP VẬN ĐỘNG PHỐI HỢP CỦA CƠ THỂ (tiết 6)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  [
    34,
    K1_T2,
    'ÔN TẬP HỌC KỲ I',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh thực hiện nhiệm vụ nghiêm túc, trung thực, chấp hành quy định và có trách nhiệm với kết quả của bản thân.',
    EQ_BASIC
  ],
  // Tuần 18 (Tiết 35, 36)
  [
    35,
    K1_T2,
    'KIỂM TRA HỌC KỲ I',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết giữ khoảng cách, di chuyển trật tự, không vui chơi ở lòng đường và chấp hành tín hiệu khi ra vào sân trường.',
    EQ_BASIC
  ],
  [
    36,
    K1_T2,
    'SƠ KẾT HỌC KỲ I',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết tự đánh giá trung thực, nhận ra điểm tiến bộ, điểm cần cố gắng và đặt mục tiêu rèn luyện phù hợp.',
    EQ_BASIC
  ],
  // Tuần 19 (Tiết 37, 38)
  [
    37,
    K1_T2,
    'BÀI TẬP PHÁT TRIỂN NĂNG LỰC PHỐI HỢP VẬN ĐỘNG CỦA CƠ THỂ (tiết 1)',
    'Tích hợp năng lực số (4.3TC1a): Học sinh biết quan sát học liệu số về thứ tự nhịp, sự phối hợp tay - chân và hướng vận động trong thời gian ngắn, giữ khoảng cách phù hợp với màn hình và chuyển sang vận động để bảo vệ sức khỏe.',
    EQ_VIDEO
  ],
  [
    38,
    K1_T2,
    'BÀI TẬP PHÁT TRIỂN NĂNG LỰC PHỐI HỢP VẬN ĐỘNG CỦA CƠ THỂ (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 20 (Tiết 39, 40)
  [
    39,
    K1_T2,
    'ÔN BÀI TẬP PHÁT TRIỂN NĂNG LỰC PHỐI HỢP VẬN ĐỘNG CỦA CƠ THỂ (tiết 3)',
    'Tích hợp năng lực số (2.5TC1a): Học sinh biết nhận xét lịch sự khi cùng xem hình ảnh/video luyện tập về thứ tự nhịp, sự phối hợp tay - chân và hướng vận động; không chê cười, không tự ý quay/chụp hoặc chia sẻ hình ảnh của bạn.',
    EQ_VIDEO
  ],
  [
    40,
    K1_T2,
    'ÔN BÀI TẬP PHÁT TRIỂN NĂNG LỰC PHỐI HỢP VẬN ĐỘNG CỦA CƠ THỂ (tiết 4)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp với bạn và bình tĩnh khi xử lí tình huống.',
    EQ_BASIC
  ],
  // Tuần 21 (Tiết 41, 42)
  [
    41,
    K1_T2,
    'ÔN BÀI TẬP PHÁT TRIỂN NĂNG LỰC PHỐI HỢP VẬN ĐỘNG CỦA CƠ THỂ (tiết 5)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế vận động, hướng thực hiện và yêu cầu an toàn đúng/sai mà giáo viên giới thiệu.',
    EQ_VIDEO
  ],
  [
    42,
    K1_T2,
    'ÔN BÀI TẬP PHÁT TRIỂN NĂNG LỰC PHỐI HỢP VẬN ĐỘNG CỦA CƠ THỂ',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết giữ khoảng cách, di chuyển trật tự, không vui chơi ở lòng đường và chấp hành tín hiệu khi ra vào sân trường.',
    EQ_BASIC
  ],
  // Tuần 22 (Tiết 43, 44)
  [
    43,
    K1_T3,
    'Bài 1: ĐỘNG TÁC VƯƠN THỞ, ĐỘNG TÁC TAY (tiết 1)',
    'Tích hợp năng lực số (3.1TC1a): Dưới sự hướng dẫn của giáo viên, học sinh biết sắp xếp một số hình ảnh số đơn giản theo đúng trình tự của thứ tự nhịp, tư thế thân người và sự phối hợp các bộ phận.',
    EQ_VIDEO
  ],
  [
    44,
    K1_T3,
    'ÔN HAI ĐỘNG TÁC CỦA BÀI THỂ DỤC (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết kiên trì luyện tập, chờ đến lượt, phối hợp với bạn, nhận xét lịch sự và chủ động báo khi cơ thể mệt hoặc khó chịu.',
    EQ_BASIC
  ],
  // Tuần 23 (Tiết 45, 46)
  [
    45,
    K1_T3,
    'ÔN CÁC ĐỘNG TÁC CỦA BÀI THỂ DỤC - HỌC ĐỘNG TÁC CHÂN, VẶN MÌNH (tiết 1)',
    'Tích hợp năng lực số (4.1TC1a): Học sinh biết sử dụng thiết bị số an toàn khi quan sát học liệu về thứ tự nhịp, tư thế thân người và sự phối hợp các bộ phận: không chạm thiết bị khi tay ướt, không tự ý bấm và báo giáo viên khi cần hỗ trợ.',
    EQ_VIDEO
  ],
  [
    46,
    K1_T3,
    'ÔN CÁC ĐỘNG TÁC CỦA BÀI THỂ DỤC HỌC ĐỘNG TÁC BỤNG (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 24 (Tiết 47, 48)
  [
    47,
    K1_T3,
    'ÔN CÁC ĐỘNG TÁC CỦA BÀI THỂ DỤC (tiết 3)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp với bạn và bình tĩnh khi xử lí tình huống.',
    EQ_BASIC
  ],
  [
    48,
    K1_T3,
    'ÔN CÁC ĐỘNG TÁC CỦA BÀI THỂ DỤC – ĐỘNG TÁC PHỐI HỢP, ĐIỀU HÒA (tiết 1)',
    'Tích hợp năng lực số (1.3TC1a): Học sinh nhận biết học liệu về thứ tự nhịp, tư thế thân người và sự phối hợp các bộ phận do giáo viên cung cấp là nguồn phù hợp với bài học; không tự mở liên kết hoặc nội dung khác.',
    EQ_VIDEO
  ],
  // Tuần 25 (Tiết 49, 50)
  [
    49,
    K1_T3,
    'ÔN CÁC ĐỘNG TÁC CỦA BÀI THỂ DỤC (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết giữ khoảng cách, di chuyển trật tự, không vui chơi ở lòng đường và chấp hành tín hiệu khi ra vào sân trường.',
    EQ_BASIC
  ],
  [
    50,
    K1_T4,
    'HAI TAY CHUYỂN BÓNG CHO NHAU, TUNG BÓNG LÊN CAO, BẮT BÓNG',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về tư thế tay, mắt nhìn, hướng bóng và khoảng cách an toàn từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_BASKETBALL_VIDEO
  ],
  // Tuần 26 (Tiết 51, 52)
  [
    51,
    K1_T4,
    'ÔN CÁC ĐỘNG TÁC LÀM QUEN VỚI BÓNG - TUNG BÓNG LÊN CAO, ĐÓN BÓNG NẢY',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  [
    52,
    K1_T4,
    'ÔN CÁC ĐỘNG TÁC LÀM QUEN VỚI BÓNG - CHUYỂN BÓNG QUA LẠI (tiết 1)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế tay, mắt nhìn, hướng bóng và khoảng cách an toàn đúng/sai mà giáo viên giới thiệu.',
    EQ_BASKETBALL_VIDEO
  ],
  // Tuần 27 (Tiết 53, 54)
  [
    53,
    K1_T4,
    'ÔN CÁC ĐỘNG TÁC LÀM QUEN VỚI BÓNG',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, sử dụng bóng đúng mục đích; kiểm đếm và xếp bóng, dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  [
    54,
    K1_T4,
    'CHẠY THEO ĐƯỜNG THẲNG - TRÒ CHƠI VẬN ĐỘNG',
    'Tích hợp năng lực số (1.2TC1a): Học sinh bước đầu so sánh được hai hình ảnh hoặc đoạn video về tư thế thân người, hướng chạy, điểm đổi hướng và khoảng cách an toàn, nhận biết mẫu phù hợp hơn và nêu lí do đơn giản.',
    EQ_BASKETBALL_VIDEO
  ],
  // Tuần 28 (Tiết 55, 56)
  [
    55,
    K1_T4,
    'ÔN CHẠY THEO ĐƯỜNG THẲNG - CHẠY ĐỔI HƯỚNG',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp với bạn và bình tĩnh khi xử lí tình huống.',
    EQ_BASKETBALL
  ],
  [
    56,
    K1_T4,
    'ÔN TẬP CÁC ĐỘNG TÁC DI CHUYỂN KHÔNG BÓNG',
    'Tích hợp năng lực số (5.2TC1a): Học sinh nhận biết tranh, sơ đồ hoặc video là công cụ số phù hợp để hỗ trợ tìm hiểu tư thế thân người, hướng chạy, điểm đổi hướng và khoảng cách an toàn.',
    EQ_BASKETBALL_VIDEO
  ],
  // Tuần 29 (Tiết 57, 58)
  [
    57,
    K1_T4,
    'ÔN TẬP CÁC ĐỘNG TÁC DI CHUYỂN KHÔNG BÓNG',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết quan sát trước khi di chuyển hoặc đổi hướng, giữ khoảng cách, không vượt ẩu và dừng lại khi có hiệu lệnh.',
    EQ_BASKETBALL
  ],
  [
    58,
    K1_T4,
    'ĐỘNG TÁC DẪN BÓNG TẠI CHỖ - TRÒ CHƠI VẬN ĐỘNG (tiết 1)',
    'Tích hợp năng lực số (4.3TC1a): Học sinh biết quan sát học liệu số về tư thế bàn tay, độ cao bóng, hướng dẫn bóng và khoảng cách an toàn trong thời gian ngắn, giữ khoảng cách phù hợp với màn hình và chuyển sang vận động để bảo vệ sức khỏe.',
    EQ_BASKETBALL_VIDEO
  ],
  // Tuần 30 (Tiết 59, 60)
  [
    59,
    K1_T4,
    'ÔN ĐỘNG TÁC DẪN BÓNG TẠI CHỖ',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  [
    60,
    K1_T4,
    'ĐỘNG TÁC DẪN BÓNG DI CHUYỂN LÊN TRƯỚC - TRÒ CHƠI VẬN ĐỘNG',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASKETBALL
  ],
  // Tuần 31 (Tiết 61, 62)
  [
    61,
    K1_T4,
    'ÔN ĐỘNG TÁC DẪN BÓNG DI CHUYỂN LÊN TRƯỚC',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp với bạn và bình tĩnh khi xử lí tình huống.',
    EQ_BASKETBALL
  ],
  [
    62,
    K1_T4,
    'ÔN TẬP CÁC ĐỘNG TÁC DẪN BÓNG',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết chơi bóng trong khu vực an toàn, quan sát xung quanh và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BASKETBALL
  ],
  // Tuần 32 (Tiết 63, 64)
  [
    63,
    K1_T4,
    'Bài 4: ĐỘNG TÁC NÉM RỔ HAI TAY TRƯỚC MẶT (tiết 1) - ĐỘNG TÁC NÉM RỔ HAI TAY TRƯỚC NGỰC',
    'Tích hợp năng lực số (2.5TC1a): Học sinh biết nhận xét lịch sự khi cùng xem hình ảnh/video luyện tập về tư thế chân, tay, mắt nhìn, hướng ném và khoảng cách an toàn; không chê cười, không tự ý quay/chụp hoặc chia sẻ hình ảnh của bạn.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    64,
    K1_T4,
    'Bài 4: ĐỘNG TÁC NÉM RỔ HAI TAY TRƯỚC MẶT (tiết 2) - ĐỘNG TÁC NÉM RỔ HAI TAY TRƯỚC NGỰC',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  // Tuần 33 (Tiết 65, 66)
  [
    65,
    K1_T4,
    'ÔN CÁC ĐỘNG TÁC NÉM RỔ HAI TAY TRƯỚC NGỰC',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế chân, tay, mắt nhìn, hướng ném và khoảng cách an toàn đúng/sai mà giáo viên giới thiệu.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    66,
    K1_T4,
    'ÔN CÁC ĐỘNG TÁC NÉM RỔ HAI TAY TRƯỚC NGỰC',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, sử dụng bóng đúng mục đích; kiểm đếm và xếp bóng, dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  // Tuần 34 (Tiết 67, 68)
  [
    67,
    K1_T4,
    'ÔN CÁC ĐỘNG TÁC NÉM RỔ HAI TAY TRƯỚC NGỰC',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp với bạn và bình tĩnh khi xử lí tình huống.',
    EQ_BASKETBALL
  ],
  [
    68,
    K1_T4,
    'ÔN TẬP HỌC KỲ II',
    'Tích hợp giáo dục an toàn giao thông: Học sinh biết giữ khoảng cách, di chuyển trật tự, không vui chơi ở lòng đường và chấp hành tín hiệu khi ra vào sân trường.',
    EQ_BASKETBALL
  ],
  // Tuần 35 (Tiết 69, 70)
  [
    69,
    K1_T4,
    'KIỂM TRA HỌC KỲ II',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết tự đánh giá trung thực, nhận ra điểm tiến bộ, điểm cần cố gắng và đặt mục tiêu rèn luyện phù hợp.',
    EQ_BASKETBALL
  ],
  [
    70,
    K1_T4,
    'TỔNG KẾT MÔN HỌC',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ]
];

// ============================================================================
// KHỐI LỚP 3 — KẾ HOẠCH GIÁO DỤC MÔN GDTC LỚP 3 (2026 – 2027 · 70 TIẾT)
// ============================================================================
const K3_T1 = 'Đội hình đội ngũ';
const K3_T2 = 'Bài thể dục phát triển chung';
const K3_T3 = 'Tư thế và kĩ năng vận động cơ bản';
const K3_T4 = 'Môn thể thao tự chọn (Bóng rổ)';

export const NGHIA_HIEP_K3_ROWS: NghiaHiepPeriodTuple[] = [
  // Tuần 1 (Tiết 1, 2)
  [
    1,
    K3_T1,
    'Bài 1: GIỚI THIỆU NỘI DUNG CHƯƠNG TRÌNH MÔN HỌC TRÒ CHƠI “NHANH LÊN BẠN ƠI”',
    'Tích hợp giáo dục kĩ năng sống: HS biết lắng nghe, phối hợp, chờ đến lượt, kiểm soát cảm xúc và giải quyết bất đồng bằng lời nói phù hợp.',
    EQ_BASIC
  ],
  [
    2,
    K3_T1,
    'Bài 1: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG DỌC THÀNH HAI BA HÀNG DỌC VÀ NGƯỢC LẠI (4 tiết) (tiết 1)',
    'Tích hợp năng lực số 1.1.CB1a: HS xác định được nội dung cần quan sát trong tranh/video về biến đổi đội hình từ một hàng dọc thành hai ba hàng dọc và ngược lại, nhận biết tư thế, hướng vận động hoặc điểm an toàn cần chú ý.',
    EQ_VIDEO
  ],
  // Tuần 2 (Tiết 3, 4)
  [
    3,
    K3_T1,
    'Bài 1: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG DỌC THÀNH HAI BA HÀNG DỌC VÀ NGƯỢC LẠI (tiết 2)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  [
    4,
    K3_T1,
    'Bài 1: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG DỌC THÀNH HAI BA HÀNG DỌC VÀ NGƯỢC LẠI (tiết 3)',
    'Tích hợp giáo dục an toàn giao thông: HS biết xếp hàng ngay ngắn, giữ khoảng cách, quan sát hướng di chuyển và không chen lấn; liên hệ đi đúng hàng, đúng phần đường khi tham gia giao thông.',
    EQ_BASIC
  ],
  // Tuần 3 (Tiết 5, 6)
  [
    5,
    K3_T1,
    'Bài 1: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG DỌC THÀNH HAI BA HÀNG DỌC VÀ NGƯỢC LẠI (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: HS biết lắng nghe hiệu lệnh, chờ đến lượt, phối hợp với nhóm và nhắc bạn bằng lời lịch sự khi đội hình chưa đúng.',
    EQ_BASIC
  ],
  [
    6,
    K3_T1,
    'Bài 2: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG NGANG THÀNH HAI BA HÀNG NGANG VÀ NGƯỢC LẠI (tiết 1)',
    'Tích hợp năng lực số 1.1.CB1b: HS thực hiện được thao tác đơn giản để xem học liệu số do GV cung cấp về biến đổi đội hình từ một hàng ngang thành hai ba hàng ngang và ngược lại; không tự mở nội dung khác.',
    EQ_VIDEO
  ],
  // Tuần 4 (Tiết 7, 8)
  [
    7,
    K3_T1,
    'Bài 2: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG NGANG THÀNH HAI BA HÀNG NGANG VÀ NGƯỢC LẠI (tiết 2)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  [
    8,
    K3_T1,
    'Bài 2: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG NGANG THÀNH HAI BA HÀNG NGANG VÀ NGƯỢC LẠI (tiết 3)',
    'Tích hợp giáo dục an toàn giao thông: HS biết xếp hàng ngay ngắn, giữ khoảng cách, quan sát hướng di chuyển và không chen lấn; liên hệ đi đúng hàng, đúng phần đường khi tham gia giao thông.',
    EQ_BASIC
  ],
  // Tuần 5 (Tiết 9, 10)
  [
    9,
    K3_T1,
    'Bài 2: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT HÀNG NGANG THÀNH HAI BA HÀNG NGANG VÀ NGƯỢC LẠI (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: HS biết lắng nghe hiệu lệnh, chờ đến lượt, phối hợp với nhóm và nhắc bạn bằng lời lịch sự khi đội hình chưa đúng.',
    EQ_BASIC
  ],
  [
    10,
    K3_T1,
    'Bài 3: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT VÒNG TRÒN THÀNH HAI VÒNG TRÒN VÀ NGƯỢC LẠI (3 tiết) (tiết 1)',
    'Tích hợp năng lực số 1.2.CB1a: HS đối chiếu tranh/video do GV cung cấp với động tác mẫu để nhận biết điểm đúng và điểm cần điều chỉnh khi biến đổi đội hình từ một vòng tròn thành hai vòng tròn và ngược lại.',
    EQ_VIDEO
  ],
  // Tuần 6 (Tiết 11, 12)
  [
    11,
    K3_T1,
    'Bài 3: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT VÒNG TRÒN THÀNH HAI VÒNG TRÒN VÀ NGƯỢC LẠI (tiết 2)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  [
    12,
    K3_T1,
    'Bài 3: BIẾN ĐỔI ĐỘI HÌNH TỪ MỘT VÒNG TRÒN THÀNH HAI VÒNG TRÒN VÀ NGƯỢC LẠI (tiết 3)',
    'Tích hợp giáo dục an toàn giao thông: HS biết xếp hàng ngay ngắn, giữ khoảng cách, quan sát hướng di chuyển và không chen lấn; liên hệ đi đúng hàng, đúng phần đường khi tham gia giao thông.',
    EQ_BASIC
  ],
  // Tuần 7 (Tiết 13, 14)
  [
    13,
    K3_T1,
    'Bài 4: ĐỘNG TÁC ĐI ĐỀU, ĐỨNG LẠI (6 tiết) (tiết 1)',
    'Tích hợp năng lực số 4.3.CB1a: HS biết xem học liệu số trong thời gian ngắn, giữ khoảng cách phù hợp với màn hình và chuyển sang luyện tập động tác đi đều, đứng lại để bảo vệ sức khỏe.',
    EQ_VIDEO
  ],
  [
    14,
    K3_T1,
    'Bài 4: ĐỘNG TÁC ĐI ĐỀU, ĐỨNG LẠI (tiết 2)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  // Tuần 8 (Tiết 15, 16)
  [
    15,
    K3_T1,
    'Bài 4: ĐỘNG TÁC ĐI ĐỀU, ĐỨNG LẠI (tiết 3)',
    'Tích hợp giáo dục an toàn giao thông: HS biết xếp hàng ngay ngắn, giữ khoảng cách, quan sát hướng di chuyển và không chen lấn; liên hệ đi đúng hàng, đúng phần đường khi tham gia giao thông.',
    EQ_BASIC
  ],
  [
    16,
    K3_T1,
    'Bài 4: ĐỘNG TÁC ĐI ĐỀU, ĐỨNG LẠI (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: HS biết lắng nghe hiệu lệnh, chờ đến lượt, phối hợp với nhóm và nhắc bạn bằng lời lịch sự khi đội hình chưa đúng.',
    EQ_BASIC
  ],
  // Tuần 9 (Tiết 17, 18)
  [
    17,
    K3_T1,
    'Bài 4: ĐỘNG TÁC ĐI ĐỀU, ĐỨNG LẠI (tiết 5)',
    'Tích hợp bảo vệ môi trường: HS kiểm tra và giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  [
    18,
    K3_T1,
    'Bài 4: ĐỘNG TÁC ĐI ĐỀU, ĐỨNG LẠI (tiết 6)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  // Tuần 10 (Tiết 19, 20)
  [
    19,
    K3_T2,
    'Bài 1: ĐỘNG TÁC VƯƠN THỞ, ĐỘNG TÁC TAY (2 tiết) (tiết 1)',
    'Tích hợp năng lực số 5.1.CB1a: HS nhận biết được một số vấn đề đơn giản khi tranh/video không hiển thị; biết thử lại theo hướng dẫn hoặc nhờ GV hỗ trợ.',
    EQ_VIDEO
  ],
  [
    20,
    K3_T2,
    'Bài 1: ĐỘNG TÁC VƯƠN THỞ, ĐỘNG TÁC TAY (tiết 2)',
    'Tích hợp bảo vệ môi trường: HS kiểm tra và giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 11 (Tiết 21, 22)
  [
    21,
    K3_T2,
    'Bài 2: ĐỘNG TÁC CHÂN, ĐỘNG TÁC LƯỜN, ĐỘNG TÁC BỤNG (4t) (tiết 1)',
    'Tích hợp năng lực số 5.2.CB1a: HS nhận biết tranh, sơ đồ hoặc video là công cụ số phù hợp để hỗ trợ tìm hiểu và luyện tập động tác chân, động tác lườn, động tác bụng (4t).',
    EQ_VIDEO
  ],
  [
    22,
    K3_T2,
    'Bài 2: ĐỘNG TÁC CHÂN, ĐỘNG TÁC LƯỜN, ĐỘNG TÁC BỤNG (tiết 2)',
    'Tích hợp năng lực số 2.5.CB1a: HS biết nhận xét lịch sự, tập trung vào động tác khi cùng xem hình ảnh/video luyện tập động tác chân, động tác lườn, động tác bụng của bạn.',
    EQ_VIDEO
  ],
  // Tuần 12 (Tiết 23, 24)
  [
    23,
    K3_T2,
    'Bài 2: ÔN 5 ĐỘNG TÁC VƯƠN THỞ, TAY, CHÂN, ĐỘNG TÁC LƯỜN, ĐỘNG TÁC BỤNG (tiết 3)',
    'Tích hợp năng lực số 1.1.CB1a: HS xác định được nội dung cần quan sát trong tranh/video về ôn 5 động tác vươn thở, tay, chân, động tác lườn, động tác bụng, nhận biết tư thế, hướng vận động hoặc điểm an toàn cần chú ý.',
    EQ_VIDEO
  ],
  [
    24,
    K3_T2,
    'Bài 2: ÔN 5 ĐỘNG TÁC VƯƠN THỞ, TAY, CHÂN, ĐỘNG TÁC LƯỜN, ĐỘNG TÁC BỤNG (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS kiểm tra và giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 13 (Tiết 25, 26)
  [
    25,
    K3_T2,
    'Bài 3: ĐỘNG TÁC PHỐI HỢP, ĐỘNG TÁC NHẢY, ĐỘNG TÁC ĐIỀU HÒA (4 tiết) (tiết 1)',
    'Tích hợp năng lực số 1.1.CB1b: HS thực hiện được thao tác đơn giản để xem học liệu số do GV cung cấp về động tác phối hợp, động tác nhảy, động tác điều hòa; không tự mở nội dung khác.',
    EQ_VIDEO
  ],
  [
    26,
    K3_T2,
    'Bài 3: ĐỘNG TÁC PHỐI HỢP, ĐỘNG TÁC NHẢY, ĐỘNG TÁC ĐIỀU HÒA (tiết 2)',
    'Tích hợp bảo vệ môi trường: HS kiểm tra và giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 14 (Tiết 27, 28)
  [
    27,
    K3_T2,
    'Bài 3: ĐỘNG TÁC PHỐI HỢP, ĐỘNG TÁC NHẢY, ĐỘNG TÁC ĐIỀU HÒA (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: HS biết kiên trì luyện tập, điều chỉnh nhịp thở, nhận xét bạn bằng lời tích cực và chủ động xin hỗ trợ khi gặp khó khăn.',
    EQ_BASIC
  ],
  [
    28,
    K3_T2,
    'Bài 3: ÔN 8 ĐỘNG TÁC CỦA BÀI THỂ DỤC (tiết 4)',
    'Tích hợp năng lực số 1.2.CB1a: HS đối chiếu tranh/video do GV cung cấp với động tác mẫu để nhận biết điểm đúng và điểm cần điều chỉnh khi ôn 8 động tác của bài thể dục.',
    EQ_VIDEO
  ],
  // Tuần 15 (Tiết 29, 30)
  [
    29,
    K3_T3,
    'Bài 1: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐƯỜNG THẲNG (4 tiết) (tiết 1)',
    'Tích hợp năng lực số 4.3.CB1a: HS biết xem học liệu số trong thời gian ngắn, giữ khoảng cách phù hợp với màn hình và chuyển sang luyện tập bài tập phối hợp di chuyển vượt qua chướng ngại vật trên đường thẳng để bảo vệ sức khỏe.',
    EQ_OBSTACLE_VIDEO
  ],
  [
    30,
    K3_T3,
    'Bài 1: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐƯỜNG THẲNG (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: HS biết quan sát chướng ngại vật, giảm tốc độ, giữ khoảng cách và chọn lối đi an toàn; không vượt ẩu hoặc chạy cắt hướng của bạn.',
    EQ_OBSTACLE
  ],
  // Tuần 16 (Tiết 31, 32)
  [
    31,
    K3_T3,
    'Bài 1: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐƯỜNG THẲNG (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: HS biết bình tĩnh quan sát, lựa chọn cách vượt vật cản phù hợp, chờ bạn hoàn thành và hỗ trợ bạn khi cần.',
    EQ_OBSTACLE
  ],
  [
    32,
    K3_T3,
    'Bài 1: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐƯỜNG THẲNG (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, không làm hỏng cây cỏ; thu dọn chướng ngại vật và dụng cụ đúng nơi quy định sau luyện tập.',
    EQ_OBSTACLE
  ],
  // Tuần 17 (Tiết 33, 34)
  [
    33,
    K3_T3,
    'Bài 2: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐƯỜNG GẤP KHÚC (tiết 1)',
    'Tích hợp năng lực số 5.1.CB1a: HS nhận biết được một số vấn đề đơn giản khi tranh/video không hiển thị; biết thử lại theo hướng dẫn hoặc nhờ GV hỗ trợ.',
    EQ_OBSTACLE_VIDEO
  ],
  [
    34,
    K3_T3,
    'ÔN TẬP HỌC KỲ I',
    'Tích hợp giáo dục kĩ năng sống: HS biết tự đánh giá trung thực, nhận ra điểm tiến bộ, điểm cần cố gắng và đặt mục tiêu rèn luyện phù hợp.',
    EQ_OBSTACLE
  ],
  // Tuần 18 (Tiết 35, 36)
  [
    35,
    K3_T3,
    'KIỂM TRA HỌC KỲ I',
    'Tích hợp giáo dục quốc phòng và an ninh: HS thực hiện nhiệm vụ nghiêm túc, trung thực, chấp hành yêu cầu và tự đánh giá đúng kết quả của bản thân.',
    EQ_OBSTACLE
  ],
  [
    36,
    K3_T3,
    'SƠ KẾT HỌC KỲ I',
    'Tích hợp giáo dục kĩ năng sống: HS biết tự đánh giá trung thực, nhận ra điểm tiến bộ, điểm cần cố gắng và đặt mục tiêu rèn luyện phù hợp.',
    EQ_BASIC
  ],
  // Tuần 19 (Tiết 37, 38)
  [
    37,
    K3_T3,
    'Bài 3: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐỊA HÌNH (tiết 1)',
    'Tích hợp năng lực số 5.2.CB1a: HS nhận biết tranh, sơ đồ hoặc video là công cụ số phù hợp để hỗ trợ tìm hiểu và luyện tập bài tập phối hợp di chuyển vượt qua chướng ngại vật trên địa hình.',
    EQ_OBSTACLE_VIDEO
  ],
  [
    38,
    K3_T3,
    'Bài 3: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐỊA HÌNH (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: HS biết quan sát chướng ngại vật, giảm tốc độ, giữ khoảng cách và chọn lối đi an toàn; không vượt ẩu hoặc chạy cắt hướng của bạn.',
    EQ_OBSTACLE
  ],
  // Tuần 20 (Tiết 39, 40)
  [
    39,
    K3_T3,
    'Bài 3: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐỊA HÌNH (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: HS biết bình tĩnh quan sát, lựa chọn cách vượt vật cản phù hợp, chờ bạn hoàn thành và hỗ trợ bạn khi cần.',
    EQ_OBSTACLE
  ],
  [
    40,
    K3_T3,
    'Bài 3: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐỊA HÌNH (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, không làm hỏng cây cỏ; thu dọn chướng ngại vật và dụng cụ đúng nơi quy định sau luyện tập.',
    EQ_OBSTACLE
  ],
  // Tuần 21 (Tiết 41, 42)
  [
    41,
    K3_T3,
    'Bài 3: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐỊA HÌNH (tiết 5)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp đồng đội và bình tĩnh xử lí tình huống trong tập luyện.',
    EQ_OBSTACLE
  ],
  [
    42,
    K3_T3,
    'Bài 3: BÀI TẬP PHỐI HỢP DI CHUYỂN VƯỢT QUA CHƯỚNG NGẠI VẬT TRÊN ĐỊA HÌNH (tiết 6)',
    'Tích hợp năng lực số 2.5.CB1a: HS biết nhận xét lịch sự, tập trung vào động tác khi cùng xem hình ảnh/video luyện tập bài tập phối hợp di chuyển vượt qua chướng ngại vật trên địa hình của bạn.',
    EQ_OBSTACLE_VIDEO
  ],
  // Tuần 22 (Tiết 43, 44)
  [
    43,
    K3_T3,
    'Bài 4: BÀI TẬP TẠI CHỖ TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 1)',
    'Tích hợp năng lực số 1.1.CB1a: HS xác định được nội dung cần quan sát trong tranh/video về bài tập tại chỗ tung - bắt bóng bằng hai tay, nhận biết tư thế, hướng vận động hoặc điểm an toàn cần chú ý.',
    EQ_BALL_PASS_VIDEO
  ],
  [
    44,
    K3_T3,
    'Bài 4: BÀI TẬP TẠI CHỖ TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: HS biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BALL_PASS
  ],
  // Tuần 23 (Tiết 45, 46)
  [
    45,
    K3_T3,
    'Bài 4: BÀI TẬP TẠI CHỖ TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 3)',
    'Tích hợp giáo dục an toàn giao thông: HS biết chơi bóng trong khu vực an toàn, quan sát xung quanh và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BALL_PASS
  ],
  [
    46,
    K3_T3,
    'Bài 4: BÀI TẬP TẠI CHỖ TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, sử dụng bóng và dụng cụ đúng mục đích; thu gom rác, kiểm đếm và xếp dụng cụ gọn gàng sau giờ học.',
    EQ_BALL_PASS
  ],
  // Tuần 24 (Tiết 47, 48)
  [
    47,
    K3_T3,
    'Bài 5: BÀI TẬP DI CHUYỂN TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 1)',
    'Tích hợp năng lực số 1.1.CB1b: HS thực hiện được thao tác đơn giản để xem học liệu số do GV cung cấp về bài tập di chuyển tung - bắt bóng bằng hai tay; không tự mở nội dung khác.',
    EQ_BALL_PASS_VIDEO
  ],
  [
    48,
    K3_T3,
    'Bài 5: BÀI TẬP DI CHUYỂN TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: HS biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BALL_PASS
  ],
  // Tuần 25 (Tiết 49, 50)
  [
    49,
    K3_T3,
    'Bài 5: BÀI TẬP DI CHUYỂN TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 3)',
    'Tích hợp giáo dục an toàn giao thông: HS biết chơi bóng trong khu vực an toàn, quan sát xung quanh và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BALL_PASS
  ],
  [
    50,
    K3_T3,
    'Bài 5: BÀI TẬP DI CHUYỂN TUNG - BẮT BÓNG BẰNG HAI TAY (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, sử dụng bóng và dụng cụ đúng mục đích; thu gom rác, kiểm đếm và xếp dụng cụ gọn gàng sau giờ học.',
    EQ_BALL_PASS
  ],
  // Tuần 26 (Tiết 51, 52)
  [
    51,
    K3_T4,
    'Bài 1: BÀI TẬP BỔ TRỢ VỚI BÓNG (tiết 1)',
    'Tích hợp năng lực số 1.2.CB1a: HS đối chiếu tranh/video do GV cung cấp với động tác mẫu để nhận biết điểm đúng và điểm cần điều chỉnh khi bài tập bổ trợ với bóng.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    52,
    K3_T4,
    'Bài 1: BÀI TẬP BỔ TRỢ VỚI BÓNG (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: HS biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  // Tuần 27 (Tiết 53, 54)
  [
    53,
    K3_T4,
    'Bài 1: BÀI TẬP BỔ TRỢ VỚI BÓNG (tiết 3)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, sử dụng bóng và dụng cụ đúng mục đích; thu gom rác, kiểm đếm và xếp dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  [
    54,
    K3_T4,
    'Bài 1: BÀI TẬP BỔ TRỢ VỚI BÓNG (tiết 4)',
    'Tích hợp giáo dục an toàn giao thông: HS biết chơi bóng trong khu vực an toàn, quan sát xung quanh và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BASKETBALL
  ],
  // Tuần 28 (Tiết 55, 56)
  [
    55,
    K3_T4,
    'Bài 2: ĐỘNG TÁC DẪN BÓNG THEO HƯỚNG THẲNG, DẪN BÓNG ĐỔI HƯỚNG (tiết 1)',
    'Tích hợp năng lực số 4.3.CB1a: HS biết xem học liệu số trong thời gian ngắn, giữ khoảng cách phù hợp với màn hình và chuyển sang luyện tập động tác dẫn bóng theo hướng thẳng, dẫn bóng đổi hướng để bảo vệ sức khỏe.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    56,
    K3_T4,
    'Bài 2: ĐỘNG TÁC DẪN BÓNG THEO HƯỚNG THẲNG, DẪN BÓNG ĐỔI HƯỚNG (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: HS biết quan sát trước khi đổi hướng, giữ khoảng cách khi dẫn bóng và không chạy ra ngoài sân; liên hệ kĩ năng di chuyển an toàn.',
    EQ_BASKETBALL
  ],
  // Tuần 29 (Tiết 57, 58)
  [
    57,
    K3_T4,
    'Bài 2: ĐỘNG TÁC DẪN BÓNG THEO HƯỚNG THẲNG, DẪN BÓNG ĐỔI HƯỚNG (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: HS biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  [
    58,
    K3_T4,
    'Bài 2: ĐỘNG TÁC DẪN BÓNG THEO HƯỚNG THẲNG, DẪN BÓNG ĐỔI HƯỚNG (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, sử dụng bóng và dụng cụ đúng mục đích; thu gom rác, kiểm đếm và xếp dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  // Tuần 30 (Tiết 59, 60)
  [
    59,
    K3_T4,
    'Bài 3: ĐỘNG TÁC CHUYỀN BÓNG BẰNG HAI TAY TRƯỚC NGỰC (tiết 1)',
    'Tích hợp năng lực số 5.1.CB1a: HS nhận biết được một số vấn đề đơn giản khi tranh/video không hiển thị; biết thử lại theo hướng dẫn hoặc nhờ GV hỗ trợ.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    60,
    K3_T4,
    'Bài 3: ĐỘNG TÁC CHUYỀN BÓNG BẰNG HAI TAY TRƯỚC NGỰC (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: HS biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  // Tuần 31 (Tiết 61, 62)
  [
    61,
    K3_T4,
    'Bài 3: ĐỘNG TÁC CHUYỀN BÓNG BẰNG HAI TAY TRƯỚC NGỰC (tiết 3)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp đồng đội và bình tĩnh xử lí tình huống trong tập luyện.',
    EQ_BASKETBALL
  ],
  [
    62,
    K3_T4,
    'Bài 3: ĐỘNG TÁC CHUYỀN BÓNG BẰNG HAI TAY TRƯỚC NGỰC (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, sử dụng bóng và dụng cụ đúng mục đích; thu gom rác, kiểm đếm và xếp dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  // Tuần 32 (Tiết 63, 64)
  [
    63,
    K3_T4,
    'Bài 3: ĐỘNG TÁC CHUYỀN BÓNG BẰNG HAI TAY TRƯỚC NGỰC (tiết 5)',
    'Tích hợp giáo dục an toàn giao thông: HS biết chơi bóng trong khu vực an toàn, quan sát xung quanh và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BASKETBALL
  ],
  [
    64,
    K3_T4,
    'Bài 4: BÀI TẬP PHỐI HỢP DẪN BÓNG - NÉM RỔ BẰNG HAI TAY TRƯỚC NGỰC (tiết 1)',
    'Tích hợp năng lực số 5.2.CB1a: HS nhận biết tranh, sơ đồ hoặc video là công cụ số phù hợp để hỗ trợ tìm hiểu và luyện tập bài tập phối hợp dẫn bóng - ném rổ bằng hai tay trước ngực.',
    EQ_BASKETBALL_VIDEO
  ],
  // Tuần 33 (Tiết 65, 66)
  [
    65,
    K3_T4,
    'Bài 4: BÀI TẬP PHỐI HỢP DẪN BÓNG - NÉM RỔ BẰNG HAI TAY TRƯỚC NGỰC (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: HS biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  [
    66,
    K3_T4,
    'Bài 4: BÀI TẬP PHỐI HỢP DẪN BÓNG - NÉM RỔ BẰNG HAI TAY TRƯỚC NGỰC (tiết 3)',
    'Tích hợp giáo dục an toàn giao thông: HS biết quan sát trước khi đổi hướng, giữ khoảng cách khi dẫn bóng và không chạy ra ngoài sân; liên hệ kĩ năng di chuyển an toàn.',
    EQ_BASKETBALL
  ],
  // Tuần 34 (Tiết 67, 68)
  [
    67,
    K3_T4,
    'Bài 4: BÀI TẬP PHỐI HỢP DẪN BÓNG - NÉM RỔ BẰNG HAI TAY TRƯỚC NGỰC (tiết 4)',
    'Tích hợp bảo vệ môi trường: HS giữ vệ sinh sân tập, sử dụng bóng và dụng cụ đúng mục đích; thu gom rác, kiểm đếm và xếp dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  [
    68,
    K3_T4,
    'Bài 4: BÀI TẬP PHỐI HỢP DẪN BÓNG - NÉM RỔ BẰNG HAI TAY TRƯỚC NGỰC (tiết 5)',
    'Tích hợp giáo dục quốc phòng và an ninh: HS rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, phối hợp đồng đội và bình tĩnh xử lí tình huống trong tập luyện.',
    EQ_BASKETBALL
  ],
  // Tuần 35 (Tiết 69, 70)
  [
    69,
    K3_T4,
    'Ôn tập và đánh giá học kì 2 - Bài: Ôn bài tập phối hợp dẫn bóng - ném rổ bằng hai tay trước ngực',
    'Tích hợp giáo dục kĩ năng sống: HS biết tự đánh giá trung thực, nhận ra điểm tiến bộ, điểm cần cố gắng và đặt mục tiêu rèn luyện phù hợp.',
    EQ_BASKETBALL
  ],
  [
    70,
    K3_T4,
    'TỔNG KẾT MÔN HỌC',
    'Tích hợp giáo dục kĩ năng sống: HS biết tự đánh giá trung thực, nhận ra điểm tiến bộ, điểm cần cố gắng và đặt mục tiêu rèn luyện phù hợp.',
    EQ_BASIC
  ]
];

// ============================================================================
// KHỐI LỚP 5 — KẾ HOẠCH GIÁO DỤC MÔN GDTC LỚP 5 (2026 – 2027 · 70 TIẾT)
// ============================================================================
const K5_T1 = 'Đội hình đội ngũ';
const K5_T2 = 'Bài thể dục phát triển chung';
const K5_T3 = 'Tư thế và kĩ năng vận động cơ bản';
const K5_T4 = 'Môn thể thao tự chọn (Bóng rổ)';

export const NGHIA_HIEP_K5_ROWS: NghiaHiepPeriodTuple[] = [
  // Tuần 1 (Tiết 1, 2)
  [
    1,
    K5_T1,
    'Bài 1: BÀI TẬP PHỐI HỢP ĐỘI HÌNH ĐỘI NGŨ (tiết 1)',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về vị trí đứng, hướng quay hoặc di chuyển, cự li đội hình và sự thống nhất theo khẩu lệnh từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_VIDEO
  ],
  [
    2,
    K5_T1,
    'Bài 1: BÀI TẬP PHỐI HỢP ĐỘI HÌNH ĐỘI NGŨ (tiết 2)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  // Tuần 2 (Tiết 3, 4)
  [
    3,
    K5_T1,
    'Bài 1: BÀI TẬP PHỐI HỢP ĐỘI HÌNH ĐỘI NGŨ (tiết 3)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích vị trí đứng, hướng quay hoặc di chuyển, cự li đội hình và sự thống nhất theo khẩu lệnh đúng/sai mà giáo viên giới thiệu.',
    EQ_VIDEO
  ],
  [
    4,
    K5_T1,
    'Bài 1: BÀI TẬP PHỐI HỢP ĐỘI HÌNH ĐỘI NGŨ (tiết 4)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh giữ đúng hàng, đúng hướng, khoảng cách an toàn; không chen ngang, vượt bạn và liên hệ việc đi đúng phần đường, chấp hành tín hiệu giao thông.',
    EQ_BASIC
  ],
  // Tuần 3 (Tiết 5, 6)
  [
    5,
    K5_T1,
    'Bài 2: BÀI TẬP PHỐI HỢP BIẾN ĐỔI ĐỘI HÌNH (tiết 1)',
    'Tích hợp năng lực số (1.2TC1a): Học sinh bước đầu so sánh được hai hình ảnh hoặc đoạn video, nhận biết mẫu phù hợp hơn về vị trí đứng, hướng quay hoặc di chuyển, cự li đội hình và sự thống nhất theo khẩu lệnh và nêu lí do đơn giản.',
    EQ_VIDEO
  ],
  [
    6,
    K5_T1,
    'Bài 2: BÀI TẬP PHỐI HỢP BIẾN ĐỔI ĐỘI HÌNH (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết lắng nghe hiệu lệnh, chờ đến lượt, phối hợp với nhóm và nhắc bạn bằng lời lịch sự khi đội hình chưa đúng.',
    EQ_BASIC
  ],
  // Tuần 4 (Tiết 7, 8)
  [
    7,
    K5_T1,
    'Bài 2: BÀI TẬP PHỐI HỢP BIẾN ĐỔI ĐỘI HÌNH (tiết 3)',
    'Tích hợp năng lực số (4.3TC1a): Học sinh biết quan sát màn hình trong thời gian ngắn, giữ khoảng cách phù hợp, sau đó chuyển sang luyện tập bài tập phối hợp biến đổi đội hình để bảo vệ mắt và sức khỏe.',
    EQ_VIDEO
  ],
  [
    8,
    K5_T1,
    'Bài 2: BÀI TẬP PHỐI HỢP BIẾN ĐỔI ĐỘI HÌNH (tiết 4)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 5 (Tiết 9, 10)
  [
    9,
    K5_T1,
    'Bài 2: BÀI TẬP PHỐI HỢP BIẾN ĐỔI ĐỘI HÌNH (tiết 5)',
    'Tích hợp năng lực số (5.2TC1a): Học sinh lựa chọn được hình ảnh, video quay chậm hoặc phần mềm phân tích tư thế phù hợp để hỗ trợ quan sát vị trí đứng, hướng quay hoặc di chuyển, cự li đội hình và sự thống nhất theo khẩu lệnh.',
    EQ_VIDEO
  ],
  [
    10,
    K5_T1,
    'Bài 2: BÀI TẬP PHỐI HỢP BIẾN ĐỔI ĐỘI HÌNH (tiết 6)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn tác phong nhanh nhẹn, nghiêm túc, chấp hành khẩu lệnh, giữ đội hình và tinh thần đoàn kết.',
    EQ_BASIC
  ],
  // Tuần 6 (Tiết 11, 12)
  [
    11,
    K5_T1,
    'Bài 3: Bài tập phối hợp đi đều vòng các hướng (tiết 1)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích vị trí đứng, hướng quay hoặc di chuyển, cự li đội hình và sự thống nhất theo khẩu lệnh đúng/sai mà giáo viên giới thiệu.',
    EQ_VIDEO
  ],
  [
    12,
    K5_T1,
    'Bài 3: Bài tập phối hợp đi đều vòng các hướng (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh giữ đúng hàng, đúng hướng, khoảng cách an toàn; không chen ngang, vượt bạn và liên hệ việc đi đúng phần đường, chấp hành tín hiệu giao thông.',
    EQ_BASIC
  ],
  // Tuần 7 (Tiết 13, 14)
  [
    13,
    K5_T1,
    'Bài 3: Bài tập phối hợp đi đều vòng các hướng (tiết 3)',
    'Tích hợp năng lực số (2.5TC1a): Học sinh biết nhận xét lịch sự khi cùng xem ảnh/video luyện tập của bạn, chỉ nêu điểm đúng và điểm cần điều chỉnh liên quan đến vị trí đứng, hướng quay hoặc di chuyển, cự li đội hình và sự thống nhất theo khẩu lệnh.',
    EQ_VIDEO
  ],
  [
    14,
    K5_T1,
    'Bài 3: Bài tập phối hợp đi đều vòng các hướng (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết lắng nghe hiệu lệnh, chờ đến lượt, phối hợp với nhóm và nhắc bạn bằng lời lịch sự khi đội hình chưa đúng.',
    EQ_BASIC
  ],
  // Tuần 8 (Tiết 15, 16)
  [
    15,
    K5_T2,
    'Bài 1: Động tác vươn thở, động tác tay, động tác chân với gậy (tiết 1)',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về tư thế chân, tay, thân người, cách cầm gậy, biên độ và nhịp động tác từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_STICK_VIDEO
  ],
  [
    16,
    K5_T2,
    'Bài 1: Động tác vươn thở, động tác tay, động tác chân với gậy (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_STICK
  ],
  // Tuần 9 (Tiết 17, 18)
  [
    17,
    K5_T2,
    'Bài 2: Động tác bụng, động tác vặn mình, động tác toàn thân với gậy (tiết 1)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế chân, tay, thân người, cách cầm gậy, biên độ và nhịp động tác đúng/sai mà giáo viên giới thiệu.',
    EQ_STICK_VIDEO
  ],
  [
    18,
    K5_T2,
    'Bài 2: Động tác bụng, động tác vặn mình, động tác toàn thân với gậy (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_STICK
  ],
  // Tuần 10 (Tiết 19, 20)
  [
    19,
    K5_T2,
    'Bài 2: Động tác bụng, động tác vặn mình, động tác toàn thân với gậy (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết kiên trì luyện tập, điều chỉnh nhịp thở, lắng nghe góp ý và chủ động báo giáo viên khi cơ thể mệt hoặc khó chịu.',
    EQ_STICK
  ],
  [
    20,
    K5_T2,
    'Bài 3: Động tác nhảy và động tác điều hòa với gậy (tiết 1)',
    'Tích hợp năng lực số (3.1TC1a): Học sinh tạo được sản phẩm số đơn giản bằng cách lựa chọn hoặc sắp xếp 2-3 hình ảnh minh hoạ đúng trình tự động tác nhảy và động tác điều hòa với gậy theo hướng dẫn.',
    EQ_STICK_VIDEO
  ],
  // Tuần 11 (Tiết 21, 22)
  [
    21,
    K5_T2,
    'Bài 3: Động tác nhảy và động tác điều hòa với gậy (tiết 2)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, bình tĩnh xử lí tình huống và phối hợp hỗ trợ đồng đội.',
    EQ_STICK
  ],
  [
    22,
    K5_T2,
    'Hoàn thiện bài thể dục phát triển chung với gậy (tiết 1)',
    'Tích hợp năng lực số (4.1TC1a): Học sinh biết sử dụng thiết bị trình chiếu hoặc thiết bị quay chụp đúng cách, không tự ý di chuyển, chạm vào dây điện và báo giáo viên khi có bất thường.',
    EQ_STICK_VIDEO
  ],
  // Tuần 12 (Tiết 23, 24)
  [
    23,
    K5_T2,
    'Hoàn thiện bài thể dục phát triển chung với gậy (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh di chuyển trật tự, giữ khoảng cách, quan sát xung quanh và chấp hành tín hiệu khi ra vào sân tập.',
    EQ_STICK
  ],
  [
    24,
    K5_T2,
    'Ôn bài thể dục phát triển chung với gậy',
    'Tích hợp năng lực số (5.1TC1a): Học sinh nhận biết được một số trục trặc đơn giản khi hình ảnh/video không hiển thị; biết thử lại theo hướng dẫn hoặc nhờ giáo viên hỗ trợ.',
    EQ_STICK_VIDEO
  ],
  // Tuần 13 (Tiết 25, 26)
  [
    25,
    K5_T3,
    'Bài 1: Bài tập rèn luyện kĩ năng lăn (tiết 1)',
    'Tích hợp năng lực số (1.3TC1a): Học sinh sắp xếp được các hình ảnh số minh hoạ từng bước của bài tập rèn luyện kĩ năng lăn theo đúng trình tự dưới sự hướng dẫn của giáo viên.',
    EQ_MAT_VIDEO
  ],
  [
    26,
    K5_T3,
    'Bài 1: Bài tập rèn luyện kĩ năng lăn (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết bình tĩnh, tự đánh giá khả năng, chờ đến lượt, chủ động xin hỗ trợ và động viên bạn khi thực hiện chưa tốt.',
    EQ_MAT
  ],
  // Tuần 14 (Tiết 27, 28)
  [
    27,
    K5_T3,
    'Bài 1: Bài tập rèn luyện kĩ năng lăn (tiết 3)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế chuẩn bị, điểm tiếp xúc, trình tự lăn và cách bảo vệ đầu, cổ đúng/sai mà giáo viên giới thiệu.',
    EQ_MAT_VIDEO
  ],
  [
    28,
    K5_T3,
    'Bài 1: Bài tập rèn luyện kĩ năng lăn (tiết 4)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh quan sát chướng ngại, giảm tốc độ, chờ đến lượt và chọn vị trí an toàn; không vượt ẩu hoặc di chuyển cắt hướng của bạn.',
    EQ_MAT
  ],
  // Tuần 15 (Tiết 29, 30)
  [
    29,
    K5_T3,
    'Bài 1: Bài tập rèn luyện kĩ năng lăn (tiết 5)',
    'Tích hợp năng lực số (5.2TC1a): Học sinh lựa chọn được hình ảnh, video quay chậm hoặc phần mềm phân tích tư thế phù hợp để hỗ trợ quan sát tư thế chuẩn bị, điểm tiếp xúc, trình tự lăn và cách bảo vệ đầu, cổ.',
    EQ_MAT_VIDEO
  ],
  [
    30,
    K5_T3,
    'Bài 1: Bài tập rèn luyện kĩ năng lăn (tiết 6)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, bình tĩnh xử lí tình huống và phối hợp hỗ trợ đồng đội.',
    EQ_MAT
  ],
  // Tuần 16 (Tiết 31, 32)
  [
    31,
    K5_T3,
    'Bài 2: Bài tập rèn luyện kĩ năng lộn xuôi (tiết 1)',
    'Tích hợp năng lực số (2.5TC1a): Học sinh biết nhận xét lịch sự khi cùng xem ảnh/video luyện tập của bạn, chỉ nêu điểm đúng và điểm cần điều chỉnh liên quan đến vị trí chống tay, cách thu đầu, cuộn thân và kết thúc động tác an toàn.',
    EQ_MAT_VIDEO
  ],
  [
    32,
    K5_T3,
    'Bài 2: Bài tập rèn luyện kĩ năng lộn xuôi (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh khu vực tập, không làm hỏng cây cỏ; kiểm tra và thu dọn thảm, dây, dụng cụ đúng nơi quy định.',
    EQ_MAT
  ],
  // Tuần 17 (Tiết 33, 34)
  [
    33,
    K5_T3,
    'Bài 2: Bài tập rèn luyện kĩ năng lộn xuôi (tiết 3)',
    'Tích hợp năng lực số (4.3TC1a): Học sinh biết quan sát màn hình trong thời gian ngắn, giữ khoảng cách phù hợp, sau đó chuyển sang luyện tập bài tập rèn luyện kĩ năng lộn xuôi để bảo vệ mắt và sức khỏe.',
    EQ_MAT_VIDEO
  ],
  [
    34,
    K5_T3,
    'Bài 2: Bài tập rèn luyện kĩ năng lộn xuôi (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết bình tĩnh, tự đánh giá khả năng, chờ đến lượt, chủ động xin hỗ trợ và động viên bạn khi thực hiện chưa tốt.',
    EQ_MAT
  ],
  // Tuần 18 (Tiết 35, 36)
  [
    35,
    K5_T3,
    'ÔN TẬP HỌC KÌ I',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh thực hiện nhiệm vụ nghiêm túc, trung thực, chấp hành yêu cầu và có trách nhiệm với kết quả của bản thân, tập thể.',
    EQ_MAT
  ],
  [
    36,
    K5_T3,
    'SƠ KẾT HỌC KÌ I',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ],
  // Tuần 19 (Tiết 37, 38)
  [
    37,
    K5_T3,
    'Bài 2: Bài tập rèn luyện kĩ năng lộn xuôi (tiết 5)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích vị trí chống tay, cách thu đầu, cuộn thân và kết thúc động tác an toàn đúng/sai mà giáo viên giới thiệu.',
    EQ_MAT_VIDEO
  ],
  [
    38,
    K5_T3,
    'Bài 2: Bài tập rèn luyện kĩ năng lộn xuôi (tiết 6)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh quan sát chướng ngại, giảm tốc độ, chờ đến lượt và chọn vị trí an toàn; không vượt ẩu hoặc di chuyển cắt hướng của bạn.',
    EQ_MAT
  ],
  // Tuần 20 (Tiết 39, 40)
  [
    39,
    K5_T3,
    'Bài 3: Bài tập rèn luyện kĩ năng leo (tiết 1)',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về vị trí tay, chân, điểm bám, thứ tự thực hiện và khoảng cách an toàn từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_CLIMB_VIDEO
  ],
  [
    40,
    K5_T3,
    'Bài 3: Bài tập rèn luyện kĩ năng leo (tiết 2)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh quan sát chướng ngại, giảm tốc độ, chờ đến lượt và chọn vị trí an toàn; không vượt ẩu hoặc di chuyển cắt hướng của bạn.',
    EQ_CLIMB
  ],
  // Tuần 21 (Tiết 41, 42)
  [
    41,
    K5_T3,
    'Bài 3: Bài tập rèn luyện kĩ năng leo (tiết 3)',
    'Tích hợp năng lực số (3.1TC1a): Học sinh tạo được sản phẩm số đơn giản bằng cách lựa chọn hoặc sắp xếp 2-3 hình ảnh minh hoạ đúng trình tự bài tập rèn luyện kĩ năng leo theo hướng dẫn.',
    EQ_CLIMB_VIDEO
  ],
  [
    42,
    K5_T3,
    'Bài 3: Bài tập rèn luyện kĩ năng leo (tiết 4)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết bình tĩnh, tự đánh giá khả năng, chờ đến lượt, chủ động xin hỗ trợ và động viên bạn khi thực hiện chưa tốt.',
    EQ_CLIMB
  ],
  // Tuần 22 (Tiết 43, 44)
  [
    43,
    K5_T3,
    'Bài 3: Bài tập rèn luyện kĩ năng leo (tiết 5)',
    'Tích hợp năng lực số (4.1TC1a): Học sinh biết sử dụng thiết bị trình chiếu hoặc thiết bị quay chụp đúng cách, không tự ý di chuyển, chạm vào dây điện và báo giáo viên khi có bất thường.',
    EQ_CLIMB_VIDEO
  ],
  [
    44,
    K5_T3,
    'Bài 3: Bài tập rèn luyện kĩ năng leo (tiết 6)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, bình tĩnh xử lí tình huống và phối hợp hỗ trợ đồng đội.',
    EQ_CLIMB
  ],
  // Tuần 23 (Tiết 45, 46)
  [
    45,
    K5_T3,
    'Bài 4: Bài tập rèn luyện kĩ năng trèo (tiết 1)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích vị trí tay, chân, điểm bám, thứ tự thực hiện và khoảng cách an toàn đúng/sai mà giáo viên giới thiệu.',
    EQ_CLIMB_VIDEO
  ],
  [
    46,
    K5_T3,
    'Bài 4: Bài tập rèn luyện kĩ năng trèo (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh khu vực tập, không làm hỏng cây cỏ; kiểm tra và thu dọn thảm, dây, dụng cụ đúng nơi quy định.',
    EQ_CLIMB
  ],
  // Tuần 24 (Tiết 47, 48)
  [
    47,
    K5_T3,
    'Bài 4: Bài tập rèn luyện kĩ năng trèo (tiết 3)',
    'Tích hợp năng lực số (5.1TC1a): Học sinh nhận biết được một số trục trặc đơn giản khi hình ảnh/video không hiển thị; biết thử lại theo hướng dẫn hoặc nhờ giáo viên hỗ trợ.',
    EQ_CLIMB_VIDEO
  ],
  [
    48,
    K5_T3,
    'Bài 4: Bài tập rèn luyện kĩ năng trèo (tiết 4)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh quan sát chướng ngại, giảm tốc độ, chờ đến lượt và chọn vị trí an toàn; không vượt ẩu hoặc di chuyển cắt hướng của bạn.',
    EQ_CLIMB
  ],
  // Tuần 25 (Tiết 49, 50)
  [
    49,
    K5_T3,
    'Bài 4: Bài tập rèn luyện kĩ năng trèo (tiết 5)',
    'Tích hợp năng lực số (1.2TC1a): Học sinh bước đầu so sánh được hai hình ảnh hoặc đoạn video, nhận biết mẫu phù hợp hơn về vị trí tay, chân, điểm bám, thứ tự thực hiện và khoảng cách an toàn và nêu lí do đơn giản.',
    EQ_CLIMB_VIDEO
  ],
  [
    50,
    K5_T3,
    'Bài 4: Bài tập rèn luyện kĩ năng trèo (tiết 6)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết bình tĩnh, tự đánh giá khả năng, chờ đến lượt, chủ động xin hỗ trợ và động viên bạn khi thực hiện chưa tốt.',
    EQ_CLIMB
  ],
  // Tuần 26 (Tiết 51, 52)
  [
    51,
    K5_T4,
    'Bài 1: Dẫn bóng thay đổi tốc độ, dẫn bóng theo đường vòng (tiết 1)',
    'Tích hợp năng lực số (5.2TC1a): Học sinh lựa chọn được hình ảnh, video quay chậm hoặc phần mềm phân tích tư thế phù hợp để hỗ trợ quan sát tư thế thân người, vị trí bàn tay, độ cao bóng, hướng nhìn và tốc độ di chuyển.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    52,
    K5_T4,
    'Bài 1: Dẫn bóng thay đổi tốc độ, dẫn bóng theo đường vòng (tiết 2)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, sử dụng bóng đúng mục đích; kiểm đếm, thu gom và xếp bóng, dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  // Tuần 27 (Tiết 53, 54)
  [
    53,
    K5_T4,
    'Bài 1: Dẫn bóng thay đổi tốc độ, dẫn bóng theo đường vòng (tiết 3)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế thân người, vị trí bàn tay, độ cao bóng, hướng nhìn và tốc độ di chuyển đúng/sai mà giáo viên giới thiệu.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    54,
    K5_T4,
    'Bài 1: Dẫn bóng thay đổi tốc độ, dẫn bóng theo đường vòng (tiết 4)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, bình tĩnh xử lí tình huống và phối hợp hỗ trợ đồng đội.',
    EQ_BASKETBALL
  ],
  // Tuần 28 (Tiết 55, 56)
  [
    55,
    K5_T4,
    'Bài 1: Dẫn bóng thay đổi tốc độ, dẫn bóng theo đường vòng (tiết 5)',
    'Tích hợp năng lực số (2.5TC1a): Học sinh biết nhận xét lịch sự khi cùng xem ảnh/video luyện tập của bạn, chỉ nêu điểm đúng và điểm cần điều chỉnh liên quan đến tư thế thân người, vị trí bàn tay, độ cao bóng, hướng nhìn và tốc độ di chuyển.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    56,
    K5_T4,
    'Bài 1: Dẫn bóng thay đổi tốc độ, dẫn bóng theo đường vòng (tiết 6)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh chơi bóng trong khu vực quy định, quan sát trước khi đổi hướng và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BASKETBALL
  ],
  // Tuần 29 (Tiết 57, 58)
  [
    57,
    K5_T4,
    'Bài 2: Động tác chuyền, bắt bóng bằng hai tay trên cao (tiết 1)',
    'Tích hợp năng lực số (1.1TC1a): Học sinh nhận biết và khai thác được các hình ảnh, video clip về tư thế tay, hướng nhìn, đường bóng, thời điểm chuyền bắt và khoảng cách phối hợp từ nguồn dữ liệu số mà giáo viên cung cấp.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    58,
    K5_T4,
    'Bài 2: Động tác chuyền, bắt bóng bằng hai tay trên cao (tiết 2)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  // Tuần 30 (Tiết 59, 60)
  [
    59,
    K5_T4,
    'Bài 2: Động tác chuyền, bắt bóng bằng hai tay trên cao (tiết 3)',
    'Tích hợp năng lực số (6.1TC2a): Học sinh làm quen và bước đầu nhận thức được sự hỗ trợ của trí tuệ nhân tạo (AI) thông qua việc quan sát phần mềm phân tích tư thế tay, hướng nhìn, đường bóng, thời điểm chuyền bắt và khoảng cách phối hợp đúng/sai mà giáo viên giới thiệu.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    60,
    K5_T4,
    'Bài 2: Động tác chuyền, bắt bóng bằng hai tay trên cao (tiết 4)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, sử dụng bóng đúng mục đích; kiểm đếm, thu gom và xếp bóng, dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  // Tuần 31 (Tiết 61, 62)
  [
    61,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 1)',
    'Tích hợp năng lực số (4.3TC1a): Học sinh biết quan sát màn hình trong thời gian ngắn, giữ khoảng cách phù hợp, sau đó chuyển sang luyện tập động tác hai bước ném rổ bằng một tay trên vai để bảo vệ mắt và sức khỏe.',
    EQ_BASKETBALL_VIDEO
  ],
  [
    62,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 2)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, bình tĩnh xử lí tình huống và phối hợp hỗ trợ đồng đội.',
    EQ_BASKETBALL
  ],
  // Tuần 32 (Tiết 63, 64)
  [
    63,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 3)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  [
    64,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 4)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh chơi bóng trong khu vực quy định, quan sát trước khi đổi hướng và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BASKETBALL
  ],
  // Tuần 33 (Tiết 65, 66)
  [
    65,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 5)',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh rèn ý thức tổ chức kỉ luật, chấp hành hiệu lệnh, bình tĩnh xử lí tình huống và phối hợp hỗ trợ đồng đội.',
    EQ_BASKETBALL
  ],
  [
    66,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 6)',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, sử dụng bóng đúng mục đích; kiểm đếm, thu gom và xếp bóng, dụng cụ gọn gàng sau giờ học.',
    EQ_BASKETBALL
  ],
  // Tuần 34 (Tiết 67, 68)
  [
    67,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 7)',
    'Tích hợp giáo dục kĩ năng sống: Học sinh biết giao tiếp, phối hợp, chờ lượt, kiểm soát cảm xúc khi thi đua và động viên bạn khi thực hiện chưa tốt.',
    EQ_BASKETBALL
  ],
  [
    68,
    K5_T4,
    'Bài 3: Động tác hai bước ném rổ bằng một tay trên vai (tiết 8)',
    'Tích hợp giáo dục an toàn giao thông: Học sinh chơi bóng trong khu vực quy định, quan sát trước khi đổi hướng và không chạy theo bóng ra đường hoặc nơi có phương tiện.',
    EQ_BASKETBALL
  ],
  // Tuần 35 (Tiết 69, 70)
  [
    69,
    K5_T4,
    'Ôn tập và đánh giá HỌC KÌ II',
    'Tích hợp giáo dục quốc phòng và an ninh: Học sinh thực hiện nhiệm vụ nghiêm túc, trung thực, chấp hành yêu cầu và có trách nhiệm với kết quả của bản thân, tập thể.',
    EQ_BASKETBALL
  ],
  [
    70,
    K5_T4,
    'Tổng kết năm học.',
    'Tích hợp bảo vệ môi trường: Học sinh giữ vệ sinh sân tập, không xả rác; sử dụng dụng cụ tiết kiệm, đúng mục đích và thu dọn gọn gàng sau luyện tập.',
    EQ_BASIC
  ]
];
