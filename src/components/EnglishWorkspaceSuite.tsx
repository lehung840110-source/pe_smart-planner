import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileCheck,
  FileText,
  FlaskConical,
  Globe,
  GraduationCap,
  Images,
  Languages,
  Layers,
  Loader2,
  Mail,
  MessageSquareHeart,
  MoveDown,
  MoveUp,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  ScanLine,
  School,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import {
  ENGLISH_PE_SCENARIOS,
  EnglishFormationKind,
  EnglishLessonPlan,
  EnglishLessonRow,
  EnglishPeLevel,
  EnglishPeScenario,
  EnglishPhaseType,
  SECONDARY_SPORTS,
  buildEnglishFormationSvgMarkup,
  buildEnglishSecondaryLesson,
  exportEnglishLessonPlanToWord
} from '../data/englishPeCurriculum';
import {
  CountryCurriculumUnit,
  SeaCountryCurriculum,
  buildCountryAlignedLesson
} from '../data/seaPeCurricula';
import { getAppStateDB, setAppStateDB } from '../utils/db';
import { SchoolSettings, SgkImageItem } from '../types/gdtc';
import { RelaxMusicInlineBar } from './RelaxMusicInlineBar';
import { requestQuickTranslate } from './EnglishQuickTranslatePopover';

const FORMATION_OPTIONS: Array<{ value: EnglishFormationKind; label: string }> = [
  { value: 'four_rows', label: '4-Row Staggered Formation' },
  { value: 'semi_circle', label: 'Semi-Circle Demo Arc' },
  { value: 'circle', label: 'Open Circle Warm-Up' },
  { value: 'two_facing', label: 'Facing Partner Lines' },
  { value: 'relay_lanes', label: '4-Lane Relay / Squad Grid' }
];

const PHASE_OPTIONS: EnglishPhaseType[] = [
  'Warm-up',
  'Skill Exploration',
  'Practice & Games',
  'Cool-down'
];

const FormationDiagramPreview: React.FC<{
  kind: EnglishFormationKind;
  label: string;
  className?: string;
}> = ({ kind, label, className = 'w-full max-w-[190px] mx-auto' }) => {
  const src = useMemo(
    () =>
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        buildEnglishFormationSvgMarkup(kind, label)
      )}`,
    [kind, label]
  );
  return (
    <img
      src={src}
      alt={label}
      className={`${className} rounded-lg border border-slate-200 bg-white`}
    />
  );
};

// ============================================================================
// 1. TAB 5: PURE ENGLISH LESSON PLANNER
// ============================================================================
interface EnglishLessonPlannerProps {
  plan: EnglishLessonPlan;
  onChangePlan: (next: EnglishLessonPlan) => void;
  onSelectGradeWeek: (grade: number, week: number, period: number) => void;
  onRegenerate: () => void;
  onGoToExport: () => void;
  onGoToScenarios: () => void;
  onGoToVisuals: () => void;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
  schoolSettings: SchoolSettings;
  activeCountry?: SeaCountryCurriculum;
  onOpenCountrySelector?: () => void;
  onLoadCountryUnit?: (unit: CountryCurriculumUnit, level: EnglishPeLevel) => void;
  showToast: (msg: string) => void;
}

export const EnglishLessonPlanner: React.FC<EnglishLessonPlannerProps> = ({
  plan,
  onChangePlan,
  onSelectGradeWeek,
  onRegenerate,
  onGoToExport,
  onGoToScenarios,
  onGoToVisuals,
  onOpenRelaxLounge,
  schoolSettings,
  activeCountry,
  onOpenCountrySelector,
  onLoadCountryUnit,
  showToast
}) => {
  const updateRow = (rowId: string, patch: Partial<EnglishLessonRow>) => {
    onChangePlan({
      ...plan,
      rows: plan.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r))
    });
  };

  const moveRow = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= plan.rows.length) return;
    const copy = [...plan.rows];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onChangePlan({ ...plan, rows: copy });
  };

  const deleteRow = (rowId: string) => {
    if (plan.rows.length <= 1) {
      showToast('A lesson plan needs at least 1 activity row.');
      return;
    }
    onChangePlan({ ...plan, rows: plan.rows.filter((r) => r.id !== rowId) });
    showToast('Removed activity row.');
  };

  const addRow = () => {
    const newRow: EnglishLessonRow = {
      id: `en-row-${Date.now()}`,
      phase: 'Practice & Games',
      content: 'Custom Drill / Cooperative Activity',
      quantification: '6–8 min',
      teacherStudentActivity:
        '• Teacher: Explains drill setup, demonstrates key safety cue, and circulates with positive feedback.\n• Students: Practice actively in small groups, rotate smoothly, and encourage teammates.',
      formationKind: 'four_rows',
      formationLabel: '4-Squad Practice Grid'
    };
    onChangePlan({ ...plan, rows: [...plan.rows, newRow] });
    showToast('Added a new PE activity row.');
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Active National PE Curriculum Alignment Strip */}
      {activeCountry && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-2xl leading-none shrink-0 select-none" aria-hidden="true">
                {activeCountry.flag}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-blue-700 truncate">
                  {activeCountry.ministryName} · {activeCountry.gradeSystem.primary}
                </div>
                <div className="text-sm font-extrabold text-slate-900 truncate">
                  {activeCountry.curriculumName}
                </div>
              </div>
            </div>
            {onOpenCountrySelector && (
              <button
                type="button"
                onClick={onOpenCountrySelector}
                className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>Switch Country</span>
              </button>
            )}
          </div>
          {onLoadCountryUnit && activeCountry.units.primary.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-[11.5px] font-bold text-slate-600 mr-1">
                Load {activeCountry.shortName} Unit:
              </span>
              {activeCountry.units.primary.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onLoadCountryUnit(u, 'primary')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-slate-800 hover:text-blue-800 text-xs font-semibold cursor-pointer transition"
                >
                  {u.unitTitle}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Top Planner Control Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Wand2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
              Primary PE Lesson Planner · Grade {plan.grade} · Week {plan.week}
            </h2>
            <p className="text-xs text-slate-500 truncate">{plan.unitName}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={plan.grade}
            onChange={(e) => onSelectGradeWeek(Number(e.target.value), plan.week, plan.period)}
            aria-label="Select Grade"
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
          >
            {[1, 2, 3, 4, 5].map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>

          <select
            value={plan.week}
            onChange={(e) => {
              const nextW = Number(e.target.value);
              onSelectGradeWeek(plan.grade, nextW, (nextW - 1) * 2 + 1);
            }}
            aria-label="Select Week"
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
          >
            {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
              <option key={w} value={w}>
                Week {w} ({w <= 18 ? 'Term 1' : 'Term 2'})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRegenerate}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
            <span>Reset Standard</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportEnglishLessonPlanToWord(plan, {
                schoolName: schoolSettings.schoolName || 'International Primary School',
                teacherName: schoolSettings.teacherName || 'Physical Education Teacher',
                dateRange: `Week ${plan.week} · Academic Year 2025–2026`
              });
              showToast(`Exported Grade ${plan.grade} Week ${plan.week} lesson plan (.DOC)!`);
            }}
            className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-sky-300" />
            <span>Export Word</span>
          </button>

          <button
            type="button"
            onClick={onGoToExport}
            className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Preview &amp; Print A4</span>
          </button>
        </div>
      </div>

      <RelaxMusicInlineBar
        variant="workspace"
        contextLabel="Focus music while lesson planning · Automatically hidden on A4 print"
        onOpenRelaxLounge={onOpenRelaxLounge}
      />

      {/* Lesson Metadata & Objectives Editor */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Lesson Overview, Objectives &amp; Safety
          </span>
          <button
            type="button"
            data-quick-translate-trigger="true"
            onClick={() =>
              requestQuickTranslate(
                [
                  `Lesson Title: ${plan.lessonTitle}`,
                  `Unit: ${plan.unitName}`,
                  `• Physical Objective: ${plan.objectives.physical}`,
                  `• General Competency: ${plan.objectives.general}`,
                  `• Core Values: ${plan.objectives.values}`,
                  `• Equipment: ${plan.equipment}`,
                  `• Safety Notes: ${plan.safetyNotes}`,
                ].join('\n'),
                { label: 'Gợi ý dịch · Mục tiêu & Dụng cụ bài học' }
              )
            }
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-indigo-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            title="Xem bản dịch Tiếng Việt rời cho phần mục tiêu & dụng cụ"
          >
            <Languages className="w-3.5 h-3.5 text-sky-300" />
            <span>Dịch VI mục này</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Lesson Title
            </label>
            <input
              type="text"
              value={plan.lessonTitle}
              onChange={(e) => onChangePlan({ ...plan, lessonTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Unit / Curriculum Theme
            </label>
            <input
              type="text"
              value={plan.unitName}
              onChange={(e) => onChangePlan({ ...plan, unitName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-1">
              Physical &amp; Motor Objective
            </label>
            <textarea
              rows={2}
              value={plan.objectives.physical}
              onChange={(e) =>
                onChangePlan({
                  ...plan,
                  objectives: { ...plan.objectives, physical: e.target.value }
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-indigo-700 mb-1">
              General Competency
            </label>
            <textarea
              rows={2}
              value={plan.objectives.general}
              onChange={(e) =>
                onChangePlan({
                  ...plan,
                  objectives: { ...plan.objectives, general: e.target.value }
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
              Core Values &amp; Sportsmanship
            </label>
            <textarea
              rows={2}
              value={plan.objectives.values}
              onChange={(e) =>
                onChangePlan({
                  ...plan,
                  objectives: { ...plan.objectives, values: e.target.value }
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Equipment Required
            </label>
            <input
              type="text"
              value={plan.equipment}
              onChange={(e) => onChangePlan({ ...plan, equipment: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Safety &amp; Space Checklist
            </label>
            <input
              type="text"
              value={plan.safetyNotes}
              onChange={(e) => onChangePlan({ ...plan, safetyNotes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* 4-Phase Interactive Lesson Rows */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-extrabold text-slate-900">
              4-Phase Lesson Progression ({plan.rows.length} Stages · {plan.durationMin} min)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onGoToScenarios}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              + Insert Drill Scenario
            </button>
            <button
              type="button"
              onClick={onGoToVisuals}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Browse Visuals
            </button>
            <button
              type="button"
              onClick={addRow}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Row</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {plan.rows.map((row, idx) => (
            <div key={row.id} className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Col 1: Phase & Content */}
              <div className="lg:col-span-3 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <select
                    value={row.phase}
                    onChange={(e) =>
                      updateRow(row.id, { phase: e.target.value as EnglishPhaseType })
                    }
                    className="px-2 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold cursor-pointer"
                  >
                    {PHASE_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveRow(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded-md border border-slate-200 text-slate-500 hover:text-slate-800 disabled:opacity-35 cursor-pointer"
                      title="Move up"
                    >
                      <MoveUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRow(idx, 1)}
                      disabled={idx === plan.rows.length - 1}
                      className="p-1 rounded-md border border-slate-200 text-slate-500 hover:text-slate-800 disabled:opacity-35 cursor-pointer"
                      title="Move down"
                    >
                      <MoveDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRow(row.id)}
                      className="p-1 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Remove row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={row.content}
                  onChange={(e) => updateRow(row.id, { content: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={row.quantification.replace(/\n/g, ' · ')}
                  onChange={(e) => updateRow(row.id, { quantification: e.target.value })}
                  placeholder="Time & Reps (e.g. 6–7 min)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Col 2: Teacher & Student Guidance */}
              <div className="lg:col-span-6 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Teacher &amp; Student Activities (With 3-Tier Differentiation)
                  </label>
                  <button
                    type="button"
                    data-quick-translate-trigger="true"
                    onClick={() =>
                      requestQuickTranslate(
                        `${row.phase} (${row.quantification.replace(/\n/g, ' · ')})\n${row.content}\n\n${row.teacherStudentActivity}`,
                        { label: `Gợi ý dịch · ${row.phase}` }
                      )
                    }
                    className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition shrink-0"
                    title="Bấm để mở bảng dịch Tiếng Việt nhanh cho giai đoạn này"
                  >
                    <Languages className="w-3 h-3 text-indigo-500" />
                    <span>Dịch VI</span>
                  </button>
                </div>
                <textarea
                  rows={7}
                  value={row.teacherStudentActivity}
                  onChange={(e) => updateRow(row.id, { teacherStudentActivity: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed text-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Col 3: Visual & Tactical Field Formation */}
              <div className="lg:col-span-3 space-y-2">
                <select
                  value={row.formationKind}
                  onChange={(e) => {
                    const nextKind = e.target.value as EnglishFormationKind;
                    const opt = FORMATION_OPTIONS.find((o) => o.value === nextKind);
                    updateRow(row.id, {
                      formationKind: nextKind,
                      formationLabel: opt?.label || row.formationLabel
                    });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {FORMATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <FormationDiagramPreview kind={row.formationKind} label={row.formationLabel} />
                {row.imageUrl && (
                  <div className="relative rounded-lg border border-slate-200 bg-slate-50 p-1.5">
                    <img
                      src={row.imageUrl}
                      alt={row.imageCaption || 'PE movement illustration'}
                      className="w-full h-24 object-contain rounded"
                    />
                    <button
                      type="button"
                      onClick={() => updateRow(row.id, { imageUrl: undefined, imageCaption: undefined })}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center cursor-pointer"
                      title="Remove illustration"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. TAB 6: PURE ENGLISH PRINT-READY A4 PREVIEW & WORD/PDF EXPORT
// ============================================================================
interface EnglishExportPrintViewProps {
  plan: EnglishLessonPlan;
  onChangePlan: (next: EnglishLessonPlan) => void;
  onSelectGradeWeek: (grade: number, week: number, period: number) => void;
  schoolSettings: SchoolSettings;
  onUpdateSchoolSettings: (next: SchoolSettings) => void;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
  onGoToPlanner: () => void;
  activeCountry?: SeaCountryCurriculum;
  showToast: (msg: string) => void;
}

export const EnglishExportPrintView: React.FC<EnglishExportPrintViewProps> = ({
  plan,
  onChangePlan,
  onSelectGradeWeek,
  schoolSettings,
  onUpdateSchoolSettings,
  onOpenRelaxLounge,
  onGoToPlanner,
  activeCountry,
  showToast
}) => {
  const [isDirectEdit, setIsDirectEdit] = useState(false);
  const [schoolName, setSchoolName] = useState(
    schoolSettings.schoolName || 'International Elementary & Secondary School'
  );
  const [teacherName, setTeacherName] = useState(
    schoolSettings.teacherName || 'PE Educator'
  );
  const [dateRange, setDateRange] = useState(
    `Week ${plan.week} · Academic Year ${schoolSettings.schoolYear || '2026–2027'}`
  );

  useEffect(() => {
    setSchoolName(schoolSettings.schoolName || 'International Elementary & Secondary School');
    setTeacherName(schoolSettings.teacherName || 'PE Educator');
    setDateRange(`Week ${plan.week} · Academic Year ${schoolSettings.schoolYear || '2026–2027'}`);
  }, [schoolSettings.schoolName, schoolSettings.teacherName, schoolSettings.schoolYear, plan.week]);

  const handlePrintPdf = () => {
    setIsDirectEdit(false);
    window.setTimeout(() => window.print(), 120);
  };

  const handleExportDoc = () => {
    exportEnglishLessonPlanToWord(plan, { schoolName, teacherName, dateRange });
    showToast(`Downloaded pure English Microsoft Word file for Grade ${plan.grade} Week ${plan.week}!`);
  };

  return (
    <div className="space-y-4 pb-10">
      <div className="no-print space-y-3">
        <RelaxMusicInlineBar
          variant="workspace"
          contextLabel="Focus music while reviewing & exporting A4 plans · Automatically hidden on print"
          onOpenRelaxLounge={onOpenRelaxLounge}
        />

        {/* Executive Export Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={plan.grade}
              onChange={(e) => onSelectGradeWeek(Number(e.target.value), plan.week, plan.period)}
              aria-label="Select Grade"
              className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 cursor-pointer"
            >
              {[1, 2, 3, 4, 5].map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
            <select
              value={plan.week}
              onChange={(e) => {
                const nextW = Number(e.target.value);
                onSelectGradeWeek(plan.grade, nextW, (nextW - 1) * 2 + 1);
                setDateRange(`Week ${nextW} · Academic Year 2025–2026`);
              }}
              aria-label="Select Week"
              className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 cursor-pointer"
            >
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  Week {w} ({w <= 18 ? 'Term 1' : 'Term 2'})
                </option>
              ))}
            </select>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% English A4 Ready
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-quick-translate-trigger="true"
              onClick={() =>
                requestQuickTranslate(
                  [
                    `${plan.lessonTitle} — ${plan.unitName}`,
                    `• Physical Objective: ${plan.objectives.physical}`,
                    `• Equipment: ${plan.equipment}`,
                    ...plan.rows.map((r) => `• ${r.phase}: ${r.content.replace(/\n/g, ' | ')}`),
                  ].join('\n'),
                  { label: `Tóm tắt dịch VI · Week ${plan.week}` }
                )
              }
              className="h-9 px-3 rounded-xl border border-slate-300 bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              title="Mở bảng dịch nhanh Tiếng Việt cho giáo án này"
            >
              <Languages className="w-3.5 h-3.5 text-sky-300" />
              <span>Dịch VI</span>
            </button>
            <button
              type="button"
              onClick={onGoToPlanner}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Full Editor</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDirectEdit((v) => !v)}
              className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                isDirectEdit
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
              }`}
            >
              {isDirectEdit ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5 text-indigo-600" />}
              <span>{isDirectEdit ? 'Done Editing' : 'Direct Edit'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportDoc}
              className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-sky-300" />
              <span>Export Word (.DOC)</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print A4 / Save PDF</span>
            </button>
          </div>
        </div>

        {/* Editable Header Fields when Direct Edit is Active */}
        {isDirectEdit && (
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">School Name</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => {
                  setSchoolName(e.target.value);
                  onUpdateSchoolSettings({ ...schoolSettings, schoolName: e.target.value });
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-slate-900 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">PE Educator Name</label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => {
                  setTeacherName(e.target.value);
                  onUpdateSchoolSettings({ ...schoolSettings, teacherName: e.target.value });
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-slate-900 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Week / Date Label</label>
              <input
                type="text"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-slate-900 font-semibold"
              />
            </div>
          </div>
        )}
      </div>

      {/* PRINT-READY A4 PAPER SHEET */}
      <article className="bg-white border border-slate-200 shadow-md rounded-2xl p-6 sm:p-10 max-w-[960px] mx-auto text-slate-900 print:shadow-none print:border-0 print:p-0 print:rounded-none">
        {/* Institutional Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-4 border-b-2 border-slate-800 text-xs">
          <div>
            <p className="font-extrabold uppercase tracking-wide text-slate-900">{schoolName}</p>
            <p className="text-slate-600 font-semibold">
              {schoolSettings.departmentName || 'Department of Physical Education & Athletics'}
              {activeCountry ? ` · ${activeCountry.curriculumShort}` : ''}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-extrabold text-slate-900">
              Week {plan.week} · Grade {plan.grade} · Period {plan.period}
            </p>
            <p className="text-slate-600">
              Duration: {plan.durationMin} minutes · {dateRange}
            </p>
          </div>
        </div>

        {/* Title Block */}
        <div className="text-center py-4 space-y-1">
          <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-slate-950">
            Physical Education Lesson Plan
          </h1>
          <p className="text-xs font-bold text-blue-800">{plan.unitName}</p>
          {isDirectEdit ? (
            <input
              type="text"
              value={plan.lessonTitle}
              onChange={(e) => onChangePlan({ ...plan, lessonTitle: e.target.value })}
              className="w-full max-w-xl mx-auto text-center px-3 py-1 rounded-lg border border-amber-300 bg-amber-50/40 text-sm font-extrabold text-slate-900"
            />
          ) : (
            <p className="text-sm sm:text-base font-extrabold text-slate-900">{plan.lessonTitle}</p>
          )}
        </div>

        {/* Section I & II: Objectives + Equipment */}
        <div className="space-y-3 text-xs leading-relaxed mb-5">
          <div className="space-y-1">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              I. Learning Objectives
            </h2>
            <p>
              <strong>1. Physical &amp; Motor Competencies:</strong> {plan.objectives.physical}
            </p>
            <p>
              <strong>2. General Competencies:</strong> {plan.objectives.general}
            </p>
            <p>
              <strong>3. Core Values &amp; Sportsmanship:</strong> {plan.objectives.values}
            </p>
          </div>

          <div className="space-y-1">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              II. Equipment &amp; Safety Checklist
            </h2>
            <p>
              <strong>Equipment:</strong> {plan.equipment}
            </p>
            <p>
              <strong>Safety Notes:</strong> {plan.safetyNotes}
            </p>
          </div>
        </div>

        {/* Section III: 4-Column A4 Lesson Table */}
        <div className="space-y-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
            III. Lesson Progression &amp; Differentiation
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-700 text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-700 p-2.5 text-left w-[22%]">
                    Lesson Phase &amp; Content
                  </th>
                  <th className="border border-slate-700 p-2.5 text-center w-[12%]">
                    Time &amp; Reps
                  </th>
                  <th className="border border-slate-700 p-2.5 text-left w-[43%]">
                    Teacher &amp; Student Activities (Differentiated)
                  </th>
                  <th className="border border-slate-700 p-2.5 text-center w-[23%]">
                    Visuals &amp; Formations
                  </th>
                </tr>
              </thead>
              <tbody>
                {plan.rows.map((row) => (
                  <tr key={row.id} className="align-top">
                    <td className="border border-slate-700 p-2.5">
                      <div className="font-extrabold text-blue-900 mb-1">{row.phase}</div>
                      {isDirectEdit ? (
                        <textarea
                          rows={4}
                          value={row.content}
                          onChange={(e) =>
                            onChangePlan({
                              ...plan,
                              rows: plan.rows.map((r) =>
                                r.id === row.id ? { ...r, content: e.target.value } : r
                              )
                            })
                          }
                          className="w-full p-1.5 rounded border border-amber-300 bg-amber-50/40 text-xs"
                        />
                      ) : (
                        <div className="whitespace-pre-line leading-relaxed">{row.content}</div>
                      )}
                    </td>
                    <td className="border border-slate-700 p-2.5 text-center font-semibold whitespace-pre-line">
                      {isDirectEdit ? (
                        <textarea
                          rows={3}
                          value={row.quantification}
                          onChange={(e) =>
                            onChangePlan({
                              ...plan,
                              rows: plan.rows.map((r) =>
                                r.id === row.id ? { ...r, quantification: e.target.value } : r
                              )
                            })
                          }
                          className="w-full p-1 rounded border border-amber-300 bg-amber-50/40 text-xs text-center"
                        />
                      ) : (
                        row.quantification
                      )}
                    </td>
                    <td className="border border-slate-700 p-2.5 leading-relaxed whitespace-pre-line">
                      {isDirectEdit ? (
                        <textarea
                          rows={7}
                          value={row.teacherStudentActivity}
                          onChange={(e) =>
                            onChangePlan({
                              ...plan,
                              rows: plan.rows.map((r) =>
                                r.id === row.id
                                  ? { ...r, teacherStudentActivity: e.target.value }
                                  : r
                              )
                            })
                          }
                          className="w-full p-1.5 rounded border border-amber-300 bg-amber-50/40 text-xs"
                        />
                      ) : (
                        row.teacherStudentActivity
                      )}
                    </td>
                    <td className="border border-slate-700 p-2.5 text-center space-y-2">
                      <FormationDiagramPreview
                        kind={row.formationKind}
                        label={row.formationLabel}
                        className="w-full max-w-[175px] mx-auto"
                      />
                      {row.imageUrl && (
                        <div className="pt-1">
                          <img
                            src={row.imageUrl}
                            alt={row.imageCaption || 'PE movement'}
                            className="max-h-24 mx-auto object-contain rounded border border-slate-200"
                          />
                          {row.imageCaption && (
                            <p className="text-[10px] text-slate-500 mt-0.5">{row.imageCaption}</p>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Approval Signatures */}
        <div className="grid grid-cols-2 gap-6 pt-8 text-center text-xs">
          <div>
            <p className="font-extrabold uppercase tracking-wide">Department Approval</p>
            <p className="text-slate-500 italic mt-0.5">(Principal / PE Lead Signature)</p>
            <div className="h-14" />
            <p className="font-semibold text-slate-400">__________________________</p>
          </div>
          <div>
            <p className="font-extrabold uppercase tracking-wide">PE Educator</p>
            <p className="text-slate-500 italic mt-0.5">(Prepared &amp; Signed)</p>
            <div className="h-14" />
            <p className="font-extrabold text-slate-900">{teacherName}</p>
          </div>
        </div>
      </article>
    </div>
  );
};

// ============================================================================
// 3. MIDDLE SCHOOL (6–9) & HIGH SCHOOL (10–12) PURE ENGLISH STUDIO
// ============================================================================
interface EnglishSecondaryStudioProps {
  level: 'middle' | 'high';
  schoolSettings: SchoolSettings;
  images: SgkImageItem[];
  activeCountry?: SeaCountryCurriculum;
  onOpenCountrySelector?: () => void;
  onSwitchLevel: (next: 'primary' | 'thcs' | 'thpt') => void;
  showToast: (msg: string) => void;
}

export const EnglishSecondaryStudio: React.FC<EnglishSecondaryStudioProps> = ({
  level,
  schoolSettings,
  images,
  activeCountry,
  onOpenCountrySelector,
  showToast
}) => {
  const gradeList = level === 'middle' ? [6, 7, 8, 9] : [10, 11, 12];
  const [grade, setGrade] = useState<number>(gradeList[0]);
  const [sportId, setSportId] = useState<string>(SECONDARY_SPORTS[0].id);
  const [week, setWeek] = useState<number>(1);
  const [isDirectEdit, setIsDirectEdit] = useState(false);

  const [plan, setPlan] = useState<EnglishLessonPlan>(() =>
    buildEnglishSecondaryLesson(level, gradeList[0], SECONDARY_SPORTS[0].id, 1, images)
  );

  const rebuild = (nextGrade: number, nextSport: string, nextWeek: number) => {
    setGrade(nextGrade);
    setSportId(nextSport);
    setWeek(nextWeek);
    setPlan(buildEnglishSecondaryLesson(level, nextGrade, nextSport, nextWeek, images));
  };

  const countryUnits = activeCountry
    ? level === 'middle'
      ? activeCountry.units.middle
      : activeCountry.units.high
    : [];

  return (
    <div className="space-y-4 pb-10">
      {/* National Secondary Curriculum Context Strip */}
      {activeCountry && (
        <div className="no-print bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-2xl leading-none shrink-0 select-none" aria-hidden="true">
                {activeCountry.flag}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-blue-700 truncate">
                  {activeCountry.ministryName} ·{' '}
                  {level === 'middle' ? activeCountry.gradeSystem.middle : activeCountry.gradeSystem.high}
                </div>
                <div className="text-sm font-extrabold text-slate-900 truncate">
                  {activeCountry.curriculumName}
                </div>
              </div>
            </div>
            {onOpenCountrySelector && (
              <button
                type="button"
                onClick={onOpenCountrySelector}
                className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>Switch Country</span>
              </button>
            )}
          </div>
          {countryUnits.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-[11.5px] font-bold text-slate-600 mr-1">
                Load {activeCountry.shortName} Unit:
              </span>
              {countryUnits.map((unit) => (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => {
                    setPlan(buildCountryAlignedLesson(activeCountry, level, unit, grade, week, images));
                    showToast(`Loaded ${activeCountry.shortName} unit: ${unit.unitTitle}`);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 text-slate-800 hover:text-indigo-800 text-xs font-semibold cursor-pointer transition"
                >
                  {unit.unitTitle}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Header Control Bar */}
      <div className="no-print bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${
              level === 'middle' ? 'bg-indigo-600' : 'bg-emerald-600'
            }`}
          >
            {level === 'middle' ? (
              <GraduationCap className="w-5 h-5" />
            ) : (
              <Award className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
              {level === 'middle'
                ? `Middle School PE Studio (${activeCountry ? activeCountry.gradeSystem.middle : 'Grades 6–9'})`
                : `High School Sports Studio (${activeCountry ? activeCountry.gradeSystem.high : 'Grades 10–12'})`}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {activeCountry ? `${activeCountry.curriculumShort} · ` : ''}
              Biomechanical Cues · Tactical Games · A4 Word &amp; PDF
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={grade}
            onChange={(e) => rebuild(Number(e.target.value), sportId, week)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 cursor-pointer"
          >
            {gradeList.map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>

          <select
            value={sportId}
            onChange={(e) => rebuild(grade, e.target.value, week)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 cursor-pointer max-w-[230px]"
          >
            {SECONDARY_SPORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={week}
            onChange={(e) => rebuild(grade, sportId, Number(e.target.value))}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 cursor-pointer"
          >
            {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
              <option key={w} value={w}>
                Week {w}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsDirectEdit((v) => !v)}
            className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isDirectEdit
                ? 'bg-amber-500 text-white'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
            }`}
          >
            {isDirectEdit ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5 text-indigo-600" />}
            <span>{isDirectEdit ? 'Done' : 'Direct Edit'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportEnglishLessonPlanToWord(plan, {
                schoolName:
                  schoolSettings.schoolName ||
                  (level === 'middle'
                    ? 'International Middle School'
                    : 'International High School'),
                teacherName: schoolSettings.teacherName || 'PE Educator',
                dateRange: `Week ${plan.week} · Academic Year ${schoolSettings.schoolYear || '2026–2027'}`
              });
              showToast(`Exported Grade ${grade} (${plan.unitName}) Word plan!`);
            }}
            className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-sky-300" />
            <span>Export Word</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsDirectEdit(false);
              window.setTimeout(() => window.print(), 120);
            }}
            className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Print-Ready Secondary A4 Lesson Sheet */}
      <article className="bg-white border border-slate-200 shadow-md rounded-2xl p-6 sm:p-10 max-w-[960px] mx-auto text-slate-900 print:shadow-none print:border-0 print:p-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-4 border-b-2 border-slate-800 text-xs">
          <div>
            <p className="font-extrabold uppercase">
              {schoolSettings.schoolName ||
                (level === 'middle' ? 'Middle School Physical Education' : 'High School Physical Education')}
            </p>
            <p className="text-slate-600 font-semibold">{plan.unitName}</p>
          </div>
          <div className="sm:text-right">
            <p className="font-extrabold">
              Grade {plan.grade} · Week {plan.week} · {plan.durationMin} min
            </p>
            <p className="text-slate-600">Educator: {schoolSettings.teacherName || 'PE Educator'}</p>
          </div>
        </div>

        <div className="text-center py-4 space-y-1">
          <h1 className="text-lg font-extrabold uppercase tracking-wide">
            Secondary Physical Education Lesson Plan
          </h1>
          <p className="text-sm font-extrabold text-blue-900">{plan.lessonTitle}</p>
        </div>

        <div className="space-y-1.5 text-xs mb-5 leading-relaxed">
          <p>
            <strong>Physical Objective:</strong> {plan.objectives.physical}
          </p>
          <p>
            <strong>Tactical &amp; General Skills:</strong> {plan.objectives.general}
          </p>
          <p>
            <strong>Values &amp; Sportsmanship:</strong> {plan.objectives.values}
          </p>
          <p>
            <strong>Equipment:</strong> {plan.equipment}
          </p>
          <p>
            <strong>Safety Checklist:</strong> {plan.safetyNotes}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-700 text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-700 p-2.5 text-left w-[22%]">Phase &amp; Content</th>
                <th className="border border-slate-700 p-2.5 text-center w-[12%]">Time / Volume</th>
                <th className="border border-slate-700 p-2.5 text-left w-[43%]">
                  Coaching Cues &amp; Student Activities
                </th>
                <th className="border border-slate-700 p-2.5 text-center w-[23%]">Field Formation</th>
              </tr>
            </thead>
            <tbody>
              {plan.rows.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="border border-slate-700 p-2.5">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="font-extrabold text-blue-900">{row.phase}</div>
                      <button
                        type="button"
                        data-quick-translate-trigger="true"
                        onClick={() =>
                          requestQuickTranslate(
                            `${row.phase} (${row.quantification.replace(/\n/g, ' · ')})\n${row.content}\n\n${row.teacherStudentActivity}`,
                            { label: `Gợi ý dịch · ${row.phase}` }
                          )
                        }
                        className="no-print px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-900 text-slate-600 hover:text-white text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer transition shrink-0"
                        title="Dịch nhanh mục này sang Tiếng Việt"
                      >
                        <Languages className="w-2.5 h-2.5" />
                        <span>VI</span>
                      </button>
                    </div>
                    {isDirectEdit ? (
                      <textarea
                        rows={4}
                        value={row.content}
                        onChange={(e) =>
                          setPlan({
                            ...plan,
                            rows: plan.rows.map((r) =>
                              r.id === row.id ? { ...r, content: e.target.value } : r
                            )
                          })
                        }
                        className="w-full p-1 rounded border border-amber-300 bg-amber-50/40 text-xs"
                      />
                    ) : (
                      <div className="whitespace-pre-line">{row.content}</div>
                    )}
                  </td>
                  <td className="border border-slate-700 p-2.5 text-center font-semibold whitespace-pre-line">
                    {row.quantification}
                  </td>
                  <td className="border border-slate-700 p-2.5 whitespace-pre-line leading-relaxed">
                    {isDirectEdit ? (
                      <textarea
                        rows={6}
                        value={row.teacherStudentActivity}
                        onChange={(e) =>
                          setPlan({
                            ...plan,
                            rows: plan.rows.map((r) =>
                              r.id === row.id
                                ? { ...r, teacherStudentActivity: e.target.value }
                                : r
                            )
                          })
                        }
                        className="w-full p-1.5 rounded border border-amber-300 bg-amber-50/40 text-xs"
                      />
                    ) : (
                      row.teacherStudentActivity
                    )}
                  </td>
                  <td className="border border-slate-700 p-2.5 text-center">
                    <FormationDiagramPreview
                      kind={row.formationKind}
                      label={row.formationLabel}
                      className="w-full max-w-[175px] mx-auto"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
};

// ============================================================================
// 4. TAB 2: PURE ENGLISH MOVEMENT VISUALS & TEACHING DOCUMENTS LIBRARY
// ============================================================================
interface UploadedEnDocument {
  id: string;
  name: string;
  fileType: 'pdf' | 'docx' | 'doc' | 'txt' | 'other';
  sizeBytes: number;
  grade: string;
  countryLabel: string;
  dataUrl: string;
  extractedText?: string;
  extractedPageCount?: number;
  uploadedAt: number;
}

const EN_UPLOADED_DOCS_DB_KEY = 'pe_smartplan_en_uploaded_docs_v1';

function formatBytesShort(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const EnglishVisualLibrary: React.FC<{
  images: SgkImageItem[];
  activeCountry?: SeaCountryCurriculum;
  onAttachImageToLesson: (img: SgkImageItem) => void;
  onUploadImages?: (newItems: SgkImageItem[]) => void;
  onDeleteImage?: (id: string) => void;
  onOpenAiStudio?: (refImg?: SgkImageItem | null) => void;
  showToast?: (msg: string) => void;
}> = ({
  images,
  activeCountry,
  onAttachImageToLesson,
  onUploadImages,
  onDeleteImage,
  onOpenAiStudio,
  showToast
}) => {
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'uploads' | 'builtin'>('all');
  const [search, setSearch] = useState('');
  const [previewImg, setPreviewImg] = useState<SgkImageItem | null>(null);

  // Upload Panel & Teaching Documents State
  const [showUploadPanel, setShowUploadPanel] = useState<boolean>(false);
  const [uploadGrade, setUploadGrade] = useState<string>('1');
  const [uploadCategory, setUploadCategory] = useState<'dong_tac' | 'tro_choi' | 'tap_luyen'>('dong_tac');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [extractingDocId, setExtractingDocId] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedEnDocument[]>([]);
  const [previewDoc, setPreviewDoc] = useState<UploadedEnDocument | null>(null);

  useEffect(() => {
    let active = true;
    getAppStateDB<UploadedEnDocument[]>(EN_UPLOADED_DOCS_DB_KEY, [])
      .then((saved) => {
        if (active && Array.isArray(saved)) {
          setUploadedDocs(saved);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const persistDocs = (nextDocs: UploadedEnDocument[]) => {
    setUploadedDocs(nextDocs);
    setAppStateDB(EN_UPLOADED_DOCS_DB_KEY, nextDocs).catch(() => {});
  };

  const isUserUploadedImg = (img: SgkImageItem) =>
    String(img.id || '').startsWith('en-upload-') ||
    String(img.id || '').startsWith('en-pdf-') ||
    String(img.id || '').startsWith('en-ai-');

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);
    const files = Array.from(fileList);
    const newImages: SgkImageItem[] = [];
    const newDocs: UploadedEnDocument[] = [];

    try {
      for (const file of files) {
        const lowerName = file.name.toLowerCase();
        const isImg =
          file.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif|svg)$/i.test(lowerName);

        if (isImg) {
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
          });
          if (dataUrl) {
            const cleanTitle =
              file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 70) ||
              'Uploaded PE Visual';
            newImages.push({
              id: `en-upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: cleanTitle,
              grade: uploadGrade,
              category: uploadCategory,
              imgUrl: dataUrl,
              caption: `${activeCountry ? `${activeCountry.shortName} · ` : ''}${cleanTitle}`,
              createdAt: Date.now()
            });
          }
        } else {
          // Document upload (PDF / DOCX / DOC / TXT)
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
          });
          if (!dataUrl) continue;

          let fileType: UploadedEnDocument['fileType'] = 'other';
          if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') fileType = 'pdf';
          else if (lowerName.endsWith('.docx')) fileType = 'docx';
          else if (lowerName.endsWith('.doc')) fileType = 'doc';
          else if (lowerName.endsWith('.txt')) fileType = 'txt';

          let extractedText = '';
          if (fileType === 'txt') {
            try {
              extractedText = (await file.text()).slice(0, 12000);
            } catch {
              // ignore
            }
          } else if (fileType === 'docx') {
            try {
              const mammothMod: any = await import('mammoth');
              const arrayBuf = await file.arrayBuffer();
              const res = await (mammothMod.default || mammothMod).extractRawText({ arrayBuffer: arrayBuf });
              extractedText = String(res?.value || '').trim().slice(0, 12000);
            } catch {
              // ignore extraction fallback
            }
          }

          newDocs.push({
            id: `en-doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            fileType,
            sizeBytes: file.size,
            grade: uploadGrade,
            countryLabel: activeCountry ? activeCountry.shortName : 'International',
            dataUrl,
            extractedText: extractedText || undefined,
            uploadedAt: Date.now()
          });
        }
      }

      if (newImages.length > 0 && onUploadImages) {
        onUploadImages(newImages);
        setSourceFilter('uploads');
      }
      if (newDocs.length > 0) {
        persistDocs([...newDocs, ...uploadedDocs].slice(0, 24));
      }

      if (newImages.length > 0 && newDocs.length > 0) {
        showToast?.(
          `Uploaded ${newImages.length} visual(s) and ${newDocs.length} document(s) to your library!`
        );
      } else if (newImages.length > 0) {
        showToast?.(`Added ${newImages.length} visual(s) to your PE Library!`);
      } else if (newDocs.length > 0) {
        showToast?.(
          `Saved ${newDocs.length} teaching document(s)! For PDF files, click "Extract Pages to Visuals" to turn textbook pages into lesson graphics.`
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleExtractPdfPagesToLibrary = async (doc: UploadedEnDocument) => {
    if (doc.fileType !== 'pdf' || !onUploadImages) return;
    setExtractingDocId(doc.id);
    try {
      const pdfjsLib: any = await import('pdfjs-dist');
      if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
        const workerMod: any = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default || workerMod;
      }
      const { getPdfJsDocumentOptions } = await import('../utils/pdfjsConfig');
      const resp = await fetch(doc.dataUrl);
      const bytes = new Uint8Array(await resp.arrayBuffer());
      const pdfDoc = await pdfjsLib.getDocument(getPdfJsDocumentOptions({ data: bytes })).promise;
      const totalPages = Math.min(pdfDoc.numPages || 1, 6);
      const extractedImages: SgkImageItem[] = [];
      const baseTitle = doc.name.replace(/\.pdf$/i, '').slice(0, 50);

      for (let p = 1; p <= totalPages; p++) {
        const page = await pdfDoc.getPage(p);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        const imgDataUrl = canvas.toDataURL('image/png');
        extractedImages.push({
          id: `en-pdf-${Date.now()}-${p}-${Math.random().toString(36).slice(2, 5)}`,
          title: `${baseTitle} (Page ${p})`,
          grade: doc.grade || '1',
          category: 'dong_tac',
          imgUrl: imgDataUrl,
          caption: `${doc.countryLabel} Curriculum PDF · Page ${p}`,
          createdAt: Date.now() + p
        });
      }

      if (extractedImages.length > 0) {
        onUploadImages(extractedImages);
        persistDocs(
          uploadedDocs.map((d) =>
            d.id === doc.id ? { ...d, extractedPageCount: extractedImages.length } : d
          )
        );
        setSourceFilter('uploads');
        showToast?.(
          `Extracted ${extractedImages.length} crisp page visual(s) from "${doc.name}" into your PE Library!`
        );
      }
    } catch {
      showToast?.('Could not extract pages from this PDF. You can still preview or download it.');
    } finally {
      setExtractingDocId(null);
    }
  };

  const myUploadsCount = useMemo(
    () => images.filter((img) => isUserUploadedImg(img)).length,
    [images]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return images.filter((img) => {
      const uploaded = isUserUploadedImg(img);
      if (sourceFilter === 'uploads' && !uploaded) return false;
      if (sourceFilter === 'builtin' && uploaded) return false;
      if (gradeFilter !== 'all' && String(img.grade || '') !== gradeFilter) return false;
      if (!q) return true;
      return `${img.title || ''} ${img.lessonTitle || ''} ${img.caption || ''} ${img.category || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [images, gradeFilter, sourceFilter, search]);

  return (
    <div className="space-y-4 pb-8">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Images className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                PE Visuals &amp; Teaching Documents Library ({filtered.length} Visuals
                {uploadedDocs.length > 0 ? ` · ${uploadedDocs.length} Docs` : ''})
              </h2>
              <p className="text-xs text-slate-500">
                Upload your school&apos;s PE images, textbook PDFs, or Word syllabi — insert into lessons or recreate in HD with AI.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowUploadPanel((v) => !v)}
              className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{showUploadPanel ? 'Hide Upload Box' : 'Upload Images & Docs'}</span>
            </button>

            {onOpenAiStudio && (
              <button
                type="button"
                onClick={() => onOpenAiStudio(null)}
                className="h-9 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Image &amp; Video Studio</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter & Search Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
            {(
              [
                { id: 'all', label: `All (${images.length})` },
                { id: 'uploads', label: `My Uploads (${myUploadsCount})` },
                { id: 'builtin', label: `Built-In (${images.length - myUploadsCount})` }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`px-3 py-1 rounded-lg text-[11.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                  sourceFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter visuals..."
                className="h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <option value="all">All Grades (1–12)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={String(g)}>
                  Grade {g}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Direct Upload Images & Teaching Documents Panel */}
      {showUploadPanel && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={`rounded-2xl border-2 border-dashed p-5 transition space-y-4 ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/70'
              : 'border-slate-300 bg-white'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Upload PE Visuals, Textbook Pages &amp; National Curriculum Documents
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Supports multiple images (PNG, JPG, WEBP, SVG) and teaching documents (PDF, DOCX, TXT). Stored privately in your browser.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={uploadGrade}
                onChange={(e) => setUploadGrade(e.target.value)}
                aria-label="Target Grade for upload"
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-800"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={String(g)}>
                    Tag: Grade {g}
                  </option>
                ))}
              </select>
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as 'dong_tac' | 'tro_choi' | 'tap_luyen')}
                aria-label="Category for upload"
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-800"
              >
                <option value="dong_tac">Movement / Technique</option>
                <option value="tro_choi">PE Game / Activity</option>
                <option value="tap_luyen">Court / Formation &amp; Drill</option>
              </select>
            </div>
          </div>

          <label className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100/80 py-7 px-4 text-center cursor-pointer transition">
            {isUploading ? (
              <Loader2 className="w-7 h-7 text-emerald-600 animate-spin mb-2" />
            ) : (
              <Upload className="w-7 h-7 text-emerald-600 mb-2" />
            )}
            <span className="text-sm font-extrabold text-slate-900">
              {isUploading
                ? 'Processing & saving your files...'
                : 'Drag & drop files here, or click to select from your device'}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Images (.PNG, .JPG, .WEBP, .SVG) · Syllabus &amp; Textbook Docs (.PDF, .DOCX, .TXT)
            </span>
            <input
              type="file"
              multiple
              accept="image/*,.pdf,.docx,.doc,.txt"
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      )}

      {/* Uploaded Teaching Documents & Syllabi Shelf */}
      {uploadedDocs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                My Uploaded Teaching Documents &amp; Syllabi ({uploadedDocs.length})
              </h3>
              <p className="text-xs text-slate-500">
                Keep your national PE syllabus PDFs and Word lesson guides handy, or extract PDF pages directly into lesson visuals.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {uploadedDocs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 text-[10px] font-extrabold uppercase">
                    {doc.fileType}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 truncate" title={doc.name}>
                      {doc.name}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      Grade {doc.grade} · {doc.countryLabel} · {formatBytesShort(doc.sizeBytes)}
                      {doc.extractedPageCount ? ` · ${doc.extractedPageCount} pages extracted` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {doc.fileType === 'pdf' && onUploadImages && (
                    <button
                      type="button"
                      disabled={extractingDocId === doc.id}
                      onClick={() => handleExtractPdfPagesToLibrary(doc)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                    >
                      {extractingDocId === doc.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Images className="w-3 h-3" />
                      )}
                      <span>Extract Pages to Visuals</span>
                    </button>
                  )}
                  {doc.extractedText && (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Preview</span>
                    </button>
                  )}
                  <a
                    href={doc.dataUrl}
                    download={doc.name}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      persistDocs(uploadedDocs.filter((d) => d.id !== doc.id));
                      showToast?.(`Removed "${doc.name}" from your document library.`);
                    }}
                    className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label={`Delete ${doc.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visuals Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">
            {sourceFilter === 'uploads'
              ? 'No uploaded visuals yet.'
              : 'No visuals match your current filter.'}
          </p>
          <p className="text-xs text-slate-500">
            Click &quot;Upload Images &amp; Docs&quot; above to add photos, diagrams, or textbook PDF pages from your device.
          </p>
          <button
            type="button"
            onClick={() => setShowUploadPanel(true)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Your First Visual</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {filtered.slice(0, 60).map((img, idx) => {
            const uploaded = isUserUploadedImg(img);
            return (
              <div
                key={img.id || idx}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between shadow-2xs hover:border-blue-300 transition"
              >
                <button
                  type="button"
                  onClick={() => setPreviewImg(img)}
                  className="aspect-square bg-slate-50 p-2 flex items-center justify-center cursor-pointer overflow-hidden"
                >
                  <img
                    src={img.imgUrl}
                    alt={uploaded ? img.title : `PE Movement Visual ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                </button>
                <div className="p-2.5 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold text-slate-500">
                    <span className="truncate">
                      Grade {img.grade || 1}
                      {uploaded ? ' · Uploaded' : ''}
                    </span>
                    {uploaded && onDeleteImage ? (
                      <button
                        type="button"
                        onClick={() => onDeleteImage(img.id)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                        aria-label="Remove uploaded visual"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    ) : (
                      <span>#{idx + 1}</span>
                    )}
                  </div>
                  {uploaded && img.title && (
                    <div className="text-[11px] font-semibold text-slate-800 truncate" title={img.title}>
                      {img.title}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onAttachImageToLesson(img)}
                    className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer transition"
                  >
                    Insert Into Lesson
                  </button>
                  {onOpenAiStudio && (
                    <button
                      type="button"
                      onClick={() => onOpenAiStudio(img)}
                      className="w-full py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>AI Recreate / Video</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Image Preview Lightbox */}
      {previewImg && (
        <div
          className="fixed inset-0 z-[999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-slate-900 truncate pr-2">
                {isUserUploadedImg(previewImg) ? previewImg.title : `Movement Illustration · Grade ${previewImg.grade || 1}`}
              </span>
              <button
                type="button"
                onClick={() => setPreviewImg(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewImg.imgUrl}
              alt="Full movement preview"
              className="w-full max-h-[60vh] object-contain rounded-xl bg-slate-50 border border-slate-200"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewImg(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              {onOpenAiStudio && (
                <button
                  type="button"
                  onClick={() => {
                    const target = previewImg;
                    setPreviewImg(null);
                    onOpenAiStudio(target);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>AI Recreate / Make Video</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onAttachImageToLesson(previewImg);
                  setPreviewImg(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Insert Into Active Lesson
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Text Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-3 shadow-2xl max-h-[82vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900 truncate">{previewDoc.name}</h3>
                <p className="text-xs text-slate-500">
                  Grade {previewDoc.grade} · {previewDoc.countryLabel} · {formatBytesShort(previewDoc.sizeBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-y-auto whitespace-pre-wrap text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4 font-sans leading-relaxed">
              {previewDoc.extractedText}
            </pre>
            <div className="flex justify-end gap-2 pt-1">
              <a
                href={previewDoc.dataUrl}
                download={previewDoc.name}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download File</span>
              </a>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. TAB 4: PURE ENGLISH DRILLS & GAMES SCENARIOS LIBRARY
// ============================================================================
export const EnglishScenarioLibrary: React.FC<{
  onInsertScenario: (sc: EnglishPeScenario) => void;
}> = ({ onInsertScenario }) => {
  const [phaseFilter, setPhaseFilter] = useState<'All' | EnglishPhaseType>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ENGLISH_PE_SCENARIOS.filter((sc) => {
      if (phaseFilter !== 'All' && sc.category !== phaseFilter) return false;
      if (!q) return true;
      return `${sc.title} ${sc.summary} ${sc.teacherStudentActivity}`.toLowerCase().includes(q);
    });
  }, [phaseFilter, search]);

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              PE Drills, Warm-Ups &amp; Active Games Bank
            </h2>
            <p className="text-xs text-slate-500">
              Ready-to-teach physical education scenarios you can insert directly into your active lesson plan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search drills or games..."
              className="h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
          <select
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value as 'All' | EnglishPhaseType)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
          >
            <option value="All">All Phases</option>
            {PHASE_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((sc) => (
          <div
            key={sc.id}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-[10.5px] font-bold">
                  {sc.category}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {sc.gradeRange} · {sc.duration}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">{sc.title}</h3>
              <p className="text-xs text-slate-600">{sc.summary}</p>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-[11.5px] text-slate-700 whitespace-pre-line leading-relaxed">
                {sc.teacherStudentActivity}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500">
                Formation: <strong className="text-slate-700">{sc.formationLabel}</strong>
              </span>
              <button
                type="button"
                onClick={() => onInsertScenario(sc)}
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Insert Into Lesson</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 6. TAB 1, TAB 3, TAB 7, TAB 8 PURE ENGLISH MODULES
// ============================================================================
export const EnglishScannerWorkspace: React.FC<{
  onUploadVisual: (file: File) => void;
  onGoToVisuals: () => void;
}> = ({ onUploadVisual, onGoToVisuals }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
          <ScanLine className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Visual Uploader &amp; Movement Card Extractor
          </h2>
          <p className="text-xs text-slate-500">
            Add your own PE textbook diagrams, court layouts, or exercise photos directly into the Visuals Bank.
          </p>
        </div>
      </div>

      <label className="block border-2 border-dashed border-slate-300 hover:border-blue-400 bg-slate-50/70 rounded-2xl p-8 text-center cursor-pointer transition">
        <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
        <p className="text-sm font-bold text-slate-900">
          Click to upload a PE exercise image (PNG, JPG, WebP)
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Uploaded illustrations are saved locally and immediately available to attach to your A4 lesson plans.
        </p>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUploadVisual(f);
            e.target.value = '';
          }}
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-600">
          Need ready-made illustrations? Over 300+ exercise visuals are already included.
        </span>
        <button
          type="button"
          onClick={onGoToVisuals}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
        >
          Open Visuals Bank (Tab 2)
        </button>
      </div>
    </div>
  );
};

export const EnglishMasterTemplateView: React.FC<{
  plan: EnglishLessonPlan;
  onGoToPlanner: () => void;
  onGoToExport: () => void;
}> = ({ plan, onGoToPlanner, onGoToExport }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-5">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
          <FileCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Standard 4-Column PE Lesson Blueprint
          </h2>
          <p className="text-xs text-slate-500">
            Structured around Warm-up, Skill Exploration, Guided Practice &amp; Active Games, and Cool-down.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onGoToPlanner}
          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
        >
          Customize in Tab 5
        </button>
        <button
          type="button"
          onClick={onGoToExport}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer"
        >
          Preview A4 (Tab 6)
        </button>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
      {plan.rows.map((row, idx) => (
        <div key={row.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
          <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">
            Stage {idx + 1} · {row.phase}
          </span>
          <p className="text-xs font-bold text-slate-900 whitespace-pre-line">{row.content}</p>
          <p className="text-[11px] font-semibold text-emerald-700">{row.quantification}</p>
          <FormationDiagramPreview kind={row.formationKind} label={row.formationLabel} />
        </div>
      ))}
    </div>
  </div>
);

export const EnglishTemplateLab: React.FC<{
  onGoToExport: () => void;
  showToast: (msg: string) => void;
}> = ({ onGoToExport, showToast }) => {
  const [selectedLayout, setSelectedLayout] = useState<'4col' | '3col' | '5col'>('4col');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
          <FlaskConical className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Custom Lesson Template Lab
          </h2>
          <p className="text-xs text-slate-500">
            Choose your school&apos;s preferred PE lesson table structure before previewing and exporting to Word/PDF.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {[
          {
            id: '4col' as const,
            title: '4-Column International Standard',
            desc: 'Phase & Content · Time/Reps · Teacher & Student Differentiation · Visuals & Formations'
          },
          {
            id: '3col' as const,
            title: '3-Column Compact Gym Sheet',
            desc: 'Quick clipboard layout focused on Timing, Key Coaching Cues, and Field Diagrams.'
          },
          {
            id: '5col' as const,
            title: '5-Column Rubric & Assessment',
            desc: 'Adds dedicated Formative Assessment & Adaptive PE columns for formal observations.'
          }
        ].map((tpl) => {
          const active = selectedLayout === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setSelectedLayout(tpl.id);
                showToast(`Selected "${tpl.title}" blueprint!`);
              }}
              className={`text-left rounded-xl border p-4 space-y-1.5 transition cursor-pointer ${
                active
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/15'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">{tpl.title}</span>
                {active && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{tpl.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onGoToExport}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
        >
          Apply &amp; Open A4 Preview (Tab 6)
        </button>
      </div>
    </div>
  );
};

export const EnglishFeedbackView: React.FC<{
  defaultTeacherName?: string;
  showToast: (msg: string) => void;
}> = ({ defaultTeacherName = '', showToast }) => {
  const [name, setName] = useState(defaultTeacherName);
  const [country, setCountry] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      showToast('Please write a short message before sending.');
      return;
    }
    setSubmitted(true);
    showToast('Thank you! Your feedback has been submitted to the PE SmartPlan team.');
    setMessage('');
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
          <MessageSquareHeart className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Global PE Educators Feedback &amp; Feature Requests
          </h2>
          <p className="text-xs text-slate-500">
            Share classroom ideas, request new sports units, or suggest improvements for the PE SmartPlan platform.
          </p>
        </div>
      </div>

      {submitted && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Thank you for sharing! Your message helps improve PE SmartPlan for PE teachers worldwide.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Coach Alex Rivera"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">School / Country</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g. Lincoln Elementary, USA"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Suggestions, Requested Sports Units, or Feedback
          </label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what features, sports units, or export formats would help your PE classes..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-500 font-medium">
            PE SmartPlan International Educator Community
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Feedback</span>
          </button>
        </div>
      </form>
    </div>
  );
};
