/**
 * Age-Differentiated Interactive Classroom Slide Deck Builder
 * Strictly enforces level-appropriate Visual-to-Text balance ("Kênh hình / Kênh chữ"):
 * - Tiểu học (1–5): 75% Kênh hình · 25% Kênh chữ — short action cues, joyful games, big visuals
 * - THCS (6–9):     55% Kênh hình · 45% Kênh chữ — balanced technique diagrams + key steps & errors
 * - THPT (10–12):   40% Kênh hình · 60% Kênh chữ — court tactics, biomechanics, rules & analysis
 */

import { LessonRow } from '../types/gdtc';
import {
  SlideEducationLevel,
  buildEducationalVisualSvg,
  inferVisualKindFromText,
  svgToDataUri,
} from '../utils/slideVisualGenerator';

export interface SlideQuizOption {
  letter: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface SlideQuizItem {
  id: string;
  question: string;
  imageUrl: string;
  imageCaption: string;
  options: SlideQuizOption[];
  correctLetter: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface MysteryChallengeBox {
  boxNumber: number; // 1..6
  tag: string;       // e.g. "Vận động nhanh", "Thử thách kĩ thuật", "Câu hỏi luật"
  prompt: string;
  hint: string;
  points: number;
  durationSec: number;
}

export interface ClassroomSlideDeck {
  id: string;
  level: SlideEducationLevel;
  gradeLabel: string;       // e.g. "Lớp 4", "Lớp 8", "Lớp 11"
  week: number;
  periodLabel: string;      // e.g. "Tiết 17–18" or "Tiết 17"
  sportOrTopic: string;
  lessonTitle: string;
  teacherName: string;
  schoolName: string;
  dateRange: string;

  // Slide 1: Cover
  coverTagline: string;
  coverImageUrl: string;

  // Slide 2: Warm-up & Student Mission
  warmupTitle: string;
  warmupSteps: string[];    // 3–4 short student-friendly cues
  warmupDurationSec: number;
  warmupImageUrl: string;
  studentGoals: string[];   // Max 3 crisp goals ("Hôm nay chúng mình...")

  // Slide 3: Core Visual Demonstration (Kênh hình chủ đạo)
  demoTitle: string;
  demoImageUrl: string;
  demoImageCaption: string;
  demoKeyCues: string[];    // Strictly capped by level (Primary: 3 short cues, THCS: 4, THPT: 4-5)
  commonMistakeNote: string;

  // Slides 4 & 5: Interactive Clickable Quiz Mini-Game
  quizItems: SlideQuizItem[];

  // Slide 6 (+ 6 linked sub-slides): Mystery 6-Box Movement/Tactical Game
  mysteryGameTitle: string;
  mysteryGameSubtitle: string;
  mysteryBoxes: MysteryChallengeBox[];

  // Slide 13: Active Movement Game / Group Practice Rules
  activeGameTitle: string;
  activeGameImageUrl: string;
  activeGameRules: string[]; // Max 3–4 clear steps

  // Slide 14: Cool-down & Praise Wrap-up
  cooldownImageUrl: string;
  cooldownSteps: string[];
  closingMessage: string;
}

export interface BuildClassroomDeckInput {
  level: SlideEducationLevel;
  grade: number;
  week: number;
  periodLabel: string;
  sportOrTopic: string;
  lessonTitle: string;
  teacherName?: string;
  schoolName?: string;
  dateRange?: string;
  // Optional existing lesson assets (especially for Primary SGK images & formations)
  primaryRows?: LessonRow[];
  preferredDemoImageUrl?: string;
  preferredDemoCaption?: string;
  preferredGameImageUrl?: string;
  gameName?: string;
  keyPointsHint?: string[];
  commonMistakeHint?: string;
  objectivesHint?: string[];
}

function cleanShortCue(raw: string, maxChars: number): string {
  const cleaned = String(raw || '')
    .replace(/\[IMG:[^\]]+\]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/^[-•+*–—\d.)\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxChars) return cleaned;
  const cut = cleaned.slice(0, maxChars - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut}…`;
}

function extractImagesFromPrimaryRows(rows?: LessonRow[]): {
  demoImg?: { url: string; title: string };
  gameImg?: { url: string; title: string };
  warmupImg?: { url: string; title: string };
} {
  if (!rows || rows.length === 0) return {};
  let demoImg: { url: string; title: string } | undefined;
  let gameImg: { url: string; title: string } | undefined;
  let warmupImg: { url: string; title: string } | undefined;

  for (const row of rows) {
    const contentLower = (row.content || '').toLowerCase();
    const contentImgs = [
      ...(row.contentImages || []),
      ...(row.contentImgUrl ? [{ id: 'c1', url: row.contentImgUrl, title: row.contentImgTitle || '' }] : []),
    ].filter((x) => x.url);
    const hsImgs = [
      ...(row.hsImages || []),
      ...(row.hsImgUrl ? [{ id: 'h1', url: row.hsImgUrl, title: row.hsImgTitle || '' }] : []),
    ].filter((x) => x.url);

    if (/khởi động|mở đầu/.test(contentLower) && !warmupImg) {
      const picked = contentImgs[0] || hsImgs[0];
      if (picked) warmupImg = { url: picked.url, title: picked.title || 'Khởi động' };
    } else if (/trò chơi/.test(contentLower) && !gameImg) {
      const picked = contentImgs[0] || hsImgs[0];
      if (picked) gameImg = { url: picked.url, title: picked.title || 'Trò chơi vận động' };
    } else if (!demoImg && contentImgs[0]) {
      demoImg = { url: contentImgs[0].url, title: contentImgs[0].title || 'Hình minh họa động tác' };
    }
  }
  return { demoImg, gameImg, warmupImg };
}

function extractGameTitleFromRows(rows?: LessonRow[]): string {
  if (!rows) return '';
  for (const row of rows) {
    const text = row.content || '';
    const m = text.match(/trò chơi[^:\n]*[:\-–]\s*([^\n.;]+)/i);
    if (m && m[1]) return cleanShortCue(m[1], 56);
  }
  return '';
}

function buildQuizBank(
  level: SlideEducationLevel,
  sportOrTopic: string,
  lessonTitle: string,
  demoImageUrl: string,
  warmupImageUrl: string
): SlideQuizItem[] {
  const combined = `${sportOrTopic} ${lessonTitle}`.toLowerCase();

  if (level === 'primary') {
    const isCalisthenics = /động tác|thể dục|tay|chân|vươn thở|lườn|bụng|toàn thân/.test(combined);
    const isFormation = /đội hình|đội ngũ|đi đều|quay|dậm chân|hàng ngang|hàng dọc/.test(combined);
    const isPosture = /tư thế|đi|chạy|nhảy|bật|ném|thăng bằng/.test(combined);

    const q1: SlideQuizItem = isCalisthenics
      ? {
          id: 'q1',
          question: `Khi tập "${cleanShortCue(lessonTitle, 44)}", mắt các con nên nhìn hướng nào?`,
          imageUrl: demoImageUrl,
          imageCaption: 'Quan sát hình mẫu & chọn đáp án đúng',
          options: [
            { letter: 'A', text: 'Nhìn thẳng về phía trước theo nhịp hô' },
            { letter: 'B', text: 'Cúi gằm xuống mũi giày suốt cả bài' },
            { letter: 'C', text: 'Quay ngang nói chuyện với bạn bên cạnh' },
            { letter: 'D', text: 'Nhắm mắt lại khi đang vung tay' },
          ],
          correctLetter: 'A',
          explanation: 'Giữ lưng thẳng, mắt nhìn thẳng giúp cơ thể cân bằng và động tác thật đẹp!',
        }
      : isFormation
        ? {
            id: 'q1',
            question: 'Khi nghe khẩu lệnh của thầy/cô trong đội hình, các con làm gì trước tiên?',
            imageUrl: demoImageUrl,
            imageCaption: 'Quan sát sơ đồ đội hình lớp',
            options: [
              { letter: 'A', text: 'Chú ý lắng nghe dự lệnh và động lệnh' },
              { letter: 'B', text: 'Chạy tự do ra khỏi hàng ngay lập tức' },
              { letter: 'C', text: 'Ngồi xuống sân khi chưa có lệnh nghỉ' },
              { letter: 'D', text: 'Đứng sát chạm vai nhau không giữ khoảng cách' },
            ],
            correctLetter: 'A',
            explanation: 'Nghe rõ dự lệnh – động lệnh giúp cả lớp thực hiện đều, đẹp và an toàn!',
          }
        : isPosture
          ? {
              id: 'q1',
              question: 'Khi bật nhảy hoặc chạy trên sân, tiếp đất thế nào để không bị đau chân?',
              imageUrl: demoImageUrl,
              imageCaption: 'Tư thế tiếp đất an toàn',
              options: [
                { letter: 'A', text: 'Tiếp đất nhẹ bằng nửa trước bàn chân, khuỵu nhẹ gối' },
                { letter: 'B', text: 'Dậm thật mạnh bằng gót chân, khóa cứng đầu gối' },
                { letter: 'C', text: 'Nhảy nghiêng hẳn sang một bên rồi ngã xuống sân' },
                { letter: 'D', text: 'Giữ hai tay ép chặt vào đùi không đánh tay' },
              ],
              correctLetter: 'A',
              explanation: 'Tiếp đất bằng nửa trước bàn chân và hơi chùng gối giúp giảm chấn động cực tốt!',
            }
          : {
              id: 'q1',
              question: `Để tập tốt bài "${cleanShortCue(lessonTitle, 40)}", điều nào là quan trọng nhất?`,
              imageUrl: demoImageUrl,
              imageCaption: 'Hình minh họa động tác chuẩn',
              options: [
                { letter: 'A', text: 'Quan sát mẫu, giữ đúng nhịp và giãn cách an toàn' },
                { letter: 'B', text: 'Tập thật nhanh cho xong không cần đúng tư thế' },
                { letter: 'C', text: 'Không cần khởi động mà vào chơi trò chơi ngay' },
                { letter: 'D', text: 'Xô đẩy bạn phía trước để đi nhanh hơn' },
              ],
              correctLetter: 'A',
              explanation: 'Tập đúng kỹ thuật và giữ an toàn giúp cơ thể khỏe mạnh và vui vẻ hơn!',
            };

    const q2: SlideQuizItem = {
      id: 'q2',
      question: 'Vì sao trước khi tập thể dục chúng mình phải khởi động xoay các khớp?',
      imageUrl: warmupImageUrl,
      imageCaption: 'Khởi động kĩ giúp cơ thể sẵn sàng',
      options: [
        { letter: 'A', text: 'Làm nóng cơ thể, khớp dẻo dai và tránh bị đau/chấn thương' },
        { letter: 'B', text: 'Chỉ để cho vui chứ không có tác dụng gì' },
        { letter: 'C', text: 'Để chạy thật mệt trước khi vào bài học chính' },
        { letter: 'D', text: 'Để đứng yên một chỗ không cần vận động' },
      ],
      correctLetter: 'A',
      explanation: 'Khởi động 5–7 phút giúp tim đập đều, khớp linh hoạt và bảo vệ cơ thể an toàn!',
    };
    return [q1, q2];
  }

  if (level === 'thcs') {
    const isSprint = /chạy cự li|chạy nhanh|xuất phát|chạy bền|trung bình/.test(combined);
    const isJump = /nhảy xa|nhảy cao/.test(combined);
    const isBall = /bóng đá|bóng rổ|bóng chuyền|cầu lông|đá cầu/.test(combined);

    const q1: SlideQuizItem = isSprint
      ? {
          id: 'q1',
          question: 'Khi nghe khẩu lệnh "Sẵn sàng!" trong xuất phát thấp/cao, trọng tâm cơ thể đặt ở đâu?',
          imageUrl: demoImageUrl,
          imageCaption: 'Sơ đồ khu vực xuất phát & tăng tốc',
          options: [
            { letter: 'A', text: 'Dồn chủ yếu về chân trước, thân hơi ngả trước sẵn sàng đạp mạnh' },
            { letter: 'B', text: 'Ngả hẳn người ra sau gót chân sau' },
            { letter: 'C', text: 'Đứng thẳng hoàn toàn, hai tay buông xuôi' },
            { letter: 'D', text: 'Nhìn sang hai làn chạy của bạn bên cạnh' },
          ],
          correctLetter: 'A',
          explanation: 'Dồn trọng tâm về trước giúp chuyển lực đạp chân sau thành gia tốc xuất phát tối đa.',
        }
      : isJump
        ? {
            id: 'q1',
            question: 'Lỗi sai phổ biến nào làm giảm thành tích rõ rệt ở giai đoạn giậm nhảy?',
            imageUrl: demoImageUrl,
            imageCaption: 'Phân tích 4 giai đoạn bật nhảy',
            options: [
              { letter: 'A', text: 'Giảm tốc độ trước ván giậm hoặc đặt chân giậm sai vị trí' },
              { letter: 'B', text: 'Tăng dần tốc độ đều ở 3 bước chạy đà cuối' },
              { letter: 'C', text: 'Đánh tay phối hợp nhịp nhàng hướng lên trên' },
              { letter: 'D', text: 'Chùng gối linh hoạt khi tiếp đất bằng hai chân' },
            ],
            correctLetter: 'A',
            explanation: 'Giữ nhịp tốc độ ổn định ở 3 bước cuối và đạp tích cực trên ván là chìa khóa bay xa/cao.',
          }
        : isBall
          ? {
              id: 'q1',
              question: `Trong tập luyện ${sportOrTopic}, tư thế chuẩn bị cơ bản giúp phản xạ nhanh là gì?`,
              imageUrl: demoImageUrl,
              imageCaption: `Sơ đồ kĩ thuật ${sportOrTopic}`,
              options: [
                { letter: 'A', text: 'Hai chân rộng bằng vai, gối hơi khuỵu, trọng tâm thấp và linh hoạt' },
                { letter: 'B', text: 'Hai chân đứng khép sát nhau, khóa thẳng khớp gối' },
                { letter: 'C', text: 'Đặt toàn bộ trọng lượng dồn hẳn về gót chân' },
                { letter: 'D', text: 'Chỉ đứng yên một chỗ chờ bóng/cầu rơi trúng người' },
              ],
              correctLetter: 'A',
              explanation: 'Trọng tâm thấp, gối linh hoạt giúp xuất phát di chuyển mọi hướng chỉ trong tích tắc.',
            }
          : {
              id: 'q1',
              question: `Khi thực hiện "${cleanShortCue(lessonTitle, 44)}", yếu tố nào giúp động tác đạt hiệu quả nhất?`,
              imageUrl: demoImageUrl,
              imageCaption: 'Phân tích tư thế & biên độ động tác',
              options: [
                { letter: 'A', text: 'Đúng biên độ, nhịp thở đều và phối hợp đồng bộ tay – chân' },
                { letter: 'B', text: 'Nín thở hoàn toàn trong suốt quá trình thực hiện' },
                { letter: 'C', text: 'Làm vội nhanh hơn nhịp chung của cả tổ' },
                { letter: 'D', text: 'Bỏ qua bước thả lỏng sau khi tập xong' },
              ],
              correctLetter: 'A',
              explanation: 'Phối hợp nhịp thở với biên độ chuẩn giúp duy trì sức bền và hạn chế mỏi cơ sớm.',
            };

    const q2: SlideQuizItem = {
      id: 'q2',
      question: 'Trong luyện tập nhóm ở sân trường, cách sửa lỗi cho bạn nào là hiệu quả và văn minh nhất?',
      imageUrl: warmupImageUrl,
      imageCaption: 'Hoạt động nhóm & Tự đánh giá',
      options: [
        { letter: 'A', text: 'Quan sát rõ 1 điểm cần chỉnh, thị phạm nhẹ và động viên bạn tập lại' },
        { letter: 'B', text: 'Cười trêu khi bạn thực hiện chưa chính xác' },
        { letter: 'C', text: 'Không góp ý gì để cả nhóm nhanh hết giờ' },
        { letter: 'D', text: 'Tự ý thay đổi luật tập không theo hướng dẫn của giáo viên' },
      ],
      correctLetter: 'A',
      explanation: 'Góp ý cụ thể từng chi tiết nhỏ giúp đồng đội tiến bộ nhanh và xây dựng tinh thần đồng đội.',
    };

    return [q1, q2];
  }

  // THPT (Grades 10–12): Tactical, rules & biomechanics focus
  const isVolleyball = /bóng chuyền/.test(combined);
  const isBadminton = /cầu lông/.test(combined);
  const isFootball = /bóng đá/.test(combined);
  const isBasketball = /bóng rổ/.test(combined);
  const isShuttle = /đá cầu/.test(combined);

  const q1: SlideQuizItem = isVolleyball
    ? {
        id: 'q1',
        question: 'Trong tình huống phòng thủ bước 1 (đệm bóng), nguyên nhân chính khiến bóng bay lệch kiểm soát là gì?',
        imageUrl: demoImageUrl,
        imageCaption: 'Sơ đồ phối hợp 3 chạm Bóng chuyền',
        options: [
          { letter: 'A', text: 'Gập khuỷu tay khi chạm bóng và vung tay quá mạnh thay vì dùng lực chân' },
          { letter: 'B', text: 'Hạ thấp trọng tâm, duỗi thẳng cẳng tay và đón bóng bằng 1/3 cẳng tay dưới' },
          { letter: 'C', text: 'Di chuyển sớm vào vị trí đón điểm rơi trước khi chạm bóng' },
          { letter: 'D', text: 'Hướng mặt phẳng hai cẳng tay về phía vị trí chuyền hai' },
        ],
        correctLetter: 'A',
        explanation: 'Khóa thẳng khuỷu tay và đẩy lực từ khớp gối – hông giúp đường bóng bước 1 ổn định tới vị trí số 3.',
      }
    : isBadminton
      ? {
          id: 'q1',
          question: 'Theo chiến thuật đánh đơn Cầu lông, ngay sau mỗi cú đánh trả sang sân đối phương, VĐV cần làm gì?',
          imageUrl: demoImageUrl,
          imageCaption: 'Sơ đồ kiểm soát tâm sân Cầu lông',
          options: [
            { letter: 'A', text: 'Nhanh chóng di chuyển thu hồi về vị trí trung tâm (tâm sân) giữ thế chủ động' },
            { letter: 'B', text: 'Đứng nguyên tại góc cuối sân vừa đánh để chờ cầu' },
            { letter: 'C', text: 'Hạ thấp đầu vợt xuống sát mặt đất nghỉ tay' },
            { letter: 'D', text: 'Quay lưng lại lưới sau khi đánh cầu bổng' },
          ],
          correctLetter: 'A',
          explanation: 'Kiểm soát tâm sân rút ngắn khoảng cách di chuyển đến cả 4 góc sân ở pha cầu kế tiếp.',
        }
      : isFootball
        ? {
            id: 'q1',
            question: 'Trong phối hợp nhóm tam giác Bóng đá, hành động quyết định ngay sau khi chuyền bóng cho đồng đội là gì?',
            imageUrl: demoImageUrl,
            imageCaption: 'Sơ đồ phối hợp tam giác & di chuyển không bóng',
            options: [
              { letter: 'A', text: 'Di chuyển không bóng vào khoảng trống để mở góc chuyền tiếp theo' },
              { letter: 'B', text: 'Đứng yên tại chỗ quan sát đồng đội tự xử lý' },
              { letter: 'C', text: 'Chạy sát ngay cạnh người đang giữ bóng kéo theo hậu vệ' },
              { letter: 'D', text: 'Lùi hẳn về sát đường biên ngang của đội mình' },
            ],
            correctLetter: 'A',
            explanation: '"Chuyền và chạy" (Give-and-Go) tạo ưu thế quân số cục bộ và phá vỡ khối phòng ngự đối phương.',
          }
        : isBasketball
          ? {
              id: 'q1',
              question: 'Trong luật thi đấu Bóng rổ, lỗi "Chạy bước" (Traveling) xảy ra trong tình huống nào?',
              imageUrl: demoImageUrl,
              imageCaption: 'Sơ đồ tấn công & Luật Bóng rổ',
              options: [
                { letter: 'A', text: 'Cầm bóng trên tay di chuyển quá 2 bước (hoặc nhấc chân trụ khi chưa đập bóng)' },
                { letter: 'B', text: 'Dẫn bóng một tay liên tục khi tiến về rổ đối phương' },
                { letter: 'C', text: 'Dừng lại giữ nguyên một chân trụ và xoay chân còn lại' },
                { letter: 'D', text: 'Chuyền bóng hai tay trước ngực cho đồng đội ở cánh' },
              ],
              correctLetter: 'A',
              explanation: 'Giữ chắc chân trụ và thực hiện đúng nhịp 2 bước khi lên rổ tránh mất quyền kiểm soát bóng.',
            }
          : isShuttle
            ? {
                id: 'q1',
                question: 'Khi thực hiện kĩ thuật đá cầu tấn công/chuyền bằng mu bàn chân, điểm tiếp xúc cầu chuẩn nằm ở đâu?',
                imageUrl: demoImageUrl,
                imageCaption: 'Sơ đồ thi đấu Đá cầu',
                options: [
                  { letter: 'A', text: 'Mặt phẳng mu bàn chân chính diện, cổ chân khóa chắc, hướng đúng mục tiêu' },
                  { letter: 'B', text: 'Đầu các ngón chân thả lỏng hoàn toàn' },
                  { letter: 'C', text: 'Phần gót chân khi thân người ngả hẳn ra sau' },
                  { letter: 'D', text: 'Cạnh ngoài cổ chân khi đầu gối khóa cứng' },
                ],
                correctLetter: 'A',
                explanation: 'Khóa cổ chân và tiếp xúc đúng mặt phẳng mu bàn chân tạo lực ổn định và quỹ đạo cầu chuẩn xác.',
              }
            : {
                id: 'q1',
                question: 'Khi xây dựng kế hoạch tập luyện thể dục thể thao cá nhân ở lứa tuổi THPT, nguyên tắc nào cần đặt lên đầu?',
                imageUrl: demoImageUrl,
                imageCaption: 'Nguyên tắc khoa học tập luyện GDTC THPT',
                options: [
                  { letter: 'A', text: 'Tăng dần lượng vận động phù hợp thể lực, đều đặn và khởi động – hồi phục đủ' },
                  { letter: 'B', text: 'Tập cường độ tối đa ngay ngày đầu để đạt kết quả tức thì' },
                  { letter: 'C', text: 'Chỉ tập 1 lần/tháng nhưng kéo dài liên tục 4 giờ' },
                  { letter: 'D', text: 'Tập luyện khi đang sốt hoặc chấn thương chưa hồi phục' },
                ],
                correctLetter: 'A',
                explanation: 'Nguyên tắc tăng tiến, hệ thống và vừa sức giúp phát triển thể lực bền vững, không quá tải.',
              };

  const q2: SlideQuizItem = {
    id: 'q2',
    question: 'Cách nhanh nhất để tự kiểm tra cường độ vận động (phù hợp sức) ngay sau một tổ bài tập thể lực là gì?',
    imageUrl: warmupImageUrl,
    imageCaption: 'Khoa học tự theo dõi sức khỏe vận động',
    options: [
      { letter: 'A', text: 'Bắt mạch cổ tay/cổ trong 10 giây (×6) và quan sát nhịp thở – sắc mặt' },
      { letter: 'B', text: 'Cố gắng tập tiếp đến khi hoa mắt chóng mặt mới dừng' },
      { letter: 'C', text: 'Uống thật nhiều nước đá lạnh ngay lập tức khi vừa chạy xong' },
      { letter: 'D', text: 'Ngồi sụp xuống sân ngay sau khi vừa bứt tốc cường độ cao' },
    ],
    correctLetter: 'A',
    explanation: 'Đo mạch 10 giây (ngưỡng tập luyện hiệu quả thường ~130–165 lần/phút) và đi bộ thả lỏng giúp hồi phục an toàn.',
  };

  return [q1, q2];
}

function buildMysteryBoxes(
  level: SlideEducationLevel,
  sportOrTopic: string,
  lessonTitle: string
): MysteryChallengeBox[] {
  const shortLesson = cleanShortCue(lessonTitle, 40);

  if (level === 'primary') {
    return [
      {
        boxNumber: 1,
        tag: 'Vận động vui',
        prompt: 'Cả tổ đứng lên thực hiện 5 nhịp bật tách – khép chân thật đều theo tiếng vỗ tay!',
        hint: 'Tiếp đất nhẹ nhàng bằng mũi bàn chân nhé!',
        points: 10,
        durationSec: 15,
      },
      {
        boxNumber: 2,
        tag: 'Đoán nhanh',
        prompt: `Nhắc lại tên bài học hôm nay và 1 lưu ý an toàn khi tập trên sân!`,
        hint: `Gợi ý: Bài "${shortLesson}"`,
        points: 10,
        durationSec: 20,
      },
      {
        boxNumber: 3,
        tag: 'Thử thách thăng bằng',
        prompt: 'Đứng thăng bằng trên 1 chân, hai tay dang ngang giữ yên trong 8 giây!',
        hint: 'Mắt nhìn vào 1 điểm cố định phía trước để không bị nghiêng!',
        points: 15,
        durationSec: 15,
      },
      {
        boxNumber: 4,
        tag: 'Sao thị phạm',
        prompt: 'Mời 1 bạn đại diện lên làm mẫu 1 động tác đẹp nhất trong bài để cả lớp chấm điểm!',
        hint: 'Động tác dứt khoát, lưng thẳng, tươi cười!',
        points: 20,
        durationSec: 25,
      },
      {
        boxNumber: 5,
        tag: 'Hộp quà May Mắn',
        prompt: 'Tặng ngay điểm thưởng! Cả tổ cùng hô to khẩu hiệu: "KHỎE ĐỂ HỌC TỐT!"',
        hint: 'Đoàn kết là chiến thắng!',
        points: 15,
        durationSec: 10,
      },
      {
        boxNumber: 6,
        tag: 'Siêu trí nhớ',
        prompt: 'Kể tên 2 khớp trên cơ thể cần xoay kĩ khi khởi động đầu giờ!',
        hint: 'VD: Khớp cổ tay – cổ chân, khớp vai, khớp gối, khớp hông…',
        points: 10,
        durationSec: 15,
      },
    ];
  }

  if (level === 'thcs') {
    return [
      {
        boxNumber: 1,
        tag: 'Thị phạm chuẩn',
        prompt: `Đại diện đội mô phỏng tư thế chuẩn bị của "${shortLesson}" và giữ chuẩn 5 giây!`,
        hint: 'Kiểm tra vị trí bàn chân, độ khuỵu gối và hướng nhìn.',
        points: 15,
        durationSec: 20,
      },
      {
        boxNumber: 2,
        tag: 'Bắt lỗi kĩ thuật',
        prompt: `Nêu 1 lỗi sai hay gặp nhất khi tập ${sportOrTopic} và chỉ rõ cách khắc phục!`,
        hint: 'Gắn với tư thế thân người hoặc nhịp phối hợp tay – chân.',
        points: 20,
        durationSec: 25,
      },
      {
        boxNumber: 3,
        tag: 'Thể lực 15 giây',
        prompt: '2 thành viên thực hiện 10 nhịp chạy nâng cao đùi tại chỗ chuẩn kỹ thuật!',
        hint: 'Đùi nâng vuông góc thân, đánh tay nhịp nhàng theo thân.',
        points: 15,
        durationSec: 15,
      },
      {
        boxNumber: 4,
        tag: 'Trọng tài sân đấu',
        prompt: `Nêu 1 quy tắc an toàn hoặc luật thi đấu cơ bản của nội dung ${sportOrTopic}!`,
        hint: 'Chú ý vạch giới hạn, khoảng cách an toàn hoặc quy tắc tính điểm.',
        points: 15,
        durationSec: 20,
      },
      {
        boxNumber: 5,
        tag: 'Chiến thuật đồng đội',
        prompt: 'Trong thi đấu tiếp sức / phối hợp nhóm, làm sao để đội đạt thành tích cao nhất?',
        hint: 'Phân công thứ tự hợp lý, tín hiệu rõ ràng và cổ vũ đồng đội.',
        points: 15,
        durationSec: 20,
      },
      {
        boxNumber: 6,
        tag: 'Nhân đôi điểm',
        prompt: 'Cả nhóm cùng thực hiện 1 động tác giãn cơ thả lỏng đúng kỹ thuật trong 10 giây!',
        hint: 'Hít sâu bằng mũi – thở chậm bằng miệng, không giật mạnh khớp.',
        points: 20,
        durationSec: 15,
      },
    ];
  }

  // THPT (Grades 10–12)
  return [
    {
      boxNumber: 1,
      tag: 'Phân tích sinh cơ học',
      prompt: `Phân tích vai trò của góc độ khớp gối & lực bật chân trong "${shortLesson}" (${sportOrTopic})!`,
      hint: 'Lực phản hồi mặt sân truyền qua chuỗi động học chân → hông → thân trên.',
      points: 20,
      durationSec: 30,
    },
    {
      boxNumber: 2,
      tag: 'Xử lý tình huống luật',
      prompt: `Đưa ra 1 tình huống phạm luật thường gặp trong thi đấu ${sportOrTopic} và quyết định của trọng tài!`,
      hint: 'VD: chạm lưới, bước chân trụ, lỗi phát cầu/phát bóng, việt vị…',
      points: 20,
      durationSec: 25,
    },
    {
      boxNumber: 3,
      tag: 'Chiến thuật nhóm',
      prompt: `Đề xuất 1 phương án phối hợp tấn công hoặc phòng thủ 2–3 người hiệu quả trong ${sportOrTopic}!`,
      hint: 'Nêu rõ vị trí đứng, hướng chuyền/đánh và di chuyển bọc lót.',
      points: 25,
      durationSec: 30,
    },
    {
      boxNumber: 4,
      tag: 'Mô phỏng nhanh',
      prompt: 'Đại diện tổ lên thị phạm không bóng 3 nhịp chuyển đổi tư thế từ phòng thủ sang tấn công!',
      hint: 'Chú ý hạ trọng tâm và chuyển trục cơ thể dứt khoát.',
      points: 15,
      durationSec: 20,
    },
    {
      boxNumber: 5,
      tag: 'Phòng tránh chấn thương',
      prompt: `Nêu 2 nhóm cơ/khớp dễ chấn thương nhất khi chơi ${sportOrTopic} và bài khởi động chuyên môn tương ứng!`,
      hint: 'VD: Khớp cổ chân, khớp gối, khớp vai – xoay động và ép dẻo linh hoạt.',
      points: 20,
      durationSec: 25,
    },
    {
      boxNumber: 6,
      tag: 'Khoa học hồi phục',
      prompt: 'Giải thích vì sao không nên ngồi gục xuống sân ngay sau khi chạy bứt tốc hoặc thi đấu cường độ cao?',
      hint: 'Liên quan đến tuần hoàn máu tĩnh mạch về tim và đào thải axit lactic.',
      points: 20,
      durationSec: 25,
    },
  ];
}

export function buildClassroomSlideDeck(input: BuildClassroomDeckInput): ClassroomSlideDeck {
  const { level, grade, week, periodLabel, sportOrTopic, lessonTitle } = input;
  const extracted = extractImagesFromPrimaryRows(input.primaryRows);

  const mainVisualKind = inferVisualKindFromText(`${sportOrTopic} ${lessonTitle}`, level, sportOrTopic);

  const defaultDemoSvg = svgToDataUri(
    buildEducationalVisualSvg(mainVisualKind, level, cleanShortCue(lessonTitle, 54))
  );
  const defaultWarmupSvg = svgToDataUri(
    buildEducationalVisualSvg('warmup_circle', level, 'Khởi động vòng tròn · Làm nóng các khớp')
  );
  const defaultGameSvg = svgToDataUri(
    buildEducationalVisualSvg(
      level === 'primary' ? 'relay_game' : mainVisualKind,
      level,
      level === 'primary' ? 'Sơ đồ Trò chơi Vận động Thi đua' : `Sơ đồ Thực hành & Thi đấu · ${sportOrTopic}`
    )
  );
  const defaultCooldownSvg = svgToDataUri(
    buildEducationalVisualSvg('cooldown_breathe', level, 'Thả lỏng – Hồi tĩnh nhịp thở')
  );

  const demoImageUrl =
    input.preferredDemoImageUrl || extracted.demoImg?.url || defaultDemoSvg;
  const demoImageCaption =
    input.preferredDemoCaption ||
    extracted.demoImg?.title ||
    (level === 'primary'
      ? `Hình mẫu: ${cleanShortCue(lessonTitle, 46)}`
      : `Sơ đồ kĩ thuật: ${cleanShortCue(lessonTitle, 46)}`);

  const warmupImageUrl = extracted.warmupImg?.url || defaultWarmupSvg;
  const activeGameImageUrl =
    input.preferredGameImageUrl || extracted.gameImg?.url || defaultGameSvg;

  const detectedGameName =
    input.gameName ||
    extractGameTitleFromRows(input.primaryRows) ||
    (level === 'primary'
      ? 'Trò chơi tiếp sức vận động theo tổ'
      : level === 'thcs'
        ? `Thi đấu tập & Phối hợp nhóm (${sportOrTopic})`
        : `Thi đấu vận dụng chiến thuật (${sportOrTopic})`);

  // Level-calibrated Kênh chữ density!
  const studentGoals =
    input.objectivesHint && input.objectivesHint.length > 0
      ? input.objectivesHint.slice(0, 3).map((g) => cleanShortCue(g, level === 'primary' ? 58 : 78))
      : level === 'primary'
        ? [
            `Quan sát và tập đúng động tác: ${cleanShortCue(lessonTitle, 38)}`,
            'Chơi trò chơi vận động đoàn kết, an toàn',
            'Tự tin hô nhịp và vui khỏe cùng cả lớp',
          ]
        : level === 'thcs'
          ? [
              `Nắm vững kĩ thuật trọng tâm: ${cleanShortCue(lessonTitle, 48)}`,
              'Nhận diện và tự sửa lỗi sai thường gặp cùng nhóm',
              'Vận dụng hiệu quả vào trò chơi / thi đấu tập và rèn thể lực',
            ]
          : [
              `Phân tích & thực hiện chính xác kĩ – chiến thuật: ${cleanShortCue(lessonTitle, 52)}`,
              `Vận dụng linh hoạt vào tình huống thi đấu ${sportOrTopic} đúng luật`,
              'Tự kiểm soát lượng vận động, phòng tránh chấn thương và phối hợp đồng đội',
            ];

  const warmupSteps =
    level === 'primary'
      ? [
          'Chạy nhẹ 1 vòng sân theo nhịp vỗ tay',
          'Xoay khớp: Cổ → Vai → Hông → Gối → Cổ chân',
          'Bật nhảy vui khởi động (2 lần × 8 nhịp)',
        ]
      : level === 'thcs'
        ? [
            'Khởi động chung: Chạy chậm 2 vòng sân + xoay kĩ các khớp (2×8 nhịp)',
            'Khởi động chuyên môn: Chạy bước nhỏ, nâng cao đùi, gót chạm mông',
            'Ép dẻo dọc – ngang chuẩn bị biên độ vận động',
          ]
        : [
            'Khởi động chung: Tăng nhịp tim dần (chạy bền nhẹ + di chuyển đa hướng)',
            `Khởi động chuyên môn ${sportOrTopic}: Căng cơ động & cảm giác bóng/cầu`,
            'Kích hoạt thần kinh – cơ: 2 tổ bứt tốc ngắn 10m',
          ];

  const demoKeyCues =
    input.keyPointsHint && input.keyPointsHint.length > 0
      ? input.keyPointsHint
          .slice(0, level === 'primary' ? 3 : 4)
          .map((c) => cleanShortCue(c, level === 'primary' ? 48 : 82))
      : level === 'primary'
        ? [
            'Bước 1: Đứng tư thế chuẩn bị thật ngay ngắn',
            'Bước 2: Nhìn hình mẫu, phối hợp tay – chân đúng nhịp',
            'Bước 3: Mắt nhìn thẳng, giữ thăng bằng gọn đẹp',
          ]
        : level === 'thcs'
          ? [
              'Tư thế chuẩn bị: Hai chân rộng bằng vai, gối hơi chùng, trọng tâm linh hoạt',
              'Thực hiện động tác: Phối hợp đồng bộ tay – chân – thân người đúng biên độ',
              'Nhịp điệu & Hô hấp: Giữ nhịp đều, không nín thở khi dùng lực',
              'Kết thúc: Thu hồi thăng bằng, sẵn sàng lặp lại hoặc di chuyển tiếp',
            ]
          : [
              'Giai đoạn chuẩn bị: Thiết lập trọng tâm thấp, góc khớp tối ưu và quan sát sân',
              'Giai đoạn phát lực: Truyền lực tuần tự từ mặt sân → chân → hông → tay/vợt',
              'Điểm tiếp xúc & kiểm soát: Khóa góc tiếp xúc ổn định hướng đúng mục tiêu chiến thuật',
              'Thu hồi & bọc lót: Trở về vị trí trung tâm ngay sau pha xử lý để chủ động nhịp kế',
            ];

  const commonMistakeNote =
    input.commonMistakeHint ||
    (level === 'primary'
      ? 'Lưu ý nhỏ: Tập vừa nhịp, không cúi đầu và giữ khoảng cách 1 sải tay!'
      : level === 'thcs'
        ? 'Lỗi hay gặp: Vội tốc độ làm sai biên độ hoặc cứng vai → Sửa: tập chậm 3 nhịp đầu rồi mới tăng tốc.'
        : 'Lỗi kĩ thuật thường gặp: Cứng khớp, mất trục trọng tâm hoặc không thu hồi vị trí → Tập phân đoạn chậm trước khi vào phối hợp tốc độ cao.');

  const activeGameRules =
    level === 'primary'
      ? [
          'Chia lớp thành các đội đều nhau, xếp hàng sau vạch xuất phát',
          'Nghe tiếng còi, bạn đầu hàng xuất phát chạm mốc rồi chạy về đập tay bạn tiếp theo',
          'Đội nào hoàn thành đúng luật, nhanh nhất và cổ vũ văn minh sẽ giành Cúp Sao!',
        ]
      : level === 'thcs'
        ? [
            'Chia tổ/nhóm thi đua luân phiên theo sơ đồ sân (đảm bảo an toàn giãn cách)',
            'Áp dụng đúng kỹ thuật vừa học — mỗi lỗi phạm quy trừ 1 điểm hoặc thực hiện lại',
            'Cử trọng tài học sinh ghi điểm công bằng; tổng kết rút kinh nghiệm ngay sau lượt chơi',
          ]
        : [
            `Tổ chức thi đấu tập theo nhóm/đội hình rút gọn áp dụng đúng luật ${sportOrTopic}`,
            'Ưu tiên tính điểm thưởng cho pha phối hợp đúng kĩ – chiến thuật mục tiêu của tiết học',
            'Luân phiên vai trò: Thi đấu – Trọng tài điều khiển – Quan sát nhận xét kĩ thuật đồng đội',
          ];

  const cooldownSteps =
    level === 'primary'
      ? ['Đi chậm vòng tròn hít thở sâu (4 nhịp)', 'Rũ nhẹ hai tay, hai chân thật thoải mái', 'Vỗ tay khen thưởng cả lớp!']
      : level === 'thcs'
        ? ['Đi bộ nhẹ 1–2 phút kết hợp vươn tay hít sâu thở chậm', 'Giãn tĩnh cơ đùi trước, đùi sau, bắp chân và vai (15s/bên)', 'Tự nhận xét mức độ hoàn thành mục tiêu tiết học']
        : ['Thả lỏng tích cực đưa nhịp tim dần về < 100 lần/phút', 'Giãn cơ tĩnh nhóm cơ trọng tâm (20 giây/nhóm cơ) chống căng mỏi', 'Đánh giá chéo tổ nhóm & giao bài tập rèn thể lực tại nhà'];

  const quizItems = buildQuizBank(level, sportOrTopic, lessonTitle, demoImageUrl, warmupImageUrl);
  const mysteryBoxes = buildMysteryBoxes(level, sportOrTopic, lessonTitle);

  return {
    id: `deck_${level}_g${grade}_w${week}`,
    level,
    gradeLabel: `Lớp ${grade}`,
    week,
    periodLabel,
    sportOrTopic,
    lessonTitle: cleanShortCue(lessonTitle, 74),
    teacherName: input.teacherName || 'Giáo viên GDTC',
    schoolName: input.schoolName || 'Trường phổ thông',
    dateRange: input.dateRange || `Tuần ${week}`,
    coverTagline:
      level === 'primary'
        ? 'Giờ học Vui khỏe · Nhìn hình tập đẹp · Chơi trò chơi sôi nổi!'
        : level === 'thcs'
          ? 'Rèn kĩ thuật chuẩn · Thử thách đồng đội · Bứt phá thể lực'
          : 'Phân tích Kĩ – Chiến thuật · Chuẩn luật thi đấu · Làm chủ sân đấu',
    coverImageUrl: demoImageUrl,
    warmupTitle:
      level === 'primary'
        ? 'Cùng Khởi Động Thật Vui Nào!'
        : level === 'thcs'
          ? 'Khởi động & Mục tiêu Chinh phục'
          : 'Mục tiêu Kĩ – Chiến thuật & Khởi động Chuyên môn',
    warmupSteps,
    warmupDurationSec: level === 'primary' ? 30 : 45,
    warmupImageUrl,
    studentGoals,
    demoTitle:
      level === 'primary'
        ? 'Mắt Tinh Quan Sát – Tập Đẹp Như Hình!'
        : level === 'thcs'
          ? 'Sơ đồ Kĩ thuật & Các bước Thực hiện'
          : 'Phân tích Kĩ thuật & Sơ đồ Sân đấu',
    demoImageUrl,
    demoImageCaption,
    demoKeyCues,
    commonMistakeNote,
    quizItems,
    mysteryGameTitle:
      level === 'primary'
        ? 'Trò chơi: HỘP QUÀ VẬN ĐỘNG BÍ MẬT'
        : level === 'thcs'
          ? 'Đấu trường: 6 Ô THỬ THÁCH ĐỒNG ĐỘI'
          : 'Đối kháng: 6 Ô CHIẾN THUẬT & LUẬT THI ĐẤU',
    mysteryGameSubtitle:
      level === 'primary'
        ? 'Chọn 1 ô số may mắn — mở ra thử thách vận động cực vui cho tổ mình!'
        : level === 'thcs'
          ? 'Mỗi đội lần lượt chọn 1 ô số · Hoàn thành thử thách để ghi điểm!'
          : 'Chọn ô thử thách · Giải quyết tình huống chiến thuật, luật và sinh cơ học!',
    mysteryBoxes,
    activeGameTitle: detectedGameName,
    activeGameImageUrl,
    activeGameRules,
    cooldownImageUrl: defaultCooldownSvg,
    cooldownSteps,
    closingMessage:
      level === 'primary'
        ? 'Hôm nay cả lớp mình tập rất giỏi và đoàn kết! Tặng cả lớp 5 Ngôi Sao Vàng!'
        : level === 'thcs'
          ? 'Xuất sắc! Hẹn gặp lại cả lớp ở buổi tập kế tiếp — nhớ duy trì 15 phút vận động mỗi ngày!'
          : 'Hoàn thành tốt mục tiêu tiết học! Duy trì rèn luyện thể lực khoa học và an toàn nhé!',
  };
}
