import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Edit3,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Image as ImageIcon,
  Users,
  Check,
  ChevronDown,
  ChevronUp,
  Wand2,
  Sparkles,
  BookCheck,
  Info,
  ShieldCheck,
  MoveUp,
  MoveDown,
  Wrench
} from 'lucide-react';
import { FloatingToolsDrawer, useFloatingToolsOpenState } from './FloatingToolsDrawer';
import { MasterPlanItem, masterPlansTuan8, normalizeMasterPlan } from '../data/masterTemplateTuan8';
import { GradeLevel, LessonRow, SgkImageItem, UserCustomTemplate } from '../types/gdtc';
import { customTemplateToMasterPlan } from '../utils/documentParser';
import { SelectFormationModal } from './SelectFormationModal';
import { SelectMovementImageModal } from './SelectMovementImageModal';
import { FormationDiagram } from '../data/formationDiagrams';
import { splitColumn1ContentForMedia } from '../utils/column1MediaLayout';
import { TextCaseButtons } from './TextCaseToolbar';
import { LvdDualInput } from './LvdDualInput';

interface TabExtractSampleProps {
  currentMasterPlan: MasterPlanItem;
  setCurrentMasterPlan: React.Dispatch<React.SetStateAction<MasterPlanItem>>;
  userImages: SgkImageItem[];
  userCustomTemplates?: UserCustomTemplate[];
  activeCustomTemplateId?: string | null;
  onSelectCustomTemplate?: (tpl: UserCustomTemplate) => void;
  onUpdateCustomTemplate?: (tpl: UserCustomTemplate) => void;
  onDeleteCustomTemplate?: (id: string) => void;
  onOpenImport?: () => void;
  onApplyMasterToGenerator: (plan: MasterPlanItem) => void;
  showToast: (msg: string) => void;
  focusedGrade?: GradeLevel;
  singleGradeFocus?: boolean;
}

export const TabExtractSample: React.FC<TabExtractSampleProps> = ({
  currentMasterPlan,
  setCurrentMasterPlan,
  userImages,
  userCustomTemplates = [],
  activeCustomTemplateId = null,
  onSelectCustomTemplate,
  onUpdateCustomTemplate,
  onDeleteCustomTemplate,
  onOpenImport,
  onApplyMasterToGenerator,
  showToast,
  focusedGrade,
  singleGradeFocus = false,
}) => {
  const plan = normalizeMasterPlan(currentMasterPlan);
  const [selectedKey, setSelectedKey] = useState<string>(() =>
    singleGradeFocus && focusedGrade ? `k${focusedGrade}_t15` : 'k1_t15'
  );
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [showObjectivesAccordion, setShowObjectivesAccordion] = useState<boolean>(false);

  useEffect(() => {
    if (singleGradeFocus && focusedGrade && !selectedKey.startsWith(`k${focusedGrade}_`)) {
      const nextKey = `k${focusedGrade}_t15`;
      setSelectedKey(nextKey);
      const chosen = masterPlansTuan8[nextKey];
      if (chosen) {
        setCurrentMasterPlan(normalizeMasterPlan(chosen));
      }
    }
  }, [singleGradeFocus, focusedGrade]);

  const activeUserTemplate =
    userCustomTemplates.find((t) => t.id === activeCustomTemplateId) || null;

  // Modals for picking formation or movement image
  const [targetRowForFormation, setTargetRowForFormation] = useState<number | null>(null);
  const [targetRowForImage, setTargetRowForImage] = useState<number | null>(null);

  // Load a preset master plan from Tuần 8
  const handleSelectPreset = (key: string) => {
    setSelectedKey(key);
    const chosen = masterPlansTuan8[key];
    if (chosen) {
      setCurrentMasterPlan(normalizeMasterPlan(chosen));
      showToast(`Đã tải Giáo án mẫu Tuần 8 - Khối ${chosen.grade} (Tiết ${chosen.lessonNum})`);
    }
  };

  // Revert back to original PDF state for current selected key
  const handleResetToOriginal = () => {
    if (activeUserTemplate) {
      setCurrentMasterPlan(customTemplateToMasterPlan(activeUserTemplate));
      showToast(`Đã khôi phục nội dung gốc của mẫu người dùng "${activeUserTemplate.name}"!`);
      return;
    }
    if (
      window.confirm(
        'Khôi phục giáo án mẫu này về đúng nguyên bản 100% từ file PDF của thầy Lê Quốc Hưng (Trường TH & THCS Nghĩa Hiệp)?'
      )
    ) {
      const orig = masterPlansTuan8[selectedKey] || masterPlansTuan8.k1_t15;
      setCurrentMasterPlan(normalizeMasterPlan(orig));
      showToast('Đã khôi phục nguyên bản giáo án mẫu Tuần 8 Nghĩa Hiệp!');
    }
  };

  // Save current modifications as default template
  const handleSaveMasterTemplate = () => {
    setIsEditMode(false);
    if (activeUserTemplate && onUpdateCustomTemplate) {
      const safe = normalizeMasterPlan(currentMasterPlan);
      onUpdateCustomTemplate({
        ...activeUserTemplate,
        title: safe.title,
        topic: safe.topic,
        grade: safe.grade,
        week: safe.week,
        lessonNum: safe.lessonNum,
        rows: safe.rows,
        specialCompetencies: {
          healthCare: safe.specialCompetencies?.healthCare || '',
          basicMovement: safe.specialCompetencies?.basicMovement || '',
          sportsCompetency: safe.specialCompetencies?.sportsCompetency || '',
          disabledStudents: safe.specialCompetencies?.disabledStudents || ''
        },
        generalCompetencies: {
          autonomy: safe.generalCompetencies?.autonomy || '',
          collaboration: safe.generalCompetencies?.collaboration || '',
          problemSolving: safe.generalCompetencies?.problemSolving || '',
          disabledStudents: safe.generalCompetencies?.disabledStudents || ''
        },
        qualities: {
          diligence: safe.qualities?.diligence || '',
          honesty: safe.qualities?.honesty || '',
          responsibility: safe.qualities?.responsibility || '',
          disabledStudents: safe.qualities?.disabledStudents || ''
        },
        locationEquipment: safe.locationEquipment,
        integrations: safe.integrations,
        updatedAt: Date.now()
      });
      showToast(`✨ Đã lưu chỉnh sửa vào Mẫu mới "${activeUserTemplate.name}"!`);
      return;
    }
    showToast('✨ Đã lưu trực tiếp vào Giáo án mẫu! Các bài dạy tiếp theo sẽ tuân thủ theo mẫu này.');
  };

  // Edit table row fields
  const handleUpdateRow = (idx: number, field: keyof LessonRow, value: string) => {
    setCurrentMasterPlan((prev) => {
      const safe = normalizeMasterPlan(prev);
      const updatedRows = [...safe.rows];
      updatedRows[idx] = {
        ...updatedRows[idx],
        [field]: value,
      };
      return { ...safe, rows: updatedRows };
    });
  };

  // Add new row
  const handleAddRow = () => {
    const newRow: LessonRow = {
      content: 'Hoạt động bổ sung mới',
      lvd: "3 - 5'",
      gv: '- GV hướng dẫn nội dung.',
      hs: '- HS tập trung thực hiện.',
    };
    setCurrentMasterPlan((prev) => {
      const safe = normalizeMasterPlan(prev);
      return {
        ...safe,
        rows: [...safe.rows, newRow],
      };
    });
    showToast('Đã thêm 1 dòng hoạt động mới vào giáo án mẫu!');
  };

  // Delete row
  const handleDeleteRow = (idx: number) => {
    if (plan.rows.length <= 1) {
      showToast('Giáo án phải có ít nhất 1 dòng hoạt động!');
      return;
    }
    setCurrentMasterPlan((prev) => {
      const safe = normalizeMasterPlan(prev);
      return {
        ...safe,
        rows: safe.rows.filter((_, i) => i !== idx),
      };
    });
    showToast('Đã xóa dòng hoạt động khỏi giáo án mẫu.');
  };

  // Move row up/down
  const handleMoveRow = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= plan.rows.length) return;

    setCurrentMasterPlan((prev) => {
      const safe = normalizeMasterPlan(prev);
      const updated = [...safe.rows];
      const temp = updated[idx];
      updated[idx] = updated[targetIdx];
      updated[targetIdx] = temp;
      return { ...safe, rows: updated };
    });
  };

  // Attach formation to Column 4
  const handleSelectFormation = (rowIndex: number, formation: FormationDiagram) => {
    setCurrentMasterPlan((prev) => {
      const safe = normalizeMasterPlan(prev);
      const updatedRows = [...safe.rows];
      if (updatedRows[rowIndex]) {
        updatedRows[rowIndex] = {
          ...updatedRows[rowIndex],
          hsImgUrl: formation.svgDataUrl,
          hsImgTitle: formation.name,
        };
      }
      return { ...safe, rows: updatedRows };
    });
    showToast(`Đã gắn "${formation.name}" vào Cột Hoạt Động HS dòng ${rowIndex + 1}!`);
  };

  // Attach movement image to Column 1
  const handleSelectMovementImage = (
    rowIndex: number,
    imgUrl: string,
    title: string
  ) => {
    setCurrentMasterPlan((prev) => {
      const safe = normalizeMasterPlan(prev);
      const updatedRows = [...safe.rows];
      if (updatedRows[rowIndex]) {
        updatedRows[rowIndex] = {
          ...updatedRows[rowIndex],
          contentImgUrl: imgUrl,
          contentImgTitle: title,
        };
      }
      return { ...safe, rows: updatedRows };
    });
    showToast(`Đã gắn ảnh kỹ thuật "${title}" vào Cột Nội Dung dòng ${rowIndex + 1}!`);
  };

  // Remove attached image from Column 1 or 4
  const handleRemoveImage = (rowIndex: number, col: 'content' | 'hs') => {
    setCurrentMasterPlan((prev) => {
      const safe = normalizeMasterPlan(prev);
      const updatedRows = [...safe.rows];
      if (col === 'content') {
        delete updatedRows[rowIndex].contentImgUrl;
        delete updatedRows[rowIndex].contentImgTitle;
      } else {
        delete updatedRows[rowIndex].hsImgUrl;
        delete updatedRows[rowIndex].hsImgTitle;
      }
      return { ...safe, rows: updatedRows };
    });
    showToast('Đã gỡ ảnh khỏi dòng này.');
  };

  const [isToolsOpen, setToolsOpen, toggleTools] = useFloatingToolsOpenState('gdtc_tab3_tools_open', false);

  return (
    <div className="space-y-4 sm:space-y-6">
      <FloatingToolsDrawer
        isOpen={isToolsOpen}
        onToggleOpen={toggleTools}
        onClose={() => setToolsOpen(false)}
        storageKeyPrefix="gdtc_tab3_tools"
        title="Công Cụ Giáo Án Mẫu"
        subtitle={`Khối ${currentMasterPlan.grade} · Tiết ${currentMasterPlan.lessonNum}`}
        badgeText="Mẫu"
        icon={Wrench}
      >
        {({ closeOnMobile }) => (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                if (isEditMode) {
                  handleSaveMasterTemplate();
                } else {
                  setIsEditMode(true);
                  showToast('Đã bật chế độ Sửa Trực Tiếp. Bạn có thể gõ chỉnh sửa mọi ô trong bảng!');
                }
              }}
              className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-2xs cursor-pointer ${
                isEditMode
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              {isEditMode ? (
                <>
                  <Save className="w-4 h-4 shrink-0" />
                  <span>Lưu Thay Đổi Vào Mẫu</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Sửa Trực Tiếp Vào Mẫu</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                closeOnMobile();
                onApplyMasterToGenerator(currentMasterPlan);
                showToast('Đã chuyển sang Tab Sinh Giáo Án với mẫu chuẩn này!');
              }}
              className="w-full min-h-[38px] bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
            >
              <Wand2 className="w-4 h-4 shrink-0" />
              <span>Sinh Giáo Án Tuần Tiếp</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleAddRow}
                className="min-h-[36px] bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Thêm dòng</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  closeOnMobile();
                  handleResetToOriginal();
                }}
                className="min-h-[36px] text-slate-700 border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Khôi phục gốc</span>
              </button>
            </div>

            {onOpenImport && (
              <button
                type="button"
                onClick={() => {
                  closeOnMobile();
                  onOpenImport();
                }}
                className="w-full min-h-[38px] bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Nạp &amp; Phân Tích Mẫu Mới</span>
              </button>
            )}
          </div>
        )}
      </FloatingToolsDrawer>

      {/* Top Banner & Control Center */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-blue-100 text-blue-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              Mẫu Mặc Định Hệ Thống
            </span>
            <span className="text-slate-400 text-xs">•</span>
            <span className="text-slate-600 text-xs font-semibold">
              Trường TH & THCS Nghĩa Hiệp (Lê Quốc Hưng)
            </span>
          </div>

          <h2 className="text-base font-bold text-slate-900 mt-1 flex items-center gap-2">
            <FileSpreadsheet className="text-blue-600 w-5 h-5 shrink-0" />
            Giáo Án Mẫu Mặc Định & Công Cụ Sửa Trực Tiếp
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Bộ giáo án này là <strong>chuẩn mực mặc định</strong> dùng để sinh giáo án mới cho các tuần tiếp theo. Mọi chỉnh sửa ở đây sẽ được kế thừa toàn vẹn.
          </p>
        </div>

        {/* Master Selector & Equal-Width Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 w-full lg:w-[580px] shrink-0">
          <select
            value={selectedKey}
            onChange={(e) => handleSelectPreset(e.target.value)}
            className="sm:col-span-6 w-full min-h-[40px] bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold rounded-xl px-3 py-2 focus:border-blue-500 focus:outline-none"
          >
            {[
              { key: 'k1_t15', grade: 1, label: 'Khối 1 · Tiết 15: Vươn thở, Tay (Tiết 1)' },
              { key: 'k1_t16', grade: 1, label: 'Khối 1 · Tiết 16: Vươn thở, Tay (Tiết 2)' },
              { key: 'k2_t15', grade: 2, label: 'Khối 2 · Tiết 15: Động tác vươn thở và động tác tay (Tiết 1)' },
              { key: 'k2_t16', grade: 2, label: 'Khối 2 · Tiết 16: Động tác vươn thở và động tác tay (Tiết 2)' },
              { key: 'k3_t15', grade: 3, label: 'Khối 3 · Tiết 15: Đi đều, Đứng lại (Tiết 3)' },
              { key: 'k3_t16', grade: 3, label: 'Khối 3 · Tiết 16: Đi đều, Đứng lại (Tiết 4 - Ôn tập)' },
              { key: 'k4_t15', grade: 4, label: 'Khối 4 · Tiết 15: Động tác vươn thở, tay với vòng (Tiết 1)' },
              { key: 'k4_t16', grade: 4, label: 'Khối 4 · Tiết 16: Động tác vươn thở, tay với vòng (Tiết 2)' },
              { key: 'k5_t15', grade: 5, label: 'Khối 5 · Tiết 15: Vươn thở, Tay, Chân với gậy (Tiết 1)' },
              { key: 'k5_t16', grade: 5, label: 'Khối 5 · Tiết 16: Vươn thở, Tay, Chân với gậy (Tiết 2)' }
            ]
              .filter((opt) => !(singleGradeFocus && focusedGrade) || opt.grade === focusedGrade)
              .map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
          </select>

          <div className="sm:col-span-6 grid grid-cols-2 gap-2">
            {/* Toggle Edit Mode + Floating Tools Button */}
            <button
              type="button"
              onClick={() => {
                if (isEditMode) {
                  handleSaveMasterTemplate();
                } else {
                  setIsEditMode(true);
                  showToast('Đã bật chế độ Sửa Trực Tiếp. Bạn có thể gõ chỉnh sửa mọi ô trong bảng!');
                }
              }}
              className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-2xs whitespace-nowrap cursor-pointer ${
                isEditMode
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              {isEditMode ? (
                <>
                  <Save className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Lưu Mẫu</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span className="truncate">Sửa Mẫu</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTools}
              aria-expanded={isToolsOpen}
              className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                isToolsOpen
                  ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isToolsOpen ? 'Ẩn công cụ' : 'Công cụ Mẫu'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* User Imported Custom Templates Card */}
      {userCustomTemplates.length > 0 && (
        <div className="bg-white rounded-2xl border border-indigo-200 shadow-xs p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Mẫu giáo án mới từ người dùng ({userCustomTemplates.length})</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Các giáo án thầy/cô vừa nạp và phân tích đa nhiệm (giữ nguyên toàn bộ 4 phần I–IV và bảng 4 cột). Chọn một mẫu để xem, sửa trực tiếp hoặc sinh bài mới.
              </p>
            </div>
            {onOpenImport && (
              <button
                type="button"
                onClick={onOpenImport}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 transition shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Nạp thêm mẫu mới
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {userCustomTemplates.map((tpl) => {
              const isActive = tpl.id === activeCustomTemplateId;
              return (
                <div
                  key={tpl.id}
                  className={`rounded-xl border p-3 transition flex flex-col justify-between gap-2 ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-50/60 shadow-xs'
                      : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate" title={tpl.name}>
                        {tpl.name}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 shrink-0">
                        K{tpl.grade} · T{tpl.week} · Tiết {tpl.lessonNum}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate" title={tpl.title}>
                      {tpl.title}
                    </p>
                    <p className="text-[10.5px] text-slate-500 tabular-nums">
                      Nguồn: {tpl.sourceFileName} · {tpl.rows.length} hoạt động · {tpl.detectedSections.length} mục CV 5512
                    </p>
                    {tpl.analysisNotes && tpl.analysisNotes.length > 0 && (
                      <p className="text-[10.5px] text-indigo-700 line-clamp-1">{tpl.analysisNotes.join(' · ')}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectCustomTemplate) {
                          onSelectCustomTemplate(tpl);
                        } else {
                          setCurrentMasterPlan(customTemplateToMasterPlan(tpl));
                        }
                        showToast(`Đã mở mẫu người dùng "${tpl.name}" để xem & chỉnh sửa.`);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      {isActive ? <Check className="w-3 h-3" /> : <Edit3 className="w-3 h-3" />}
                      <span>{isActive ? 'Đang hiển thị' : 'Xem & Sửa mẫu'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const mp = customTemplateToMasterPlan(tpl);
                          onApplyMasterToGenerator(mp);
                          showToast(`Đã nạp mẫu "${tpl.name}" vào Tab 5 để sinh giáo án!`);
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center gap-1"
                      >
                        <Wand2 className="w-3 h-3" /> Dùng mẫu này
                      </button>
                      {onDeleteCustomTemplate && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomTemplate(tpl.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          title="Xóa mẫu người dùng này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Edit Mode Notice Bar */}
      {isEditMode && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Chế độ Sửa Trực Tiếp đang bật:</strong> Bạn có thể sửa trực tiếp văn bản trong 4 cột, gắn thêm hình ảnh kỹ thuật SGK, hoặc đổi sơ đồ đội hình. Nhớ bấm nút <strong>Lưu Thay Đổi</strong> sau khi chỉnh sửa.
            </span>
          </div>
          <button
            onClick={handleAddRow}
            className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded-lg font-semibold flex items-center gap-1 text-[11px] shrink-0"
          >
            <Plus className="w-3 h-3" /> Thêm Dòng Hoạt Động
          </button>
        </div>
      )}

      {/* Accordion: Header & Objectives Editor */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <button
          onClick={() => setShowObjectivesAccordion(!showObjectivesAccordion)}
          className="w-full p-4 bg-slate-50 hover:bg-slate-100/70 border-b border-slate-200 flex justify-between items-center text-left transition"
        >
          <div className="flex items-center gap-2">
            <BookCheck className="w-4 h-4 text-blue-600" />
            <span className="font-bold text-xs text-slate-800">
              I. YÊU CẦU CẦN ĐẠT & TÍCH HỢP NĂNG LỰC SỐ ({plan.integrations.digitalSkill})
            </span>
            <span className="text-[11px] bg-blue-100 text-blue-800 font-semibold px-2 py-0.5 rounded">
              Chuẩn GDPT 2018
            </span>
          </div>
          <div className="flex items-center gap-1 text-slate-500 text-xs font-medium">
            <span>{showObjectivesAccordion ? 'Thu gọn' : 'Xem & Sửa Mục Tiêu'}</span>
            {showObjectivesAccordion ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {showObjectivesAccordion && (
          <div className="p-5 space-y-4 text-xs bg-white">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Năng lực đặc thù */}
              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-900 text-xs">1. Năng lực đặc thù</h4>
                {isEditMode ? (
                  <>
                    <label className="block text-[11px] text-slate-600 font-medium">
                      Chăm sóc sức khỏe:
                    </label>
                    <textarea
                      rows={2}
                      value={plan.specialCompetencies.healthCare}
                      onChange={(e) =>
                        setCurrentMasterPlan((prev) => {
                          const safe = normalizeMasterPlan(prev);
                          return {
                            ...safe,
                            specialCompetencies: {
                              ...safe.specialCompetencies,
                              healthCare: e.target.value,
                            },
                          };
                        })
                      }
                      className="w-full text-xs p-2 rounded-lg border border-slate-300"
                    />

                    <label className="block text-[11px] text-slate-600 font-medium mt-1">
                      Vận động cơ bản & Thể dục thể thao:
                    </label>
                    <textarea
                      rows={2}
                      value={plan.specialCompetencies.basicMovement}
                      onChange={(e) =>
                        setCurrentMasterPlan((prev) => {
                          const safe = normalizeMasterPlan(prev);
                          return {
                            ...safe,
                            specialCompetencies: {
                              ...safe.specialCompetencies,
                              basicMovement: e.target.value,
                            },
                          };
                        })
                      }
                      className="w-full text-xs p-2 rounded-lg border border-slate-300"
                    />
                  </>
                ) : (
                  <ul className="list-disc pl-4 space-y-1 text-slate-700 text-[11.5px]">
                    <li>{plan.specialCompetencies.healthCare}</li>
                    <li>{plan.specialCompetencies.basicMovement}</li>
                    <li>{plan.specialCompetencies.sportsCompetency}</li>
                  </ul>
                )}
              </div>

              {/* Tích hợp năng lực số & KNS */}
              <div className="space-y-2 p-3 bg-blue-50/60 rounded-xl border border-blue-200">
                <h4 className="font-bold text-blue-900 text-xs">
                  4. Tích Hợp Năng Lực Số & Kỹ Năng Sống
                </h4>
                {isEditMode ? (
                  <>
                    <label className="block text-[11px] text-blue-800 font-medium">
                      Mã Năng Lực Số (ví dụ: 3.1TC1a hoặc 1.1TC1a):
                    </label>
                    <input
                      type="text"
                      value={plan.integrations.digitalSkill}
                      onChange={(e) =>
                        setCurrentMasterPlan((prev) => {
                          const safe = normalizeMasterPlan(prev);
                          return {
                            ...safe,
                            integrations: { ...safe.integrations, digitalSkill: e.target.value },
                          };
                        })
                      }
                      className="w-full text-xs p-2 rounded-lg border border-blue-300 bg-white"
                    />

                    <label className="block text-[11px] text-blue-800 font-medium mt-1">
                      Mô tả nội dung tích hợp số:
                    </label>
                    <textarea
                      rows={2}
                      value={plan.integrations.digitalDescription}
                      onChange={(e) =>
                        setCurrentMasterPlan((prev) => {
                          const safe = normalizeMasterPlan(prev);
                          return {
                            ...safe,
                            integrations: {
                              ...safe.integrations,
                              digitalDescription: e.target.value,
                            },
                          };
                        })
                      }
                      className="w-full text-xs p-2 rounded-lg border border-blue-300 bg-white"
                    />
                  </>
                ) : (
                  <div className="space-y-1 text-slate-700 text-[11.5px]">
                    <p>
                      <strong>- Tích hợp năng lực số ({plan.integrations.digitalSkill}):</strong>{' '}
                      {plan.integrations.digitalDescription}
                    </p>
                    <p>
                      <strong>- Kỹ năng sống:</strong> {plan.integrations.lifeSkills}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main 4-Column Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-xs flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              Tiến Trình Giảng Dạy 4 Cột Quy Chuẩn (Công văn 5512)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {plan.title} · Khối {plan.grade} · Tiết {plan.lessonNum}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 font-medium">
              {plan.rows.length} mục hoạt động
            </span>
            {isEditMode && (
              <button
                onClick={handleAddRow}
                className="bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm Dòng
              </button>
            )}
          </div>
        </div>

        {/* Mobile Stacked Activity Cards (< md) */}
        <div className="md:hidden divide-y divide-slate-200 bg-slate-50/40">
          {plan.rows.map((row, idx) => (
            <article key={`ext_m_${idx}`} className="p-3.5 bg-white space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-bold tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-900">Hoạt động {idx + 1}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {!isEditMode && row.lvd && (
                    <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
                      LVĐ: {row.lvd}
                    </span>
                  )}
                  {isEditMode && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveRow(idx, 'up')}
                        disabled={idx === 0}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveRow(idx, 'down')}
                        disabled={idx === currentMasterPlan.rows.length - 1}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(idx)}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Nội dung */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-blue-700 block">1. Nội dung / Kỹ thuật động tác</span>
                {isEditMode ? (
                  <div className="space-y-2">
                    <textarea
                      rows={4}
                      value={row.content}
                      onChange={(e) => handleUpdateRow(idx, 'content', e.target.value)}
                      className="w-full p-2.5 text-[13px] leading-relaxed rounded-xl border border-slate-300 font-medium focus:border-blue-500 focus:outline-none"
                    />
                    <LvdDualInput
                      value={row.lvd}
                      onChange={(nextVal) => handleUpdateRow(idx, 'lvd', nextVal)}
                      layout="row"
                      variant="slate"
                    />
                    <button
                      type="button"
                      onClick={() => setTargetRowForImage(idx)}
                      className="w-full min-h-[38px] bg-emerald-50 text-emerald-800 border border-emerald-300 py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                      {row.contentImgUrl ? 'Đổi ảnh kỹ thuật Cột 1' : '+ Gắn ảnh kỹ thuật Cột 1'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 text-[13px] leading-relaxed font-semibold text-slate-900">
                    {splitColumn1ContentForMedia(
                      row.content,
                      row.contentImgUrl
                        ? [{ id: `smp_m_${idx}`, url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh kỹ thuật động tác' }]
                        : []
                    ).map((seg, sIdx) =>
                      seg.type === 'text' ? (
                        <div key={`sm_txt_${sIdx}`} className="whitespace-pre-line">
                          {seg.text}
                        </div>
                      ) : (
                        <div key={`sm_img_${sIdx}`} className="space-y-1.5">
                          {seg.images.map((im, iIdx) => (
                            <div key={im.id || iIdx} className="p-2 bg-slate-50 rounded-xl border border-slate-200 text-center">
                              <img
                                src={im.url}
                                alt={im.title || 'Ảnh kỹ thuật động tác'}
                                className="max-h-44 w-auto mx-auto object-contain rounded"
                              />
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </div>
                )}

                {isEditMode && row.contentImgUrl && (
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 relative text-center">
                    <img
                      src={row.contentImgUrl}
                      alt={row.contentImgTitle || 'Ảnh kỹ thuật động tác'}
                      className="max-h-44 w-auto mx-auto object-contain rounded"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx, 'content')}
                      className="absolute top-1.5 right-1.5 bg-red-600 text-white p-1.5 rounded-lg shadow"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Hoạt động GV */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <span className="text-[11px] font-bold text-emerald-800 block">2. Hoạt động của Giáo viên</span>
                {isEditMode ? (
                  <textarea
                    rows={5}
                    value={row.gv}
                    onChange={(e) => handleUpdateRow(idx, 'gv', e.target.value)}
                    className="w-full p-2.5 text-[13px] leading-relaxed rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:outline-none"
                  />
                ) : (
                  <div className="whitespace-pre-line text-[13px] leading-relaxed text-slate-800">{row.gv}</div>
                )}
              </div>

              {/* Hoạt động HS & Sơ đồ */}
              <div className="p-3 rounded-xl bg-blue-50/40 border border-blue-200/70 space-y-2">
                <span className="text-[11px] font-bold text-indigo-800 block">3. Hoạt động của Học sinh &amp; Sơ đồ đội hình</span>
                {isEditMode ? (
                  <div className="space-y-2">
                    <textarea
                      rows={4}
                      value={row.hs}
                      onChange={(e) => handleUpdateRow(idx, 'hs', e.target.value)}
                      className="w-full p-2.5 text-[13px] leading-relaxed rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setTargetRowForFormation(idx)}
                      className="w-full min-h-[38px] bg-blue-50 text-blue-800 border border-blue-300 py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5 text-blue-600" />
                      {row.hsImgUrl ? 'Đổi sơ đồ đội hình Cột 4' : '+ Gắn sơ đồ đội hình Cột 4'}
                    </button>
                  </div>
                ) : (
                  <div className="whitespace-pre-line text-[13px] leading-relaxed text-slate-800">{row.hs}</div>
                )}

                {row.hsImgUrl && (
                  <div className="p-2 bg-white rounded-xl border border-slate-200 relative text-center">
                    <img
                      src={row.hsImgUrl}
                      alt={row.hsImgTitle || 'Sơ đồ đội hình'}
                      className="max-h-44 w-auto mx-auto object-contain rounded"
                    />
                    {row.hsImgTitle && (
                      <p className="text-[11px] text-slate-600 font-medium mt-1">{row.hsImgTitle}</p>
                    )}
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx, 'hs')}
                        className="absolute top-1.5 right-1.5 bg-red-600 text-white p-1.5 rounded-lg shadow"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* Desktop & Tablet 4-Column Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-700 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="p-3 w-6 text-center text-slate-400">STT</th>
                <th className="p-3 w-1/4">Cột 1: Nội Dung / Kỹ Thuật Động Tác</th>
                <th className="p-3 w-20 text-center">Cột 2: LVĐ</th>
                <th className="p-3 w-1/3">Cột 3: Hoạt Động của Giáo Viên</th>
                <th className="p-3 w-1/3">Cột 4: Hoạt Động của Học Sinh & Sơ Đồ Đội Hình</th>
                {isEditMode && <th className="p-3 w-20 text-center">Thao Tác</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 text-slate-700">
              {plan.rows.map((row, idx) => (
                <tr
                  key={idx}
                  className={`hover:bg-slate-50/70 transition ${
                    isEditMode ? 'bg-amber-50/20' : ''
                  }`}
                >
                  {/* STT */}
                  <td className="p-3 text-center font-bold text-slate-400 align-top">
                    {idx + 1}
                  </td>

                  {/* Cột 1: Nội dung */}
                  <td className="p-3 align-top">
                    {isEditMode ? (
                      <div className="space-y-1.5">
                        <div className="flex justify-end">
                          <TextCaseButtons />
                        </div>
                        <textarea
                          rows={4}
                          value={row.content}
                          onChange={(e) => handleUpdateRow(idx, 'content', e.target.value)}
                          className="w-full p-2 text-xs rounded-lg border border-slate-300 font-medium focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          onClick={() => setTargetRowForImage(idx)}
                          className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 py-1 px-2 rounded-md text-[10.5px] font-semibold flex items-center justify-center gap-1 transition"
                        >
                          <ImageIcon className="w-3 h-3 text-emerald-600" />
                          {row.contentImgUrl ? 'Đổi ảnh kỹ thuật Cột 1' : '+ Gắn ảnh kỹ thuật Cột 1'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2 leading-relaxed font-semibold text-slate-900">
                        {splitColumn1ContentForMedia(
                          row.content,
                          row.contentImgUrl
                            ? [{ id: `smp_d_${idx}`, url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh kỹ thuật động tác' }]
                            : []
                        ).map((seg, sIdx) =>
                          seg.type === 'text' ? (
                            <div key={`sd_txt_${sIdx}`} className="whitespace-pre-line">
                              {seg.text}
                            </div>
                          ) : (
                            <div key={`sd_img_${sIdx}`} className="space-y-1.5">
                              {seg.images.map((im, iIdx) => (
                                <div key={im.id || iIdx} className="p-2 bg-slate-50 rounded-xl border border-slate-200 text-center">
                                  <img
                                    src={im.url}
                                    alt={im.title || 'Ảnh kỹ thuật động tác'}
                                    className="max-h-36 w-full object-contain rounded"
                                  />
                                </div>
                              ))}
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {/* Image preview in Column 1 (Edit Mode Only — View Mode renders immediately under heading above) */}
                    {isEditMode && row.contentImgUrl && (
                      <div className="mt-2.5 p-2 bg-slate-50 rounded-xl border border-slate-200 relative group">
                        <img
                          src={row.contentImgUrl}
                          alt={row.contentImgTitle || 'Ảnh kỹ thuật động tác'}
                          className="max-h-36 w-full object-contain rounded"
                        />
                        <button
                          onClick={() => handleRemoveImage(idx, 'content')}
                          className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition shadow"
                          title="Xóa ảnh khỏi cột"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </td>

                  {/* Cột 2: LVĐ */}
                  <td className="p-3 text-center align-top font-semibold text-slate-800">
                    {isEditMode ? (
                      <LvdDualInput
                        value={row.lvd}
                        onChange={(nextVal) => handleUpdateRow(idx, 'lvd', nextVal)}
                        layout="stacked"
                        variant="slate"
                      />
                    ) : (
                      <span className="bg-slate-100 px-2 py-1 rounded-md text-[11px] font-bold block whitespace-pre-line">
                        {(row.lvd || '').trim()}
                      </span>
                    )}
                  </td>

                  {/* Cột 3: Hoạt động GV */}
                  <td className="p-3 align-top leading-relaxed text-slate-800">
                    {isEditMode ? (
                      <div className="space-y-1.5">
                        <div className="flex justify-end">
                          <TextCaseButtons />
                        </div>
                        <textarea
                          rows={5}
                          value={row.gv}
                          onChange={(e) => handleUpdateRow(idx, 'gv', e.target.value)}
                          className="w-full p-2 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="whitespace-pre-line">{row.gv}</div>
                    )}
                  </td>

                  {/* Cột 4: Hoạt động HS & Sơ đồ đội hình */}
                  <td className="p-3 align-top leading-relaxed text-slate-800">
                    {isEditMode ? (
                      <div className="space-y-1.5">
                        <div className="flex justify-end">
                          <TextCaseButtons />
                        </div>
                        <textarea
                          rows={4}
                          value={row.hs}
                          onChange={(e) => handleUpdateRow(idx, 'hs', e.target.value)}
                          className="w-full p-2 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          onClick={() => setTargetRowForFormation(idx)}
                          className="w-full bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 py-1 px-2 rounded-md text-[10.5px] font-semibold flex items-center justify-center gap-1 transition"
                        >
                          <Users className="w-3 h-3 text-blue-600" />
                          {row.hsImgUrl ? 'Đổi sơ đồ đội hình Cột 4' : '+ Gắn sơ đồ đội hình Cột 4'}
                        </button>
                      </div>
                    ) : (
                      <div className="whitespace-pre-line">{row.hs}</div>
                    )}

                    {/* Formation Diagram preview in Column 4 */}
                    {row.hsImgUrl && (
                      <div className="mt-2.5 p-2 bg-slate-50 rounded-xl border border-slate-200 relative group">
                        <img
                          src={row.hsImgUrl}
                          alt={row.hsImgTitle || 'Sơ đồ đội hình'}
                          className="max-h-36 w-full object-contain rounded"
                        />
                        {row.hsImgTitle && (
                          <p className="text-[10px] text-slate-600 font-medium text-center mt-1">
                            {row.hsImgTitle}
                          </p>
                        )}
                        {isEditMode && (
                          <button
                            onClick={() => handleRemoveImage(idx, 'hs')}
                            className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition shadow"
                            title="Xóa sơ đồ khỏi cột"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Action Buttons in Edit Mode */}
                  {isEditMode && (
                    <td className="p-3 text-center align-top space-y-1.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleMoveRow(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                          title="Lên trên"
                        >
                          <MoveUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveRow(idx, 'down')}
                          disabled={idx === currentMasterPlan.rows.length - 1}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                          title="Xuống dưới"
                        >
                          <MoveDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => handleDeleteRow(idx)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition"
                        title="Xóa dòng này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer info & signatures */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-between items-center text-xs text-slate-600 gap-3">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-800">
              Duyệt BGH: {plan.signatures.bgh}
            </span>
            <span>•</span>
            <span className="font-semibold text-slate-800">
              Tổ trưởng: {plan.signatures.headTeacher}
            </span>
            <span>•</span>
            <span className="font-semibold text-slate-800">
              GV: {plan.signatures.teacher}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onApplyMasterToGenerator(plan);
                showToast('Đã nạp giáo án mẫu này vào Trình Tạo Bài Dạy Mới!');
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded-xl font-semibold shadow-2xs transition flex items-center gap-1.5"
            >
              <Wand2 className="w-3.5 h-3.5" /> Sử Dụng Mẫu Này Để Sinh Tuần Tiếp Theo
            </button>
          </div>
        </div>
      </div>

      {/* Select Formation Modal */}
      {targetRowForFormation !== null && (
        <SelectFormationModal
          isOpen={true}
          onClose={() => setTargetRowForFormation(null)}
          targetRowIndex={targetRowForFormation}
          grade={plan.grade}
          libraryImages={userImages}
          onSelectFormation={handleSelectFormation}
        />
      )}

      {/* Select Movement Image Modal */}
      {targetRowForImage !== null && (
        <SelectMovementImageModal
          isOpen={true}
          onClose={() => setTargetRowForImage(null)}
          targetRowIndex={targetRowForImage}
          userImages={userImages}
          onSelectImage={handleSelectMovementImage}
        />
      )}
    </div>
  );
};
