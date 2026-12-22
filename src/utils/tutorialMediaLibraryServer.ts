import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { GoogleGenAI, Type } from '@google/genai';
import {
  getOrGeneratePeBgmFile,
  normalizeCustomBgmAudioToWav,
  probeHasAudioStream,
  probeMediaDurationSec,
  synthesizePeTeacherVoiceWav,
  type PeBgmMood,
} from './hocLieuVideoStudioServer.ts';

export type TutorialFeatureCategory =
  | 'tong_quan'
  | 'soan_giao_an'
  | 'kho_anh_sgk'
  | 'so_do_doi_hinh'
  | 'hoc_lieu_ai'
  | 'xuat_word'
  | 'truyen_thong';

export interface TutorialOperationStep {
  timeRange: string;
  startSec: number;
  endSec: number;
  stepTitle: string;
  actionDetail: string;
  narrationVi: string;
}

export interface TutorialMediaLibraryItem {
  id: string;
  mediaType: 'video' | 'image';
  title: string;
  description: string;
  featureCategory: TutorialFeatureCategory;
  originalUrl: string;
  dubbedVideoUrl?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  durationSec?: number;
  width?: number;
  height?: number;
  hasVoiceover?: boolean;
  hasBgm?: boolean;
  voiceGender?: 'female' | 'male' | 'custom';
  bgmMood?: PeBgmMood;
  steps?: TutorialOperationStep[];
  fullVoiceoverScriptVi?: string;
  suggestedFacebookPost?: string;
  suggestedHighlights?: string[];
  analyzedAt?: number;
  dubbedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface TutorialDubJobState {
  jobId: string;
  itemId: string;
  status: 'running' | 'completed' | 'failed';
  progressPct: number;
  progressLabel: string;
  dubbedVideoUrl?: string;
  durationSec?: number;
  sizeBytes?: number;
  hasVoiceover?: boolean;
  hasBgm?: boolean;
  error?: string;
  createdAt: number;
  completedAt?: number;
}

const VALID_CATEGORIES: TutorialFeatureCategory[] = [
  'tong_quan',
  'soan_giao_an',
  'kho_anh_sgk',
  'so_do_doi_hinh',
  'hoc_lieu_ai',
  'xuat_word',
  'truyen_thong',
];

const SEED_DEMO_REL_URL = '/assets/aistudio/12.12.2026_11.42.22_REC_1aa5fea9.mp4';
const SEED_PAID_PRO_DEMO_REL_URL = '/assets/aistudio/TAO_ANH_CLC_2b3acd23.mp4';

function getTutorialStorageDir(rootDir: string): string {
  const dir = path.resolve(rootDir, 'public', 'assets', 'tutorial_library');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getManifestPath(rootDir: string): string {
  return path.join(getTutorialStorageDir(rootDir), 'manifest.json');
}

function runExecFile(cmd: string, args: string[], timeoutMs = 240_000): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: timeoutMs, maxBuffer: 25 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(`${cmd} failed: ${stderr || err.message}`));
        return;
      }
      resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
  });
}

export async function probeVideoMeta(filePath: string): Promise<{
  durationSec: number;
  width: number;
  height: number;
  hasAudio: boolean;
}> {
  let durationSec = 0;
  let width = 0;
  let height = 0;
  try {
    const { stdout } = await runExecFile(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height:format=duration',
        '-of',
        'json',
        filePath,
      ],
      15_000
    );
    const parsed = JSON.parse(stdout || '{}');
    durationSec = Number(parsed?.format?.duration) || 0;
    const stream = Array.isArray(parsed?.streams) ? parsed.streams[0] : null;
    width = Number(stream?.width) || 0;
    height = Number(stream?.height) || 0;
  } catch {
    durationSec = await probeMediaDurationSec(filePath, 0);
  }
  const hasAudio = await probeHasAudioStream(filePath);
  return {
    durationSec: Number(durationSec.toFixed(1)),
    width,
    height,
    hasAudio,
  };
}

/**
 * Safely resolves a stored tutorial URL (under /assets/tutorial_library/ or /assets/aistudio/)
 * to an absolute local file path, blocking any path traversal.
 */
export function resolveSafeTutorialMediaPath(rootDir: string, mediaUrl: string): string | null {
  const clean = String(mediaUrl || '').trim().split('?')[0];
  if (!clean.startsWith('/assets/tutorial_library/') && !clean.startsWith('/assets/aistudio/')) {
    return null;
  }
  const publicRoot = path.resolve(rootDir, 'public');
  const resolved = path.resolve(publicRoot, clean.replace(/^\/+/, ''));
  const allowed1 = path.resolve(publicRoot, 'assets', 'tutorial_library');
  const allowed2 = path.resolve(publicRoot, 'assets', 'aistudio');
  if (!resolved.startsWith(allowed1 + path.sep) && !resolved.startsWith(allowed2 + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return null;
  }
  return resolved;
}

function readManifestRaw(rootDir: string): TutorialMediaLibraryItem[] {
  const manifestPath = getManifestPath(rootDir);
  try {
    if (fs.existsSync(manifestPath)) {
      const raw = fs.readFileSync(manifestPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[tutorial-library] readManifestRaw failed:', (err as Error)?.message);
  }
  return [];
}

function writeManifestRaw(rootDir: string, items: TutorialMediaLibraryItem[]): void {
  const manifestPath = getManifestPath(rootDir);
  const tmpPath = `${manifestPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(items, null, 2), 'utf8');
  fs.renameSync(tmpPath, manifestPath);
}

/**
 * Ensures the manifest exists and pre-seeds the user's real PE SmartPlan 2.0 walkthrough video
 * if present on disk and not yet listed.
 */
export async function listTutorialMediaItems(rootDir: string): Promise<TutorialMediaLibraryItem[]> {
  let items = readManifestRaw(rootDir);
  const seedAbs = resolveSafeTutorialMediaPath(rootDir, SEED_DEMO_REL_URL);

  if (seedAbs && !items.some((it) => it.id === 'seed_pesmartplan_walkthrough_01' || it.originalUrl === SEED_DEMO_REL_URL)) {
    const stat = fs.statSync(seedAbs);
    const meta = await probeVideoMeta(seedAbs).catch(() => ({
      durationSec: 148.3,
      width: 1280,
      height: 620,
      hasAudio: true,
    }));
    const now = Date.now();
    const seeded: TutorialMediaLibraryItem = {
      id: 'seed_pesmartplan_walkthrough_01',
      mediaType: 'video',
      title: 'Hướng dẫn thao tác PE SmartPlan 2.0: Soạn đồng loạt 3 khối, gắn ảnh SGK & xuất Word CV 2345',
      description:
        'Video quay màn hình thực tế toàn quy trình trên PE SmartPlan 2.0: điều hướng danh mục 3 cấp học, bật/tắt banner, chọn & sửa đồng loạt 3 khối (K1, K3, K5), tìm gắn ảnh minh họa SGK theo từ khóa, đồng bộ sang Tab 6 Xem & In Word chuẩn CV 2345.',
      featureCategory: 'soan_giao_an',
      originalUrl: SEED_DEMO_REL_URL,
      fileName: '12.12.2026_11.42.22_REC_1aa5fea9.mp4',
      mimeType: 'video/mp4',
      sizeBytes: stat.size,
      durationSec: meta.durationSec || 148.3,
      width: meta.width || 1280,
      height: meta.height || 620,
      hasVoiceover: false,
      hasBgm: false,
      createdAt: now,
      updatedAt: now,
    };
    items = [seeded, ...items];
    try {
      writeManifestRaw(rootDir, items);
    } catch {}
  }

  const paidProAbs = resolveSafeTutorialMediaPath(rootDir, SEED_PAID_PRO_DEMO_REL_URL);
  if (paidProAbs) {
    const existingIdx = items.findIndex((it) => it.id === 'seed_pesmartplan_paid_hd_image_02');
    const needsSeedOrUpgrade =
      existingIdx === -1 || items[existingIdx].originalUrl !== SEED_PAID_PRO_DEMO_REL_URL;
    if (needsSeedOrUpgrade) {
      const stat = fs.statSync(paidProAbs);
      const meta = await probeVideoMeta(paidProAbs).catch(() => ({
        durationSec: 33.1,
        width: 1328,
        height: 720,
        hasAudio: true,
      }));
      const now = Date.now();
      const seededPaid: TutorialMediaLibraryItem = {
        id: 'seed_pesmartplan_paid_hd_image_02',
        mediaType: 'video',
        title:
          'Tính năng Phiên bản Trả phí (Pro): Tạo Ảnh Học Liệu GDTC Chất Lượng Cao (1K/2K) & Kịch Bản Video AI',
        description:
          'Video có nhạc nền thư giãn giới thiệu thực tế tính năng thuộc Phiên bản Trả phí (Pro) của PE SmartPlan 2.0: chọn ảnh tham chiếu từ kho SGK, AI phân tích & viết sơ đồ chuẩn GDTC, tái tạo ảnh sân tập sắc nét bản gốc 1K/2K, sinh kịch bản chuyển động video thị phạm và chèn thẳng vào giáo án Word.',
        featureCategory: 'hoc_lieu_ai',
        originalUrl: SEED_PAID_PRO_DEMO_REL_URL,
        fileName: 'TAO_ANH_CLC_2b3acd23.mp4',
        mimeType: 'video/mp4',
        sizeBytes: stat.size,
        durationSec: meta.durationSec || 33.1,
        width: meta.width || 1328,
        height: meta.height || 720,
        hasVoiceover: false,
        hasBgm: true,
        createdAt: existingIdx >= 0 ? items[existingIdx].createdAt || now : now,
        updatedAt: now,
      };
      if (existingIdx >= 0) {
        items[existingIdx] = seededPaid;
      } else {
        items = [seededPaid, ...items];
      }
      try {
        writeManifestRaw(rootDir, items);
      } catch {}
    }
  }

  return items.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
}

export async function saveUploadedTutorialFile(params: {
  rootDir: string;
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  title?: string;
  description?: string;
  featureCategory?: string;
}): Promise<TutorialMediaLibraryItem> {
  const { rootDir, buffer, originalName, mimeType } = params;
  const dir = getTutorialStorageDir(rootDir);
  const lowerMime = String(mimeType || '').toLowerCase();
  const isVideo = lowerMime.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(originalName);
  const mediaType: 'video' | 'image' = isVideo ? 'video' : 'image';

  const extFromName = path.extname(originalName || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  let safeExt = extFromName;
  if (!safeExt) {
    if (isVideo) safeExt = lowerMime.includes('webm') ? '.webm' : '.mp4';
    else if (lowerMime.includes('png')) safeExt = '.png';
    else if (lowerMime.includes('webp')) safeExt = '.webp';
    else safeExt = '.jpg';
  }

  const id = `tut_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const storedFileName = `${id}${safeExt}`;
  const destPath = path.join(dir, storedFileName);
  fs.writeFileSync(destPath, buffer);

  let durationSec: number | undefined;
  let width: number | undefined;
  let height: number | undefined;
  if (isVideo) {
    const meta = await probeVideoMeta(destPath).catch(() => ({
      durationSec: 0,
      width: 0,
      height: 0,
      hasAudio: false,
    }));
    durationSec = meta.durationSec || undefined;
    width = meta.width || undefined;
    height = meta.height || undefined;
  }

  const category: TutorialFeatureCategory = VALID_CATEGORIES.includes(
    params.featureCategory as TutorialFeatureCategory
  )
    ? (params.featureCategory as TutorialFeatureCategory)
    : 'tong_quan';

  const cleanDefaultTitle = (originalName || (isVideo ? 'Video hướng dẫn PE SmartPlan' : 'Ảnh giao diện PE SmartPlan'))
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();

  const now = Date.now();
  const item: TutorialMediaLibraryItem = {
    id,
    mediaType,
    title: (params.title || '').trim().slice(0, 180) || cleanDefaultTitle || 'Tư liệu hướng dẫn PE SmartPlan',
    description: (params.description || '').trim().slice(0, 800),
    featureCategory: category,
    originalUrl: `/assets/tutorial_library/${storedFileName}`,
    fileName: storedFileName,
    mimeType: lowerMime || (isVideo ? 'video/mp4' : 'image/png'),
    sizeBytes: buffer.byteLength,
    durationSec,
    width,
    height,
    hasVoiceover: false,
    hasBgm: false,
    createdAt: now,
    updatedAt: now,
  };

  const items = await listTutorialMediaItems(rootDir);
  const next = [item, ...items];
  writeManifestRaw(rootDir, next);
  return item;
}

export async function updateTutorialMediaItem(
  rootDir: string,
  id: string,
  patch: Partial<TutorialMediaLibraryItem>
): Promise<TutorialMediaLibraryItem | null> {
  const items = await listTutorialMediaItems(rootDir);
  const idx = items.findIndex((x) => x.id === id);
  if (idx < 0) return null;
  const updated: TutorialMediaLibraryItem = {
    ...items[idx],
    ...patch,
    id: items[idx].id,
    updatedAt: Date.now(),
  };
  items[idx] = updated;
  writeManifestRaw(rootDir, items);
  return updated;
}

export async function deleteTutorialMediaItem(rootDir: string, id: string): Promise<boolean> {
  const items = await listTutorialMediaItems(rootDir);
  const target = items.find((x) => x.id === id);
  if (!target) return false;

  // Delete uploaded / dubbed files inside tutorial_library only (never delete shared aistudio seed file)
  for (const url of [target.originalUrl, target.dubbedVideoUrl]) {
    if (url && url.startsWith('/assets/tutorial_library/')) {
      const abs = resolveSafeTutorialMediaPath(rootDir, url);
      if (abs) {
        fs.promises.unlink(abs).catch(() => {});
      }
    }
  }

  const next = items.filter((x) => x.id !== id);
  writeManifestRaw(rootDir, next);
  return true;
}

function formatSecToMmSs(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

/**
 * Extracts evenly spaced high-clarity JPEG frames from a tutorial video using ffmpeg
 * so Gemini multimodal can read every button, tab, and workflow step accurately.
 */
async function extractTutorialKeyframes(
  videoPath: string,
  durationSec: number,
  frameCount = 9
): Promise<Array<{ timestampSec: number; label: string; base64: string }>> {
  const safeDur = Math.max(2, durationSec || 30);
  const count = Math.min(12, Math.max(4, frameCount));
  const tmpPrefix = path.join(os.tmpdir(), `tut_kf_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`);
  const results: Array<{ timestampSec: number; label: string; base64: string }> = [];

  for (let i = 0; i < count; i++) {
    const ratio = count === 1 ? 0.5 : i / (count - 1);
    const ts = Math.min(Math.max(0.2, ratio * (safeDur - 0.8)), Math.max(0.2, safeDur - 0.3));
    const outFile = `${tmpPrefix}_${i}.jpg`;
    try {
      await runExecFile(
        'ffmpeg',
        [
          '-y',
          '-ss',
          ts.toFixed(2),
          '-i',
          videoPath,
          '-frames:v',
          '1',
          '-vf',
          'scale=1024:-2:flags=lanczos',
          '-q:v',
          '4',
          outFile,
        ],
        20_000
      );
      if (fs.existsSync(outFile)) {
        const buf = fs.readFileSync(outFile);
        if (buf.byteLength > 500) {
          results.push({
            timestampSec: Number(ts.toFixed(1)),
            label: formatSecToMmSs(ts),
            base64: buf.toString('base64'),
          });
        }
      }
    } catch (err) {
      console.warn(`[tutorial-library] keyframe ${i} failed:`, (err as Error)?.message);
    } finally {
      fs.promises.unlink(outFile).catch(() => {});
    }
  }
  return results;
}

export async function analyzeTutorialMediaWithAI(params: {
  rootDir: string;
  item: TutorialMediaLibraryItem;
  userNote?: string;
  aiClient: GoogleGenAI;
}): Promise<TutorialMediaLibraryItem> {
  const { rootDir, item, userNote, aiClient } = params;
  const absPath = resolveSafeTutorialMediaPath(rootDir, item.originalUrl);
  if (!absPath) {
    throw new Error('Không tìm thấy tệp hình ảnh/video gốc trên máy chủ.');
  }

  const parts: any[] = [];
  let durationSec = item.durationSec || 0;

  if (item.mediaType === 'video') {
    const meta = await probeVideoMeta(absPath);
    durationSec = meta.durationSec || durationSec || 30;
    const frameCount = durationSec > 90 ? 10 : durationSec > 40 ? 8 : 6;
    const frames = await extractTutorialKeyframes(absPath, durationSec, frameCount);
    if (frames.length === 0) {
      throw new Error('Không trích xuất được khung hình từ video để AI phân tích.');
    }

    parts.push({
      text: [
        `Bạn đang phân tích một VIDEO HƯỚNG DẪN SỬ DỤNG ỨNG DỤNG PE SMARTPLAN 2.0 (dành cho Giáo viên Giáo dục Thể chất Việt Nam).`,
        `Tổng thời lượng video: ${durationSec.toFixed(1)} giây (${formatSecToMmSs(durationSec)}).`,
        `Tiêu đề hiện tại: ${item.title}`,
        userNote ? `Ghi chú thêm của Quản trị viên: ${userNote}` : '',
        `Dưới đây là ${frames.length} khung hình chụp theo đúng trình tự thời gian của video:`,
      ]
        .filter(Boolean)
        .join('\n'),
    });

    for (const f of frames) {
      parts.push({ text: `[Khung hình tại mốc ${f.label} (${f.timestampSec}s)]` });
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: f.base64,
        },
      });
    }

    const targetWordCount = Math.min(340, Math.max(70, Math.round(durationSec * 2.1)));
    parts.push({
      text: [
        'Hãy quan sát thật kỹ từng nút bấm, menu, bảng giáo án, hộp thoại, thao tác chuột xuất hiện trong chuỗi khung hình trên và trả về JSON phân tích chi tiết:',
        `1. title: Tiêu đề hướng dẫn tính năng hấp dẫn, rõ lợi ích bằng tiếng Việt (<= 95 ký tự).`,
        `2. featureCategory: 1 trong 7 mã: tong_quan, soan_giao_an, kho_anh_sgk, so_do_doi_hinh, hoc_lieu_ai, xuat_word, truyen_thong.`,
        `3. summary: 2-3 câu tóm tắt tính năng & lợi ích tiết kiệm thời gian cho giáo viên GDTC.`,
        `4. steps: Mảng 4–7 bước thao tác liên tiếp phủ trọn từ 0s đến ${Math.round(durationSec)}s. Mỗi bước gồm: timeRange (VD "00:00 - 00:22"), startSec (số giây bắt đầu), endSec (số giây kết thúc), stepTitle (tên bước ngắn gọn), actionDetail (mô tả chính xác thao tác bấm nút nào trên PE SmartPlan 2.0), và narrationVi (lời thuyết minh giọng đọc tiếng Việt tự nhiên, ấm áp, dễ hiểu đúng độ dài bước đó — KHÔNG dấu ngoặc, KHÔNG emoji, KHÔNG markdown).`,
        `5. fullVoiceoverScriptVi: Lời bình tiếng Việt hoàn chỉnh ghép mượt mà các bước trên (khoảng ${targetWordCount} từ, tốc độ đọc vừa phải tự nhiên cho video dài ${Math.round(durationSec)}s), xưng hô lịch sự "quý thầy cô", đọc rõ tên tính năng PE SmartPlan 2.0, kết thúc bằng lời mời dùng thử nhẹ nhàng. TUYỆT ĐỐI không dùng markdown/emoji/ký tự đặc biệt.`,
        `6. suggestedFacebookPost: Bài đăng Facebook SONG NGỮ CỰC NGẮN GỌN (55–95 từ tổng cộng, ưu tiên trải nghiệm, KHÔNG diễn đạt dài dòng phân tích): Tiếng Anh chính ở trên (2–3 dòng ngắn, 30–50 từ), cách 1 dòng rồi 🇻🇳 + Tiếng Việt súc tích ở dưới (2–3 dòng ngắn, 25–45 từ), kèm 3–4 hashtag (#PESmartPlan #PETeacher #PhysicalEducation #GDTC).`,
        `7. suggestedHighlights: Đúng 3 gạch đầu dòng ngắn gọn đắt giá nhất (mỗi dòng <= 54 ký tự) để làm điểm nhấn trên Poster hoặc tiêu đề.`,
      ].join('\n'),
    });
  } else {
    const imgBuf = fs.readFileSync(absPath);
    parts.push({
      inlineData: {
        mimeType: item.mimeType || 'image/png',
        data: imgBuf.toString('base64'),
      },
    });
    parts.push({
      text: [
        'Bạn đang phân tích một HÌNH ẢNH CHỤP MÀN HÌNH TÍNH NĂNG của ứng dụng PE SMARTPLAN 2.0 dành cho Giáo viên Giáo dục Thể chất.',
        `Tiêu đề hiện tại: ${item.title}`,
        userNote ? `Ghi chú thêm của Quản trị viên: ${userNote}` : '',
        'Hãy đọc kỹ giao diện, nút chức năng, biểu mẫu trong ảnh và trả về JSON gồm: title, featureCategory (tong_quan | soan_giao_an | kho_anh_sgk | so_do_doi_hinh | hoc_lieu_ai | xuat_word | truyen_thong), summary, steps (2-4 bước thao tác tương ứng trên màn hình này, startSec=0, endSec=0, timeRange="Bước 1"...), fullVoiceoverScriptVi (đoạn giới thiệu ngắn ~50 từ đọc tự nhiên nếu dùng làm thuyết minh ảnh), suggestedFacebookPost (bài Facebook SONG NGỮ CỰC NGẮN 55–95 từ ưu tiên trải nghiệm, KHÔNG dài dòng: Tiếng Anh chính 2–3 dòng ngắn ở trên + cách dòng + 🇻🇳 Tiếng Việt 2–3 dòng ngắn ở dưới + 3–4 hashtag #PESmartPlan #PETeacher #PhysicalEducation #GDTC), suggestedHighlights (3 điểm nổi bật ngắn <= 54 ký tự).',
      ]
        .filter(Boolean)
        .join('\n'),
    });
  }

  const response = await aiClient.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction:
        'Bạn là Chuyên gia Đào tạo Sản phẩm EdTech & Đạo diễn Video Hướng dẫn cho PE SmartPlan 2.0 (trợ lý soạn Kế hoạch bài dạy Giáo dục Thể chất chuẩn GDPT 2018, CV 2345 Tiểu học và CV 5512 THCS/THPT). Luôn mô tả chính xác các thao tác thật nhìn thấy trên màn hình bằng tiếng Việt chuẩn mực, thân thiện, truyền cảm hứng.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          featureCategory: { type: Type.STRING },
          summary: { type: Type.STRING },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                timeRange: { type: Type.STRING },
                startSec: { type: Type.NUMBER },
                endSec: { type: Type.NUMBER },
                stepTitle: { type: Type.STRING },
                actionDetail: { type: Type.STRING },
                narrationVi: { type: Type.STRING },
              },
              required: ['timeRange', 'startSec', 'endSec', 'stepTitle', 'actionDetail', 'narrationVi'],
            },
          },
          fullVoiceoverScriptVi: { type: Type.STRING },
          suggestedFacebookPost: { type: Type.STRING },
          suggestedHighlights: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'title',
          'featureCategory',
          'summary',
          'steps',
          'fullVoiceoverScriptVi',
          'suggestedFacebookPost',
          'suggestedHighlights',
        ],
      },
    },
  });

  const rawText = (response.text || '').trim();
  if (!rawText) {
    throw new Error('AI không trả về dữ liệu phân tích. Vui lòng thử lại.');
  }
  const parsed = JSON.parse(rawText);

  const resolvedCat: TutorialFeatureCategory = VALID_CATEGORIES.includes(parsed.featureCategory)
    ? parsed.featureCategory
    : item.featureCategory;

  const cleanSteps: TutorialOperationStep[] = Array.isArray(parsed.steps)
    ? parsed.steps
        .map((s: any, i: number) => ({
          timeRange: String(s?.timeRange || `Bước ${i + 1}`).trim().slice(0, 32),
          startSec: Math.max(0, Number(s?.startSec) || 0),
          endSec: Math.max(0, Number(s?.endSec) || 0),
          stepTitle: String(s?.stepTitle || `Bước ${i + 1}`).trim().slice(0, 90),
          actionDetail: String(s?.actionDetail || '').trim().slice(0, 360),
          narrationVi: String(s?.narrationVi || '').trim().slice(0, 480),
        }))
        .filter((s: TutorialOperationStep) => s.stepTitle || s.actionDetail)
    : [];

  const updated = await updateTutorialMediaItem(rootDir, item.id, {
    title: String(parsed.title || item.title).trim().slice(0, 180),
    description: String(parsed.summary || item.description).trim().slice(0, 800),
    featureCategory: resolvedCat,
    durationSec: durationSec || item.durationSec,
    steps: cleanSteps,
    fullVoiceoverScriptVi: String(parsed.fullVoiceoverScriptVi || '').trim().slice(0, 4000),
    suggestedFacebookPost: String(parsed.suggestedFacebookPost || '').trim().slice(0, 4000),
    suggestedHighlights: Array.isArray(parsed.suggestedHighlights)
      ? parsed.suggestedHighlights.map((h: any) => String(h || '').trim().slice(0, 64)).filter(Boolean).slice(0, 3)
      : [],
    analyzedAt: Date.now(),
  });

  if (!updated) {
    throw new Error('Không thể cập nhật kết quả phân tích vào thư viện.');
  }
  return updated;
}

/**
 * Splits a long Vietnamese narration script into natural sentence-boundary chunks (~340 chars)
 * so gemini-3.8-flash-lite-tts produces crisp, natural speech with zero truncation.
 */
function splitVietnameseNarrationChunks(script: string, maxChars = 340): string[] {
  const cleaned = script
    .replace(/[*#_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?…])\s+/);
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if (!s.trim()) continue;
    if ((current ? `${current} ${s}` : s).length <= maxChars) {
      current = current ? `${current} ${s}` : s;
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxChars) {
        current = s;
      } else {
        const subParts = s.split(/(?<=[,;:])\s+/);
        let subCur = '';
        for (const sp of subParts) {
          if ((subCur ? `${subCur} ${sp}` : sp).length <= maxChars) {
            subCur = subCur ? `${subCur} ${sp}` : sp;
          } else {
            if (subCur) chunks.push(subCur);
            subCur = sp.slice(0, maxChars);
          }
        }
        current = subCur;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export async function dubTutorialVideoWithAudio(params: {
  rootDir: string;
  item: TutorialMediaLibraryItem;
  voiceoverScriptVi: string;
  steps?: TutorialOperationStep[];
  syncMode: 'synced_steps' | 'continuous';
  voiceGender: 'female' | 'male' | 'custom' | 'none';
  customAudioDataUrl?: string;
  bgmMood: PeBgmMood;
  customBgmDataUrl?: string;
  bgmVolume?: number; // 0.05 to 0.75
  keepOriginalAudio?: boolean;
  v1betaClient: GoogleGenAI | null;
  defaultClient: GoogleGenAI | null;
  onProgress: (pct: number, label: string) => void;
}): Promise<{
  item: TutorialMediaLibraryItem;
  dubbedVideoUrl: string;
  durationSec: number;
  sizeBytes: number;
  hasVoiceover: boolean;
  hasBgm: boolean;
}> {
  const {
    rootDir,
    item,
    voiceoverScriptVi,
    steps = [],
    syncMode,
    voiceGender,
    customAudioDataUrl,
    bgmMood,
    customBgmDataUrl,
    bgmVolume = 0.14,
    keepOriginalAudio = false,
    v1betaClient,
    defaultClient,
    onProgress,
  } = params;

  const srcVideoPath = resolveSafeTutorialMediaPath(rootDir, item.originalUrl);
  if (!srcVideoPath) {
    throw new Error('Không tìm thấy tệp video gốc trên máy chủ.');
  }

  const tmpDir = path.join(os.tmpdir(), `tut_dub_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    onProgress(8, 'Đang kiểm tra thông số video gốc...');
    const meta = await probeVideoMeta(srcVideoPath);
    const videoDuration = Math.max(2, meta.durationSec || item.durationSec || 30);

    let voiceTrackPath: string | null = null;
    let hasVoiceover = false;

    // 1. Prepare Voice Track (Custom uploaded audio OR Gemini 3.8 TTS Vietnamese narration)
    if (voiceGender === 'custom' && customAudioDataUrl) {
      onProgress(22, 'Đang giải mã tệp âm thanh thuyết minh bạn tải lên...');
      const marker = ';base64,';
      const idx = customAudioDataUrl.indexOf(marker);
      if (idx < 0) {
        throw new Error('Tệp âm thanh tải lên không hợp lệ.');
      }
      const b64 = customAudioDataUrl.slice(idx + marker.length).replace(/\s+/g, '');
      const rawAudioBuf = Buffer.from(b64, 'base64');
      const rawIn = path.join(tmpDir, 'custom_voice_in.bin');
      const wavOut = path.join(tmpDir, 'custom_voice.wav');
      fs.writeFileSync(rawIn, rawAudioBuf);
      await runExecFile('ffmpeg', ['-y', '-i', rawIn, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', wavOut], 60_000);
      voiceTrackPath = wavOut;
      hasVoiceover = true;
    } else if (voiceGender === 'female' || voiceGender === 'male') {
      if (!v1betaClient) {
        throw new Error('Chưa cấu hình GEMINI_API_KEY cho giọng đọc AI trên máy chủ.');
      }

      const validTimedSteps =
        syncMode === 'synced_steps'
          ? steps.filter((s) => (s.narrationVi || '').trim().length > 4)
          : [];

      if (validTimedSteps.length >= 2) {
        // Synthesize each step's narration and place cleanly at its exact timestamp without overlapping!
        const placedFiles: Array<{ path: string; startMs: number; durSec: number }> = [];
        let cursorSec = 0;

        for (let i = 0; i < validTimedSteps.length; i++) {
          const st = validTimedSteps[i];
          const pct = 15 + Math.round(((i + 1) / validTimedSteps.length) * 45);
          onProgress(pct, `Đang tạo giọng thuyết minh AI đoạn ${i + 1}/${validTimedSteps.length} (${st.timeRange})...`);

          const wavBuf = await synthesizePeTeacherVoiceWav(st.narrationVi, voiceGender, 'primary', v1betaClient);
          if (!wavBuf || wavBuf.byteLength < 100) continue;

          const rawSegPath = path.join(tmpDir, `step_${i}.wav`);
          fs.writeFileSync(rawSegPath, wavBuf);
          let segDur = await probeMediaDurationSec(rawSegPath, 5);

          // Ensure segment fits cleanly before next step (gentle 1.15x max speed-up if slightly long, never harsh)
          const nextStart = i < validTimedSteps.length - 1 ? validTimedSteps[i + 1].startSec : videoDuration;
          const desiredStart = Math.max(cursorSec + 0.2, st.startSec);
          const slotBudget = Math.max(2.5, nextStart - desiredStart - 0.15);
          let finalSegPath = rawSegPath;

          if (segDur > slotBudget && slotBudget > 2.5) {
            const tempo = Math.min(1.18, segDur / slotBudget);
            const spedPath = path.join(tmpDir, `step_${i}_fit.wav`);
            await runExecFile(
              'ffmpeg',
              ['-y', '-i', rawSegPath, '-filter:a', `atempo=${tempo.toFixed(3)}`, '-ar', '44100', '-ac', '2', spedPath],
              30_000
            );
            finalSegPath = spedPath;
            segDur = await probeMediaDurationSec(spedPath, segDur / tempo);
          }

          if (desiredStart < videoDuration - 0.4) {
            placedFiles.push({
              path: finalSegPath,
              startMs: Math.round(desiredStart * 1000),
              durSec: segDur,
            });
            cursorSec = desiredStart + segDur;
          }
        }

        if (placedFiles.length > 0) {
          onProgress(64, 'Đang đồng bộ các đoạn giọng đọc theo từng mốc thao tác...');
          const mergedVoicePath = path.join(tmpDir, 'voice_merged.wav');
          const ffArgs: string[] = ['-y'];
          const filterParts: string[] = [];
          const mixLabels: string[] = [];

          placedFiles.forEach((pf, idx) => {
            ffArgs.push('-i', pf.path);
            filterParts.push(
              `[${idx}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,adelay=${pf.startMs}|${pf.startMs}[v${idx}]`
            );
            mixLabels.push(`[v${idx}]`);
          });

          filterParts.push(
            `${mixLabels.join('')}amix=inputs=${placedFiles.length}:duration=longest:dropout_transition=0:normalize=0,apad=whole_dur=${videoDuration.toFixed(2)},atrim=0:${videoDuration.toFixed(2)}[vout]`
          );

          ffArgs.push('-filter_complex', filterParts.join(';'), '-map', '[vout]', '-ar', '44100', '-ac', '2', mergedVoicePath);
          await runExecFile('ffmpeg', ffArgs, 90_000);
          voiceTrackPath = mergedVoicePath;
          hasVoiceover = true;
        }
      } else {
        // Continuous narration mode: split into natural chunks, synthesize & concat with 0.35s breath gaps
        const chunks = splitVietnameseNarrationChunks(voiceoverScriptVi, 340);
        if (chunks.length === 0) {
          throw new Error('Vui lòng nhập lời thuyết minh tiếng Việt hoặc bấm "AI Phân Tích Video" trước khi lồng tiếng.');
        }

        const segPaths: string[] = [];
        const pausePath = path.join(tmpDir, 'pause.wav');
        await runExecFile(
          'ffmpeg',
          ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '0.35', '-c:a', 'pcm_s16le', pausePath],
          15_000
        );

        for (let i = 0; i < chunks.length; i++) {
          const pct = 15 + Math.round(((i + 1) / chunks.length) * 45);
          onProgress(pct, `Đang tổng hợp giọng đọc AI đoạn ${i + 1}/${chunks.length}...`);
          const wavBuf = await synthesizePeTeacherVoiceWav(chunks[i], voiceGender, 'primary', v1betaClient);
          if (!wavBuf || wavBuf.byteLength < 100) continue;
          const rawP = path.join(tmpDir, `chunk_${i}.wav`);
          const normP = path.join(tmpDir, `chunk_${i}_44k.wav`);
          fs.writeFileSync(rawP, wavBuf);
          await runExecFile('ffmpeg', ['-y', '-i', rawP, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', normP], 25_000);
          segPaths.push(normP);
          if (i < chunks.length - 1) segPaths.push(pausePath);
        }

        if (segPaths.length === 0) {
          throw new Error('Không tạo được giọng đọc AI lúc này. Vui lòng thử lại sau ít giây.');
        }

        onProgress(64, 'Đang ghép mượt mà luồng thuyết minh tiếng Việt...');
        const concatListPath = path.join(tmpDir, 'concat.txt');
        fs.writeFileSync(concatListPath, segPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
        const concatWav = path.join(tmpDir, 'voice_concat.wav');
        await runExecFile(
          'ffmpeg',
          ['-y', '-f', 'concat', '-safe', '0', '-i', concatListPath, '-c:a', 'pcm_s16le', concatWav],
          60_000
        );

        const spokenDur = await probeMediaDurationSec(concatWav, videoDuration);
        const fittedWav = path.join(tmpDir, 'voice_fitted.wav');
        if (spokenDur > videoDuration - 0.5) {
          const tempo = Math.min(1.22, spokenDur / Math.max(1.5, videoDuration - 0.5));
          await runExecFile(
            'ffmpeg',
            [
              '-y',
              '-i',
              concatWav,
              '-filter:a',
              `atempo=${tempo.toFixed(3)},apad=whole_dur=${videoDuration.toFixed(2)},atrim=0:${videoDuration.toFixed(2)}`,
              '-ar',
              '44100',
              '-ac',
              '2',
              fittedWav,
            ],
            60_000
          );
          voiceTrackPath = fittedWav;
        } else {
          await runExecFile(
            'ffmpeg',
            [
              '-y',
              '-i',
              concatWav,
              '-filter:a',
              `adelay=400|400,apad=whole_dur=${videoDuration.toFixed(2)},atrim=0:${videoDuration.toFixed(2)}`,
              '-ar',
              '44100',
              '-ac',
              '2',
              fittedWav,
            ],
            60_000
          );
          voiceTrackPath = fittedWav;
        }
        hasVoiceover = true;
      }
    }

    // 2. Prepare Optional Background Music Track (looped cleanly across videoDuration with fade-in/out)
    let bgmPath: string | null = null;
    let hasBgm = false;
    if (bgmMood === 'custom_file' && customBgmDataUrl) {
      onProgress(72, 'Đang xử lý file nhạc tải từ máy...');
      const customBgmWav = path.join(tmpDir, 'custom_bgm.wav');
      const ok = await normalizeCustomBgmAudioToWav({ data: customBgmDataUrl }, customBgmWav, tmpDir);
      if (ok) {
        bgmPath = customBgmWav;
        hasBgm = true;
      }
    } else if (
      bgmMood === 'featured_remix' ||
      bgmMood === 'upbeat_primary' ||
      bgmMood === 'energetic_sport'
    ) {
      onProgress(72, 'Đang chuẩn bị nhạc nền...');
      bgmPath = await getOrGeneratePeBgmFile(bgmMood, v1betaClient, videoDuration > 35);
      if (bgmPath && fs.existsSync(bgmPath)) {
        hasBgm = true;
      }
    }

    if (!hasVoiceover && !hasBgm) {
      throw new Error('Vui lòng chọn Giọng đọc AI, tải file âm thanh hoặc bật Nhạc nền trước khi xuất video.');
    }

    // 3. Master Final Facebook-Ready MP4 (copy video stream if already even-sized H.264, otherwise transcode cleanly!)
    onProgress(82, 'Đang ghép âm thanh & xuất Video MP4 chuẩn Facebook HD...');
    const storageDir = getTutorialStorageDir(rootDir);
    const outFileName = `dubbed_${item.id}_${Date.now()}.mp4`;
    const outFilePath = path.join(storageDir, outFileName);

    const ffArgs: string[] = ['-y', '-i', srcVideoPath];
    const filterChains: string[] = [];
    const mixInputs: string[] = [];
    let nextInputIdx = 1;

    if (keepOriginalAudio && meta.hasAudio) {
      filterChains.push(
        `[0:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,volume=0.22[orig_a]`
      );
      mixInputs.push('[orig_a]');
    }

    if (voiceTrackPath) {
      const vIdx = nextInputIdx++;
      ffArgs.push('-i', voiceTrackPath);
      filterChains.push(
        `[${vIdx}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,volume=1.18,alimiter=limit=0.95[voice_a]`
      );
      mixInputs.push('[voice_a]');
    }

    if (bgmPath) {
      const bIdx = nextInputIdx++;
      ffArgs.push('-stream_loop', '-1', '-i', bgmPath);
      const safeVol = Math.min(0.35, Math.max(0.05, Number(bgmVolume) || 0.14));
      const fadeOutStart = Math.max(0, videoDuration - 1.8).toFixed(2);
      filterChains.push(
        `[${bIdx}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,atrim=0:${videoDuration.toFixed(2)},afade=t=in:st=0:d=1.0,afade=t=out:st=${fadeOutStart}:d=1.6,volume=${hasVoiceover ? safeVol.toFixed(2) : '0.45'}[bgm_a]`
      );
      mixInputs.push('[bgm_a]');
    }

    if (mixInputs.length === 1) {
      filterChains.push(`${mixInputs[0]}anull[final_a]`);
    } else {
      filterChains.push(
        `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.96[final_a]`
      );
    }

    // Stream-copy H.264 video when input is already MP4/H.264 with even dimensions (super fast ~2s for a 2m28s video!)
    const canCopyVideo =
      srcVideoPath.toLowerCase().endsWith('.mp4') &&
      meta.width > 0 &&
      meta.height > 0 &&
      meta.width % 2 === 0 &&
      meta.height % 2 === 0;

    ffArgs.push(
      '-filter_complex',
      filterChains.join(';'),
      '-map',
      '0:v:0',
      '-map',
      '[final_a]'
    );

    if (canCopyVideo) {
      ffArgs.push('-c:v', 'copy');
    } else {
      ffArgs.push(
        '-vf',
        'scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '22',
        '-pix_fmt',
        'yuv420p'
      );
    }

    ffArgs.push(
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-ar',
      '44100',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      '-shortest',
      outFilePath
    );

    await runExecFile('ffmpeg', ffArgs, 240_000);

    if (!fs.existsSync(outFilePath) || fs.statSync(outFilePath).size < 2000) {
      throw new Error('Xuất video lồng tiếng thất bại. Vui lòng thử lại.');
    }

    // Remove previous dubbed file for this item to save disk space
    if (item.dubbedVideoUrl && item.dubbedVideoUrl.startsWith('/assets/tutorial_library/')) {
      const oldAbs = resolveSafeTutorialMediaPath(rootDir, item.dubbedVideoUrl);
      if (oldAbs && oldAbs !== outFilePath) {
        fs.promises.unlink(oldAbs).catch(() => {});
      }
    }

    const outStat = fs.statSync(outFilePath);
    const finalDur = await probeMediaDurationSec(outFilePath, videoDuration);
    const dubbedVideoUrl = `/assets/tutorial_library/${outFileName}`;

    onProgress(96, 'Đang lưu video đã lồng tiếng vào Thư viện PE SmartPlan...');
    const updatedItem = await updateTutorialMediaItem(rootDir, item.id, {
      dubbedVideoUrl,
      hasVoiceover,
      hasBgm,
      voiceGender: voiceGender === 'none' ? undefined : voiceGender,
      bgmMood,
      fullVoiceoverScriptVi: voiceoverScriptVi || item.fullVoiceoverScriptVi,
      steps: steps.length > 0 ? steps : item.steps,
      dubbedAt: Date.now(),
    });

    if (!updatedItem) {
      throw new Error('Không cập nhật được thông tin video vào thư viện.');
    }

    onProgress(100, 'Đã hoàn tất ghép âm thanh & lưu Video hướng dẫn!');
    return {
      item: updatedItem,
      dubbedVideoUrl,
      durationSec: Number(finalDur.toFixed(1)),
      sizeBytes: outStat.size,
      hasVoiceover,
      hasBgm,
    };
  } finally {
    fs.rm(tmpDir, { recursive: true, force: true }, () => {});
  }
}
