import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Zap,
  X,
  Save,
  Play,
  Square,
  Loader2,
  CheckCircle2,
  BookOpen,
  Layers,
  ScanSearch,
  AlertCircle,
  Pin,
  Trash2,
  Star,
  ZoomIn,
  ChevronDown,
  ChevronUp,
  Filter
} from 'lucide-react';
import { SgkGradeLevel, SubFolderType } from '../types/gdtc';
import { SgkLessonFolder } from '../data/sgkCurriculumTree';
import {
  AutoDetectedFigureCandidate,
  AutoDetectEngineMode
} from '../utils/sgkAutoFigureExtractor';

const SUBFOLDER_LABELS: Record<SubFolderType, string> = {
  khoiDong: '1. Khởi động chung',
  troChoiKhoiDong: '2. Trò chơi khởi động',
  kyThuat: '3. Kỹ thuật động tác',
  luyenTap: '4. Luyện tập',
  troChoi: '5. Trò chơi vận động',
  vanDung: '6. Vận dụng & Câu hỏi',
};

export interface BatchScanConfig {
  startPage: number;
  endPage: number;
  engine: AutoDetectEngineMode;
  autoTrim: boolean;
  pinToRegistry: boolean;
}

interface SgkAutoExtractModalProps {
  mode: 'closed' | 'review' | 'batch';
  onClose: () => void;
  grade: SgkGradeLevel;
  currentPage: number;
  totalPages: number;
  activeLesson: SgkLessonFolder | null;
  gradeLessons: SgkLessonFolder[];
  topicRange: { title: string; startPage: number; endPage: number; lessonCount: number } | null;

  // Single-page review props
  isScanningPage: boolean;
  pageCandidates: AutoDetectedFigureCandidate[];
  pageScanEngine: 'ai' | 'local';
  pageScanWarning?: string;
  onUpdateCandidate: (id: string, patch: Partial<AutoDetectedFigureCandidate>) => void;
  onDeleteCandidate: (id: string) => void;
  onToggleAllCandidates: (checked: boolean) => void;
  onRescanCurrentPage: (engine: AutoDetectEngineMode) => void;
  onSaveReviewedCandidates: (pinToRegistry: boolean) => void;

  // Batch scan + staging curation props
  isBatchScanning: boolean;
  batchPercent: number;
  batchStatus: string;
  batchCandidates: AutoDetectedFigureCandidate[];
  batchSavedCount: number;
  onStartBatchScan: (config: BatchScanConfig) => void;
  onStopBatchScan: () => void;
  onUpdateBatchCandidate: (id: string, patch: Partial<AutoDetectedFigureCandidate>) => void;
  onDeleteBatchCandidate: (id: string) => void;
  onDeleteUnselectedBatchCandidates: () => void;
  onToggleAllBatchCandidates: (checked: boolean) => void;
  onCommitBatchCandidates: (pinToRegistry: boolean) => void;
  onNavigateToGallery: () => void;
}

export const SgkAutoExtractModal: React.FC<SgkAutoExtractModalProps> = ({
  mode,
  onClose,
  grade,
  currentPage,
  totalPages,
  activeLesson,
  gradeLessons,
  topicRange,
  isScanningPage,
  pageCandidates,
  pageScanEngine,
  pageScanWarning,
  onUpdateCandidate,
  onDeleteCandidate,
  onToggleAllCandidates,
  onRescanCurrentPage,
  onSaveReviewedCandidates,
  isBatchScanning,
  batchPercent,
  batchStatus,
  batchCandidates,
  batchSavedCount,
  onStartBatchScan,
  onStopBatchScan,
  onUpdateBatchCandidate,
  onDeleteBatchCandidate,
  onDeleteUnselectedBatchCandidates,
  onToggleAllBatchCandidates,
  onCommitBatchCandidates,
  onNavigateToGallery,
}) => {
  const [pinReviewToRegistry, setPinReviewToRegistry] = useState<boolean>(true);
  const [batchScope, setBatchScope] = useState<'lesson' | 'topic' | 'custom'>('lesson');
  const [customStart, setCustomStart] = useState<number>(activeLesson?.startPage || currentPage);
  const [customEnd, setCustomEnd] = useState<number>(activeLesson?.endPage || Math.min(totalPages, currentPage + 4));
  const [batchEngine, setBatchEngine] = useState<AutoDetectEngineMode>('ai');
  const [batchAutoTrim, setBatchAutoTrim] = useState<boolean>(true);
  const [batchPinRegistry, setBatchPinRegistry] = useState<boolean>(true);
  const [showBatchSetup, setShowBatchSetup] = useState<boolean>(true);
  const [batchFilter, setBatchFilter] = useState<'all' | 'selected' | 'best'>('all');
  const [batchPageFilter, setBatchPageFilter] = useState<number | 'all'>('all');
  const [zoomedCandidate, setZoomedCandidate] = useState<AutoDetectedFigureCandidate | null>(null);

  useEffect(() => {
    if (mode === 'batch' && !isBatchScanning) {
      if (activeLesson) {
        setBatchScope('lesson');
        setCustomStart(activeLesson.startPage);
        setCustomEnd(Math.min(totalPages, activeLesson.endPage));
      } else {
        setBatchScope('custom');
        setCustomStart(currentPage);
        setCustomEnd(Math.min(totalPages, currentPage + 5));
      }
      if (batchCandidates.length === 0) {
        setShowBatchSetup(true);
      }
    }
  }, [mode, activeLesson?.id, currentPage, totalPages]);

  // Auto-collapse setup panel when batch scan completes with results so teacher has full space to curate!
  useEffect(() => {
    if (mode === 'batch' && !isBatchScanning && batchCandidates.length > 0 && batchPercent >= 100) {
      setShowBatchSetup(false);
    }
  }, [mode, isBatchScanning, batchCandidates.length, batchPercent]);

  const batchUniquePages = useMemo(() => {
    const pages = Array.from(new Set(batchCandidates.map((c) => c.pageNum)));
    pages.sort((a, b) => a - b);
    return pages;
  }, [batchCandidates]);

  const filteredBatchCandidates = useMemo(() => {
    return batchCandidates.filter((c) => {
      if (batchFilter === 'selected' && !c.selected) return false;
      if (batchFilter === 'best' && !c.isBest) return false;
      if (batchPageFilter !== 'all' && c.pageNum !== batchPageFilter) return false;
      return true;
    });
  }, [batchCandidates, batchFilter, batchPageFilter]);

  if (mode === 'closed') return null;

  const selectedReviewCount = pageCandidates.filter((c) => c.selected).length;
  const selectedBatchCount = batchCandidates.filter((c) => c.selected).length;
  const bestBatchCount = batchCandidates.filter((c) => c.isBest).length;
  const unselectedBatchCount = batchCandidates.length - selectedBatchCount;

  const resolvedRange = (() => {
    if (batchScope === 'lesson' && activeLesson) {
      return {
        start: Math.max(1, Math.min(totalPages, activeLesson.startPage)),
        end: Math.max(1, Math.min(totalPages, activeLesson.endPage)),
      };
    }
    if (batchScope === 'topic' && topicRange) {
      return {
        start: Math.max(1, Math.min(totalPages, topicRange.startPage)),
        end: Math.max(1, Math.min(totalPages, topicRange.endPage)),
      };
    }
    const s = Math.max(1, Math.min(totalPages, Math.round(customStart || 1)));
    const e = Math.max(s, Math.min(totalPages, Math.round(customEnd || s)));
    return { start: s, end: e };
  })();

  const totalRangePages = Math.max(1, resolvedRange.end - resolvedRange.start + 1);

  const renderCandidateCard = (
    cand: AutoDetectedFigureCandidate,
    idx: number,
    onUpdate: (id: string, patch: Partial<AutoDetectedFigureCandidate>) => void,
    onDelete: (id: string) => void,
    showLessonPicker: boolean
  ) => (
    <div
      key={cand.id}
      className={`rounded-xl border p-2.5 sm:p-3 transition flex flex-col gap-2 ${
        cand.isBest
          ? 'bg-amber-50/50 border-amber-400 ring-1 ring-amber-300 shadow-xs'
          : cand.selected
          ? 'bg-emerald-50/35 border-emerald-400 shadow-2xs'
          : 'bg-slate-50/80 border-slate-200 opacity-65'
      }`}
    >
      {/* Top Action Row: Select Checkbox + Page Badge + Star Best + Delete */}
      <div className="flex items-center justify-between gap-1.5">
        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 cursor-pointer select-none min-w-0">
          <input
            type="checkbox"
            checked={cand.selected}
            onChange={(e) => onUpdate(cand.id, { selected: e.target.checked })}
            className="w-4 h-4 rounded text-emerald-600 cursor-pointer shrink-0"
          />
          <span className="inline-flex items-center justify-center px-1.5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold tabular-nums shrink-0">
            #{idx + 1} · Tr.{cand.pageNum}
          </span>
          <span className="text-[10.5px] font-semibold text-slate-500 tabular-nums truncate">
            {cand.widthPx}×{cand.heightPx}
          </span>
        </label>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdate(cand.id, {
                isBest: !cand.isBest,
                selected: !cand.isBest ? true : cand.selected,
              })
            }
            title={
              cand.isBest
                ? 'Đang đánh dấu Ảnh tốt nhất (ưu tiên chèn giáo án)'
                : 'Đánh dấu là Ảnh tốt nhất để ưu tiên chèn vào giáo án'
            }
            className={`px-2 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 border transition cursor-pointer ${
              cand.isBest
                ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
                : 'bg-white hover:bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            <Star className={`w-3 h-3 ${cand.isBest ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{cand.isBest ? 'Tốt nhất' : 'Ưu tiên'}</span>
          </button>

          <button
            type="button"
            onClick={() => setZoomedCandidate(cand)}
            title="Phóng to kiểm tra độ nét"
            className="p-1 rounded-lg bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 transition cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(cand.id)}
            title="Xóa ảnh lỗi / ảnh không đạt yêu cầu này"
            className="p-1 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Crisp Thumbnail (Click to Zoom) */}
      <button
        type="button"
        onClick={() => setZoomedCandidate(cand)}
        className="relative group bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-center h-36 sm:h-40 overflow-hidden cursor-zoom-in"
        title="Bấm để phóng to kiểm tra chi tiết ảnh"
      >
        <img
          src={cand.dataUrl}
          alt={cand.name}
          className="max-h-full max-w-full object-contain"
        />
        <span className="absolute bottom-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition bg-slate-900/75 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
          <ZoomIn className="w-3 h-3" /> Phóng to
        </span>
      </button>

      {/* Inline Metadata Editing: Movement / Game Name + Subfolder + Lesson */}
      <div className="space-y-1.5 text-xs">
        <div>
          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
            Tên động tác / trò chơi:
          </label>
          <input
            type="text"
            value={cand.name}
            onChange={(e) => onUpdate(cand.id, { name: e.target.value })}
            placeholder="Nhập tên động tác hoặc trò chơi..."
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className={showLessonPicker && gradeLessons.length > 0 ? 'grid grid-cols-1 sm:grid-cols-2 gap-1.5' : ''}>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
              Phân loại 6 mục SGK:
            </label>
            <select
              value={cand.subFolder}
              onChange={(e) =>
                onUpdate(cand.id, {
                  subFolder: e.target.value as SubFolderType,
                })
              }
              className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              {(Object.keys(SUBFOLDER_LABELS) as SubFolderType[]).map((subKey) => (
                <option key={subKey} value={subKey}>
                  {SUBFOLDER_LABELS[subKey]}
                </option>
              ))}
            </select>
          </div>

          {showLessonPicker && gradeLessons.length > 0 && (
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                Gắn vào bài học:
              </label>
              <select
                value={cand.lessonId || activeLesson?.id || ''}
                onChange={(e) => {
                  const chosen = gradeLessons.find((l) => l.id === e.target.value);
                  if (chosen) {
                    onUpdate(cand.id, {
                      lessonId: chosen.id,
                      lessonName: chosen.lessonName,
                      topicId: chosen.topicId,
                      topicName: chosen.topicName,
                    });
                  }
                }}
                className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-700 focus:outline-none focus:border-emerald-500"
              >
                {gradeLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lessonName} (Tr.{l.startPage}–{l.endPage})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[90] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 px-5 py-3.5 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ScanSearch className="w-5 h-5 text-emerald-200 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-sm truncate">
                {mode === 'review'
                  ? `Duyệt & Chọn Ảnh Tự Tách — Khối ${grade} · Trang ${currentPage}`
                  : `Quét Tự Động & Chọn Ảnh Tốt Nhất — Khối ${grade}`}
              </h3>
              <p className="text-[11px] text-emerald-100 truncate">
                {mode === 'review'
                  ? activeLesson?.lessonName || 'Xóa ảnh không đạt, sửa tên động tác/trò chơi rồi lưu những ảnh tốt nhất vào Thư viện'
                  : 'Quét xong hiển thị bảng duyệt ngay tại đây: xóa ảnh lỗi, sửa tên động tác/trò chơi và chỉ lưu ảnh tốt nhất vào Thư viện'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBatchScanning}
            onClick={onClose}
            className="text-white/80 hover:text-white disabled:opacity-40 p-1 rounded-lg hover:bg-white/10 transition cursor-pointer shrink-0"
            title={isBatchScanning ? 'Hãy bấm Dừng quét trước khi đóng' : 'Đóng'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4">
          {mode === 'review' ? (
            <>
              {/* Engine status & Re-scan toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1 ${
                      pageScanEngine === 'ai'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {pageScanEngine === 'ai' ? (
                      <>
                        <Sparkles className="w-3 h-3" />
                        <span>AI Gemini Vision</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3 h-3" />
                        <span>Bộ quét siêu tốc cục bộ</span>
                      </>
                    )}
                  </span>
                  <span className="font-semibold text-slate-700">
                    {isScanningPage
                      ? 'Đang phân tích hình minh họa trên trang sách...'
                      : `Còn ${pageCandidates.length} ảnh · Đã chọn lưu ${selectedReviewCount} ảnh`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isScanningPage}
                    onClick={() => onRescanCurrentPage('ai')}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50 transition cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Quét lại bằng AI</span>
                  </button>
                  <button
                    type="button"
                    disabled={isScanningPage}
                    onClick={() => onRescanCurrentPage('local')}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50 transition cursor-pointer"
                  >
                    <Zap className="w-3 h-3" />
                    <span>Quét nhanh cục bộ</span>
                  </button>
                </div>
              </div>

              {pageScanWarning && (
                <div className="flex items-start gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{pageScanWarning}</span>
                </div>
              )}

              {isScanningPage ? (
                <div className="py-14 flex flex-col items-center justify-center text-slate-500 gap-3">
                  <Loader2 className="w-9 h-9 text-indigo-600 animate-spin" />
                  <p className="text-xs font-bold text-slate-700">
                    Đang tự động quét &amp; tách hình minh họa trên Trang {currentPage}...
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Loại bỏ phần chữ, số trang và tự ôm sát nhân vật động tác
                  </p>
                </div>
              ) : pageCandidates.length === 0 ? (
                <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-2.5 px-4">
                  <p className="text-sm font-bold text-slate-700">
                    Chưa có hình minh họa nào trong danh sách duyệt của Trang {currentPage}
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Thầy/cô có thể thử nút <strong>Quét lại bằng AI</strong>, <strong>Quét nhanh cục bộ</strong> hoặc đóng cửa sổ để khoanh vùng thủ công bằng chuột.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleAllCandidates(true)}
                        className="text-blue-600 hover:underline font-bold cursor-pointer"
                      >
                        Chọn tất cả ({pageCandidates.length})
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => onToggleAllCandidates(false)}
                        className="text-slate-500 hover:underline font-semibold cursor-pointer"
                      >
                        Bỏ chọn tất cả
                      </button>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Bấm thùng rác để xóa ảnh xấu · Bấm ngôi sao để đánh dấu Ảnh tốt nhất
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pageCandidates.map((cand, idx) =>
                      renderCandidateCard(cand, idx, onUpdateCandidate, onDeleteCandidate, false)
                    )}
                  </div>

                  <label className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-xl px-3.5 py-2.5 text-xs text-indigo-950 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={pinReviewToRegistry}
                      onChange={(e) => setPinReviewToRegistry(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 cursor-pointer shrink-0"
                    />
                    <Pin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>
                      <strong>Tự động ghim khóa ảnh tốt nhất vào giáo án:</strong> Ưu tiên chèn ảnh có dấu ★ (hoặc ảnh đầu tiên mỗi mục) khi xuất Word/PDF.
                    </span>
                  </label>
                </>
              )}
            </>
          ) : (
            /* BATCH AUTO-EXTRACT + CURATION MODE */
            <>
              {/* Collapsible Setup Section (Collapses cleanly after scan completes so Review Grid gets maximum space) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setShowBatchSetup((v) => !v)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between gap-2 text-xs font-bold text-slate-800 transition cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <ScanSearch className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Thiết lập phạm vi &amp; chế độ quét (Tr.{resolvedRange.start}–{resolvedRange.end} ·{' '}
                      {batchEngine === 'ai' ? 'AI Gemini' : 'Siêu tốc cục bộ'})
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-blue-700 font-semibold">
                    <span>{showBatchSetup ? 'Thu gọn' : 'Mở cấu hình quét lại'}</span>
                    {showBatchSetup ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {showBatchSetup && (
                  <div className="p-3.5 sm:p-4 space-y-3.5 border-t border-slate-200">
                    {/* Step 1: Scope Selection */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wide">
                        1. Chọn phạm vi cần quét tự động
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <button
                          type="button"
                          disabled={isBatchScanning || !activeLesson}
                          onClick={() => setBatchScope('lesson')}
                          className={`p-3 rounded-xl border text-left transition cursor-pointer disabled:opacity-50 ${
                            batchScope === 'lesson'
                              ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Bài học đang chọn</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 line-clamp-1">
                            {activeLesson ? activeLesson.lessonName : 'Chưa chọn bài'}
                          </p>
                          {activeLesson && (
                            <p className="text-[10.5px] font-bold text-emerald-700 mt-1 tabular-nums">
                              Trang {activeLesson.startPage} – {activeLesson.endPage} (
                              {Math.max(1, activeLesson.endPage - activeLesson.startPage + 1)} trang)
                            </p>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBatchScanning || !topicRange}
                          onClick={() => setBatchScope('topic')}
                          className={`p-3 rounded-xl border text-left transition cursor-pointer disabled:opacity-50 ${
                            batchScope === 'topic'
                              ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span>Cả Chủ đề đang chọn</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 line-clamp-1">
                            {topicRange ? topicRange.title : 'Không có dữ liệu chủ đề'}
                          </p>
                          {topicRange && (
                            <p className="text-[10.5px] font-bold text-indigo-700 mt-1 tabular-nums">
                              Trang {topicRange.startPage} – {topicRange.endPage} ({topicRange.lessonCount} bài)
                            </p>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBatchScanning}
                          onClick={() => setBatchScope('custom')}
                          className={`p-3 rounded-xl border text-left transition cursor-pointer disabled:opacity-50 ${
                            batchScope === 'custom'
                              ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            <ScanSearch className="w-4 h-4 text-blue-600 shrink-0" />
                            <span>Khoảng trang / Cả sách</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1">
                            Tự nhập trang đầu – trang cuối bất kỳ
                          </p>
                          <p className="text-[10.5px] font-bold text-blue-700 mt-1 tabular-nums">
                            Tổng sách: 1 – {totalPages} trang
                          </p>
                        </button>
                      </div>

                      {batchScope === 'custom' && (
                        <div className="flex flex-wrap items-center gap-2.5 bg-blue-50/70 border border-blue-200 rounded-xl p-2.5 text-xs">
                          <span className="font-bold text-blue-950">Từ trang:</span>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            disabled={isBatchScanning}
                            value={customStart}
                            onChange={(e) => setCustomStart(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            className="w-20 px-2 py-1 bg-white border border-blue-300 rounded-lg font-bold text-center text-slate-900 tabular-nums"
                          />
                          <span className="font-bold text-blue-950">đến trang:</span>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            disabled={isBatchScanning}
                            value={customEnd}
                            onChange={(e) => setCustomEnd(Math.min(totalPages, parseInt(e.target.value, 10) || totalPages))}
                            className="w-20 px-2 py-1 bg-white border border-blue-300 rounded-lg font-bold text-center text-slate-900 tabular-nums"
                          />
                          <button
                            type="button"
                            disabled={isBatchScanning}
                            onClick={() => {
                              setCustomStart(Math.min(5, totalPages));
                              setCustomEnd(totalPages);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 font-bold transition cursor-pointer"
                          >
                            Chọn cả sách (Tr.{Math.min(5, totalPages)}–{totalPages})
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Step 2: Engine Selection */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wide">
                        2. Chọn công nghệ nhận diện ảnh
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={isBatchScanning}
                          onClick={() => setBatchEngine('ai')}
                          className={`p-3 rounded-xl border text-left transition cursor-pointer disabled:opacity-50 ${
                            batchEngine === 'ai'
                              ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-indigo-600" />
                              <span>AI Gemini Thông Minh</span>
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                              Chuẩn nhất
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                            Tự đọc tên chú thích <em>"Hình 1, Hình 2..."</em>, phân loại chính xác vào 6 mục và tự bỏ qua trang chỉ có chữ (~2–3 giây/trang).
                          </p>
                        </button>

                        <button
                          type="button"
                          disabled={isBatchScanning}
                          onClick={() => setBatchEngine('local')}
                          className={`p-3 rounded-xl border text-left transition cursor-pointer disabled:opacity-50 ${
                            batchEngine === 'local'
                              ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                              <Zap className="w-4 h-4 text-emerald-600" />
                              <span>Quét Siêu Tốc Cục Bộ</span>
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                              Siêu nhanh
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                            Quét trực tiếp trên máy (~0.2 giây/trang) rồi mở bảng duyệt để thầy/cô xóa ảnh thừa, sửa tên và chọn ảnh tốt nhất lưu vào Thư viện.
                          </p>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-700">
                        <div className="flex flex-wrap items-center gap-4">
                          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              disabled={isBatchScanning}
                              checked={batchAutoTrim}
                              onChange={(e) => setBatchAutoTrim(e.target.checked)}
                              className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                            />
                            <span className="font-semibold">Tự ôm sát viền trắng</span>
                          </label>

                          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              disabled={isBatchScanning}
                              checked={batchPinRegistry}
                              onChange={(e) => setBatchPinRegistry(e.target.checked)}
                              className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
                            />
                            <span className="font-semibold">Tự ghim khóa ảnh tốt nhất cho giáo án</span>
                          </label>
                        </div>

                        {!isBatchScanning && (
                          <button
                            type="button"
                            onClick={() => {
                              setBatchFilter('all');
                              setBatchPageFilter('all');
                              onStartBatchScan({
                                startPage: resolvedRange.start,
                                endPage: resolvedRange.end,
                                engine: batchEngine,
                                autoTrim: batchAutoTrim,
                                pinToRegistry: batchPinRegistry,
                              });
                            }}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>
                              {batchCandidates.length > 0
                                ? `Quét lại (${totalRangePages} trang)`
                                : `Bắt đầu tự quét (${totalRangePages} trang)`}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Progress Banner */}
              {(isBatchScanning || batchStatus) && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-800 flex items-center gap-2">
                      {isBatchScanning ? (
                        <Loader2 className="w-4 h-4 text-emerald-600 animate-spin shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <span>{batchStatus}</span>
                    </span>
                    <span className="font-extrabold text-emerald-700 tabular-nums shrink-0">
                      {batchPercent}% · {batchCandidates.length} ảnh chờ duyệt
                    </span>
                  </div>

                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-indigo-600 transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, batchPercent))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Saved confirmation banner */}
              {batchSavedCount > 0 && batchCandidates.length === 0 && !isBatchScanning && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 text-emerald-950 font-bold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      Đã lưu thành công {batchSavedCount} ảnh tốt nhất vào Thư viện Khối {grade}!
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToGallery();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition cursor-pointer"
                  >
                    Mở Thư viện Ảnh →
                  </button>
                </div>
              )}

              {/* Curation & Review Grid (Delete Bad Images, Edit Movement/Game Info, Star Best Images) */}
              {batchCandidates.length > 0 && (
                <div className="space-y-3">
                  {/* Curation Filter & Bulk Cleanup Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-indigo-950 flex items-center gap-1 mr-1">
                        <Filter className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Duyệt ảnh:</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setBatchFilter('all')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          batchFilter === 'all'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        Tất cả ({batchCandidates.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBatchFilter('selected')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          batchFilter === 'selected'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        Đã chọn lưu ({selectedBatchCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBatchFilter('best')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                          batchFilter === 'best'
                            ? 'bg-amber-500 text-white'
                            : 'bg-white text-amber-800 border border-amber-200 hover:bg-amber-50'
                        }`}
                      >
                        <Star className="w-3 h-3 fill-current" />
                        <span>Tốt nhất ({bestBatchCount})</span>
                      </button>

                      {batchUniquePages.length > 1 && (
                        <select
                          value={batchPageFilter}
                          onChange={(e) =>
                            setBatchPageFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                          }
                          className="ml-1 px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700"
                        >
                          <option value="all">Mọi trang ({batchUniquePages.length})</option>
                          {batchUniquePages.map((pg) => (
                            <option key={pg} value={pg}>
                              Chỉ Trang {pg}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => onToggleAllBatchCandidates(true)}
                        className="text-blue-700 hover:underline font-bold cursor-pointer"
                      >
                        Chọn hết
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => onToggleAllBatchCandidates(false)}
                        className="text-slate-600 hover:underline font-semibold cursor-pointer"
                      >
                        Bỏ chọn hết
                      </button>
                      {unselectedBatchCount > 0 && (
                        <>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={onDeleteUnselectedBatchCandidates}
                            className="text-rose-600 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Xóa {unselectedBatchCount} ảnh bỏ chọn</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Full Editable Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredBatchCandidates.map((cand, idx) =>
                      renderCandidateCard(
                        cand,
                        idx,
                        onUpdateBatchCandidate,
                        onDeleteBatchCandidate,
                        true
                      )
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {mode === 'review' ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              >
                Đóng (Không lưu)
              </button>
              <button
                type="button"
                disabled={isScanningPage || selectedReviewCount === 0}
                onClick={() => onSaveReviewedCandidates(pinReviewToRegistry)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>
                  Lưu {selectedReviewCount} ảnh đã chọn vào Thư viện Khối {grade}
                </span>
              </button>
            </>
          ) : (
            <>
              <div className="text-[11px] font-semibold text-slate-600 tabular-nums">
                {batchCandidates.length > 0 ? (
                  <span>
                    Đang chờ duyệt: <strong>{batchCandidates.length} ảnh</strong> · Chọn lưu:{' '}
                    <strong className="text-emerald-700">{selectedBatchCount} ảnh</strong>
                    {bestBatchCount > 0 ? ` (★ ${bestBatchCount} ảnh tốt nhất)` : ''}
                  </span>
                ) : (
                  <span>
                    Phạm vi: <strong>Tr.{resolvedRange.start} – Tr.{resolvedRange.end}</strong> ({totalRangePages} trang)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isBatchScanning ? (
                  <button
                    type="button"
                    onClick={onStopBatchScan}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Dừng quét</span>
                  </button>
                ) : (
                  <>
                    {batchSavedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigateToGallery();
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 transition cursor-pointer"
                      >
                        Mở Thư viện ({batchSavedCount} ảnh đã lưu) →
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                    >
                      Đóng
                    </button>

                    {batchCandidates.length > 0 ? (
                      <button
                        type="button"
                        disabled={selectedBatchCount === 0}
                        onClick={() => onCommitBatchCandidates(batchPinRegistry)}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-45 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          Lưu {selectedBatchCount} ảnh tốt nhất vào Thư viện Khối {grade}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setBatchFilter('all');
                          setBatchPageFilter('all');
                          onStartBatchScan({
                            startPage: resolvedRange.start,
                            endPage: resolvedRange.end,
                            engine: batchEngine,
                            autoTrim: batchAutoTrim,
                            pinToRegistry: batchPinRegistry,
                          });
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Bắt đầu tự quét ({totalRangePages} trang)</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick Lightbox Zoom Preview Modal */}
      {zoomedCandidate && (
        <div
          onClick={() => setZoomedCandidate(null)}
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden"
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 text-xs">
              <div className="font-bold truncate">
                Trang {zoomedCandidate.pageNum} · {zoomedCandidate.name} ({zoomedCandidate.widthPx}×{zoomedCandidate.heightPx} px)
              </div>
              <button
                type="button"
                onClick={() => setZoomedCandidate(null)}
                className="p-1 rounded-lg hover:bg-white/15 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[70vh] overflow-auto">
              <img
                src={zoomedCandidate.dataUrl}
                alt={zoomedCandidate.name}
                className="max-w-full max-h-[62vh] object-contain bg-white rounded-lg shadow-md border border-slate-200"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
