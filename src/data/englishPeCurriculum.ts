import { SgkImageItem } from '../types/gdtc';

export type EnglishPeLevel = 'primary' | 'middle' | 'high';

export type EnglishPhaseType =
  | 'Warm-up'
  | 'Skill Exploration'
  | 'Practice & Games'
  | 'Cool-down';

export type EnglishFormationKind =
  | 'four_rows'
  | 'circle'
  | 'semi_circle'
  | 'two_facing'
  | 'relay_lanes';

export interface EnglishLessonRow {
  id: string;
  phase: EnglishPhaseType;
  content: string;
  quantification: string;
  teacherStudentActivity: string;
  formationKind: EnglishFormationKind;
  formationLabel: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface EnglishLessonPlan {
  id: string;
  level: EnglishPeLevel;
  grade: number;
  week: number;
  period: number;
  unitName: string;
  lessonTitle: string;
  durationMin: number;
  objectives: {
    physical: string;
    general: string;
    values: string;
  };
  equipment: string;
  safetyNotes: string;
  rows: EnglishLessonRow[];
}

export interface EnglishPeScenario {
  id: string;
  title: string;
  category: EnglishPhaseType;
  gradeRange: string;
  duration: string;
  summary: string;
  teacherStudentActivity: string;
  formationKind: EnglishFormationKind;
  formationLabel: string;
}

interface PrimaryUnitSpec {
  weekStart: number;
  weekEnd: number;
  unitName: string;
  lessons: string[];
  equipment: string;
  coreSkill: string;
  activeGame: string;
  imageKeywords: string[];
}

const PRIMARY_UNITS: PrimaryUnitSpec[] = [
  {
    weekStart: 1,
    weekEnd: 6,
    unitName: 'Unit 1 · Formations, Spatial Awareness & Locomotor Skills',
    lessons: [
      'Line Formation, Attention & Ease Stance',
      'Right Turn, Left Turn & About-Face Commands',
      'Column & Row Alignment with Arm-Length Spacing',
      'Marching in Place & Rhythmic Step Coordination',
      'Walking on Straight & Curved Lines with Balance',
      'Formation Transitions & Cooperative Team Relay'
    ],
    equipment: 'Whistle, 12 boundary cones, floor tape markers, stopwatch',
    coreSkill: 'clean posture, quick auditory response to whistle cues, and safe personal spacing',
    activeGame: 'Quick Squad Assembly Relay',
    imageKeywords: ['đội hình', 'hàng', 'quay', 'đi đều', 'khởi động']
  },
  {
    weekStart: 7,
    weekEnd: 13,
    unitName: 'Unit 2 · Morning Calisthenics & Healthy Posture',
    lessons: [
      'Breathing & Arm-Extension Calisthenics (2×8 Counts)',
      'Shoulder Mobility & Leg-Strength Exercises',
      'Torso Twist & Core Stability Sequence',
      'Side-Bend & Back-Flexion Coordination',
      'Full-Body Combination & Rhythmic Jumping',
      'Balance Pose & Postural Control Routine',
      'Complete 8-Exercise Calisthenics Flow & Peer Review'
    ],
    equipment: 'Whistle, portable Bluetooth speaker, spacing cones, exercise visual cards',
    coreSkill: 'synchronized 2×8 rhythm, full range of motion, and controlled nasal breathing',
    activeGame: 'Mirror Freeze Posture Challenge',
    imageKeywords: ['vươn thở', 'tay', 'chân', 'bụng', 'lườn', 'thể dục', 'động tác']
  },
  {
    weekStart: 14,
    weekEnd: 20,
    unitName: 'Unit 3 · Balance, Coordination & Agility Drills',
    lessons: [
      'Static Single-Leg Balance & Core Alignment',
      'Dynamic Walking Along Narrow Balance Lines',
      'Low-Obstacle Stepping & Soft Landing Technique',
      'Zigzag Agility Running Between Cones',
      'Two-Foot Hopping & Multi-Directional Jumps',
      'Shuttle Run Acceleration & Controlled Deceleration',
      'Integrated Agility Circuit & Timed Station Challenge'
    ],
    equipment: '20 agility cones, 6 low mini-hurdles, 4 floor balance lines, whistle',
    coreSkill: 'soft knee flexion on landing, head-up vision, and sharp directional footwork',
    activeGame: 'Cone-Weave Flag Relay',
    imageKeywords: ['chạy', 'bật', 'nhảy', 'vượt', 'chướng ngại', 'thăng bằng']
  },
  {
    weekStart: 21,
    weekEnd: 26,
    unitName: 'Unit 4 · Aerobic Rhythm & Creative Movement',
    lessons: [
      'Basic Step-Touch & Arm-Swing Rhythm Patterns',
      'Grapevine Steps & Clap-Beat Synchronization',
      'V-Step & Knee-Lift Aerobic Combination',
      'Partner Mirror Movement & Tempo Shifts',
      'Small-Group 4×8 Beat Creative Routine Design',
      'Aerobic Showcase & Peer Encouragement Circle'
    ],
    equipment: 'Portable speaker (118–124 BPM music), 8 floor spot markers, whistle',
    coreSkill: 'staying on musical downbeats, expressive arm lines, and teamwork synchronization',
    activeGame: 'Beat-Freeze Statue Dance',
    imageKeywords: ['nhịp', 'bật', 'nhảy', 'thể dục', 'trò chơi']
  },
  {
    weekStart: 27,
    weekEnd: 35,
    unitName: 'Unit 5 · Fundamental Ball Skills & Team Play',
    lessons: [
      'Ball Familiarity: Taps, Rolls & Finger Control',
      'Stationary Ball Dribbling (Dominant & Non-Dominant Hand)',
      'Two-Hand Chest Pass & Soft Cushion Catch',
      'Inside-Foot Soccer Pass & Sole Trap Control',
      'Moving Dribble Through Wide Cone Gates',
      'Partner Pass-and-Move Triangle Drill',
      'Target Accuracy Passing & Shooting Challenge',
      '3v3 Keep-Away Cooperative Possession Game',
      'End-of-Year Mini-Festival & Fitness Celebration'
    ],
    equipment: '15 lightweight youth balls (size 3/4), 16 cones, 2 sets of colored pinnies, whistle',
    coreSkill: 'eyes-up ball awareness, gentle receiving cushion, and supportive team communication',
    activeGame: '3v3 Passing Gate Challenge',
    imageKeywords: ['bóng', 'ném', 'chuyền', 'dẫn', 'trò chơi']
  }
];

export interface SecondarySportOption {
  id: string;
  name: string;
  units: string[];
  equipment: string;
  coreSkill: string;
  activeGame: string;
}

export const SECONDARY_SPORTS: SecondarySportOption[] = [
  {
    id: 'athletics_sprint',
    name: 'Track & Field · Short-Distance Sprinting',
    units: [
      'Crouch Start Mechanics & Explosive First 10m',
      'Drive Phase Posture & High-Knee Acceleration',
      'Maximum Velocity Arm-Swing & Relaxed Stride',
      '4×50m Relay Baton Hand-Off Timing & Zone Control',
      '60m Sprint Timed Assessment & Pacing Reflection'
    ],
    equipment: 'Starting blocks or cones, 6 relay batons, stopwatch, 60m marked track lanes',
    coreSkill: '45-degree drive angle, active forefoot strike, and smooth cheek-to-hip arm drive',
    activeGame: '4×50m Pursuit Baton Relay'
  },
  {
    id: 'soccer',
    name: 'Soccer · Passing, Dribbling & Small-Sided Play',
    units: [
      'Inside-Foot Precision Passing & First-Touch Cushion',
      'Close-Control Dribbling & Feint Changes of Direction',
      'Give-and-Go Wall Pass & Off-the-Ball Support Angles',
      'Defensive Jockeying & Compact Team Recovery',
      '5v5 Small-Sided Tactical Scrimmage & Reflection'
    ],
    equipment: '10 size-4/5 soccer balls, 20 disc cones, 2 mini-goals, colored scrimmage vests',
    coreSkill: 'planted non-kicking foot alignment, scanning space before receiving, and positive calling',
    activeGame: '4v4 Four-Gate Possession Game'
  },
  {
    id: 'basketball',
    name: 'Basketball · Ball-Handling, Layups & Teamwork',
    units: [
      'Triple-Threat Stance & Low Protective Crossover Dribble',
      'Chest Pass, Bounce Pass & Moving Lead Passes',
      'B.E.E.F. Set-Shot Form & Follow-Through Mechanics',
      'Two-Step Right/Left Layup Approach & Soft Bank',
      '3v3 Half-Court Motion Offense & Help Defense'
    ],
    equipment: '12 basketballs (size 6/7), court cones, pinnies, whistle, scoreboard',
    coreSkill: 'fingertip dribble control, balanced jump-stop, and communicating screens on defense',
    activeGame: '3v3 Half-Court Continuous Transition'
  },
  {
    id: 'volleyball',
    name: 'Volleyball · Passing, Setting & Court Rotation',
    units: [
      'Athletic Ready Stance & Forearm Underhand Pass Platform',
      'Overhead Finger Setting & High-Arc Target Control',
      'Underhand & Standing Float Serve Consistency',
      'Three-Touch Rally Sequence (Pass – Set – Free Ball)',
      '6v6 Modified Court Rotation & Communication Match'
    ],
    equipment: '12 soft volleyballs, regulation net, boundary tape, whistle',
    coreSkill: 'flat locked forearm platform, leg-driven lift rather than arm swing, and early ball calling',
    activeGame: 'Continuous 3-Touch Cooperative Rally Challenge'
  },
  {
    id: 'badminton',
    name: 'Badminton · Footwork, Clears & Match Tactics',
    units: [
      'Forehand/Backhand Shake-Hands Grip & Split-Step Base',
      'High Forehand Overhead Clear & Full Pronation',
      'Low Short Serve & Net Drop-Shot Touch',
      'Four-Corner Shadow Footwork & Center Recovery',
      'King-of-the-Court Singles Rally & Sportsmanship'
    ],
    equipment: '20 badminton rackets, 24 shuttlecocks, 2–4 nets, floor agility dots',
    coreSkill: 'athletic split-step timing, high contact point in front of shoulder, and quick base recovery',
    activeGame: 'King-of-the-Court Half-Court Singles'
  },
  {
    id: 'fitness',
    name: 'Health-Related Fitness & Circuit Conditioning',
    units: [
      'Heart-Rate Zones, RPE Scale & Safe Warm-Up Design',
      'Bodyweight Strength Circuit (Squat, Plank, Push-Up, Lunge)',
      'Agility Ladder & Interval Conditioning Stations',
      'Mobility, Dynamic Flexibility & Core Endurance',
      'Personal Weekly Fitness Plan & Self-Assessment'
    ],
    equipment: '12 exercise mats, 4 agility ladders, interval timer, cones, jump ropes',
    coreSkill: 'neutral spine alignment, controlled tempo, and self-monitoring perceived exertion (RPE)',
    activeGame: 'Team Circuit Relay & Pulse-Check Challenge'
  }
];

export const ENGLISH_PE_SCENARIOS: EnglishPeScenario[] = [
  {
    id: 'en-sc-1',
    title: 'Dynamic Joint Mobility & Jog-to-Whistle Warm-Up',
    category: 'Warm-up',
    gradeRange: 'Grades 1–12',
    duration: '6 min',
    summary: 'Progressive full-body warm-up blending light jogging with auditory reaction cues.',
    teacherStudentActivity:
      '• Teacher: Leads circular jog around boundary cones; blows 1 whistle = high knees, 2 whistles = side shuffle, 3 whistles = freeze in athletic balance.\n• Students: Maintain 2m spacing, perform neck/shoulder/hip/ankle circles (2×8 counts), and react smoothly to signals.\n• Inclusive PE: Allow brisk walking or seated arm circles for students needing low-impact warm-up.',
    formationKind: 'circle',
    formationLabel: 'Open Circle Warm-Up'
  },
  {
    id: 'en-sc-2',
    title: 'Mirror Partner Mobility & Dynamic Stretch',
    category: 'Warm-up',
    gradeRange: 'Grades 3–12',
    duration: '5 min',
    summary: 'Cooperative partner warm-up that builds observation, rhythm, and joint readiness.',
    teacherStudentActivity:
      '• Teacher: Pairs students facing 2 meters apart; assigns Partner A as leader for 60 seconds, then switches to Partner B.\n• Students: Mirror slow, controlled lunges, arm sweeps, torso twists, and calf raises.\n• Assessment: Quick visual check for balanced posture and engaged focus.',
    formationKind: 'two_facing',
    formationLabel: 'Facing Partner Lines'
  },
  {
    id: 'en-sc-3',
    title: '3-Step Visual Skill Modeling (Whole – Part – Whole)',
    category: 'Skill Exploration',
    gradeRange: 'Grades 1–12',
    duration: '8 min',
    summary: 'Clear demonstration sequence using key verbal cues and slow-motion breakdown.',
    teacherStudentActivity:
      '• Teacher: Demonstrates full skill at normal speed, breaks into 3 simple cues at slow speed, then invites 1 student demonstrator.\n• Students: Observe from a clear semi-circle, shadow-practice slowly without equipment first, then add full tempo.\n• Differentiation: Visual posture cue cards provided for emerging learners.',
    formationKind: 'semi_circle',
    formationLabel: 'Semi-Circle Demo Arc'
  },
  {
    id: 'en-sc-4',
    title: 'Station Rotation Mastery (4 Progressive Drill Zones)',
    category: 'Practice & Games',
    gradeRange: 'Grades 2–12',
    duration: '12 min',
    summary: 'Small-group circuit maximizing active practice touches and minimizing waiting lines.',
    teacherStudentActivity:
      '• Teacher: Organizes 4 labeled stations (3 min each), circulates with specific positive feedback, and manages clean clockwise rotation.\n• Students: Practice in squads of 5–6; peer-check key cues using thumbs-up/gentle tip.\n• Differentiation: Station 1–2 foundational targets; Station 3–4 speed/accuracy extensions.',
    formationKind: 'four_rows',
    formationLabel: '4-Station Squad Grid'
  },
  {
    id: 'en-sc-5',
    title: 'Cone-Weave Cooperative Shuttle Relay',
    category: 'Practice & Games',
    gradeRange: 'Grades 1–8',
    duration: '7 min',
    summary: 'High-energy agility relay reinforcing footwork, deceleration, and team cheering.',
    teacherStudentActivity:
      '• Teacher: Sets 4 parallel lanes of 5 zigzag cones (1.5m apart); reviews safe tagging rule (gentle high-five behind start line).\n• Students: Weave through cones with low center of gravity, sprint straight back, tag next teammate, and cheer positively.\n• Fair Play: Award bonus points for best sportsmanship and safest transitions.',
    formationKind: 'relay_lanes',
    formationLabel: '4-Lane Agility Relay'
  },
  {
    id: 'en-sc-6',
    title: '3v3 Passing Gate Possession Game',
    category: 'Practice & Games',
    gradeRange: 'Grades 4–12',
    duration: '10 min',
    summary: 'Small-sided ball game encouraging off-the-ball movement, passing vision, and inclusion.',
    teacherStudentActivity:
      '• Teacher: Marks a 20×15m grid with 4 cone gates; teams score 1 point by completing a clean pass through any open gate.\n• Students: Move into open passing triangles, call teammates by name, and rotate roles every 3 minutes.\n• Adaptation: Bonus point when every teammate touches the ball before scoring.',
    formationKind: 'two_facing',
    formationLabel: 'Small-Sided Grid'
  },
  {
    id: 'en-sc-7',
    title: 'Mirror Freeze Balance & Posture Challenge',
    category: 'Practice & Games',
    gradeRange: 'Grades 1–5',
    duration: '6 min',
    summary: 'Playful balance game building body control and spatial awareness.',
    teacherStudentActivity:
      '• Teacher: Plays upbeat music; when music pauses, calls out a balance pose (flamingo stand, airplane balance, wide squat).\n• Students: Move safely in open space, freeze cleanly for 5 full seconds without wobbling, and hold a calm smile.\n• Inclusive PE: Students may lightly touch a nearby cone or keep toe-tap down for stability.',
    formationKind: 'circle',
    formationLabel: 'Open Movement Space'
  },
  {
    id: 'en-sc-8',
    title: '4-4-4 Box Breathing & Guided Cool-Down Stretch',
    category: 'Cool-down',
    gradeRange: 'Grades 1–12',
    duration: '5 min',
    summary: 'Calm physiological recovery combining static stretches with mindful breathing and reflection.',
    teacherStudentActivity:
      '• Teacher: Guides slow inhale (4s) – hold (2s) – exhale (4s), leads gentle hamstring/quad/shoulder stretches, and asks 2 reflection questions.\n• Students: Lower heart rate calmly, share one skill they improved today, and assist with neat equipment collection.\n• Dismissal: Positive class clap and hydration reminder.',
    formationKind: 'four_rows',
    formationLabel: 'Cool-Down Formation'
  }
];

function findMatchingVisual(images: SgkImageItem[], keywords: string[], fallbackIndex: number): SgkImageItem | undefined {
  if (!images || images.length === 0) return undefined;
  // Never pull Vietnamese SGK textbook illustrations into English/International lessons;
  // only match visuals explicitly uploaded by the teacher.
  const userUploaded = images.filter((img) => {
    const id = String(img.id || '');
    const url = String(img.imgUrl || '');
    const isVnDefault =
      id.startsWith('img_sgk_') ||
      url.includes('/assets/sgk_chuan/') ||
      url.includes('/sgk-library/');
    return !isVnDefault && Boolean(url);
  });
  if (userUploaded.length === 0) return undefined;
  const loweredKeywords = keywords.map((k) => k.toLowerCase());
  const match = userUploaded.find((img) => {
    const hay = `${img.title || ''} ${img.lessonTitle || ''} ${img.folder || ''} ${img.category || ''} ${img.caption || ''}`.toLowerCase();
    return loweredKeywords.some((kw) => hay.includes(kw));
  });
  return match || userUploaded[fallbackIndex % userUploaded.length];
}

export function buildEnglishPrimaryLesson(
  grade: number,
  week: number,
  period: number,
  images: SgkImageItem[] = []
): EnglishLessonPlan {
  const safeGrade = Math.min(5, Math.max(1, grade));
  const safeWeek = Math.min(35, Math.max(1, week));
  const unit =
    PRIMARY_UNITS.find((u) => safeWeek >= u.weekStart && safeWeek <= u.weekEnd) || PRIMARY_UNITS[0];
  const lessonIdx = (safeWeek - unit.weekStart + (safeGrade - 1)) % unit.lessons.length;
  const baseLessonTitle = unit.lessons[lessonIdx];

  const warmupImg = findMatchingVisual(images, ['khởi động', 'xoay', 'vươn thở'], safeWeek);
  const skillImg = findMatchingVisual(images, unit.imageKeywords, safeWeek + safeGrade);
  const gameImg = findMatchingVisual(images, ['trò chơi', 'tiếp sức', 'bóng', 'nhảy'], safeWeek + 3);

  return {
    id: `en-primary-g${safeGrade}-w${safeWeek}-p${period}`,
    level: 'primary',
    grade: safeGrade,
    week: safeWeek,
    period,
    unitName: unit.unitName,
    lessonTitle: `${baseLessonTitle} (Grade ${safeGrade})`,
    durationMin: 35,
    objectives: {
      physical: `Students demonstrate ${unit.coreSkill} safely and consistently during individual and group drills.`,
      general: 'Students follow auditory/visual instructions, self-correct posture using peer feedback, and cooperate fairly.',
      values: 'Honesty in game rules, mutual encouragement, personal responsibility for equipment, and active joy in movement.'
    },
    equipment: unit.equipment,
    safetyNotes: 'Inspect court surface for dryness/debris; verify athletic footwear and water breaks; enforce 1.5–2m spacing during dynamic movement.',
    rows: [
      {
        id: `row-warmup-${safeWeek}`,
        phase: 'Warm-up',
        content: '1. Class Assembly & Objectives\n2. Dynamic Joint Warm-Up & Light Jogging\n3. Reaction Warm-Up Mini-Game',
        quantification: '6–7 min\n(2×8 counts each)',
        teacherStudentActivity:
          `• Teacher: Welcomes class in 4-row formation, checks student readiness/health, shares today's focus ("${baseLessonTitle}"), and leads progressive neck, shoulder, hip, knee, and ankle mobility.\n• Students: Stand tall in formation, respond enthusiastically, rotate joints smoothly in rhythm, and keep safe arm-length spacing.\n• Inclusive PE: Offer low-impact marching or modified tempo for students needing gradual heart-rate ramp-up.`,
        formationKind: 'four_rows',
        formationLabel: '4-Row Staggered Warm-Up',
        imageUrl: warmupImg?.imgUrl,
        imageCaption: warmupImg ? `Movement Reference · Warm-up Posture` : undefined
      },
      {
        id: `row-skill-${safeWeek}`,
        phase: 'Skill Exploration',
        content: `1. Visual Modeling: ${baseLessonTitle}\n2. Key Technical Cues Breakdown\n3. Guided Slow-Motion Shadow Practice`,
        quantification: '8–9 min\n(3–4 slow reps)',
        teacherStudentActivity:
          `• Teacher: Demonstrates "${baseLessonTitle}" from front and side angles; highlights 3 memorable cues focusing on ${unit.coreSkill}; checks understanding with 2 quick questions.\n• Students: Observe attentively in a semi-circle, practice slow-motion form together on teacher's count, and check posture with a partner.\n• Differentiation:\n  - Emerging: Slow cadence with direct teacher hand/visual cues.\n  - Proficient: Smooth rhythmic execution on independent counts.\n  - Advanced: Lead count rhythm and model crisp posture for squad.`,
        formationKind: 'semi_circle',
        formationLabel: 'Semi-Circle Visual Demo',
        imageUrl: skillImg?.imgUrl,
        imageCaption: skillImg ? `Key Skill Visual · ${baseLessonTitle}` : undefined
      },
      {
        id: `row-practice-${safeWeek}`,
        phase: 'Practice & Games',
        content: `1. Progressive Squad Practice (4 Groups)\n2. Peer Feedback & Self-Correction\n3. Active Game: "${unit.activeGame}"`,
        quantification: '14–15 min\n(2–3 rounds)',
        teacherStudentActivity:
          `• Teacher: Splits class into 4 balanced squads to maximize active movement time; circulates with specific praise and gentle form corrections; facilitates "${unit.activeGame}" emphasizing fair play.\n• Students: Practice collaboratively in squads, support peers with positive cues, and apply today's skill dynamically during "${unit.activeGame}".\n• Differentiation:\n  - Emerging: Shorter distance or larger target zone to build confidence.\n  - Proficient: Standard distance and rhythmic continuity.\n  - Advanced: Timed precision challenge or non-dominant side variation.`,
        formationKind: 'relay_lanes',
        formationLabel: '4-Squad Active Practice & Relay',
        imageUrl: gameImg?.imgUrl,
        imageCaption: gameImg ? `Active Practice & Game Visual` : undefined
      },
      {
        id: `row-cooldown-${safeWeek}`,
        phase: 'Cool-down',
        content: '1. Guided Breathing & Static Stretching\n2. Lesson Reflection & Positive Recognition\n3. Equipment Return & Safe Dismissal',
        quantification: '4–5 min',
        teacherStudentActivity:
          '• Teacher: Leads calm 4-second nasal breathing and gentle hamstring, calf, and shoulder stretches; praises effort, teamwork, and sportsmanship; invites 2 students to share one takeaway.\n• Students: Relax muscles gradually, reflect on personal progress, help return cones/balls neatly, and exit calmly for hydration.',
        formationKind: 'circle',
        formationLabel: 'Reflection Circle Cool-Down'
      }
    ]
  };
}

export function buildEnglishSecondaryLesson(
  level: 'middle' | 'high',
  grade: number,
  sportId: string,
  week: number,
  images: SgkImageItem[] = []
): EnglishLessonPlan {
  const sport = SECONDARY_SPORTS.find((s) => s.id === sportId) || SECONDARY_SPORTS[0];
  const safeWeek = Math.min(35, Math.max(1, week));
  const unitTitle = sport.units[(safeWeek - 1) % sport.units.length];
  const skillImg = findMatchingVisual(images, [sport.name.split(' ')[0], 'chạy', 'bóng', 'nhảy'], safeWeek + grade);

  return {
    id: `en-${level}-g${grade}-${sport.id}-w${safeWeek}`,
    level,
    grade,
    week: safeWeek,
    period: (safeWeek - 1) * 2 + 1,
    unitName: sport.name,
    lessonTitle: `${unitTitle} (Grade ${grade})`,
    durationMin: 45,
    objectives: {
      physical: `Execute ${unitTitle.toLowerCase()} with consistent biomechanics, emphasizing ${sport.coreSkill}.`,
      general: 'Analyze tactical spacing, communicate effectively in small-sided situations, and self-monitor heart-rate effort.',
      values: 'Resilience under challenge, ethical sportsmanship, peer leadership, and lifelong physical wellness habits.'
    },
    equipment: sport.equipment,
    safetyNotes: 'Confirm dynamic warm-up completion before maximal speed/power efforts; inspect court/field boundaries; ensure hydration intervals.',
    rows: [
      {
        id: `sec-warmup-${safeWeek}`,
        phase: 'Warm-up',
        content: '1. Check-In & Learning Intentions\n2. Progressive Dynamic Mobility & Activation\n3. Sport-Specific Footwork Primer',
        quantification: '8 min',
        teacherStudentActivity:
          `• Teacher: Outlines performance goals for "${unitTitle}", monitors dynamic lunges, A-skips, leg swings, and sport-specific movement prep.\n• Students: Complete student-led dynamic warm-up in 4 staggered rows, elevating heart rate smoothly to 120–130 BPM.\n• Inclusive PE: Provide modified low-impact activation alternatives where appropriate.`,
        formationKind: 'four_rows',
        formationLabel: '4-Row Dynamic Activation'
      },
      {
        id: `sec-skill-${safeWeek}`,
        phase: 'Skill Exploration',
        content: `1. Biomechanical Demonstration: ${unitTitle}\n2. Isolated Technical Drill Progression\n3. Partner Video/Cue Checklist`,
        quantification: '12 min\n(3 sets × 8–10 reps)',
        teacherStudentActivity:
          `• Teacher: Breaks down "${unitTitle}" focusing on ${sport.coreSkill}; demonstrates common errors and corrective cues.\n• Students: Work in pairs—one executes while the partner observes 2 checklist cues and gives constructive feedback, then switch.\n• Differentiation:\n  - Emerging: Controlled stationary/half-speed repetitions.\n  - Proficient: Full-speed execution under light spatial cues.\n  - Advanced: Game-speed decision making with active defender/target constraint.`,
        formationKind: 'two_facing',
        formationLabel: 'Partner Technical Lanes',
        imageUrl: skillImg?.imgUrl,
        imageCaption: skillImg ? `Technique Reference · ${sport.name}` : undefined
      },
      {
        id: `sec-practice-${safeWeek}`,
        phase: 'Practice & Games',
        content: `1. Applied Tactical Drill\n2. Conditioned Game: "${sport.activeGame}"\n3. Fitness Finisher & Teamwork Check`,
        quantification: '20 min\n(2×8 min halves)',
        teacherStudentActivity:
          `• Teacher: Introduces "${sport.activeGame}" with clear scoring incentives tied directly to today's skill; pauses briefly at midpoint for a 60-second tactical team huddle.\n• Students: Apply technical mechanics under realistic match tempo, communicate early, rotate positions, and demonstrate positive sportsmanship.`,
        formationKind: 'relay_lanes',
        formationLabel: 'Small-Sided Tactical Field'
      },
      {
        id: `sec-cooldown-${safeWeek}`,
        phase: 'Cool-down',
        content: '1. Aerobic De-Escalation Walk & Static Flexibility\n2. RPE Effort Check & Tactical Debrief\n3. Equipment Audit & Next-Lesson Preview',
        quantification: '5 min',
        teacherStudentActivity:
          '• Teacher: Leads slow recovery walk and 20-second static holds for major muscle groups; facilitates brief Q&A on tactical adjustments and previews next session.\n• Students: Perform calm breathing, rate session effort (RPE 1–10), collect equipment responsibly, and hydrate.',
        formationKind: 'semi_circle',
        formationLabel: 'Debrief Semi-Circle'
      }
    ]
  };
}

/** Crisp pure-English SVG Tactical Field Diagram renderer (safe for screen, A4 print & Word export) */
export function buildEnglishFormationSvgMarkup(kind: EnglishFormationKind, label: string): string {
  const safeLabel = label.replace(/[<>&"]/g, '');
  let body = '';

  if (kind === 'four_rows') {
    body = `
      <circle cx="110" cy="20" r="7" fill="#dc2626"/>
      <text x="110" y="23" text-anchor="middle" font-size="8" font-weight="700" fill="#ffffff">T</text>
      ${[44, 62, 80, 98]
        .map((y) =>
          [42, 66, 90, 114, 138, 162, 186]
            .map((x) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#2563eb"/>`)
            .join('')
        )
        .join('')}
      <path d="M110 29 L110 38" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="2 2"/>
    `;
  } else if (kind === 'circle') {
    const pts = Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI * 2) / 12;
      const cx = (110 + Math.cos(a) * 52).toFixed(1);
      const cy = (62 + Math.sin(a) * 38).toFixed(1);
      return `<circle cx="${cx}" cy="${cy}" r="4.8" fill="#2563eb"/>`;
    }).join('');
    body = `
      <ellipse cx="110" cy="62" rx="52" ry="38" fill="none" stroke="#93c5fd" stroke-width="1.5" stroke-dasharray="4 3"/>
      <circle cx="110" cy="62" r="7.5" fill="#dc2626"/>
      <text x="110" y="65" text-anchor="middle" font-size="8" font-weight="700" fill="#ffffff">T</text>
      ${pts}
    `;
  } else if (kind === 'semi_circle') {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI * 0.12 + (i * Math.PI * 0.76) / 8;
      const cx = (110 + Math.cos(a) * 68).toFixed(1);
      const cy = (34 + Math.sin(a) * 56).toFixed(1);
      return `<circle cx="${cx}" cy="${cy}" r="4.8" fill="#2563eb"/>`;
    }).join('');
    body = `
      <circle cx="110" cy="24" r="7.5" fill="#dc2626"/>
      <text x="110" y="27" text-anchor="middle" font-size="8" font-weight="700" fill="#ffffff">T</text>
      <path d="M42 46 Q110 112 178 46" fill="none" stroke="#93c5fd" stroke-width="1.5" stroke-dasharray="4 3"/>
      ${pts}
    `;
  } else if (kind === 'two_facing') {
    const topRow = [44, 70, 96, 122, 148, 174]
      .map((x) => `<circle cx="${x}" cy="34" r="5" fill="#2563eb"/>`)
      .join('');
    const botRow = [44, 70, 96, 122, 148, 174]
      .map((x) => `<circle cx="${x}" cy="86" r="5" fill="#059669"/>`)
      .join('');
    const arrows = [44, 96, 148]
      .map((x) => `<line x1="${x}" y1="44" x2="${x}" y2="76" stroke="#64748b" stroke-width="1.4" stroke-dasharray="3 2"/>`)
      .join('');
    body = `
      <circle cx="20" cy="60" r="6.5" fill="#dc2626"/>
      <text x="20" y="63" text-anchor="middle" font-size="7.5" font-weight="700" fill="#ffffff">T</text>
      ${topRow}
      ${botRow}
      ${arrows}
    `;
  } else {
    // relay_lanes
    body = `
      <line x1="56" y1="16" x2="56" y2="104" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="184" y1="16" x2="184" y2="104" stroke="#0f172a" stroke-width="1.5"/>
      ${[28, 50, 72, 94]
        .map(
          (y) => `
          <circle cx="24" cy="${y}" r="4.5" fill="#2563eb"/>
          <circle cx="38" cy="${y}" r="4.5" fill="#2563eb"/>
          <line x1="58" y1="${y}" x2="174" y2="${y}" stroke="#10b981" stroke-width="1.6" stroke-dasharray="4 3"/>
          <polygon points="182,${y} 175,${y - 4} 175,${y + 4}" fill="#f59e0b"/>
        `
        )
        .join('')}
      <text x="56" y="12" text-anchor="middle" font-size="7.5" font-weight="700" fill="#dc2626">START</text>
      <text x="184" y="12" text-anchor="middle" font-size="7.5" font-weight="700" fill="#0f172a">CONE</text>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 124" width="220" height="124">
    <rect x="2" y="2" width="216" height="120" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>
    ${body}
    <text x="110" y="116" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155">${safeLabel}</text>
  </svg>`;
}

/** 1-Click Pure English Microsoft Word (.doc) Export */
export function exportEnglishLessonPlanToWord(
  plan: EnglishLessonPlan,
  meta: {
    schoolName: string;
    teacherName: string;
    dateRange: string;
  }
) {
  const esc = (s: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');

  const levelLabel =
    plan.level === 'primary'
      ? 'Primary Physical Education'
      : plan.level === 'middle'
        ? 'Middle School Physical Education'
        : 'High School Physical Education';

  const rowsHtml = plan.rows
    .map((row) => {
      const svgDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        buildEnglishFormationSvgMarkup(row.formationKind, row.formationLabel)
      )}`;
      return `
        <tr>
          <td style="border:1px solid #334155;padding:8px;vertical-align:top;width:22%;">
            <div style="font-weight:bold;color:#1e3a8a;margin-bottom:4px;">${esc(row.phase)}</div>
            <div>${esc(row.content)}</div>
          </td>
          <td style="border:1px solid #334155;padding:8px;vertical-align:top;text-align:center;width:13%;">
            ${esc(row.quantification)}
          </td>
          <td style="border:1px solid #334155;padding:8px;vertical-align:top;width:43%;">
            ${esc(row.teacherStudentActivity)}
          </td>
          <td style="border:1px solid #334155;padding:8px;vertical-align:top;text-align:center;width:22%;">
            <img src="${svgDataUri}" width="155" style="max-width:100%;height:auto;border:1px solid #cbd5e1;" />
            <div style="font-size:9pt;color:#475569;margin-top:4px;">${esc(row.formationLabel)}</div>
          </td>
        </tr>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${esc(plan.lessonTitle)}</title>
  <style>
    @page { size: A4; margin: 1.8cm 1.5cm; }
    body { font-family: "Times New Roman", Georgia, serif; font-size: 11.5pt; color: #0f172a; line-height: 1.45; }
    h1 { font-size: 15pt; text-align: center; margin: 8px 0 4px; text-transform: uppercase; }
    h2 { font-size: 12pt; margin: 12px 0 4px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { border: 1px solid #334155; background: #eff6ff; padding: 8px; font-size: 10.5pt; text-align: center; }
  </style>
</head>
<body>
  <table style="border:none;margin-bottom:10px;">
    <tr>
      <td style="border:none;width:55%;vertical-align:top;">
        <strong>School:</strong> ${esc(meta.schoolName)}<br/>
        <strong>Department:</strong> ${esc(levelLabel)}
      </td>
      <td style="border:none;width:45%;text-align:right;vertical-align:top;">
        <strong>Week ${plan.week} · Grade ${plan.grade} · Period ${plan.period}</strong><br/>
        <span>Duration: ${plan.durationMin} minutes · ${esc(meta.dateRange)}</span>
      </td>
    </tr>
  </table>

  <h1>PHYSICAL EDUCATION LESSON PLAN</h1>
  <div style="text-align:center;font-weight:bold;margin-bottom:10px;">
    ${esc(plan.unitName)}<br/>
    Lesson: ${esc(plan.lessonTitle)}
  </div>

  <h2>I. LEARNING OBJECTIVES</h2>
  <p style="margin:3px 0;"><strong>1. Physical &amp; Motor Competencies:</strong> ${esc(plan.objectives.physical)}</p>
  <p style="margin:3px 0;"><strong>2. General Competencies:</strong> ${esc(plan.objectives.general)}</p>
  <p style="margin:3px 0;"><strong>3. Core Values &amp; Sportsmanship:</strong> ${esc(plan.objectives.values)}</p>

  <h2>II. EQUIPMENT &amp; SAFETY CHECKLIST</h2>
  <p style="margin:3px 0;"><strong>Equipment:</strong> ${esc(plan.equipment)}</p>
  <p style="margin:3px 0;"><strong>Safety Notes:</strong> ${esc(plan.safetyNotes)}</p>

  <h2>III. LESSON PROGRESSION</h2>
  <table>
    <thead>
      <tr>
        <th>Lesson Phase &amp; Content</th>
        <th>Time &amp; Reps</th>
        <th>Teacher &amp; Student Activities (Differentiated)</th>
        <th>Visuals &amp; Formations</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <table style="border:none;margin-top:24px;">
    <tr>
      <td style="border:none;width:50%;text-align:center;">
        <strong>DEPARTMENT APPROVAL</strong><br/><br/><br/>
        _______________________
      </td>
      <td style="border:none;width:50%;text-align:center;">
        <strong>PE EDUCATOR</strong><br/><br/><br/>
        <strong>${esc(meta.teacherName)}</strong>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `PE_SmartPlan_Grade${plan.grade}_Week${plan.week}_EN.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
