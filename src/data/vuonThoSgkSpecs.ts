export type SgkGradeKey = 'chuan_thay' | 'lop1' | 'lop2' | 'lop3';
export type SgkHalfKey = 'beats1to4' | 'beats5to8';

export interface SgkBeatBreakdown {
  beatLabel: string;
  timeRange: string;
  spokenCount: string;
  feet: string;
  arms: string;
  headAndBreath: string;
}

export interface SgkVuonThoHalfSpec {
  label: string;
  shortLabel: string;
  beats: SgkBeatBreakdown[];
  veo3Prompt: string;
}

export interface SgkVuonThoSpec {
  gradeKey: SgkGradeKey;
  label: string;
  shortLabel: string;
  sourceNote: string;
  halves: Record<SgkHalfKey, SgkVuonThoHalfSpec>;
}

const SCENE_LOCK_PREFIX =
  'Fixed locked tripod camera, full-body front view from head to white sneakers, zero camera movement, zero zoom. Inside the exact same bright Vietnamese elementary classroom with the completely blank green chalkboard behind him (zero text on board, no subtitles, no UI overlays). The exact same Vietnamese male PE teacher in his royal blue athletic polo shirt with silver whistle, navy track pants with white side stripes, and white sneakers demonstrates the Vietnamese primary PE breathing exercise "Dong tac Vuon tho" at a slow, crisp, anatomically exact instructional pace while CLEARLY COUNTING EACH BEAT ALOUD IN VIETNAMESE synchronized with every movement (warm, clear male PE teacher voice, natural classroom acoustics, no background music):';

const SCENE_LOCK_SUFFIX =
  'Maintain identical facial identity, uniform, classroom furniture, blank green chalkboard, and natural soft daylight throughout all 8 seconds. Every count spoken by the teacher must synchronize tightly with each foot and arm transition. Full-body feet always visible on the tile floor, strict biomechanical accuracy, smooth continuous joint trajectories, no extra limbs, no text, no watermark.';

export const VUON_THO_SGK_SPECS: Record<SgkGradeKey, SgkVuonThoSpec> = {
  chuan_thay: {
    gradeKey: 'chuan_thay',
    label: 'Chuẩn Đếm nhịp SGK',
    shortLabel: 'Chuẩn Đếm nhịp',
    sourceNote: 'Động tác Vươn thở (Nhịp 1 chữ V · Nhịp 2 bắt chéo giữ chân · Nhịp 3 dang ngang bàn tay úp · Nhịp 4 về TTCB)',
    halves: {
      beats1to4: {
        label: 'Lượt 1: Nhịp 1 – 2 – 3 – 4 (Bước chân trái · Thầy tự đếm "Một, Hai, Ba, Bốn")',
        shortLabel: 'Nhịp 1–4 (Chân trái)',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Chuẩn bị...',
            feet: 'Đứng nghiêm: hai gót chân chạm nhau, mũi chân mở chữ V nhẹ, hai gối thẳng.',
            arms: 'Hai tay duỗi thẳng khép sát tự nhiên dọc hai bên đùi.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng về phía trước.'
          },
          {
            beatLabel: 'Nhịp 1',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Một...”',
            feet: 'Chân trái bước sang ngang rộng bằng vai, hai bàn chân đặt song song vững vàng trên sàn.',
            arms: 'Đồng thời hai tay duỗi thẳng đưa lên cao chếch hình chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Ngửa đầu nhẹ, mở ngực, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 2',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Hai...”',
            feet: 'GIỮ NGUYÊN hai chân đứng rộng bằng vai (KHÔNG thu chân về).',
            arms: 'Hai tay chuyển động vòng sang hai bên xuống dưới rồi bắt chéo trước bụng (tay trái để trên).',
            headAndBreath: 'Cúi đầu nhẹ nhìn xuống tay, từ từ thở ra bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 3',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Ba...”',
            feet: 'GIỮ NGUYÊN hai chân đứng rộng bằng vai trên sàn.',
            arms: 'Hai tay dang ngang cao bằng vai (tạo hình chữ T ngang), duỗi thẳng khuỷu tay, BÀN TAY ÚP (lòng bàn tay úp xuống sàn).',
            headAndBreath: 'Đầu thẳng mắt nhìn thẳng, ưỡn ngực hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 4',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Bốn...”',
            feet: 'Thu chân trái về sát chân phải trở lại tư thế chuẩn bị đứng nghiêm (hai gót chạm nhau).',
            arms: 'Hạ hai tay xuống khép sát dọc hai bên đùi.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng phía trước, thở ra nhẹ nhàng.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, toes slightly angled outward, legs straight, both straight arms flat against outer thighs, looking straight at the camera.',
          '[0.8s-2.6s BEAT 1 — Teacher counts aloud in Vietnamese: "Một..."]: Step ONLY his anatomical left foot (viewer right side) sideways to shoulder-width apart so both feet sit flat and parallel on the floor; simultaneously lift both completely straight arms upward overhead into a wide high V-shape with palms facing inward toward each other; gently lift chin and expand chest to inhale deeply through the nose.',
          '[2.6s-4.4s BEAT 2 — Teacher counts aloud in Vietnamese: "Hai..."]: KEEP BOTH FEET COMPLETELY PLANTED AT SHOULDER-WIDTH APART (do NOT move the feet or bring legs together); smoothly sweep both arms outward to the two sides and downward in a wide arc, then gently cross both forearms in front of his lower abdomen with his LEFT forearm over his RIGHT forearm; gently bow his head downward while exhaling slowly through the mouth.',
          '[4.4s-6.2s BEAT 3 — Teacher counts aloud in Vietnamese: "Ba..."]: KEEP BOTH FEET PLANTED STILL AT SHOULDER-WIDTH APART; smoothly uncross and extend both completely straight arms out horizontally to the left and right sides at exact shoulder height forming a clean horizontal T-shape, with PALMS FACING STRICTLY DOWNWARD toward the floor (pronated hands, backs of hands facing up); lift head straight looking directly at the camera, chest open, inhaling deeply through the nose.',
          '[6.2s-8.0s BEAT 4 — Teacher counts aloud in Vietnamese: "Bốn..."]: Smoothly step his anatomical left foot back inward to meet his right foot at attention (heels together); simultaneously lower both straight arms down to rest flat against his outer thighs; stand upright looking straight ahead while exhaling smoothly.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      },
      beats5to8: {
        label: 'Lượt 2: Nhịp 5 – 6 – 7 – 8 (Đổi chân phải · Thầy tự đếm "Năm, Sáu, Bảy, Tám")',
        shortLabel: 'Nhịp 5–8 (Chân phải)',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Đổi chân...',
            feet: 'Đứng nghiêm: hai gót chân chạm nhau, mũi chân mở chữ V nhẹ.',
            arms: 'Hai tay duỗi thẳng khép sát dọc hai bên đùi.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng.'
          },
          {
            beatLabel: 'Nhịp 5',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Năm...”',
            feet: 'Đổi chân: chân phải bước sang ngang rộng bằng vai, hai bàn chân đặt song song vững vàng.',
            arms: 'Đồng thời hai tay duỗi thẳng đưa lên cao chếch hình chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Ngửa đầu nhẹ, mở ngực, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 6',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Sáu...”',
            feet: 'GIỮ NGUYÊN hai chân đứng rộng bằng vai (KHÔNG thu chân về).',
            arms: 'Hai tay chuyển động vòng sang hai bên xuống dưới rồi bắt chéo trước bụng (đổi tay phải để trên).',
            headAndBreath: 'Cúi đầu nhẹ nhìn xuống tay, từ từ thở ra bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 7',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Bảy...”',
            feet: 'GIỮ NGUYÊN hai chân đứng rộng bằng vai trên sàn.',
            arms: 'Hai tay dang ngang cao bằng vai (hình chữ T ngang), duỗi thẳng khuỷu tay, BÀN TAY ÚP (lòng bàn tay úp xuống sàn).',
            headAndBreath: 'Đầu thẳng mắt nhìn thẳng, ưỡn ngực hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 8',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Tám!”',
            feet: 'Thu chân phải về sát chân trái trở về tư thế chuẩn bị đứng nghiêm (hai gót chạm nhau).',
            arms: 'Hạ hai tay xuống khép sát dọc hai bên đùi, kết thúc gọn gàng.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng phía trước, thở ra êm dịu.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, toes slightly angled outward, legs straight, both straight arms flat against outer thighs, looking straight at the camera.',
          '[0.8s-2.6s BEAT 5 — Teacher counts aloud in Vietnamese: "Năm..."]: Switch legs — step ONLY his anatomical right foot (viewer left side) sideways to shoulder-width apart so both feet sit flat and parallel on the floor; simultaneously lift both completely straight arms upward overhead into a wide high V-shape with palms facing inward toward each other; gently lift chin and expand chest to inhale deeply through the nose.',
          '[2.6s-4.4s BEAT 6 — Teacher counts aloud in Vietnamese: "Sáu..."]: KEEP BOTH FEET COMPLETELY PLANTED AT SHOULDER-WIDTH APART (do NOT move the feet together); smoothly sweep both arms outward to the two sides and downward in a wide arc, then gently cross both forearms in front of his lower abdomen with his RIGHT forearm over his LEFT forearm; gently bow his head downward while exhaling slowly through the mouth.',
          '[4.4s-6.2s BEAT 7 — Teacher counts aloud in Vietnamese: "Bảy..."]: KEEP BOTH FEET PLANTED STILL AT SHOULDER-WIDTH APART; smoothly uncross and extend both completely straight arms out horizontally to the left and right sides at exact shoulder height forming a clean horizontal T-shape, with PALMS FACING STRICTLY DOWNWARD toward the floor (pronated hands, backs of hands facing up); lift head straight looking directly at the camera, chest open, inhaling deeply through the nose.',
          '[6.2s-8.0s BEAT 8 — Teacher counts aloud in Vietnamese: "Tám!"]: Smoothly step his anatomical right foot back inward to meet his left foot at attention (heels together); simultaneously lower both straight arms down to rest flat against his outer thighs; finish cleanly standing upright looking straight at the camera while exhaling calmly.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      }
    }
  },
  lop1: {
    gradeKey: 'lop1',
    label: 'SGK Lớp 1 (KNTT)',
    shortLabel: 'Lớp 1',
    sourceNote: 'SGK/SGV GDTC Lớp 1 – Kết nối tri thức (Chủ đề 2, Bài 1: Nhịp 3 vươn cao chữ V như Nhịp 1)',
    halves: {
      beats1to4: {
        label: 'Lượt 1: Nhịp 1 – 2 – 3 – 4 (Bước chân trái)',
        shortLabel: 'Nhịp 1–4 (Chân trái)',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Chuẩn bị...',
            feet: 'Đứng nghiêm: hai gót chân chạm nhau, mũi bàn chân mở chữ V nhẹ, hai gối thẳng.',
            arms: 'Hai tay duỗi thẳng, khép sát tự nhiên dọc hai bên đùi.',
            headAndBreath: 'Thân người thẳng, mắt nhìn thẳng về phía trước.'
          },
          {
            beatLabel: 'Nhịp 1',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Một...”',
            feet: 'Chân trái bước sang ngang rộng bằng vai, hai bàn chân đặt song song vững trên sàn.',
            arms: 'Hai tay duỗi thẳng, đưa sang hai bên vòng lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Ngửa đầu nhẹ, mắt nhìn lên cao, ưỡn ngực hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 2',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Hai...”',
            feet: 'Giữ nguyên hai chân đứng rộng bằng vai (KHÔNG thu chân về).',
            arms: 'Hai tay đưa xuống theo chiều ngược lại nhịp 1 (vòng qua hai bên xuống dưới) rồi bắt chéo trước bụng dưới (tay trái đặt trên tay phải).',
            headAndBreath: 'Cúi đầu nhẹ, mắt nhìn xuống tay, từ từ thở ra bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 3',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Ba...”',
            feet: 'Vẫn giữ nguyên hai chân đứng rộng bằng vai trên sàn.',
            arms: 'Hai tay mở từ trước bụng vòng sang hai bên đưa lên cao chếch chữ V (giống nhịp 1), lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Ngửa đầu nhẹ, mắt nhìn lên cao, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 4',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Bốn...”',
            feet: 'Thu chân trái về sát chân phải trở lại tư thế đứng nghiêm (hai gót chạm nhau).',
            arms: 'Hạ hai tay từ trên cao vòng sang hai bên xuống khép sát dọc đùi.',
            headAndBreath: 'Đầu thẳng, mắt nhìn thẳng phía trước, từ từ thở ra bằng miệng.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, toes slightly angled outward, legs straight, spine upright, both straight arms resting flat against the outer thighs, head level gazing directly at the camera.',
          '[0.8s-2.6s BEAT 1 — Teacher counts aloud in Vietnamese: "Một..."]: Step ONLY his anatomical left foot (on the viewer right side) sideways to shoulder-width apart so both feet sit flat and parallel on the floor; simultaneously sweep both completely straight arms outward to the sides and upward overhead into a wide high V-shape with palms facing inward toward each other; gently tilt head back gazing upward while expanding chest to inhale deeply through the nose.',
          '[2.6s-4.4s BEAT 2 — Teacher counts aloud in Vietnamese: "Hai..."]: Keep BOTH FEET COMPLETELY PLANTED at shoulder-width apart (do NOT step legs back together); smoothly lower both arms downward in reverse along the outer side arc and gently cross both forearms in front of his lower abdomen with his LEFT forearm resting slightly on top of his RIGHT forearm; bow head gently downward looking toward his hands while exhaling slowly through the mouth.',
          '[4.4s-6.2s BEAT 3 — Teacher counts aloud in Vietnamese: "Ba..."]: Keep BOTH FEET PLANTED STILL at shoulder-width apart; smoothly uncross and sweep both completely straight arms outward to the sides and upward again into the exact same wide high V-shape overhead with palms facing inward; tilt head gently upward gazing high and inhale deeply through the nose.',
          '[6.2s-8.0s BEAT 4 — Teacher counts aloud in Vietnamese: "Bốn..."]: Smoothly step his anatomical left foot back inward to meet his right foot at attention (heels together); simultaneously lower both straight arms out and down along the sides to rest flat against his outer thighs; bring head upright looking straight forward while exhaling calmly.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      },
      beats5to8: {
        label: 'Lượt 2: Nhịp 5 – 6 – 7 – 8 (Đổi chân phải & đổi tay)',
        shortLabel: 'Nhịp 5–8 (Chân phải)',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Đổi chân...',
            feet: 'Đứng nghiêm: hai gót chân chạm nhau, mũi chân mở chữ V nhẹ.',
            arms: 'Hai tay duỗi thẳng khép sát hai bên đùi.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng.'
          },
          {
            beatLabel: 'Nhịp 5',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Năm...”',
            feet: 'Đổi chân: chân phải bước sang ngang rộng bằng vai, hai bàn chân song song vững vàng.',
            arms: 'Hai tay duỗi thẳng đưa sang hai bên vòng lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Ngửa đầu nhẹ, mắt nhìn lên cao, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 6',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Sáu...”',
            feet: 'Giữ nguyên hai chân đứng rộng bằng vai (KHÔNG thu chân về).',
            arms: 'Hai tay đưa xuống theo chiều ngược lại nhịp 5 rồi bắt chéo trước bụng dưới — ĐỔI TAY (tay phải đặt trên tay trái).',
            headAndBreath: 'Cúi đầu nhẹ, mắt nhìn xuống tay, từ từ thở ra bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 7',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Bảy...”',
            feet: 'Vẫn giữ nguyên hai chân đứng rộng bằng vai.',
            arms: 'Hai tay vòng sang hai bên đưa lên cao chếch chữ V (giống nhịp 5), lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Ngửa đầu nhẹ, mắt nhìn lên cao, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 8',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Tám!”',
            feet: 'Thu chân phải về sát chân trái trở về tư thế đứng nghiêm.',
            arms: 'Hạ hai tay vòng sang hai bên xuống khép sát dọc đùi.',
            headAndBreath: 'Đầu thẳng, mắt nhìn thẳng phía trước, thở ra chậm.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, toes slightly angled outward, legs straight, arms resting flat against the outer thighs, head level gazing at the camera.',
          '[0.8s-2.6s BEAT 5 — Teacher counts aloud in Vietnamese: "Năm..."]: Step ONLY his anatomical right foot (on the viewer left side) sideways to shoulder-width apart so both feet sit flat and parallel on the floor; simultaneously sweep both completely straight arms outward to the sides and upward overhead into a wide high V-shape with palms facing inward; tilt head gently upward gazing high while inhaling deeply through the nose.',
          '[2.6s-4.4s BEAT 6 — Teacher counts aloud in Vietnamese: "Sáu..."]: Keep BOTH FEET COMPLETELY PLANTED at shoulder-width apart (do NOT step legs together); smoothly lower both arms downward in reverse along the outer side arc and cross both forearms gently in front of his lower abdomen with his RIGHT forearm resting slightly on top of his LEFT forearm; bow head gently downward while exhaling slowly through the mouth.',
          '[4.4s-6.2s BEAT 7 — Teacher counts aloud in Vietnamese: "Bảy..."]: Keep BOTH FEET PLANTED STILL at shoulder-width apart; smoothly uncross and sweep both completely straight arms outward to the sides and upward again into the exact same wide high V-shape overhead with palms facing inward; tilt head gently upward and inhale deeply through the nose.',
          '[6.2s-8.0s BEAT 8 — Teacher counts aloud in Vietnamese: "Tám!"]: Smoothly step his anatomical right foot back inward to meet his left foot at attention (heels together); simultaneously lower both straight arms down along the sides to rest flat against his outer thighs; return head upright gazing straight forward while exhaling calmly.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      }
    }
  },
  lop2: {
    gradeKey: 'lop2',
    label: 'SGK Lớp 2 (KNTT)',
    shortLabel: 'Lớp 2',
    sourceNote: 'SGK/SGV GDTC Lớp 2 – Kết nối tri thức (Bước ra trước, chân sau kiễng gót)',
    halves: {
      beats1to4: {
        label: 'Lượt 1: Nhịp 1 – 2 – 3 – 4 (Nhịp 1 chân trái, Nhịp 3 chân phải)',
        shortLabel: 'Nhịp 1–4',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Chuẩn bị...',
            feet: 'Đứng nghiêm: hai gót chạm nhau, mũi chân mở chữ V nhẹ.',
            arms: 'Hai tay duỗi thẳng khép sát hai bên đùi.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng.'
          },
          {
            beatLabel: 'Nhịp 1',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Một...”',
            feet: 'Bước chân trái ra trước một bước, trọng tâm dồn chân trái (đặt cả bàn chân), chân phải phía sau kiễng gót.',
            arms: 'Hai tay duỗi thẳng đưa từ dưới ra trước lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Mặt ngửa nhìn lên theo tay, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 2',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Hai...”',
            feet: 'Thu chân trái về đứng nghiêm cạnh chân phải (hai gót chạm nhau).',
            arms: 'Hạ hai tay từ trên cao qua hai bên xuống dọc sát thân người.',
            headAndBreath: 'Cúi đầu nhẹ, từ từ thở ra chậm bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 3',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Ba...”',
            feet: 'Đổi chân: bước chân phải ra trước một bước, trọng tâm dồn chân phải, chân trái phía sau kiễng gót.',
            arms: 'Hai tay duỗi thẳng đưa từ dưới lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Mặt ngửa nhìn lên theo tay, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 4',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Bốn...”',
            feet: 'Thu chân phải về TTCB đứng nghiêm (hai gót chạm nhau).',
            arms: 'Hạ hai tay xuống dọc sát hai bên đùi.',
            headAndBreath: 'Đầu thẳng, mắt nhìn thẳng về phía trước, thở ra chậm.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, legs straight, both straight arms flat against outer thighs, head upright gazing straight ahead.',
          '[0.8s-2.6s BEAT 1 — Teacher counts aloud in Vietnamese: "Một..."]: Take one controlled step straight FORWARD with his anatomical left foot (viewer right side), placing the entire left foot flat and shifting body weight forward onto the left leg while the rear right foot stays in place with its heel lifted onto the ball of the foot; simultaneously lift both completely straight arms forward-and-upward into a high V-shape overhead with palms facing inward; tilt face gently upward gazing toward his hands while inhaling deeply through the nose.',
          '[2.6s-4.4s BEAT 2 — Teacher counts aloud in Vietnamese: "Hai..."]: Step his anatomical left foot straight BACK to stand at attention beside his right foot (both heels flat and touching); simultaneously lower both straight arms smoothly down along his sides to rest against his thighs; gently tuck chin slightly downward while exhaling slowly through the mouth.',
          '[4.4s-6.2s BEAT 3 — Teacher counts aloud in Vietnamese: "Ba..."]: Switch legs — take one controlled step straight FORWARD with his anatomical right foot (viewer left side), shifting body weight forward onto the flat right foot while the rear left heel lifts onto the ball of the foot; simultaneously lift both completely straight arms upward into a high V-shape overhead with palms facing inward; tilt face gently upward gazing toward his hands while inhaling deeply through the nose.',
          '[6.2s-8.0s BEAT 4 — Teacher counts aloud in Vietnamese: "Bốn..."]: Step his anatomical right foot straight BACK to meet his left foot at attention; simultaneously lower both straight arms smoothly down flat against his outer thighs; level his head looking straight at the camera while exhaling calmly.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      },
      beats5to8: {
        label: 'Lượt 2: Nhịp 5 – 6 – 7 – 8 (Lặp lại chuẩn như Nhịp 1 – 4)',
        shortLabel: 'Nhịp 5–8 (Lặp lại)',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Tiếp tục...',
            feet: 'Đứng nghiêm: hai gót chạm nhau.',
            arms: 'Hai tay sát đùi.',
            headAndBreath: 'Mắt nhìn thẳng.'
          },
          {
            beatLabel: 'Nhịp 5',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Năm...”',
            feet: 'Như nhịp 1: bước chân trái ra trước, trọng tâm dồn chân trái, chân phải kiễng gót.',
            arms: 'Hai tay đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Mặt ngửa nhìn theo tay, hít sâu bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 6',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Sáu...”',
            feet: 'Thu chân trái về đứng nghiêm.',
            arms: 'Hạ hai tay xuống dọc thân người.',
            headAndBreath: 'Cúi đầu nhẹ, thở ra chậm bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 7',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Bảy...”',
            feet: 'Như nhịp 3: bước chân phải ra trước, trọng tâm dồn chân phải, chân trái kiễng gót.',
            arms: 'Hai tay đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Mặt ngửa nhìn theo tay, hít sâu bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 8',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Tám!”',
            feet: 'Thu chân phải về TTCB đứng nghiêm.',
            arms: 'Hạ hai tay sát đùi, kết thúc gọn gàng.',
            headAndBreath: 'Đầu thẳng, mắt nhìn thẳng, thở ra êm dịu.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, legs straight, arms flat against outer thighs, eyes forward.',
          '[0.8s-2.6s BEAT 5 — Teacher counts aloud in Vietnamese: "Năm..."]: Step his anatomical left foot (viewer right side) one controlled step straight FORWARD with weight on the flat left foot and rear right heel lifted; simultaneously raise both straight arms upward into a high V-shape overhead with palms facing inward; tilt face gently upward gazing toward hands while inhaling deeply through the nose.',
          '[2.6s-4.4s BEAT 6 — Teacher counts aloud in Vietnamese: "Sáu..."]: Step his left foot straight BACK to attention beside his right foot; lower both straight arms smoothly down along his sides; gently bow chin slightly downward while exhaling slowly through the mouth.',
          '[4.4s-6.2s BEAT 7 — Teacher counts aloud in Vietnamese: "Bảy..."]: Switch legs — step his anatomical right foot (viewer left side) one controlled step straight FORWARD with weight on the flat right foot and rear left heel lifted; raise both straight arms upward into a high V-shape overhead with palms facing inward; tilt face gently upward while inhaling deeply through the nose.',
          '[6.2s-8.0s BEAT 8 — Teacher counts aloud in Vietnamese: "Tám!"]: Step his right foot straight BACK to attention (heels together); lower both straight arms flat against his outer thighs; head upright looking straight at the camera, exhaling smoothly.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      }
    }
  },
  lop3: {
    gradeKey: 'lop3',
    label: 'SGK Lớp 3 (KNTT)',
    shortLabel: 'Lớp 3',
    sourceNote: 'SGK/SGV GDTC Lớp 3 – Kết nối tri thức (Nhịp 1 đưa tay trước bàn tay sấp · Nhịp 3 bước trước chữ V)',
    halves: {
      beats1to4: {
        label: 'Lượt 1: Nhịp 1 – 2 – 3 – 4 (Chân trái)',
        shortLabel: 'Nhịp 1–4 (Chân trái)',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Chuẩn bị...',
            feet: 'Đứng nghiêm: hai gót chạm nhau, mũi chân mở chữ V nhẹ.',
            arms: 'Hai tay duỗi thẳng khép sát hai bên đùi.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng.'
          },
          {
            beatLabel: 'Nhịp 1',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Một...”',
            feet: 'Chân trái bước sang ngang rộng bằng vai, hai bàn chân đặt song song trên sàn.',
            arms: 'Hai tay duỗi thẳng đưa ra phía trước cao ngang vai (song song mặt sàn), bàn tay sấp (lòng bàn tay úp xuống).',
            headAndBreath: 'Thân và đầu thẳng, mắt nhìn thẳng phía trước, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 2',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Hai...”',
            feet: 'Thu chân trái về TTCB đứng nghiêm (hai gót chạm nhau).',
            arms: 'Hạ hai tay thẳng xuống khép sát dọc hai bên đùi.',
            headAndBreath: 'Đầu thẳng, mắt nhìn thẳng, từ từ thở ra bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 3',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Ba...”',
            feet: 'Chân trái bước lên phía trước một bước (trọng tâm dồn chân trái), chân phải phía sau kiễng gót.',
            arms: 'Hai tay duỗi thẳng đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Đầu ngửa nhẹ, mắt nhìn lên cao, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 4',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Bốn...”',
            feet: 'Thu chân trái về TTCB đứng nghiêm (hai gót chạm nhau).',
            arms: 'Hạ hai tay xuống khép sát dọc hai bên đùi.',
            headAndBreath: 'Đầu thẳng, mắt nhìn thẳng phía trước, thở ra từ từ bằng miệng.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, legs straight, arms resting flat against outer thighs, head upright gazing straight at the camera.',
          '[0.8s-2.6s BEAT 1 — Teacher counts aloud in Vietnamese: "Một..."]: Step his anatomical left foot (viewer right side) sideways to shoulder-width apart so both feet sit flat and parallel on the floor; simultaneously lift both completely straight arms straight FORWARD to shoulder height, parallel to the floor and shoulder-width apart, with PALMS FACING DOWNWARD toward the floor; keep spine and head upright looking straight forward while inhaling deeply through the nose.',
          '[2.6s-4.4s BEAT 2 — Teacher counts aloud in Vietnamese: "Hai..."]: Bring his anatomical left foot back inward to meet his right foot at attention (heels together); simultaneously lower both straight arms smoothly down flat against his outer thighs; exhale slowly through the mouth.',
          '[4.4s-6.2s BEAT 3 — Teacher counts aloud in Vietnamese: "Ba..."]: Step his anatomical left foot (viewer right side) one controlled step straight FORWARD, shifting weight onto the flat left foot while the rear right heel lifts onto the ball of the foot; simultaneously raise both completely straight arms upward into a wide high V-shape overhead with palms facing inward toward each other; tilt head gently backward gazing upward while inhaling deeply through the nose.',
          '[6.2s-8.0s BEAT 4 — Teacher counts aloud in Vietnamese: "Bốn..."]: Bring his front left foot straight BACK to meet his right foot at attention (both heels flat together); simultaneously lower both straight arms down flat against his outer thighs; level head looking straight forward while exhaling slowly through the mouth.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      },
      beats5to8: {
        label: 'Lượt 2: Nhịp 5 – 6 – 7 – 8 (Đổi sang chân phải)',
        shortLabel: 'Nhịp 5–8 (Chân phải)',
        beats: [
          {
            beatLabel: 'TTCB',
            timeRange: '0.0s – 0.8s',
            spokenCount: 'Đổi chân...',
            feet: 'Đứng nghiêm: hai gót chạm nhau.',
            arms: 'Hai tay khép sát đùi.',
            headAndBreath: 'Thân thẳng, mắt nhìn thẳng.'
          },
          {
            beatLabel: 'Nhịp 5',
            timeRange: '0.8s – 2.6s',
            spokenCount: '“Năm...”',
            feet: 'Đổi chân: chân phải bước sang ngang rộng bằng vai, hai bàn chân song song.',
            arms: 'Hai tay duỗi thẳng đưa ra phía trước cao ngang vai, bàn tay sấp (lòng bàn tay úp xuống).',
            headAndBreath: 'Mắt nhìn thẳng phía trước, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 6',
            timeRange: '2.6s – 4.4s',
            spokenCount: '“Sáu...”',
            feet: 'Thu chân phải về TTCB đứng nghiêm.',
            arms: 'Hạ hai tay thẳng xuống sát hai bên đùi.',
            headAndBreath: 'Thở ra từ từ bằng miệng.'
          },
          {
            beatLabel: 'Nhịp 7',
            timeRange: '4.4s – 6.2s',
            spokenCount: '“Bảy...”',
            feet: 'Đổi chân: chân phải bước lên phía trước một bước (trọng tâm dồn chân phải), chân trái phía sau kiễng gót.',
            arms: 'Hai tay duỗi thẳng đưa lên cao chếch chữ V, lòng bàn tay hướng vào nhau.',
            headAndBreath: 'Đầu ngửa nhẹ, mắt nhìn lên cao, hít sâu vào bằng mũi.'
          },
          {
            beatLabel: 'Nhịp 8',
            timeRange: '6.2s – 8.0s',
            spokenCount: '“Tám!”',
            feet: 'Thu chân phải về TTCB đứng nghiêm.',
            arms: 'Hạ hai tay sát hai bên đùi.',
            headAndBreath: 'Đầu thẳng, mắt nhìn thẳng, thở ra chậm.'
          }
        ],
        veo3Prompt: [
          SCENE_LOCK_PREFIX,
          '[0.0s-0.8s STARTING POSITION (TTCB)]: Stand motionless at attention — heels touching, legs straight, arms flat against outer thighs, head upright looking forward.',
          '[0.8s-2.6s BEAT 5 — Teacher counts aloud in Vietnamese: "Năm..."]: Switch legs — step his anatomical right foot (viewer left side) sideways to shoulder-width apart with both feet flat and parallel; simultaneously lift both completely straight arms straight FORWARD to shoulder height, parallel to the floor and shoulder-width apart, with PALMS FACING DOWNWARD; keep head upright gazing straight forward while inhaling deeply through the nose.',
          '[2.6s-4.4s BEAT 6 — Teacher counts aloud in Vietnamese: "Sáu..."]: Bring his anatomical right foot back inward to meet his left foot at attention (heels together); simultaneously lower both straight arms smoothly down flat against his outer thighs; exhale slowly through the mouth.',
          '[4.4s-6.2s BEAT 7 — Teacher counts aloud in Vietnamese: "Bảy..."]: Step his anatomical right foot (viewer left side) one controlled step straight FORWARD, shifting weight onto the flat right foot while the rear left heel lifts onto the ball of the foot; simultaneously raise both completely straight arms upward into a wide high V-shape overhead with palms facing inward; tilt head gently backward gazing upward while inhaling deeply through the nose.',
          '[6.2s-8.0s BEAT 8 — Teacher counts aloud in Vietnamese: "Tám!"]: Bring his front right foot straight BACK to meet his left foot at attention (both heels flat together); simultaneously lower both straight arms down flat against his outer thighs; level head looking straight forward while exhaling slowly through the mouth.',
          SCENE_LOCK_SUFFIX
        ].join(' ')
      }
    }
  }
};
