export type TacticalFieldSurface = 'turf_pro' | 'schoolyard' | 'wood_court' | 'track_pro';
export type TacticalAspectRatio = '9:16' | '16:9';
export type TacticalMarkerKind = 'station' | 'cone' | 'gate' | 'flag' | 'line_label';
export type TacticalRouteStyle = 'solid' | 'dashed' | 'dotted';
export type TacticalPropKind = 'none' | 'soccer_ball' | 'basketball' | 'baton_blue' | 'baton_orange';

export interface TacticalPoint {
  x: number; // 0..100 normalized within inner pitch area
  y: number; // 0..100 normalized within inner pitch area
}

export interface TacticalMarker {
  id: string;
  kind: TacticalMarkerKind;
  x: number; // 0..100
  y: number; // 0..100
  label?: string;
  color?: string;
  orientation?: 'h' | 'v';
}

export interface TacticalMeasurement {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string; // e.g. "30 m", "10 m", "7 m"
}

export interface TacticalRoute {
  id: string;
  name: string;
  points: TacticalPoint[];
  color: string;
  style: TacticalRouteStyle;
  closed?: boolean;
  showArrows?: boolean;
  width?: number;
}

export interface TacticalActor {
  id: string;
  label: string; // e.g. "1", "2", "3", "A1"
  routeId: string;
  color: string; // e.g. '#0284c7', '#ef4444', '#f59e0b'
  phaseOffset: number; // 0..1 starting position along route
  speedCyclesPerMin: number; // full route cycles per 60 seconds
  prop: TacticalPropKind;
  showTrail?: boolean;
}

export interface TacticalMetricCard {
  id: string;
  value: string;
  label: string;
}

export interface TacticalGameAnalysis {
  objective: string;
  preparation: string;
  rulesSummary: string;
  safetyNote: string;
  stepCues: string[];
}

export interface TacticalMotionDiagramSpec {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  surface: TacticalFieldSurface;
  aspectRatio: TacticalAspectRatio;
  durationSec: number; // 10, 15, 20, 30
  intensityPct: number; // e.g. 90 (displays live %88-%93)
  intensityZone: 1 | 2 | 3 | 4 | 5;
  brandLabel: string;
  markers: TacticalMarker[];
  measurements: TacticalMeasurement[];
  routes: TacticalRoute[];
  actors: TacticalActor[];
  metrics: [TacticalMetricCard, TacticalMetricCard, TacticalMetricCard, TacticalMetricCard];
  gameAnalysis?: TacticalGameAnalysis;
  narrationScript?: string;
  showStepBanner?: boolean;
  isCustom?: boolean;
  updatedAtMs?: number;
}

export interface SavedReferenceVideoItem {
  id: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  aspectRatio: TacticalAspectRatio;
  presetId: string;
  tags: string[];
  savedAtLabel: string;
}

export const SAVED_TACTICAL_REFERENCE_VIDEOS: SavedReferenceVideoItem[] = [
  {
    id: 'ref_toplu_aerobik_parkur',
    title: 'Mẫu Pro: Sơ đồ Thể lực Liên hoàn Có bóng (Aerobic Circuit)',
    subtitle:
      'Phong cách broadcast chuyên nghiệp: Sân cỏ kẻ sọc, HUD đồng hồ & nhịp tim trực tiếp, khung đo cự ly 30m/10m/7m, 9 trạm đánh số, vector đường chạy mượt & 4 thẻ định lượng.',
    videoUrl:
      '/assets/aistudio/AQOz13kDAIK7CaDUEgULrofzUQTWRWNw3jnIpByqt1lHK3xD_tf3JL7XikjoTFb6IsGl9dZmfKNaku_UXjniwp4nyNEyv7iAnpR54Js_45a0cbb2.mp4',
    aspectRatio: '9:16',
    presetId: 'preset_aerobic_ball_circuit',
    tags: ['9:16 Broadcast', 'Sân cỏ kẻ sọc', 'HUD Nhịp tim', '9 Trạm liên hoàn'],
    savedAtLabel: 'Video mẫu gốc đã lưu',
  },
];

export const CUSTOM_MOTION_DIAGRAMS_STORAGE_KEY = 'pe_smartplan_tactical_motion_diagrams_v1';

// Helper to build slalom cone column
function buildConeColumn(
  prefix: string,
  x: number,
  yStart: number,
  yEnd: number,
  count: number
): TacticalMarker[] {
  const out: TacticalMarker[] = [];
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0 : i / (count - 1);
    out.push({
      id: `${prefix}_${i}`,
      kind: 'cone',
      x,
      y: Number((yStart + (yEnd - yStart) * t).toFixed(2)),
    });
  }
  return out;
}

export const TACTICAL_MOTION_PRESETS: TacticalMotionDiagramSpec[] = [
  // 1. Faithful 1:1 Pro Vietnamese Recreation of the Saved Reference Video
  {
    id: 'preset_aerobic_ball_circuit',
    name: 'Thể lực Liên hoàn Có bóng (Chuẩn Video Mẫu Pro)',
    title: 'BÀI TẬP VẬN ĐỘNG LIÊN HOÀN CÓ BÓNG',
    subtitle: 'Sức bền · Dẫn bóng · Kiểm soát tốc độ & chuyển hướng',
    surface: 'turf_pro',
    aspectRatio: '9:16',
    durationSec: 15,
    intensityPct: 91,
    intensityZone: 4,
    brandLabel: 'PE SMARTPLAN 2.0',
    markers: [
      // Right vertical numbered stations 1 -> 9 (matching reference layout)
      { id: 'st_1', kind: 'station', x: 86, y: 12, label: '1' },
      { id: 'st_2', kind: 'station', x: 86, y: 27, label: '2' },
      { id: 'st_3', kind: 'station', x: 86, y: 42, label: '3' },
      { id: 'st_4', kind: 'station', x: 86, y: 56, label: '4' },
      { id: 'st_5', kind: 'station', x: 86, y: 86, label: '5' },
      // Inner / left stations & gates
      { id: 'gate_1', kind: 'gate', x: 20, y: 19, orientation: 'h' },
      { id: 'st_l2', kind: 'station', x: 28, y: 19, label: '2' },
      { id: 'gate_2', kind: 'gate', x: 20, y: 34, orientation: 'h' },
      { id: 'st_l4', kind: 'station', x: 28, y: 34, label: '4' },
      { id: 'gate_3', kind: 'gate', x: 20, y: 49, orientation: 'h' },
      { id: 'st_l6', kind: 'station', x: 28, y: 49, label: '6' },
      { id: 'st_r8', kind: 'station', x: 78, y: 69, label: '8' },
      // Left agility slalom cone track (lower half)
      ...buildConeColumn('slalom_l', 18, 55, 86, 8),
      // Extra cones near top-left & bottom
      { id: 'cone_tl_1', kind: 'cone', x: 18, y: 12 },
      { id: 'cone_tl_2', kind: 'cone', x: 18, y: 26 },
      { id: 'cone_tl_3', kind: 'cone', x: 18, y: 41 },
      { id: 'cone_br_1', kind: 'cone', x: 86, y: 69 },
      { id: 'cone_bl_end', kind: 'cone', x: 14, y: 92 },
    ],
    measurements: [
      { id: 'm_width', x1: 14, y1: 95, x2: 86, y2: 95, label: '30 m' },
      { id: 'm_r1', x1: 93, y1: 12, x2: 93, y2: 27, label: '10 m' },
      { id: 'm_r2', x1: 93, y1: 27, x2: 93, y2: 42, label: '10 m' },
      { id: 'm_r3', x1: 93, y1: 42, x2: 93, y2: 56, label: '10 m' },
      { id: 'm_r4', x1: 93, y1: 56, x2: 93, y2: 86, label: '15 m' },
      { id: 'm_l1', x1: 9, y1: 12, x2: 9, y2: 26, label: '7 m' },
      { id: 'm_l2', x1: 9, y1: 26, x2: 9, y2: 41, label: '7 m' },
      { id: 'm_l3', x1: 9, y1: 41, x2: 9, y2: 49, label: '3.5 m' },
      { id: 'm_l4', x1: 9, y1: 55, x2: 9, y2: 86, label: '10 m' },
    ],
    routes: [
      {
        id: 'route_main_circuit',
        name: 'Tuyến dẫn bóng liên hoàn 9 trạm',
        color: '#f59e0b',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 18, y: 12 },
          { x: 86, y: 12 },
          { x: 24, y: 19 },
          { x: 86, y: 27 },
          { x: 24, y: 34 },
          { x: 86, y: 42 },
          { x: 24, y: 49 },
          { x: 86, y: 56 },
          { x: 86, y: 86 },
          { x: 18, y: 90 },
          { x: 18, y: 82 },
          { x: 21, y: 77 },
          { x: 15, y: 72 },
          { x: 21, y: 67 },
          { x: 15, y: 62 },
          { x: 21, y: 57 },
          { x: 18, y: 52 },
        ],
      },
      {
        id: 'route_pass_return',
        name: 'Đường bật nhả tốc độ trạm 8',
        color: '#38bdf8',
        style: 'dashed',
        closed: false,
        showArrows: true,
        width: 2.5,
        points: [
          { x: 78, y: 69 },
          { x: 86, y: 56 },
          { x: 86, y: 86 },
        ],
      },
    ],
    actors: [
      {
        id: 'a1',
        label: '1',
        routeId: 'route_main_circuit',
        color: '#0284c7',
        phaseOffset: 0.0,
        speedCyclesPerMin: 2.8,
        prop: 'soccer_ball',
        showTrail: true,
      },
      {
        id: 'a2',
        label: '3',
        routeId: 'route_main_circuit',
        color: '#0284c7',
        phaseOffset: 0.16,
        speedCyclesPerMin: 2.8,
        prop: 'soccer_ball',
        showTrail: true,
      },
      {
        id: 'a3',
        label: '5',
        routeId: 'route_main_circuit',
        color: '#0284c7',
        phaseOffset: 0.33,
        speedCyclesPerMin: 2.8,
        prop: 'soccer_ball',
        showTrail: true,
      },
      {
        id: 'a4',
        label: '7',
        routeId: 'route_main_circuit',
        color: '#0284c7',
        phaseOffset: 0.5,
        speedCyclesPerMin: 2.8,
        prop: 'soccer_ball',
        showTrail: true,
      },
      {
        id: 'a5',
        label: '9',
        routeId: 'route_main_circuit',
        color: '#0ea5e9',
        phaseOffset: 0.67,
        speedCyclesPerMin: 2.8,
        prop: 'soccer_ball',
        showTrail: true,
      },
      {
        id: 'a6',
        label: '11',
        routeId: 'route_main_circuit',
        color: '#0ea5e9',
        phaseOffset: 0.84,
        speedCyclesPerMin: 2.8,
        prop: 'soccer_ball',
        showTrail: true,
      },
    ],
    metrics: [
      { id: 'mc1', value: '4 x 4 phút', label: 'KHỐI LƯỢNG' },
      { id: 'mc2', value: '85–92%', label: 'CƯỜNG ĐỘ' },
      { id: 'mc3', value: '3 phút', label: 'QUÃNG NGHỈ' },
      { id: 'mc4', value: '2 buổi/tuần', label: 'TẦN SUẤT' },
    ],
  },

  // 2. Relay Baton Game (SGK GDTC Lớp 5 Trang 32)
  {
    id: 'preset_relay_baton_grade5',
    name: 'Trò chơi Trao gậy Tiếp sức 2x15m (GDTC Lớp 5)',
    title: 'TRÒ CHƠI: TRAO GẬY TIẾP SỨC',
    subtitle: 'SGK GDTC Lớp 5 · Nhanh nhẹn · Phối hợp đồng đội',
    surface: 'schoolyard',
    aspectRatio: '16:9',
    durationSec: 15,
    intensityPct: 84,
    intensityZone: 3,
    brandLabel: 'PE SMARTPLAN 2.0',
    markers: [
      { id: 'cb_lbl', kind: 'line_label', x: 16, y: 12, label: 'VẠCH CB' },
      { id: 'xp_lbl', kind: 'line_label', x: 24, y: 12, label: 'VẠCH XP' },
      { id: 'cone_top', kind: 'cone', x: 84, y: 34 },
      { id: 'cone_bot', kind: 'cone', x: 84, y: 68 },
      { id: 'st_d1', kind: 'station', x: 16, y: 34, label: 'Đ1' },
      { id: 'st_d2', kind: 'station', x: 16, y: 68, label: 'Đ2' },
      { id: 'gv_st', kind: 'station', x: 50, y: 14, label: 'GV' },
    ],
    measurements: [
      { id: 'm_cbxp', x1: 16, y1: 86, x2: 24, y2: 86, label: '1.5 m' },
      { id: 'm_run', x1: 24, y1: 86, x2: 84, y2: 86, label: '15 m' },
      { id: 'm_lane', x1: 92, y1: 34, x2: 92, y2: 68, label: '3 m' },
    ],
    routes: [
      {
        id: 'lane_team_1',
        name: 'Đường chạy Đội 1 (Xanh)',
        color: '#38bdf8',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 24, y: 30 },
          { x: 84, y: 30 },
          { x: 88, y: 34 },
          { x: 84, y: 39 },
          { x: 24, y: 39 },
          { x: 20, y: 34 },
        ],
      },
      {
        id: 'lane_team_2',
        name: 'Đường chạy Đội 2 (Cam)',
        color: '#f97316',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 24, y: 64 },
          { x: 84, y: 64 },
          { x: 88, y: 68 },
          { x: 84, y: 73 },
          { x: 24, y: 73 },
          { x: 20, y: 68 },
        ],
      },
    ],
    actors: [
      {
        id: 't1_r1',
        label: '1',
        routeId: 'lane_team_1',
        color: '#0284c7',
        phaseOffset: 0.0,
        speedCyclesPerMin: 5.5,
        prop: 'baton_blue',
        showTrail: true,
      },
      {
        id: 't2_r1',
        label: '1',
        routeId: 'lane_team_2',
        color: '#ea580c',
        phaseOffset: 0.04,
        speedCyclesPerMin: 5.3,
        prop: 'baton_orange',
        showTrail: true,
      },
    ],
    metrics: [
      { id: 'r1', value: '2–3 lượt', label: 'SỐ LƯỢT CHƠI' },
      { id: 'r2', value: '15m x 2', label: 'CỰ LY CHẠY' },
      { id: 'r3', value: '1–2 phút', label: 'HỒI PHỤC' },
      { id: 'r4', value: 'Lớp 4–5', label: 'ĐỐI TƯỢNG' },
    ],
  },

  // 3. Agility Slalom + Shuttle Sprint 4x10m (THCS / THPT)
  {
    id: 'preset_slalom_shuttle_speed',
    name: 'Chạy Con Thoi & Luồn Cọc Tốc Độ (THCS/THPT)',
    title: 'CHẠY CON THOI & LUỒN CỌC TỐC ĐỘ',
    subtitle: 'Sức nhanh · Phản xạ chuyển hướng · Thăng bằng động',
    surface: 'turf_pro',
    aspectRatio: '9:16',
    durationSec: 15,
    intensityPct: 93,
    intensityZone: 5,
    brandLabel: 'PE SMARTPLAN 2.0',
    markers: [
      { id: 's_start', kind: 'station', x: 20, y: 86, label: 'XP' },
      { id: 's_t1', kind: 'station', x: 80, y: 86, label: '1' },
      { id: 's_t2', kind: 'station', x: 80, y: 50, label: '2' },
      { id: 's_t3', kind: 'station', x: 20, y: 50, label: '3' },
      { id: 's_t4', kind: 'station', x: 50, y: 14, label: '4' },
      ...buildConeColumn('sl_mid', 50, 26, 74, 6),
    ],
    measurements: [
      { id: 'ms_1', x1: 20, y1: 93, x2: 80, y2: 93, label: '10 m' },
      { id: 'ms_2', x1: 90, y1: 50, x2: 90, y2: 86, label: '10 m' },
      { id: 'ms_3', x1: 90, y1: 14, x2: 90, y2: 50, label: '10 m' },
      { id: 'ms_4', x1: 10, y1: 26, x2: 10, y2: 74, label: '6 cọc · 2m' },
    ],
    routes: [
      {
        id: 'route_shuttle',
        name: 'Tuyến tốc độ zíc-zắc 4 trạm',
        color: '#22c55e',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 20, y: 86 },
          { x: 80, y: 86 },
          { x: 80, y: 50 },
          { x: 20, y: 50 },
          { x: 44, y: 70 },
          { x: 56, y: 60 },
          { x: 44, y: 50 },
          { x: 56, y: 40 },
          { x: 44, y: 30 },
          { x: 50, y: 14 },
          { x: 20, y: 18 },
        ],
      },
    ],
    actors: [
      {
        id: 'sp_1',
        label: '1',
        routeId: 'route_shuttle',
        color: '#ef4444',
        phaseOffset: 0.0,
        speedCyclesPerMin: 3.6,
        prop: 'none',
        showTrail: true,
      },
      {
        id: 'sp_2',
        label: '2',
        routeId: 'route_shuttle',
        color: '#f59e0b',
        phaseOffset: 0.33,
        speedCyclesPerMin: 3.6,
        prop: 'none',
        showTrail: true,
      },
      {
        id: 'sp_3',
        label: '3',
        routeId: 'route_shuttle',
        color: '#38bdf8',
        phaseOffset: 0.66,
        speedCyclesPerMin: 3.6,
        prop: 'none',
        showTrail: true,
      },
    ],
    metrics: [
      { id: 'sm1', value: '4 x 10m', label: 'CỰ LY TỐC ĐỘ' },
      { id: 'sm2', value: '90–95%', label: 'CƯỜNG ĐỘ' },
      { id: 'sm3', value: '90 giây', label: 'NGHỈ GIỮA TỔ' },
      { id: 'sm4', value: 'THCS – THPT', label: 'CẤP HỌC' },
    ],
  },

  // 4. Diamond Passing & Moving Drill (Bóng đá / Bóng rổ)
  {
    id: 'preset_diamond_passing',
    name: 'Phối hợp Chuyền & Di chuyển Hình Kim Cương',
    title: 'PHỐI HỢP CHUYỀN & DI CHUYỂN KIM CƯƠNG',
    subtitle: 'Chuyền một chạm · Chạy chỗ đổi trạm · Quan sát không gian',
    surface: 'wood_court',
    aspectRatio: '16:9',
    durationSec: 15,
    intensityPct: 82,
    intensityZone: 3,
    brandLabel: 'PE SMARTPLAN 2.0',
    markers: [
      { id: 'd_1', kind: 'station', x: 20, y: 50, label: '1' },
      { id: 'd_2', kind: 'station', x: 50, y: 18, label: '2' },
      { id: 'd_3', kind: 'station', x: 80, y: 50, label: '3' },
      { id: 'd_4', kind: 'station', x: 50, y: 82, label: '4' },
      { id: 'd_c1', kind: 'cone', x: 50, y: 50 },
    ],
    measurements: [
      { id: 'dm_1', x1: 20, y1: 92, x2: 80, y2: 92, label: '16 m' },
      { id: 'dm_2', x1: 90, y1: 18, x2: 90, y2: 82, label: '12 m' },
    ],
    routes: [
      {
        id: 'route_diamond_run',
        name: 'Tuyến chạy đổi trạm người chơi',
        color: '#f59e0b',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 20, y: 50 },
          { x: 50, y: 18 },
          { x: 80, y: 50 },
          { x: 50, y: 82 },
        ],
      },
      {
        id: 'route_diamond_ball',
        name: 'Đường chuyền bóng nhanh',
        color: '#38bdf8',
        style: 'dashed',
        closed: true,
        showArrows: true,
        width: 3,
        points: [
          { x: 20, y: 50 },
          { x: 50, y: 18 },
          { x: 80, y: 50 },
          { x: 50, y: 82 },
        ],
      },
    ],
    actors: [
      {
        id: 'dp_1',
        label: '1',
        routeId: 'route_diamond_run',
        color: '#2563eb',
        phaseOffset: 0.0,
        speedCyclesPerMin: 4.0,
        prop: 'basketball',
        showTrail: true,
      },
      {
        id: 'dp_2',
        label: '2',
        routeId: 'route_diamond_run',
        color: '#2563eb',
        phaseOffset: 0.25,
        speedCyclesPerMin: 4.0,
        prop: 'none',
        showTrail: true,
      },
      {
        id: 'dp_3',
        label: '3',
        routeId: 'route_diamond_run',
        color: '#2563eb',
        phaseOffset: 0.5,
        speedCyclesPerMin: 4.0,
        prop: 'none',
        showTrail: true,
      },
      {
        id: 'dp_4',
        label: '4',
        routeId: 'route_diamond_run',
        color: '#2563eb',
        phaseOffset: 0.75,
        speedCyclesPerMin: 4.0,
        prop: 'none',
        showTrail: true,
      },
    ],
    metrics: [
      { id: 'dmc1', value: '3 x 3 phút', label: 'THỜI LƯỢNG' },
      { id: 'dmc2', value: '80–85%', label: 'NHỊP TẬP' },
      { id: 'dmc3', value: '2 phút', label: 'NGHỈ ĐỔI CHIỀU' },
      { id: 'dmc4', value: '4–8 HS/nhóm', label: 'BIÊN CHẾ' },
    ],
  },

  // 5. Hurdle & Track Sprint Circuit (Sân điền kinh)
  {
    id: 'preset_track_hurdle_relay',
    name: 'Vượt Chướng Ngại Vật & Bứt Tốc (Sân Điền Kinh)',
    title: 'VƯỢT RÀO THẤP & BỨT TỐC ĐIỀN KINH',
    subtitle: 'Sức bật · Nhịp bước chạy · Tăng tốc đoạn cuối',
    surface: 'track_pro',
    aspectRatio: '16:9',
    durationSec: 15,
    intensityPct: 89,
    intensityZone: 4,
    brandLabel: 'PE SMARTPLAN 2.0',
    markers: [
      { id: 'tk_xp', kind: 'station', x: 14, y: 32, label: 'XP' },
      { id: 'tk_g1', kind: 'gate', x: 32, y: 32, orientation: 'v' },
      { id: 'tk_g2', kind: 'gate', x: 48, y: 32, orientation: 'v' },
      { id: 'tk_g3', kind: 'gate', x: 64, y: 32, orientation: 'v' },
      { id: 'tk_f1', kind: 'station', x: 86, y: 32, label: 'ĐÍCH' },
      { id: 'tk_xp2', kind: 'station', x: 14, y: 68, label: 'XP' },
      { id: 'tk_g4', kind: 'gate', x: 32, y: 68, orientation: 'v' },
      { id: 'tk_g5', kind: 'gate', x: 48, y: 68, orientation: 'v' },
      { id: 'tk_g6', kind: 'gate', x: 64, y: 68, orientation: 'v' },
      { id: 'tk_f2', kind: 'station', x: 86, y: 68, label: 'ĐÍCH' },
    ],
    measurements: [
      { id: 'tm_1', x1: 14, y1: 88, x2: 86, y2: 88, label: '30 m' },
      { id: 'tm_2', x1: 32, y1: 14, x2: 48, y2: 14, label: '6 m' },
      { id: 'tm_3', x1: 48, y1: 14, x2: 64, y2: 14, label: '6 m' },
    ],
    routes: [
      {
        id: 'track_lane_1',
        name: 'Đường chạy số 1',
        color: '#fbbf24',
        style: 'solid',
        closed: false,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 14, y: 32 },
          { x: 86, y: 32 },
        ],
      },
      {
        id: 'track_lane_2',
        name: 'Đường chạy số 2',
        color: '#38bdf8',
        style: 'solid',
        closed: false,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 14, y: 68 },
          { x: 86, y: 68 },
        ],
      },
    ],
    actors: [
      {
        id: 'tk_a1',
        label: 'A',
        routeId: 'track_lane_1',
        color: '#f59e0b',
        phaseOffset: 0.0,
        speedCyclesPerMin: 8.0,
        prop: 'none',
        showTrail: true,
      },
      {
        id: 'tk_a2',
        label: 'B',
        routeId: 'track_lane_2',
        color: '#0284c7',
        phaseOffset: 0.12,
        speedCyclesPerMin: 8.2,
        prop: 'none',
        showTrail: true,
      },
    ],
    metrics: [
      { id: 'tkc1', value: '3 x 30m', label: 'KHỐI LƯỢNG' },
      { id: 'tkc2', value: '85–90%', label: 'TỐC ĐỘ' },
      { id: 'tkc3', value: '2 phút', label: 'QUÃNG NGHỈ' },
      { id: 'tkc4', value: '3 rào thấp', label: 'DỤNG CỤ' },
    ],
  },
];

export function loadSavedCustomMotionDiagrams(): TacticalMotionDiagramSpec[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MOTION_DIAGRAMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TacticalMotionDiagramSpec[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomMotionDiagram(spec: TacticalMotionDiagramSpec): TacticalMotionDiagramSpec[] {
  const existing = loadSavedCustomMotionDiagrams();
  const stamped: TacticalMotionDiagramSpec = {
    ...spec,
    isCustom: true,
    updatedAtMs: Date.now(),
  };
  const next = [stamped, ...existing.filter((x) => x.id !== stamped.id)].slice(0, 30);
  try {
    localStorage.setItem(CUSTOM_MOTION_DIAGRAMS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function deleteCustomMotionDiagram(id: string): TacticalMotionDiagramSpec[] {
  const next = loadSavedCustomMotionDiagrams().filter((x) => x.id !== id);
  try {
    localStorage.setItem(CUSTOM_MOTION_DIAGRAMS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export interface SamplePeGamePrompt {
  id: string;
  gameName: string;
  educationLevel: 'primary' | 'thcs' | 'thpt';
  instructions: string;
}

export const SAMPLE_PE_GAME_PROMPTS: SamplePeGamePrompt[] = [
  {
    id: 'sample_relay_slalom_ball',
    gameName: 'Dẫn bóng luồn cọc tiếp sức',
    educationLevel: 'primary',
    instructions:
      'Chia lớp thành 2 đội đứng thành 2 hàng dọc sau vạch xuất phát. Cách vạch xuất phát 15 mét đặt 2 cọc chuẩn, trên mỗi làn đặt 4 chóp nón cách nhau 2 mét. Khi có tiếng còi, bạn số 1 dẫn bóng bằng chân luồn qua các chóp nón, vòng qua cọc chuẩn rồi dẫn bóng về trao cho bạn số 2. Đội nào hoàn thành trước và không làm đổ cọc là thắng cuộc.',
  },
  {
    id: 'sample_cat_mouse_circle',
    gameName: 'Trò chơi Mèo đuổi Chuột (Vòng tròn)',
    educationLevel: 'primary',
    instructions:
      'Cả lớp nắm tay nhau đứng thành vòng tròn rộng trên sân trường, giơ tay cao tạo thành các cửa hang. Chọn 1 bạn đóng vai Mèo và 1 bạn đóng vai Chuột đứng đối diện nhau trong vòng tròn. Khi có hiệu lệnh còi, Chuột chạy luồn lách qua các cửa hang, Mèo chạy đuổi theo đúng đường Chuột đã chạy. Nếu Mèo chạm được vào Chuột trong 30 giây thì Mèo thắng, sau đó đổi vai chơi tiếp.',
  },
  {
    id: 'sample_hurdle_relay',
    gameName: 'Vượt chướng ngại vật tiếp sức 20m',
    educationLevel: 'thcs',
    instructions:
      'Chia học sinh thành 2 đội thi đấu trên 2 làn đường chạy song song dài 20 mét, mỗi làn bố trí 3 rào thấp cao 30cm cách đều nhau 4 mét. Khi có lệnh xuất phát, học sinh chạy nhanh bật nhảy vượt qua cả 3 rào, chạm tay vào cọc đích rồi chạy dọc biên quay về vỗ tay cho đồng đội tiếp theo. Không xô đẩy, chạm rào phải dựng lại.',
  },
  {
    id: 'sample_diamond_pass',
    gameName: 'Chuyền bóng rổ di chuyển hình Kim Cương',
    educationLevel: 'thpt',
    instructions:
      'Bố trí 4 trạm tạo thành hình kim cương cạnh 10 mét trên sân gỗ nhà thi đấu. Học sinh chia đều ở 4 góc: trạm 1 chuyền bóng rổ hai tay trước ngực sang trạm 2 rồi chạy nhanh theo hướng bóng di chuyển tới xếp sau hàng trạm 2; tiếp tục chuyền sang trạm 3, trạm 4 và về trạm 1 liên tục trong 3 phút.',
  },
];

export const PRESET_GAME_GUIDES: Record<
  string,
  { gameAnalysis: TacticalGameAnalysis; narrationScript: string }
> = {
  preset_aerobic_ball_circuit: {
    gameAnalysis: {
      objective: 'Phát triển sức bền ưa khí, kỹ năng dẫn bóng bằng mu bàn chân và kiểm soát tốc độ chuyển hướng.',
      preparation: 'Sân 30m x 45m, 9 trạm đánh số, 3 cổng rào, dãy 8 chóp luồn lách và bóng đá cho từng nhóm.',
      rulesSummary: 'Học sinh dẫn bóng theo đúng thứ tự mũi tên từ trạm 1 qua các cổng, luồn chóp zíc-zắc và hoàn thành vòng kín liên tục.',
      safetyNote: 'Giữ khoảng cách tối thiểu 3 mét giữa các bạn, không tranh cướp bóng cắt ngang làn chạy.',
      stepCues: [
        'Chuẩn bị: Xếp hàng tại trạm 1, mỗi học sinh cầm hoặc đặt sẵn 1 quả bóng dưới chân.',
        'Giai đoạn 1: Nghe còi, dẫn bóng chéo qua các trạm 1–2–3–4 và luồn qua 3 cổng rào.',
        'Giai đoạn 2: Tăng tốc dọc biên phải tới trạm 5, chuyển sang dãy 8 chóp nón luồn lách zíc-zắc.',
        'Hoàn thành: Dẫn bóng về trạm xuất phát, giữ nhịp thở đều và tiếp tục lượt kế tiếp.',
      ],
    },
    narrationScript:
      'Xin chào các em! Hôm nay chúng ta tập bài Vận động liên hoàn có bóng trên sân 30 mét. Các em xếp hàng tại trạm 1, khi nghe tiếng còi, lần lượt dẫn bóng theo mũi tên vàng qua các trạm và cổng rào, sau đó chạy dọc biên xuống trạm 5 rồi dẫn bóng luồn zíc-zắc qua 8 chóp nón để quay về. Chú ý giữ khoảng cách an toàn 3 mét và kiểm soát bóng sát chân nhé. Chuẩn bị, bắt đầu!',
  },
  preset_relay_baton_grade5: {
    gameAnalysis: {
      objective: 'Rèn luyện sức nhanh, khả năng phối hợp trao nhận gậy tiếp sức và tinh thần đồng đội lớp 4–5.',
      preparation: 'Kẻ vạch chuẩn bị cách vạch xuất phát 1,5 mét; đặt 2 cọc đích cách vạch xuất phát 15 mét cho 2 đội.',
      rulesSummary: 'Nghe lệnh còi, bạn số 1 cầm gậy chạy nhanh vòng qua cọc đích rồi chạy về trao gậy cho bạn số 2. Đội xong trước thắng.',
      safetyNote: 'Chạy đúng làn quy định, vòng qua cọc từ trái sang phải, không ném gậy khi trao cho bạn.',
      stepCues: [
        'Chuẩn bị: Chia 2 đội xanh và cam đứng hàng dọc sau vạch chuẩn bị, bạn số 1 cầm gậy tại vạch xuất phát.',
        'Xuất phát: Nghe tiếng còi, hai bạn số 1 bứt tốc chạy thẳng 15 mét hướng tới cọc đích.',
        'Vòng cọc & Quay về: Vòng nhanh qua cọc nón, chạy hết tốc độ quay lại vạch xuất phát.',
        'Trao gậy: Trao gậy tận tay cho bạn số 2 rồi về cuối hàng; đội nào hoàn thành trước sẽ chiến thắng!',
      ],
    },
    narrationScript:
      'Mời hai đội vào vị trí cho trò chơi Trao gậy tiếp sức 15 mét! Các em đứng thành 2 hàng dọc sau vạch chuẩn bị, bạn số 1 cầm gậy đứng sát vạch xuất phát. Khi nghe tiếng còi của giáo viên, bạn số 1 chạy thật nhanh 15 mét, vòng qua cọc đích rồi quay về trao gậy tận tay cho bạn số 2, sau đó di chuyển xuống cuối hàng. Nhớ chạy đúng làn và không ném gậy nhé. Sẵn sàng, bắt đầu!',
  },
  preset_slalom_shuttle_speed: {
    gameAnalysis: {
      objective: 'Phát triển sức nhanh, phản xạ đổi hướng đột ngột và giữ thăng bằng động cho học sinh THCS/THPT.',
      preparation: 'Sân 10m x 20m gồm 4 trạm góc và 6 chóp nón thẳng hàng ở trục giữa cách nhau 2 mét.',
      rulesSummary: 'Xuất phát từ vạch XP, chạy con thoi qua trạm 1–2–3 rồi luồn zíc-zắc tốc độ qua 6 chóp lên trạm 4 và về đích.',
      safetyNote: 'Hạ thấp trọng tâm khi đổi hướng ở các góc và chóp nón để tránh trượt ngã.',
      stepCues: [
        'Chuẩn bị: Đứng tư thế xuất phát cao tại vạch XP, mắt quan sát hướng chạy tới trạm 1.',
        'Chạy con thoi: Bứt tốc qua trạm 1, đổi hướng dọc lên trạm 2 và cắt ngang sang trạm 3.',
        'Luồn cọc zíc-zắc: Hạ thấp trọng tâm, đảo chân nhanh luồn qua dãy 6 chóp nón trục giữa.',
        'Về đích: Chạm trạm 4, thả lỏng chạy nhẹ theo biên trái về điểm xuất phát để hồi phục.',
      ],
    },
    narrationScript:
      'Các em chú ý quan sát sơ đồ bài Chạy con thoi và luồn cọc tốc độ! Từ vạch xuất phát, khi có hiệu lệnh, các em chạy hết tốc lực sang trạm 1, lên trạm 2 rồi cắt ngang qua trạm 3. Tiếp theo hạ thấp trọng tâm luồn zíc-zắc thật nhanh qua 6 chóp nón ở giữa sân lên trạm 4 và chạy nhẹ về điểm xuất phát. Lưu ý giảm tốc nhẹ khi vào cua để đảm bảo an toàn. Sẵn sàng, xuất phát!',
  },
};

export function getSpecGameGuide(spec: TacticalMotionDiagramSpec): {
  gameAnalysis: TacticalGameAnalysis;
  narrationScript: string;
} {
  if (spec.gameAnalysis && spec.narrationScript) {
    return {
      gameAnalysis: spec.gameAnalysis,
      narrationScript: spec.narrationScript,
    };
  }
  const presetGuide = PRESET_GAME_GUIDES[spec.id];
  if (presetGuide) {
    return {
      gameAnalysis: spec.gameAnalysis || presetGuide.gameAnalysis,
      narrationScript: spec.narrationScript || presetGuide.narrationScript,
    };
  }
  const fallbackSteps = [
    `Chuẩn bị: Tổ chức đội hình theo đúng các trạm và vạch quy định của ${spec.title}.`,
    `Thực hiện: Khi có hiệu lệnh còi, học sinh di chuyển đúng hướng mũi tên trên sân.`,
    `Phối hợp: Giữ đúng cự ly, tốc độ và thực hiện trọn vẹn kỹ thuật/luật chơi.`,
    `Kết thúc: Hoàn thành lượt di chuyển, về vị trí tập hợp an toàn và cổ vũ đồng đội.`,
  ];
  return {
    gameAnalysis: spec.gameAnalysis || {
      objective: spec.subtitle || 'Rèn luyện thể lực, sự nhanh nhẹn và tinh thần phối hợp đồng đội.',
      preparation: `Sân tập có bố trí ${spec.markers.length} trạm/dụng cụ và ${spec.routes.length} tuyến di chuyển rõ ràng.`,
      rulesSummary: 'Học sinh thực hiện đúng thứ tự di chuyển theo mũi tên trên sơ đồ khi có hiệu lệnh còi.',
      safetyNote: 'Khởi động kỹ khớp cổ chân, đầu gối; chạy đúng làn và giữ khoảng cách an toàn.',
      stepCues: fallbackSteps,
    },
    narrationScript:
      spec.narrationScript ||
      `Xin chào các em! Mời các em quan sát sơ đồ bài tập ${spec.title}. Khi nghe tiếng còi, các em xuất phát và di chuyển theo đúng hướng mũi tên trên sân, giữ khoảng cách an toàn và cổ vũ đồng đội thật nhiệt tình nhé. Chuẩn bị, bắt đầu!`,
  };
}

/**
 * Deterministic smart fallback analyzer so teachers can generate an accurate animated
 * game diagram + analysis + Vietnamese voiceover script even when AI is offline/busy.
 */
export function buildGameMotionDiagramFallback(params: {
  gameName: string;
  instructions: string;
  educationLevel: 'primary' | 'thcs' | 'thpt';
  aspectRatio: TacticalAspectRatio;
}): TacticalMotionDiagramSpec {
  const cleanName = params.gameName.trim() || 'Trò chơi vận động tiếp sức';
  const rawInst = params.instructions.trim();
  const lower = `${cleanName} ${rawInst}`.toLowerCase();

  // Detect surface
  let surface: TacticalFieldSurface = 'schoolyard';
  if (/bóng đá|sân cỏ|dẫn bóng|sút cầu môn/.test(lower)) surface = 'turf_pro';
  else if (/bóng rổ|bóng chuyền|nhà thi đấu|sân gỗ|kim cương/.test(lower)) surface = 'wood_court';
  else if (/rào|điền kinh|đường chạy|chạy cự ly|bứt tốc/.test(lower)) surface = 'track_pro';

  // Detect prop
  let prop: TacticalPropKind = 'none';
  if (/bóng đá|dẫn bóng bằng chân|sút bóng/.test(lower)) prop = 'soccer_ball';
  else if (/bóng rổ|bóng chuyền|chuyền bóng|ném bóng/.test(lower)) prop = 'basketball';
  else if (/gậy|tiếp sức/.test(lower)) prop = 'baton_blue';

  // Extract distance if written (e.g., "15m", "20 mét")
  const distMatch = lower.match(/(\d{1,2})\s*(?:m|mét)/);
  const distanceLabel = distMatch ? `${distMatch[1]} m` : '15 m';

  const levelText =
    params.educationLevel === 'thpt'
      ? 'Lớp 10–12'
      : params.educationLevel === 'thcs'
        ? 'Lớp 6–9'
        : 'Lớp 1–5';

  const isCircleGame = /vòng tròn|mèo đuổi chuột|kết bạn|đổi chỗ|chạy vòng tròn/.test(lower);
  const isDiamondGame = /kim cương|4 góc|hình vuông|4 trạm/.test(lower);
  const isHurdleGame = /vượt rào|chướng ngại vật|bật nhảy|nhảy ô|nhảy bao bố/.test(lower);
  const isSlalomGame = /luồn cọc|zíc-zắc|zic zac|chóp nón/.test(lower);

  let markers: TacticalMarker[] = [];
  let measurements: TacticalMeasurement[] = [];
  let routes: TacticalRoute[] = [];
  let actors: TacticalActor[] = [];

  if (isCircleGame) {
    // Circular ring game layout (e.g., Mèo đuổi Chuột / Kết bạn)
    const cx = 50;
    const cy = 52;
    const rx = params.aspectRatio === '9:16' ? 34 : 26;
    const ry = params.aspectRatio === '9:16' ? 28 : 34;
    const ringPts: TacticalPoint[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x = Number((cx + Math.cos(a) * rx).toFixed(1));
      const y = Number((cy + Math.sin(a) * ry).toFixed(1));
      ringPts.push({ x, y });
      markers.push({ id: `ring_${i}`, kind: 'station', x, y, label: String(i + 1) });
    }
    markers.push({ id: 'gv_c', kind: 'line_label', x: 50, y: 12, label: 'GV ĐIỀU KHIỂN' });
    measurements = [{ id: 'm_dia', x1: cx - rx, y1: 90, x2: cx + rx, y2: 90, label: `Đường kính ${distanceLabel}` }];
    routes = [
      {
        id: 'route_chase_outer',
        name: 'Tuyến chạy đuổi vòng tròn',
        color: '#f59e0b',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: [
          { x: cx + rx * 0.72, y: cy - ry * 0.35 },
          { x: cx + rx * 1.08, y: cy + ry * 0.15 },
          { x: cx + rx * 0.45, y: cy + ry * 0.85 },
          { x: cx - rx * 0.55, y: cy + ry * 0.72 },
          { x: cx - rx * 1.08, y: cy },
          { x: cx - rx * 0.55, y: cy - ry * 0.78 },
          { x: cx + rx * 0.35, y: cy - ry * 0.88 },
        ],
      },
    ];
    actors = [
      { id: 'ac_1', label: 'A', routeId: 'route_chase_outer', color: '#0284c7', phaseOffset: 0.0, speedCyclesPerMin: 4.5, prop, showTrail: true },
      { id: 'ac_2', label: 'B', routeId: 'route_chase_outer', color: '#ef4444', phaseOffset: 0.84, speedCyclesPerMin: 4.5, prop: 'none', showTrail: true },
    ];
  } else if (isDiamondGame) {
    markers = [
      { id: 'd_1', kind: 'station', x: 50, y: 16, label: '1' },
      { id: 'd_2', kind: 'station', x: 82, y: 50, label: '2' },
      { id: 'd_3', kind: 'station', x: 50, y: 84, label: '3' },
      { id: 'd_4', kind: 'station', x: 18, y: 50, label: '4' },
      { id: 'd_gv', kind: 'line_label', x: 16, y: 14, label: 'GV' },
    ];
    measurements = [
      { id: 'md_1', x1: 50, y1: 16, x2: 82, y2: 50, label: distanceLabel },
      { id: 'md_2', x1: 18, y1: 92, x2: 82, y2: 92, label: distanceLabel },
    ];
    routes = [
      {
        id: 'route_diamond',
        name: 'Tuyến chuyền & di chuyển hình Kim cương',
        color: '#38bdf8',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: [
          { x: 50, y: 16 },
          { x: 82, y: 50 },
          { x: 50, y: 84 },
          { x: 18, y: 50 },
        ],
      },
    ];
    actors = [
      { id: 'da_1', label: '1', routeId: 'route_diamond', color: '#0284c7', phaseOffset: 0.0, speedCyclesPerMin: 4.0, prop: prop === 'none' ? 'basketball' : prop, showTrail: true },
      { id: 'da_2', label: '2', routeId: 'route_diamond', color: '#f59e0b', phaseOffset: 0.25, speedCyclesPerMin: 4.0, prop: 'none', showTrail: true },
      { id: 'da_3', label: '3', routeId: 'route_diamond', color: '#10b981', phaseOffset: 0.5, speedCyclesPerMin: 4.0, prop: 'none', showTrail: true },
      { id: 'da_4', label: '4', routeId: 'route_diamond', color: '#ef4444', phaseOffset: 0.75, speedCyclesPerMin: 4.0, prop: 'none', showTrail: true },
    ];
  } else {
    // Default 2-team relay / slalom / hurdle game layout
    markers = [
      { id: 'lb_cb', kind: 'line_label', x: 14, y: 12, label: 'VẠCH CB' },
      { id: 'lb_xp', kind: 'line_label', x: 24, y: 12, label: 'VẠCH XP' },
      { id: 'lb_gv', kind: 'station', x: 54, y: 12, label: 'GV' },
      { id: 'st_t1', kind: 'station', x: 16, y: 36, label: 'Đ1' },
      { id: 'st_t2', kind: 'station', x: 16, y: 68, label: 'Đ2' },
      { id: 'cone_e1', kind: 'cone', x: 86, y: 36 },
      { id: 'cone_e2', kind: 'cone', x: 86, y: 68 },
    ];
    if (isHurdleGame) {
      [40, 56, 72].forEach((gx, idx) => {
        markers.push({ id: `g1_${idx}`, kind: 'gate', x: gx, y: 36, orientation: 'v' });
        markers.push({ id: `g2_${idx}`, kind: 'gate', x: gx, y: 68, orientation: 'v' });
      });
    } else if (isSlalomGame) {
      [38, 52, 66, 78].forEach((cx, idx) => {
        markers.push({ id: `c1_${idx}`, kind: 'cone', x: cx, y: 36 });
        markers.push({ id: `c2_${idx}`, kind: 'cone', x: cx, y: 68 });
      });
    }
    measurements = [
      { id: 'mr_1', x1: 24, y1: 88, x2: 86, y2: 88, label: distanceLabel },
      { id: 'mr_2', x1: 93, y1: 36, x2: 93, y2: 68, label: '3 m' },
    ];

    const lane1Pts: TacticalPoint[] = isSlalomGame
      ? [
          { x: 24, y: 36 },
          { x: 38, y: 29 },
          { x: 52, y: 42 },
          { x: 66, y: 29 },
          { x: 78, y: 42 },
          { x: 89, y: 36 },
          { x: 86, y: 44 },
          { x: 24, y: 44 },
        ]
      : [
          { x: 24, y: 32 },
          { x: 86, y: 32 },
          { x: 90, y: 36 },
          { x: 86, y: 41 },
          { x: 24, y: 41 },
          { x: 20, y: 36 },
        ];
    const lane2Pts: TacticalPoint[] = lane1Pts.map((p) => ({ x: p.x, y: Number((p.y + 32).toFixed(1)) }));

    routes = [
      {
        id: 'route_team_a',
        name: 'Làn thi đấu Đội 1 (Xanh)',
        color: '#38bdf8',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: lane1Pts,
      },
      {
        id: 'route_team_b',
        name: 'Làn thi đấu Đội 2 (Cam)',
        color: '#f97316',
        style: 'solid',
        closed: true,
        showArrows: true,
        width: 3.5,
        points: lane2Pts,
      },
    ];
    actors = [
      { id: 'fa_1', label: '1', routeId: 'route_team_a', color: '#0284c7', phaseOffset: 0.0, speedCyclesPerMin: 5.0, prop, showTrail: true },
      { id: 'fa_2', label: '1', routeId: 'route_team_b', color: '#ea580c', phaseOffset: 0.05, speedCyclesPerMin: 4.8, prop: prop === 'baton_blue' ? 'baton_orange' : prop, showTrail: true },
    ];
  }

  const stepCues = [
    `Chuẩn bị: Tập hợp đội hình theo đúng vạch xuất phát và trạm sân của trò chơi ${cleanName}.`,
    `Khởi chạy: Khi có tiếng còi, học sinh di chuyển theo mũi tên và vượt qua các điểm quy định.`,
    `Luật chơi: Thực hiện đúng kỹ thuật, không phạm vạch và phối hợp nhịp nhàng cùng đồng đội.`,
    `Kết thúc: Hoàn thành lượt chơi an toàn, cổ vũ đồng đội và tổng kết đội chiến thắng!`,
  ];

  const shortInst = rawInst ? rawInst.slice(0, 170) : `di chuyển đúng tuyến mũi tên trên sơ đồ cự ly ${distanceLabel}`;
  const narrationScript = `Xin chào các em! Hôm nay chúng ta cùng chơi trò chơi ${cleanName}. Các em quan sát đội hình trên sân: ${shortInst}. Nhớ giữ khoảng cách an toàn, thực hiện đúng luật và cổ vũ đồng đội thật sôi nổi nhé. Chuẩn bị, bắt đầu!`;

  return {
    id: `game_ai_${Date.now()}`,
    name: cleanName,
    title: cleanName.toUpperCase(),
    subtitle: `Trò chơi vận động GDTC (${levelText}) · Nhanh nhẹn & Đồng đội`,
    surface,
    aspectRatio: params.aspectRatio,
    durationSec: 15,
    intensityPct: 86,
    intensityZone: 3,
    brandLabel: 'PE SMARTPLAN 2.0',
    markers,
    measurements,
    routes,
    actors,
    metrics: [
      { id: 'gm1', value: '2–3 lượt', label: 'SỐ LƯỢT CHƠI' },
      { id: 'gm2', value: distanceLabel, label: 'CỰ LY SÂN' },
      { id: 'gm3', value: '1–2 phút', label: 'HỒI PHỤC' },
      { id: 'gm4', value: levelText, label: 'ĐỐI TƯỢNG' },
    ],
    gameAnalysis: {
      objective: `Phát triển tốc độ, sự khéo léo và tinh thần đoàn kết qua trò chơi "${cleanName}".`,
      preparation: `Bố trí sân cự ly ${distanceLabel}, đầy đủ trạm, vạch chuẩn bị/xuất phát và dụng cụ cần thiết.`,
      rulesSummary: rawInst || 'Nghe còi xuất phát, di chuyển đúng hướng mũi tên trên sơ đồ và phối hợp nhịp nhàng theo lượt.',
      safetyNote: 'Chạy đúng làn quy định, không xô đẩy bạn, hạ thấp trọng tâm khi chuyển hướng.',
      stepCues,
    },
    narrationScript,
    showStepBanner: true,
    isCustom: true,
    updatedAtMs: Date.now(),
  };
}

export function getCanvasResolution(aspectRatio: TacticalAspectRatio, preview = false): {
  width: number;
  height: number;
} {
  if (aspectRatio === '9:16') {
    return preview ? { width: 540, height: 960 } : { width: 1080, height: 1920 };
  }
  return preview ? { width: 960, height: 540 } : { width: 1920, height: 1080 };
}

export function getPitchRect(width: number, height: number, aspectRatio: TacticalAspectRatio) {
  const topHudH = Math.round(aspectRatio === '9:16' ? height * 0.088 : height * 0.125);
  const bottomHudH = Math.round(aspectRatio === '9:16' ? height * 0.1 : height * 0.145);
  const padX = Math.round(width * 0.04);
  const padY = Math.round(height * 0.018);
  return {
    topHudH,
    bottomHudH,
    x: padX,
    y: topHudH + padY,
    w: width - padX * 2,
    h: height - topHudH - bottomHudH - padY * 2,
  };
}

function sampleRoutePoint(
  route: TacticalRoute,
  tNorm: number
): { x: number; y: number; angle: number } {
  const pts = route.points;
  if (pts.length === 0) return { x: 50, y: 50, angle: 0 };
  if (pts.length === 1) return { x: pts[0].x, y: pts[0].y, angle: 0 };

  const segPoints = route.closed ? [...pts, pts[0]] : pts;
  const lengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < segPoints.length - 1; i++) {
    const dx = segPoints[i + 1].x - segPoints[i].x;
    const dy = segPoints[i + 1].y - segPoints[i].y;
    const d = Math.hypot(dx, dy);
    lengths.push(d);
    totalLen += d;
  }
  if (totalLen <= 0.0001) return { x: pts[0].x, y: pts[0].y, angle: 0 };

  const wrapped = ((tNorm % 1) + 1) % 1;
  let targetDist = wrapped * totalLen;
  for (let i = 0; i < lengths.length; i++) {
    const segLen = lengths[i];
    if (targetDist <= segLen || i === lengths.length - 1) {
      const localT = segLen > 0.0001 ? Math.max(0, Math.min(1, targetDist / segLen)) : 0;
      const p0 = segPoints[i];
      const p1 = segPoints[i + 1];
      return {
        x: p0.x + (p1.x - p0.x) * localT,
        y: p0.y + (p1.y - p0.y) * localT,
        angle: Math.atan2(p1.y - p0.y, p1.x - p0.x),
      };
    }
    targetDist -= segLen;
  }
  return { x: pts[0].x, y: pts[0].y, angle: 0 };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawSurface(
  ctx: CanvasRenderingContext2D,
  surface: TacticalFieldSurface,
  px: number,
  py: number,
  pw: number,
  ph: number,
  scale: number
) {
  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, 18 * scale);
  ctx.clip();

  if (surface === 'turf_pro') {
    const stripes = 14;
    const stripeH = ph / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1b5a22' : '#216929';
      ctx.fillRect(px, py + i * stripeH, pw, stripeH + 1);
    }
    // Subtle vertical mowed sheen
    const sheen = ctx.createRadialGradient(
      px + pw * 0.5,
      py + ph * 0.45,
      pw * 0.08,
      px + pw * 0.5,
      py + ph * 0.5,
      Math.max(pw, ph) * 0.72
    );
    sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = sheen;
    ctx.fillRect(px, py, pw, ph);
  } else if (surface === 'schoolyard') {
    const grad = ctx.createLinearGradient(px, py, px, py + ph);
    grad.addColorStop(0, '#1e3a5f');
    grad.addColorStop(1, '#162d4c');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, pw, ph);
    // Inner green-teal court rectangle
    ctx.fillStyle = '#0f4c5c';
    ctx.fillRect(px + pw * 0.06, py + ph * 0.06, pw * 0.88, ph * 0.88);
  } else if (surface === 'wood_court') {
    const slats = 20;
    const slatW = pw / slats;
    for (let i = 0; i < slats; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#8a5a32' : '#7d502b';
      ctx.fillRect(px + i * slatW, py, slatW + 1, ph);
    }
    const gloss = ctx.createRadialGradient(
      px + pw * 0.5,
      py + ph * 0.5,
      pw * 0.05,
      px + pw * 0.5,
      py + ph * 0.5,
      Math.max(pw, ph) * 0.75
    );
    gloss.addColorStop(0, 'rgba(255,235,195,0.14)');
    gloss.addColorStop(1, 'rgba(20,10,0,0.34)');
    ctx.fillStyle = gloss;
    ctx.fillRect(px, py, pw, ph);
  } else {
    // Athletic Track
    ctx.fillStyle = '#8b3727';
    ctx.fillRect(px, py, pw, ph);
    // Track lane lines
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 1.5 * scale;
    const laneCount = 4;
    for (let i = 1; i <= laneCount; i++) {
      const yLine = py + (ph / (laneCount + 1)) * i;
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.04, yLine);
      ctx.lineTo(px + pw * 0.96, yLine);
      ctx.stroke();
    }
  }

  // Crisp subtle tactical pitch border & center geometry
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2 * scale;
  const insetX = pw * 0.06;
  const insetY = ph * 0.05;
  ctx.strokeRect(px + insetX, py + insetY, pw - insetX * 2, ph - insetY * 2);

  // Center line & circle
  if (surface !== 'track_pro') {
    ctx.beginPath();
    if (ph > pw) {
      ctx.moveTo(px + insetX, py + ph * 0.5);
      ctx.lineTo(px + pw - insetX, py + ph * 0.5);
    } else {
      ctx.moveTo(px + pw * 0.5, py + insetY);
      ctx.lineTo(px + pw * 0.5, py + ph - insetY);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px + pw * 0.5, py + ph * 0.5, Math.min(pw, ph) * 0.12, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // Outer pitch frame stroke
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.32)';
  ctx.lineWidth = 2 * scale;
  drawRoundedRect(ctx, px, py, pw, ph, 18 * scale);
  ctx.stroke();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size * 0.75, 0);
  ctx.lineTo(-size * 0.55, -size * 0.48);
  ctx.lineTo(-size * 0.25, 0);
  ctx.lineTo(-size * 0.55, size * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawActorProp(
  ctx: CanvasRenderingContext2D,
  prop: TacticalPropKind,
  x: number,
  y: number,
  angle: number,
  radius: number
) {
  if (prop === 'none') return;
  const px = x + Math.cos(angle) * radius * 1.35;
  const py = y + Math.sin(angle) * radius * 1.35;

  ctx.save();
  if (prop === 'soccer_ball') {
    const r = radius * 0.48;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.2, r * 0.22);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(px, py, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'basketball') {
    const r = radius * 0.52;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = Math.max(1.2, r * 0.2);
    ctx.stroke();
  } else {
    // Relay baton
    ctx.translate(px, py);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = prop === 'baton_blue' ? '#38bdf8' : '#fb923c';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, -radius * 0.65, -radius * 0.18, radius * 1.3, radius * 0.36, radius * 0.18);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Renders one broadcast-grade frame of the Tactical Motion Diagram at elapsedSec.
 */
export function renderTacticalMotionFrame(
  ctx: CanvasRenderingContext2D,
  spec: TacticalMotionDiagramSpec,
  elapsedSec: number,
  options?: { selectedMarkerId?: string | null }
) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const scale = width / (spec.aspectRatio === '9:16' ? 540 : 960);

  // 1. Deep Broadcast Dark Background
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#07140d');
  bg.addColorStop(0.5, '#0b1c12');
  bg.addColorStop(1, '#06110b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const pitch = getPitchRect(width, height, spec.aspectRatio);
  const toCanvasX = (nx: number) => pitch.x + (nx / 100) * pitch.w;
  const toCanvasY = (ny: number) => pitch.y + (ny / 100) * pitch.h;

  // 2. Top Tactical HUD Bar
  const hudPad = Math.round(width * 0.036);
  const hudY = Math.round(pitch.topHudH * 0.14);
  const hudH = Math.round(pitch.topHudH * 0.78);
  ctx.fillStyle = 'rgba(10, 22, 16, 0.92)';
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
  ctx.lineWidth = 1.5 * scale;
  drawRoundedRect(ctx, hudPad, hudY, width - hudPad * 2, hudH, 12 * scale);
  ctx.fill();
  ctx.stroke();

  // Brand Badge Square
  const badgeSize = Math.round(hudH * 0.7);
  const badgeX = hudPad + Math.round(10 * scale);
  const badgeY = hudY + Math.round((hudH - badgeSize) / 2);
  const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeSize, badgeY + badgeSize);
  badgeGrad.addColorStop(0, '#10b981');
  badgeGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = badgeGrad;
  drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 9 * scale);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(badgeSize * 0.44)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PE', badgeX + badgeSize / 2, badgeY + badgeSize / 2 + 1 * scale);

  // Drill Title & Subtitle
  const textStartX = badgeX + badgeSize + Math.round(12 * scale);
  const rightTelemetryW = Math.round(spec.aspectRatio === '9:16' ? width * 0.38 : width * 0.3);
  const maxTitleW = width - hudPad - rightTelemetryW - textStartX - 8 * scale;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round((spec.aspectRatio === '9:16' ? 14.5 : 19) * scale)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(spec.title.toUpperCase(), textStartX, hudY + hudH * 0.47, maxTitleW);

  ctx.fillStyle = '#86efac';
  ctx.font = `600 ${Math.round((spec.aspectRatio === '9:16' ? 9.5 : 12) * scale)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(spec.subtitle, textStartX, hudY + hudH * 0.77, maxTitleW);

  // Right Live Timer + Heart-Rate/Intensity + 5 Zone Bars
  const rightEdge = width - hudPad - Math.round(10 * scale);
  const zoneColors = ['#38bdf8', '#22c55e', '#eab308', '#f97316', '#ef4444'];
  const barW = Math.round((spec.aspectRatio === '9:16' ? 11 : 14) * scale);
  const barH = Math.round(hudH * 0.34);
  const barGap = Math.round(3 * scale);
  const totalZonesW = zoneColors.length * barW + (zoneColors.length - 1) * barGap;
  const zonesStartX = rightEdge - totalZonesW;
  const zonesY = hudY + Math.round(hudH * 0.22);

  zoneColors.forEach((col, idx) => {
    const active = idx + 1 <= spec.intensityZone;
    ctx.fillStyle = active ? col : 'rgba(255,255,255,0.14)';
    drawRoundedRect(ctx, zonesStartX + idx * (barW + barGap), zonesY, barW, barH, 3 * scale);
    ctx.fill();
  });
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 ${Math.round(8 * scale)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`VÙNG ${spec.intensityZone}`, zonesStartX + totalZonesW / 2, zonesY + barH + 11 * scale);

  // Live Intensity % (gentle realistic breathing wave +/- 2%)
  const liveIntensity = Math.max(
    50,
    Math.min(99, Math.round(spec.intensityPct + Math.sin(elapsedSec * 1.1) * 2))
  );
  const pctX = zonesStartX - Math.round(28 * scale);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 ${Math.round(7.5 * scale)}px system-ui, sans-serif`;
  ctx.fillText('CƯỜNG ĐỘ', pctX + 16 * scale, hudY + hudH * 0.3);
  ctx.fillStyle = '#f8fafc';
  ctx.font = `900 ${Math.round((spec.aspectRatio === '9:16' ? 14 : 17) * scale)}px system-ui, sans-serif`;
  ctx.fillText(`%${liveIntensity}`, pctX + 16 * scale, hudY + hudH * 0.72);

  // Live Timer (MM:SS)
  const mins = Math.floor(elapsedSec / 60);
  const secs = Math.floor(elapsedSec % 60);
  const timerStr = `${mins}:${String(secs).padStart(2, '0')}`;
  const timerX = pctX - Math.round((spec.aspectRatio === '9:16' ? 40 : 52) * scale);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 ${Math.round(7.5 * scale)}px system-ui, sans-serif`;
  ctx.fillText('THỜI GIAN', timerX + 16 * scale, hudY + hudH * 0.3);
  ctx.fillStyle = '#4ade80';
  ctx.font = `900 ${Math.round((spec.aspectRatio === '9:16' ? 14 : 17) * scale)}px system-ui, sans-serif`;
  ctx.fillText(timerStr, timerX + 16 * scale, hudY + hudH * 0.72);

  // 3. Draw Field Surface
  drawSurface(ctx, spec.surface, pitch.x, pitch.y, pitch.w, pitch.h, scale);

  // 4. Draw Distance Measurement Brackets
  for (const m of spec.measurements) {
    const x1 = toCanvasX(m.x1);
    const y1 = toCanvasY(m.y1);
    const x2 = toCanvasX(m.x2);
    const y2 = toCanvasY(m.y2);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const perpX = -Math.sin(angle) * 5 * scale;
    const perpY = Math.cos(angle) * 5 * scale;

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    // End ticks
    ctx.moveTo(x1 - perpX, y1 - perpY);
    ctx.lineTo(x1 + perpX, y1 + perpY);
    ctx.moveTo(x2 - perpX, y2 - perpY);
    ctx.lineTo(x2 + perpX, y2 + perpY);
    ctx.stroke();

    // Label Pill in midpoint
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    ctx.font = `800 ${Math.round(9.5 * scale)}px system-ui, sans-serif`;
    const tw = ctx.measureText(m.label).width + 12 * scale;
    const th = 16 * scale;
    ctx.fillStyle = 'rgba(9, 24, 15, 0.88)';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1 * scale;
    drawRoundedRect(ctx, mx - tw / 2, my - th / 2, tw, th, 4 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.label, mx, my + 0.5 * scale);
    ctx.restore();
  }

  // 5. Draw Tactical Routes (Glowing Motion Vectors)
  for (const route of spec.routes) {
    if (route.points.length < 2) continue;
    const pts = route.closed ? [...route.points, route.points[0]] : route.points;

    ctx.save();
    ctx.strokeStyle = route.color;
    ctx.lineWidth = (route.width || 3) * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = route.color;
    ctx.shadowBlur = 8 * scale;

    if (route.style === 'dashed') {
      ctx.setLineDash([8 * scale, 6 * scale]);
      ctx.lineDashOffset = -elapsedSec * 28 * scale;
    } else if (route.style === 'dotted') {
      ctx.setLineDash([2.5 * scale, 6 * scale]);
      ctx.lineDashOffset = -elapsedSec * 22 * scale;
    }

    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const cx = toCanvasX(pt.x);
      const cy = toCanvasY(pt.y);
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Segment Midpoint Arrows
    if (route.showArrows !== false) {
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.92;
      for (let i = 0; i < pts.length - 1; i++) {
        const x1 = toCanvasX(pts[i].x);
        const y1 = toCanvasY(pts[i].y);
        const x2 = toCanvasX(pts[i + 1].x);
        const y2 = toCanvasY(pts[i + 1].y);
        const dist = Math.hypot(x2 - x1, y2 - y1);
        if (dist < 32 * scale) continue;
        const angle = Math.atan2(y2 - y1, x2 - x1);
        drawArrowHead(ctx, (x1 + x2) / 2, (y1 + y2) / 2, angle, 9 * scale, route.color);
      }
    }
    ctx.restore();
  }

  // 6. Draw Equipment & Station Markers
  for (const mk of spec.markers) {
    const cx = toCanvasX(mk.x);
    const cy = toCanvasY(mk.y);
    const isSelected = options?.selectedMarkerId === mk.id;

    ctx.save();
    if (isSelected) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (mk.kind === 'station') {
      const r = 11.5 * scale;
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 6 * scale;
      ctx.fillStyle = mk.color || '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(10 * scale)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mk.label || '1', cx, cy + 0.5 * scale);
    } else if (mk.kind === 'cone') {
      const r = 6.5 * scale;
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6 * scale;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else if (mk.kind === 'gate') {
      const len = 18 * scale;
      const thick = 5 * scale;
      ctx.translate(cx, cy);
      if (mk.orientation === 'v') ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, -len / 2, -thick / 2, len, thick, 2 * scale);
      ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-len / 2 + len * 0.2, -thick / 2, len * 0.22, thick);
      ctx.fillRect(-len / 2 + len * 0.62, -thick / 2, len * 0.22, thick);
      // Gate end posts
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-len / 2, 0, 3.2 * scale, 0, Math.PI * 2);
      ctx.arc(len / 2, 0, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (mk.kind === 'line_label') {
      const lbl = mk.label || 'XP';
      ctx.font = `900 ${Math.round(9.5 * scale)}px system-ui, sans-serif`;
      const tw = ctx.measureText(lbl).width + 12 * scale;
      const th = 16 * scale;
      ctx.fillStyle = '#f59e0b';
      drawRoundedRect(ctx, cx - tw / 2, cy - th / 2, tw, th, 4 * scale);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, cx, cy + 0.5 * scale);
    } else {
      // Flag
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10 * scale);
      ctx.lineTo(cx + 12 * scale, cy - 5 * scale);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11 * scale);
      ctx.lineTo(cx, cy + 8 * scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Draw Animated Actors + Glowing Comet Trails + Attached Props (Ball/Baton)
  for (const actor of spec.actors) {
    const route = spec.routes.find((r) => r.id === actor.routeId);
    if (!route || route.points.length < 2) continue;
    const progress = actor.phaseOffset + (elapsedSec / 60) * actor.speedCyclesPerMin;
    const pos = sampleRoutePoint(route, progress);
    const cx = toCanvasX(pos.x);
    const cy = toCanvasY(pos.y);
    const r = 12.5 * scale;

    // Smooth glowing motion trail
    if (actor.showTrail !== false) {
      const trailSteps = 12;
      for (let s = trailSteps; s >= 1; s--) {
        const prevT = progress - s * 0.008;
        const prevPos = sampleRoutePoint(route, prevT);
        const alpha = (1 - s / (trailSteps + 1)) * 0.32;
        ctx.fillStyle = actor.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(
          toCanvasX(prevPos.x),
          toCanvasY(prevPos.y),
          r * (0.45 + 0.45 * (1 - s / trailSteps)),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Player Token
    ctx.save();
    ctx.shadowColor = actor.color;
    ctx.shadowBlur = 12 * scale;
    ctx.fillStyle = actor.color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4 * scale;
    ctx.stroke();

    // Subtle directional chevron indicator on token edge
    const dirX = cx + Math.cos(pos.angle) * (r + 4 * scale);
    const dirY = cy + Math.sin(pos.angle) * (r + 4 * scale);
    drawArrowHead(ctx, dirX, dirY, pos.angle, 7 * scale, '#ffffff');

    // Player Number
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(10.5 * scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(actor.label, cx, cy + 0.5 * scale);
    ctx.restore();

    // Attached Ball or Relay Baton
    drawActorProp(ctx, actor.prop, cx, cy, pos.angle, r);
  }

  // 7.5. Optional Broadcast Live Step Subtitle Banner (bottom of pitch, synced with elapsedSec)
  const guide = getSpecGameGuide(spec);
  const stepCues = guide.gameAnalysis.stepCues;
  if (spec.showStepBanner !== false && stepCues.length > 0) {
    const dur = Math.max(6, Number(spec.durationSec) || 15);
    const stepIdx = Math.min(stepCues.length - 1, Math.floor(((elapsedSec % dur) / dur) * stepCues.length));
    const cueText = stepCues[stepIdx];
    const bannerH = Math.round((spec.aspectRatio === '9:16' ? 30 : 32) * scale);
    const bannerW = pitch.w - Math.round(16 * scale);
    const bannerX = pitch.x + Math.round(8 * scale);
    const bannerY = pitch.y + pitch.h - bannerH - Math.round(6 * scale);

    ctx.save();
    ctx.fillStyle = 'rgba(2, 12, 8, 0.84)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2 * scale;
    drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 8 * scale);
    ctx.fill();
    ctx.stroke();

    // Step pill badge
    const stepLabel = `BƯỚC ${stepIdx + 1}/${stepCues.length}`;
    ctx.font = `900 ${Math.round((spec.aspectRatio === '9:16' ? 8.5 : 9.5) * scale)}px system-ui, sans-serif`;
    const pillW = ctx.measureText(stepLabel).width + 12 * scale;
    const pillH = bannerH - 10 * scale;
    ctx.fillStyle = '#0ea5e9';
    drawRoundedRect(ctx, bannerX + 6 * scale, bannerY + 5 * scale, pillW, pillH, 5 * scale);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stepLabel, bannerX + 6 * scale + pillW / 2, bannerY + bannerH / 2 + 0.5 * scale);

    // Step cue text
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round((spec.aspectRatio === '9:16' ? 9.5 : 11.5) * scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const textX = bannerX + 12 * scale + pillW;
    const maxTextW = bannerW - pillW - 20 * scale;
    ctx.fillText(cueText, textX, bannerY + bannerH / 2 + 0.5 * scale, maxTextW);
    ctx.restore();
  }

  // 8. Bottom 4-Card Coaching Metrics HUD
  const footerY = height - pitch.bottomHudH + Math.round(4 * scale);
  const footerH = pitch.bottomHudH - Math.round(14 * scale);
  const cardGap = Math.round(8 * scale);
  const totalFooterW = width - hudPad * 2;
  const cardW = (totalFooterW - cardGap * 3) / 4;

  spec.metrics.forEach((metric, idx) => {
    const x = hudPad + idx * (cardW + cardGap);
    ctx.fillStyle = 'rgba(10, 22, 16, 0.94)';
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.26)';
    ctx.lineWidth = 1.4 * scale;
    drawRoundedRect(ctx, x, footerY, cardW, footerH, 10 * scale);
    ctx.fill();
    ctx.stroke();

    // Small top accent line
    ctx.fillStyle = idx === 1 ? '#f59e0b' : '#22c55e';
    drawRoundedRect(ctx, x + cardW * 0.25, footerY, cardW * 0.5, 2.5 * scale, 2 * scale);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round((spec.aspectRatio === '9:16' ? 13 : 17) * scale)}px system-ui, sans-serif`;
    ctx.fillText(metric.value, x + cardW / 2, footerY + footerH * 0.42, cardW - 10 * scale);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 ${Math.round((spec.aspectRatio === '9:16' ? 8 : 10.5) * scale)}px system-ui, sans-serif`;
    ctx.fillText(metric.label.toUpperCase(), x + cardW / 2, footerY + footerH * 0.75, cardW - 10 * scale);
  });
}

export interface RenderedTacticalVideo {
  blob: Blob;
  objectUrl: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  durationSec: number;
}

/**
 * Records the live animated Tactical Motion Diagram at HD 30fps with optional
 * custom teacher voiceover/audio OR built-in rhythmic sports tempo pulse.
 */
export async function renderTacticalMotionVideoBlob(
  spec: TacticalMotionDiagramSpec,
  options?: {
    audioMode?: 'ai_voice' | 'pulse' | 'custom' | 'none';
    customAudioBase64?: string;
    customAudioMimeType?: string;
    mixSportsBed?: boolean;
    onProgress?: (pct: number) => void;
  }
): Promise<RenderedTacticalVideo> {
  const { width, height } = getCanvasResolution(spec.aspectRatio, false);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ dựng Canvas Video.');

  const durationSec = Math.max(6, Math.min(45, Number(spec.durationSec) || 15));
  const fps = 30;
  const canvasStream = canvas.captureStream(fps);

  // Optional Audio Track (AI Teacher Guidance Voice / Custom Teacher Voice / Sports Tempo Pulse + Whistle)
  let audioCtx: AudioContext | null = null;
  let audioCleanup: (() => void) | null = null;
  const audioMode = options?.audioMode ?? 'pulse';
  const mixSportsBed = Boolean(options?.mixSportsBed);

  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtor && audioMode !== 'none') {
      audioCtx = new AudioCtor();
      const dest = audioCtx.createMediaStreamDestination();
      const cleanups: Array<() => void> = [];

      const scheduleSportsPulse = (volume: number, includeWhistle: boolean) => {
        if (!audioCtx) return;
        const bpm = 116;
        const beatSec = 60 / bpm;
        const master = audioCtx.createGain();
        master.gain.value = volume;
        master.connect(dest);

        const totalBeats = Math.ceil(durationSec / beatSec) + 2;
        const now = audioCtx.currentTime + 0.05;
        for (let b = 0; b < totalBeats; b++) {
          const t = now + b * beatSec;
          const osc = audioCtx.createOscillator();
          const env = audioCtx.createGain();
          const isAccent = b % 4 === 0;
          osc.type = isAccent ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(isAccent ? 130 : 95, t);
          osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
          env.gain.setValueAtTime(isAccent ? 0.85 : 0.45, t);
          env.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          osc.connect(env);
          env.connect(master);
          osc.start(t);
          osc.stop(t + 0.2);
        }

        if (includeWhistle) {
          // Crisp short PE referee whistle cue at 0.12s
          const wStart = now + 0.08;
          const wOsc = audioCtx.createOscillator();
          const wLfo = audioCtx.createOscillator();
          const wLfoGain = audioCtx.createGain();
          const wGain = audioCtx.createGain();
          wOsc.type = 'sine';
          wOsc.frequency.setValueAtTime(2850, wStart);
          wLfo.frequency.setValueAtTime(36, wStart);
          wLfoGain.gain.setValueAtTime(110, wStart);
          wLfo.connect(wLfoGain);
          wLfoGain.connect(wOsc.frequency);
          wGain.gain.setValueAtTime(0.001, wStart);
          wGain.gain.linearRampToValueAtTime(0.14, wStart + 0.03);
          wGain.gain.setValueAtTime(0.14, wStart + 0.22);
          wGain.gain.exponentialRampToValueAtTime(0.001, wStart + 0.3);
          wOsc.connect(wGain);
          wGain.connect(dest);
          wOsc.start(wStart);
          wLfo.start(wStart);
          wOsc.stop(wStart + 0.32);
          wLfo.stop(wStart + 0.32);
        }
      };

      if ((audioMode === 'ai_voice' || audioMode === 'custom') && options?.customAudioBase64) {
        const binary = atob(options.customAudioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const decoded = await audioCtx.decodeAudioData(bytes.buffer.slice(0));
        const source = audioCtx.createBufferSource();
        source.buffer = decoded;
        source.loop = audioMode === 'custom' && decoded.duration < durationSec * 0.65;
        const gain = audioCtx.createGain();
        gain.gain.value = 1.0;
        source.connect(gain);
        gain.connect(dest);
        source.start(audioCtx.currentTime + (mixSportsBed ? 0.35 : 0.05));
        cleanups.push(() => {
          try {
            source.stop();
          } catch {}
        });
        if (mixSportsBed) {
          scheduleSportsPulse(0.09, true);
        }
      } else if (audioMode === 'pulse') {
        scheduleSportsPulse(0.22, true);
      }

      audioCleanup = () => {
        cleanups.forEach((fn) => fn());
      };
      dest.stream.getAudioTracks().forEach((tr) => canvasStream.addTrack(tr));
    }
  } catch {
    // Proceed silently with video-only if AudioContext is restricted
  }

  const preferredMimes = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const supportedMime =
    preferredMimes.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';

  const recorder = new MediaRecorder(canvasStream, {
    mimeType: supportedMime,
    videoBitsPerSecond: spec.aspectRatio === '9:16' ? 5_500_000 : 6_500_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<RenderedTacticalVideo>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Lỗi trong quá trình ghi hình video sơ đồ chuyển động.'));
    recorder.onstop = () => {
      try {
        audioCleanup?.();
        audioCtx?.close().catch(() => {});
      } catch {}
      const blob = new Blob(chunks, { type: supportedMime });
      const ext: 'mp4' | 'webm' = supportedMime.includes('mp4') ? 'mp4' : 'webm';
      resolve({
        blob,
        objectUrl: URL.createObjectURL(blob),
        mimeType: supportedMime,
        extension: ext,
        durationSec,
      });
    };

    recorder.start(250);
    const startPerf = performance.now();
    const totalMs = durationSec * 1000;

    const tick = () => {
      const elapsedMs = performance.now() - startPerf;
      const clampedSec = Math.min(durationSec, elapsedMs / 1000);
      renderTacticalMotionFrame(ctx, spec, clampedSec);
      options?.onProgress?.(Math.min(99, Math.round((elapsedMs / totalMs) * 100)));

      if (elapsedMs < totalMs) {
        requestAnimationFrame(tick);
      } else {
        options?.onProgress?.(100);
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 120);
      }
    };

    requestAnimationFrame(tick);
  });
}
