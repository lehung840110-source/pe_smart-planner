import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AuthorOpenLetterCard } from './AuthorOpenLetterCard';
import {
  X,
  Check,
  Download,
  Upload,
  Search,
  Layers,
  PenTool,
  Calendar,
  Globe2,
  HardDrive,
  Tv,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  FileUp,
  Copy,
  UserCheck,
  School,
  ShieldCheck,
  Sparkles,
  BookOpen,
  FileText,
  ExternalLink
} from 'lucide-react';
import { SchoolSettings, SgkImageItem } from '../types/gdtc';
import {
  EnglishFormationKind,
  EnglishLessonPlan,
  buildEnglishFormationSvgMarkup,
  buildEnglishPrimaryLesson,
  exportEnglishLessonPlanToWord
} from '../data/englishPeCurriculum';

const FORMATION_PRESETS: Array<{
  kind: EnglishFormationKind;
  name: string;
  tag: string;
  usage: string;
  defaultLabel: string;
}> = [
  {
    kind: 'four_rows',
    name: '4 Horizontal Lines (Class Assembly)',
    tag: 'Warm-up & Calisthenics',
    usage: 'Ideal for attendance, clear visual modeling, and synchronized 2×8 stretching.',
    defaultLabel: '4 Horizontal Lines · Arm-Length Spacing'
  },
  {
    kind: 'semi_circle',
    name: 'U-Shape / Semi-Circle Briefing',
    tag: 'Skill Demonstration',
    usage: 'Ensures every student has an unobstructed sightline to teacher demonstration cues.',
    defaultLabel: 'Semi-Circle Demo · Teacher at Center'
  },
  {
    kind: 'circle',
    name: 'Open Circle (Mobility & Cool-down)',
    tag: 'Cool-down & Reflection',
    usage: 'Encourages inclusive eye contact during stretches, breathing, and reflection.',
    defaultLabel: 'Open Circle · Guided Breathing & Feedback'
  },
  {
    kind: 'two_facing',
    name: 'Two Facing Lines (Partner Drills)',
    tag: 'Partner & Ball Control',
    usage: 'Structured safety corridor for chest passes, throwing-catching, and peer coaching.',
    defaultLabel: 'Two Facing Lines · Partner Feedback Zones'
  },
  {
    kind: 'relay_lanes',
    name: '4 Parallel Relay Lanes',
    tag: 'Active Games & Relays',
    usage: 'Maximizes active practice time with clear start lines, cone turns, and return lanes.',
    defaultLabel: '4 Parallel Relay Lanes · Cone Turnaround'
  }
];

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/* -------------------------------------------------------------------------- */
/* 1. ENGLISH FORMATION DIAGRAM LIBRARY MODAL                                  */
/* -------------------------------------------------------------------------- */

interface EnglishFormationLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: EnglishLessonPlan;
  onInsertFormation: (rowIndex: number, kind: EnglishFormationKind, label: string) => void;
}

export const EnglishFormationLibraryModal: React.FC<EnglishFormationLibraryModalProps> = ({
  isOpen,
  onClose,
  plan,
  onInsertFormation
}) => {
  const [selectedRowIdx, setSelectedRowIdx] = useState<number>(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-700 to-blue-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">PE Formation Diagram Library</h2>
              <p className="text-xs text-indigo-100">
                Select a target lesson phase and insert any ready-to-print court diagram
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close formation library"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-slate-700">Target Lesson Phase:</span>
          {plan.rows.map((row, idx) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setSelectedRowIdx(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                selectedRowIdx === idx
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
              }`}
            >
              {idx + 1}. {row.phase}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FORMATION_PRESETS.map((preset) => {
            const svgMarkup = buildEnglishFormationSvgMarkup(preset.kind, preset.defaultLabel);
            return (
              <div
                key={preset.kind}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between shadow-xs hover:border-indigo-300 transition"
              >
                <div>
                  <div className="bg-slate-50 border-b border-slate-100 p-3 flex items-center justify-center">
                    <img
                      src={svgToDataUri(svgMarkup)}
                      alt={preset.name}
                      className="w-full h-36 object-contain rounded-lg"
                    />
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10.5px] font-bold">
                      {preset.tag}
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900">{preset.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{preset.usage}</p>
                  </div>
                </div>

                <div className="px-3.5 pb-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      onInsertFormation(selectedRowIdx, preset.kind, preset.defaultLabel);
                      onClose();
                    }}
                    className="w-full min-h-[38px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Insert Into Phase {selectedRowIdx + 1}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. ENGLISH TACTICAL FORMATION STUDIO MODAL                                  */
/* -------------------------------------------------------------------------- */

interface EnglishFormationStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: EnglishLessonPlan;
  onApplyFormation: (rowIndex: number, kind: EnglishFormationKind, label: string) => void;
  showToast?: (msg: string) => void;
}

export const EnglishFormationStudioModal: React.FC<EnglishFormationStudioModalProps> = ({
  isOpen,
  onClose,
  plan,
  onApplyFormation,
  showToast
}) => {
  const [kind, setKind] = useState<EnglishFormationKind>('relay_lanes');
  const [label, setLabel] = useState<string>('4 Parallel Relay Lanes · 10m Shuttle Cones');
  const [targetRowIdx, setTargetRowIdx] = useState<number>(Math.min(2, Math.max(0, plan.rows.length - 1)));

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const svgMarkup = buildEnglishFormationSvgMarkup(kind, label.trim() || 'PE Court Formation');

  const handleDownloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pe_formation_${kind}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    showToast?.('Downloaded tactical court diagram (.SVG)!');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">Tactical Formation Studio</h2>
              <p className="text-xs text-emerald-100">
                Customize court layout labels, export crisp vector SVG, or attach to your active lesson
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close formation studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                1. Choose Base Court Layout
              </label>
              <div className="space-y-1.5">
                {FORMATION_PRESETS.map((p) => (
                  <button
                    key={p.kind}
                    type="button"
                    onClick={() => {
                      setKind(p.kind);
                      setLabel(p.defaultLabel);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition cursor-pointer ${
                      kind === p.kind
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-extrabold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold'
                    }`}
                  >
                    <div>{p.name}</div>
                    <div className="text-[11px] font-normal text-slate-500 mt-0.5">{p.tag}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                2. Custom Diagram Caption / Distance Cue
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. 4 Relay Lanes · 12m Cone Sprint"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                3. Apply to Active Lesson Phase
              </label>
              <select
                value={targetRowIdx}
                onChange={(e) => setTargetRowIdx(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-800 bg-white focus:border-emerald-500 focus:outline-none"
              >
                {plan.rows.map((row, idx) => (
                  <option key={row.id} value={idx}>
                    Phase {idx + 1}: {row.phase}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live SVG Preview */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col items-center justify-center min-h-[280px]">
              <img
                src={svgToDataUri(svgMarkup)}
                alt={label}
                className="w-full max-w-md h-auto rounded-xl shadow-xs bg-white border border-slate-200"
              />
              <p className="text-xs font-bold text-slate-600 mt-3 text-center">
                Legend: T = PE Educator · X = Student · Triangles = Safety Cones · Arrows = Movement Flow
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-600" /> Download SVG
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyFormation(targetRowIdx, kind, label.trim() || 'PE Court Formation');
                  onClose();
                }}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Check className="w-4 h-4" /> Apply to Active Lesson
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. ENGLISH 35-WEEK CURRICULUM & SAVED LESSON LIBRARY MODAL                  */
/* -------------------------------------------------------------------------- */

interface EnglishWeeklyLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeGrade: number;
  activeWeek: number;
  images: SgkImageItem[];
  schoolSettings: SchoolSettings;
  onOpenGradeWeek: (grade: number, week: number, period: number) => void;
  showToast?: (msg: string) => void;
}

export const EnglishWeeklyLibraryModal: React.FC<EnglishWeeklyLibraryModalProps> = ({
  isOpen,
  onClose,
  activeGrade,
  activeWeek,
  images,
  schoolSettings,
  onOpenGradeWeek,
  showToast
}) => {
  const [selectedGrade, setSelectedGrade] = useState<number>(activeGrade || 1);
  const [query, setQuery] = useState<string>('');

  useEffect(() => {
    if (isOpen) setSelectedGrade(activeGrade || 1);
  }, [isOpen, activeGrade]);

  const weeklyCatalog = useMemo(() => {
    const list: EnglishLessonPlan[] = [];
    for (let w = 1; w <= 35; w++) {
      list.push(buildEnglishPrimaryLesson(selectedGrade, w, w * 2 - 1, images));
    }
    if (!query.trim()) return list;
    const q = query.trim().toLowerCase();
    return list.filter(
      (p) =>
        `week ${p.week}`.includes(q) ||
        p.lessonTitle.toLowerCase().includes(q) ||
        p.unitName.toLowerCase().includes(q)
    );
  }, [selectedGrade, query, images]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                35-Week PE Curriculum Map &amp; Lesson Library
              </h2>
              <p className="text-xs text-blue-100">
                Browse Grades 1–5 across all 35 weeks · Open in Planner or export Word (.DOC) in 1 click
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close lesson library"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(g)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  selectedGrade === g
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                }`}
              >
                Grade {g}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search week, unit, or skill..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {weeklyCatalog.map((lesson) => {
            const isCurrent = lesson.grade === activeGrade && lesson.week === activeWeek;
            return (
              <div
                key={`${lesson.grade}_${lesson.week}`}
                className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition ${
                  isCurrent
                    ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-200'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[11px] font-extrabold">
                      Week {lesson.week} · Period {lesson.period}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {lesson.durationMin} min
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-1.5 leading-snug">
                    {lesson.lessonTitle}
                  </h3>
                  <p className="text-[11px] text-slate-600 mt-0.5">{lesson.unitName}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenGradeWeek(lesson.grade, lesson.week, lesson.period);
                      onClose();
                    }}
                    className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Open in Planner
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportEnglishLessonPlanToWord(lesson, {
                        schoolName: schoolSettings.schoolName || 'International Primary School',
                        teacherName: schoolSettings.teacherName || 'PE Educator',
                        dateRange: `Academic Year ${schoolSettings.schoolYear || '2026 - 2027'}`
                      });
                      showToast?.(`Exported Grade ${lesson.grade} · Week ${lesson.week} to Word (.DOC)!`);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" /> Word
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. ENGLISH OPEN PE RESOURCE FINDER MODAL                                    */
/* -------------------------------------------------------------------------- */

const INTERNATIONAL_OER_HUBS = [
  {
    name: 'OPEN PhysEd (Online Physical Education Network)',
    region: 'Global / Free Curriculum',
    focus: 'Standards-based K–12 PE modules, instant activity cards, and assessment rubrics.',
    url: 'https://openphysed.org',
    query: 'OPEN PhysEd elementary locomotor and cooperative relay lesson plan'
  },
  {
    name: 'PE Central — Lesson Ideas & Assessment',
    region: 'International PE Community',
    focus: 'Thousands of peer-reviewed warm-up games, station circuits, and adaptive PE drills.',
    url: 'https://www.pecentral.org',
    query: 'PE Central primary grades fitness stations and safety cues'
  },
  {
    name: 'SHAPE America National PE Standards',
    region: 'Standards & Outcomes',
    focus: 'Grade-level learning outcomes for motor skills, movement concepts, and physical literacy.',
    url: 'https://www.shapeamerica.org',
    query: 'SHAPE America Grade 1-5 fundamental movement skill outcomes'
  },
  {
    name: 'UNESCO Quality Physical Education (QPE)',
    region: 'UNESCO / Global Policy',
    focus: 'Inclusive, child-centered PE toolkits and active school frameworks for Southeast Asia & global educators.',
    url: 'https://www.unesco.org/en/sport-and-anti-doping/qpe',
    query: 'UNESCO Quality Physical Education inclusive primary school toolkit'
  },
  {
    name: 'Australian Curriculum — Health & PE',
    region: 'Asia-Pacific Benchmark',
    focus: 'Movement and physical activity progressions tailored for ages 5–18.',
    url: 'https://v9.australiancurriculum.edu.au',
    query: 'Australian Curriculum HPE primary fundamental movement skills'
  },
  {
    name: 'Youth Sport Trust (UK Primary PE)',
    region: 'United Kingdom',
    focus: '60-second active challenges, rainy-day classroom movement cards, and inclusive PE ideas.',
    url: 'https://www.youthsporttrust.org',
    query: 'Youth Sport Trust 60 second primary PE indoor challenges'
  }
];

interface EnglishOerResourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast?: (msg: string) => void;
}

export const EnglishOerResourcesModal: React.FC<EnglishOerResourcesModalProps> = ({
  isOpen,
  onClose,
  showToast
}) => {
  const [filter, setFilter] = useState('');

  if (!isOpen) return null;

  const visibleHubs = INTERNATIONAL_OER_HUBS.filter(
    (h) =>
      !filter.trim() ||
      h.name.toLowerCase().includes(filter.toLowerCase()) ||
      h.focus.toLowerCase().includes(filter.toLowerCase()) ||
      h.region.toLowerCase().includes(filter.toLowerCase())
  );

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast?.(`Copied ${label} to clipboard!`);
    } catch {
      showToast?.('Could not access clipboard on this browser.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-sky-700 to-indigo-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">Open PE Resource Finder</h2>
              <p className="text-xs text-sky-100">
                Trusted free global Physical Education repositories &amp; standards libraries
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close resource finder"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter repositories by topic or standard..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleHubs.map((hub) => (
            <div
              key={hub.name}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:border-sky-300 transition"
            >
              <div>
                <span className="inline-block px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 text-[10.5px] font-bold">
                  {hub.region}
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1.5">{hub.name}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{hub.focus}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <a
                  href={hub.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Visit Site
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(hub.query, 'search query')}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Search Prompt
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. ENGLISH BACKUP & RESTORE MODAL                                           */
/* -------------------------------------------------------------------------- */

interface EnglishBackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: EnglishLessonPlan;
  schoolSettings: SchoolSettings;
  onRestoreEnglishBackup: (payload: {
    englishPlan?: EnglishLessonPlan;
    schoolSettings?: SchoolSettings;
  }) => void;
  showToast?: (msg: string) => void;
}

export const EnglishBackupRestoreModal: React.FC<EnglishBackupRestoreModalProps> = ({
  isOpen,
  onClose,
  plan,
  schoolSettings,
  onRestoreEnglishBackup,
  showToast
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  if (!isOpen) return null;

  const handleDownloadBackup = () => {
    const payload = {
      app: 'PE SmartPlan International',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      schoolSettings,
      englishPlan: plan
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pe_smartplan_en_backup_g${plan.grade}_w${plan.week}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    setStatusMessage('Backup JSON downloaded safely to your device.');
    showToast?.('Saved English workspace backup (.JSON) to your device!');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || (!parsed.englishPlan && !parsed.schoolSettings)) {
        setStatusMessage('Invalid backup file. Please choose a PE SmartPlan JSON backup.');
        return;
      }
      onRestoreEnglishBackup({
        englishPlan: parsed.englishPlan,
        schoolSettings: parsed.schoolSettings
      });
      setStatusMessage(`Restored workspace cleanly from "${file.name}".`);
      showToast?.(`Restored English workspace from "${file.name}"!`);
    } catch {
      setStatusMessage('Could not read that JSON file. Please verify the file is not corrupted.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">Backup &amp; Restore Data</h2>
              <p className="text-xs text-emerald-100">
                Save or restore your English lesson plans &amp; educator profile offline
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close backup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1">
            <div className="font-extrabold text-slate-900">Current Snapshot Ready for Export</div>
            <div>
              Active Lesson: <strong>Grade {plan.grade} · Week {plan.week}</strong> — {plan.lessonTitle}
            </div>
            <div>
              School Profile:{' '}
              <strong>{schoolSettings.schoolName || 'Default PE Studio'}</strong> ·{' '}
              {schoolSettings.teacherName || 'PE Educator'}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-left space-y-1.5 cursor-pointer transition"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <Download className="w-4 h-4" />
              </div>
              <div className="text-sm font-extrabold text-emerald-950">Export Backup (.JSON)</div>
              <p className="text-xs text-emerald-900/80">
                Download your active lesson plan and school settings to store safely offline.
              </p>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-4 rounded-2xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-left space-y-1.5 cursor-pointer transition"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Upload className="w-4 h-4" />
              </div>
              <div className="text-sm font-extrabold text-blue-950">Restore from .JSON</div>
              <p className="text-xs text-blue-900/80">
                Load a previously saved PE SmartPlan backup file back into your workspace.
              </p>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          {statusMessage && (
            <div className="rounded-xl bg-slate-900 text-white px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. ENGLISH VIRTUAL PE COACH (RAINY-DAY CLASSROOM TV MODE)                   */
/* -------------------------------------------------------------------------- */

const RAINY_DAY_EXERCISES = [
  {
    title: '1. Marching in Place & High Knees',
    durationSec: 45,
    cue: 'Stand beside your desk with arm-length spacing. Swing opposite arms and lift knees smoothly to hip height.',
    safety: 'Keep backpacks tucked under desks and land softly on the balls of the feet.'
  },
  {
    title: '2. Overhead Reach & Shoulder Circles',
    durationSec: 45,
    cue: 'Inhale while lifting both arms overhead, hold 2 counts, then draw 8 big backward shoulder circles.',
    safety: 'Keep knees soft and avoid leaning backward.'
  },
  {
    title: '3. Chair-Safe Mini Squats & Calf Raises',
    durationSec: 45,
    cue: 'Feet shoulder-width apart, bend knees smoothly as if tapping your chair, then rise tall onto tiptoes.',
    safety: 'Keep chest lifted and knees tracking over toes.'
  },
  {
    title: '4. Cross-Body Brain Boost Taps',
    durationSec: 45,
    cue: 'Touch right elbow toward left raised knee, then switch smoothly on the beat to activate coordination.',
    safety: 'Maintain balanced posture; slow down if you feel wobbly.'
  },
  {
    title: '5. Flamingo Single-Leg Balance Hold',
    durationSec: 45,
    cue: 'Hold one foot slightly off the floor with arms out wide for 15 seconds, then switch legs.',
    safety: 'Eyes fixed on a quiet focal point on the whiteboard.'
  },
  {
    title: '6. Guided Cool-Down & 4-4-6 Breathing',
    durationSec: 45,
    cue: 'Shake out arms and legs gently, inhale through the nose for 4 counts, hold 4, and exhale softly for 6.',
    safety: 'Return calmly to seated posture ready for the next class.'
  }
];

interface EnglishVirtualCoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialGrade: number;
  images: SgkImageItem[];
}

export const EnglishVirtualCoachModal: React.FC<EnglishVirtualCoachModalProps> = ({
  isOpen,
  onClose,
  initialGrade,
  images
}) => {
  const [grade, setGrade] = useState<number>(initialGrade || 1);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [stationDuration, setStationDuration] = useState<number>(45);
  const [secLeft, setSecLeft] = useState<number>(45);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setStepIdx((curr) => {
          const next = (curr + 1) % RAINY_DAY_EXERCISES.length;
          if (next === 0) setIsRunning(false);
          return next;
        });
        return stationDuration;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, stationDuration]);

  if (!isOpen) return null;

  const currentExercise = RAINY_DAY_EXERCISES[stepIdx] || RAINY_DAY_EXERCISES[0];
  const visualSample = images.length > 0 ? images[stepIdx % images.length] : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-slate-900 text-white rounded-3xl border border-slate-700 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                Virtual PE Coach · Rainy-Day Classroom TV Mode
              </h2>
              <p className="text-xs text-emerald-100">
                Grades 1–5 safe indoor movement circuit · Ready for classroom projectors &amp; smart TVs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close virtual PE coach"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grade & Duration Strip */}
        <div className="px-5 py-3 bg-slate-800/80 border-b border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrade(g)}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  grade === g
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                }`}
              >
                Grade {g}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-semibold">Interval:</span>
            {[30, 45, 60].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setStationDuration(sec);
                  setSecLeft(sec);
                  setIsRunning(false);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  stationDuration === sec
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Main TV Display */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 rounded-2xl bg-white p-4 flex flex-col items-center justify-center min-h-[240px]">
            {visualSample ? (
              <img
                src={visualSample.imgUrl}
                alt={currentExercise.title}
                className="max-h-56 w-auto object-contain rounded-xl"
              />
            ) : (
              <Sparkles className="w-16 h-16 text-emerald-600" />
            )}
            <span className="mt-2 text-[11px] font-bold text-slate-500">
              Grade {grade} · Station {stepIdx + 1} of {RAINY_DAY_EXERCISES.length}
            </span>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-extrabold">
                Indoor Classroom Safe
              </span>
              <span className="text-4xl font-black tabular-nums text-amber-300">{secLeft}s</span>
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold leading-tight">
              {currentExercise.title}
            </h3>

            <p className="text-sm text-slate-200 leading-relaxed">{currentExercise.cue}</p>

            <div className="rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-xs text-sky-200">
              <strong className="text-sky-300">Safety Cue:</strong> {currentExercise.safety}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStepIdx((i) => (i - 1 + RAINY_DAY_EXERCISES.length) % RAINY_DAY_EXERCISES.length);
                  setSecLeft(stationDuration);
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" /> Prev
              </button>

              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="min-h-[42px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold flex items-center gap-2 cursor-pointer"
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isRunning ? 'Pause Timer' : 'Start Station'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStepIdx((i) => (i + 1) % RAINY_DAY_EXERCISES.length);
                  setSecLeft(stationDuration);
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                Next <SkipForward className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecLeft(stationDuration);
                }}
                className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. ENGLISH IMPORT LESSON FILE / PASTE NOTES MODAL                           */
/* -------------------------------------------------------------------------- */

interface EnglishImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: EnglishLessonPlan;
  onApplyImportedText: (title: string, bodyText: string) => void;
  showToast?: (msg: string) => void;
}

export const EnglishImportModal: React.FC<EnglishImportModalProps> = ({
  isOpen,
  onClose,
  plan,
  onApplyImportedText,
  showToast
}) => {
  const [titleInput, setTitleInput] = useState(plan.lessonTitle);
  const [notesInput, setNotesInput] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitleInput(plan.lessonTitle);
      setNotesInput('');
    }
  }, [isOpen, plan.lessonTitle]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.json')) {
        const text = await file.text();
        setTitleInput(file.name.replace(/\.[^.]+$/, ''));
        setNotesInput(text.slice(0, 4000));
        showToast?.(`Loaded "${file.name}" into preview.`);
      } else {
        const { parseLessonFile } = await import('../utils/documentParser');
        const parsed = await parseLessonFile(file);
        const combined = parsed.rows
          .map((r) => `${r.content}\n${r.gv}`)
          .join('\n\n')
          .trim();
        setTitleInput(parsed.title || file.name.replace(/\.[^.]+$/, ''));
        setNotesInput(combined || 'Imported lesson document ready for editing.');
        showToast?.(`Parsed lesson document "${file.name}"!`);
      }
    } catch {
      showToast?.('Could not read that file. Try .DOCX, .TXT, or paste lesson notes below.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-700 to-blue-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <FileUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">Import Lesson File or Notes</h2>
              <p className="text-xs text-indigo-100">
                Upload .DOCX / .TXT or paste teaching notes into your active English lesson plan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close import modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FileText className="w-7 h-7 text-indigo-600 shrink-0" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-900">Choose a Word (.docx) or Text (.txt) file</div>
                <div className="text-slate-600">Parsed locally in your browser — no external upload required</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Browse File
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".docx,.txt,.md,.json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Lesson Title</label>
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Key Practice Drills &amp; Coaching Notes (applied to Practice &amp; Games phase)
              </label>
              <textarea
                rows={5}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Paste warm-up cues, skill progression, or game rules here..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyImportedText(
                  titleInput.trim() || plan.lessonTitle,
                  notesInput.trim() || 'Imported lesson practice sequence.'
                );
                onClose();
              }}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" /> Apply to Active Lesson
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. ENGLISH EDUCATOR WORKSPACE & PROFILE MODAL                               */
/* -------------------------------------------------------------------------- */

interface EnglishAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  schoolSettings: SchoolSettings;
  teacherEmail?: string | null;
  isAdminOwner?: boolean;
  onOpenSchoolSettings: () => void;
  onOpenBackupRestore: () => void;
  onOpenFullAuth?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenFeedback?: () => void;
}

export const EnglishAccountModal: React.FC<EnglishAccountModalProps> = ({
  isOpen,
  onClose,
  schoolSettings,
  teacherEmail,
  isAdminOwner = false,
  onOpenSchoolSettings,
  onOpenBackupRestore,
  onOpenFullAuth,
  onOpenAdminPanel,
  onOpenFeedback
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[92dvh] bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5" />
            <h2 className="text-base font-extrabold">PE Educator Workspace &amp; Sign In</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close workspace dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
          {/* International English Airmail Gratitude Postcard */}
          <AuthorOpenLetterCard
            variant="login"
            lang="en"
            onOpenFeedback={
              onOpenFeedback
                ? () => {
                    onClose();
                    onOpenFeedback();
                  }
                : undefined
            }
          />

          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-emerald-950 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">Full English PE Studio Unlocked</div>
              <p className="text-emerald-900/80 mt-0.5 leading-relaxed">
                All Primary, Middle &amp; High School planners, tactical diagrams, visuals bank, and Word (.DOC) exports work directly offline in your browser.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 font-extrabold text-slate-800">
              <School className="w-4 h-4 text-blue-600" />
              <span>{schoolSettings.schoolName || 'International Primary & Secondary School'}</span>
            </div>
            <div className="text-slate-600">
              Educator: <strong>{schoolSettings.teacherName || 'PE Educator'}</strong>
              {teacherEmail ? ` · ${teacherEmail}` : ''}
            </div>
            <div className="text-slate-500">
              Academic Year: {schoolSettings.schoolYear || '2026 - 2027'}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSchoolSettings();
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold cursor-pointer"
            >
              Edit School Profile
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBackupRestore();
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold cursor-pointer"
            >
              Backup / Restore
            </button>
          </div>

          {/* Account & Admin Sign-In Access in English Mode */}
          <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
            {isAdminOwner && onOpenAdminPanel ? (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span>Admin Control Panel (Quản trị viên)</span>
              </button>
            ) : (
              onOpenFullAuth && (
                <button
                  type="button"
                  onClick={onOpenFullAuth}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <UserCheck className="w-4 h-4 text-sky-300" />
                  <span>{teacherEmail ? 'Switch Account / Admin Sign-In' : 'Sign In / Admin Login'}</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
