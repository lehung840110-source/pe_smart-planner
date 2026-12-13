import { EnglishFormationKind, EnglishLessonPlan, EnglishPeLevel } from './englishPeCurriculum';
import { SgkImageItem } from '../types/gdtc';

export type SeaCountryCode =
  | 'sg'
  | 'ph'
  | 'my'
  | 'id'
  | 'th'
  | 'bn'
  | 'kh'
  | 'la'
  | 'intl';

export interface CountryCurriculumStrand {
  code: string;
  title: string;
  description: string;
}

export interface CountryCurriculumUnit {
  id: string;
  weekRange: string;
  strand: string;
  unitTitle: string;
  lessonTitle: string;
  gradeRange: string;
  durationMin: number;
  coreSkill: string;
  activeGame: string;
  equipment: string;
  assessmentFocus: string;
  formationKind: EnglishFormationKind;
  formationLabel: string;
  imageKeywords: string[];
}

export interface SeaCountryCurriculum {
  code: SeaCountryCode;
  name: string;
  shortName: string;
  flag: string;
  region: string;
  ministryName: string;
  curriculumName: string;
  curriculumShort: string;
  gradeSystem: {
    primary: string;
    middle: string;
    high: string;
  };
  termStructure: string;
  typicalDuration: string;
  fitnessStandard: string;
  signatureSports: string[];
  defaultSchoolName: string;
  defaultDepartmentName: string;
  overviewSummary: string;
  strands: CountryCurriculumStrand[];
  units: {
    primary: CountryCurriculumUnit[];
    middle: CountryCurriculumUnit[];
    high: CountryCurriculumUnit[];
  };
}

export const SEA_COUNTRY_STORAGE_KEY = 'pe_smartplan_en_country_v1';

export const SEA_PE_CURRICULA: SeaCountryCurriculum[] = [
  {
    code: 'sg',
    name: 'Singapore',
    shortName: 'Singapore',
    flag: '🇸🇬',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Ministry of Education (MOE Singapore)',
    curriculumName: 'MOE Physical Education Syllabus (Primary, Secondary & Pre-U)',
    curriculumShort: 'MOE PE Syllabus',
    gradeSystem: {
      primary: 'Primary 1–6',
      middle: 'Secondary 1–4',
      high: 'JC 1–2 / Pre-U'
    },
    termStructure: '4 Terms · 40 Weeks',
    typicalDuration: '30–60 min / period',
    fitnessStandard: 'NAPFA Physical Fitness Test (Sit-up, Standing Broad Jump, Sit & Reach, Inclined Pull-up, Shuttle Run, 1.6/2.4 km)',
    signatureSports: ['Badminton', 'Floorball', 'Basketball', 'Netball', 'Athletics', 'Swimming & Water Safety'],
    defaultSchoolName: 'Singapore Primary & Secondary School',
    defaultDepartmentName: 'PE & CCA Department',
    overviewSummary:
      'Built on Fundamental Movement Skills (FMS) in Primary years and the Games Concept Approach (GCA) in Upper Primary and Secondary, alongside Outdoor Education and NAPFA wellness.',
    strands: [
      {
        code: 'LA1',
        title: 'Fundamental Movement & Gymnastics',
        description: 'Locomotor, non-locomotor, and manipulative mastery with safe landing and balance.'
      },
      {
        code: 'LA2',
        title: 'Games & Sports (GCA)',
        description: 'Territorial-invasion, net-barrier, and striking-fielding tactical game concepts.'
      },
      {
        code: 'LA3',
        title: 'Physical Health & Fitness (NAPFA)',
        description: 'FITT principles, hydration, safety, and health-related fitness conditioning.'
      },
      {
        code: 'LA4',
        title: 'Outdoor Education & Dance',
        description: 'Navigation, risk awareness, rhythmic expression, and cooperative team challenge.'
      }
    ],
    units: {
      primary: [
        {
          id: 'sg-p1',
          weekRange: 'Term 1 · Wk 1–6',
          strand: 'Fundamental Movement Skills',
          unitTitle: 'Locomotor Control & Safe Space Awareness',
          lessonTitle: 'Multi-Directional Gallop, Dodge & Soft-Knee Landing',
          gradeRange: 'Primary 1–3',
          durationMin: 35,
          coreSkill: 'eyes-up spatial scanning, light forefoot landing, and quick stop-balance control',
          activeGame: 'Island Safe-Zone Dodge Tag',
          equipment: '24 disc cones, 8 floor hoops, whistle, boundary markers',
          assessmentFocus: 'MOE FMS Checklist: smooth direction shift without collisions',
          formationKind: 'circle',
          formationLabel: 'Open Movement Grid',
          imageKeywords: ['chạy', 'nhảy', 'thăng bằng', 'trò chơi']
        },
        {
          id: 'sg-p2',
          weekRange: 'Term 2 · Wk 1–8',
          strand: 'Games & Sports (GCA)',
          unitTitle: 'Territorial-Invasion Passing & Support',
          lessonTitle: 'Pass-and-Move Into Open Space (3v1 Keep-Away)',
          gradeRange: 'Primary 4–6',
          durationMin: 40,
          coreSkill: 'chest/bounce passing accuracy and immediate cut into open passing lane',
          activeGame: '3v1 End-Zone Possession Challenge',
          equipment: '12 lightweight balls, 16 cones, 2 sets of bibs, whistle',
          assessmentFocus: 'GCA Tactical Cue: moves into open triangle within 2 seconds after passing',
          formationKind: 'two_facing',
          formationLabel: 'Small-Sided GCA Grids',
          imageKeywords: ['bóng', 'chuyền', 'ném', 'trò chơi']
        },
        {
          id: 'sg-p3',
          weekRange: 'Term 3 · Wk 1–6',
          strand: 'Physical Health & Fitness',
          unitTitle: 'NAPFA Readiness & Active Circuit',
          lessonTitle: 'Standing Broad Jump Power & 4×10m Shuttle Agility',
          gradeRange: 'Primary 4–6',
          durationMin: 35,
          coreSkill: 'explosive two-foot arm-swing take-off and low-hip shuttle turnaround',
          activeGame: '4-Station NAPFA Partner Relay',
          equipment: '4 jump mats, 8 wooden shuttle blocks, stopwatches, cones',
          assessmentFocus: 'Peer-recorded form checklist for balanced two-foot landing',
          formationKind: 'relay_lanes',
          formationLabel: '4-Lane Fitness Circuit',
          imageKeywords: ['bật', 'nhảy', 'chạy', 'tiếp sức']
        }
      ],
      middle: [
        {
          id: 'sg-m1',
          weekRange: 'Term 1 · Wk 1–8',
          strand: 'Net-Barrier Games (GCA)',
          unitTitle: 'Badminton Overhead Clear & Court Recovery',
          lessonTitle: 'Creating Space With Deep Clear & Drop Combination',
          gradeRange: 'Secondary 1–2',
          durationMin: 50,
          coreSkill: 'split-step readiness, high overhead contact point, and fast base recovery',
          activeGame: 'Half-Court Front-Back Space Game',
          equipment: '20 rackets, 24 shuttlecocks, 4 badminton nets, floor dots',
          assessmentFocus: 'GCA Decision Check: moves opponent deep before playing short drop',
          formationKind: 'two_facing',
          formationLabel: 'Half-Court Badminton Pairs',
          imageKeywords: ['cầu', 'nhảy', 'chạy']
        },
        {
          id: 'sg-m2',
          weekRange: 'Term 2 · Wk 1–8',
          strand: 'Territorial-Invasion Games',
          unitTitle: 'Floorball / Basketball Transition Offense',
          lessonTitle: 'Give-and-Go Penetration & Defensive Help Shape',
          gradeRange: 'Secondary 2–4',
          durationMin: 50,
          coreSkill: 'head-up dribbling, angled support runs, and vocal defensive switching',
          activeGame: '4v4 Four-Gate Transition Scrimmage',
          equipment: '10 basketballs or floorball sticks/balls, 20 cones, scrimmage vests',
          assessmentFocus: 'Team rubric on spacing width and quick defensive recovery',
          formationKind: 'relay_lanes',
          formationLabel: '4v4 Half-Court Grids',
          imageKeywords: ['bóng', 'chuyền', 'dẫn']
        }
      ],
      high: [
        {
          id: 'sg-h1',
          weekRange: 'Term 1 · Wk 1–10',
          strand: 'Personal Fitness & Lifelong Sport',
          unitTitle: 'FITT Aerobic Conditioning & NAPFA 2.4km Pacing',
          lessonTitle: 'Interval Pacing Strategy & Heart-Rate Zone Self-Regulation',
          gradeRange: 'JC 1–2 / Pre-U',
          durationMin: 60,
          coreSkill: 'negative-split lap pacing, rhythmic breathing, and RPE heart-rate monitoring',
          activeGame: '4×400m Target-Pace Team Relay',
          equipment: '400m track or marked 200m loop, interval timer, pacing cones, clipboards',
          assessmentFocus: 'Personal 6-week FITT training log with realistic NAPFA target',
          formationKind: 'circle',
          formationLabel: 'Track Pacing Lanes',
          imageKeywords: ['chạy', 'khởi động', 'thể dục']
        }
      ]
    }
  },
  {
    code: 'ph',
    name: 'Philippines',
    shortName: 'Philippines',
    flag: '🇵🇭',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Department of Education (DepEd Philippines)',
    curriculumName: 'DepEd MATATAG / K–12 Physical Education & Health (PEH)',
    curriculumShort: 'DepEd MATATAG PEH',
    gradeSystem: {
      primary: 'Elementary (Grades 1–6)',
      middle: 'Junior High (Grades 7–10)',
      high: 'Senior High PEH 1–4 (Grades 11–12)'
    },
    termStructure: '4 Quarters (Q1–Q4)',
    typicalDuration: '40–60 min / session',
    fitnessStandard: 'DepEd Revised Physical Fitness Test (BMI, Zipper Test, 3-Min Step Test, Push-Up, Basic Plank, Hexagon Agility, Standing Long Jump)',
    signatureSports: ['Larong Lahi (Patintero, Tumbang Preso)', 'Arnis', 'Basketball', 'Volleyball', 'Badminton', 'Philippine Folk Dance'],
    defaultSchoolName: 'DepEd Elementary & High School',
    defaultDepartmentName: 'MAPEH / PE & Health Department',
    overviewSummary:
      'Aligned with DepEd MATATAG and K–12 MAPEH/PEH competencies across Movement Skills, Larong Lahi traditional Filipino games, Arnis, Philippine Folk Dance, Team Sports, and DepEd PFT.',
    strands: [
      {
        code: 'Q1',
        title: 'Body Management & Movement Skills',
        description: 'Locomotor, non-locomotor, posture, and DepEd Physical Fitness Test baseline.'
      },
      {
        code: 'Q2',
        title: 'Larong Lahi & Invasion / Target Games',
        description: 'Traditional Filipino games (Patintero, Tumbang Preso, Luksong Tinik) & tactical play.'
      },
      {
        code: 'Q3',
        title: 'Rhythms, Philippine Folk & Festival Dances',
        description: 'Fundamental dance positions, rhythmic timing, and cultural appreciation.'
      },
      {
        code: 'Q4',
        title: 'Dual, Combative (Arnis) & Team Sports',
        description: 'Arnis 12 basic strikes/blocks, basketball, volleyball, badminton, and active wellness.'
      }
    ],
    units: {
      primary: [
        {
          id: 'ph-p1',
          weekRange: 'Quarter 1 · Wk 1–6',
          strand: 'Body Management & Fitness',
          unitTitle: 'DepEd Physical Fitness & Posture Foundations',
          lessonTitle: 'Dynamic Warm-Up, Hexagon Agility & Core Plank Form',
          gradeRange: 'Grades 1–6',
          durationMin: 40,
          coreSkill: 'neutral spine plank stability, quick light-footed hexagon hops, and safe warm-up pacing',
          activeGame: '4-Station DepEd Fitness Passport Challenge',
          equipment: 'Floor tape hexagons, exercise mats, stopwatches, cones, whistle',
          assessmentFocus: 'DepEd PFT Partner Scorecard & Effort Reflection',
          formationKind: 'four_rows',
          formationLabel: '4-Row MAPEH Court Setup',
          imageKeywords: ['thể dục', 'nhảy', 'bụng', 'khởi động']
        },
        {
          id: 'ph-p2',
          weekRange: 'Quarter 2 · Wk 1–8',
          strand: 'Larong Lahi (Traditional Filipino Games)',
          unitTitle: 'Invasion & Agility Through Patintero',
          lessonTitle: 'Feinting, Acceleration & Cooperative Line Tagging (Patintero)',
          gradeRange: 'Grades 4–6',
          durationMin: 40,
          coreSkill: 'low athletic center of gravity, quick feint step, and team spatial communication',
          activeGame: 'Modified 4-Line Patintero Fair-Play Tournament',
          equipment: 'Chalk or floor tape for 4-box Patintero grid, cones, team wristbands, whistle',
          assessmentFocus: 'MAPEH Rubric: agility, rule adherence, and respectful sportsmanship',
          formationKind: 'relay_lanes',
          formationLabel: 'Patintero 4-Zone Court Grid',
          imageKeywords: ['chạy', 'trò chơi', 'tiếp sức']
        },
        {
          id: 'ph-p3',
          weekRange: 'Quarter 3 · Wk 1–8',
          strand: 'Rhythms & Folk Dance',
          unitTitle: 'Fundamental Arm & Foot Positions in Folk Dance',
          lessonTitle: '5 Fundamental Dance Positions & 2/4 Time Step Combinations',
          gradeRange: 'Grades 3–6',
          durationMin: 40,
          coreSkill: 'graceful rounded arm positions, erect posture, and crisp 1-2-3 rhythmic footwork',
          activeGame: 'Partner Folk-Step Mirror Showcase',
          equipment: 'Bluetooth speaker, Philippine folk rhythm track, spacing cones',
          assessmentFocus: 'Rhythmic accuracy and posture rubric (1–4 scale)',
          formationKind: 'semi_circle',
          formationLabel: 'Folk Dance Showcase Arc',
          imageKeywords: ['vươn thở', 'tay', 'chân', 'nhịp']
        }
      ],
      middle: [
        {
          id: 'ph-m1',
          weekRange: 'Quarter 2 · Wk 1–8',
          strand: 'Combative & Dual Sports (Arnis)',
          unitTitle: 'Arnis Fundamentals: Stances, Courtesy & Strikes 1–6',
          lessonTitle: 'Pugay Courtesy, Forward Stance & Controlled 6-Strike Drill',
          gradeRange: 'Grades 7–10',
          durationMin: 50,
          coreSkill: 'respectful Pugay bow, balanced forward stance, and safe controlled baton path',
          activeGame: 'Partner Mirror Strike-and-Block Sequence (No Contact)',
          equipment: 'Foam-padded or rattan Arnis sticks (1 per student), 2m spacing cones, whistle',
          assessmentFocus: 'Safety discipline, stance stability, and accurate target angles 1–6',
          formationKind: 'four_rows',
          formationLabel: 'Wide-Spaced Arnis Rows (2.5m)',
          imageKeywords: ['đội hình', 'tay', 'chân']
        },
        {
          id: 'ph-m2',
          weekRange: 'Quarter 3 · Wk 1–8',
          strand: 'Team Sports (Basketball & Volleyball)',
          unitTitle: 'Basketball Passing, Layups & 3v3 Half-Court Play',
          lessonTitle: 'Chest/Bounce Pass Progression & Right-Side Layup Footwork',
          gradeRange: 'Grades 7–10',
          durationMin: 50,
          coreSkill: 'two-step layup rhythm (right-left-up), soft backboard touch, and vocal calling',
          activeGame: '3v3 Half-Court Pass-First Challenge',
          equipment: '12 basketballs, court cones, scrimmage pinnies, whistle',
          assessmentFocus: 'Skill checklist + teamwork sportsmanship self-rating',
          formationKind: 'two_facing',
          formationLabel: 'Half-Court Basketball Lanes',
          imageKeywords: ['bóng', 'chuyền', 'ném']
        }
      ],
      high: [
        {
          id: 'ph-h1',
          weekRange: 'PEH 1–4 · Semester 1',
          strand: 'Health-Optimizing PE (HOPE)',
          unitTitle: 'HOPE Personal Aerobic & Muscle-Strengthening Plan',
          lessonTitle: 'Designing a 4-Week FITT Exercise Prescription & RPE Check',
          gradeRange: 'Grades 11–12',
          durationMin: 60,
          coreSkill: 'accurate target heart-rate calculation, safe exercise sequencing, and workload progression',
          activeGame: 'Squad Circuit Execution & Heart-Rate Recovery Lab',
          equipment: 'Exercise mats, jump ropes, agility cones, interval timer, HOPE log sheets',
          assessmentFocus: 'DepEd HOPE Performance Task: completed FITT weekly workout plan',
          formationKind: 'circle',
          formationLabel: '6-Station HOPE Fitness Circuit',
          imageKeywords: ['thể dục', 'bụng', 'chạy']
        }
      ]
    }
  },
  {
    code: 'my',
    name: 'Malaysia',
    shortName: 'Malaysia',
    flag: '🇲🇾',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Ministry of Education Malaysia (KPM)',
    curriculumName: 'KSSR & KSSM Pendidikan Jasmani & Kesihatan (PJPK)',
    curriculumShort: 'KPM KSSR / KSSM PJPK',
    gradeSystem: {
      primary: 'Primary Tahun 1–6 (KSSR)',
      middle: 'Lower Sec Tingkatan 1–3 (KSSM)',
      high: 'Upper Sec Tingkatan 4–5 (KSSM)'
    },
    termStructure: '2 Semesters · 42 Weeks',
    typicalDuration: '30–60 min / period',
    fitnessStandard: 'SEGAK National Fitness Battery (BMI, Naik Turun Bangku 3-Min Step, Tekan Tubi, Ringkuk Tubi Separa, Jangkauan Melunjur)',
    signatureSports: ['Badminton', 'Sepak Takraw', 'Football', 'Netball', 'Hockey', 'Athletics'],
    defaultSchoolName: 'Sekolah Kebangsaan / International School Malaysia',
    defaultDepartmentName: 'PJPK / Physical Education Unit',
    overviewSummary:
      'Follows KPM KSSR (Primary) and KSSM (Secondary) PJPK standards covering Kemahiran Pergerakan, Invasion/Net/Striking Games, Sepak Takraw & Badminton, Athletics, and SEGAK fitness testing.',
    strands: [
      {
        code: 'M1',
        title: 'Kemahiran Pergerakan & Gimnastik',
        description: 'Fundamental movement patterns, balance, jumps, and safe gymnastic control.'
      },
      {
        code: 'M2',
        title: 'Permainan Kategori Serangan & Jaring',
        description: 'Invasion games (Football, Netball, Hockey) and Net/Wall sports (Badminton, Sepak Takraw).'
      },
      {
        code: 'M3',
        title: 'Olahraga Asas & Rekreasi',
        description: 'Track sprints, relays, jumping mechanics, and outdoor cooperative problem-solving.'
      },
      {
        code: 'M4',
        title: 'Kecergasan Fizikal (SEGAK)',
        description: 'Cardiorespiratory endurance, flexibility, muscular strength, and healthy lifestyle habits.'
      }
    ],
    units: {
      primary: [
        {
          id: 'my-p1',
          weekRange: 'Sem 1 · Wk 1–6',
          strand: 'Gimnastik Asas & Pergerakan',
          unitTitle: 'Dynamic Balance, Hopping & Landing Mechanics',
          lessonTitle: 'Static Support Balances & Controlled Two-Foot Landings',
          gradeRange: 'Tahun 1–3',
          durationMin: 35,
          coreSkill: 'core tension during 5-second balances and knee-bent quiet landing ("motorcycle stance")',
          activeGame: 'Balance Island Hopping Relay',
          equipment: '10 gym mats, 16 floor spots, low balance strips, whistle',
          assessmentFocus: 'KSSR Performance Level (TP 1–6) observation checklist',
          formationKind: 'four_rows',
          formationLabel: '4-Mat Gymnastics Stations',
          imageKeywords: ['thăng bằng', 'nhảy', 'bật', 'thể dục']
        },
        {
          id: 'my-p2',
          weekRange: 'Sem 1 · Wk 12–18',
          strand: 'Permainan Kategori Jaring',
          unitTitle: 'Badminton Underhand & Forehand Rally Foundations',
          lessonTitle: 'Shake-Hands Grip, Shuttle Drop-Feed & Continuous Rally',
          gradeRange: 'Tahun 4–6',
          durationMin: 40,
          coreSkill: 'relaxed V-grip control, eyes tracking cork, and smooth upward racket sweep',
          activeGame: 'Cooperative 10-Hit Partner Shuttle Streak',
          equipment: '20 junior rackets, 24 shuttlecocks, net or court tape, whistle',
          assessmentFocus: 'KSSR TP rubric: controlled forehand contact and ready stance',
          formationKind: 'two_facing',
          formationLabel: 'Facing Shuttle Rally Lanes',
          imageKeywords: ['tay', 'chân', 'trò chơi']
        },
        {
          id: 'my-p3',
          weekRange: 'Sem 2 · Wk 1–6',
          strand: 'Kecergasan Fizikal (SEGAK)',
          unitTitle: 'SEGAK Fitness Preparation & Safe Technique',
          lessonTitle: '3-Minute Step Cadence, Partial Curl-Up & Sit-and-Reach',
          gradeRange: 'Tahun 4–6',
          durationMin: 35,
          coreSkill: '96-BPM step rhythm, steady breathing on curl-ups, and smooth hamstring stretch',
          activeGame: 'SEGAK Partner Coaching Circuit',
          equipment: '30cm step benches, metronome audio (96 BPM), mats, sit-and-reach box',
          assessmentFocus: 'SEGAK Baseline Form & Score Recording',
          formationKind: 'circle',
          formationLabel: '4-Zone SEGAK Assessment Loop',
          imageKeywords: ['bụng', 'chân', 'khởi động']
        }
      ],
      middle: [
        {
          id: 'my-m1',
          weekRange: 'Sem 1 · Wk 5–12',
          strand: 'Permainan Kategori Jaring',
          unitTitle: 'Sepak Takraw Inside-Foot Control (Sepak Sila)',
          lessonTitle: 'Sepak Sila Ball Control, Partner Juggle & Service Circle',
          gradeRange: 'Tingkatan 1–3',
          durationMin: 50,
          coreSkill: 'horizontal inside-foot contact surface, relaxed ankle lift, and balanced support knee',
          activeGame: '4-Player Cooperative Takraw Keep-Up Circle',
          equipment: '12 synthetic Sepak Takraw balls (soft training balls for beginners), cones, whistle',
          assessmentFocus: 'KSSM TP rubric: 5 consecutive controlled Sepak Sila touches',
          formationKind: 'circle',
          formationLabel: 'Small-Group Takraw Circles',
          imageKeywords: ['bóng', 'chân', 'thăng bằng']
        }
      ],
      high: [
        {
          id: 'my-h1',
          weekRange: 'Sem 1 · Wk 1–10',
          strand: 'Permainan Kategori Serangan',
          unitTitle: 'Football / Netball Tactical Formations & Pressing',
          lessonTitle: 'Width in Attack, Triangle Support & Compact Defense',
          gradeRange: 'Tingkatan 4–5',
          durationMin: 60,
          coreSkill: 'first-touch directional control, scanning before receiving, and coordinated team press',
          activeGame: '5v5 Two-Goal Tactical Conditioned Match',
          equipment: '10 footballs/netballs, 24 cones, 2 mini-goals, colored bibs',
          assessmentFocus: 'KSSM Tactical Understanding & Leadership Observation',
          formationKind: 'relay_lanes',
          formationLabel: '5v5 Tactical Court Grid',
          imageKeywords: ['bóng', 'chuyền', 'chạy']
        }
      ]
    }
  },
  {
    code: 'id',
    name: 'Indonesia',
    shortName: 'Indonesia',
    flag: '🇮🇩',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Kemendikbudristek Indonesia',
    curriculumName: 'Kurikulum Merdeka — PJOK (Fase A–F)',
    curriculumShort: 'Kurikulum Merdeka PJOK',
    gradeSystem: {
      primary: 'SD Fase A–C (Grades 1–6)',
      middle: 'SMP Fase D (Grades 7–9)',
      high: 'SMA/SMK Fase E–F (Grades 10–12)'
    },
    termStructure: '2 Semesters · 36 Weeks',
    typicalDuration: '35–45 min / JP',
    fitnessStandard: 'TKJI / Kebugaran Jasmani (Sprint, Pull-Up/Hang, Sit-Up, Vertical Jump, Endurance Run) & Profil Pelajar Pancasila',
    signatureSports: ['Badminton (Bulu Tangkis)', 'Football (Sepak Bola)', 'Volleyball', 'Pencak Silat', 'Athletics', 'Senam Berirama'],
    defaultSchoolName: 'SD / SMP / SMA International School Indonesia',
    defaultDepartmentName: 'PJOK / Physical Education Department',
    overviewSummary:
      'Structured around Kurikulum Merdeka Capaian Pembelajaran (CP) for Fase A–F, blending Pola Gerak Dasar, Invasion/Net/Field games, Pencak Silat, Senam Lantai, and Profil Pelajar Pancasila character values.',
    strands: [
      {
        code: 'E1',
        title: 'Terampil Bergerak (Movement Skill Mastery)',
        description: 'Locomotor, non-locomotor, manipulative, and sport-specific technique progressions.'
      },
      {
        code: 'E2',
        title: 'Belajar Melalui Gerak (Tactics & Cooperation)',
        description: 'Applying game strategies, fair play, and Gotong Royong teamwork in modified sports.'
      },
      {
        code: 'E3',
        title: 'Bergaya Hidup Aktif (Active Lifestyle)',
        description: 'Physical fitness components, safe warm-up/cool-down, and lifelong wellness habits.'
      },
      {
        code: 'E4',
        title: 'Memilih Hidup yang Menyehatkan',
        description: 'Nutrition, safety awareness, injury prevention, and healthy decision-making.'
      }
    ],
    units: {
      primary: [
        {
          id: 'id-p1',
          weekRange: 'Sem 1 · Fase A–B',
          strand: 'Pola Gerak Dasar',
          unitTitle: 'Lokomotor, Non-Lokomotor & Manipulatif Kombinasi',
          lessonTitle: 'Walking, Running, Jumping & Soft Ball Throwing Circuit',
          gradeRange: 'Grades 1–4 (Fase A–B)',
          durationMin: 35,
          coreSkill: 'coordinated arm-leg swing, safe obstacle clearance, and overhand ball aim',
          activeGame: 'Gotong Royong Ball-Transfer Obstacle Relay',
          equipment: '12 soft foam balls, 16 cones, 4 target hoops, whistle',
          assessmentFocus: 'Asesmen Formatif PJOK: movement fluency & cooperative attitude',
          formationKind: 'relay_lanes',
          formationLabel: '4-Lane Pola Gerak Circuit',
          imageKeywords: ['chạy', 'bật', 'ném', 'bóng']
        },
        {
          id: 'id-p2',
          weekRange: 'Sem 2 · Fase C',
          strand: 'Permainan Invasi & Net',
          unitTitle: 'Mini-Volleyball Underhand Pass & Teamwork',
          lessonTitle: 'Forearm Passing Platform (Passing Bawah) & Partner Rally',
          gradeRange: 'Grades 5–6 (Fase C)',
          durationMin: 40,
          coreSkill: 'straight locked forearms, knees bent low, and upward leg-driven lift',
          activeGame: '4v4 Catch-and-Pass Mini Volleyball',
          equipment: '12 lightweight youth volleyballs, low net/rope, court tape, whistle',
          assessmentFocus: 'CP Fase C Check: consistent forearm contact and positive peer calls',
          formationKind: 'two_facing',
          formationLabel: 'Facing Partner Passing Lines',
          imageKeywords: ['bóng', 'chuyền', 'tay']
        }
      ],
      middle: [
        {
          id: 'id-m1',
          weekRange: 'Sem 1 · Fase D',
          strand: 'Bela Diri Tradisional (Pencak Silat)',
          unitTitle: 'Pencak Silat Stances (Kuda-Kuda) & Footwork (Langkah)',
          lessonTitle: 'Balanced Kuda-Kuda Stances, Defensive Parry & Respectful Salute',
          gradeRange: 'SMP Grades 7–9 (Fase D)',
          durationMin: 45,
          coreSkill: 'rooted center of gravity, clean directional footwork, and disciplined self-control',
          activeGame: 'Synchronized 8-Count Kuda-Kuda Group Form',
          equipment: 'Open clean floor/mats, 2m spacing cones, whistle',
          assessmentFocus: 'Profil Pelajar Pancasila: Mandiri (discipline) & stance balance rubric',
          formationKind: 'four_rows',
          formationLabel: '4-Row Pencak Silat Formation',
          imageKeywords: ['đội hình', 'chân', 'thăng bằng']
        }
      ],
      high: [
        {
          id: 'id-h1',
          weekRange: 'Sem 1 · Fase E–F',
          strand: 'Permainan Net (Bulu Tangkis)',
          unitTitle: 'Badminton Doubles Rotation & Smash Defense',
          lessonTitle: 'Front-Back Attack vs. Side-by-Side Defensive Positioning',
          gradeRange: 'SMA Grades 10–12 (Fase E–F)',
          durationMin: 45,
          coreSkill: 'seamless doubles role switching, crisp net interception, and defensive lift depth',
          activeGame: 'Doubles Rotation 11-Point Conditioned Match',
          equipment: '20 badminton rackets, 24 shuttlecocks, 2–4 regulation courts',
          assessmentFocus: 'Tactical peer assessment on doubles communication and court coverage',
          formationKind: 'two_facing',
          formationLabel: 'Doubles Court Rotation Grid',
          imageKeywords: ['chạy', 'nhảy', 'trò chơi']
        }
      ]
    }
  },
  {
    code: 'th',
    name: 'Thailand',
    shortName: 'Thailand',
    flag: '🇹🇭',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Ministry of Education Thailand (OBEC)',
    curriculumName: 'Basic Education Core Curriculum B.E. 2551 — Health & PE',
    curriculumShort: 'MOE Thailand PE (B.E. 2551)',
    gradeSystem: {
      primary: 'Prathom 1–6 (P1–P6)',
      middle: 'Matthayom 1–3 (M1–M3)',
      high: 'Matthayom 4–6 (M4–M6)'
    },
    termStructure: '2 Semesters · 40 Weeks',
    typicalDuration: '50 min / period',
    fitnessStandard: 'Department of Physical Education (DPE) Youth Fitness Test (Sit & Reach, Push-Up, Sit-Up, 50m Sprint, Distance Run)',
    signatureSports: ['Sepak Takraw', 'Volleyball', 'Badminton', 'Football', 'Thai Folk Games', 'Muay Thai Fitness Basics'],
    defaultSchoolName: 'Thai International & Bilingual School',
    defaultDepartmentName: 'Health & Physical Education Department',
    overviewSummary:
      'Aligned with Thailand Basic Education Core Curriculum Strand 3 (Movement, Thai & International Sports) and Strand 4 (Health Strengthening, Fitness Capacity & Sportsmanship).',
    strands: [
      {
        code: 'PE3.1',
        title: 'Movement, Physical Exercises & Thai Games',
        description: 'Fundamental movement, Thai folk games, rhythmic exercise, and coordination.'
      },
      {
        code: 'PE3.2',
        title: 'Individual & Team Sports Mastery',
        description: 'Sepak Takraw, Volleyball, Badminton, Football, Athletics, and rule fair play.'
      },
      {
        code: 'PE4.1',
        title: 'Health Strengthening & Fitness Capacity',
        description: 'Youth fitness testing, injury prevention, hydration, and active lifestyle design.'
      }
    ],
    units: {
      primary: [
        {
          id: 'th-p1',
          weekRange: 'Sem 1 · Wk 1–8',
          strand: 'Strand 3 · PE 3.1',
          unitTitle: 'Body Control, Rhythm & Thai Active Folk Games',
          lessonTitle: 'Agility Chasing, Quick Footwork & Cooperative Tag Games',
          gradeRange: 'Prathom 1–6',
          durationMin: 45,
          coreSkill: 'quick acceleration, safe peripheral vision, and fair rule respect',
          activeGame: 'Ngu Kin Hang (Snake Catches Tail) Cooperative Chain',
          equipment: 'Boundary cones, team sashes, whistle, open court',
          assessmentFocus: 'Strand 3.1 rubric: teamwork, agility, and positive spirit',
          formationKind: 'circle',
          formationLabel: 'Open Court Circle & Chains',
          imageKeywords: ['trò chơi', 'chạy', 'nhảy']
        }
      ],
      middle: [
        {
          id: 'th-m1',
          weekRange: 'Sem 1 · Wk 5–12',
          strand: 'Strand 3 · PE 3.2',
          unitTitle: 'Volleyball Forearm Pass, Overhead Set & Rally Flow',
          lessonTitle: 'Three-Touch Court Sequence (Receive – Set – Free Ball)',
          gradeRange: 'Matthayom 1–3',
          durationMin: 50,
          coreSkill: 'low ready stance, angled forearm platform, and high target setting',
          activeGame: '6v6 Cooperative 3-Touch Rally Ladder',
          equipment: '12 soft volleyballs, regulation net, cones, whistle',
          assessmentFocus: 'PE 3.2 Skill & Teamwork Assessment Sheet',
          formationKind: 'two_facing',
          formationLabel: '6v6 Court Rotation Zones',
          imageKeywords: ['bóng', 'chuyền', 'tay']
        }
      ],
      high: [
        {
          id: 'th-h1',
          weekRange: 'Sem 2 · Wk 1–10',
          strand: 'Strand 4 · PE 4.1',
          unitTitle: 'Aerobic Boxing-Fitness & Personal Wellness Conditioning',
          lessonTitle: 'Non-Contact Muay Thai Shadow Footwork & Interval Circuit',
          gradeRange: 'Matthayom 4–6',
          durationMin: 50,
          coreSkill: 'balanced guard stance, rhythmic footwork cadence, and safe aerobic heart-rate control',
          activeGame: '4-Round Partner Pad-Free Shadow Conditioning Circuit',
          equipment: 'Interval timer, floor spot markers, jump ropes, mats, speaker',
          assessmentFocus: 'DPE Fitness Self-Tracking & Safe Form Checklist',
          formationKind: 'four_rows',
          formationLabel: 'Wide-Spaced Conditioning Grid',
          imageKeywords: ['thể dục', 'chạy', 'tay', 'chân']
        }
      ]
    }
  },
  {
    code: 'bn',
    name: 'Brunei Darussalam',
    shortName: 'Brunei',
    flag: '🇧🇳',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Ministry of Education Brunei (MOE SPN21)',
    curriculumName: 'SPN21 National Physical Education Curriculum',
    curriculumShort: 'MOE Brunei SPN21 PE',
    gradeSystem: {
      primary: 'Primary Year 1–6',
      middle: 'Lower Secondary Year 7–8',
      high: 'Upper Secondary Year 9–11'
    },
    termStructure: '4 Terms · 40 Weeks',
    typicalDuration: '30–60 min / period',
    fitnessStandard: 'Brunei National Physical Fitness Assessment (Endurance, Flexibility, Agility & Core Strength)',
    signatureSports: ['Badminton', 'Netball', 'Football', 'Sepak Takraw', 'Athletics', 'Swimming'],
    defaultSchoolName: 'Brunei Primary & Secondary School',
    defaultDepartmentName: 'Physical Education Department (SPN21)',
    overviewSummary:
      'Supports Brunei SPN21 holistic education outcomes through Fundamental Motor Skills, Net & Court Sports (Netball, Badminton, Football, Sepak Takraw), Athletics, and active lifelong wellness.',
    strands: [
      {
        code: 'SP1',
        title: 'Fundamental Motor & Gymnastics Skills',
        description: 'Locomotor fluency, body balance, spatial safety, and rhythmic movement.'
      },
      {
        code: 'SP2',
        title: 'Games & Sports Skills',
        description: 'Netball, Badminton, Football, Sepak Takraw, and cooperative fair play.'
      },
      {
        code: 'SP3',
        title: 'Health-Related Fitness & Active Living',
        description: 'Warm-up science, fitness circuits, hydration, and personal wellness.'
      }
    ],
    units: {
      primary: [
        {
          id: 'bn-p1',
          weekRange: 'Term 1 · Wk 1–6',
          strand: 'Fundamental Motor Skills',
          unitTitle: 'Throwing, Catching & Target Coordination',
          lessonTitle: 'Underhand/Overhand Throw & Cushion Catch Progression',
          gradeRange: 'Year 1–6',
          durationMin: 35,
          coreSkill: 'opposite-foot step, eye tracking, and soft give-with-the-ball catch',
          activeGame: 'Target Hoop Team Points Challenge',
          equipment: '16 soft balls/beanbags, 8 target hoops, cones, whistle',
          assessmentFocus: 'SPN21 Fundamental Manipulation Checklist',
          formationKind: 'two_facing',
          formationLabel: 'Facing Partner Throw Lanes',
          imageKeywords: ['bóng', 'ném', 'chuyền']
        }
      ],
      middle: [
        {
          id: 'bn-m1',
          weekRange: 'Term 2 · Wk 1–8',
          strand: 'Court & Invasion Games',
          unitTitle: 'Netball / Basketball Footwork & Pivot Passing',
          lessonTitle: '1-2 Landing Stop, Pivot Control & Fast Chest Pass',
          gradeRange: 'Year 7–8',
          durationMin: 45,
          coreSkill: 'clean landing footwork without stepping, protected pivot, and crisp chest pass',
          activeGame: '5v5 End-Zone Netball Possession Game',
          equipment: '10 netballs/basketballs, bibs, court cones, whistle',
          assessmentFocus: 'Footwork rule compliance & off-the-ball driving',
          formationKind: 'relay_lanes',
          formationLabel: 'Court Zone Passing Grid',
          imageKeywords: ['bóng', 'chuyền', 'chạy']
        }
      ],
      high: [
        {
          id: 'bn-h1',
          weekRange: 'Term 3 · Wk 1–8',
          strand: 'Athletics & Fitness',
          unitTitle: 'Track Sprinting & 4×100m Relay Hand-Offs',
          lessonTitle: 'Drive Phase Mechanics & Downsweep Baton Exchange',
          gradeRange: 'Year 9–11',
          durationMin: 50,
          coreSkill: 'explosive first 15m drive and blind exchange timing inside 20m zone',
          activeGame: '4×50m Timed Relay Zone Competition',
          equipment: '6 relay batons, track cones, stopwatches, whistle',
          assessmentFocus: 'Timed relay hand-off smoothness & team feedback',
          formationKind: 'relay_lanes',
          formationLabel: '4-Lane Track Relay Zones',
          imageKeywords: ['chạy', 'tiếp sức', 'khởi động']
        }
      ]
    }
  },
  {
    code: 'kh',
    name: 'Cambodia',
    shortName: 'Cambodia',
    flag: '🇰🇭',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Ministry of Education, Youth and Sport (MoEYS Cambodia)',
    curriculumName: 'MoEYS National Physical Education & Sports Curriculum',
    curriculumShort: 'MoEYS Cambodia PE',
    gradeSystem: {
      primary: 'Primary Grades 1–6',
      middle: 'Lower Secondary Grades 7–9',
      high: 'Upper Secondary Grades 10–12'
    },
    termStructure: '2 Semesters · 38 Weeks',
    typicalDuration: '45 min / lesson',
    fitnessStandard: 'MoEYS Youth Physical Fitness & Morning Exercise Standard',
    signatureSports: ['Volleyball', 'Football', 'Track & Field', 'Morning Calisthenics', 'Khmer Traditional Games (Chol Chhoung, Teanh Prot)'],
    defaultSchoolName: 'Cambodia Primary & Secondary School',
    defaultDepartmentName: 'Physical Education & Sports Department',
    overviewSummary:
      'Aligned with MoEYS Cambodia priorities combining structured morning calisthenics, track and field, volleyball, football, and vibrant Khmer traditional cooperative games.',
    strands: [
      {
        code: 'KH1',
        title: 'Calisthenics, Formations & Posture',
        description: 'Orderly squad alignment, rhythmic 2×8 calisthenics, and healthy posture.'
      },
      {
        code: 'KH2',
        title: 'Athletics & Khmer Traditional Games',
        description: 'Sprinting, jumping, relays, and cultural games (Chol Chhoung, Teanh Prot).'
      },
      {
        code: 'KH3',
        title: 'Team Sports & Youth Wellness',
        description: 'Volleyball, football fundamentals, fair play, and active community health.'
      }
    ],
    units: {
      primary: [
        {
          id: 'kh-p1',
          weekRange: 'Sem 1 · Wk 1–8',
          strand: 'Calisthenics & Khmer Games',
          unitTitle: 'Morning Calisthenics & Cooperative Agility Games',
          lessonTitle: 'Synchronized 2×8 Full-Body Warm-Up & Shuttle Relay',
          gradeRange: 'Grades 1–6',
          durationMin: 40,
          coreSkill: 'clean posture on count, rhythmic arm-leg movement, and enthusiastic teamwork',
          activeGame: 'Chol Chhoung Soft-Toss & Agility Relay',
          equipment: 'Soft knotted scarves/foam balls, 12 boundary cones, whistle',
          assessmentFocus: 'Observation of posture, timing, and cooperative fair play',
          formationKind: 'four_rows',
          formationLabel: '4-Row Schoolyard Formation',
          imageKeywords: ['thể dục', 'vươn thở', 'đội hình', 'trò chơi']
        }
      ],
      middle: [
        {
          id: 'kh-m1',
          weekRange: 'Sem 1 · Wk 6–14',
          strand: 'Team Sports',
          unitTitle: 'Volleyball & Football Fundamental Passing',
          lessonTitle: 'Inside-Foot Football Control & Partner Triangle Passes',
          gradeRange: 'Grades 7–9',
          durationMin: 45,
          coreSkill: 'planted non-kicking foot beside ball, crisp inside-foot pass, and soft first touch',
          activeGame: '4v4 Cone-Gate Passing Game',
          equipment: '10 footballs, 16 cones, colored bibs, whistle',
          assessmentFocus: 'Passing accuracy & supportive team calling',
          formationKind: 'two_facing',
          formationLabel: 'Triangle Passing Grids',
          imageKeywords: ['bóng', 'chuyền', 'dẫn']
        }
      ],
      high: [
        {
          id: 'kh-h1',
          weekRange: 'Sem 2 · Wk 1–10',
          strand: 'Athletics & Fitness',
          unitTitle: '60m/100m Sprint Mechanics & Long Jump Approach',
          lessonTitle: 'Explosive Crouch Start & Rhythmic Acceleration Stride',
          gradeRange: 'Grades 10–12',
          durationMin: 45,
          coreSkill: '45-degree drive lean, active knee lift, and relaxed shoulder swing',
          activeGame: '4×50m Squad Pursuit Relay',
          equipment: 'Track lanes/cones, 4 relay batons, stopwatch, whistle',
          assessmentFocus: 'Biomechanical sprint checklist & timed improvement',
          formationKind: 'relay_lanes',
          formationLabel: '4-Lane Sprint Track',
          imageKeywords: ['chạy', 'bật', 'nhảy']
        }
      ]
    }
  },
  {
    code: 'la',
    name: 'Laos',
    shortName: 'Laos',
    flag: '🇱🇦',
    region: 'Southeast Asia · ASEAN',
    ministryName: 'Ministry of Education and Sports (MoES Laos)',
    curriculumName: 'MoES National Physical Education Curriculum',
    curriculumShort: 'MoES Laos PE',
    gradeSystem: {
      primary: 'Primary Grades 1–5',
      middle: 'Lower Secondary Grades 6–9',
      high: 'Upper Secondary Grades 10–12'
    },
    termStructure: '2 Semesters · 36 Weeks',
    typicalDuration: '45 min / lesson',
    fitnessStandard: 'MoES Youth Movement, Agility & Endurance Standards',
    signatureSports: ['Sepak Takraw (Katow)', 'Football', 'Volleyball', 'Track & Field', 'Calisthenics'],
    defaultSchoolName: 'Lao Primary & Secondary School',
    defaultDepartmentName: 'Physical Education & Sports Unit',
    overviewSummary:
      'Designed around MoES Laos school PE foundations: marching and calisthenics, athletics, Katow (Sepak Takraw), football, volleyball, and inclusive youth fitness.',
    strands: [
      {
        code: 'LAO1',
        title: 'Formations, Marching & Calisthenics',
        description: 'Class organization, healthy posture, and rhythmic group exercises.'
      },
      {
        code: 'LAO2',
        title: 'Athletics & Active Relays',
        description: 'Running mechanics, jumping coordination, and cooperative team relays.'
      },
      {
        code: 'LAO3',
        title: 'Katow (Sepak Takraw) & Team Sports',
        description: 'Foot-eye coordination in Katow, football, volleyball, and fair play.'
      }
    ],
    units: {
      primary: [
        {
          id: 'la-p1',
          weekRange: 'Sem 1 · Wk 1–8',
          strand: 'Calisthenics & Coordination',
          unitTitle: 'Formations, Posture & Rhythmic Warm-Up',
          lessonTitle: 'Line Alignment, Arm-Leg Calisthenics & Cone Agility Relay',
          gradeRange: 'Grades 1–5',
          durationMin: 40,
          coreSkill: 'orderly spacing, synchronized 2×8 rhythm, and safe cone-turn footwork',
          activeGame: '4-Lane Shuttle Cone Relay',
          equipment: '16 cones, whistle, open school courtyard',
          assessmentFocus: 'Posture alignment & enthusiastic group participation',
          formationKind: 'four_rows',
          formationLabel: '4-Row Courtyard Formation',
          imageKeywords: ['đội hình', 'thể dục', 'chạy', 'trò chơi']
        }
      ],
      middle: [
        {
          id: 'la-m1',
          weekRange: 'Sem 1 · Wk 8–14',
          strand: 'Katow & Ball Skills',
          unitTitle: 'Katow (Sepak Takraw) Inside-Foot Juggling & Circle Play',
          lessonTitle: 'Soft Inside-Foot Control & Cooperative 4-Player Katow Circle',
          gradeRange: 'Grades 6–9',
          durationMin: 45,
          coreSkill: 'flat inside-foot touch, eyes on ball, and soft knee balance',
          activeGame: 'Team Katow 10-Touch Cooperative Streak',
          equipment: '10 training Katow/Takraw balls, cones, whistle',
          assessmentFocus: 'Consecutive controlled touches & supportive teamwork',
          formationKind: 'circle',
          formationLabel: 'Cooperative Katow Circles',
          imageKeywords: ['bóng', 'chân', 'thăng bằng']
        }
      ],
      high: [
        {
          id: 'la-h1',
          weekRange: 'Sem 2 · Wk 1–10',
          strand: 'Team Sports & Fitness',
          unitTitle: 'Volleyball Team Play & Aerobic Conditioning',
          lessonTitle: 'Underhand Serve, Forearm Receive & 6v6 Court Rotation',
          gradeRange: 'Grades 10–12',
          durationMin: 45,
          coreSkill: 'consistent underhand serve placement and vocal court coverage',
          activeGame: '6v6 Friendly Rotation Match',
          equipment: '10 volleyballs, net, boundary tape, whistle',
          assessmentFocus: 'Court positioning, serve consistency, and fair play',
          formationKind: 'two_facing',
          formationLabel: 'Full Volleyball Court Rotation',
          imageKeywords: ['bóng', 'chuyền', 'tay']
        }
      ]
    }
  },
  {
    code: 'intl',
    name: 'International / Global',
    shortName: 'International',
    flag: '🌍',
    region: 'Global K–12 Standards',
    ministryName: 'International K–12 PE (IB PYP/MYP & SHAPE Standards)',
    curriculumName: 'Global Physical Literacy & Multi-Sport K–12 Curriculum',
    curriculumShort: 'IB / SHAPE Global PE',
    gradeSystem: {
      primary: 'Elementary (Grades 1–5)',
      middle: 'Middle School (Grades 6–8)',
      high: 'High School (Grades 9–12)'
    },
    termStructure: '2 Semesters · 35 Weeks',
    typicalDuration: '35–50 min / lesson',
    fitnessStandard: 'Health-Related Fitness & Physical Literacy Assessment (PACER, Mobility, Core & Cooperative Inquiry)',
    signatureSports: ['Soccer', 'Basketball', 'Volleyball', 'Badminton', 'Track & Field', 'Cooperative Adventure'],
    defaultSchoolName: 'International Elementary & Secondary School',
    defaultDepartmentName: 'Physical Education & Athletics Department',
    overviewSummary:
      'Universal standards-aligned K–12 curriculum combining SHAPE America and IB Physical & Health Education (PHE) inquiry frameworks for international schools anywhere in the world.',
    strands: [
      {
        code: 'S1',
        title: 'Motor Skills & Movement Patterns',
        description: 'Competency across locomotor, balance, rhythmic, and sport-specific skills.'
      },
      {
        code: 'S2',
        title: 'Movement Concepts & Tactical Inquiry',
        description: 'Applying space, timing, invasion/net principles, and creative game strategies.'
      },
      {
        code: 'S3',
        title: 'Health-Enhancing Physical Activity',
        description: 'Self-monitoring fitness, effort zones, nutrition, and lifelong activity habits.'
      },
      {
        code: 'S4',
        title: 'Responsible Personal & Social Behavior',
        description: 'Inclusion, sportsmanship, conflict resolution, and positive leadership.'
      }
    ],
    units: {
      primary: [
        {
          id: 'intl-p1',
          weekRange: 'Unit 1 · Wk 1–6',
          strand: 'Motor Skills & Spatial Awareness',
          unitTitle: 'Fundamental Movement & Cooperative Space Games',
          lessonTitle: 'Agility Footwork, Safe Stopping & Cooperative Team Relays',
          gradeRange: 'Grades 1–5',
          durationMin: 35,
          coreSkill: 'head-up movement, controlled deceleration, and positive team cheering',
          activeGame: 'Cone-Weave Flag Relay',
          equipment: '20 cones, 4 relay rings, whistle, open gym/field',
          assessmentFocus: 'Physical Literacy Rubric (Emerging / Proficient / Extending)',
          formationKind: 'relay_lanes',
          formationLabel: '4-Lane Cooperative Circuit',
          imageKeywords: ['chạy', 'nhảy', 'trò chơi', 'đội hình']
        }
      ],
      middle: [
        {
          id: 'intl-m1',
          weekRange: 'Unit 2 · Wk 7–14',
          strand: 'Tactical Invasion Games',
          unitTitle: 'Soccer & Basketball Small-Sided Possession Tactics',
          lessonTitle: 'Creating Passing Triangles & Transition Defense',
          gradeRange: 'Grades 6–8',
          durationMin: 45,
          coreSkill: 'scanning space early, crisp passing weight, and immediate off-ball support',
          activeGame: '4v4 Four-Gate Possession Challenge',
          equipment: '10 balls, 20 disc cones, pinnies, whistle',
          assessmentFocus: 'IB MYP Criterion C: Applying & Performing Tactical Awareness',
          formationKind: 'two_facing',
          formationLabel: '4v4 Small-Sided Grids',
          imageKeywords: ['bóng', 'chuyền', 'dẫn']
        }
      ],
      high: [
        {
          id: 'intl-h1',
          weekRange: 'Unit 3 · Wk 15–22',
          strand: 'Lifelong Fitness & Performance',
          unitTitle: 'Personal Conditioning & Sport Leadership',
          lessonTitle: 'Interval Training Design, RPE Self-Monitoring & Peer Coaching',
          gradeRange: 'Grades 9–12',
          durationMin: 50,
          coreSkill: 'safe compound exercise mechanics, workload pacing, and constructive coaching cues',
          activeGame: 'Student-Led 5-Station Performance Lab',
          equipment: 'Mats, agility ladders, jump ropes, interval timer, clipboards',
          assessmentFocus: 'Personal Training Plan & Reflection Portfolio',
          formationKind: 'circle',
          formationLabel: '5-Station Performance Circuit',
          imageKeywords: ['thể dục', 'bụng', 'chạy']
        }
      ]
    }
  }
];

export function getSeaCountryCurriculum(code?: string | null): SeaCountryCurriculum {
  return SEA_PE_CURRICULA.find((c) => c.code === code) || SEA_PE_CURRICULA[0];
}

function pickMatchingVisual(images: SgkImageItem[], keywords: string[], seed: number): SgkImageItem | undefined {
  if (!images || images.length === 0) return undefined;
  const lowered = keywords.map((k) => k.toLowerCase());
  const found = images.find((img) => {
    const hay = `${img.title || ''} ${img.lessonTitle || ''} ${img.category || ''} ${img.caption || ''}`.toLowerCase();
    return lowered.some((kw) => hay.includes(kw));
  });
  return found || images[seed % images.length];
}

export function buildCountryAlignedLesson(
  country: SeaCountryCurriculum,
  level: EnglishPeLevel,
  unit: CountryCurriculumUnit,
  grade: number,
  week: number,
  images: SgkImageItem[] = []
): EnglishLessonPlan {
  // For international/country curricula, do not pull Vietnamese textbook illustrations by default (leave image slots clean/blank until user's own country visuals are uploaded)
  const isVietnamVi = country.code === 'intl' && false; // strictly blank by default for international
  const warmupImg = isVietnamVi ? pickMatchingVisual(images, ['khởi động', 'vươn thở', 'xoay'], week) : undefined;
  const skillImg = isVietnamVi ? pickMatchingVisual(images, unit.imageKeywords, week + grade) : undefined;
  const gameImg = isVietnamVi ? pickMatchingVisual(images, ['trò chơi', 'tiếp sức', 'bóng', 'nhảy'], week + 2) : undefined;

  return {
    id: `en-${country.code}-${unit.id}-g${grade}-w${week}`,
    level,
    grade,
    week,
    period: (week - 1) * 2 + 1,
    unitName: `${country.shortName} · ${country.curriculumShort} — ${unit.unitTitle}`,
    lessonTitle: `${unit.lessonTitle} (${unit.gradeRange})`,
    durationMin: unit.durationMin,
    objectives: {
      physical: `[${country.curriculumShort} · ${unit.strand}] Students demonstrate ${unit.coreSkill} safely and consistently during structured practice and modified play.`,
      general: `Apply national curriculum concepts (${unit.assessmentFocus}) through clear observation, peer feedback, and tactical spacing.`,
      values: 'Respectful fair play, inclusive teamwork, personal safety discipline, and lifelong enjoyment of active movement.'
    },
    equipment: unit.equipment,
    safetyNotes: `Inspect court/field surface for dryness and clear hazards; enforce 1.5–2m spacing; ensure water breaks and alignment with ${country.ministryName} safety guidelines.`,
    rows: [
      {
        id: `row-warmup-${unit.id}-${week}`,
        phase: 'Warm-up',
        content: `1. Class Check-In & ${country.curriculumShort} Learning Goal\n2. Progressive Joint Mobility & Dynamic Activation\n3. Light Movement & Reaction Primer`,
        quantification: `${Math.max(5, Math.round(unit.durationMin * 0.18))} min\n(2×8 counts)`,
        teacherStudentActivity: `• Teacher: Welcomes class, introduces today's national curriculum focus ("${unit.lessonTitle}" — ${unit.strand}), checks hydration/footwear, and leads dynamic warm-up mobility.\n• Students: Assemble promptly, perform smooth joint circles and light dynamic jogs, and respond cleanly to whistle signals.\n• Inclusive PE: Offer low-impact tempo or modified range of motion so every learner warms up safely.`,
        formationKind: 'four_rows',
        formationLabel: '4-Row Dynamic Warm-Up',
        imageUrl: warmupImg?.imgUrl,
        imageCaption: warmupImg ? `Warm-Up Posture Reference · ${country.shortName}` : undefined
      },
      {
        id: `row-skill-${unit.id}-${week}`,
        phase: 'Skill Exploration',
        content: `1. Visual Demonstration: ${unit.lessonTitle}\n2. Key Technical Cues (${unit.strand})\n3. Guided Partner Practice & Self-Check`,
        quantification: `${Math.max(8, Math.round(unit.durationMin * 0.28))} min\n(3–4 progressive reps)`,
        teacherStudentActivity: `• Teacher: Models "${unit.lessonTitle}" clearly from front and side views, breaks down 3 memorable cues focused on ${unit.coreSkill}, and checks understanding.\n• Students: Observe in a clear viewing arc, practice slow-motion mechanics first, then partner-check posture using simple cues.\n• Differentiation:\n  - Emerging: Slow cadence with visual cue card and teacher proximity.\n  - Proficient: Smooth rhythm and balanced control on independent counts.\n  - Advanced: Combine movement with spatial decision-making or peer modeling.`,
        formationKind: 'semi_circle',
        formationLabel: 'Semi-Circle Visual Demo',
        imageUrl: skillImg?.imgUrl,
        imageCaption: skillImg ? `Core Skill Visual · ${unit.lessonTitle}` : undefined
      },
      {
        id: `row-practice-${unit.id}-${week}`,
        phase: 'Practice & Games',
        content: `1. Small-Group Applied Drill Stations\n2. Featured Activity: "${unit.activeGame}"\n3. Formative Check: ${unit.assessmentFocus}`,
        quantification: `${Math.max(12, Math.round(unit.durationMin * 0.4))} min\n(2–3 active rounds)`,
        teacherStudentActivity: `• Teacher: Organizes balanced squads to maximize active touches; facilitates "${unit.activeGame}" while coaching ${unit.coreSkill} and observing ${unit.assessmentFocus}.\n• Students: Collaborate actively, apply today's skill dynamically under game conditions, rotate roles fairly, and encourage teammates.\n• Differentiation:\n  - Emerging: Adjusted distance or larger scoring zone for early success.\n  - Proficient: Standard game rules and continuous rhythmic flow.\n  - Advanced: Timed accuracy goal or tactical space constraint.`,
        formationKind: unit.formationKind,
        formationLabel: unit.formationLabel,
        imageUrl: gameImg?.imgUrl,
        imageCaption: gameImg ? `Applied Activity · ${unit.activeGame}` : undefined
      },
      {
        id: `row-cooldown-${unit.id}-${week}`,
        phase: 'Cool-down',
        content: `1. Guided Breathing & Static Flexibility Stretch\n2. Reflection & ${country.fitnessStandard.split('(')[0].trim()} Wellness Link\n3. Equipment Return & Safe Dismissal`,
        quantification: `${Math.max(4, Math.round(unit.durationMin * 0.14))} min`,
        teacherStudentActivity: `• Teacher: Guides calm 4-second breathing and gentle stretches; connects today's effort to ${country.fitnessStandard.split('(')[0].trim()}; praises sportsmanship and invites 2 student reflections.\n• Students: Lower heart rate calmly, share one personal takeaway, return equipment neatly, and hydrate before dismissal.`,
        formationKind: 'circle',
        formationLabel: 'Cool-Down Reflection Circle'
      }
    ]
  };
}
