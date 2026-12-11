import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bookmark,
  Camera,
  CheckCircle2,
  CircleDot,
  Download,
  Film,
  Flag,
  Layers,
  Loader2,
  Monitor,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import {
  RenderedTacticalVideo,
  SAVED_TACTICAL_REFERENCE_VIDEOS,
  TACTICAL_MOTION_PRESETS,
  TacticalAspectRatio,
  TacticalFieldSurface,
  TacticalMarkerKind,
  TacticalMotionDiagramSpec,
  TacticalPropKind,
  deleteCustomMotionDiagram,
  getCanvasResolution,
  getPitchRect,
  loadSavedCustomMotionDiagrams,
  renderTacticalMotionFrame,
  renderTacticalMotionVideoBlob,
  saveCustomMotionDiagram,
} from '../utils/tacticalMotionDiagramEngine';
import {
  TeacherVoiceInputControl,
  type TeacherCustomAudioClip,
} from './TeacherVoiceInputControl';

interface TacticalMotionDiagramStudioProps {
  onSaveSnapshotToLibrary?: (dataUrl: string, title: string) => void;
  showToast?: (msg: string) => void;
}

type InspectorTab = 'presets' | 'elements' | 'export';

const SURFACE_OPTIONS: Array<{ id: TacticalFieldSurface; label: string; swatch: string }> = [
  { id: 'turf_pro', label: 'Sân cỏ kẻ sọc Pro', swatch: 'bg-emerald-700' },
  { id: 'schoolyard', label: 'Sân trường GDTC', swatch: 'bg-sky-800' },
  { id: 'wood_court', label: 'Nhà thi đấu gỗ', swatch: 'bg-amber-700' },
  { id: 'track_pro', label: 'Đường chạy điền kinh', swatch: 'bg-rose-800' },
];

const PROP_OPTIONS: Array<{ id: TacticalPropKind; label: string }> = [
  { id: 'soccer_ball', label: 'Bóng đá' },
  { id: 'basketball', label: 'Bóng rổ' },
  { id: 'baton_blue', label: 'Gậy xanh' },
  { id: 'baton_orange', label: 'Gậy cam' },
  { id: 'none', label: 'Không dụng cụ' },
];

function cloneSpec(s: TacticalMotionDiagramSpec): TacticalMotionDiagramSpec {
  return JSON.parse(JSON.stringify(s));
}

export const TacticalMotionDiagramStudio: React.FC<TacticalMotionDiagramStudioProps> = ({
  onSaveSnapshotToLibrary,
  showToast,
}) => {
  const [spec, setSpec] = useState<TacticalMotionDiagramSpec>(() =>
    cloneSpec(TACTICAL_MOTION_PRESETS[0])
  );
  const [savedCustoms, setSavedCustoms] = useState<TacticalMotionDiagramSpec[]>(() =>
    loadSavedCustomMotionDiagrams()
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('presets');
  const [showRefVideo, setShowRefVideo] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  // Interactive Canvas Editing
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [draggingMarkerId, setDraggingMarkerId] = useState<string | null>(null);
  const [placeMode, setPlaceMode] = useState<TacticalMarkerKind | null>(null);

  // Export & Audio
  const [audioMode, setAudioMode] = useState<'pulse' | 'custom' | 'none'>('pulse');
  const [customAudio, setCustomAudio] = useState<TeacherCustomAudioClip | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportedVideo, setExportedVideo] = useState<RenderedTacticalVideo | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const elapsedRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);

  // Cleanup objectUrl on unmount / replace
  useEffect(() => {
    return () => {
      if (exportedVideo?.objectUrl) {
        URL.revokeObjectURL(exportedVideo.objectUrl);
      }
    };
  }, [exportedVideo]);

  // Real-time Animation Loop
  useEffect(() => {
    let rafId = 0;
    lastFrameRef.current = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      if (isPlaying) {
        elapsedRef.current = (elapsedRef.current + dt * playbackSpeed) % Math.max(6, spec.durationSec);
        if (Math.floor(elapsedRef.current * 4) !== Math.floor(elapsedSec * 4)) {
          setElapsedSec(elapsedRef.current);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderTacticalMotionFrame(ctx, spec, elapsedRef.current, { selectedMarkerId });
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [spec, isPlaying, playbackSpeed, selectedMarkerId, elapsedSec]);

  const previewSize = getCanvasResolution(spec.aspectRatio, true);

  const clientToNormalizedPitch = (clientX: number, clientY: number): { nx: number; ny: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (clientX - rect.left) * scaleX;
    const cy = (clientY - rect.top) * scaleY;
    const pitch = getPitchRect(canvas.width, canvas.height, spec.aspectRatio);
    const nx = Math.max(4, Math.min(96, ((cx - pitch.x) / pitch.w) * 100));
    const ny = Math.max(4, Math.min(96, ((cy - pitch.y) / pitch.h) * 100));
    return { nx: Number(nx.toFixed(1)), ny: Number(ny.toFixed(1)) };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = clientToNormalizedPitch(e.clientX, e.clientY);
    if (!pt) return;

    if (placeMode) {
      const nextIdx =
        spec.markers.filter((m) => m.kind === 'station').length + 1;
      const newMarker = {
        id: `mk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: placeMode,
        x: pt.nx,
        y: pt.ny,
        label: placeMode === 'station' ? String(nextIdx) : placeMode === 'line_label' ? 'XP' : undefined,
        orientation: 'h' as const,
      };
      setSpec((prev) => ({ ...prev, markers: [...prev.markers, newMarker] }));
      setSelectedMarkerId(newMarker.id);
      setPlaceMode(null);
      showToast?.('Đã thêm điểm mới trên sân! Bạn có thể kéo thả để chỉnh vị trí.');
      return;
    }

    // Hit-test existing markers
    let closestId: string | null = null;
    let minDist = 6.5;
    for (const mk of spec.markers) {
      const d = Math.hypot(mk.x - pt.nx, mk.y - pt.ny);
      if (d < minDist) {
        minDist = d;
        closestId = mk.id;
      }
    }
    setSelectedMarkerId(closestId);
    if (closestId) {
      setDraggingMarkerId(closestId);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingMarkerId) return;
    const pt = clientToNormalizedPitch(e.clientX, e.clientY);
    if (!pt) return;
    setSpec((prev) => ({
      ...prev,
      markers: prev.markers.map((m) =>
        m.id === draggingMarkerId ? { ...m, x: pt.nx, y: pt.ny } : m
      ),
    }));
  };

  const handleCanvasPointerUp = () => {
    setDraggingMarkerId(null);
  };

  const handleLoadPreset = (preset: TacticalMotionDiagramSpec) => {
    setSpec(cloneSpec(preset));
    elapsedRef.current = 0;
    setElapsedSec(0);
    setSelectedMarkerId(null);
    setPlaceMode(null);
    showToast?.(`Đã nạp mẫu "${preset.name}"!`);
  };

  const handleSaveCustom = () => {
    const customId = spec.isCustom ? spec.id : `custom_motion_${Date.now()}`;
    const updated = saveCustomMotionDiagram({
      ...spec,
      id: customId,
      name: spec.title || 'Sơ đồ chuyển động tự thiết kế',
    });
    setSavedCustoms(updated);
    setSpec((prev) => ({ ...prev, id: customId, isCustom: true }));
    showToast?.('Đã lưu sơ đồ chuyển động vào kho mẫu của thầy cô!');
  };

  const handleExportVideo = async () => {
    setIsExporting(true);
    setExportProgress(1);
    try {
      const extractedBase64 = customAudio?.dataUrl
        ? customAudio.dataUrl.includes(',')
          ? customAudio.dataUrl.split(',')[1]
          : customAudio.dataUrl
        : undefined;
      const result = await renderTacticalMotionVideoBlob(spec, {
        audioMode: audioMode === 'custom' && !extractedBase64 ? 'pulse' : audioMode,
        customAudioBase64: extractedBase64,
        customAudioMimeType: customAudio?.mimeType,
        onProgress: (p) => setExportProgress(p),
      });
      setExportedVideo((prev) => {
        if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
        return result;
      });
      showToast?.(
        `Xuất thành công Video Sơ Đồ Chuyển Động HD (${spec.aspectRatio} · ${result.durationSec}s)!`
      );
    } catch (err: any) {
      showToast?.(`Lỗi xuất video: ${String(err?.message || 'Vui lòng thử lại')}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadExportedVideo = () => {
    if (!exportedVideo) return;
    const safeName = (spec.title || 'So_do_chuyen_dong_PE_SmartPlan')
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 60);
    const a = document.createElement('a');
    a.href = exportedVideo.objectUrl;
    a.download = `${safeName}_PE_SmartPlan.${exportedVideo.extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSavePngSnapshot = () => {
    const { width, height } = getCanvasResolution(spec.aspectRatio, false);
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    renderTacticalMotionFrame(ctx, spec, elapsedRef.current);
    const dataUrl = off.toDataURL('image/png');
    if (onSaveSnapshotToLibrary) {
      onSaveSnapshotToLibrary(dataUrl, spec.title || 'Sơ đồ chuyển động Pro');
      showToast?.('Đã lưu ảnh sơ đồ độ nét cao vào Kho Học Liệu GDTC!');
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `So_do_chuyen_dong_HD.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const selectedMarker = spec.markers.find((m) => m.id === selectedMarkerId) || null;
  const refVideo = SAVED_TACTICAL_REFERENCE_VIDEOS[0];

  return (
    <div className="h-full flex flex-col lg:flex-row bg-slate-950 text-slate-100 overflow-hidden">
      {/* LEFT / CENTER: Broadcast Stage + Saved Reference Video */}
      <div className="flex-1 min-w-0 flex flex-col overflow-y-auto p-3 sm:p-4 gap-3 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.14),_transparent_55%)]">
        {/* Top Stage Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border border-emerald-500/25 rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center text-white shrink-0 shadow-sm">
              <Activity className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-white truncate">
                Studio Video Sơ Đồ Chuyển Động Pro (Broadcast HUD)
              </h3>
              <p className="text-[11px] text-emerald-300/90 truncate">
                Kéo thả trực tiếp trạm/chóp trên sân · Chuyển động mượt 30fps · Xuất video 1080p không tốn hạn mức AI
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowRefVideo((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border inline-flex items-center gap-1.5 cursor-pointer transition ${
                showRefVideo
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 text-amber-400" />
              <span>{showRefVideo ? 'Ẩn Video Mẫu Đã Lưu' : 'Xem Video Mẫu Đã Lưu'}</span>
            </button>

            <div className="inline-flex rounded-xl bg-slate-800 p-0.5 border border-slate-700">
              <button
                type="button"
                onClick={() => setSpec((prev) => ({ ...prev, aspectRatio: '9:16' }))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                  spec.aspectRatio === '9:16'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>9:16</span>
              </button>
              <button
                type="button"
                onClick={() => setSpec((prev) => ({ ...prev, aspectRatio: '16:9' }))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                  spec.aspectRatio === '16:9'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>16:9</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveCustom}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>Lưu mẫu</span>
            </button>
          </div>
        </div>

        {/* Main Stage Area: Side-by-side Live Canvas + Saved Reference Video */}
        <div className="flex-1 flex flex-col xl:flex-row items-center xl:items-start justify-center gap-4 min-h-0">
          {/* Interactive Live Canvas */}
          <div className="flex flex-col items-center gap-2.5 w-full xl:w-auto">
            {placeMode && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-2 shadow-md">
                <span>Nhấp vào vị trí bất kỳ trên sân để đặt đối tượng mới</span>
                <button
                  type="button"
                  onClick={() => setPlaceMode(null)}
                  className="px-2 py-0.5 rounded bg-slate-950/20 hover:bg-slate-950/30 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            )}

            <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500/35 shadow-2xl bg-black">
              <canvas
                ref={canvasRef}
                width={previewSize.width}
                height={previewSize.height}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerLeave={handleCanvasPointerUp}
                className={`block select-none touch-none ${
                  placeMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
                } ${
                  spec.aspectRatio === '9:16'
                    ? 'max-h-[62vh] w-auto aspect-[9/16]'
                    : 'w-full max-w-[740px] h-auto aspect-[16/9]'
                }`}
              />
            </div>

            {/* Playback Transport Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2 w-full max-w-[540px]">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Chạy mô phỏng'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  elapsedRef.current = 0;
                  setElapsedSec(0);
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                title="Đưa đồng hồ về 0:00"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-300">
                {[0.5, 1, 1.5].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      playbackSpeed === spd
                        ? 'bg-sky-500 text-slate-950 font-black'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <span className="text-xs font-mono font-bold text-emerald-400 ml-auto tabular-nums">
                {elapsedSec.toFixed(1)}s / {spec.durationSec}s
              </span>

              <button
                type="button"
                onClick={handleSavePngSnapshot}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Chụp ảnh sơ đồ sắc nét 1080p lưu vào Kho Học Liệu"
              >
                <Camera className="w-3.5 h-3.5 text-sky-400" />
                <span>Lưu ảnh HD</span>
              </button>
            </div>
          </div>

          {/* Saved Pro Reference Video Panel */}
          {showRefVideo && refVideo && (
            <div className="w-full max-w-[300px] rounded-2xl border border-amber-400/35 bg-slate-900/95 p-3 space-y-2.5 shrink-0 shadow-xl">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-black">
                    <CheckCircle2 className="w-3 h-3" />
                    {refVideo.savedAtLabel}
                  </span>
                  <h4 className="text-xs font-extrabold text-white leading-snug">
                    {refVideo.title}
                  </h4>
                </div>
              </div>

              <div className="rounded-xl overflow-hidden border border-slate-700 bg-black aspect-[9/16] max-h-[340px] mx-auto">
                <video
                  src={refVideo.videoUrl}
                  controls
                  loop
                  playsInline
                  className="w-full h-full object-contain"
                />
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">{refVideo.subtitle}</p>

              <div className="flex flex-wrap gap-1">
                {refVideo.tags.map((t) => (
                  <span
                    key={t}
                    className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 text-[10px] font-bold border border-slate-700"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleLoadPreset(TACTICAL_MOTION_PRESETS[0])}
                  className="flex-1 py-1.5 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer transition"
                >
                  Nạp mẫu chuẩn 1:1
                </button>
                <a
                  href={refVideo.videoUrl}
                  download="Video_Mau_So_Do_Chuyen_Dong_Pro.mp4"
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                  title="Tải video mẫu gốc về máy"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT SIDEBAR: Inspector Controls (Presets / Field Editor / Export Video) */}
      <div className="w-full lg:w-[390px] xl:w-[420px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/95 flex flex-col overflow-hidden">
        {/* Inspector Tabs */}
        <div className="p-2.5 border-b border-slate-800 grid grid-cols-3 gap-1.5 bg-slate-950/60">
          {[
            { id: 'presets' as const, label: 'Mẫu & HUD', icon: Sparkles },
            { id: 'elements' as const, label: 'Sân & VĐV', icon: Sliders },
            { id: 'export' as const, label: 'Xuất Video', icon: Film },
          ].map((t) => {
            const Icon = t.icon;
            const active = inspectorTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setInspectorTab(t.id)}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-xs'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Inspector Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {/* TAB 1: PRESETS & BROADCAST HUD */}
          {inspectorTab === 'presets' && (
            <>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-wide text-emerald-400">
                  5 Mẫu Sơ Đồ Chuyển Động Chuyên Nghiệp
                </label>
                <div className="space-y-1.5">
                  {TACTICAL_MOTION_PRESETS.map((preset) => {
                    const active = spec.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleLoadPreset(preset)}
                        className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold leading-snug">{preset.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/70 text-[10px] font-bold text-emerald-300 shrink-0">
                            {preset.aspectRatio}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">{preset.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {savedCustoms.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="text-[11px] font-black uppercase tracking-wide text-amber-400">
                    Sơ Đồ Đã Lưu Của Thầy Cô ({savedCustoms.length})
                  </label>
                  <div className="space-y-1.5">
                    {savedCustoms.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-1.5 bg-slate-800/70 border border-slate-700 rounded-xl px-2.5 py-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleLoadPreset(item)}
                          className="flex-1 text-left text-xs font-bold text-slate-100 truncate cursor-pointer hover:text-emerald-300"
                        >
                          {item.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSavedCustoms(deleteCustomMotionDiagram(item.id))}
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Xóa mẫu đã lưu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Field Surface Selector */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="text-[11px] font-black uppercase tracking-wide text-slate-300">
                  Mặt Sân & Phong Cách Hiển Thị
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {SURFACE_OPTIONS.map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setSpec((prev) => ({ ...prev, surface: sf.id }))}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                        spec.surface === sf.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full shrink-0 border border-white/40 ${sf.swatch}`} />
                      <span className="truncate">{sf.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Title / Subtitle / Intensity HUD */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800">
                <label className="text-[11px] font-black uppercase tracking-wide text-slate-300">
                  Thanh Thông Số Đầu Video (Broadcast HUD)
                </label>
                <input
                  type="text"
                  value={spec.title}
                  onChange={(e) => setSpec((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Tên bài tập / sơ đồ..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                />
                <input
                  type="text"
                  value={spec.subtitle}
                  onChange={(e) => setSpec((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Mục tiêu: Sức bền · Tốc độ · Kỹ thuật..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-emerald-200 focus:outline-none focus:border-emerald-400"
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Cường độ nhịp tim (%{spec.intensityPct})
                    </span>
                    <input
                      type="range"
                      min={60}
                      max={98}
                      value={spec.intensityPct}
                      onChange={(e) =>
                        setSpec((prev) => ({ ...prev, intensityPct: Number(e.target.value) }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Vùng cường độ (1–5)
                    </span>
                    <div className="flex gap-1">
                      {([1, 2, 3, 4, 5] as const).map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => setSpec((prev) => ({ ...prev, intensityZone: z }))}
                          className={`flex-1 py-1 rounded-lg text-xs font-black cursor-pointer ${
                            spec.intensityZone === z
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {z}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom 4 Coaching Metric Cards */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="text-[11px] font-black uppercase tracking-wide text-slate-300">
                  4 Thẻ Định Lượng Vận Động (Chân Video)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {spec.metrics.map((m, idx) => (
                    <div
                      key={m.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-2 space-y-1"
                    >
                      <input
                        type="text"
                        value={m.value}
                        onChange={(e) => {
                          const next = [...spec.metrics] as TacticalMotionDiagramSpec['metrics'];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setSpec((prev) => ({ ...prev, metrics: next }));
                        }}
                        className="w-full bg-transparent text-xs font-black text-white focus:outline-none border-b border-slate-800 pb-0.5"
                      />
                      <input
                        type="text"
                        value={m.label}
                        onChange={(e) => {
                          const next = [...spec.metrics] as TacticalMotionDiagramSpec['metrics'];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setSpec((prev) => ({ ...prev, metrics: next }));
                        }}
                        className="w-full bg-transparent text-[10px] font-bold text-slate-400 uppercase focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: FIELD ELEMENTS, MARKERS & ACTORS */}
          {inspectorTab === 'elements' && (
            <>
              {/* Quick Add Markers */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-wide text-emerald-400">
                  Thêm Dụng Cụ & Trạm Trên Sân (Nhấp Sân Để Đặt)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { kind: 'station' as const, label: '+ Trạm đánh số', icon: CircleDot },
                    { kind: 'cone' as const, label: '+ Chóp nón cam', icon: Layers },
                    { kind: 'gate' as const, label: '+ Rào / Cổng', icon: Ruler },
                    { kind: 'line_label' as const, label: '+ Nhãn XP / CB', icon: Flag },
                  ].map((btn) => {
                    const Icon = btn.icon;
                    const active = placeMode === btn.kind;
                    return (
                      <button
                        key={btn.kind}
                        type="button"
                        onClick={() => setPlaceMode(active ? null : btn.kind)}
                        className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                          active
                            ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                            : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Marker Inspector */}
              {selectedMarker && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-300">
                      Đang chọn đối tượng ({selectedMarker.kind})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSpec((prev) => ({
                          ...prev,
                          markers: prev.markers.filter((m) => m.id !== selectedMarker.id),
                        }));
                        setSelectedMarkerId(null);
                      }}
                      className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Xóa
                    </button>
                  </div>
                  {(selectedMarker.kind === 'station' || selectedMarker.kind === 'line_label') && (
                    <input
                      type="text"
                      value={selectedMarker.label || ''}
                      onChange={(e) =>
                        setSpec((prev) => ({
                          ...prev,
                          markers: prev.markers.map((m) =>
                            m.id === selectedMarker.id ? { ...m, label: e.target.value } : m
                          ),
                        }))
                      }
                      placeholder="Nhãn trạm (1, 2, XP...)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                    />
                  )}
                </div>
              )}

              {/* Animated Actors / Students */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black uppercase tracking-wide text-sky-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Học Sinh / VĐV Chuyển Động ({spec.actors.length})</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const route = spec.routes[0];
                      if (!route) return;
                      const num = spec.actors.length + 1;
                      setSpec((prev) => ({
                        ...prev,
                        actors: [
                          ...prev.actors,
                          {
                            id: `actor_${Date.now()}`,
                            label: String(num),
                            routeId: route.id,
                            color: '#0284c7',
                            phaseOffset: Number(((num * 0.17) % 1).toFixed(2)),
                            speedCyclesPerMin: prev.actors[0]?.speedCyclesPerMin || 3.2,
                            prop: prev.actors[0]?.prop || 'soccer_ball',
                            showTrail: true,
                          },
                        ],
                      }));
                    }}
                    className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Thêm HS
                  </button>
                </div>

                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {spec.actors.map((actor) => (
                    <div
                      key={actor.id}
                      className="rounded-xl bg-slate-950/90 border border-slate-800 p-2.5 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={actor.color}
                          onChange={(e) =>
                            setSpec((prev) => ({
                              ...prev,
                              actors: prev.actors.map((a) =>
                                a.id === actor.id ? { ...a, color: e.target.value } : a
                              ),
                            }))
                          }
                          className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                        />
                        <input
                          type="text"
                          value={actor.label}
                          onChange={(e) =>
                            setSpec((prev) => ({
                              ...prev,
                              actors: prev.actors.map((a) =>
                                a.id === actor.id ? { ...a, label: e.target.value.slice(0, 3) } : a
                              ),
                            }))
                          }
                          className="w-12 px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-black text-center text-white"
                        />
                        <select
                          value={actor.prop}
                          onChange={(e) =>
                            setSpec((prev) => ({
                              ...prev,
                              actors: prev.actors.map((a) =>
                                a.id === actor.id
                                  ? { ...a, prop: e.target.value as TacticalPropKind }
                                  : a
                              ),
                            }))
                          }
                          className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200"
                        >
                          {PROP_OPTIONS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setSpec((prev) => ({
                              ...prev,
                              actors: prev.actors.filter((a) => a.id !== actor.id),
                            }))
                          }
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Xóa VĐV này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span>Tốc độ:</span>
                        <input
                          type="range"
                          min={1}
                          max={10}
                          step={0.2}
                          value={actor.speedCyclesPerMin}
                          onChange={(e) =>
                            setSpec((prev) => ({
                              ...prev,
                              actors: prev.actors.map((a) =>
                                a.id === actor.id
                                  ? { ...a, speedCyclesPerMin: Number(e.target.value) }
                                  : a
                              ),
                            }))
                          }
                          className="flex-1 accent-sky-400"
                        />
                        <span className="font-mono text-sky-300 w-10 text-right">
                          {actor.speedCyclesPerMin.toFixed(1)}v/p
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Distance Measurements Editor */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="text-[11px] font-black uppercase tracking-wide text-slate-300">
                  Nhãn Cự Ly Sân Bãi ({spec.measurements.length})
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {spec.measurements.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1"
                    >
                      <Ruler className="w-3 h-3 text-emerald-400 shrink-0" />
                      <input
                        type="text"
                        value={m.label}
                        onChange={(e) =>
                          setSpec((prev) => ({
                            ...prev,
                            measurements: prev.measurements.map((x) =>
                              x.id === m.id ? { ...x, label: e.target.value } : x
                            ),
                          }))
                        }
                        className="w-full bg-transparent text-xs font-bold text-white focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* TAB 3: AUDIO & HD VIDEO EXPORT */}
          {inspectorTab === 'export' && (
            <>
              <div className="space-y-2.5">
                <label className="text-[11px] font-black uppercase tracking-wide text-emerald-400">
                  Thời Lượng Video Xuất (Full HD 1080p · 30fps)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[10, 15, 20, 30].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSpec((prev) => ({ ...prev, durationSec: sec }))}
                      className={`py-2 rounded-xl border text-xs font-black cursor-pointer transition ${
                        spec.durationSec === sec
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {sec} giây
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-800">
                <label className="text-[11px] font-black uppercase tracking-wide text-sky-400 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Âm Thanh Lồng Vào Video Sơ Đồ</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'pulse' as const, label: 'Nhịp thể thao' },
                    { id: 'custom' as const, label: 'Giọng GV / Nhạc' },
                    { id: 'none' as const, label: 'Tắt tiếng' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAudioMode(opt.id)}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-extrabold cursor-pointer ${
                        audioMode === opt.id
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {audioMode === 'custom' && (
                  <div className="rounded-xl bg-white p-2 text-slate-900">
                    <TeacherVoiceInputControl
                      value={customAudio}
                      onChange={setCustomAudio}
                      compact
                      label="Thu âm giọng thầy cô hô khẩu lệnh / tải nhạc nền"
                    />
                  </div>
                )}
              </div>

              {/* Big Export Button */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportVideo}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 hover:from-emerald-400 hover:to-sky-400 text-slate-950 font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang quay video HD ({exportProgress}%)...</span>
                    </>
                  ) : (
                    <>
                      <Video className="w-4 h-4" />
                      <span>
                        Xuất Video Sơ Đồ HD ({spec.aspectRatio} · {spec.durationSec}s)
                      </span>
                    </>
                  )}
                </button>

                {isExporting && (
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-150"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                )}

                {exportedVideo && (
                  <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-extrabold text-emerald-300">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Video đã xuất xong ({exportedVideo.durationSec}s · .{exportedVideo.extension})
                      </span>
                    </div>
                    <video
                      src={exportedVideo.objectUrl}
                      controls
                      loop
                      className="w-full max-h-[260px] rounded-xl bg-black border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={handleDownloadExportedVideo}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Tải Video Sơ Đồ Về Máy (.{exportedVideo.extension})</span>
                    </button>
                  </div>
                )}

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Mẹo: Video sơ đồ chuyển động được dựng trực tiếp bằng đồ họa HD ngay trên máy nên <strong>siêu sắc nét, hoàn toàn miễn phí và không tiêu tốn hạn mức tạo video AI</strong>. Thầy cô có thể chèn trực tiếp vào PowerPoint hoặc đăng Facebook/Reels!
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
