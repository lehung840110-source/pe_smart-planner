import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Calendar,
  Download,
  Edit3,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Check,
  X,
  ArrowLeft,
  MonitorPlay,
  ImagePlus,
  LayoutGrid,
  Palette,
  Compass,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { buildClassroomSlideDeck, ClassroomSlideDeck } from '../data/interactiveSlideBuilder';
import { InteractiveSlideStudioModal } from './InteractiveSlideStudioModal';
import { SecondaryMediaPickerModal } from './SecondaryMediaPickerModal';
import { ClassifiedImagePickerModal } from './ClassifiedImagePickerModal';
import { SelectFormationModal } from './SelectFormationModal';
import { FormationStudioModal } from './FormationStudioModal';
import { TabAudioGuideBar } from './TabAudioGuideBar';
import {
  InternationalStandardViBlock,
  InternationalStandardViToggle,
  LessonDualStandardScoreBar,
  useIntlStandardViEnabled,
} from './InternationalStandardViSection';
import {
  cleanAuditExcerpt,
  downloadStandaloneAppendixWordVi,
  extractMinutesTotalLabel
} from '../utils/internationalPeStandardsVi';
import {
  DiagramAttachment,
  SchoolSettings,
  SecondaryActivityTableRow,
  SgkImageItem,
} from '../types/gdtc';
import { FormationDiagram } from '../data/formationDiagrams';
import {
  THCS_ELECTIVE_SPORTS,
  ThcsActivity5512,
  ThcsElectiveSport,
  ThcsGradeLevel,
  ThcsLessonPlan5512,
  ThcsWeeklyScheduleRow,
  generateThcsLessonPlan5512,
  getDefaultThcsWeeklySchedule,
  getThcsElectiveSportMeta,
  getThcsLessonKindBadge,
  getThcsPpctCatalog,
  getThcsWeekPpctItems,
  parseUploadedThcsWeeklyPlan,
} from '../data/thcsCurriculumData';
import { getResolvedDatesForWeek, stripLocationFromApprovalDate } from '../utils/academicCalendar';
import { downloadThcsDoc, downloadThcsDocx, printThcsHtml } from '../utils/thcsExportUtils';

interface ThcsLessonStudioProps {
  schoolSettings: SchoolSettings;
  libraryImages?: SgkImageItem[];
  onSwitchToPrimary?: () => void;
  showToast?: (msg: string) => void;
}

type StudioSubTab = 'lesson' | 'schedule' | 'ppct';

const THCS_GRADES: ThcsGradeLevel[] = [6, 7, 8, 9];
const STORAGE_PLAN_EDITS_KEY = 'gdtc_thcs_plan_edits_v1';
const STORAGE_SCHEDULE_KEY = 'gdtc_thcs_schedules_v1';
const STORAGE_PREFS_KEY = 'gdtc_thcs_prefs_v1';

interface ThcsSavedPrefs {
  grade: ThcsGradeLevel;
  week: number;
  slotInWeek: 1 | 2;
  electiveSport: ThcsElectiveSport;
  bundleGrades: ThcsGradeLevel[];
  includeScheduleInBundle: boolean;
  layoutStyle: 'standard_5512' | 'table_2col';
  schoolNameOverride: string;
  departmentName: string;
  classByGrade: Record<ThcsGradeLevel, string>;
}

function loadSavedPrefs(settings: SchoolSettings): ThcsSavedPrefs {
  const defaultSchool = /tiểu học/i.test(settings.schoolName || '')
    ? (settings.schoolName || '').replace(/tiểu học/gi, 'THCS')
    : settings.schoolName || 'TRƯỜNG THCS ...';

  const fallback: ThcsSavedPrefs = {
    grade: 6,
    week: 9,
    slotInWeek: 1,
    electiveSport: 'cau_long',
    bundleGrades: [6, 7, 8, 9],
    includeScheduleInBundle: true,
    layoutStyle: 'standard_5512',
    schoolNameOverride: defaultSchool,
    departmentName: 'TỔ GIÁO DỤC THỂ CHẤT – NGHỆ THUẬT',
    classByGrade: {
      6: '6A1, 6A2',
      7: '7A1, 7A2',
      8: '8A1, 8A2',
      9: '9A1, 9A2',
    },
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      classByGrade: { ...fallback.classByGrade, ...(parsed.classByGrade || {}) },
    };
  } catch {
    return fallback;
  }
}

function loadSavedPlanEdits(): Record<string, ThcsLessonPlan5512> {
  try {
    const raw = window.localStorage.getItem(STORAGE_PLAN_EDITS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadSavedSchedules(): Record<string, ThcsWeeklyScheduleRow[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_SCHEDULE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const ThcsLessonStudio: React.FC<ThcsLessonStudioProps> = ({
  schoolSettings,
  libraryImages = [],
  onSwitchToPrimary,
  showToast,
}) => {
  const [prefs, setPrefs] = useState<ThcsSavedPrefs>(() => loadSavedPrefs(schoolSettings));
  const [subTab, setSubTab] = useState<StudioSubTab>('lesson');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isTableDesignMode, setIsTableDesignMode] = useState<boolean>(false);
  const [isIntlStandardVi, setIsIntlStandardVi] = useIntlStandardViEnabled();
  const [savedEdits, setSavedEdits] = useState<Record<string, ThcsLessonPlan5512>>(() =>
    loadSavedPlanEdits()
  );
  const [savedSchedules, setSavedSchedules] = useState<Record<string, ThcsWeeklyScheduleRow[]>>(() =>
    loadSavedSchedules()
  );

  // Synced weekly dates (shared source of truth for Page 1 & all THCS Grades 6–9)
  const [dateRange, setDateRange] = useState<string>(() => getResolvedDatesForWeek(prefs.week).dateRange);
  const [approvalDate, setApprovalDate] = useState<string>(
    () => getResolvedDatesForWeek(prefs.week).approvalDate
  );

  // PPCT filter
  const [ppctSearch, setPpctSearch] = useState<string>('');
  const [ppctSemesterFilter, setPpctSemesterFilter] = useState<'all' | 1 | 2>('all');

  // Weekly plan import modal
  const [isImportScheduleOpen, setIsImportScheduleOpen] = useState<boolean>(false);
  const [importText, setImportText] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [interactiveSlideDeck, setInteractiveSlideDeck] = useState<ClassroomSlideDeck | null>(null);

  const period = (prefs.week - 1) * 2 + prefs.slotInWeek;
  const planKey = `g${prefs.grade}_w${prefs.week}_p${period}_${prefs.electiveSport}`;
  const scheduleKey = `w${prefs.week}_${prefs.electiveSport}`;

  // Persist prefs
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  // Reload authoritative week dates whenever week changes
  useEffect(() => {
    const resolved = getResolvedDatesForWeek(prefs.week);
    setDateRange(resolved.dateRange);
    setApprovalDate(resolved.approvalDate);
  }, [prefs.week]);

  // Persist synchronized dates for current week
  const handleSaveWeekDates = useCallback(
    (nextRange: string, nextApproval: string) => {
      const cleanApproval = stripLocationFromApprovalDate(nextApproval);
      setDateRange(nextRange);
      setApprovalDate(cleanApproval);
      try {
        window.localStorage.setItem(
          `gdtc_dates_w${prefs.week}`,
          JSON.stringify({ dateRange: nextRange, approvalDate: cleanApproval })
        );
      } catch {
        // ignore
      }
    },
    [prefs.week]
  );

  // Active weekly schedule rows (from saved custom or generated default)
  const scheduleRows = useMemo<ThcsWeeklyScheduleRow[]>(() => {
    if (savedSchedules[scheduleKey] && savedSchedules[scheduleKey].length > 0) {
      return savedSchedules[scheduleKey];
    }
    return getDefaultThcsWeeklySchedule(prefs.week, prefs.bundleGrades, prefs.electiveSport);
  }, [savedSchedules, scheduleKey, prefs.week, prefs.bundleGrades, prefs.electiveSport]);

  const updateScheduleRows = useCallback(
    (nextRows: ThcsWeeklyScheduleRow[]) => {
      setSavedSchedules((prev) => {
        const updated = { ...prev, [scheduleKey]: nextRows };
        try {
          window.localStorage.setItem(STORAGE_SCHEDULE_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    },
    [scheduleKey]
  );

  // Resolve a single THCS lesson plan (checking saved edit + schedule overrides + synced dates)
  const resolveLessonPlan = useCallback(
    (g: ThcsGradeLevel, w: number, p: number): ThcsLessonPlan5512 => {
      const key = `g${g}_w${w}_p${p}_${prefs.electiveSport}`;
      const scheduleMatch = scheduleRows.find((r) => r.grade === g && r.ppct === p);
      const classMatches = Array.from(
        new Set(scheduleRows.filter((r) => r.grade === g && r.ppct === p).map((r) => r.className))
      );

      const saved = savedEdits[key];
      if (saved) {
        return {
          ...saved,
          dateRange,
          approvalDate: stripLocationFromApprovalDate(approvalDate),
          schoolName: prefs.schoolNameOverride || saved.schoolName,
          departmentName: prefs.departmentName || saved.departmentName,
          teacherName: schoolSettings.teacherName || saved.teacherName,
          classList: classMatches.length > 0 ? classMatches.join(', ') : prefs.classByGrade[g] || saved.classList,
        };
      }

      const generated = generateThcsLessonPlan5512(g, w, p, {
        electiveSport: prefs.electiveSport,
        settings: {
          ...schoolSettings,
          schoolName: prefs.schoolNameOverride || schoolSettings.schoolName,
        },
        customDateRange: dateRange,
        customApprovalDate: approvalDate,
        overrideTitle: scheduleMatch?.lessonTitle,
        overrideIntegration: scheduleMatch?.integrationNotes,
        overrideEquipment: scheduleMatch?.equipment,
        classList: classMatches.length > 0 ? classMatches.join(', ') : prefs.classByGrade[g],
      });

      return {
        ...generated,
        departmentName: prefs.departmentName || generated.departmentName,
      };
    },
    [prefs, scheduleRows, savedEdits, dateRange, approvalDate, schoolSettings]
  );

  const currentPlan = useMemo(
    () => resolveLessonPlan(prefs.grade, prefs.week, period),
    [resolveLessonPlan, prefs.grade, prefs.week, period]
  );

  const [draftPlan, setDraftPlan] = useState<ThcsLessonPlan5512>(currentPlan);

  useEffect(() => {
    setDraftPlan(currentPlan);
  }, [currentPlan]);

  const weekPairItems = useMemo(
    () => getThcsWeekPpctItems(prefs.grade, prefs.week, prefs.electiveSport),
    [prefs.grade, prefs.week, prefs.electiveSport]
  );

  const fullPpctCatalog = useMemo(
    () => getThcsPpctCatalog(prefs.grade, prefs.electiveSport),
    [prefs.grade, prefs.electiveSport]
  );

  const filteredPpct = useMemo(() => {
    const q = ppctSearch.trim().toLowerCase();
    return fullPpctCatalog.filter((item) => {
      if (ppctSemesterFilter !== 'all' && item.semester !== ppctSemesterFilter) return false;
      if (!q) return true;
      return (
        item.lessonTitle.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        String(item.week) === q ||
        String(item.period) === q
      );
    });
  }, [fullPpctCatalog, ppctSearch, ppctSemesterFilter]);

  const handleSaveCurrentDraft = () => {
    setSavedEdits((prev) => {
      const updated = { ...prev, [planKey]: draftPlan };
      try {
        window.localStorage.setItem(STORAGE_PLAN_EDITS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    setIsEditing(false);
    setIsTableDesignMode(false);
    showToast?.(
      `Đã lưu giáo án Khối ${prefs.grade} · Tuần ${prefs.week} · Tiết ${period}! Đang xem bản sạch A4.`
    );
  };

  const handleResetCurrentPlan = () => {
    setSavedEdits((prev) => {
      const next = { ...prev };
      delete next[planKey];
      try {
        window.localStorage.setItem(STORAGE_PLAN_EDITS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    showToast?.(`Đã khôi phục mẫu chuẩn CV 5512 cho Khối ${prefs.grade} · Tiết ${period}.`);
  };

  type MediaInsertTarget = {
    actIdx: number;
    col: 'left' | 'right';
    extraRowId?: string;
  };

  const [mediaPickerTarget, setMediaPickerTarget] = useState<MediaInsertTarget | null>(null);
  const [sgkPickerTarget, setSgkPickerTarget] = useState<MediaInsertTarget | null>(null);
  const [formationModalTarget, setFormationModalTarget] = useState<MediaInsertTarget | null>(null);
  const [formationStudioTarget, setFormationStudioTarget] = useState<MediaInsertTarget | null>(null);

  const persistPlanUpdate = useCallback(
    (updater: (prev: ThcsLessonPlan5512) => ThcsLessonPlan5512) => {
      setDraftPlan((prev) => {
        const updatedPlan = updater(prev);
        setSavedEdits((editsPrev) => {
          const nextEdits = { ...editsPrev, [planKey]: updatedPlan };
          try {
            window.localStorage.setItem(STORAGE_PLAN_EDITS_KEY, JSON.stringify(nextEdits));
          } catch {
            // ignore storage quota
          }
          return nextEdits;
        });
        return updatedPlan;
      });
    },
    [planKey]
  );

  const handleUpdateActivity = (
    idx: number,
    field: keyof ThcsActivity5512,
    value: string
  ) => {
    setDraftPlan((prev) => {
      const nextActs = [...prev.activities];
      nextActs[idx] = { ...nextActs[idx], [field]: value };
      return { ...prev, activities: nextActs };
    });
  };

  const handleAddCellAttachment = (target: MediaInsertTarget, attachment: DiagramAttachment) => {
    persistPlanUpdate((prev) => {
      const nextActs = prev.activities.map((a, i) => {
        if (i !== target.actIdx) return a;
        if (target.extraRowId) {
          const nextRows = (a.extraRows || []).map((r) => {
            if (r.id !== target.extraRowId) return r;
            return target.col === 'left'
              ? { ...r, leftImages: [...(r.leftImages || []), attachment] }
              : { ...r, rightImages: [...(r.rightImages || []), attachment] };
          });
          return { ...a, extraRows: nextRows };
        }
        return target.col === 'left'
          ? { ...a, leftAttachments: [...(a.leftAttachments || []), attachment] }
          : { ...a, rightAttachments: [...(a.rightAttachments || []), attachment] };
      });
      return { ...prev, activities: nextActs };
    });
    const colLabel = target.col === 'left' ? 'cột trái bảng' : 'cột Đội hình trong bảng';
    showToast?.(
      `Đã chèn "${attachment.title}" vào ${colLabel} (${draftPlan.activities[target.actIdx]?.code || 'hoạt động'})!`
    );
  };

  const handleRemoveCellAttachment = (target: MediaInsertTarget, attachmentId: string) => {
    persistPlanUpdate((prev) => {
      const nextActs = prev.activities.map((a, i) => {
        if (i !== target.actIdx) return a;
        if (target.extraRowId) {
          const nextRows = (a.extraRows || []).map((r) => {
            if (r.id !== target.extraRowId) return r;
            return target.col === 'left'
              ? { ...r, leftImages: (r.leftImages || []).filter((att) => att.id !== attachmentId) }
              : { ...r, rightImages: (r.rightImages || []).filter((att) => att.id !== attachmentId) };
          });
          return { ...a, extraRows: nextRows };
        }
        if (target.col === 'left') {
          return {
            ...a,
            leftAttachments: (a.leftAttachments || []).filter((att) => att.id !== attachmentId),
          };
        }
        return {
          ...a,
          rightAttachments: (a.rightAttachments || []).filter((att) => att.id !== attachmentId),
          attachments: (a.attachments || []).filter((att) => att.id !== attachmentId),
        };
      });
      return { ...prev, activities: nextActs };
    });
    showToast?.('Đã gỡ hình ảnh/sơ đồ khỏi ô bảng.');
  };

  const handleInsertTableRow = (actIdx: number, afterRowId?: string) => {
    const newRow: SecondaryActivityTableRow = {
      id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      leftContent: '',
      rightContent: '',
      leftImages: [],
      rightImages: [],
    };
    persistPlanUpdate((prev) => {
      const nextActs = prev.activities.map((a, i) => {
        if (i !== actIdx) return a;
        const currentRows = [...(a.extraRows || [])];
        if (!afterRowId) {
          currentRows.push(newRow);
        } else if (afterRowId === '__MAIN__') {
          currentRows.unshift(newRow);
        } else {
          const foundIdx = currentRows.findIndex((r) => r.id === afterRowId);
          if (foundIdx >= 0) currentRows.splice(foundIdx + 1, 0, newRow);
          else currentRows.push(newRow);
        }
        return { ...a, extraRows: currentRows };
      });
      return { ...prev, activities: nextActs };
    });
    if (prefs.layoutStyle !== 'table_2col') {
      setPrefs((p) => ({ ...p, layoutStyle: 'table_2col' }));
    }
    showToast?.(`Đã chèn thêm dòng mới vào bảng ${draftPlan.activities[actIdx]?.code || ''}!`);
  };

  const handleUpdateTableRow = (
    actIdx: number,
    rowId: string,
    field: 'leftContent' | 'rightContent',
    value: string
  ) => {
    persistPlanUpdate((prev) => {
      const nextActs = prev.activities.map((a, i) => {
        if (i !== actIdx) return a;
        const nextRows = (a.extraRows || []).map((r) =>
          r.id === rowId ? { ...r, [field]: value } : r
        );
        return { ...a, extraRows: nextRows };
      });
      return { ...prev, activities: nextActs };
    });
  };

  const handleDeleteTableRow = (actIdx: number, rowId: string) => {
    persistPlanUpdate((prev) => {
      const nextActs = prev.activities.map((a, i) => {
        if (i !== actIdx) return a;
        return { ...a, extraRows: (a.extraRows || []).filter((r) => r.id !== rowId) };
      });
      return { ...prev, activities: nextActs };
    });
    showToast?.('Đã xóa dòng khỏi bảng Tổ chức thực hiện.');
  };

  const handleMoveTableRow = (actIdx: number, rowId: string, direction: -1 | 1) => {
    persistPlanUpdate((prev) => {
      const nextActs = prev.activities.map((a, i) => {
        if (i !== actIdx) return a;
        const list = [...(a.extraRows || [])];
        const idx = list.findIndex((r) => r.id === rowId);
        const swapIdx = idx + direction;
        if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return a;
        const tmp = list[idx];
        list[idx] = list[swapIdx];
        list[swapIdx] = tmp;
        return { ...a, extraRows: list };
      });
      return { ...prev, activities: nextActs };
    });
  };

  const buildWeeklyBundlePlans = (): ThcsLessonPlan5512[] => {
    const sortedGrades = [...prefs.bundleGrades].sort((a, b) => a - b);
    const activeGrades = sortedGrades.length > 0 ? sortedGrades : [prefs.grade];
    const p1 = (prefs.week - 1) * 2 + 1;
    const p2 = p1 + 1;
    const list: ThcsLessonPlan5512[] = [];
    activeGrades.forEach((g) => {
      list.push(resolveLessonPlan(g, prefs.week, p1));
      list.push(resolveLessonPlan(g, prefs.week, p2));
    });
    return list;
  };

  const handleExportSingleDocx = async () => {
    try {
      setIsExporting(true);
      await downloadThcsDocx(
        {
          plans: [draftPlan],
          week: prefs.week,
          dateRange,
          approvalDate,
          settings: { ...schoolSettings, schoolName: prefs.schoolNameOverride },
          includeSchedule: false,
          layoutStyle: prefs.layoutStyle,
        },
        `GiaoAn_GDTC_THCS_Lop${prefs.grade}_Tuan${prefs.week}_Tiet${period}_CV5512.docx`
      );
      showToast?.(`Đã xuất file Word (.DOCX) Khối ${prefs.grade} – Tiết ${period} chuẩn CV 5512!`);
    } catch {
      showToast?.('Không thể tạo file .DOCX, vui lòng thử lại hoặc dùng định dạng .DOC.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportWeeklyBundleDocx = async () => {
    try {
      setIsExporting(true);
      const bundlePlans = buildWeeklyBundlePlans();
      const gradesLabel = [...prefs.bundleGrades].sort((a, b) => a - b).join('-');
      await downloadThcsDocx(
        {
          plans: bundlePlans,
          scheduleRows,
          includeSchedule: prefs.includeScheduleInBundle,
          week: prefs.week,
          dateRange,
          approvalDate,
          settings: { ...schoolSettings, schoolName: prefs.schoolNameOverride },
          layoutStyle: prefs.layoutStyle,
        },
        `BoGiaoAn_GDTC_THCS_Khoi${gradesLabel || prefs.grade}_Tuan${prefs.week}_CV5512.docx`
      );
      showToast?.(
        `Đã xuất trọn bộ Tuần ${prefs.week} (${bundlePlans.length} tiết · Khối ${gradesLabel || prefs.grade}) chuẩn CV 5512!`
      );
    } catch {
      showToast?.('Lỗi khi xuất bộ tuần .DOCX, thầy/cô thử lại giúp nhé.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSingleDoc = () => {
    downloadThcsDoc(
      {
        plans: [draftPlan],
        week: prefs.week,
        dateRange,
        approvalDate,
        settings: { ...schoolSettings, schoolName: prefs.schoolNameOverride },
        includeSchedule: false,
        layoutStyle: prefs.layoutStyle,
      },
      `GiaoAn_GDTC_THCS_Lop${prefs.grade}_Tuan${prefs.week}_Tiet${period}_CV5512.doc`
    );
    showToast?.(`Đã xuất file .DOC Khối ${prefs.grade} – Tiết ${period}.`);
  };

  const handlePrint = (wholeWeek: boolean) => {
    const plans = wholeWeek ? buildWeeklyBundlePlans() : [draftPlan];
    printThcsHtml({
      plans,
      scheduleRows,
      includeSchedule: wholeWeek && prefs.includeScheduleInBundle,
      week: prefs.week,
      dateRange,
      approvalDate,
      settings: { ...schoolSettings, schoolName: prefs.schoolNameOverride },
      layoutStyle: prefs.layoutStyle,
    });
  };

  const handleImportScheduleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.docx')) {
        const mammoth = await import('mammoth');
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setImportText(result.value);
        showToast?.(`Đã đọc nội dung từ "${file.name}". Bấm "Phân tích & Nạp" để áp dụng!`);
      } else {
        const text = await file.text();
        setImportText(text);
        showToast?.(`Đã đọc file "${file.name}". Bấm "Phân tích & Nạp" để áp dụng!`);
      }
    } catch {
      showToast?.('Không thể đọc file này. Thầy/cô có thể copy bảng Kế hoạch tuần và dán trực tiếp vào ô bên dưới.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyImportedSchedule = () => {
    if (!importText.trim()) {
      showToast?.('Vui lòng dán nội dung hoặc chọn file Kế hoạch tuần trước.');
      return;
    }
    const parsed = parseUploadedThcsWeeklyPlan(importText, prefs.week, prefs.electiveSport);
    const targetWeek = parsed.week || prefs.week;
    const targetKey = `w${targetWeek}_${prefs.electiveSport}`;

    setSavedSchedules((prev) => {
      const updated = { ...prev, [targetKey]: parsed.rows };
      try {
        window.localStorage.setItem(STORAGE_SCHEDULE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    const detectedGrades = Array.from(new Set(parsed.rows.map((r) => r.grade))).sort(
      (a, b) => a - b
    ) as ThcsGradeLevel[];

    setPrefs((prev) => ({
      ...prev,
      week: targetWeek,
      grade: detectedGrades[0] || prev.grade,
      bundleGrades: detectedGrades.length > 0 ? detectedGrades : prev.bundleGrades,
    }));

    if (parsed.dateRange) {
      handleSaveWeekDates(parsed.dateRange, approvalDate);
    }

    setIsImportScheduleOpen(false);
    setImportText('');
    setSubTab('schedule');
    showToast?.(
      `Đã phân tích & nạp ${parsed.rows.length} tiết dạy Tuần ${targetWeek} (Khối ${detectedGrades.join(', ')}) — toàn bộ giáo án CV 5512 đã tự đồng bộ!`
    );
  };

  const toggleBundleGrade = (g: ThcsGradeLevel) => {
    setPrefs((prev) => {
      const exists = prev.bundleGrades.includes(g);
      const next = exists
        ? prev.bundleGrades.filter((x) => x !== g)
        : [...prev.bundleGrades, g].sort((a, b) => a - b);
      return { ...prev, bundleGrades: next.length > 0 ? next : [g] };
    });
  };

  const kindBadge = getThcsLessonKindBadge(draftPlan.lessonKind);
  const activeSportMeta = getThcsElectiveSportMeta(prefs.electiveSport);
  const isCustomSaved = Boolean(savedEdits[planKey]);

  return (
    <div className="space-y-4">
      <TabAudioGuideBar activeTab="tab-thcs-studio" showToast={showToast} />

      {/* Top Hero & Controls Card */}
      <section className="rounded-2xl border border-indigo-200/80 bg-white shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-sky-700 px-4 sm:px-6 py-4 text-white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                    Soạn Giáo Án GDTC Cấp THCS (Khối 6 · 7 · 8 · 9)
                  </h2>
                  <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[11px] font-extrabold">
                    Chuẩn CV 5512 · KNTT 70 tiết
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                  Tích hợp sẵn chương trình 35 tuần &amp; Kế hoạch tuần 4 khối THCS · Chọn môn Tự chọn (Cầu lông, Bóng đá, Bóng rổ, Đá cầu) · Đồng bộ ngày tháng 100%.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onSwitchToPrimary && (
                <button
                  type="button"
                  onClick={onSwitchToPrimary}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Về Tiểu học (1–5)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsImportScheduleOpen(true)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Nạp KHT / TKB Trường</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const deck = buildClassroomSlideDeck({
                    level: 'thcs',
                    grade: draftPlan.grade,
                    week: draftPlan.week,
                    periodLabel: `Tiết ${draftPlan.period}`,
                    sportOrTopic: draftPlan.topic,
                    lessonTitle: draftPlan.title,
                    teacherName: draftPlan.teacherName,
                    schoolName: draftPlan.schoolName,
                    dateRange: draftPlan.dateRange,
                    objectivesHint: draftPlan.objectives.knowledge
                      .split(/\n|;/)
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .slice(0, 3),
                  });
                  setInteractiveSlideDeck(deck);
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                title="Mở phòng tạo Slide Bài giảng Tương tác THCS (55% Kênh hình · 45% Kênh chữ) & tải .PPTX mở trên Google Slides"
              >
                <MonitorPlay className="w-3.5 h-3.5" />
                <span>Slide Tương Tác (.PPTX)</span>
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportWeeklyBundleDocx}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-indigo-800 text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {isExporting
                    ? 'Đang tạo Word...'
                    : `Tải Trọn Tuần ${prefs.week} (.DOCX)`}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Selector Bar */}
        <div className="p-4 sm:px-6 bg-slate-50/70 border-b border-slate-200/80 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3 items-end">
            {/* Grade Selector */}
            <div className="xl:col-span-3">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wide mb-1">
                Chọn Khối Lớp THCS
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {THCS_GRADES.map((g) => {
                  const active = prefs.grade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, grade: g }))}
                      className={`min-h-[40px] rounded-xl font-extrabold text-sm border transition cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                      }`}
                    >
                      Lớp {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Week Selector */}
            <div className="xl:col-span-3">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wide mb-1">
                Tuần học (1–35 · {prefs.week <= 18 ? 'Học kì I' : 'Học kì II'})
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, week: Math.max(1, p.week - 1) }))}
                  className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                  title="Tuần trước"
                >
                  −
                </button>
                <select
                  value={prefs.week}
                  onChange={(e) => setPrefs((p) => ({ ...p, week: Number(e.target.value) }))}
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                    <option key={w} value={w}>
                      Tuần {w} ({w <= 18 ? 'HK1' : 'HK2'} · Tiết {(w - 1) * 2 + 1}, {w * 2})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, week: Math.min(35, p.week + 1) }))}
                  className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                  title="Tuần sau"
                >
                  +
                </button>
              </div>
            </div>

            {/* Slot in Week (Period 1 or 2) */}
            <div className="xl:col-span-3">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wide mb-1">
                Chọn Tiết Trong Tuần {prefs.week}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {([1, 2] as const).map((slot) => {
                  const slotPeriod = (prefs.week - 1) * 2 + slot;
                  const active = prefs.slotInWeek === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, slotInWeek: slot }))}
                      className={`min-h-[40px] px-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      Tiết {slot} (PPCT {slotPeriod})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Elective Sport Selector */}
            <div className="xl:col-span-3">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wide mb-1">
                Thể Thao Tự Chọn (HK2)
              </label>
              <select
                value={prefs.electiveSport}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, electiveSport: e.target.value as ThcsElectiveSport }))
                }
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {THCS_ELECTIVE_SPORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    Môn tự chọn: {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Synchronized Date Range + School Name + Bundle Grades */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3 pt-2 border-t border-slate-200/70">
            <div className="xl:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Tên trường THCS (hiển thị đầu trang)
              </label>
              <input
                type="text"
                value={prefs.schoolNameOverride}
                onChange={(e) => setPrefs((p) => ({ ...p, schoolNameOverride: e.target.value }))}
                className="w-full min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="TRƯỜNG THCS ..."
              />
            </div>

            <div className="xl:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Thời gian thực hiện (Đồng bộ KHT &amp; 4 khối)
              </label>
              <input
                type="text"
                value={dateRange}
                onChange={(e) => handleSaveWeekDates(e.target.value, approvalDate)}
                className="w-full min-h-[36px] px-3 rounded-xl border border-emerald-200 bg-emerald-50/40 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="xl:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Ngày ký duyệt
              </label>
              <input
                type="text"
                value={approvalDate}
                onChange={(e) => handleSaveWeekDates(dateRange, e.target.value)}
                className="w-full min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="xl:col-span-4">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Khối gộp khi tải Trọn tuần &amp; Định dạng CV 5512
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {THCS_GRADES.map((g) => {
                  const checked = prefs.bundleGrades.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleBundleGrade(g)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                        checked
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-white text-slate-500 border-slate-200'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                      <span>K{g}</span>
                    </button>
                  );
                })}
                <select
                  value={prefs.layoutStyle}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      layoutStyle: e.target.value as 'standard_5512' | 'table_2col',
                    }))
                  }
                  className="min-h-[34px] px-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700"
                >
                  <option value="standard_5512">Mẫu CV 5512 chuẩn</option>
                  <option value="table_2col">CV 5512 kẻ bảng 2 cột</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-tab Navigation + Action Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSubTab('lesson')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                subTab === 'lesson'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Giáo Án CV 5512 (Lớp {prefs.grade} · Tiết {period})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('schedule')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                subTab === 'schedule'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Kế Hoạch Tuần {prefs.week} ({scheduleRows.length} tiết)</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('ppct')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                subTab === 'ppct'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>PPCT 70 Tiết (Lớp {prefs.grade} · KNTT)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {subTab === 'lesson' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setIsTableDesignMode((v) => !v);
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                    !isEditing && isTableDesignMode
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                      : 'bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                  }`}
                  title="Bật/tắt các nút chèn ảnh, sơ đồ và chèn dòng trực tiếp trên bảng A4"
                >
                  {!isEditing && isTableDesignMode ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>{!isEditing && isTableDesignMode ? 'Xem bản sạch A4' : 'Chèn ảnh / Dòng'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsTableDesignMode(false);
                    setIsEditing((v) => !v);
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                    isEditing
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isEditing ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                  <span>{isEditing ? 'Xem bản sạch A4' : 'Chỉnh sửa chi tiết'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveCurrentDraft}
                  className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Lưu giáo án hiện tại và xem bản sạch A4 (không có nút chèn)"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isEditing || isTableDesignMode ? 'Lưu & Xem bản sạch' : 'Lưu giáo án'}</span>
                </button>
                <InternationalStandardViToggle
                  enabled={isIntlStandardVi}
                  onToggle={setIsIntlStandardVi}
                  onDownloadStandalone={() => {
                    downloadStandaloneAppendixWordVi(
                      [
                        {
                          level: 'thcs',
                          grade: Number(draftPlan.grade) || 6,
                          week: draftPlan.week,
                          period: draftPlan.period,
                          className: draftPlan.classList,
                          topic: draftPlan.topic || '',
                          lessonTitle: draftPlan.title || '',
                          lessonKind: draftPlan.lessonKind,
                          equipment: [draftPlan.equipment?.teacher, draftPlan.equipment?.student]
                            .filter(Boolean)
                            .join('; ')
                        }
                      ],
                      {
                        schoolName: draftPlan.schoolName || schoolSettings.schoolName,
                        departmentName: draftPlan.departmentName || schoolSettings.departmentName,
                        teacherName: draftPlan.teacherName || schoolSettings.teacherName,
                        schoolYear: schoolSettings.schoolYear,
                        dateRange: draftPlan.dateRange,
                        approvalDate: draftPlan.approvalDate
                      }
                    );
                  }}
                  compact
                />
                {isCustomSaved && (
                  <button
                    type="button"
                    onClick={handleResetCurrentPlan}
                    className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    title="Khôi phục về giáo án chuẩn ban đầu"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Mẫu gốc</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportSingleDocx}
              className="min-h-[36px] px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải tiết này (.DOCX)</span>
            </button>
            <button
              type="button"
              onClick={handleExportSingleDoc}
              className="min-h-[36px] px-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer"
            >
              .DOC
            </button>
            <button
              type="button"
              onClick={() => handlePrint(subTab === 'schedule')}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In / PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quick 2-Period Week Summary Strip */}
      {subTab === 'lesson' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {weekPairItems.map((item, idx) => {
            const slotNum = (idx + 1) as 1 | 2;
            const isSelected = prefs.slotInWeek === slotNum;
            const badge = getThcsLessonKindBadge(item.lessonKind);
            return (
              <button
                key={item.period}
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, slotInWeek: slotNum }))}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'bg-indigo-50/80 border-indigo-400 ring-1 ring-indigo-300'
                    : 'bg-white border-slate-200 hover:border-indigo-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[11px] font-extrabold text-indigo-700">
                      Lớp {prefs.grade} · Tuần {prefs.week} · Tiết {item.period}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${badge.colorClass}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                    {item.lessonTitle}
                  </p>
                </div>
                {isSelected && (
                  <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[10px] font-extrabold shrink-0">
                    Đang xem
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW 1: LESSON PLAN 5512 (PREVIEW OR INLINE EDITOR) */}
      {subTab === 'lesson' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {isEditing ? (
            <div className="p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Chỉnh sửa giáo án chuẩn Công văn 5512 — Lớp {draftPlan.grade} · Tiết {draftPlan.period}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Mọi thay đổi được lưu riêng cho tiết này và tự động xuất ra file Word (.DOCX / .DOC).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftPlan(currentPlan);
                      setIsEditing(false);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCurrentDraft}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Lưu giáo án này</span>
                  </button>
                </div>
              </div>

              {/* Metadata inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chủ đề / Phần</label>
                  <input
                    type="text"
                    value={draftPlan.topic}
                    onChange={(e) => setDraftPlan((p) => ({ ...p, topic: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tên bài dạy</label>
                  <input
                    type="text"
                    value={draftPlan.title}
                    onChange={(e) => setDraftPlan((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tổ chuyên môn</label>
                  <input
                    type="text"
                    value={draftPlan.departmentName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftPlan((p) => ({ ...p, departmentName: val }));
                      setPrefs((p) => ({ ...p, departmentName: val }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lớp giảng dạy (VD: 6A1, 6A2)</label>
                  <input
                    type="text"
                    value={draftPlan.classList}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftPlan((p) => ({ ...p, classList: val }));
                      setPrefs((p) => ({
                        ...p,
                        classByGrade: { ...p.classByGrade, [prefs.grade]: val },
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              {/* Section I: Mục tiêu */}
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h4 className="text-sm font-extrabold text-indigo-800">I. MỤC TIÊU</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">1. Về kiến thức</label>
                    <textarea
                      rows={3}
                      value={draftPlan.objectives.knowledge}
                      onChange={(e) =>
                        setDraftPlan((p) => ({
                          ...p,
                          objectives: { ...p.objectives, knowledge: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">2a. Năng lực chung</label>
                    <textarea
                      rows={3}
                      value={draftPlan.objectives.generalCompetencies}
                      onChange={(e) =>
                        setDraftPlan((p) => ({
                          ...p,
                          objectives: { ...p.objectives, generalCompetencies: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">2b. Năng lực đặc thù GDTC</label>
                    <textarea
                      rows={3}
                      value={draftPlan.objectives.specificCompetencies}
                      onChange={(e) =>
                        setDraftPlan((p) => ({
                          ...p,
                          objectives: { ...p.objectives, specificCompetencies: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">3. Phẩm chất</label>
                    <textarea
                      rows={3}
                      value={draftPlan.objectives.qualities}
                      onChange={(e) =>
                        setDraftPlan((p) => ({
                          ...p,
                          objectives: { ...p.objectives, qualities: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4. Nội dung lồng ghép / Tích hợp (NLS, GDQPAN, BVMT, KNS)
                  </label>
                  <input
                    type="text"
                    value={draftPlan.objectives.integration}
                    onChange={(e) =>
                      setDraftPlan((p) => ({
                        ...p,
                        objectives: { ...p.objectives, integration: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
              </div>

              {/* Section II: Thiết bị */}
              <div className="space-y-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h4 className="text-sm font-extrabold text-indigo-800">II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">1. Giáo viên</label>
                    <textarea
                      rows={2}
                      value={draftPlan.equipment.teacher}
                      onChange={(e) =>
                        setDraftPlan((p) => ({
                          ...p,
                          equipment: { ...p.equipment, teacher: e.target.value },
                        }))
                      }
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">2. Học sinh</label>
                    <textarea
                      rows={2}
                      value={draftPlan.equipment.student}
                      onChange={(e) =>
                        setDraftPlan((p) => ({
                          ...p,
                          equipment: { ...p.equipment, student: e.target.value },
                        }))
                      }
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">3. Địa điểm tập luyện</label>
                    <textarea
                      rows={2}
                      value={draftPlan.equipment.venue}
                      onChange={(e) =>
                        setDraftPlan((p) => ({
                          ...p,
                          equipment: { ...p.equipment, venue: e.target.value },
                        }))
                      }
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Section III: 4 Activities */}
              <div className="space-y-4">
                <h4 className="text-sm font-extrabold text-indigo-800">III. TIẾN TRÌNH DẠY HỌC (4 HOẠT ĐỘNG CV 5512)</h4>
                {draftPlan.activities.map((act, idx) => (
                  <div
                    key={act.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Tên hoạt động ({act.code})
                        </label>
                        <input
                          type="text"
                          value={act.title}
                          onChange={(e) => handleUpdateActivity(idx, 'title', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Thời lượng</label>
                        <input
                          type="text"
                          value={act.durationLabel}
                          onChange={(e) => handleUpdateActivity(idx, 'durationLabel', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">a) Mục tiêu</label>
                        <textarea
                          rows={2}
                          value={act.goal}
                          onChange={(e) => handleUpdateActivity(idx, 'goal', e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">c) Sản phẩm</label>
                        <textarea
                          rows={2}
                          value={act.product}
                          onChange={(e) => handleUpdateActivity(idx, 'product', e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">b) Nội dung</label>
                        <textarea
                          rows={3}
                          value={act.content}
                          onChange={(e) => handleUpdateActivity(idx, 'content', e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div className="space-y-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Lượng vận động</label>
                          <input
                            type="text"
                            value={act.lvd}
                            onChange={(e) => handleUpdateActivity(idx, 'lvd', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Đội hình sân bãi</label>
                          <input
                            type="text"
                            value={act.formationNote}
                            onChange={(e) => handleUpdateActivity(idx, 'formationNote', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/70">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">d.1) Chuyển giao nhiệm vụ</label>
                        <textarea
                          rows={2}
                          value={act.step1Transfer}
                          onChange={(e) => handleUpdateActivity(idx, 'step1Transfer', e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">d.2) Thực hiện nhiệm vụ</label>
                        <textarea
                          rows={2}
                          value={act.step2Execute}
                          onChange={(e) => handleUpdateActivity(idx, 'step2Execute', e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">d.3) Báo cáo, thảo luận</label>
                        <textarea
                          rows={2}
                          value={act.step3Report}
                          onChange={(e) => handleUpdateActivity(idx, 'step3Report', e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">d.4) Kết luận, nhận định</label>
                        <textarea
                          rows={2}
                          value={act.step4Conclude}
                          onChange={(e) => handleUpdateActivity(idx, 'step4Conclude', e.target.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>

                    {/* In-Table Images & Extra Rows Manager (Edit Mode) */}
                    {(() => {
                      const mainLeftImgs = act.leftAttachments || [];
                      const mainRightImgs = [...(act.rightAttachments || []), ...(act.attachments || [])];
                      const extraRows = act.extraRows || [];
                      return (
                        <div className="pt-2.5 border-t border-slate-200/80 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-indigo-800">
                              Hình ảnh &amp; Sơ đồ trong bảng 2 cột ({mainLeftImgs.length + mainRightImgs.length} hình dòng chính · {extraRows.length} dòng chèn thêm)
                            </span>
                            <button
                              type="button"
                              onClick={() => handleInsertTableRow(idx)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition shadow-xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Chèn thêm dòng vào bảng</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* Main row left column attachments */}
                            <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-[11px] font-bold text-slate-700">
                                  Cột trái (Ảnh kỹ thuật SGK / minh họa)
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setSgkPickerTarget({ actIdx: idx, col: 'left' })}
                                    className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <ImagePlus className="w-3 h-3" />
                                    <span>Chèn ảnh SGK</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMediaPickerTarget({ actIdx: idx, col: 'left' })}
                                    className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Compass className="w-3 h-3" />
                                    <span>Tải ảnh</span>
                                  </button>
                                </div>
                              </div>
                              {mainLeftImgs.length > 0 ? (
                                <div className="grid grid-cols-2 gap-2">
                                  {mainLeftImgs.map((att) => (
                                    <div
                                      key={att.id}
                                      className="relative bg-slate-50 rounded-lg border border-slate-200 p-1.5"
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveCellAttachment({ actIdx: idx, col: 'left' }, att.id)
                                        }
                                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
                                        title="Gỡ hình này"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                      <img
                                        src={att.url}
                                        alt={att.title}
                                        className="w-full h-24 object-contain rounded bg-white"
                                      />
                                      <div className="text-[10.5px] font-semibold text-slate-700 text-center line-clamp-2 mt-1">
                                        {att.title}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">
                                  Chưa chèn ảnh vào cột trái của dòng chính.
                                </div>
                              )}
                            </div>

                            {/* Main row right column attachments */}
                            <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-[11px] font-bold text-slate-700">
                                  Cột phải (Sơ đồ đội hình &amp; sân đấu)
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setFormationModalTarget({ actIdx: idx, col: 'right' })}
                                    className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <LayoutGrid className="w-3 h-3" />
                                    <span>+ Kho sơ đồ</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setFormationStudioTarget({ actIdx: idx, col: 'right' })}
                                    className="px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Palette className="w-3 h-3" />
                                    <span>Studio tự vẽ</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMediaPickerTarget({ actIdx: idx, col: 'right' })}
                                    className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Compass className="w-3 h-3" />
                                    <span>Sân / Tải ảnh</span>
                                  </button>
                                </div>
                              </div>
                              {mainRightImgs.length > 0 ? (
                                <div className="grid grid-cols-2 gap-2">
                                  {mainRightImgs.map((att) => (
                                    <div
                                      key={att.id}
                                      className="relative bg-slate-50 rounded-lg border border-slate-200 p-1.5"
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveCellAttachment({ actIdx: idx, col: 'right' }, att.id)
                                        }
                                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
                                        title="Gỡ sơ đồ này"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                      <img
                                        src={att.url}
                                        alt={att.title}
                                        className="w-full h-24 object-contain rounded bg-white"
                                      />
                                      <div className="text-[10.5px] font-semibold text-slate-700 text-center line-clamp-2 mt-1">
                                        {att.title}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">
                                  Chưa chèn sơ đồ vào cột phải của dòng chính.
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Extra inserted table rows in Edit Mode */}
                          {extraRows.length > 0 && (
                            <div className="space-y-2">
                              {extraRows.map((row, rIdx) => (
                                <div
                                  key={row.id}
                                  className="rounded-xl border border-indigo-200 bg-white p-3 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold text-indigo-700">
                                      Dòng chèn thêm #{rIdx + 1} (trong bảng Tổ chức thực hiện)
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleMoveTableRow(idx, row.id, -1)}
                                        disabled={rIdx === 0}
                                        className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                                        title="Di chuyển lên"
                                      >
                                        <ArrowUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleMoveTableRow(idx, row.id, 1)}
                                        disabled={rIdx === extraRows.length - 1}
                                        className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                                        title="Di chuyển xuống"
                                      >
                                        <ArrowDown className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleInsertTableRow(idx, row.id)}
                                        className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold cursor-pointer"
                                      >
                                        + Dòng dưới
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteTableRow(idx, row.id)}
                                        className="p-1 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer"
                                        title="Xóa dòng này"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    <div className="space-y-1.5">
                                      <textarea
                                        rows={2}
                                        value={row.leftContent}
                                        onChange={(e) =>
                                          handleUpdateTableRow(idx, row.id, 'leftContent', e.target.value)
                                        }
                                        placeholder="Nội dung cột trái (Hoạt động GV & HS / Bài tập / Trò chơi)..."
                                        className="w-full p-2 rounded-lg border border-slate-200 text-xs"
                                      />
                                      <div className="flex flex-wrap gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSgkPickerTarget({ actIdx: idx, col: 'left', extraRowId: row.id })
                                          }
                                          className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <ImagePlus className="w-3 h-3" />
                                          <span>Chèn ảnh SGK</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setMediaPickerTarget({ actIdx: idx, col: 'left', extraRowId: row.id })
                                          }
                                          className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <Compass className="w-3 h-3" />
                                          <span>Sân / Tải ảnh</span>
                                        </button>
                                      </div>
                                      {row.leftImages && row.leftImages.length > 0 && (
                                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                                          {row.leftImages.map((att) => (
                                            <div key={att.id} className="relative border border-slate-200 rounded p-1 bg-slate-50">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleRemoveCellAttachment(
                                                    { actIdx: idx, col: 'left', extraRowId: row.id },
                                                    att.id
                                                  )
                                                }
                                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                              <img src={att.url} alt={att.title} className="w-full h-20 object-contain bg-white rounded" />
                                              <div className="text-[10px] text-center text-slate-600 line-clamp-1 mt-0.5">{att.title}</div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    <div className="space-y-1.5">
                                      <textarea
                                        rows={2}
                                        value={row.rightContent}
                                        onChange={(e) =>
                                          handleUpdateTableRow(idx, row.id, 'rightContent', e.target.value)
                                        }
                                        placeholder="Nội dung cột phải (Lượng vận động & Tổ chức đội hình)..."
                                        className="w-full p-2 rounded-lg border border-slate-200 text-xs"
                                      />
                                      <div className="flex flex-wrap gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setFormationModalTarget({ actIdx: idx, col: 'right', extraRowId: row.id })
                                          }
                                          className="px-2 py-0.5 rounded bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <LayoutGrid className="w-3 h-3" />
                                          <span>+ Kho sơ đồ</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setFormationStudioTarget({ actIdx: idx, col: 'right', extraRowId: row.id })
                                          }
                                          className="px-2 py-0.5 rounded bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <Palette className="w-3 h-3" />
                                          <span>Studio tự vẽ</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setMediaPickerTarget({ actIdx: idx, col: 'right', extraRowId: row.id })
                                          }
                                          className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <Compass className="w-3 h-3" />
                                          <span>Sân / Tải ảnh</span>
                                        </button>
                                      </div>
                                      {row.rightImages && row.rightImages.length > 0 && (
                                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                                          {row.rightImages.map((att) => (
                                            <div key={att.id} className="relative border border-slate-200 rounded p-1 bg-slate-50">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleRemoveCellAttachment(
                                                    { actIdx: idx, col: 'right', extraRowId: row.id },
                                                    att.id
                                                  )
                                                }
                                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                              <img src={att.url} alt={att.title} className="w-full h-20 object-contain bg-white rounded" />
                                              <div className="text-[10px] text-center text-slate-600 line-clamp-1 mt-0.5">{att.title}</div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>

              {/* Section IV */}
              <div className="space-y-1.5">
                <h4 className="text-sm font-extrabold text-indigo-800">
                  IV. ĐIỀU CHỈNH, RÚT KINH NGHIỆM SAU BÀI DẠY
                </h4>
                <textarea
                  rows={3}
                  value={draftPlan.postLessonReflection}
                  onChange={(e) => setDraftPlan((p) => ({ ...p, postLessonReflection: e.target.value }))}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
          ) : (
            /* A4 Document Preview */
            <div className="p-4 sm:p-8 bg-slate-100/70 space-y-3">
              {isTableDesignMode && (
                <div className="no-print max-w-[840px] mx-auto px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-indigo-950 font-semibold">
                    <ImagePlus className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>
                      Đang bật chế độ <strong>Chèn ảnh, Sơ đồ &amp; Dòng trong bảng</strong>. Bấm{' '}
                      <strong>Lưu &amp; Xem bản sạch</strong> khi hoàn tất để ẩn toàn bộ nút chèn.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSaveCurrentDraft}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu &amp; Xem bản sạch</span>
                    </button>
                  </div>
                </div>
              )}
              <div className="max-w-[840px] mx-auto">
                {(() => {
                  const acts = Array.isArray(draftPlan.activities) ? draftPlan.activities : [];
                  const equipmentStr = [draftPlan.equipment?.teacher, draftPlan.equipment?.student]
                    .filter(Boolean)
                    .join('; ');
                  const bodySample = acts
                    .map(
                      (a) =>
                        `${a.goal || ''} ${a.content || ''} ${a.step1Transfer || ''} ${a.step2Execute || ''} ${a.step4Conclude || ''} ${a.formationNote || ''}`
                    )
                    .join(' ')
                    .slice(0, 2500);
                  const hasVisualsOrFormations = acts.some(
                    (a) =>
                      Boolean(a.formationNote?.trim()) ||
                      (Array.isArray(a.attachments) && a.attachments.length > 0) ||
                      (Array.isArray(a.leftAttachments) && a.leftAttachments.length > 0) ||
                      (Array.isArray(a.rightAttachments) && a.rightAttachments.length > 0)
                  );
                  const attachCount = acts.reduce(
                    (sum, a) =>
                      sum +
                      (a.attachments?.length || 0) +
                      (a.leftAttachments?.length || 0) +
                      (a.rightAttachments?.length || 0),
                    0
                  );
                  const formationNotes = acts
                    .map((a) => cleanAuditExcerpt(a.formationNote, 55))
                    .filter(Boolean)
                    .slice(0, 2);
                  const visualsSummary =
                    attachCount > 0 || formationNotes.length > 0
                      ? `${attachCount > 0 ? `Đã gắn ${attachCount} ảnh/sơ đồ trực quan` : 'Mô tả đội hình chi tiết'}${
                          formationNotes.length > 0 ? ` · Đội hình: ${formationNotes.join('; ')}` : ''
                        }`
                      : undefined;
                  const structureItems = acts.map(
                    (a) => `${a.code}: ${cleanAuditExcerpt(a.title, 42)}${a.durationLabel ? ` (${a.durationLabel})` : ''}`
                  );
                  const lvdExcerpts = acts
                    .map((a) => {
                      const txt = cleanAuditExcerpt(a.lvd || a.durationLabel, 48);
                      return txt ? `${a.code}: ${txt}` : '';
                    })
                    .filter(Boolean);
                  const totalMinutesLabel = extractMinutesTotalLabel(
                    acts.map((a) => `${a.durationLabel || ''} ${a.lvd || ''}`)
                  );
                  const practiceAct = acts.find((a) => a.code === 'HĐ3') || acts[2];
                  const assessAct = acts.find((a) => a.code === 'HĐ4') || acts[acts.length - 1];

                  return (
                    <LessonDualStandardScoreBar
                      lessonLabel={`THCS Lớp ${draftPlan.grade} · Tuần ${draftPlan.week} · Tiết ${draftPlan.period}`}
                      insertEnabled={isIntlStandardVi}
                      onToggleInsert={setIsIntlStandardVi}
                      auditInput={{
                        level: 'thcs',
                        grade: Number(draftPlan.grade) || 6,
                        week: draftPlan.week,
                        period: draftPlan.period,
                        topic: draftPlan.topic || '',
                        lessonTitle: draftPlan.title || '',
                        lessonKind: draftPlan.lessonKind,
                        equipment: equipmentStr,
                        hasObjectives: Boolean(draftPlan.objectives?.knowledge?.trim()),
                        hasCompetenciesAndQualities: Boolean(
                          (draftPlan.objectives?.generalCompetencies?.trim() ||
                            draftPlan.objectives?.specificCompetencies?.trim()) &&
                            draftPlan.objectives?.qualities?.trim()
                        ),
                        hasInclusiveSupport: /hòa nhập|khuyết tật|giảm tải|thể trạng yếu/i.test(bodySample),
                        hasIntegrations: Boolean(draftPlan.objectives?.integration?.trim()),
                        hasEquipmentAndVenue: Boolean(
                          draftPlan.equipment?.venue?.trim() &&
                            (draftPlan.equipment?.teacher?.trim() || draftPlan.equipment?.student?.trim())
                        ),
                        activityOrRowCount: acts.length,
                        hasQuantifiedLvd: acts.some((a) => Boolean((a.lvd || a.durationLabel) && /\d/.test(a.lvd || a.durationLabel))),
                        hasVisualsOrFormations,
                        hasCommonErrorsOrDrills: /lỗi sai|sửa sai|phân bậc|chiến thuật|đấu tập/i.test(bodySample),
                        hasReflectionSection: true,
                        intlAppendixAttached: isIntlStandardVi,
                        bodyTextSample: bodySample,
                        evidence: {
                          objectivesExcerpt: [
                            draftPlan.objectives?.knowledge && `Kiến thức: ${draftPlan.objectives.knowledge}`,
                            draftPlan.objectives?.specificCompetencies && `NL đặc thù: ${draftPlan.objectives.specificCompetencies}`
                          ]
                            .filter(Boolean)
                            .join(' · '),
                          competenciesExcerpt: [
                            draftPlan.objectives?.generalCompetencies && `NL chung: ${draftPlan.objectives.generalCompetencies}`,
                            draftPlan.objectives?.qualities && `Phẩm chất: ${draftPlan.objectives.qualities}`
                          ]
                            .filter(Boolean)
                            .join(' · '),
                          integrationExcerpt: draftPlan.objectives?.integration,
                          equipmentExcerpt: [
                            draftPlan.equipment?.venue && `Sân bãi: ${draftPlan.equipment.venue}`,
                            draftPlan.equipment?.teacher && `GV: ${draftPlan.equipment.teacher}`,
                            draftPlan.equipment?.student && `HS: ${draftPlan.equipment.student}`
                          ]
                            .filter(Boolean)
                            .join(' | '),
                          structureItems,
                          lvdExcerpts,
                          totalMinutesLabel,
                          visualsSummary,
                          drillsOrErrorsExcerpt: practiceAct
                            ? `${practiceAct.code} – ${practiceAct.step2Execute || practiceAct.content || ''}`
                            : undefined,
                          assessmentExcerpt: assessAct
                            ? `${assessAct.code} – ${assessAct.step4Conclude || assessAct.product || ''}`
                            : undefined,
                          reflectionExcerpt: draftPlan.postLessonReflection?.trim() || undefined
                        }
                      }}
                      appendixLessonMeta={{
                        level: 'thcs',
                        grade: Number(draftPlan.grade) || 6,
                        week: draftPlan.week,
                        period: draftPlan.period,
                        className: draftPlan.classList,
                        topic: draftPlan.topic || '',
                        lessonTitle: draftPlan.title || '',
                        lessonKind: draftPlan.lessonKind,
                        equipment: equipmentStr
                      }}
                      appendixDocMeta={{
                        schoolName: draftPlan.schoolName || schoolSettings.schoolName,
                        departmentName: draftPlan.departmentName || schoolSettings.departmentName,
                        teacherName: draftPlan.teacherName || schoolSettings.teacherName,
                        schoolYear: schoolSettings.schoolYear,
                        dateRange: draftPlan.dateRange,
                        approvalDate: draftPlan.approvalDate
                      }}
                    />
                  );
                })()}
              </div>
              <article
                className="max-w-[840px] mx-auto bg-white shadow-md border border-slate-200 px-6 sm:px-12 py-8 sm:py-10 text-slate-950 leading-relaxed"
                style={{ fontFamily: '"Times New Roman", Times, serif' }}
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between gap-2 text-[14px] pb-3 border-b border-slate-200">
                  <div>
                    <div>
                      <strong>Trường:</strong> {draftPlan.schoolName}
                    </div>
                    <div>
                      <strong>Tổ:</strong> {draftPlan.departmentName}
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <div>
                      <strong>Họ và tên giáo viên:</strong> {draftPlan.teacherName}
                    </div>
                    <div className="italic text-[13px]">
                      Năm học: {schoolSettings.schoolYear || '2026 - 2027'}
                    </div>
                  </div>
                </div>

                {/* Title Block */}
                <div className="text-center my-5 space-y-1">
                  <div className="text-[17px] font-bold tracking-wide">
                    KẾ HOẠCH BÀI DẠY (CHUẨN CÔNG VĂN 5512)
                  </div>
                  <div className="text-[15px] font-bold text-slate-900">{draftPlan.topic}</div>
                  <div className="text-[15.5px] font-bold uppercase text-indigo-950">
                    TÊN BÀI DẠY: {draftPlan.title}
                  </div>
                  <div className="text-[14px]">
                    Môn học: <strong>Giáo dục thể chất</strong>; Lớp:{' '}
                    <strong>{draftPlan.classList}</strong> (Khối {draftPlan.grade}) · Bộ sách: Kết nối tri thức · Tự chọn: {activeSportMeta.name}
                  </div>
                  <div className="text-[14px] italic text-slate-700">
                    Tuần {draftPlan.week} (Học kì {draftPlan.semester}) · Tiết PPCT:{' '}
                    <strong>{draftPlan.period}</strong> · Thời lượng: {draftPlan.durationMinutes} phút ·{' '}
                    {dateRange}
                  </div>
                  <div className="pt-1 flex justify-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold border ${kindBadge.colorClass}`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {kindBadge.label}
                    </span>
                  </div>
                </div>

                {/* I. MỤC TIÊU */}
                <section className="space-y-1.5 text-[14.5px]">
                  <h3 className="text-[15px] font-bold uppercase pt-2">I. MỤC TIÊU</h3>
                  <div>
                    <strong>1. Về kiến thức:</strong>
                    <div className="whitespace-pre-line pl-3 mt-0.5">{draftPlan.objectives.knowledge}</div>
                  </div>
                  <div>
                    <strong>2. Về năng lực:</strong>
                    <div className="pl-3 mt-0.5 space-y-1">
                      <div>
                        <em>a) Năng lực chung:</em>
                        <div className="whitespace-pre-line pl-3">{draftPlan.objectives.generalCompetencies}</div>
                      </div>
                      <div>
                        <em>b) Năng lực đặc thù môn GDTC:</em>
                        <div className="whitespace-pre-line pl-3">{draftPlan.objectives.specificCompetencies}</div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <strong>3. Về phẩm chất:</strong>
                    <div className="whitespace-pre-line pl-3 mt-0.5">{draftPlan.objectives.qualities}</div>
                  </div>
                  {draftPlan.objectives.integration && (
                    <div>
                      <strong>4. Nội dung lồng ghép / Tích hợp:</strong>{' '}
                      <span>{draftPlan.objectives.integration}</span>
                    </div>
                  )}
                </section>

                {/* II. THIẾT BỊ */}
                <section className="space-y-1 text-[14.5px] mt-4">
                  <h3 className="text-[15px] font-bold uppercase">II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU</h3>
                  <div>
                    <strong>1. Đối với giáo viên:</strong> {draftPlan.equipment.teacher}
                  </div>
                  <div>
                    <strong>2. Đối với học sinh:</strong> {draftPlan.equipment.student}
                  </div>
                  <div>
                    <strong>3. Địa điểm tập luyện:</strong> {draftPlan.equipment.venue}
                  </div>
                </section>

                {/* III. TIẾN TRÌNH DẠY HỌC */}
                <section className="space-y-4 text-[14.5px] mt-4">
                  <h3 className="text-[15px] font-bold uppercase">III. TIẾN TRÌNH DẠY HỌC</h3>
                  {draftPlan.activities.map((act, actIdx) => {
                    const mainLeftImgs = act.leftAttachments || [];
                    const mainRightImgs = [...(act.rightAttachments || []), ...(act.attachments || [])];
                    const extraRows = act.extraRows || [];
                    const useTableLayout = prefs.layoutStyle === 'table_2col' || extraRows.length > 0;
                    const allStandardImgs = [...mainLeftImgs, ...mainRightImgs];

                    return (
                      <div key={act.id} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-bold text-[15px]">
                            {act.title}{' '}
                            <span className="font-normal italic">({act.durationLabel})</span>
                          </h4>
                          {isTableDesignMode && (
                            <div className="no-print font-sans flex flex-wrap items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleInsertTableRow(actIdx)}
                                className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition shadow-xs"
                                title="Chèn thêm một dòng mới vào bảng Tổ chức thực hiện"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Chèn dòng</span>
                              </button>
                              {!useTableLayout && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setSgkPickerTarget({ actIdx, col: 'left' })}
                                    className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                                  >
                                    <ImagePlus className="w-3 h-3" />
                                    <span>Chèn ảnh</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setFormationModalTarget({ actIdx, col: 'right' })}
                                    className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                                  >
                                    <LayoutGrid className="w-3 h-3" />
                                    <span>Kho Sơ Đồ</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setFormationStudioTarget({ actIdx, col: 'right' })}
                                    className="px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                                  >
                                    <Palette className="w-3 h-3" />
                                    <span>Studio tự vẽ</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMediaPickerTarget({ actIdx, col: 'right' })}
                                    className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                                  >
                                    <Compass className="w-3 h-3" />
                                    <span>Sân / Tải ảnh</span>
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="text-justify">
                          <strong>a) Mục tiêu:</strong> {act.goal}
                        </div>
                        <div className="text-justify">
                          <strong>b) Nội dung:</strong>
                          <div className="whitespace-pre-line pl-3 mt-0.5">{act.content}</div>
                          <div className="pl-3 italic text-slate-700">
                            - Lượng vận động: {act.lvd}
                          </div>
                        </div>
                        <div className="text-justify">
                          <strong>c) Sản phẩm:</strong> {act.product}
                        </div>
                        <div className="text-justify">
                          <strong>d) Tổ chức thực hiện:</strong>
                          {useTableLayout ? (
                            <table className="w-full border-collapse border border-slate-900 mt-1.5 text-[13.5px]">
                              <thead>
                                <tr className="bg-slate-100">
                                  <th className="border border-slate-900 p-2 w-[58%] text-center">
                                    Hoạt động của Giáo viên và Học sinh (4 bước CV 5512)
                                  </th>
                                  <th className="border border-slate-900 p-2 w-[42%] text-center">
                                    Lượng vận động &amp; Tổ chức đội hình
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {/* Main 4-step row — ALL images render INSIDE the table cells */}
                                <tr>
                                  <td className="border border-slate-900 p-2 align-top space-y-1">
                                    <div>
                                      <strong>- Bước 1 (Chuyển giao):</strong> {act.step1Transfer}
                                    </div>
                                    <div>
                                      <strong>- Bước 2 (Thực hiện):</strong> {act.step2Execute}
                                    </div>
                                    <div>
                                      <strong>- Bước 3 (Báo cáo, thảo luận):</strong> {act.step3Report}
                                    </div>
                                    <div>
                                      <strong>- Bước 4 (Kết luận, nhận định):</strong> {act.step4Conclude}
                                    </div>

                                    {mainLeftImgs.length > 0 && (
                                      <div className="pt-2 space-y-2">
                                        {mainLeftImgs.map((att) => (
                                          <figure
                                            key={att.id}
                                            className={`relative group text-center ${
                                              isTableDesignMode
                                                ? 'border border-slate-200 rounded-lg p-1.5 bg-slate-50/50'
                                                : 'py-1'
                                            }`}
                                          >
                                            {isTableDesignMode && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleRemoveCellAttachment({ actIdx, col: 'left' }, att.id)
                                                }
                                                className="no-print font-sans absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs cursor-pointer"
                                                title="Gỡ hình này"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                            )}
                                            <img
                                              src={att.url}
                                              alt={att.title}
                                              className="mx-auto max-h-44 max-w-full object-contain rounded"
                                            />
                                            <figcaption className="mt-1 text-[12px] italic text-slate-700">
                                              {att.title}
                                            </figcaption>
                                          </figure>
                                        ))}
                                      </div>
                                    )}

                                    {isTableDesignMode && (
                                      <div className="no-print font-sans pt-1.5 flex flex-wrap gap-1">
                                        <button
                                          type="button"
                                          onClick={() => setSgkPickerTarget({ actIdx, col: 'left' })}
                                          className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          title="Chèn ảnh SGK trực tiếp vào ô cột trái này"
                                        >
                                          <ImagePlus className="w-3 h-3" />
                                          <span>Chèn ảnh SGK</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setMediaPickerTarget({ actIdx, col: 'left' })}
                                          className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          title="Chọn ảnh sân đấu hoặc tải ảnh từ máy vào ô này"
                                        >
                                          <Compass className="w-3 h-3" />
                                          <span>Sân / Tải ảnh</span>
                                        </button>
                                      </div>
                                    )}
                                  </td>

                                  <td className="border border-slate-900 p-2 align-top space-y-1.5">
                                    <div>
                                      <strong>Lượng vận động:</strong> {act.lvd}
                                    </div>
                                    <div>
                                      <strong>Đội hình tổ chức:</strong> {act.formationNote}
                                    </div>

                                    {mainRightImgs.length > 0 && (
                                      <div className="pt-1.5 space-y-2">
                                        {mainRightImgs.map((att) => (
                                          <figure
                                            key={att.id}
                                            className={`relative group text-center ${
                                              isTableDesignMode
                                                ? 'border border-slate-200 rounded-lg p-1.5 bg-slate-50/50'
                                                : 'py-1'
                                            }`}
                                          >
                                            {isTableDesignMode && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleRemoveCellAttachment({ actIdx, col: 'right' }, att.id)
                                                }
                                                className="no-print font-sans absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs cursor-pointer"
                                                title="Gỡ sơ đồ/hình này"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                            )}
                                            <img
                                              src={att.url}
                                              alt={att.title}
                                              className="mx-auto max-h-40 max-w-full object-contain rounded"
                                            />
                                            <figcaption className="mt-1 text-[12px] italic text-slate-700">
                                              {att.title}
                                            </figcaption>
                                          </figure>
                                        ))}
                                      </div>
                                    )}

                                    {isTableDesignMode && (
                                      <div className="no-print font-sans pt-1.5 flex flex-wrap gap-1">
                                        <button
                                          type="button"
                                          onClick={() => setFormationModalTarget({ actIdx, col: 'right' })}
                                          className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <LayoutGrid className="w-3 h-3" />
                                          <span>+ Kho sơ đồ</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setFormationStudioTarget({ actIdx, col: 'right' })}
                                          className="px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <Palette className="w-3 h-3" />
                                          <span>Studio tự vẽ</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setSgkPickerTarget({ actIdx, col: 'right' })}
                                          className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <ImagePlus className="w-3 h-3" />
                                          <span>Ảnh SGK</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setMediaPickerTarget({ actIdx, col: 'right' })}
                                          className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <Compass className="w-3 h-3" />
                                          <span>Sân / Tải ảnh</span>
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>

                                {/* Custom Inserted Rows inside the SAME table */}
                                {extraRows.map((row, rIdx) => (
                                  <tr key={row.id} className="group/row">
                                    <td className="border border-slate-900 p-2 align-top space-y-1.5">
                                      {isTableDesignMode ? (
                                        <textarea
                                          rows={2}
                                          value={row.leftContent}
                                          onChange={(e) =>
                                            handleUpdateTableRow(actIdx, row.id, 'leftContent', e.target.value)
                                          }
                                          placeholder="Nhập nội dung hoạt động / bài tập / trò chơi cho dòng này..."
                                          className="w-full bg-transparent text-[13.5px] leading-snug text-slate-950 resize-y rounded px-1 py-0.5 border border-dashed border-slate-300/80 hover:border-indigo-400 focus:border-indigo-600 focus:outline-none print:border-none"
                                        />
                                      ) : (
                                        row.leftContent.trim() && (
                                          <div className="whitespace-pre-line">{row.leftContent}</div>
                                        )
                                      )}

                                      {row.leftImages && row.leftImages.length > 0 && (
                                        <div className="space-y-2">
                                          {row.leftImages.map((att) => (
                                            <figure
                                              key={att.id}
                                              className={`relative group text-center ${
                                                isTableDesignMode
                                                  ? 'border border-slate-200 rounded-lg p-1.5 bg-slate-50/50'
                                                  : 'py-1'
                                              }`}
                                            >
                                              {isTableDesignMode && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleRemoveCellAttachment(
                                                      { actIdx, col: 'left', extraRowId: row.id },
                                                      att.id
                                                    )
                                                  }
                                                  className="no-print font-sans absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs cursor-pointer"
                                                  title="Gỡ hình này"
                                                >
                                                  <X className="w-3 h-3" />
                                                </button>
                                              )}
                                              <img
                                                src={att.url}
                                                alt={att.title}
                                                className="mx-auto max-h-44 max-w-full object-contain rounded"
                                              />
                                              <figcaption className="mt-1 text-[12px] italic text-slate-700">
                                                {att.title}
                                              </figcaption>
                                            </figure>
                                          ))}
                                        </div>
                                      )}

                                      {isTableDesignMode && (
                                        <div className="no-print font-sans flex flex-wrap items-center gap-1 pt-0.5">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setSgkPickerTarget({ actIdx, col: 'left', extraRowId: row.id })
                                            }
                                            className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          >
                                            <ImagePlus className="w-3 h-3" />
                                            <span>Chèn ảnh SGK</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setMediaPickerTarget({ actIdx, col: 'left', extraRowId: row.id })
                                            }
                                            className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          >
                                            <Compass className="w-3 h-3" />
                                            <span>Sân / Tải ảnh</span>
                                          </button>
                                        </div>
                                      )}
                                    </td>

                                    <td className="border border-slate-900 p-2 align-top space-y-1.5">
                                      {isTableDesignMode && (
                                        <div className="no-print font-sans flex items-center justify-between gap-1 pb-0.5">
                                          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                            Dòng +{rIdx + 1}
                                          </span>
                                          <div className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => handleMoveTableRow(actIdx, row.id, -1)}
                                              disabled={rIdx === 0}
                                              className="p-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                                              title="Đưa dòng lên"
                                            >
                                              <ArrowUp className="w-3 h-3" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleMoveTableRow(actIdx, row.id, 1)}
                                              disabled={rIdx === extraRows.length - 1}
                                              className="p-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                                              title="Đưa dòng xuống"
                                            >
                                              <ArrowDown className="w-3 h-3" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleInsertTableRow(actIdx, row.id)}
                                              className="px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10px] font-bold cursor-pointer"
                                              title="Chèn thêm dòng ngay bên dưới"
                                            >
                                              + Dòng dưới
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteTableRow(actIdx, row.id)}
                                              className="p-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer"
                                              title="Xóa dòng này"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {isTableDesignMode ? (
                                        <textarea
                                          rows={2}
                                          value={row.rightContent}
                                          onChange={(e) =>
                                            handleUpdateTableRow(actIdx, row.id, 'rightContent', e.target.value)
                                          }
                                          placeholder="Nhập lượng vận động & tổ chức đội hình..."
                                          className="w-full bg-transparent text-[13.5px] leading-snug text-slate-950 resize-y rounded px-1 py-0.5 border border-dashed border-slate-300/80 hover:border-indigo-400 focus:border-indigo-600 focus:outline-none print:border-none"
                                        />
                                      ) : (
                                        row.rightContent.trim() && (
                                          <div className="whitespace-pre-line">{row.rightContent}</div>
                                        )
                                      )}

                                      {row.rightImages && row.rightImages.length > 0 && (
                                        <div className="space-y-2">
                                          {row.rightImages.map((att) => (
                                            <figure
                                              key={att.id}
                                              className={`relative group text-center ${
                                                isTableDesignMode
                                                  ? 'border border-slate-200 rounded-lg p-1.5 bg-slate-50/50'
                                                  : 'py-1'
                                              }`}
                                            >
                                              {isTableDesignMode && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleRemoveCellAttachment(
                                                      { actIdx, col: 'right', extraRowId: row.id },
                                                      att.id
                                                    )
                                                  }
                                                  className="no-print font-sans absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs cursor-pointer"
                                                  title="Gỡ sơ đồ/hình này"
                                                >
                                                  <X className="w-3 h-3" />
                                                </button>
                                              )}
                                              <img
                                                src={att.url}
                                                alt={att.title}
                                                className="mx-auto max-h-40 max-w-full object-contain rounded"
                                              />
                                              <figcaption className="mt-1 text-[12px] italic text-slate-700">
                                                {att.title}
                                              </figcaption>
                                            </figure>
                                          ))}
                                        </div>
                                      )}

                                      {isTableDesignMode && (
                                        <div className="no-print font-sans flex flex-wrap gap-1 pt-0.5">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setFormationModalTarget({ actIdx, col: 'right', extraRowId: row.id })
                                            }
                                            className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          >
                                            <LayoutGrid className="w-3 h-3" />
                                            <span>+ Kho sơ đồ</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setFormationStudioTarget({ actIdx, col: 'right', extraRowId: row.id })
                                            }
                                            className="px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          >
                                            <Palette className="w-3 h-3" />
                                            <span>Studio tự vẽ</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setSgkPickerTarget({ actIdx, col: 'right', extraRowId: row.id })
                                            }
                                            className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          >
                                            <ImagePlus className="w-3 h-3" />
                                            <span>Ảnh SGK</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setMediaPickerTarget({ actIdx, col: 'right', extraRowId: row.id })
                                            }
                                            className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                                          >
                                            <Compass className="w-3 h-3" />
                                            <span>Sân / Tải ảnh</span>
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                ))}

                                {/* Bottom Insert Row Action inside Table (only in table design mode) */}
                                {isTableDesignMode && (
                                  <tr className="no-print bg-slate-50/80">
                                    <td colSpan={2} className="border border-slate-900 p-1.5 text-center font-sans">
                                      <button
                                        type="button"
                                        onClick={() => handleInsertTableRow(actIdx)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 text-[11.5px] font-extrabold cursor-pointer transition"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Chèn thêm dòng mới vào bảng {act.code}</span>
                                      </button>
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          ) : (
                            <>
                              <div className="pl-3 space-y-1 mt-0.5">
                                <div>
                                  <strong>- Chuyển giao nhiệm vụ:</strong> {act.step1Transfer}
                                </div>
                                <div>
                                  <strong>- Thực hiện nhiệm vụ:</strong> {act.step2Execute}
                                </div>
                                <div>
                                  <strong>- Báo cáo, thảo luận:</strong> {act.step3Report}
                                </div>
                                <div>
                                  <strong>- Kết luận, nhận định:</strong> {act.step4Conclude}
                                </div>
                                <div className="italic text-slate-700">
                                  - Tổ chức đội hình sân bãi: {act.formationNote}
                                </div>
                              </div>

                              {allStandardImgs.length > 0 && (
                                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {allStandardImgs.map((att) => {
                                    const isLeft = mainLeftImgs.some((l) => l.id === att.id);
                                    return (
                                      <figure
                                        key={att.id}
                                        className={`relative group text-center ${
                                          isTableDesignMode
                                            ? 'border border-slate-200 rounded-xl p-2 bg-slate-50/40'
                                            : 'py-1'
                                        }`}
                                      >
                                        {isTableDesignMode && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRemoveCellAttachment(
                                                { actIdx, col: isLeft ? 'left' : 'right' },
                                                att.id
                                              )
                                            }
                                            className="no-print font-sans absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs cursor-pointer"
                                            title="Gỡ hình/sơ đồ này"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                        <img
                                          src={att.url}
                                          alt={att.title}
                                          className="mx-auto max-h-48 object-contain rounded"
                                        />
                                        <figcaption className="mt-1.5 text-[12.5px] italic text-slate-700">
                                          {att.title}
                                        </figcaption>
                                      </figure>
                                    );
                                  })}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </section>

                {/* IV. ĐIỀU CHỈNH */}
                <section className="space-y-1 text-[14.5px] mt-5">
                  <h3 className="text-[15px] font-bold uppercase">
                    IV. ĐIỀU CHỈNH, RÚT KINH NGHIỆM SAU BÀI DẠY
                  </h3>
                  <div className="whitespace-pre-line pl-2">{draftPlan.postLessonReflection}</div>
                </section>

                {/* PHỤ LỤC CHUẨN TRƯỜNG HỌC QUỐC TẾ (IB / CAMBRIDGE / SHAPE) */}
                <InternationalStandardViBlock
                  enabled={isIntlStandardVi}
                  input={{
                    level: 'thcs',
                    grade: draftPlan.grade,
                    topic: draftPlan.topic,
                    lessonTitle: draftPlan.title,
                    lessonKind: draftPlan.lessonKind,
                    equipment: [draftPlan.equipment.teacher, draftPlan.equipment.student]
                      .filter(Boolean)
                      .join('; '),
                    sportName: activeSportMeta.name,
                  }}
                />

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-6 mt-8 text-center text-[14px]">
                  <div className="pt-5">
                    <div className="font-bold">TỔ TRƯỞNG CHUYÊN MÔN</div>
                    <div className="italic text-[12.5px]">(Ký, ghi rõ họ tên)</div>
                    <div className="mt-14 font-bold">{schoolSettings.approverHead || ''}</div>
                  </div>
                  <div>
                    <div className="italic text-[13.5px] mb-1">{approvalDate}</div>
                    <div className="font-bold">GIÁO VIÊN SOẠN DẠY</div>
                    <div className="italic text-[12.5px]">(Ký, ghi rõ họ tên)</div>
                    <div className="mt-14 font-bold">{draftPlan.teacherName}</div>
                  </div>
                </div>
              </article>
              {isTableDesignMode && (
                <div className="no-print max-w-[840px] mx-auto flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleSaveCurrentDraft}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Lưu giáo án &amp; Xem bản sạch A4</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: WEEKLY SCHEDULE (7-COLUMN THCS TIMETABLE) */}
      {subTab === 'schedule' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Kế Hoạch Dạy Học Tuần {prefs.week} — Cấp THCS (7 Cột Chuẩn)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Thời gian: <strong className="text-emerald-700">{dateRange}</strong> · Khi sửa tên bài, lớp hoặc tích hợp tại đây, giáo án CV 5512 của từng khối tự động đồng bộ theo!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.includeScheduleInBundle}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, includeScheduleInBundle: e.target.checked }))
                  }
                  className="rounded text-indigo-600"
                />
                <span>Kèm Trang 1 KHT khi tải trọn tuần</span>
              </label>

              <button
                type="button"
                onClick={() => setIsImportScheduleOpen(true)}
                className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Dán / Nạp KHT Trường</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const newRow: ThcsWeeklyScheduleRow = {
                    id: `thcs_row_${Date.now()}`,
                    dayOfWeek: 'Thứ 6 – Chiều',
                    period: 1,
                    className: `${prefs.grade}A3`,
                    grade: prefs.grade,
                    lessonTitle: weekPairItems[0].lessonTitle,
                    ppct: weekPairItems[0].period,
                    integrationNotes: weekPairItems[0].integrationNotes,
                    equipment: weekPairItems[0].equipment,
                  };
                  updateScheduleRows([...scheduleRows, newRow]);
                }}
                className="min-h-[36px] px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm dòng</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const fresh = getDefaultThcsWeeklySchedule(
                    prefs.week,
                    prefs.bundleGrades,
                    prefs.electiveSport
                  );
                  updateScheduleRows(fresh);
                  showToast?.(`Đã tạo lại Kế hoạch tuần ${prefs.week} mặc định theo PPCT chuẩn.`);
                }}
                className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Mặc định</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-extrabold">
                  <th className="border-b border-r border-slate-200 p-2.5 w-[13%]">Thứ / Buổi</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-[6%] text-center">Tiết</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-[8%] text-center">Lớp</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-[29%]">Tên bài học</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-[7%] text-center">PPCT</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-[20%]">ND Tích hợp</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-[13%]">Thiết bị / ĐDDH</th>
                  <th className="border-b border-slate-200 p-2.5 w-[4%]"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {scheduleRows.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-blue-50/30">
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="text"
                        value={row.dayOfWeek}
                        onChange={(e) => {
                          const next = [...scheduleRows];
                          next[idx] = { ...row, dayOfWeek: e.target.value };
                          updateScheduleRows(next);
                        }}
                        className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white font-semibold"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5 text-center">
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={row.period}
                        onChange={(e) => {
                          const next = [...scheduleRows];
                          next[idx] = { ...row, period: Number(e.target.value) || 1 };
                          updateScheduleRows(next);
                        }}
                        className="w-12 text-center px-1 py-1 rounded border border-transparent hover:border-slate-200 focus:border-indigo-400"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5 text-center">
                      <input
                        type="text"
                        value={row.className}
                        onChange={(e) => {
                          const val = e.target.value;
                          const m = val.match(/([6-9])/);
                          const g = (m ? Number(m[1]) : row.grade) as ThcsGradeLevel;
                          const next = [...scheduleRows];
                          next[idx] = { ...row, className: val, grade: g };
                          updateScheduleRows(next);
                        }}
                        className="w-16 text-center px-1 py-1 rounded border border-transparent hover:border-slate-200 focus:border-indigo-400 font-bold text-indigo-700"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="text"
                        value={row.lessonTitle}
                        onChange={(e) => {
                          const next = [...scheduleRows];
                          next[idx] = { ...row, lessonTitle: e.target.value };
                          updateScheduleRows(next);
                        }}
                        className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-indigo-400"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5 text-center">
                      <input
                        type="number"
                        min={1}
                        max={70}
                        value={row.ppct}
                        onChange={(e) => {
                          const next = [...scheduleRows];
                          next[idx] = { ...row, ppct: Number(e.target.value) || 1 };
                          updateScheduleRows(next);
                        }}
                        className="w-12 text-center px-1 py-1 rounded border border-transparent hover:border-slate-200 focus:border-indigo-400 font-bold"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="text"
                        value={row.integrationNotes}
                        onChange={(e) => {
                          const next = [...scheduleRows];
                          next[idx] = { ...row, integrationNotes: e.target.value };
                          updateScheduleRows(next);
                        }}
                        className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-indigo-400"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="text"
                        value={row.equipment}
                        onChange={(e) => {
                          const next = [...scheduleRows];
                          next[idx] = { ...row, equipment: e.target.value };
                          updateScheduleRows(next);
                        }}
                        className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-indigo-400"
                      />
                    </td>
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => updateScheduleRows(scheduleRows.filter((x) => x.id !== row.id))}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Xóa dòng này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: FULL 70-PERIOD PPCT BROWSER (GRADES 6-9 KNTT) */}
      {subTab === 'ppct' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Phân Phối Chương Trình GDTC Lớp {prefs.grade} (70 Tiết · 35 Tuần · Bộ KNTT)
              </h3>
              <p className="text-xs text-slate-600">
                Thể thao tự chọn hiện tại: <strong>{activeSportMeta.name}</strong> · Bấm vào bất kỳ tiết nào để mở và soạn ngay giáo án chuẩn Công văn 5512.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ppctSearch}
                  onChange={(e) => setPpctSearch(e.target.value)}
                  placeholder="Tìm bài học, tuần, tiết..."
                  className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-56 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
                {(['all', 1, 2] as const).map((sem) => (
                  <button
                    key={String(sem)}
                    type="button"
                    onClick={() => setPpctSemesterFilter(sem)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      ppctSemesterFilter === sem
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {sem === 'all' ? 'Cả năm (70t)' : sem === 1 ? 'HK1 (36t)' : 'HK2 (34t)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[600px] overflow-y-auto">
            <table className="w-full text-xs border-collapse min-w-[760px]">
              <thead className="sticky top-0 bg-slate-100 z-10 text-slate-800 font-extrabold">
                <tr>
                  <th className="border-b border-r border-slate-200 p-2.5 w-16 text-center">Tuần</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-16 text-center">Tiết</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-[26%] text-left">Chủ đề / Mạch nội dung</th>
                  <th className="border-b border-r border-slate-200 p-2.5 text-left">Tên bài dạy</th>
                  <th className="border-b border-r border-slate-200 p-2.5 w-32 text-center">Loại tiết</th>
                  <th className="border-b border-slate-200 p-2.5 w-28 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredPpct.map((item) => {
                  const badge = getThcsLessonKindBadge(item.lessonKind);
                  const isCurrent = item.period === period;
                  return (
                    <tr
                      key={item.period}
                      className={isCurrent ? 'bg-indigo-50/70' : 'hover:bg-slate-50'}
                    >
                      <td className="border-r border-slate-200 p-2 text-center font-bold">
                        T.{item.week}
                      </td>
                      <td className="border-r border-slate-200 p-2 text-center font-extrabold text-indigo-700">
                        {item.period}
                      </td>
                      <td className="border-r border-slate-200 p-2 font-semibold text-slate-700">
                        {item.topic}
                      </td>
                      <td className="border-r border-slate-200 p-2 font-medium text-slate-900">
                        {item.lessonTitle}
                      </td>
                      <td className="border-r border-slate-200 p-2 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10.5px] font-bold border ${badge.colorClass}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            const slot: 1 | 2 = item.period % 2 === 1 ? 1 : 2;
                            setPrefs((p) => ({ ...p, week: item.week, slotInWeek: slot }));
                            setSubTab('lesson');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Soạn bài
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: IMPORT / PASTE THCS WEEKLY SCHEDULE */}
      {isImportScheduleOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsImportScheduleOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Layers className="w-5 h-5" />
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold">
                    Nạp Kế Hoạch Tuần / Thời Khóa Biểu Trường (THCS 6–9)
                  </h3>
                  <p className="text-xs text-emerald-100">
                    Tải file Word (.docx) hoặc dán trực tiếp bảng Kế hoạch tuần từ Word/Excel để hệ thống tự tách lớp 6–9 &amp; đồng bộ giáo án CV 5512.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsImportScheduleOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-extrabold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>Chọn file Word (.docx) / .txt</span>
                  <input
                    type="file"
                    accept=".docx,.txt,.html,.csv"
                    onChange={handleImportScheduleFile}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-slate-500">
                  Định dạng cột: Thứ | Tiết | Lớp (6A1, 7A2...) | Tên bài | PPCT | Tích hợp | ĐDDH
                </span>
              </div>

              <textarea
                rows={8}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={
                  'Dán bảng Kế hoạch tuần từ Word/Excel vào đây...\nVí dụ:\nTuần 9 (Từ ngày 02/11/2026 đến ngày 06/11/2026)\nThứ 2 – Sáng\t1\t6A1\tÔn tập chạy cự li ngắn 60m\t17\tTích hợp GDQPAN\tCòi, đồng hồ\nThứ 2 – Sáng\t2\t7A1\tKiểm tra giữa HK1: Chạy 60m\t17\tAn toàn tập luyện\tCòi, đồng hồ'
                }
                className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsImportScheduleOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleApplyImportedSchedule}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Phân tích &amp; Đồng bộ ngay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {interactiveSlideDeck && (
        <InteractiveSlideStudioModal
          isOpen={Boolean(interactiveSlideDeck)}
          onClose={() => setInteractiveSlideDeck(null)}
          initialDeck={interactiveSlideDeck}
          showToast={showToast}
        />
      )}

      <SecondaryMediaPickerModal
        isOpen={mediaPickerTarget !== null}
        onClose={() => setMediaPickerTarget(null)}
        level="thcs"
        activityLabel={
          mediaPickerTarget !== null
            ? `${draftPlan.activities[mediaPickerTarget.actIdx]?.title || 'Hoạt động'} (${mediaPickerTarget.col === 'left' ? 'Cột trái bảng' : 'Cột phải bảng'})`
            : ''
        }
        sportHint={`${activeSportMeta.name} ${draftPlan.title} ${draftPlan.topic}`}
        libraryImages={libraryImages}
        onOpenFormationStudio={() => {
          if (mediaPickerTarget !== null) {
            setFormationStudioTarget(mediaPickerTarget);
          }
        }}
        onSelect={(att) => {
          if (mediaPickerTarget !== null) {
            handleAddCellAttachment(mediaPickerTarget, att);
          }
        }}
      />

      {sgkPickerTarget !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="relative z-[9999]">
            <ClassifiedImagePickerModal
              isOpen={true}
              onClose={() => setSgkPickerTarget(null)}
              images={libraryImages}
              initialGrade="all"
              initialCategory="all"
              targetInfo={{
                grade: draftPlan.grade,
                lessonTitle: draftPlan.title,
                lessonTopic: draftPlan.topic,
                rowName: draftPlan.activities[sgkPickerTarget.actIdx]?.title,
                rowIndex: sgkPickerTarget.actIdx,
              }}
              onSelectImage={(imgUrl, imgTitle) => {
                handleAddCellAttachment(sgkPickerTarget, {
                  id: `sgk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  url: imgUrl,
                  title: imgTitle || 'Ảnh kỹ thuật minh họa',
                  userPinned: true,
                });
                setSgkPickerTarget(null);
              }}
            />
          </div>,
          document.body
        )}

      {formationModalTarget !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="relative z-[9999]">
            <SelectFormationModal
              isOpen={true}
              onClose={() => setFormationModalTarget(null)}
              targetRowIndex={formationModalTarget.actIdx}
              grade={draftPlan.grade}
              libraryImages={libraryImages}
              onSelectFormation={(_rowIdx, formation: FormationDiagram) => {
                handleAddCellAttachment(formationModalTarget, {
                  id: `frm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  url: formation.svgDataUrl,
                  title: formation.name || 'Sơ đồ đội hình tập luyện',
                  userPinned: true,
                });
                setFormationModalTarget(null);
              }}
            />
          </div>,
          document.body
        )}

      {formationStudioTarget !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="relative z-[9999]">
            <FormationStudioModal
              isOpen={true}
              onClose={() => setFormationStudioTarget(null)}
              targetRowIndex={formationStudioTarget.actIdx}
              grade={draftPlan.grade}
              libraryImages={libraryImages}
              onApplyFormationToRow={(_rowIdx, formation: FormationDiagram) => {
                handleAddCellAttachment(formationStudioTarget, {
                  id: `studio_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  url: formation.svgDataUrl,
                  title: formation.name || 'Sơ đồ đội hình tự vẽ',
                  userPinned: true,
                });
                setFormationStudioTarget(null);
              }}
            />
          </div>,
          document.body
        )}
    </div>
  );
};
