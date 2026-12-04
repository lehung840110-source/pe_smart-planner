export type VirtualTeacherGradeId = 1 | 2 | 3 | 4 | 5;

export interface VirtualTeacherMovementChapter {
  index: number;
  name: string;
  startSec: number;
  endSec: number;
  cue: string;
}

export interface VirtualTeacherGradeVideo {
  grade: VirtualTeacherGradeId;
  shortLabel: string;
  gradeLabel: string;
  title: string;
  equipment: string;
  movementCount: number;
  durationLabel: string;
  videoUrl: string;
  downloadName: string;
  description: string;
  chapters: VirtualTeacherMovementChapter[];
}

export const VIRTUAL_TEACHER_GRADE_VIDEOS: Record<
  VirtualTeacherGradeId,
  VirtualTeacherGradeVideo
> = {
  1: {
    grade: 1,
    shortLabel: 'Khối 1',
    gradeLabel: 'Lớp 1',
    title: '7 Động Tác Bài Thể Dục Phát Triển Chung Lớp 1',
    equipment: 'Tay không',
    movementCount: 7,
    durationLabel: '01:36',
    videoUrl:
      '/assets/aistudio/1796363168491_955204370795811943_955204370795811943_9affc97b.mp4',
    downloadName: 'GV_Ao_Bai_The_Duc_Lop_1_7_Dong_Tac.mp4',
    description:
      'GV ảo thị phạm và hô nhịp trọn bộ 7 động tác chuẩn SGK GDTC Lớp 1: Vươn thở, Tay, Chân, Vặn mình, Bụng, Phối hợp, Điều hòa.',
    chapters: [
      {
        index: 1,
        name: 'Động tác Vươn thở',
        startSec: 2,
        endSec: 16,
        cue: 'Hít sâu vươn tay chữ V, thở ra hạ tay bắt chéo trước bụng'
      },
      {
        index: 2,
        name: 'Động tác Tay',
        startSec: 16,
        endSec: 29,
        cue: 'Đưa tay ra trước – dang ngang – vỗ tay phía trước nhịp nhàng'
      },
      {
        index: 3,
        name: 'Động tác Chân',
        startSec: 29,
        endSec: 41,
        cue: 'Kiễng gót, khuỵu gối hai tay chống hông giữ lưng thẳng'
      },
      {
        index: 4,
        name: 'Động tác Vặn mình',
        startSec: 41,
        endSec: 54,
        cue: 'Bước chân sang ngang, xoay thân trên trái – phải đều hai bên'
      },
      {
        index: 5,
        name: 'Động tác Bụng',
        startSec: 54,
        endSec: 67,
        cue: 'Gập thân về trước thẳng gối, hai tay chạm mũi bàn chân'
      },
      {
        index: 6,
        name: 'Động tác Phối hợp',
        startSec: 67,
        endSec: 80,
        cue: 'Bước chân ra trước – cúi gập thân – đứng thẳng dang ngang'
      },
      {
        index: 7,
        name: 'Động tác Điều hòa',
        startSec: 80,
        endSec: 96,
        cue: 'Thả lỏng cổ tay, lắc tay nhẹ nhàng, hít thở sâu hồi tĩnh'
      }
    ]
  },
  2: {
    grade: 2,
    shortLabel: 'Khối 2',
    gradeLabel: 'Lớp 2',
    title: '8 Động Tác Bài Thể Dục Phát Triển Chung Lớp 2',
    equipment: 'Tay không',
    movementCount: 8,
    durationLabel: '01:48',
    videoUrl: '/assets/aistudio/2_c73c1050.mp4',
    downloadName: 'GV_Ao_Bai_The_Duc_Lop_2_8_Dong_Tac.mp4',
    description:
      'GV ảo thị phạm và hô nhịp trọn bộ 8 động tác chuẩn SGK GDTC Lớp 2: Vươn thở, Tay, Chân, Lườn, Bụng, Phối hợp, Nhảy, Điều hòa.',
    chapters: [
      {
        index: 1,
        name: 'Động tác Vươn thở',
        startSec: 3,
        endSec: 17,
        cue: 'Chân bước rộng bằng vai, tay đưa trước – lên cao chữ V, thở đều'
      },
      {
        index: 2,
        name: 'Động tác Tay',
        startSec: 17,
        endSec: 29,
        cue: 'Dang ngang – đưa lên cao vỗ tay – dang ngang – về TTCB'
      },
      {
        index: 3,
        name: 'Động tác Chân',
        startSec: 29,
        endSec: 40,
        cue: 'Khuỵu gối tay chống hông, bước chân sang ngang tay dang ngang'
      },
      {
        index: 4,
        name: 'Động tác Lườn',
        startSec: 40,
        endSec: 53,
        cue: 'Một tay chống hông, một tay áp sát tai nghiêng lườn trái – phải'
      },
      {
        index: 5,
        name: 'Động tác Bụng',
        startSec: 53,
        endSec: 66,
        cue: 'Chân rộng bằng vai, gập thân thẳng gối vỗ tay phía dưới'
      },
      {
        index: 6,
        name: 'Động tác Phối hợp',
        startSec: 66,
        endSec: 80,
        cue: 'Bước chân trước khuỵu gối – cúi gập thân – dang ngang – thu chân'
      },
      {
        index: 7,
        name: 'Động tác Nhảy',
        startSec: 80,
        endSec: 93,
        cue: 'Bật tách hai chân dang tay – khép chân – bật tách tay đưa trước'
      },
      {
        index: 8,
        name: 'Động tác Điều hòa',
        startSec: 93,
        endSec: 108,
        cue: 'Rung lắc thả lỏng tay đưa trước – dang ngang – hít thở nhẹ nhàng'
      }
    ]
  },
  3: {
    grade: 3,
    shortLabel: 'Khối 3',
    gradeLabel: 'Lớp 3',
    title: '8 Động Tác Bài Thể Dục Phát Triển Chung Lớp 3',
    equipment: 'Tay không',
    movementCount: 8,
    durationLabel: '01:57',
    videoUrl: '/assets/aistudio/3_e62b894f.mp4',
    downloadName: 'GV_Ao_Bai_The_Duc_Lop_3_8_Dong_Tac.mp4',
    description:
      'GV ảo thị phạm và hô nhịp trọn bộ 8 động tác chuẩn SGK GDTC Lớp 3: Vươn thở, Tay, Chân, Lườn, Bụng, Phối hợp, Nhảy, Điều hòa.',
    chapters: [
      {
        index: 1,
        name: 'Động tác Vươn thở',
        startSec: 3,
        endSec: 18,
        cue: 'Bước chân rộng bằng vai, tay đưa trước – lên cao chữ V, hít thở sâu'
      },
      {
        index: 2,
        name: 'Động tác Tay',
        startSec: 18,
        endSec: 32,
        cue: 'Đưa tay ra trước – dang ngang – lên cao – về tư thế chuẩn bị'
      },
      {
        index: 3,
        name: 'Động tác Chân',
        startSec: 32,
        endSec: 46,
        cue: 'Đưa chân sang ngang kiễng mũi chân – khuỵu gối chống hông'
      },
      {
        index: 4,
        name: 'Động tác Lườn',
        startSec: 46,
        endSec: 59,
        cue: 'Hai tay đặt sau gáy nghiêng lườn sang trái – sang phải thẳng lưng'
      },
      {
        index: 5,
        name: 'Động tác Bụng',
        startSec: 59,
        endSec: 72,
        cue: 'Tay đưa lên cao chữ V – cúi gập thân chạm mũi giày – dang ngang'
      },
      {
        index: 6,
        name: 'Động tác Phối hợp',
        startSec: 72,
        endSec: 86,
        cue: 'Khuỵu gối sang bên tay chống hông – cúi gập thân – vươn tay chữ V'
      },
      {
        index: 7,
        name: 'Động tác Nhảy',
        startSec: 86,
        endSec: 99,
        cue: 'Bật tách chân vỗ tay trước ngực – khép chân – bật tách vỗ tay trên cao'
      },
      {
        index: 8,
        name: 'Động tác Điều hòa',
        startSec: 99,
        endSec: 117,
        cue: 'Thả lỏng tay đưa trước – cúi gập nhẹ – dang ngang hít thở hồi phục'
      }
    ]
  },
  4: {
    grade: 4,
    shortLabel: 'Khối 4',
    gradeLabel: 'Lớp 4 (Vòng)',
    title: '8 Động Tác Bài Thể Dục Lớp 4 Với Vòng',
    equipment: 'Với vòng',
    movementCount: 8,
    durationLabel: '02:04',
    videoUrl: '/assets/aistudio/4_fe27f81a.mp4',
    downloadName: 'GV_Ao_Bai_The_Duc_Lop_4_Voi_Vong_8_Dong_Tac.mp4',
    description:
      'GV ảo thị phạm và hô nhịp trọn bộ 8 động tác bài thể dục với vòng Lớp 4: Vươn thở, Tay, Chân, Lườn, Lưng bụng, Toàn thân, Nhảy, Điều hòa.',
    chapters: [
      {
        index: 1,
        name: 'Động tác Vươn thở với vòng',
        startSec: 3,
        endSec: 20,
        cue: 'Chuyển vòng tay trái – phải đưa lên cao chữ V, hít sâu thở chậm'
      },
      {
        index: 2,
        name: 'Động tác Tay với vòng',
        startSec: 20,
        endSec: 34,
        cue: 'Hai tay cầm vòng đưa ngang trước ngực – hạ xuống – đưa thẳng lên cao'
      },
      {
        index: 3,
        name: 'Động tác Chân với vòng',
        startSec: 34,
        endSec: 48,
        cue: 'Đưa vòng lên cao kết hợp đá chân ra trước – hạ vòng ngang ngực'
      },
      {
        index: 4,
        name: 'Động tác Lườn với vòng',
        startSec: 48,
        endSec: 62,
        cue: 'Cầm vòng thẳng trên đầu nghiêng lườn sang trái – phải đều hai bên'
      },
      {
        index: 5,
        name: 'Động tác Lưng bụng với vòng',
        startSec: 62,
        endSec: 77,
        cue: 'Đưa vòng lên cao – cúi gập thân chạm vòng xuống sân – đứng thẳng'
      },
      {
        index: 6,
        name: 'Động tác Toàn thân với vòng',
        startSec: 77,
        endSec: 91,
        cue: 'Kiễng gót đưa vòng lên cao – cúi gập chạm mũi chân – bước chân sau'
      },
      {
        index: 7,
        name: 'Động tác Nhảy với vòng',
        startSec: 91,
        endSec: 105,
        cue: 'Bật tách chân đưa vòng trước mặt – khép chân đưa vòng lên cao'
      },
      {
        index: 8,
        name: 'Động tác Điều hòa với vòng',
        startSec: 105,
        endSec: 124,
        cue: 'Nâng gối nhẹ nhàng, tay cầm vòng vung rộng thả lỏng, điều hòa nhịp thở'
      }
    ]
  },
  5: {
    grade: 5,
    shortLabel: 'Khối 5',
    gradeLabel: 'Lớp 5 (Gậy)',
    title: '8 Động Tác Bài Thể Dục Lớp 5 Với Gậy',
    equipment: 'Với gậy',
    movementCount: 8,
    durationLabel: '01:54',
    videoUrl:
      '/assets/aistudio/1796360265961_955204370795811943_955204370795811943_11197e77.mp4',
    downloadName: 'GV_Ao_Bai_The_Duc_Lop_5_Voi_Gay_8_Dong_Tac.mp4',
    description:
      'GV thị phạm và hô nhịp trọn bộ 8 động tác bài thể dục với gậy Lớp 5: Vươn thở, Tay, Chân, Bụng, Vặn mình, Toàn thân, Nhảy, Điều hòa.',
    chapters: [
      {
        index: 1,
        name: 'Động tác Vươn thở với gậy',
        startSec: 2,
        endSec: 16,
        cue: 'Đưa gậy ngang trước ngực – bước chân ra trước vươn gậy cao, hít sâu'
      },
      {
        index: 2,
        name: 'Động tác Tay với gậy',
        startSec: 16,
        endSec: 28,
        cue: 'Bước rộng vai đưa gậy ra trước – thẳng lên cao – hạ trước ngực'
      },
      {
        index: 3,
        name: 'Động tác Chân với gậy',
        startSec: 28,
        endSec: 39,
        cue: 'Đá chân sang ngang đưa gậy lên cao – bước khuỵu gối đưa gậy ra trước'
      },
      {
        index: 4,
        name: 'Động tác Bụng với gậy',
        startSec: 39,
        endSec: 50,
        cue: 'Đưa gậy thẳng trên đầu – cúi gập thân chạm gậy xuống mũi giày'
      },
      {
        index: 5,
        name: 'Động tác Vặn mình với gậy',
        startSec: 50,
        endSec: 62,
        cue: 'Đưa gậy ngang trước ngực, xoay thân trên sang trái – sang phải'
      },
      {
        index: 6,
        name: 'Động tác Toàn thân với gậy',
        startSec: 62,
        endSec: 76,
        cue: 'Khuỵu gối đưa gậy ra trước – cúi gập chạm mũi chân – bước ra sau vươn cao'
      },
      {
        index: 7,
        name: 'Động tác Nhảy với gậy',
        startSec: 76,
        endSec: 88,
        cue: 'Bật tách chân gậy ngang ngực – bật khép chân đẩy gậy thẳng lên cao'
      },
      {
        index: 8,
        name: 'Động tác Điều hòa với gậy',
        startSec: 88,
        endSec: 104,
        cue: 'Nâng gối co chân kết hợp đưa gậy ra trước – lên cao nhẹ nhàng hồi tĩnh'
      }
    ]
  }
};

export const VIRTUAL_TEACHER_GRADE_LIST: VirtualTeacherGradeVideo[] = [
  VIRTUAL_TEACHER_GRADE_VIDEOS[1],
  VIRTUAL_TEACHER_GRADE_VIDEOS[2],
  VIRTUAL_TEACHER_GRADE_VIDEOS[3],
  VIRTUAL_TEACHER_GRADE_VIDEOS[4],
  VIRTUAL_TEACHER_GRADE_VIDEOS[5]
];

export function normalizeVirtualTeacherGrade(grade?: number): VirtualTeacherGradeId {
  if (grade === 2 || grade === 3 || grade === 4 || grade === 5) return grade;
  return 1;
}
