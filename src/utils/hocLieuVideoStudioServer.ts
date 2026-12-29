import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { GoogleGenAI, Modality } from '@google/genai';

export type TeacherVoiceGender = 'none' | 'male' | 'female' | 'custom';
export type PeBgmMood = 'none' | 'featured_remix' | 'upbeat_primary' | 'energetic_sport' | 'custom_file';
export type PePerformerType = 'hoc_sinh' | 'thay_giao' | 'co_giao' | 'ca_lop';
export type PeContentCategory = 'technique' | 'game';
export type PeCourtDistancePreset = 'auto' | 'compact' | 'standard_8m' | 'wide_12m';
export type VideoSceneRole =
  | 'single'
  | 'slow_breakdown'
  | 'realtime_flow'
  | 'game_setup'
  | 'game_action'
  | 'game_finish'
  | 'intro_ready'
  | 'main_technique'
  | 'return_finish';

export interface PeSceneBible {
  contentCategory: PeContentCategory;
  settingDescription?: string;
  allowedEquipment?: string[];
  forbiddenElements?: string[];
  charactersAndFormation?: string;
  physicsAndTempo?: string;
}

export interface CustomTeacherAudioInput {
  data: string;
  mimeType?: string;
}

export interface StoryboardSceneInput {
  buffer: Buffer;
  teacherScript?: string;
  customAudio?: CustomTeacherAudioInput | null;
  knownDurationSec?: number;
}

export type VideoResolutionOption = '720p' | '1080p' | '4k';

export interface VideoMasterOptions {
  clips: StoryboardSceneInput[];
  resolution: VideoResolutionOption;
  aspectRatio: '16:9' | '9:16';
  teacherVoice: TeacherVoiceGender;
  bgmMood: PeBgmMood;
  customBgmAudio?: CustomTeacherAudioInput | null;
  bgmStartSec?: number;
  bgmVolume?: number;
  educationLevel: string;
  applyWatermark: boolean;
  watermarkPath: string | null;
  v1betaClient: GoogleGenAI | null;
  defaultClient: GoogleGenAI | null;
  precomputedVoiceBuffers?: Array<Buffer | null>;
  precomputedBgmPath?: string | null;
  onProgress?: (label: string) => void;
}

export interface VideoMasterResult {
  buffer: Buffer;
  watermarked: boolean;
  hasVoiceover: boolean;
  hasBgm: boolean;
  durationSec: number;
}

function runExecFile(
  cmd: string,
  args: string[],
  timeout = 150000
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const msg = String(stderr || err.message || err).slice(-500);
        reject(new Error(msg));
      } else {
        resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') });
      }
    });
  });
}

export async function probeMediaDurationSec(filePath: string, fallback = 6): Promise<number> {
  try {
    const { stdout } = await runExecFile(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        filePath
      ],
      15000
    );
    const val = parseFloat(stdout.trim());
    if (Number.isFinite(val) && val > 0.2) return val;
  } catch {}
  return fallback;
}

export async function probeBufferDurationSec(buf: Buffer, fallback = 6): Promise<number> {
  const stamp = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const tmpFile = path.join(os.tmpdir(), `hlv_probe_${stamp}.mp4`);
  try {
    await fs.promises.writeFile(tmpFile, buf);
    return await probeMediaDurationSec(tmpFile, fallback);
  } catch {
    return fallback;
  } finally {
    fs.promises.unlink(tmpFile).catch(() => {});
  }
}

/**
 * Seamlessly stitches 2+ raw video segments (e.g. from native multi-turn Video Extension turns)
 * into one continuous un-watermarked MP4 buffer at target resolution/30fps.
 */
export async function concatRawVideoBuffers(
  buffers: Buffer[],
  resolution: VideoResolutionOption,
  aspectRatio: '16:9' | '9:16'
): Promise<Buffer> {
  if (buffers.length === 0) throw new Error('Không có phân đoạn video để ghép.');
  if (buffers.length === 1) return buffers[0];

  const stamp = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const tmpDir = path.join(os.tmpdir(), `hlv_extcat_${stamp}`);
  await fs.promises.mkdir(tmpDir, { recursive: true });

  const targetW =
    aspectRatio === '9:16'
      ? resolution === '4k'
        ? 2160
        : resolution === '1080p'
          ? 1080
          : 720
      : resolution === '4k'
        ? 3840
        : resolution === '1080p'
          ? 1920
          : 1280;
  const targetH =
    aspectRatio === '9:16'
      ? resolution === '4k'
        ? 3840
        : resolution === '1080p'
          ? 1920
          : 1280
      : resolution === '4k'
        ? 2160
        : resolution === '1080p'
          ? 1080
          : 720;

  try {
    const ffArgs: string[] = ['-y'];
    const filterParts: string[] = [];
    const concatInputs: string[] = [];
    for (let i = 0; i < buffers.length; i++) {
      const f = path.join(tmpDir, `seg_${i}.mp4`);
      await fs.promises.writeFile(f, buffers[i]);
      ffArgs.push('-i', f);
      filterParts.push(
        `[${i}:v]scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,crop=${targetW}:${targetH},fps=30,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[v${i}]`
      );
      concatInputs.push(`[v${i}]`);
    }
    filterParts.push(`${concatInputs.join('')}concat=n=${buffers.length}:v=1:a=0[vout]`);
    const outFile = path.join(tmpDir, 'extended_raw.mp4');
    ffArgs.push(
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '[vout]',
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '19',
      '-threads',
      '0',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      outFile
    );
    await runExecFile('ffmpeg', ffArgs, 240000);
    return await fs.promises.readFile(outFile);
  } finally {
    fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function probeHasAudioStream(filePath: string): Promise<boolean> {
  try {
    const { stdout } = await runExecFile(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'a',
        '-show_entries',
        'stream=codec_type',
        '-of',
        'csv=p=0',
        filePath
      ],
      10000
    );
    return stdout.trim().length > 0;
  } catch {
    return false;
  }
}

/**
 * Extracts a crisp JPEG data URL of the final frame of a generated video clip
 * so the next storyboard scene can continue seamlessly with the exact same court,
 * camera angle, students, uniforms, and prop positions.
 */
export async function extractLastFrameFromVideoBuffer(
  videoBuffer: Buffer
): Promise<{ mimeType: string; data: string } | null> {
  const stamp = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const tmpDir = path.join(os.tmpdir(), `hlv_frame_${stamp}`);
  await fs.promises.mkdir(tmpDir, { recursive: true });
  const inPath = path.join(tmpDir, 'clip.mp4');
  const outPath = path.join(tmpDir, 'last_frame.jpg');
  try {
    await fs.promises.writeFile(inPath, videoBuffer);
    await runExecFile(
      'ffmpeg',
      ['-y', '-sseof', '-0.12', '-i', inPath, '-frames:v', '1', '-q:v', '2', outPath],
      20000
    );
    if (fs.existsSync(outPath)) {
      const jpgBuf = await fs.promises.readFile(outPath);
      if (jpgBuf.length > 512) {
        return { mimeType: 'image/jpeg', data: jpgBuf.toString('base64') };
      }
    }
  } catch (err: any) {
    console.warn('[hoc-lieu/extractLastFrame] fallback:', err?.message || err);
  } finally {
    fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
  return null;
}

/**
 * Infers whether a lesson is a fast, competitive Movement Game (Trò chơi vận động)
 * or a Technical Movement Demonstration (Thị phạm kỹ thuật động tác).
 */
export function detectPeContentCategory(
  sportTopic: string,
  titleOrPrompt: string,
  explicitCategory?: string
): PeContentCategory {
  if (explicitCategory === 'game' || explicitCategory === 'technique') {
    return explicitCategory;
  }
  const combined = `${sportTopic || ''} ${titleOrPrompt || ''}`.toLowerCase();
  if (
    combined.includes('trò chơi') ||
    combined.includes('tro choi') ||
    combined.includes('cướp cờ') ||
    combined.includes('cuop co') ||
    combined.includes('mèo đuổi chuột') ||
    combined.includes('nhảy ô') ||
    combined.includes('chạy tiếp sức') ||
    combined.includes('thi tiếp sức') ||
    combined.includes('bịt mắt') ||
    combined.includes('kéo co') ||
    combined.includes('kết bạn') ||
    combined.includes('lò cò tiếp sức') ||
    combined.includes('chuyền bóng nhanh') ||
    combined.includes('ném bóng trúng đích')
  ) {
    return 'game';
  }
  return 'technique';
}

/**
 * Synchronizes Vietnamese teacher pronouns ("cô" <-> "thầy") so a male teacher voice
 * never speaks "Hôm nay cô hướng dẫn..." and a female teacher voice never speaks "Hôm nay thầy hướng dẫn...".
 */
export function normalizeVietnameseTeacherPronoun(
  text: string,
  voiceGender: 'male' | 'female'
): string {
  let out = String(text || '').trim();
  if (!out) return out;
  if (voiceGender === 'male') {
    out = out
      .replace(/\bHôm nay cô\b/g, 'Hôm nay thầy')
      .replace(/\bhôm nay cô\b/g, 'hôm nay thầy')
      .replace(/\bCô hướng dẫn\b/g, 'Thầy hướng dẫn')
      .replace(/\bcô hướng dẫn\b/g, 'thầy hướng dẫn')
      .replace(/\btheo cô\b/gi, 'theo thầy')
      .replace(/\bnghe cô\b/gi, 'nghe thầy')
      .replace(/\bnhìn cô\b/gi, 'nhìn thầy')
      .replace(/\bcùng cô\b/gi, 'cùng thầy');
  } else {
    out = out
      .replace(/\bHôm nay thầy\b/g, 'Hôm nay cô')
      .replace(/\bhôm nay thầy\b/g, 'hôm nay cô')
      .replace(/\bThầy hướng dẫn\b/g, 'Cô hướng dẫn')
      .replace(/\bthầy hướng dẫn\b/g, 'cô hướng dẫn')
      .replace(/\btheo thầy\b/gi, 'theo cô')
      .replace(/\bnghe thầy\b/gi, 'nghe cô')
      .replace(/\bnhìn thầy\b/gi, 'nhìn cô')
      .replace(/\bcùng thầy\b/gi, 'cùng cô');
  }
  return out;
}

/**
 * Builds an SGV-grounded, context-aware prompt for Vietnamese PE (GDTC) videos.
 * - Distinguishes Movement Games (fast, agile, competitive real-world speed & strict SGV rules)
 *   from Technical Demonstrations (Scene 1: clear slow breakdown -> Scene 2: fluid real-time rhythm).
 * - Enforces a Locked Master Scene Bible & Strict Equipment Whitelist (ZERO hallucinated soccer goals,
 *   basketball hoops, extra cones, or unrequested "XP"/"Đích" markings).
 * - Supports seamless last-frame continuation across storyboard scenes so all scenes share the
 *   EXACT same court, camera angle, students, uniforms, and props.
 */
export function buildStrictPeVideoPrompt(params: {
  hasReferenceImage: boolean;
  isContinuationFromPrevScene?: boolean;
  subjectDesc: string;
  performerType?: PePerformerType;
  sportTopic: string;
  userInstructions: string;
  motionPreset: string;
  safeRatio: '16:9' | '9:16';
  fullCourseReturn: boolean;
  sceneRole: VideoSceneRole;
  contentCategory?: PeContentCategory;
  sceneBible?: PeSceneBible | null;
  willMixTeacherAudio: boolean;
  courtDistance?: PeCourtDistancePreset;
  durationSec?: number;
  stepHoldSeconds?: number;
}): string {
  const {
    hasReferenceImage,
    isContinuationFromPrevScene = false,
    subjectDesc,
    performerType = 'hoc_sinh',
    sportTopic,
    userInstructions,
    motionPreset,
    safeRatio,
    fullCourseReturn,
    sceneRole,
    sceneBible,
    willMixTeacherAudio,
    courtDistance = 'auto',
    durationSec = 12,
    stepHoldSeconds = 3
  } = params;

  const safeHoldSec = Number.isFinite(Number(stepHoldSeconds))
    ? Math.max(1.5, Math.min(5, Number(stepHoldSeconds)))
    : 3;

  const category = detectPeContentCategory(
    sportTopic,
    userInstructions,
    params.contentCategory || sceneBible?.contentCategory
  );
  const isStepHoldMode = category !== 'game' && motionPreset === 'step_hold_3s';

  // Build strict anti-hallucination equipment whitelist & forbidden props list
  const allowedEquipText =
    sceneBible?.allowedEquipment && sceneBible.allowedEquipment.length > 0
      ? `STRICT EQUIPMENT & COURT WHITELIST (RENDER ONLY THESE ITEMS): ${sceneBible.allowedEquipment.join('; ')}.`
      : 'STRICT EQUIPMENT & COURT WHITELIST: Render ONLY the exact ground markings and equipment shown in the reference image or explicitly named in the exercise instructions below. Do NOT invent extra cones, extra hurdles, extra flags, or unrequested "XP"/"Đích" labels.';

  const defaultBanList =
    'NEVER hallucinate unrelated sports equipment in the background or foreground: NO soccer goals (khung thành bóng đá), NO basketball hoops, NO volleyball nets, NO random orange cones, NO plastic stools, NO unrelated hurdles unless explicitly required by this exact SGV lesson.';
  const forbiddenText =
    sceneBible?.forbiddenElements && sceneBible.forbiddenElements.length > 0
      ? `STRICTLY FORBIDDEN ELEMENTS (MUST NOT APPEAR ANYWHERE IN FRAME): ${sceneBible.forbiddenElements.join('; ')}. ${defaultBanList}`
      : `STRICTLY FORBIDDEN ELEMENTS (MUST NOT APPEAR ANYWHERE IN FRAME): ${defaultBanList}`;

  const lockedSettingText = sceneBible?.settingDescription
    ? `LOCKED SCHOOLYARD ENVIRONMENT (IDENTICAL ACROSS ALL SCENES): ${sceneBible.settingDescription}`
    : 'CLEAN VIETNAMESE SCHOOLYARD ENVIRONMENT: Open, clean sunlit concrete/asphalt Vietnamese school courtyard with plain classroom facades and shade trees softly in the far background. Keep the playing area completely uncluttered.';

  let performerOverrideDirective = '';
  if (performerType === 'thay_giao') {
    performerOverrideDirective =
      'MANDATORY DEMONSTRATOR IDENTITY (VIETNAMESE MALE PE TEACHER): Replace any textbook student figure with ONE athletic, friendly Vietnamese adult male PE teacher (age 28–38) wearing a neat sporty polo shirt, dark athletic track pants/shorts, white sneakers, and a sports whistle on a lanyard. He demonstrates the EXACT movement and equipment shown in the reference with crisp, authoritative, textbook-accurate form.';
  } else if (performerType === 'co_giao') {
    performerOverrideDirective =
      'MANDATORY DEMONSTRATOR IDENTITY (VIETNAMESE FEMALE PE TEACHER): Replace any textbook student figure with ONE athletic, friendly Vietnamese adult female PE teacher (age 26–36, hair tied neatly in a ponytail) wearing a neat sporty polo shirt, athletic track pants/shorts, white sneakers, and a sports whistle on a lanyard. She demonstrates the EXACT movement and equipment shown in the reference with crisp, graceful, textbook-accurate form.';
  } else if (performerType === 'ca_lop') {
    performerOverrideDirective =
      'MANDATORY FULL-CLASS SYNCHRONIZED FORMATION (WHOLE CLASS + PE TEACHER): Show a whole Vietnamese PE class (12–16 students in matching school PE uniforms arranged in 3 neat, evenly spaced horizontal rows facing the camera on a wide sunny school courtyard) with 1 Vietnamese PE teacher standing cleanly in front-center leading the rhythm. EVERY student and the teacher perform the EXACT exercise movement and equipment in crisp, unified, synchronized tempo together. Pull the wide-angle tripod camera back so the entire class formation is clearly visible head-to-toe.';
  }

  const lockedFormationText = performerOverrideDirective
    ? `${performerOverrideDirective}\nSubject details: ${subjectDesc}.`
    : sceneBible?.charactersAndFormation
      ? `LOCKED STUDENTS & FORMATION (IDENTICAL ACROSS ALL SCENES): ${sceneBible.charactersAndFormation}`
      : `Subject: ${subjectDesc}.`;

  const lockedPhysicsText = sceneBible?.physicsAndTempo
    ? `REAL-WORLD PHYSICS, SPACE & TEMPO RULES: ${sceneBible.physicsAndTempo}`
    : '';

  const combinedTextForSpace = `${sportTopic || ''} ${userInstructions || ''} ${sceneBible?.physicsAndTempo || ''} ${sceneBible?.charactersAndFormation || ''}`.toLowerCase();
  const isRunningOrDistanceLesson =
    category === 'game' ||
    /tiếp sức|trao gậy|cướp cờ|chạy|con thoi|xuất phát|vượt chướng ngại|vòng qua|cọc tiêu|chóp nón|nấm|lò cò|vạch đích|xp/i.test(
      combinedTextForSpace
    );

  const effectiveDistance: Exclude<PeCourtDistancePreset, 'auto'> =
    courtDistance !== 'auto'
      ? courtDistance
      : performerType === 'ca_lop'
        ? 'standard_8m'
        : isRunningOrDistanceLesson
          ? /12m|15m|20m|30m|chạy tốc độ|chạy cự ly ngắn|tiếp sức dài/i.test(combinedTextForSpace)
            ? 'wide_12m'
            : 'standard_8m'
          : 'compact';

  let spatialScaleDirective = '';
  if (effectiveDistance === 'wide_12m') {
    spatialScaleDirective =
      'TRUE REAL-WORLD SCHOOLYARD DISTANCE & EXTRA-WIDE CAMERA PULLBACK (10–15 METERS — CRITICAL): Pull the elevated wide-angle camera FAR BACK to capture a generous 15–18 meter span across the sunlit schoolyard. Place the turning cones / target / finish line at a TRUE 10–15 meters (~9–12 student body-lengths) away from the XP starting line (with CB line 1.5m behind XP). NEVER copy compressed textbook diagram proportions where cones sit 2–3 meters from XP! Students must take 8–12 genuine full-stride sprints each way across the wide open yard. Do NOT rush or cram extra laps—let real athletic distance and stride rhythm breathe naturally.';
  } else if (effectiveDistance === 'standard_8m') {
    spatialScaleDirective =
      'TRUE REAL-WORLD SCHOOLYARD DISTANCE & WIDE CAMERA PULLBACK (8–10 METERS — CRITICAL): Reference textbook (SGK/SGV) drawings often compress running lanes to fit on a book page—NEVER copy that cramped 2–3 meter spacing! Pull the elevated wide-angle tripod camera further back to span 12–15 meters horizontally across the open schoolyard. Place the turning cones / center flag / target at a TRUE real-world SGV distance of 8–10 meters (~7–9 student body-lengths) from the XP line (with CB line 1.5m behind XP), so runners genuinely accelerate and take 6–8 full athletic running strides each way instead of 2–3 tiny steps. Prioritize 1–2 realistic full-distance turns rather than squeezing 3–4 cramped short hops into the clip.';
  } else {
    spatialScaleDirective =
      'REALISTIC SCHOOLYARD PROPORTIONS (2–4 METERS INSTRUCTIONAL FRAMING): Frame the full body head-to-toe with comfortable spatial breathing room (~1.5–2m safety spacing between students) and clear ground markings in natural sunlit perspective.';
  }

  // Category-specific pedagogy & tempo directives
  let categoryDirective = '';
  let sceneRoleDirective = '';

  if (category === 'game') {
    categoryDirective =
      'MOVEMENT GAME AUTHENTICITY MANDATE (TRÒ CHƠI VẬN ĐỘNG CHUẨN SGV — CRITICAL): This is an active Vietnamese PE Movement Game, NOT a slow-motion drill. Players MUST move at AUTHENTIC, FAST, AGILE, COMPETITIVE REAL-WORLD GAME SPEED — explosive starts, brisk full-stride sprinting across the full 8–10m lane, sharp reflexes, agile turning/dodging, and authentic teamwork strictly following the SGV game rules. STRICTLY FORBID slow-motion strolling, robotic walking, cramped 2-meter micro-sprints, or fabricated obstacles that are NOT in the game rules!';

    if (sceneRole === 'game_setup' || sceneRole === 'intro_ready') {
      sceneRoleDirective =
        'SCENE ROLE — GAME FORMATION & START SIGNAL (CẢNH 1 - ĐỘI HÌNH & HIỆU LỆNH BẮT ĐẦU): Show the full wide-angle SGV game court layout (8–10m lane clearly visible) with opposing teams standing completely stationary, alert, and ready behind their CB/XP boundary lines (knees slightly bent, first runners poised with equipment ready). Hold this clean ready formation for ~2.0 seconds until the start cue, then the lead students launch explosively forward with fast athletic acceleration.';
    } else if (sceneRole === 'game_action' || sceneRole === 'main_technique') {
      sceneRoleDirective =
        'SCENE ROLE — REAL-SPEED GAMEPLAY ACTION (CẢNH 2 - DIỄN BIẾN LƯỢT CHƠI TỐC ĐỘ THẬT): Show the competing students executing the core gameplay at FULL REAL-WORLD ATHLETIC SPEED across the full 8–10m court — full-stride sprinting out to the distant cone/target, crisp agile turn or decisive objective action, and fast sprint back to hand off/tag the next teammate while teammates cheer along the boundary lines. Zero slow walking, zero shrunken distances!';
    } else if (sceneRole === 'game_finish' || sceneRole === 'return_finish') {
      sceneRoleDirective =
        'SCENE ROLE — VALID SCORE & ROUND FINISH (CẢNH 3 - GHI ĐIỂM & KẾT THÚC LƯỢT CHƠI ĐÚNG LUẬT): Continue directly on the EXACT same wide-angle game court and team formation (NO court change, NO extra cones!). The active student sprints cleanly across their team safety/XP line (or completes the valid SGV baton handoff/scoring action), raises the baton/flag briefly while teammates applaud and cheer enthusiastically along the line. Keep 100% faithful to SGV game rules.';
    } else {
      const roundPacingHint =
        durationSec >= 18
          ? 'With the extended video duration, show a crisp ~2.0s ready formation behind CB/XP, then 2 full-distance, unhurried, high-energy relay/game turns across the full 8–10m lane with crisp baton handoffs/turns and joyful team cheering.'
          : 'Begin at 0.0s with ALL students clearly stationary in ready formation behind CB/XP for ~2.0 seconds (never start mid-sprint!), then launch on cue into 1–2 complete, full-distance, fast athletic sprints across the full 8–10m lane and clean handoff/finish.';
      sceneRoleDirective = `COMPLETE REAL-SPEED MOVEMENT GAME ROUND: ${roundPacingHint} Keep one single uncluttered wide schoolyard court throughout.`;
    }
  } else {
    // Technical Movement Demonstration (Thị phạm động tác kỹ thuật)
    categoryDirective =
      'TEXTBOOK PE TECHNIQUE DEMONSTRATION MANDATE (THỊ PHẠM KỸ THUẬT CHUẨN SGV): Strictly obey the Vietnamese Physical Education Teacher Guide (SGV) biomechanics, joint alignment, real-world spatial distances, and natural athletic physics. Never invent extra steps, extra obstacles, or unrelated turnaround walks that are not part of this specific technique.';

    if (isStepHoldMode) {
      const approxBeatSlotSec = safeHoldSec + 0.7;
      const targetBeatsInClip = Math.max(
        2,
        Math.min(8, Math.floor(Math.max(3, durationSec - 1.0) / approxBeatSlotSec))
      );
      const holdStr = Number.isInteger(safeHoldSec) ? `${safeHoldSec}.0` : safeHoldSec.toFixed(1);
      sceneRoleDirective = [
        `MANDATORY CRISP STEP-AND-HOLD PEDAGOGICAL CADENCE (TÁCH TỪNG CỬ ĐỘNG DỨT KHOÁT · DỪNG GIỮ TĨNH ${holdStr} GIÂY MỖI NHỊP — HIGHEST PRIORITY):`,
        `- Follow this exact stop-and-hold rhythm from start to finish (~${targetBeatsInClip} crystal-clear sequential textbook beats within ${durationSec}s — DO NOT cram or rush extra beats!):`,
        `  1. Start motionless in textbook Ready Stance (TTCB) for ~1.0s with both feet planted flat and completely still.`,
        `  2. SNAP DECISIVELY (~0.5–0.7s) into Movement/Beat 1 with sharp, crisp, unmistakable textbook arm/hand/knee/foot alignment.`,
        `  3. FULL STATUE-LIKE POSE HOLD (${holdStr} FULL SECONDS): Immediately upon completing Beat 1, FREEZE THE ENTIRE BODY COMPLETELY STILL for a full ${holdStr} seconds like a live instructional pause-frame!`,
        `  4. After the full ${holdStr}-second stillness, SNAP DECISIVELY (~0.5–0.7s) into Movement/Beat 2, then FREEZE COMPLETELY STILL for another full ${holdStr} seconds — repeating sequentially beat-by-beat (Beat 1 → HOLD ${holdStr}s → Beat 2 → HOLD ${holdStr}s → Beat 3 → HOLD ${holdStr}s...) until the clip finishes.`,
        `- ZERO CONTINUOUS FOOT SHUFFLING OR IDLE BOUNCING (CRITICAL): During EVERY ${holdStr}-second hold, BOTH shoe soles MUST stay planted 100% flat, heavy, and dead-still on the concrete ground. STRICTLY FORBID continuous marching in place, stepping back and forth, knee bobbing, heel lifting, weight shifting, or swaying! Move ONLY the exact foot prescribed by the textbook during the brisk 0.6s transition, then immediately plant and lock both feet motionless.`,
        `- CRISP, UNMISTAKABLE JOINT ANGLES: Lock elbows, wrists/palm direction, fingers, knees (clearly bent when textbook says "khuỵu gối" vs locked straight when standing), and shoulder height (strictly horizontal 180° when textbook says "dang ngang") so viewers immediately recognize every textbook beat even WITHOUT looking at the diagram.`
      ].join('\n');
    } else if (sceneRole === 'slow_breakdown' || sceneRole === 'intro_ready') {
      sceneRoleDirective =
        'SCENE ROLE — PHASE 1: SLOW PEDAGOGICAL BREAKDOWN (CẢNH 1 - PHÂN TÍCH CHẬM CHUẨN SGV): Show the model student in textbook starting posture for ~1.5s, then execute the exact SGV technique with crisp transitions and brief ~2.0s static holds on each key pose so learners can clearly observe every joint angle, arm/leg timing, and grounded foot placement. Zero continuous foot shuffling, zero rushing, zero invented extra movements.';
    } else if (sceneRole === 'realtime_flow' || sceneRole === 'main_technique') {
      sceneRoleDirective =
        'SCENE ROLE — PHASE 2: FLUID REAL-TIME EXECUTION (CẢNH 2 - THỰC HIỆN LIỀN MẠCH TỐC ĐỘ THỰC TẾ): On the EXACT same court and camera angle, the same student now performs the EXACT same technique in ONE CRISP, DECISIVE, RHYTHMIC REAL-TIME FLOW (1.0x authentic athletic tempo) — clean locked checkpoints on each beat, grounded footwork with zero idle shuffling, balanced from start to clean finish.';
    } else if (sceneRole === 'return_finish') {
      sceneRoleDirective =
        'SCENE ROLE — CLEAN SGV COMPLETION (CẢNH 3 - HOÀN TẤT ĐÚNG QUY ĐỊNH SGV): Continue seamlessly on the EXACT same court and camera angle to complete the final phase strictly described in the SGV instructions and finish in poised, balanced attention posture. Do NOT add cones or turnaround loops unless explicitly required by this exercise.';
    } else if (fullCourseReturn) {
      sceneRoleDirective =
        'COMPLETE SGV TECHNIQUE SEQUENCE: Begin in textbook starting posture (~1.5s), execute the exact SGV technique cleanly across the full realistic schoolyard distance with clear, accurate biomechanics and decisive grounded footwork from start through valid completion strictly following the exercise description, using a locked pulled-back wide camera showing the full body and court markings.';
    } else {
      sceneRoleDirective =
        'SINGLE-SEQUENCE SGV TECHNIQUE DEMO: Hold starting stance motionless (~1.5s), then perform each textbook beat decisively with crisp joint alignment, brief clear pose checkpoints, and firmly planted footwork (zero continuous idle foot shuffling) through balanced finish.';
    }
  }

  const cameraPresetMap: Record<string, string> = {
    step_hold_3s:
      effectiveDistance === 'compact'
        ? 'Rock-solid locked-off straight-front fixed tripod camera capturing full body head-to-toe (including both sneakers clearly planted on the concrete ground) in crisp bright daylight. ZERO camera pan, ZERO zoom, ZERO background distraction so every crisp pose and 3-second static hold reads effortlessly.'
        : 'Rock-solid locked-off elevated wide-angle fixed tripod camera capturing full bodies head-to-toe and exact ground markings in crisp natural daylight. ZERO shaky pan or zoom so every beat transition and 3-second static hold is unmistakably clear.',
    standard_demo:
      effectiveDistance === 'compact'
        ? 'Locked-off elevated wide-angle tripod camera capturing full bodies, complete spatial layout, and authentic ground markings in crisp natural daylight. Zero shaky camera or erratic zoom cuts.'
        : 'Locked-off elevated PULLED-BACK WIDE-ANGLE ESTABLISHING TRIPOD CAMERA positioned far enough back to capture the ENTIRE 10–15m schoolyard lane from CB/XP line to the far turning cone/target in one unobstructed panoramic frame with natural daylight. Zero tight zoom, zero shaky camera cuts.',
    slow_motion:
      category === 'game'
        ? 'Crisp high-frame-rate pulled-back wide sports camera capturing the entire 10–15m court and fast agile full-stride gameplay clearly with zero motion blur and stable framing.'
        : 'Educational slow-cadence fixed wide tripod camera capturing crisp joint alignment, footwork, and spatial clearance in bright natural daylight.',
    school_practice:
      'Authentic sunlit Vietnamese schoolyard Physical Education filming with a stable elevated pulled-back wide tripod camera capturing realistic long-lane depth (10–15m when running/playing), natural scale, and student energy.',
    front_side_clear:
      'Unobstructed clear instructional wide three-quarter elevated fixed camera angle showing real court depth, accurate spatial distances, posture, and authentic human movement with zero distorted limbs.'
  };
  const selectedCamera = cameraPresetMap[motionPreset] || cameraPresetMap.standard_demo;

  const openingAnchor = isContinuationFromPrevScene
    ? 'SEAMLESS DIRECT CONTINUATION FROM THE ATTACHED END-FRAME OF THE PREVIOUS SCENE (CRITICAL CONTINUITY RULE): The attached image is the EXACT final frame of the preceding scene. You MUST preserve the EXACT same Vietnamese schoolyard, fixed camera position and angle, lighting, painted court lines, equipment placement, and exact same student(s) wearing identical PE uniforms. Continue the motion immediately and naturally from this exact frame with ZERO scene cut, ZERO location jump, and ZERO prop change.'
    : hasReferenceImage
      ? 'Transform the attached Vietnamese Physical Education (SGV/SGK) reference image into a realistic, faithful, full-frame instructional video on a clean sunlit Vietnamese schoolyard. Strictly preserve the exact number of students, team formation, uniforms, court markings, and ONLY the equipment shown in the reference image—while expanding any compressed textbook diagram spacing into authentic real-world schoolyard meters.'
      : 'Create a realistic, SGV-accurate Vietnamese Physical Education (GDTC) instructional video on a clean sunlit Vietnamese schoolyard.';

  return [
    openingAnchor,
    `FULL-BLEED EDGE-TO-EDGE ${safeRatio} FRAMING: Fill 100% of the ${safeRatio} frame edge-to-edge with the sunlit schoolyard. STRICTLY NO black pillarbox bars, NO letterboxing, NO white borders.`,
    lockedSettingText,
    lockedFormationText,
    spatialScaleDirective,
    allowedEquipText,
    forbiddenText,
    'SOLID-BODY PHYSICS & REALISTIC BIOMECHANICS: Every physical object (flag stand, cone, baton, ball, basket, hurdle, mat, student body) is 100% solid and impenetrable. Students NEVER clip, walk through, or phase through objects or through each other. Maintain realistic human proportions, natural gravity, and authentic athletic momentum.',
    categoryDirective,
    lockedPhysicsText,
    sceneRoleDirective,
    sportTopic ? `PE Topic: ${sportTopic}.` : '',
    userInstructions ? `Exact SGV Scene Action & Instructions: ${userInstructions}.` : '',
    `Camera & visual stability: ${selectedCamera}`,
    willMixTeacherAudio
      ? 'Audio hygiene: Keep ambient schoolyard sound very subtle and quiet with NO competing spoken dialogue and NO loud whistle blasts, because official Vietnamese PE teacher voiceover and background music will be mixed in post-production.'
      : '',
    'Do NOT render garbled AI text overlays or fake watermarks (official PE SmartPlan badge is applied in post-production).'
  ]
    .filter(Boolean)
    .join('\n');
}

function extractAudioFromInteraction(interaction: any): { data: string; mimeType: string } | null {
  if (interaction?.output_audio?.data) {
    return {
      data: interaction.output_audio.data,
      mimeType: interaction.output_audio.mime_type || 'audio/wav'
    };
  }
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step?.content ?? []) {
        if (block?.type === 'audio' && block?.data) {
          return {
            data: block.data,
            mimeType: block.mime_type || 'audio/wav'
          };
        }
      }
    }
  }
  return null;
}

/**
 * Generates crisp Vietnamese Physical Education teacher voiceover & commands
 * (male teacher 'Puck' or female teacher 'Kore') using gemini-3.8-flash-lite-tts on v1beta.
 * Automatically normalizes "cô" <-> "thầy" pronouns to match the selected gender.
 */
export async function synthesizePeTeacherVoiceWav(
  text: string,
  voiceGender: 'male' | 'female',
  educationLevel: string,
  v1betaClient: GoogleGenAI | null
): Promise<Buffer | null> {
  const cleanText = normalizeVietnameseTeacherPronoun(text, voiceGender);
  if (!cleanText || !v1betaClient) return null;

  const isFemale = voiceGender === 'female';
  const voiceName = isFemale ? 'Kore' : 'Puck';
  const levelHint =
    educationLevel === 'thpt'
      ? 'high school students'
      : educationLevel === 'thcs'
        ? 'middle school students'
        : 'primary school children';

  const stylePrompt = isFemale
    ? `Clear, warm, bright, energetic Vietnamese FEMALE Physical Education teacher (Cô giáo GDTC) speaking briskly and clearly to ${levelHint} on a school sports yard. Crisp natural Vietnamese pronunciation, confident PE command cadence, energetic and concise without dragging out words.`
    : `Clear, resonant, confident, energetic Vietnamese MALE Physical Education teacher (Thầy giáo GDTC) speaking briskly and clearly to ${levelHint} on a school sports yard. Crisp natural Vietnamese pronunciation, authoritative yet encouraging PE command cadence, energetic and concise without dragging out words.`;

  // 1. Primary: v1beta Interactions API (gemini-3.8-flash-lite-tts returns complete 24kHz WAV)
  try {
    const interaction: any = await v1betaClient.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: stylePrompt
            }
          ]
        }
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'vi-VN',
            voice: voiceName
          }
        ]
      }
    } as any);

    const audio = extractAudioFromInteraction(interaction);
    if (audio?.data) {
      const rawBuf = Buffer.from(audio.data, 'base64');
      if (rawBuf.length > 100) {
        return ensureWavBuffer(rawBuf, audio.mimeType);
      }
    }
  } catch (err: any) {
    console.warn('[hoc-lieu/tts] interactions.create fallback:', err?.message || err);
  }

  // 2. Fallback: v1beta generateContent with AUDIO modality
  try {
    const resp: any = await v1betaClient.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: { style: stylePrompt }
            }
          ]
        }
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    } as any);

    const parts = resp?.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part?.inlineData?.data) {
        const rawBuf = Buffer.from(part.inlineData.data, 'base64');
        if (rawBuf.length > 100) {
          return ensureWavBuffer(rawBuf, part.inlineData.mimeType || 'audio/wav');
        }
      }
    }
  } catch (err: any) {
    console.warn('[hoc-lieu/tts] generateContent fallback failed:', err?.message || err);
  }

  return null;
}

function wrapPcm16MonoToWav(pcm: Buffer, sampleRate = 24000): Buffer {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function ensureWavBuffer(buf: Buffer, mimeType: string): Buffer {
  if (buf.length >= 44 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return buf;
  }
  const m = String(mimeType || '').toLowerCase();
  if (m.includes('l16') || m.includes('pcm')) {
    const rateMatch = /rate=(\d+)/.exec(m);
    const rate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
    return wrapPcm16MonoToWav(buf, rate || 24000);
  }
  return buf;
}

/**
 * Decodes & normalizes a teacher's own recorded/uploaded voice clip (WebM/MP3/WAV/M4A/OGG)
 * into a crisp, loudness-balanced 44.1kHz mono WAV ready for studio mixing.
 */
async function normalizeCustomTeacherAudioToWav(
  audio: CustomTeacherAudioInput,
  outWavPath: string,
  tmpDir: string,
  idx: number
): Promise<boolean> {
  const rawStr = String(audio?.data || '').trim();
  if (!rawStr) return false;
  let b64 = rawStr;
  let mime = String(audio?.mimeType || '').toLowerCase();
  const dataUrlMatch = /^data:([^;,]+)(?:;[^,]*)?,(.*)$/s.exec(rawStr);
  if (dataUrlMatch) {
    if (!mime) mime = dataUrlMatch[1].toLowerCase();
    b64 = dataUrlMatch[2];
  }
  const buf = Buffer.from(b64, 'base64');
  if (buf.length < 256 || buf.length > 18 * 1024 * 1024) return false;

  const ext = mime.includes('webm')
    ? 'webm'
    : mime.includes('ogg')
      ? 'ogg'
      : mime.includes('mpeg') || mime.includes('mp3')
        ? 'mp3'
        : mime.includes('mp4') || mime.includes('m4a') || mime.includes('aac')
          ? 'm4a'
          : mime.includes('wav')
            ? 'wav'
            : 'bin';

  const rawInPath = path.join(tmpDir, `custom_voice_raw_${idx}.${ext}`);
  await fs.promises.writeFile(rawInPath, buf);
  try {
    try {
      await runExecFile(
        'ffmpeg',
        [
          '-y',
          '-i',
          rawInPath,
          '-af',
          'highpass=f=85,lowpass=f=12000,loudnorm=I=-16:TP=-1.5:LRA=11',
          '-ar',
          '44100',
          '-ac',
          '1',
          '-c:a',
          'pcm_s16le',
          outWavPath
        ],
        45000
      );
    } catch {
      await runExecFile(
        'ffmpeg',
        ['-y', '-i', rawInPath, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', outWavPath],
        45000
      );
    }
    return fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 512;
  } catch (err: any) {
    console.warn(`[hoc-lieu/custom-voice:${idx}] ffmpeg decode failed:`, err?.message || err);
    return false;
  } finally {
    fs.promises.unlink(rawInPath).catch(() => {});
  }
}

const bgmGenerationLocks = new Map<string, Promise<string | null>>();
let lyriaRateLimitCooldownUntil = 0;

/**
 * Resolves the bundled featured energetic remix audio extracted from the user's demonstration video.
 */
export function resolveFeaturedPeBgmPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'public', 'audio', 'pe_bgm_featured_remix.mp3'),
    path.resolve(process.cwd(), 'dist', 'audio', 'pe_bgm_featured_remix.mp3'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).size > 10000) {
        return p;
      }
    } catch {}
  }
  return null;
}

/**
 * Decodes a user-uploaded custom BGM audio file (MP3, WAV, M4A, OGG, WebM, AAC) into stereo 44.1kHz WAV.
 */
export async function normalizeCustomBgmAudioToWav(
  input: CustomTeacherAudioInput,
  outWavPath: string,
  tmpDir: string
): Promise<boolean> {
  const rawStr = String(input?.data || '').trim();
  if (!rawStr) return false;
  let mime = String(input?.mimeType || 'audio/mpeg').toLowerCase();
  let b64 = rawStr;
  const dataUrlMatch = rawStr.match(/^data:([^;,]+)(?:;[^,]*)?;base64,(.+)$/i);
  if (dataUrlMatch) {
    mime = dataUrlMatch[1].toLowerCase();
    b64 = dataUrlMatch[2];
  }
  const buf = Buffer.from(b64, 'base64');
  if (buf.length < 400) return false;

  const ext = mime.includes('wav')
    ? 'wav'
    : mime.includes('mp4') || mime.includes('m4a') || mime.includes('aac')
      ? 'm4a'
      : mime.includes('ogg')
        ? 'ogg'
        : mime.includes('webm')
          ? 'webm'
          : mime.includes('flac')
            ? 'flac'
            : 'mp3';
  const rawPath = path.join(tmpDir, `custom_bgm_in_${Date.now()}.${ext}`);
  await fs.promises.writeFile(rawPath, buf);
  try {
    await runExecFile(
      'ffmpeg',
      [
        '-y',
        '-i',
        rawPath,
        '-vn',
        '-ar',
        '44100',
        '-ac',
        '2',
        '-c:a',
        'pcm_s16le',
        outWavPath
      ],
      60000
    );
    return fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 2000;
  } catch (err: any) {
    console.warn('[hoc-lieu/bgm] custom bgm decode failed:', err?.message || err);
    return false;
  } finally {
    fs.promises.unlink(rawPath).catch(() => {});
  }
}

/**
 * Gets or generates a cached instrumental PE background track via built-in featured audio or Lyria (on v1beta),
 * with a clean cooldown on 429/404 and a royalty-free FFmpeg instrumental bed fallback.
 */
export async function getOrGeneratePeBgmFile(
  mood: 'featured_remix' | 'upbeat_primary' | 'energetic_sport',
  v1betaClient: GoogleGenAI | null,
  preferFullLength = false
): Promise<string | null> {
  if (mood === 'featured_remix') {
    const featured = resolveFeaturedPeBgmPath();
    if (featured) return featured;
  }
  const effectiveMood: 'upbeat_primary' | 'energetic_sport' =
    mood === 'energetic_sport' ? 'energetic_sport' : 'upbeat_primary';
  const tierKey = preferFullLength ? 'pro' : 'clip';
  const cacheKey = `${effectiveMood}_${tierKey}`;
  const cachePath = path.join(os.tmpdir(), `pe_smartplan_bgm_v2_${cacheKey}.wav`);
  const clipCachePath = path.join(os.tmpdir(), `pe_smartplan_bgm_v2_${effectiveMood}_clip.wav`);
  try {
    if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 20000) {
      return cachePath;
    }
    if (fs.existsSync(clipCachePath) && fs.statSync(clipCachePath).size > 20000) {
      return clipCachePath;
    }
  } catch {}

  const existingPromise = bgmGenerationLocks.get(cacheKey);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<string | null> => {
    // 1. Primary: Lyria on v1beta only (preview models are not available on v1)
    if (v1betaClient && Date.now() >= lyriaRateLimitCooldownUntil) {
      const modelsToTry = preferFullLength
        ? ['lyria-3-pro-preview', 'lyria-3-clip-preview']
        : ['lyria-3-clip-preview'];
      for (const lyriaModel of modelsToTry) {
        try {
          const durationDesc = lyriaModel === 'lyria-3-pro-preview' ? 'full-length' : '30-second';
          const prompt =
            effectiveMood === 'upbeat_primary'
              ? `Generate a ${durationDesc} cheerful, upbeat, bright instrumental children school morning exercise and physical education background music track with playful marimba, light handclaps, bright acoustic guitar, positive uplifting 112 BPM rhythm, strictly instrumental with zero vocals or singing.`
              : `Generate a ${durationDesc} energetic, inspiring modern sports training and school physical education background music track with crisp rhythmic percussion, bright uplifting melody, steady 120 BPM motivational groove, strictly instrumental with zero vocals or singing.`;

          const stream = await v1betaClient.models.generateContentStream({
            model: lyriaModel,
            contents: prompt,
          });

          const audioChunks: Buffer[] = [];
          let mimeType = 'audio/mpeg';
          for await (const chunk of stream) {
            const parts = chunk.candidates?.[0]?.content?.parts;
            if (!parts) continue;
            for (const part of parts) {
              if (part.inlineData?.data) {
                if (audioChunks.length === 0 && part.inlineData.mimeType) {
                  mimeType = part.inlineData.mimeType;
                }
                audioChunks.push(Buffer.from(part.inlineData.data, 'base64'));
              }
            }
          }

          const rawBuf = audioChunks.length > 0 ? Buffer.concat(audioChunks) : Buffer.alloc(0);
          if (rawBuf.length > 3000) {
            const rawExt = mimeType.includes('mpeg') || mimeType.includes('mp3') ? 'mp3' : 'wav';
            const tmpRaw = path.join(os.tmpdir(), `pe_bgm_raw_${cacheKey}_${Date.now()}.${rawExt}`);
            await fs.promises.writeFile(tmpRaw, rawBuf);
            try {
              await runExecFile(
                'ffmpeg',
                ['-y', '-i', tmpRaw, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', cachePath],
                45000
              );
              if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 20000) {
                return cachePath;
              }
            } finally {
              fs.promises.unlink(tmpRaw).catch(() => {});
            }
          }
        } catch (err: any) {
          const msg = String(err?.message || err || '');
          const isRateLimit = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
          const isNotFound = msg.includes('404') || msg.includes('NOT_FOUND');
          if (isRateLimit) {
            // Respect project spending cap / rate limit cleanly for 30 minutes and use local instrumental bed
            lyriaRateLimitCooldownUntil = Date.now() + 30 * 60 * 1000;
            console.info(`[hoc-lieu/bgm] Lyria rate-limited (429); switching to built-in instrumental bed.`);
            break;
          }
          if (isNotFound) {
            console.info(`[hoc-lieu/bgm] ${lyriaModel} unavailable (404); trying next fallback.`);
            continue;
          }
          console.info(`[hoc-lieu/bgm] ${lyriaModel} unavailable; switching to built-in instrumental bed.`);
        }
      }
    }

    // 2. Clean graceful fallback: bright rhythmic uplifting chord-pulse instrumental bed synthesized via ffmpeg
    try {
      const tempoHz = mood === 'upbeat_primary' ? '2.0' : '2.2';
      const expr =
        mood === 'upbeat_primary'
          ? `(0.22*sin(2*PI*523.25*t)*exp(-4*mod(t,0.5))+0.18*sin(2*PI*659.25*t)*exp(-4*mod(t+0.25,0.5))+0.14*sin(2*PI*783.99*t)*exp(-3*mod(t,1.0))+0.18*sin(2*PI*261.63*t)*(0.5+0.5*sin(2*PI*${tempoHz}*t)))*0.35`
          : `(0.20*sin(2*PI*440*t)*exp(-5*mod(t,0.45))+0.18*sin(2*PI*554.37*t)*exp(-4*mod(t+0.225,0.45))+0.16*sin(2*PI*659.25*t)*exp(-3*mod(t,0.9))+0.20*sin(2*PI*220*t)*(0.5+0.5*sin(2*PI*${tempoHz}*t)))*0.35`;
      await runExecFile(
        'ffmpeg',
        [
          '-y',
          '-f',
          'lavfi',
          '-i',
          `aevalsrc='${expr}':s=44100:d=30`,
          '-af',
          'lowpass=f=2600,highpass=f=120',
          '-ac',
          '2',
          '-c:a',
          'pcm_s16le',
          cachePath
        ],
        20000
      );
      if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 20000) {
        return cachePath;
      }
    } catch (synthErr: any) {
      console.warn('[hoc-lieu/bgm] synth fallback failed:', synthErr?.message || synthErr);
    }

    return null;
  })();

  bgmGenerationLocks.set(cacheKey, task);
  try {
    return await task;
  } finally {
    bgmGenerationLocks.delete(cacheKey);
  }
}

/**
 * Pro Mastering Pipeline:
 * - Normalizes 1..N video clips to exact target resolution & 30fps (removing any residual black bars)
 * - Smoothly crossfades multi-scene clips (xfade 0.30s) into one seamless video
 * - Burns the official PE SmartPlan 2.0 copyright logo permanently onto every frame
 * - Synthesizes Vietnamese Teacher TTS voiceover per scene with ZERO overlap between scenes
 *   and ZERO mid-sentence cutoffs (gently holding the final frame if closing speech needs extra 0.2–2.2s)
 * - Mixes upbeat ducked PE background music with smooth fade-in / fade-out
 */
export async function masterHocLieuVideoWithFfmpeg(
  options: VideoMasterOptions
): Promise<VideoMasterResult> {
  const {
    clips,
    resolution,
    aspectRatio,
    teacherVoice,
    bgmMood,
    customBgmAudio = null,
    bgmStartSec = 0,
    bgmVolume,
    educationLevel,
    applyWatermark,
    watermarkPath,
    v1betaClient,
    defaultClient,
    precomputedVoiceBuffers,
    precomputedBgmPath,
    onProgress
  } = options;

  if (!clips.length) {
    throw new Error('Không có phân cảnh video nào để kết xuất.');
  }

  const stamp = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const tmpDir = path.join(os.tmpdir(), `hlv_master_${stamp}`);
  await fs.promises.mkdir(tmpDir, { recursive: true });

  const targetW =
    aspectRatio === '9:16'
      ? resolution === '4k'
        ? 2160
        : resolution === '1080p'
          ? 1080
          : 720
      : resolution === '4k'
        ? 3840
        : resolution === '1080p'
          ? 1920
          : 1280;
  const targetH =
    aspectRatio === '9:16'
      ? resolution === '4k'
        ? 3840
        : resolution === '1080p'
          ? 1920
          : 1280
      : resolution === '4k'
        ? 2160
        : resolution === '1080p'
          ? 1080
          : 720;

  try {
    // 1. Write scene MP4s & probe exact durations in parallel
    const clipMeta = await Promise.all(
      clips.map(async (clip, i) => {
        const f = path.join(tmpDir, `scene_${i}.mp4`);
        await fs.promises.writeFile(f, clip.buffer);
        const [dur, hasAudio] = await Promise.all([
          typeof clip.knownDurationSec === 'number' && clip.knownDurationSec > 0.3
            ? Promise.resolve(clip.knownDurationSec)
            : probeMediaDurationSec(f, 6),
          probeHasAudioStream(f)
        ]);
        return { file: f, dur, hasAudio };
      })
    );
    const clipFiles = clipMeta.map((m) => m.file);
    const clipDurations = clipMeta.map((m) => m.dur);
    const clipHasAudio = clipMeta.map((m) => m.hasAudio);

    // Calculate seamless crossfade timeline offsets
    const xfadeDur = clips.length > 1 ? 0.3 : 0;
    const sceneStarts: number[] = [];
    let runningOffset = 0;
    for (let i = 0; i < clipDurations.length; i++) {
      sceneStarts.push(runningOffset);
      if (i < clipDurations.length - 1) {
        const step = Math.max(0.5, clipDurations[i] - xfadeDur);
        runningOffset += step;
      } else {
        runningOffset += clipDurations[i];
      }
    }
    const baseVideoDuration = Math.max(1, runningOffset);

    // 2. Synthesize Teacher Voiceovers & Background Music in parallel
    interface PreparedVoice {
      sceneIdx: number;
      path: string;
      startSec: number;
      wavDur: number;
    }
    const voiceFiles: PreparedVoice[] = [];
    let bgmFilePath: string | null = null;

    const hasAnyCustomAudio = clips.some((c) => Boolean(c.customAudio?.data));
    const wantsCustomBgmFile = bgmMood === 'custom_file' && Boolean(customBgmAudio?.data);
    const wantsBgm = bgmMood !== 'none' && (bgmMood !== 'custom_file' || wantsCustomBgmFile);
    if (teacherVoice !== 'none' || hasAnyCustomAudio || wantsBgm) {
      onProgress?.(
        (teacherVoice !== 'none' || hasAnyCustomAudio) && wantsBgm
          ? wantsCustomBgmFile
            ? 'Đang xử lý giọng GV & ghép file nhạc tải từ máy...'
            : hasAnyCustomAudio
              ? 'Đang xử lý giọng thu âm của Thầy/Cô & ghép nhạc nền...'
              : 'Đang thu âm giọng Giáo viên & ghép nhạc nền thể thao...'
          : teacherVoice !== 'none' || hasAnyCustomAudio
            ? hasAnyCustomAudio
              ? 'Đang chuẩn hóa giọng thu âm của Thầy/Cô...'
              : 'Đang thu âm khẩu lệnh & thuyết minh giọng Giáo viên...'
            : wantsCustomBgmFile
              ? 'Đang xử lý & lồng file nhạc từ máy vào video...'
              : 'Đang chuẩn bị nhạc nền sôi nổi...'
      );
    }

    const voiceTasks = clips.map(async (clip, idx): Promise<PreparedVoice | null> => {
      if (teacherVoice === 'none') return null;
      const wavPath = path.join(tmpDir, `voice_${idx}.wav`);

      // Priority 1: Teacher's own recorded or uploaded real voice audio for this scene
      if (clip.customAudio?.data) {
        const ok = await normalizeCustomTeacherAudioToWav(clip.customAudio, wavPath, tmpDir, idx);
        if (ok) {
          const wavDur = await probeMediaDurationSec(wavPath, 3);
          return {
            sceneIdx: idx,
            path: wavPath,
            startSec: sceneStarts[idx] + (idx === 0 ? 0.12 : 0.2),
            wavDur
          };
        }
      }

      // Priority 2: Pre-warmed AI Teacher TTS buffer (generated concurrently with video) or live TTS fallback
      if (teacherVoice !== 'male' && teacherVoice !== 'female') return null;
      const preBuf = precomputedVoiceBuffers?.[idx] ?? null;
      let wavBuf: Buffer | null = preBuf;
      if (!wavBuf) {
        const script = String(clip.teacherScript || '').trim();
        if (!script) return null;
        wavBuf = await synthesizePeTeacherVoiceWav(
          script,
          teacherVoice,
          educationLevel,
          v1betaClient
        );
      }
      if (!wavBuf) return null;
      await fs.promises.writeFile(wavPath, wavBuf);
      const wavDur = await probeMediaDurationSec(wavPath, 3);
      return {
        sceneIdx: idx,
        path: wavPath,
        startSec: sceneStarts[idx] + (idx === 0 ? 0.12 : 0.2),
        wavDur
      };
    });

    const bgmTask: Promise<string | null> = (async () => {
      if (!wantsBgm) return null;
      if (wantsCustomBgmFile && customBgmAudio) {
        const customBgmWav = path.join(tmpDir, 'custom_bgm.wav');
        const ok = await normalizeCustomBgmAudioToWav(customBgmAudio, customBgmWav, tmpDir);
        return ok ? customBgmWav : null;
      }
      if (precomputedBgmPath && fs.existsSync(precomputedBgmPath)) {
        return precomputedBgmPath;
      }
      if (
        bgmMood === 'featured_remix' ||
        bgmMood === 'upbeat_primary' ||
        bgmMood === 'energetic_sport'
      ) {
        return getOrGeneratePeBgmFile(bgmMood, v1betaClient, baseVideoDuration > 24);
      }
      return null;
    })();

    const [resolvedVoices, resolvedBgm] = await Promise.all([Promise.all(voiceTasks), bgmTask]);

    for (const v of resolvedVoices) {
      if (v) voiceFiles.push(v);
    }
    bgmFilePath = resolvedBgm;

    // Prevent mid-word cutoff on the FINAL scene: if closing voice needs up to +2.2s even at 1.15x,
    // gracefully extend the final frame hold (tpad) so the teacher completes their sentence cleanly!
    let finalFramePadSec = 0;
    const lastSceneVoice = voiceFiles.find((v) => v.sceneIdx === clips.length - 1);
    if (lastSceneVoice) {
      const availLast = Math.max(1.2, baseVideoDuration - lastSceneVoice.startSec - 0.15);
      const comfortableDur = lastSceneVoice.wavDur / 1.15;
      if (comfortableDur > availLast) {
        finalFramePadSec = Math.min(2.2, Math.max(0, comfortableDur - availLast + 0.15));
      }
    }
    const totalDuration = baseVideoDuration + finalFramePadSec;

    const hasVoiceover = voiceFiles.length > 0;
    const hasBgm = Boolean(bgmFilePath);
    const shouldWatermark = Boolean(applyWatermark && watermarkPath && fs.existsSync(watermarkPath));

    onProgress?.(
      clips.length > 1
        ? `Đang ghép mượt ${clips.length} phân cảnh, đồng bộ giọng GV & gắn logo PE SmartPlan...`
        : 'Đang đồng bộ giọng GV chuẩn phòng thu & gắn logo PE SmartPlan...'
    );

    // 3. Build single-pass ffmpeg mastering filter graph
    const ffArgs: string[] = ['-y'];
    for (const cf of clipFiles) {
      ffArgs.push('-i', cf);
    }
    const wmInputIdx = shouldWatermark ? clipFiles.length : -1;
    if (shouldWatermark && watermarkPath) {
      ffArgs.push('-i', watermarkPath);
    }
    const voiceStartInputIdx = clipFiles.length + (shouldWatermark ? 1 : 0);
    for (const vf of voiceFiles) {
      ffArgs.push('-i', vf.path);
    }
    const bgmInputIdx = hasBgm ? voiceStartInputIdx + voiceFiles.length : -1;
    if (hasBgm && bgmFilePath) {
      ffArgs.push('-stream_loop', '-1', '-i', bgmFilePath);
    }

    const filterParts: string[] = [];

    // 3a. Normalize all video clips to identical W x H @ 30fps
    for (let i = 0; i < clipFiles.length; i++) {
      const padTail =
        i === clipFiles.length - 1 && finalFramePadSec > 0.05
          ? `,tpad=stop_mode=clone:stop_duration=${finalFramePadSec.toFixed(3)}`
          : '';
      filterParts.push(
        `[${i}:v]scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,crop=${targetW}:${targetH},fps=30,format=yuv420p,setsar=1,setpts=PTS-STARTPTS${padTail}[vnorm${i}]`
      );
    }

    // 3b. Crossfade chain if multi-scene
    let currentVideoLabel = '[vnorm0]';
    if (clipFiles.length > 1) {
      let accOffset = Math.max(0.5, clipDurations[0] - xfadeDur);
      for (let i = 1; i < clipFiles.length; i++) {
        const nextLabel = i === clipFiles.length - 1 ? '[vstitched]' : `[vx${i}]`;
        filterParts.push(
          `${currentVideoLabel}[vnorm${i}]xfade=transition=fade:duration=${xfadeDur.toFixed(2)}:offset=${accOffset.toFixed(3)}${nextLabel}`
        );
        currentVideoLabel = nextLabel;
        if (i < clipFiles.length - 1) {
          accOffset += Math.max(0.5, clipDurations[i] - xfadeDur);
        }
      }
    }

    // 3c. Permanent PE SmartPlan 2.0 copyright logo watermark overlay
    let finalVideoLabel = currentVideoLabel;
    if (shouldWatermark && wmInputIdx >= 0) {
      const wmTargetW = Math.round(
        Math.min(Math.max(targetW * 0.19, 175), resolution === '4k' ? 560 : 340)
      );
      const padX = Math.max(14, Math.round(targetW * 0.018));
      const padY = Math.max(14, Math.round(targetH * 0.022));
      filterParts.push(`[${wmInputIdx}:v]scale=${wmTargetW}:-1[wm_scaled]`);
      filterParts.push(
        `${currentVideoLabel}[wm_scaled]overlay=W-w-${padX}:H-h-${padY}:format=auto[vfinal]`
      );
      finalVideoLabel = '[vfinal]';
    }

    // 3d. Audio Mastering: Non-overlapping Teacher Voice + Ducked BGM
    let finalAudioMap: string | null = null;
    if (hasVoiceover || hasBgm) {
      const audioMixLabels: string[] = [];

      for (let i = 0; i < voiceFiles.length; i++) {
        const vf = voiceFiles[i];
        const inIdx = voiceStartInputIdx + i;
        const delayMs = Math.max(0, Math.round(vf.startSec * 1000));

        // Strict non-overlapping boundary: NEVER bleed into the next scene's voiceover!
        const nextVoice = voiceFiles[i + 1];
        const hardSlotEnd = nextVoice
          ? nextVoice.startSec - 0.22
          : vf.sceneIdx < clips.length - 1
            ? sceneStarts[vf.sceneIdx + 1] - 0.16
            : totalDuration - 0.1;
        const slotAvail = Math.max(1.2, hardSlotEnd - vf.startSec);

        // Fit smoothly inside slotAvail using natural tempo adjustment (up to 1.42x)
        // plus hard atrim + micro fade-out so overlap is mathematically impossible.
        let tempoChain = '';
        if (vf.wavDur > slotAvail) {
          const ratio = Math.min(1.42, Math.max(1.03, vf.wavDur / slotAvail));
          tempoChain = `atempo=${ratio.toFixed(3)},`;
        }
        const safeFadeOutStart = Math.max(0.05, slotAvail - 0.1);
        filterParts.push(
          `[${inIdx}:a]${tempoChain}aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${slotAvail.toFixed(3)},afade=t=out:st=${safeFadeOutStart.toFixed(3)}:d=0.10,volume=1.35,adelay=${delayMs}|${delayMs},apad=whole_dur=${totalDuration.toFixed(3)},atrim=0:${totalDuration.toFixed(3)}[va${i}]`
        );
        audioMixLabels.push(`[va${i}]`);
      }

      // Energetic PE Background Music / Custom Uploaded Audio Track (supports start offset + balanced ducking)
      if (hasBgm && bgmInputIdx >= 0) {
        const defaultBgmVol =
          bgmMood === 'featured_remix' || bgmMood === 'custom_file'
            ? hasVoiceover
              ? 0.2
              : 0.72
            : hasVoiceover
              ? 0.15
              : 0.32;
        const bgmVol =
          typeof bgmVolume === 'number' && Number.isFinite(bgmVolume)
            ? Math.max(0.05, Math.min(0.95, bgmVolume))
            : defaultBgmVol;
        const safeStart = Math.max(0, Math.min(3600, Number(bgmStartSec) || 0));
        const trimClause =
          safeStart > 0
            ? `atrim=start=${safeStart.toFixed(2)}:duration=${totalDuration.toFixed(3)}`
            : `atrim=0:${totalDuration.toFixed(3)}`;
        const fadeOutStart = Math.max(0.5, totalDuration - 0.85);
        filterParts.push(
          `[${bgmInputIdx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,${trimClause},asetpts=PTS-STARTPTS,volume=${bgmVol.toFixed(2)},afade=t=in:st=0:d=0.45,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.8[bgma]`
        );
        audioMixLabels.push('[bgma]');
      }

      if (audioMixLabels.length === 1) {
        filterParts.push(`${audioMixLabels[0]}alimiter=limit=0.95[afinal]`);
      } else {
        filterParts.push(
          `${audioMixLabels.join('')}amix=inputs=${audioMixLabels.length}:duration=first:dropout_transition=2:normalize=0,alimiter=limit=0.95[afinal]`
        );
      }
      finalAudioMap = '[afinal]';
    } else if (clipFiles.length === 1 && clipHasAudio[0]) {
      finalAudioMap = '0:a';
    } else if (clipFiles.length > 1 && clipHasAudio.every(Boolean)) {
      const aNormLabels: string[] = [];
      for (let i = 0; i < clipFiles.length; i++) {
        filterParts.push(
          `[${i}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${clipDurations[i].toFixed(3)},asetpts=PTS-STARTPTS[anorm${i}]`
        );
        aNormLabels.push(`[anorm${i}]`);
      }
      let curA = '[anorm0]';
      for (let i = 1; i < clipFiles.length; i++) {
        const nextA = i === clipFiles.length - 1 ? '[afinal]' : `[ax${i}]`;
        filterParts.push(
          `${curA}[anorm${i}]acrossfade=d=${xfadeDur.toFixed(2)}:c1=tri:c2=tri${nextA}`
        );
        curA = nextA;
      }
      finalAudioMap = '[afinal]';
    }

    const outFile = path.join(tmpDir, 'master_out.mp4');
    ffArgs.push('-filter_complex', filterParts.join(';'), '-map', finalVideoLabel);
    if (finalAudioMap) {
      ffArgs.push('-map', finalAudioMap, '-c:a', 'aac', '-b:a', '192k', '-ar', '44100');
    } else {
      ffArgs.push('-an');
    }
    ffArgs.push(
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '20',
      '-threads',
      '0',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-t',
      totalDuration.toFixed(3),
      outFile
    );

    await runExecFile('ffmpeg', ffArgs, 180000);
    const outBuf = await fs.promises.readFile(outFile);
    if (outBuf.length < 1024) {
      throw new Error('Không kết xuất được tệp video hoàn chỉnh.');
    }

    return {
      buffer: outBuf,
      watermarked: shouldWatermark,
      hasVoiceover,
      hasBgm,
      durationSec: Math.round(totalDuration * 10) / 10
    };
  } finally {
    fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
