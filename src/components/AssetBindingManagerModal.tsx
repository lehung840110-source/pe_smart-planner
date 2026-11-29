import React, { useMemo, useState } from 'react';
import {
  X,
  Search,
  Pin,
  PinOff,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Compass,
  RotateCcw,
  Tag,
  EyeOff,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { GradeLevel, SgkImageItem, SubFolderType } from '../types/gdtc';
import { getEffectiveSgkCurriculumTree, SgkLessonFolder } from '../data/sgkCurriculumTree';
import {
  FormationDiagram,
  standardFormationDiagrams,
  getSavedCustomFormations,
  getFormationDiagramForPhaseAndGrade
} from '../data/formationDiagrams';
import {
  getAssetBindingRegistry,
  getLessonSlotBindingKey,
  getFormationPhaseBindingKey,
  saveLessonSlotBinding,
  removeLessonSlotBinding,
  saveFormationPhaseBinding,
  removeFormationPhaseBinding
} from '../utils/assetBindingRegistry';
import { resolveLessonSlotAssets } from '../utils/planAutoMatcher';
import { normalizeViSearch, scoreImageByKeywordQuery } from '../utils/keywordImageMatcher';

interface AssetBindingManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: SgkImageItem[];
  initialGrade?: GradeLevel;
  initialTab?: 'images' | 'formations';
  showToast: (msg: string) => void;
}

const SLOT_DEFS: Array<{ key: SubFolderType; shortLabel: string; code: string }> = [
  { key: 'khoiDong', shortLabel: 'Khởi động chung', code: '1.2' },
  { key: 'troChoiKhoiDong', shortLabel: 'TC Khởi động', code: '1.3' },
  { key: 'kyThuat', shortLabel: 'Kỹ thuật mới', code: '2.1' },
  { key: 'luyenTap', shortLabel: 'Luyện tập tổ/nhóm', code: '3.2' },
  { key: 'troChoi', shortLabel: 'TC Vận động', code: '3.4' },
  { key: 'vanDung', shortLabel: 'Vận dụng SGK', code: '4.2' }
];

const FORMATION_PHASES: Array<{
  phase: FormationDiagram['phase'];
  label: string;
  desc: string;
}> = [
  { phase: 'nhan_lop', label: '1.1. Mở đầu / Nhận lớp', desc: 'Đội hình 4 hàng ngang tập trung nghe phổ biến' },
  { phase: 'khoi_dong', label: '1.2. Khởi động chung', desc: 'Đội hình giãn cách so le xoay khớp' },
  { phase: 'tap_mau', label: '2.1. Hình thành kiến thức mới', desc: 'Đội hình quan sát GV làm mẫu động tác' },
  { phase: 'dong_loat', label: '3.1. Tập đồng loạt cả lớp', desc: 'Đội hình tập đồng loạt theo nhịp hô' },
  { phase: 'to_nhom', label: '3.2. Tập theo tổ / nhóm & Trình diễn', desc: 'Đội hình chia 4 tổ về 4 khu vực luyện tập' },
  { phase: 'tro_choi', label: '3.4. Trò chơi vận động', desc: 'Đội hình thi đấu trò chơi mặc định khi không khớp tên riêng' },
  { phase: 'hoi_tinh', label: '4.1. Hồi tĩnh & Vận dụng', desc: 'Đội hình thả lỏng, nhận xét và xuống lớp' }
];

export const AssetBindingManagerModal: React.FC<AssetBindingManagerModalProps> = ({
  isOpen,
  onClose,
  images,
  initialGrade = 1,
  initialTab = 'images',
  showToast
}) => {
  const [activeTab, setActiveTab] = useState<'images' | 'formations'>(initialTab);
  const [grade, setGrade] = useState<GradeLevel>(initialGrade);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [revision, setRevision] = useState(0);

  // Active picker state for pinning an image to a lesson slot
  const [pickingSlot, setPickingSlot] = useState<{
    lesson: SgkLessonFolder;
    slot: SubFolderType;
    keywordsText: string;
    imgSearch: string;
    showAllGrades: boolean;
  } | null>(null);

  // Active picker state for pinning a formation diagram to a phase
  const [pickingPhase, setPickingPhase] = useState<FormationDiagram['phase'] | null>(null);

  const registry = useMemo(() => getAssetBindingRegistry(), [revision, isOpen]);
  const allFormations = useMemo<FormationDiagram[]>(
    () => [...getSavedCustomFormations(), ...standardFormationDiagrams],
    [revision, isOpen]
  );

  const gradeLessons = useMemo(() => {
    const tree = getEffectiveSgkCurriculumTree();
    return tree.filter((l) => l.grade === grade);
  }, [grade, revision]);

  // Compute resolved preview for every lesson in the selected grade
  const lessonRowsData = useMemo(() => {
    const qNorm = normalizeViSearch(searchQuery);
    return gradeLessons
      .map((lesson) => {
        const resolved = resolveLessonSlotAssets(grade, lesson.lessonName, lesson.topicName, images);
        const slotPreviews: Record<
          SubFolderType,
          { url: string; title: string; isPinned: boolean; keywords: string[] }
        > = {
          khoiDong: {
            url: resolved.khoiDongImg?.url || '',
            title: resolved.khoiDongImg?.title || '',
            isPinned: Boolean(registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'khoiDong')]),
            keywords: registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'khoiDong')]?.keywords || []
          },
          troChoiKhoiDong: {
            url: resolved.warmupGameImg?.url || '',
            title: resolved.warmupGameImg?.title || resolved.warmupGameName || '',
            isPinned: Boolean(registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'troChoiKhoiDong')]),
            keywords: registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'troChoiKhoiDong')]?.keywords || []
          },
          kyThuat: {
            url: resolved.movementDetails?.imgUrl || '',
            title: resolved.movementDetails?.imgTitle || '',
            isPinned: Boolean(registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'kyThuat')]),
            keywords: registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'kyThuat')]?.keywords || []
          },
          luyenTap: {
            url: resolved.luyenTapImg?.url || '',
            title: resolved.luyenTapImg?.title || '',
            isPinned: Boolean(registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'luyenTap')]),
            keywords: registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'luyenTap')]?.keywords || []
          },
          troChoi: {
            url: resolved.practiceGameImg?.url || '',
            title: resolved.practiceGameImg?.title || resolved.practiceGameName || '',
            isPinned: Boolean(registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'troChoi')]),
            keywords: registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'troChoi')]?.keywords || []
          },
          vanDung: {
            url: resolved.vanDungImg?.url || '',
            title: resolved.vanDungImg?.title || '',
            isPinned: Boolean(registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'vanDung')]),
            keywords: registry.lessonSlots[getLessonSlotBindingKey(grade, lesson.id, 'vanDung')]?.keywords || []
          }
        };

        const missingCore = !slotPreviews.kyThuat.url || !slotPreviews.vanDung.url;
        return { lesson, resolved, slotPreviews, missingCore };
      })
      .filter(({ lesson, missingCore }) => {
        if (onlyMissing && !missingCore) return false;
        if (!qNorm) return true;
        const corpus = normalizeViSearch(
          `${lesson.lessonName} ${lesson.topicName} ${lesson.movements.join(' ')} ${lesson.subFolders.troChoiKhoiDong.items.map((i) => i.gameName).join(' ')} ${lesson.subFolders.troChoi.items.map((i) => i.gameName).join(' ')}`
        );
        return corpus.includes(qNorm);
      });
  }, [gradeLessons, grade, images, registry, searchQuery, onlyMissing]);

  const pickerCandidates = useMemo(() => {
    if (!pickingSlot) return [];
    const pool = images.filter((img) => {
      if (!img.imgUrl) return false;
      if (!pickingSlot.showAllGrades && img.grade && String(img.grade) !== String(grade)) {
        return false;
      }
      return true;
    });
    const q = pickingSlot.imgSearch.trim();
    if (!q) {
      return [...pool].sort((a, b) => {
        const aSameSlot = a.folder === pickingSlot.slot ? 1 : 0;
        const bSameSlot = b.folder === pickingSlot.slot ? 1 : 0;
        if (aSameSlot !== bSameSlot) return bSameSlot - aSameSlot;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
    }
    const qNorm = normalizeViSearch(q);
    return pool
      .map((img) => {
        const smartScore = scoreImageByKeywordQuery(img, q);
        const simpleHit = normalizeViSearch(
          `${img.title} ${img.caption} ${img.lessonTitle || ''} ${(img.matchKeywords || []).join(' ')}`
        ).includes(qNorm)
          ? 80
          : 0;
        return { img, score: Math.max(smartScore, simpleHit) };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.img);
  }, [pickingSlot, images, grade]);

  if (!isOpen) return null;

  const handlePinImage = (img: SgkImageItem) => {
    if (!pickingSlot) return;
    const kwList = pickingSlot.keywordsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    saveLessonSlotBinding({
      grade,
      lessonId: pickingSlot.lesson.id,
      lessonName: pickingSlot.lesson.lessonName,
      slot: pickingSlot.slot,
      imageId: img.id,
      imageUrl: img.imgUrl,
      imageTitle: img.title,
      keywords: kwList
    });
    setRevision((r) => r + 1);
    setPickingSlot(null);
    showToast(`📌 Đã ghim ảnh "${img.title}" cho ${pickingSlot.lesson.lessonName} — tự động chèn 100% khi xuất giáo án!`);
  };

  const handleUnpinSlot = (lesson: SgkLessonFolder, slot: SubFolderType) => {
    removeLessonSlotBinding(grade, lesson.id, slot);
    setRevision((r) => r + 1);
    showToast(`Đã bỏ ghim mục ${SLOT_DEFS.find((s) => s.key === slot)?.shortLabel} — trở về tự động khớp.`);
  };

  const handlePinFormation = (phase: FormationDiagram['phase'], diagram: FormationDiagram) => {
    saveFormationPhaseBinding({
      grade,
      phase,
      diagramId: diagram.id,
      diagramName: diagram.name,
      svgDataUrl: diagram.svgDataUrl,
      disabled: false
    });
    setRevision((r) => r + 1);
    setPickingPhase(null);
    showToast(`📌 Đã khóa sơ đồ "${diagram.name}" cho Khối ${grade} — áp dụng tự động cho mọi tuần!`);
  };

  const handleToggleDisableFormation = (phase: FormationDiagram['phase'], currentlyDisabled: boolean) => {
    if (currentlyDisabled) {
      removeFormationPhaseBinding(grade, phase);
      showToast(`Đã bật lại sơ đồ chuẩn cho Khối ${grade}.`);
    } else {
      saveFormationPhaseBinding({
        grade,
        phase,
        diagramId: 'disabled',
        diagramName: 'Không chèn sơ đồ',
        svgDataUrl: '',
        disabled: true
      });
      showToast(`Đã tắt sơ đồ mặc định cho mục này ở Khối ${grade}.`);
    }
    setRevision((r) => r + 1);
  };

  const pinnedSlotsCount = Object.values(registry.lessonSlots).filter((b) => b.grade === grade).length;
  const pinnedFormationsCount = Object.values(registry.formations).filter((b) => b.grade === grade).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-700 via-blue-700 to-sky-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-white/15 rounded-xl shrink-0">
              <Pin className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base truncate">
                Quản Lý Khớp Chuẩn Ảnh – Động Tác – Sơ Đồ Đội Hình
              </h3>
              <p className="text-xs text-blue-100 truncate">
                Thiết lập khóa khớp 1 lần duy nhất → Tự động chèn chính xác 100% vào Tab 5, Tab 6 và bản Word/PDF tải về
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white/85 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher + Grade Tabs */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('images')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activeTab === 'images'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Khớp Ảnh SGK ↔ Bài Học ({pinnedSlotsCount} ghim)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('formations')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activeTab === 'formations'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Khớp Sơ Đồ Đội Hình ({pinnedFormationsCount} ghim)</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {([1, 2, 3, 4, 5] as GradeLevel[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setGrade(g);
                  setPickingSlot(null);
                  setPickingPhase(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  grade === g
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Khối {g}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50/70">
          {activeTab === 'images' ? (
            <div className="space-y-4">
              {/* Search & Filter Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-slate-200">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Tìm bài học, động tác, trò chơi Khối ${grade} (VD: đầu cổ, vươn thở, chạy tiếp sức)...`}
                    className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none px-2">
                  <input
                    type="checkbox"
                    checked={onlyMissing}
                    onChange={(e) => setOnlyMissing(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Chỉ hiện bài còn thiếu ảnh Kỹ thuật / Vận dụng</span>
                </label>
              </div>

              {/* Lessons List */}
              <div className="space-y-3">
                {lessonRowsData.map(({ lesson, slotPreviews }) => (
                  <div
                    key={lesson.id}
                    className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="font-bold text-xs text-slate-900">{lesson.lessonName}</span>
                        <span className="text-[11px] text-slate-500 truncate">· {lesson.topicName}</span>
                      </div>
                      <span className="text-[10.5px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded tabular-nums">
                        SGK Lớp {grade} · Tr.{lesson.startPage}–{lesson.endPage}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                      {SLOT_DEFS.map((slotDef) => {
                        const info = slotPreviews[slotDef.key];
                        const hasImg = Boolean(info.url);
                        return (
                          <div
                            key={slotDef.key}
                            className={`rounded-xl border p-2 flex flex-col justify-between gap-1.5 transition ${
                              info.isPinned
                                ? 'bg-emerald-50/70 border-emerald-300'
                                : hasImg
                                ? 'bg-slate-50 border-slate-200'
                                : 'bg-amber-50/60 border-amber-200 border-dashed'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-bold text-slate-700 truncate">
                                {slotDef.code} {slotDef.shortLabel}
                              </span>
                              {info.isPinned ? (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white shrink-0">
                                  Đã ghim
                                </span>
                              ) : hasImg ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              )}
                            </div>

                            <div className="h-16 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center overflow-hidden p-1">
                              {hasImg ? (
                                <img
                                  src={info.url}
                                  alt={info.title}
                                  className="max-h-full max-w-full object-contain"
                                />
                              ) : (
                                <span className="text-[10px] text-amber-700 text-center px-1">Chưa có ảnh</span>
                              )}
                            </div>

                            <p className="text-[10px] text-slate-600 line-clamp-1" title={info.title}>
                              {info.title || '—'}
                            </p>

                            <div className="flex items-center gap-1 pt-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const cleanName = lesson.lessonName.replace(/^Bài\s*\d+\s*[:\-–]?\s*/i, '').trim();
                                  const defaultSearch =
                                    slotDef.key === 'vanDung'
                                      ? `vận dụng ${cleanName.split(' ').slice(-2).join(' ')}`
                                      : cleanName;
                                  setPickingSlot({
                                    lesson,
                                    slot: slotDef.key,
                                    keywordsText:
                                      info.keywords.length > 0
                                        ? info.keywords.join(', ')
                                        : slotDef.key === 'vanDung'
                                        ? `vận dụng ${cleanName}, ${cleanName}`
                                        : cleanName,
                                    imgSearch: defaultSearch,
                                    showAllGrades: false
                                  });
                                }}
                                className="flex-1 px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold transition text-center"
                              >
                                {hasImg ? 'Đổi & Ghim' : 'Gán ảnh'}
                              </button>
                              {info.isPinned && (
                                <button
                                  type="button"
                                  onClick={() => handleUnpinSlot(lesson, slotDef.key)}
                                  title="Bỏ ghim cố định"
                                  className="p-1 rounded-lg bg-slate-200 hover:bg-red-100 text-slate-600 hover:text-red-700 transition"
                                >
                                  <PinOff className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-xs text-indigo-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Chuẩn hóa sơ đồ đội hình cố định cho Khối {grade}</p>
                  <p className="text-[11px] text-indigo-800 mt-0.5">
                    Mục <strong>3.3 Tập cặp đôi</strong> và <strong>Trình diễn động tác</strong> đã tự động tắt sơ đồ để tăng khoảng trống Cột Nội dung &amp; GV. Các mục còn lại có thể đổi hoặc khóa cố định 1 lần tại đây.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {FORMATION_PHASES.map(({ phase, label, desc }) => {
                  const pinned = registry.formations[getFormationPhaseBindingKey(grade, phase)];
                  const defaultDiag = getFormationDiagramForPhaseAndGrade(phase, grade);
                  const activeUrl = pinned?.disabled ? '' : pinned?.svgDataUrl || defaultDiag.svgDataUrl;
                  const activeName = pinned?.disabled ? 'Đã tắt sơ đồ mục này' : pinned?.diagramName || defaultDiag.name;

                  return (
                    <div
                      key={phase}
                      className={`bg-white rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                        pinned ? 'border-indigo-300 ring-1 ring-indigo-100' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-xs text-slate-900">{label}</h4>
                          {pinned && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-600 text-white">
                              Đã khóa
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{desc}</p>
                      </div>

                      <div className="h-32 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2 overflow-hidden">
                        {activeUrl ? (
                          <img src={activeUrl} alt={activeName} className="max-h-full max-w-full object-contain" />
                        ) : (
                          <div className="text-center text-slate-400 text-xs flex flex-col items-center gap-1">
                            <EyeOff className="w-5 h-5" />
                            <span>Không chèn sơ đồ</span>
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] font-semibold text-slate-700 truncate" title={activeName}>
                        {activeName}
                      </p>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPickingPhase(phase)}
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                        >
                          Chọn &amp; Khóa Sơ Đồ
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleDisableFormation(phase, Boolean(pinned?.disabled))}
                          title={pinned?.disabled ? 'Bật lại sơ đồ' : 'Tắt sơ đồ mục này'}
                          className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                        >
                          {pinned?.disabled ? 'Bật' : 'Tắt'}
                        </button>
                        {pinned && (
                          <button
                            type="button"
                            onClick={() => {
                              removeFormationPhaseBinding(grade, phase);
                              setRevision((r) => r + 1);
                              showToast('Đã khôi phục sơ đồ mặc định theo khối.');
                            }}
                            title="Khôi phục mặc định"
                            className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Nested Modal: Pick & Pin Image for Lesson Slot */}
        {pickingSlot && (
          <div className="fixed inset-0 z-[60] bg-slate-900/65 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-blue-700 text-white flex items-center justify-between">
                <div className="min-w-0">
                  <h4 className="font-bold text-sm truncate">
                    Ghim Ảnh Chuẩn · {pickingSlot.lesson.lessonName}
                  </h4>
                  <p className="text-[11px] text-blue-100">
                    Mục: {SLOT_DEFS.find((s) => s.key === pickingSlot.slot)?.code}{' '}
                    {SLOT_DEFS.find((s) => s.key === pickingSlot.slot)?.shortLabel} · Khối {grade}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickingSlot(null)}
                  className="p-1 rounded-lg hover:bg-white/20"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3 border-b border-slate-200 bg-slate-50">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                    <Tag className="w-3.5 h-3.5 text-blue-600" />
                    Từ khóa khóa khớp tự động (ngăn cách bằng dấu phẩy):
                  </label>
                  <input
                    type="text"
                    value={pickingSlot.keywordsText}
                    onChange={(e) => setPickingSlot({ ...pickingSlot, keywordsText: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                    placeholder="VD: vận dụng đầu cổ, đầu cổ, trang 44"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pickingSlot.imgSearch}
                      onChange={(e) => setPickingSlot({ ...pickingSlot, imgSearch: e.target.value })}
                      placeholder="Tìm ảnh trong Thư viện (VD: vận dụng đầu cổ)..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pickingSlot.showAllGrades}
                      onChange={(e) => setPickingSlot({ ...pickingSlot, showAllGrades: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Hiện tất cả khối</span>
                  </label>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {pickerCandidates.length === 0 ? (
                  <div className="col-span-full text-center py-10 text-xs text-slate-500">
                    Không thấy ảnh khớp từ khóa này. Thử xóa bớt từ khóa hoặc bật &ldquo;Hiện tất cả khối&rdquo;.
                  </div>
                ) : (
                  pickerCandidates.slice(0, 60).map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => handlePinImage(img)}
                      className="group text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-400 rounded-xl p-2 flex flex-col gap-1.5 transition"
                    >
                      <div className="h-24 bg-white rounded-lg border border-slate-200/70 flex items-center justify-center p-1 overflow-hidden">
                        <img src={img.imgUrl} alt={img.title} className="max-h-full max-w-full object-contain" />
                      </div>
                      <p className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-tight">{img.title}</p>
                      <span className="text-[10px] text-slate-500">
                        Khối {img.grade || '?'} · Tr.{img.page || '—'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Nested Modal: Pick & Pin Formation Diagram */}
        {pickingPhase && (
          <div className="fixed inset-0 z-[60] bg-slate-900/65 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[82vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-indigo-700 text-white flex items-center justify-between">
                <h4 className="font-bold text-sm">
                  Chọn Sơ Đồ Khóa Cố Định · Khối {grade} · {FORMATION_PHASES.find((p) => p.phase === pickingPhase)?.label}
                </h4>
                <button
                  type="button"
                  onClick={() => setPickingPhase(null)}
                  className="p-1 rounded-lg hover:bg-white/20"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {allFormations.map((diag) => (
                  <button
                    key={diag.id}
                    type="button"
                    onClick={() => handlePinFormation(pickingPhase, diag)}
                    className="text-left bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-400 rounded-xl p-2.5 flex flex-col gap-2 transition"
                  >
                    <div className="h-28 bg-white rounded-lg border border-slate-200/80 flex items-center justify-center p-1.5 overflow-hidden">
                      <img src={diag.svgDataUrl} alt={diag.name} className="max-h-full max-w-full object-contain" />
                    </div>
                    <p className="text-[11px] font-bold text-slate-800 line-clamp-2">{diag.name}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
