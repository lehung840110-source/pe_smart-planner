import React, { useState, useMemo } from 'react';
import {
  Layers,
  Wand2,
  CheckCircle2,
  RefreshCw,
  Replace,
  FileEdit,
  Save,
  ArrowRight,
  SlidersHorizontal,
  Sparkles,
  BookOpen,
  Lock
} from 'lucide-react';
import { GradeLevel } from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import { getGradePpctInfo } from '../utils/academicCalendar';
import {
  BATCH_GRADE_PRESETS,
  BATCH_SECTION_OPTIONS,
  BatchFindReplacePayload,
  BatchMetaEditPayload,
  BatchSectionEditPayload,
  BatchSectionTarget,
  formatBatchGradesShort,
  isSameGradeSet
} from '../utils/batchGradeUtils';

interface BatchMultiGradeEditorPanelProps {
  week: number;
  selectedGrades: GradeLevel[];
  onChangeSelectedGrades: (grades: GradeLevel[]) => void;
  weekPlans: MasterPlanItem[];
  onUpdateSinglePlanTitleTopic?: (grade: GradeLevel, lessonNum: number, nextTopic: string, nextTitle: string) => void;
  onApplyBatchSectionEdit: (payload: BatchSectionEditPayload) => void;
  onApplyBatchMetaEdit: (payload: BatchMetaEditPayload) => void;
  onApplyBatchFindReplace: (payload: BatchFindReplacePayload) => void;
  onBatchGenerateSelectedGrades?: () => void;
  onBatchSyncPpctSelectedGrades?: () => void;
  onSaveBatchAndOpenExport?: () => void;
  onInspectSinglePlan?: (grade: GradeLevel, lessonNum: number) => void;
  isGuest?: boolean;
  onRequireAuth?: (feature: string) => void;
  compact?: boolean;
  singleGradeFocus?: boolean;
  onEnableMultiGradeMode?: () => void;
}

export const BatchMultiGradeEditorPanel: React.FC<BatchMultiGradeEditorPanelProps> = ({
  week,
  selectedGrades,
  onChangeSelectedGrades,
  weekPlans,
  onUpdateSinglePlanTitleTopic,
  onApplyBatchSectionEdit,
  onApplyBatchMetaEdit,
  onApplyBatchFindReplace,
  onBatchGenerateSelectedGrades,
  onBatchSyncPpctSelectedGrades,
  onSaveBatchAndOpenExport,
  onInspectSinglePlan,
  isGuest = false,
  onRequireAuth,
  compact = false,
  singleGradeFocus = false,
  onEnableMultiGradeMode
}) => {
  const [activeTool, setActiveTool] = useState<'overview' | 'section' | 'meta' | 'find_replace'>('overview');

  // Batch Section Edit state
  const [sectionTarget, setSectionTarget] = useState<BatchSectionTarget>('1.1');
  const [sectionColumn, setSectionColumn] = useState<'content' | 'lvd' | 'gv' | 'hs'>('gv');
  const [sectionMode, setSectionMode] = useState<'replace' | 'append'>('append');
  const [sectionText, setSectionText] = useState<string>('');

  // Batch Meta Edit state
  const [batchDateRange, setBatchDateRange] = useState<string>('');
  const [batchLocation, setBatchLocation] = useState<string>('');
  const [batchTeacherTools, setBatchTeacherTools] = useState<string>('');
  const [batchDisabledNote, setBatchDisabledNote] = useState<string>('');

  // Batch Find & Replace state
  const [findText, setFindText] = useState<string>('');
  const [replaceText, setReplaceText] = useState<string>('');
  const [caseSensitive, setCaseSensitive] = useState<boolean>(false);

  const selectedSet = useMemo(() => new Set<number>(selectedGrades), [selectedGrades]);

  const filteredPlans = useMemo(
    () =>
      weekPlans
        .filter((p) => selectedSet.has(Number(p.grade)))
        .sort((a, b) => a.grade - b.grade || a.lessonNum - b.lessonNum),
    [weekPlans, selectedSet]
  );

  const ppctByGrade = useMemo(() => {
    const map: Record<GradeLevel, ReturnType<typeof getGradePpctInfo>> = {
      1: getGradePpctInfo(1, week),
      2: getGradePpctInfo(2, week),
      3: getGradePpctInfo(3, week),
      4: getGradePpctInfo(4, week),
      5: getGradePpctInfo(5, week)
    };
    return map;
  }, [week]);

  const handleToggleGrade = (g: GradeLevel) => {
    if (selectedGrades.includes(g)) {
      if (selectedGrades.length <= 1) return;
      onChangeSelectedGrades(selectedGrades.filter((x) => x !== g));
    } else {
      onChangeSelectedGrades([...selectedGrades, g].sort((a, b) => a - b));
    }
  };

  const guardGuest = (feature: string): boolean => {
    if (isGuest && onRequireAuth) {
      onRequireAuth(feature);
      return true;
    }
    return false;
  };

  const scopeLabel = formatBatchGradesShort(selectedGrades);
  const totalLessonsCount = filteredPlans.length || selectedGrades.length * 2;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header & Focused / Multi-Grade Scope Selector */}
      <div className="px-4 py-3.5 bg-slate-50/90 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                {singleGradeFocus
                  ? `Soạn & Sửa Nhanh — Khối ${selectedGrades[0] || 1} · Tuần ${week} (${totalLessonsCount} tiết PPCT)`
                  : `Chọn & Sửa Đồng Loạt — Tuần ${week} · ${scopeLabel} (${totalLessonsCount} tiết PPCT)`}
              </h3>
              <p className="text-[11px] text-slate-500">
                {singleGradeFocus
                  ? `Đang hiển thị riêng Khối ${selectedGrades[0] || 1} — các khối khác đã được ẩn gọn.`
                  : 'Chọn nhanh nhóm 3 khối hoặc cả 5 khối để sinh, đồng bộ PPCT và chỉnh sửa đồng loạt trong 1 thao tác.'}
              </p>
            </div>
          </div>

          {singleGradeFocus && onEnableMultiGradeMode && (
            <button
              type="button"
              onClick={onEnableMultiGradeMode}
              className="min-h-[34px] px-3 py-1 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 text-slate-600 text-xs font-bold transition cursor-pointer shrink-0"
              title="Mở rộng để chọn gộp nhiều khối cùng lúc"
            >
              + Gộp thêm khối khác
            </button>
          )}
        </div>

        {/* Row 1: Primary Batch Action Buttons (Equal-Width Flush Grid) */}
        {(onBatchSyncPpctSelectedGrades || onBatchGenerateSelectedGrades || onSaveBatchAndOpenExport) && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {onBatchSyncPpctSelectedGrades && (
              <button
                type="button"
                onClick={() => {
                  if (guardGuest(`Đồng bộ PPCT ${scopeLabel}`)) return;
                  onBatchSyncPpctSelectedGrades();
                }}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                title={`Đồng bộ lại đúng Tiết PPCT, Tên bài SGK và Địa chỉ tích hợp Tuần ${week} cho ${scopeLabel}`}
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Đồng bộ PPCT Tuần {week}</span>
              </button>
            )}
            {onBatchGenerateSelectedGrades && (
              <button
                type="button"
                onClick={() => {
                  if (guardGuest(`Sinh giáo án ${scopeLabel}`)) return;
                  onBatchGenerateSelectedGrades();
                }}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-2xs cursor-pointer"
                title={`Tự động sinh & chuẩn hóa ${totalLessonsCount} tiết cho ${scopeLabel}`}
              >
                <Wand2 className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span className="truncate">
                  {singleGradeFocus
                    ? `Sinh Khối ${selectedGrades[0] || 1} (${totalLessonsCount} tiết)`
                    : `Sinh đồng loạt ${selectedGrades.length} khối (${totalLessonsCount} tiết)`}
                </span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
              </button>
            )}
            {onSaveBatchAndOpenExport && (
              <button
                type="button"
                onClick={onSaveBatchAndOpenExport}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-2xs cursor-pointer"
                title="Lưu và mở thẳng bộ giáo án đã chọn ở Tab 6 để xem trước & xuất Word"
              >
                <Save className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {singleGradeFocus
                    ? `Lưu & Xuất Word (K${selectedGrades[0] || 1})`
                    : `Lưu & Xuất Word (${selectedGrades.length} khối)`}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        )}

        {/* Row 2 & Row 3: Multi-Grade Presets & K1–K5 Checkboxes — ONLY shown when NOT in singleGradeFocus */}
        {!singleGradeFocus && (
          <div className="space-y-1.5 pt-0.5">
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
              Chọn nhanh nhóm khối &amp; khối lớp cụ thể:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BATCH_GRADE_PRESETS.map((preset) => {
                const active = isSameGradeSet(selectedGrades, preset.grades);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeSelectedGrades(preset.grades)}
                    title={preset.description}
                    className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center text-center ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:text-blue-700'
                    }`}
                  >
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as GradeLevel[]).map((g) => {
                const checked = selectedSet.has(g);
                const ppct = ppctByGrade[g];
                return (
                  <label
                    key={g}
                    className={`w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer select-none transition tabular-nums ${
                      checked
                        ? 'bg-blue-50 text-blue-900 border-blue-400 font-bold'
                        : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 font-medium'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleGrade(g)}
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer shrink-0"
                    />
                    <span className="whitespace-nowrap">K{g}</span>
                    <span className="text-[11px] text-slate-500 font-semibold whitespace-nowrap">
                      (T.{ppct.periods[0]}–{ppct.periods[1]})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Row 4: Mode Switcher Tabs inside Batch Editor (4 Equal Columns) */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
        <button
          type="button"
          onClick={() => setActiveTool('overview')}
          className={`w-full min-h-[40px] px-3 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTool === 'overview'
              ? 'bg-blue-50 text-blue-800 border border-blue-300 shadow-2xs'
              : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 border border-slate-200/70'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Bảng PPCT &amp; Tên Bài ({totalLessonsCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('section')}
          className={`w-full min-h-[40px] px-3 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTool === 'section'
              ? 'bg-blue-50 text-blue-800 border border-blue-300 shadow-2xs'
              : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 border border-slate-200/70'
          }`}
        >
          <FileEdit className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Sửa Mục Hoạt Động</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('meta')}
          className={`w-full min-h-[40px] px-3 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTool === 'meta'
              ? 'bg-blue-50 text-blue-800 border border-blue-300 shadow-2xs'
              : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 border border-slate-200/70'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Thông Tin Chung ({selectedGrades.length}K)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('find_replace')}
          className={`w-full min-h-[40px] px-3 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTool === 'find_replace'
              ? 'bg-blue-50 text-blue-800 border border-blue-300 shadow-2xs'
              : 'bg-slate-50/70 text-slate-600 hover:bg-slate-100 border border-slate-200/70'
          }`}
        >
          <Replace className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Tìm &amp; Thay Thế</span>
        </button>
      </div>

      {/* Tool Content */}
      <div className={compact ? 'p-3' : 'p-4'}>
        {activeTool === 'overview' && (
          <div className="space-y-2.5">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-left">
                    <th className="px-3 py-2 w-20">Khối</th>
                    <th className="px-3 py-2 w-24">Tiết PPCT</th>
                    <th className="px-3 py-2 w-56">Chủ Đề</th>
                    <th className="px-3 py-2">Tên Bài Dạy (Sửa trực tiếp cho cả {selectedGrades.length} khối)</th>
                    <th className="px-3 py-2 w-32 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPlans.map((plan) => (
                    <tr key={`${plan.grade}_${plan.lessonNum}_${plan.week}`} className="hover:bg-blue-50/35">
                      <td className="px-3 py-2 font-extrabold text-slate-900 whitespace-nowrap">
                        Khối {plan.grade}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-bold tabular-nums">
                          Tiết {plan.lessonNum}
                        </span>
                      </td>
                      <td className="px-3 py-1.5">
                        {onUpdateSinglePlanTitleTopic && !isGuest ? (
                          <input
                            type="text"
                            value={plan.topic}
                            onChange={(e) =>
                              onUpdateSinglePlanTitleTopic(
                                plan.grade as GradeLevel,
                                plan.lessonNum,
                                e.target.value,
                                plan.title
                              )
                            }
                            className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-400 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none"
                          />
                        ) : (
                          <span className="font-semibold text-slate-700">{plan.topic}</span>
                        )}
                      </td>
                      <td className="px-3 py-1.5">
                        {onUpdateSinglePlanTitleTopic && !isGuest ? (
                          <input
                            type="text"
                            value={plan.title}
                            onChange={(e) =>
                              onUpdateSinglePlanTitleTopic(
                                plan.grade as GradeLevel,
                                plan.lessonNum,
                                plan.topic,
                                e.target.value
                              )
                            }
                            className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-400 rounded-lg px-2 py-1 text-xs font-bold text-blue-950 focus:outline-none"
                          />
                        ) : (
                          <span className="font-bold text-slate-900">{plan.title}</span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 text-right whitespace-nowrap">
                        {onInspectSinglePlan && (
                          <button
                            type="button"
                            onClick={() => onInspectSinglePlan(plan.grade as GradeLevel, plan.lessonNum)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-[11px] font-bold transition cursor-pointer"
                          >
                            Mở bảng 4 cột
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                Đổi <strong>Tuần học</strong> ở phía trên sẽ tự động nhảy đúng <strong>Tiết PPCT ({(week - 1) * 2 + 1}, {(week - 1) * 2 + 2})</strong> và tên bài SGK cho toàn bộ {scopeLabel}.
              </span>
            </p>
          </div>
        )}

        {activeTool === 'section' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  1. Chọn mục hoạt động cần sửa đồng loạt:
                </label>
                <select
                  value={sectionTarget}
                  onChange={(e) => setSectionTarget(e.target.value as BatchSectionTarget)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  {BATCH_SECTION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  2. Cột áp dụng trong bảng 4 cột:
                </label>
                <select
                  value={sectionColumn}
                  onChange={(e) => setSectionColumn(e.target.value as 'content' | 'lvd' | 'gv' | 'hs')}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="content">Cột 1: Nội dung</option>
                  <option value="lvd">Cột 2: LVĐ (Thời gian / Số lần)</option>
                  <option value="gv">Cột 3: Hoạt động của GV</option>
                  <option value="hs">Cột 4: Hoạt động của HS</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  3. Hình thức cập nhật:
                </label>
                <select
                  value={sectionMode}
                  onChange={(e) => setSectionMode(e.target.value as 'replace' | 'append')}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="append">Chèn thêm vào cuối mục (giữ nội dung cũ)</option>
                  <option value="replace">Ghi đè toàn bộ nội dung mục này</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Nội dung cần cập nhật đồng loạt cho {scopeLabel} ({totalLessonsCount} tiết):
              </label>
              <textarea
                rows={3}
                value={sectionText}
                onChange={(e) => setSectionText(e.target.value)}
                placeholder="Ví dụ: - GV nhắc HS kiểm tra dây giày, giữ khoảng cách an toàn, thu dọn dụng cụ và vệ sinh sân tập sạch sẽ."
                className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-blue-500 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Áp dụng tức thì cho tất cả {totalLessonsCount} tiết của <strong>{scopeLabel}</strong> (Tuần {week}).
              </span>
              <button
                type="button"
                disabled={!sectionText.trim()}
                onClick={() => {
                  if (guardGuest(`Sửa đồng loạt mục ${sectionTarget} cho ${scopeLabel}`)) return;
                  onApplyBatchSectionEdit({
                    sectionTarget,
                    column: sectionColumn,
                    mode: sectionMode,
                    text: sectionText
                  });
                  setSectionText('');
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                <span>Áp dụng đồng loạt ({selectedGrades.length} khối · {totalLessonsCount} tiết)</span>
              </button>
            </div>
          </div>
        )}

        {activeTool === 'meta' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Thời gian thực hiện chung:
                </label>
                <input
                  type="text"
                  value={batchDateRange}
                  onChange={(e) => setBatchDateRange(e.target.value)}
                  placeholder="VD: Từ ngày 09–13 tháng 11 năm 2026"
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Địa điểm tập luyện chung:
                </label>
                <input
                  type="text"
                  value={batchLocation}
                  onChange={(e) => setBatchLocation(e.target.value)}
                  placeholder="VD: Sân trường sạch sẽ, bằng phẳng, an toàn."
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Thiết bị, đồ dùng GV chung:
                </label>
                <input
                  type="text"
                  value={batchTeacherTools}
                  onChange={(e) => setBatchTeacherTools(e.target.value)}
                  placeholder="VD: SGK GDTC, còi, tranh ảnh, dụng cụ TL..."
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Yêu cầu giảm tải cho Học sinh khuyết tật (để trống nếu giữ nguyên):
              </label>
              <textarea
                rows={2}
                value={batchDisabledNote}
                onChange={(e) => setBatchDisabledNote(e.target.value)}
                placeholder="Ví dụ: Giảm nhẹ yêu cầu kỹ thuật và cường độ vận động, khích lệ HS hòa nhập tham gia phù hợp thể lực..."
                className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-blue-500 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                disabled={!batchDateRange.trim() && !batchLocation.trim() && !batchTeacherTools.trim() && !batchDisabledNote.trim()}
                onClick={() => {
                  if (guardGuest(`Cập nhật thông tin chung đồng loạt cho ${scopeLabel}`)) return;
                  onApplyBatchMetaEdit({
                    dateRange: batchDateRange.trim() || undefined,
                    location: batchLocation.trim() || undefined,
                    teacherTools: batchTeacherTools.trim() || undefined,
                    disabledStudentsSpecial: batchDisabledNote.trim() || undefined
                  });
                  setBatchDateRange('');
                  setBatchLocation('');
                  setBatchTeacherTools('');
                  setBatchDisabledNote('');
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Cập nhật đồng loạt cho {scopeLabel} ({totalLessonsCount} tiết)</span>
              </button>
            </div>
          </div>
        )}

        {activeTool === 'find_replace' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Cụm từ cần tìm (trong toàn bộ {scopeLabel}):
                </label>
                <input
                  type="text"
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  placeholder="Ví dụ: Trò chơi cũ, tên dụng cụ cũ..."
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Thay thế bằng:
                </label>
                <input
                  type="text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  placeholder="Nhập nội dung mới..."
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-blue-600"
                />
                <span>Phân biệt chữ HOA / chữ thường</span>
              </label>

              <button
                type="button"
                disabled={!findText}
                onClick={() => {
                  if (guardGuest(`Tìm và thay thế đồng loạt cho ${scopeLabel}`)) return;
                  onApplyBatchFindReplace({
                    findText,
                    replaceText,
                    caseSensitive
                  });
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Replace className="w-3.5 h-3.5" />
                <span>Thay thế đồng loạt trên {selectedGrades.length} khối ({totalLessonsCount} tiết)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
