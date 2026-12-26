import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getPdfJsDocumentOptions } from '../utils/pdfjsConfig';
import {
  BookOpen,
  X,
  Search,
  CheckCircle2,
  Sparkles,
  Upload,
  FileText,
  Loader2,
  Trash2,
  AlertCircle,
  ExternalLink,
  Layers,
  Award,
  Dumbbell,
  Gamepad2,
  ClipboardList,
  Save,
  FolderTree,
  FolderOpen,
  Folder,
  ChevronRight,
  ChevronDown,
  FileCheck2,
  FilePlus2,
  Eye,
  BookMarked,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Check,
  CornerDownRight,
  CalendarDays,
  Users,
  GraduationCap,
  ZoomIn
} from 'lucide-react';
import {
  SgvLessonUnit,
  SGV_PDF_ASSETS,
  SGV_LESSONS_UPDATED_EVENT,
  getAllSgvLessons,
  findOfficialSgvLesson,
  saveCustomSgvLesson,
  deleteCustomSgvLesson
} from '../data/sgvOfficialData';
import { getEffectiveSgkCurriculumTree, SgkLessonFolder } from '../data/sgkCurriculumTree';
import { SgkImageItem } from '../types/gdtc';
import {
  SgvInsertPayload,
  SgvInsertTarget,
  SgvMatchedImage,
  SgvPpctUsageInfo,
  SgvTeachingSearchResult,
  getSgvLessonPpctUsage,
  buildSgvSectionPayload,
  searchSgvTeachingGuides,
  resolveSgvGameVisual,
  resolveSgvMovementVisuals,
  resolveSgvApplicationVisual
} from '../utils/sgvSearchAndUsage';
import {
  buildSgvUnitPeriodPlan,
  resolvePeriodIndexWithinSgvUnit
} from '../utils/sgvPeriodSplitter';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
}

interface SgvGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeGrade: number;
  activeWeek?: number;
  activeLessonNum?: number;
  activeTitle?: string;
  activeTopic?: string;
  images?: SgkImageItem[];
  onApplySgvLesson?: (lesson: SgvLessonUnit, unitPeriodIndex?: number) => void;
  onInsertSgvSection?: (payload: SgvInsertPayload) => void;
}

type SgvSectionKey = 'warmup' | 'movements' | 'practice' | 'application';

interface TreeLessonNode {
  nodeId: string;
  grade: 1 | 2 | 3 | 4 | 5;
  topic: string;
  title: string;
  sgvLesson?: SgvLessonUnit;
  sgkFallback?: SgkLessonFolder;
  searchHaystack: string;
}

interface TreeTopicGroup {
  topicKey: string;
  grade: 1 | 2 | 3 | 4 | 5;
  topic: string;
  lessons: TreeLessonNode[];
  sgvCount: number;
}

interface TreeGradeGroup {
  grade: 1 | 2 | 3 | 4 | 5;
  topics: TreeTopicGroup[];
  totalLessons: number;
  sgvCount: number;
}

function normalizeSearchText(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSgvStartPage(sgvPages?: string): number {
  if (!sgvPages) return 1;
  const m = sgvPages.match(/(\d+)/);
  return m ? Math.max(1, Number(m[1])) : 1;
}

export const SgvGuideModal: React.FC<SgvGuideModalProps> = ({
  isOpen,
  onClose,
  activeGrade,
  activeWeek,
  activeLessonNum,
  activeTitle = '',
  activeTopic = '',
  images = [],
  onApplySgvLesson,
  onInsertSgvSection
}) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'parse'>('browse');
  const [gradeFilter, setGradeFilter] = useState<'all' | 1 | 2 | 3 | 4 | 5>(
    (activeGrade >= 1 && activeGrade <= 5 ? activeGrade : 3) as 1 | 2 | 3 | 4 | 5
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [guideSearchQuery, setGuideSearchQuery] = useState('');
  const [guideSearchScope, setGuideSearchScope] = useState<'all' | 'grade'>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<SgvMatchedImage | null>(null);
  const [lessonsVersion, setLessonsVersion] = useState(0);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('');
  const [selectedUnitPeriodIndex, setSelectedUnitPeriodIndex] = useState<number>(1);
  const [rightViewMode, setRightViewMode] = useState<'structured' | 'pdf'>('structured');
  const [highlightedSection, setHighlightedSection] = useState<SgvSectionKey | null>(null);
  const [showMobileTree, setShowMobileTree] = useState<boolean>(true);

  // Tree expand/collapse state
  const [expandedGrades, setExpandedGrades] = useState<Record<number, boolean>>({
    1: false,
    2: false,
    3: true,
    4: false,
    5: true
  });
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});

  // Section refs for smooth jump from Level-4 sub-folder click
  const detailScrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<SgvSectionKey, HTMLDivElement | null>>({
    warmup: null,
    movements: null,
    practice: null,
    application: null
  });

  // Tab 2: PDF Parser state
  const [parseGrade, setParseGrade] = useState<1 | 2 | 3 | 4 | 5>(
    (activeGrade >= 1 && activeGrade <= 5 ? activeGrade : 3) as 1 | 2 | 3 | 4 | 5
  );
  const [parseTargetLessonLabel, setParseTargetLessonLabel] = useState<string>('');
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfTotalPages, setPdfTotalPages] = useState(0);
  const [pageStart, setPageStart] = useState(1);
  const [pageEnd, setPageEnd] = useState(5);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [previewThumbs, setPreviewThumbs] = useState<Array<{ page: number; dataUrl: string }>>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractedLesson, setExtractedLesson] = useState<SgvLessonUnit | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const pdfDocRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onUpdated = () => setLessonsVersion((v) => v + 1);
    window.addEventListener(SGV_LESSONS_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(SGV_LESSONS_UPDATED_EVENT, onUpdated);
  }, []);

  const allSgvLessons = useMemo(() => getAllSgvLessons(), [lessonsVersion]);
  const effectiveSgkTree = useMemo(() => getEffectiveSgkCurriculumTree(), [lessonsVersion]);

  const matchedActiveLesson = useMemo(
    () => findOfficialSgvLesson(activeGrade, activeTitle, activeTopic),
    [activeGrade, activeTitle, activeTopic, lessonsVersion]
  );

  // Build unified 5-grade hierarchical folder tree (SGV verbatim units + SGK curriculum fallback for Grades 1/2/4)
  const fullTreeByGrade = useMemo<TreeGradeGroup[]>(() => {
    const grades: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

    return grades.map((g) => {
      const sgvForGrade = allSgvLessons.filter((l) => l.grade === g);
      const sgkForGrade = effectiveSgkTree.filter((l) => l.grade === g);
      const nodes: TreeLessonNode[] = [];

      if (sgvForGrade.length >= 8) {
        // Complete official SGV grade (e.g., Grade 3: 20 units, Grade 5: 16 units)
        sgvForGrade.forEach((sgv) => {
          const haystack = normalizeSearchText(
            [
              `lop ${g}`,
              sgv.topic,
              sgv.title,
              sgv.sgvPages,
              sgv.warmupGame?.name,
              sgv.practiceGame?.name,
              ...sgv.movements.map((m) => m.name),
              ...sgv.keywords
            ].join(' ')
          );
          nodes.push({
            nodeId: sgv.id,
            grade: g,
            topic: sgv.topic,
            title: sgv.title,
            sgvLesson: sgv,
            searchHaystack: haystack
          });
        });
      } else {
        // Grades 1, 2, 4: show full curriculum structure + overlay any uploaded SGV lessons
        const usedSgvIds = new Set<string>();

        sgkForGrade.forEach((sgk) => {
          const matchedSgv = findOfficialSgvLesson(g, sgk.lessonName, sgk.topicName);
          if (matchedSgv) usedSgvIds.add(matchedSgv.id);

          const warmupName =
            matchedSgv?.warmupGame?.name || sgk.subFolders.troChoiKhoiDong.items[0]?.gameName || '';
          const practiceName =
            matchedSgv?.practiceGame?.name || sgk.subFolders.troChoi.items[0]?.gameName || '';
          const moveNames = matchedSgv
            ? matchedSgv.movements.map((m) => m.name)
            : sgk.movements || [];

          const haystack = normalizeSearchText(
            [
              `lop ${g}`,
              sgk.topicName,
              sgk.lessonName,
              matchedSgv?.title,
              warmupName,
              practiceName,
              ...moveNames
            ].join(' ')
          );

          nodes.push({
            nodeId: matchedSgv ? matchedSgv.id : `sgk_${sgk.id}`,
            grade: g,
            topic: matchedSgv?.topic || sgk.topicName,
            title: matchedSgv?.title || sgk.lessonName,
            sgvLesson: matchedSgv || undefined,
            sgkFallback: sgk,
            searchHaystack: haystack
          });
        });

        // Append any custom uploaded SGV lessons that didn't match an SGK node
        sgvForGrade.forEach((sgv) => {
          if (usedSgvIds.has(sgv.id)) return;
          const haystack = normalizeSearchText(
            [
              `lop ${g}`,
              sgv.topic,
              sgv.title,
              sgv.warmupGame?.name,
              sgv.practiceGame?.name,
              ...sgv.movements.map((m) => m.name)
            ].join(' ')
          );
          nodes.push({
            nodeId: sgv.id,
            grade: g,
            topic: sgv.topic,
            title: sgv.title,
            sgvLesson: sgv,
            searchHaystack: haystack
          });
        });
      }

      // Group nodes by topic preserving order
      const topicGroups: TreeTopicGroup[] = [];
      for (const node of nodes) {
        const tKey = `${g}::${node.topic}`;
        let grp = topicGroups.find((t) => t.topicKey === tKey);
        if (!grp) {
          grp = {
            topicKey: tKey,
            grade: g,
            topic: node.topic,
            lessons: [],
            sgvCount: 0
          };
          topicGroups.push(grp);
        }
        grp.lessons.push(node);
        if (node.sgvLesson) grp.sgvCount += 1;
      }

      return {
        grade: g,
        topics: topicGroups,
        totalLessons: nodes.length,
        sgvCount: nodes.filter((n) => Boolean(n.sgvLesson)).length
      };
    });
  }, [allSgvLessons, effectiveSgkTree]);

  const flatNodes = useMemo(
    () => fullTreeByGrade.flatMap((g) => g.topics.flatMap((t) => t.lessons)),
    [fullTreeByGrade]
  );

  // Apply grade filter + Vietnamese diacritic-insensitive search
  const filteredTreeByGrade = useMemo<TreeGradeGroup[]>(() => {
    const normQ = normalizeSearchText(searchQuery);
    const queryTokens = normQ ? normQ.split(' ').filter(Boolean) : [];

    return fullTreeByGrade
      .filter((g) => (gradeFilter === 'all' ? true : g.grade === gradeFilter))
      .map((g) => {
        if (queryTokens.length === 0) return g;
        const matchedTopics = g.topics
          .map((t) => {
            const matchedLessons = t.lessons.filter((l) =>
              queryTokens.every((tok) => l.searchHaystack.includes(tok))
            );
            return {
              ...t,
              lessons: matchedLessons,
              sgvCount: matchedLessons.filter((l) => Boolean(l.sgvLesson)).length
            };
          })
          .filter((t) => t.lessons.length > 0);

        return {
          ...g,
          topics: matchedTopics,
          totalLessons: matchedTopics.reduce((acc, t) => acc + t.lessons.length, 0),
          sgvCount: matchedTopics.reduce((acc, t) => acc + t.sgvCount, 0)
        };
      })
      .filter((g) => g.topics.length > 0);
  }, [fullTreeByGrade, gradeFilter, searchQuery]);

  const totalVisibleLessons = useMemo(
    () => filteredTreeByGrade.reduce((sum, g) => sum + g.totalLessons, 0),
    [filteredTreeByGrade]
  );

  const selectedNode = useMemo<TreeLessonNode | null>(() => {
    if (selectedNodeId) {
      const exact = flatNodes.find((n) => n.nodeId === selectedNodeId);
      if (exact) return exact;
    }
    const firstVisible = filteredTreeByGrade[0]?.topics[0]?.lessons[0];
    return firstVisible || flatNodes[0] || null;
  }, [flatNodes, filteredTreeByGrade, selectedNodeId]);

  const selectedLesson = selectedNode?.sgvLesson || null;

  const usageByLessonId = useMemo(() => {
    const map = new Map<string, SgvPpctUsageInfo>();
    for (const lesson of allSgvLessons) {
      map.set(lesson.id, getSgvLessonPpctUsage(lesson));
    }
    return map;
  }, [allSgvLessons]);

  const selectedLessonUsage = useMemo(
    () => (selectedLesson ? usageByLessonId.get(selectedLesson.id) || getSgvLessonPpctUsage(selectedLesson) : null),
    [selectedLesson, usageByLessonId]
  );

  const selectedLessonPeriodPlan = useMemo(
    () => (selectedLesson ? buildSgvUnitPeriodPlan(selectedLesson) : []),
    [selectedLesson]
  );

  useEffect(() => {
    if (!selectedLesson) {
      setSelectedUnitPeriodIndex(1);
      return;
    }
    const resolvedIdx = resolvePeriodIndexWithinSgvUnit(selectedLesson, {
      ppctPeriod: selectedLesson.grade === activeGrade ? activeLessonNum : undefined,
      week: selectedLesson.grade === activeGrade ? activeWeek : undefined,
      title: selectedLesson.grade === activeGrade ? activeTitle : undefined
    });
    setSelectedUnitPeriodIndex(resolvedIdx);
  }, [selectedLesson?.id, activeGrade, activeWeek, activeLessonNum, activeTitle]);

  const activePeriodSlice = useMemo(() => {
    if (selectedLessonPeriodPlan.length === 0) return null;
    const clamped = Math.min(selectedLessonPeriodPlan.length, Math.max(1, selectedUnitPeriodIndex));
    return selectedLessonPeriodPlan[clamped - 1] || selectedLessonPeriodPlan[0];
  }, [selectedLessonPeriodPlan, selectedUnitPeriodIndex]);

  const guideSearchResults = useMemo(() => {
    if (guideSearchQuery.trim().length < 2) return [];
    const scopeGrade = guideSearchScope === 'all' ? 'all' : gradeFilter;
    return searchSgvTeachingGuides(guideSearchQuery, scopeGrade, images);
  }, [guideSearchQuery, guideSearchScope, gradeFilter, lessonsVersion, images]);

  const selectedLessonVisuals = useMemo(() => {
    if (!selectedLesson || !images || images.length === 0) {
      return {
        warmupGame: null as SgvMatchedImage | null,
        movements: [] as SgvMatchedImage[][],
        practiceGame: null as SgvMatchedImage | null,
        application: null as SgvMatchedImage | null
      };
    }
    return {
      warmupGame: selectedLesson.warmupGame?.name
        ? resolveSgvGameVisual(selectedLesson, selectedLesson.warmupGame.name, 'tro_choi_kd', images)
        : null,
      movements: selectedLesson.movements.map((mv) => resolveSgvMovementVisuals(selectedLesson, mv, images, 1)),
      practiceGame: selectedLesson.practiceGame?.name
        ? resolveSgvGameVisual(selectedLesson, selectedLesson.practiceGame.name, 'tro_choi_vd', images)
        : null,
      application: resolveSgvApplicationVisual(selectedLesson, images)
    };
  }, [selectedLesson, images]);

  const renderSideVisual = (visuals?: SgvMatchedImage[] | null, accent: 'emerald' | 'amber' | 'blue' | 'slate' = 'emerald') => {
    if (!visuals || visuals.length === 0) return null;
    const borderCls =
      accent === 'amber'
        ? 'border-amber-200/90 hover:border-amber-400'
        : accent === 'blue'
        ? 'border-blue-200/90 hover:border-blue-400'
        : accent === 'slate'
        ? 'border-slate-200 hover:border-slate-400'
        : 'border-emerald-200/90 hover:border-emerald-400';

    return (
      <div className="w-full sm:w-44 md:w-48 shrink-0 space-y-2">
        {visuals.slice(0, 2).map((img, idx) => (
          <button
            key={`${img.url}_${idx}`}
            type="button"
            onClick={() => setZoomedImage(img)}
            className={`group w-full rounded-xl bg-white border ${borderCls} p-1.5 text-left shadow-2xs transition overflow-hidden block`}
            title="Bấm để phóng to hình ảnh minh họa SGK"
          >
            <div className="relative w-full h-32 sm:h-36 rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden">
              <img
                src={img.url}
                alt={img.title}
                loading="lazy"
                className="max-w-full max-h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
              />
              <span className="absolute bottom-1.5 right-1.5 p-1 rounded-md bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 transition">
                <ZoomIn className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 px-0.5 space-y-0.5">
              <div className="text-[10.5px] font-bold text-slate-800 line-clamp-2 leading-tight">
                {img.title}
              </div>
              {img.sourceLabel && (
                <div className="text-[9.5px] font-semibold text-emerald-700 truncate">
                  {img.sourceLabel}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    );
  };

  const copyToClipboard = async (text: string, key: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      setStatusBanner('Không thể sao chép tự động trên trình duyệt này, vui lòng bôi đen văn bản để sao chép.');
    }
  };

  const handleInsertPayload = (payload: SgvInsertPayload) => {
    if (!onInsertSgvSection) return;
    onInsertSgvSection(payload);
    const activeTargetLabel = `Giáo án Lớp ${activeGrade}${activeWeek ? ` · Tuần ${activeWeek}` : ''}`;
    const imgNote =
      payload.matchedImages && payload.matchedImages.length > 0
        ? ` + ${payload.matchedImages.length} ảnh minh họa SGK`
        : '';
    setStatusBanner(
      `Đã chèn "${payload.targetLabel}" (${payload.lesson.title} · SGV Lớp ${payload.lesson.grade}) vào ${activeTargetLabel} (đã đồng bộ Cột 1 Nội dung${imgNote}, Cột 3 GV tổ chức & Cột 4 HS thực hiện).`
    );
  };

  const handleCopySection = (
    lesson: SgvLessonUnit,
    target: SgvInsertTarget,
    key: string,
    movementIndex?: number
  ) => {
    const payload = buildSgvSectionPayload(lesson, target, movementIndex, undefined, images);
    void copyToClipboard(payload.copyText, key);
  };

  const handleInsertSectionDirect = (
    lesson: SgvLessonUnit,
    target: SgvInsertTarget,
    movementIndex?: number
  ) => {
    const payload = buildSgvSectionPayload(lesson, target, movementIndex, undefined, images);
    handleInsertPayload(payload);
  };

  const handleOpenLessonFromSearch = (result: SgvTeachingSearchResult) => {
    const targetNode = flatNodes.find((n) => n.sgvLesson?.id === result.lesson.id);
    setGuideSearchQuery('');
    if (!targetNode) return;
    const tKey = `${targetNode.grade}::${targetNode.topic}`;
    setExpandedGrades((prev) => ({ ...prev, [targetNode.grade]: true }));
    setExpandedTopics((prev) => ({ ...prev, [tKey]: true }));
    setExpandedLessons((prev) => ({ ...prev, [targetNode.nodeId]: true }));
    const sectionMap: Record<SgvTeachingSearchResult['category'], SgvSectionKey> = {
      warmup_game: 'warmup',
      movement: 'movements',
      practice_org: 'practice',
      practice_game: 'practice',
      application: 'application'
    };
    handleSelectLessonNode(targetNode, sectionMap[result.category]);
  };

  // Sync grade, expand active path & auto-select matched lesson when opening modal
  useEffect(() => {
    if (!isOpen) return;
    const validGrade = (activeGrade >= 1 && activeGrade <= 5 ? activeGrade : 3) as 1 | 2 | 3 | 4 | 5;
    setGradeFilter(validGrade);
    setParseGrade(validGrade);
    setStatusBanner(null);
    setRightViewMode('structured');

    let targetNode: TreeLessonNode | undefined;
    if (matchedActiveLesson) {
      targetNode = flatNodes.find((n) => n.sgvLesson?.id === matchedActiveLesson.id);
    }
    if (!targetNode && activeTitle) {
      const normTitle = normalizeSearchText(activeTitle);
      targetNode = flatNodes.find(
        (n) =>
          n.grade === validGrade &&
          (normalizeSearchText(n.title).includes(normTitle) || normTitle.includes(normalizeSearchText(n.title)))
      );
    }
    if (!targetNode) {
      targetNode = flatNodes.find((n) => n.grade === validGrade);
    }

    if (targetNode) {
      setSelectedNodeId(targetNode.nodeId);
      const tKey = `${targetNode.grade}::${targetNode.topic}`;
      setExpandedGrades({
        1: targetNode.grade === 1,
        2: targetNode.grade === 2,
        3: targetNode.grade === 3,
        4: targetNode.grade === 4,
        5: targetNode.grade === 5
      });
      setExpandedTopics((prev) => ({ ...prev, [tKey]: true }));
      setExpandedLessons((prev) => ({ ...prev, [targetNode!.nodeId]: true }));
    } else {
      setExpandedGrades({
        1: validGrade === 1,
        2: validGrade === 2,
        3: validGrade === 3,
        4: validGrade === 4,
        5: validGrade === 5
      });
    }
  }, [isOpen, activeGrade, matchedActiveLesson?.id]);

  // Expand all topics for a selected grade when switching grade filter
  const handleSelectGradeFilter = (next: 'all' | 1 | 2 | 3 | 4 | 5) => {
    setGradeFilter(next);
    if (next === 'all') {
      setExpandedGrades({ 1: true, 2: true, 3: true, 4: true, 5: true });
    } else {
      setExpandedGrades({
        1: next === 1,
        2: next === 2,
        3: next === 3,
        4: next === 4,
        5: next === 5
      });
      const gradeGroup = fullTreeByGrade.find((g) => g.grade === next);
      if (gradeGroup) {
        const topicMap: Record<string, boolean> = {};
        gradeGroup.topics.forEach((t) => {
          topicMap[t.topicKey] = true;
        });
        setExpandedTopics((prev) => ({ ...prev, ...topicMap }));
        const firstLesson = gradeGroup.topics[0]?.lessons[0];
        if (firstLesson) {
          setSelectedNodeId(firstLesson.nodeId);
        }
      }
    }
  };

  const handleExpandAllTopics = () => {
    const gState: Record<number, boolean> = { 1: true, 2: true, 3: true, 4: true, 5: true };
    const tState: Record<string, boolean> = {};
    filteredTreeByGrade.forEach((g) => {
      g.topics.forEach((t) => {
        tState[t.topicKey] = true;
      });
    });
    setExpandedGrades(gState);
    setExpandedTopics((prev) => ({ ...prev, ...tState }));
  };

  const handleCollapseAllTopics = () => {
    const tState: Record<string, boolean> = {};
    fullTreeByGrade.forEach((g) => {
      g.topics.forEach((t) => {
        tState[t.topicKey] = false;
      });
    });
    setExpandedTopics(tState);
    setExpandedLessons({});
  };

  const handleSelectLessonNode = (node: TreeLessonNode, jumpSection?: SgvSectionKey) => {
    setSelectedNodeId(node.nodeId);
    setGuideSearchQuery('');
    setActiveTab('browse');
    setShowMobileTree(false);

    if (jumpSection) {
      setRightViewMode('structured');
      setHighlightedSection(jumpSection);
      setTimeout(() => {
        const el = sectionRefs.current[jumpSection];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      setTimeout(() => {
        setHighlightedSection((curr) => (curr === jumpSection ? null : curr));
      }, 2000);
    } else if (detailScrollRef.current) {
      detailScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenParseForNode = (node: TreeLessonNode) => {
    setParseGrade(node.grade);
    setParseTargetLessonLabel(`${node.topic} · ${node.title}`);
    setActiveTab('parse');
    setShowMobileTree(false);
  };

  // Render preview thumbnails for selected page range in Tab 2
  const renderPagePreviews = async (doc: any, start: number, end: number) => {
    if (!doc) return;
    const safeStart = Math.max(1, Math.min(start, doc.numPages));
    const safeEnd = Math.max(safeStart, Math.min(end, Math.min(doc.numPages, safeStart + 7)));
    const thumbs: Array<{ page: number; dataUrl: string }> = [];
    for (let p = safeStart; p <= safeEnd; p++) {
      try {
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: 0.45 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport }).promise;
          thumbs.push({ page: p, dataUrl: canvas.toDataURL('image/jpeg', 0.72) });
        }
      } catch {
        // skip failed page preview
      }
    }
    setPreviewThumbs(thumbs);
  };

  const handleLoadPdfBuffer = async (arrayBuffer: ArrayBuffer, name: string) => {
    setIsLoadingPdf(true);
    setExtractError(null);
    setExtractedLesson(null);
    try {
      const loadingTask = pdfjsLib.getDocument(getPdfJsDocumentOptions({ data: arrayBuffer }));
      const doc = await loadingTask.promise;
      pdfDocRef.current = doc;
      setPdfFileName(name);
      setPdfTotalPages(doc.numPages);
      const defaultStart = Math.min(doc.numPages, 23);
      const defaultEnd = Math.min(doc.numPages, defaultStart + 4);
      setPageStart(defaultStart);
      setPageEnd(defaultEnd);
      await renderPagePreviews(doc, defaultStart, defaultEnd);
    } catch (err: any) {
      setExtractError(`Không thể mở file PDF: ${err?.message || 'Tệp không hợp lệ'}`);
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    await handleLoadPdfBuffer(buffer, file.name);
    e.target.value = '';
  };

  const handleLoadBundledPdf = async (gradeNum: 1 | 3 | 5) => {
    const asset = SGV_PDF_ASSETS[gradeNum];
    if (!asset) return;
    setParseGrade(gradeNum);
    setIsLoadingPdf(true);
    setExtractError(null);
    try {
      const resp = await fetch(asset.url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = await resp.arrayBuffer();
      await handleLoadPdfBuffer(buf, `${asset.label}.pdf`);
    } catch (err: any) {
      setExtractError(`Không thể tải SGV Lớp ${gradeNum}: ${err?.message}`);
      setIsLoadingPdf(false);
    }
  };

  const handleUpdatePageRange = async (nextStart: number, nextEnd: number) => {
    const clampedStart = Math.max(1, Math.min(nextStart, pdfTotalPages || 1));
    const clampedEnd = Math.max(clampedStart, Math.min(nextEnd, Math.min(pdfTotalPages || 1, clampedStart + 7)));
    setPageStart(clampedStart);
    setPageEnd(clampedEnd);
    if (pdfDocRef.current) {
      await renderPagePreviews(pdfDocRef.current, clampedStart, clampedEnd);
    }
  };

  const handleExtractLessonFromPdf = async () => {
    if (!pdfDocRef.current) {
      setExtractError('Vui lòng chọn file PDF Sách Giáo Viên trước khi trích xuất.');
      return;
    }
    setIsExtracting(true);
    setExtractError(null);
    setExtractedLesson(null);

    try {
      const doc = pdfDocRef.current;
      const safeStart = Math.max(1, Math.min(pageStart, doc.numPages));
      const safeEnd = Math.max(safeStart, Math.min(pageEnd, Math.min(doc.numPages, safeStart + 7)));
      const pageImages: string[] = [];
      let combinedRawText = '';

      for (let p = safeStart; p <= safeEnd; p++) {
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: 1.35 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport }).promise;
          pageImages.push(canvas.toDataURL('image/jpeg', 0.82));
        }
        try {
          const tc = await page.getTextContent();
          const txt = tc.items.map((it: any) => it.str || '').join(' ').trim();
          if (txt.length > 20) {
            combinedRawText += `\n[Trang ${p}] ${txt}`;
          }
        } catch {
          // scanned PDF without text layer — vision handles it
        }
      }

      const resp = await fetch('/api/ai/parse-sgv-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade: parseGrade,
          pageImages,
          rawText: combinedRawText,
          pageRangeLabel: `Tr. ${safeStart}–${safeEnd}`
        })
      });

      const data = await resp.json();
      if (!resp.ok || !data?.success || !data?.lesson) {
        throw new Error(data?.error || 'Không trích xuất được nội dung bài học từ trang PDF.');
      }

      setExtractedLesson(data.lesson as SgvLessonUnit);
    } catch (err: any) {
      setExtractError(err?.message || 'Lỗi khi trích xuất bài học từ PDF SGV.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSaveExtracted = (andApply: boolean) => {
    if (!extractedLesson) return;
    saveCustomSgvLesson(extractedLesson);
    setLessonsVersion((v) => v + 1);
    setGradeFilter(extractedLesson.grade);
    setSelectedNodeId(extractedLesson.id);
    setExpandedGrades((prev) => ({ ...prev, [extractedLesson.grade]: true }));
    setExpandedTopics((prev) => ({
      ...prev,
      [`${extractedLesson.grade}::${extractedLesson.topic}`]: true
    }));
    if (andApply && onApplySgvLesson) {
      onApplySgvLesson(extractedLesson);
      onClose();
      return;
    }
    setStatusBanner(
      `Đã lưu bài "${extractedLesson.title}" vào Cây Thư Mục SGV Lớp ${extractedLesson.grade}. Hệ thống sẽ tự động bám sát bài này khi soạn giáo án!`
    );
    setActiveTab('browse');
  };

  const handleDeleteCustom = (lessonId: string) => {
    deleteCustomSgvLesson(lessonId);
    setLessonsVersion((v) => v + 1);
    setStatusBanner('Đã xóa bài học tùy chỉnh khỏi Kho SGV.');
  };

  if (!isOpen) return null;

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden">
        {/* HEADER */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold leading-tight truncate">
                Sách Giáo Viên (SGV) &amp; Cây Thư Mục Theo Đơn Vị Bài Học
              </h2>
              <p className="text-[11px] sm:text-xs text-emerald-100 truncate">
                Duyệt nhanh theo Khối → Chủ đề → Bài học → Mục con · Nguyên văn kỹ thuật &amp; trò chơi SGV KNTT
                {activeWeek ? ` · Đang mở Tuần ${activeWeek} (Lớp ${activeGrade})` : ` · Lớp ${activeGrade}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex bg-black/20 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('browse')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                  activeTab === 'browse' ? 'bg-white text-emerald-800 shadow-xs' : 'text-emerald-100 hover:text-white'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5" />
                Xem Sách GV ({allSgvLessons.length} bài)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('parse')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                  activeTab === 'parse' ? 'bg-white text-emerald-800 shadow-xs' : 'text-emerald-100 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Nạp PDF SGV Mới (Lớp 2, 4...)
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              title="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MOBILE TOP CONTROLS */}
        <div className="flex md:hidden border-b border-slate-200 bg-slate-50 p-2 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowMobileTree((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
              showMobileTree
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            Cây thư mục
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('browse');
              setShowMobileTree(false);
            }}
            className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold ${
              activeTab === 'browse' && !showMobileTree
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Xem Sách GV
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('parse');
              setShowMobileTree(false);
            }}
            className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold ${
              activeTab === 'parse' && !showMobileTree
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Nạp PDF SGV
          </button>
        </div>

        {statusBanner && (
          <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {statusBanner}
            </span>
            <button type="button" onClick={() => setStatusBanner(null)} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* MAIN SPLIT BODY: PERSISTENT FOLDER TREE ON LEFT + SGV CONTENT / PDF READER ON RIGHT */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
          {/* LEFT SIDEBAR: CÂY THƯ MỤC BÀI HỌC SÁCH GIÁO VIÊN */}
          <aside
            className={`${
              showMobileTree ? 'flex' : 'hidden md:flex'
            } md:col-span-4 lg:col-span-4 border-r border-slate-200 bg-slate-50/80 flex-col min-h-0 overflow-hidden`}
          >
            {/* Tree Header + Search */}
            <div className="p-3 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <FolderTree className="w-4 h-4 text-emerald-600 shrink-0" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 truncate">
                    Cây Thư Mục Bài Học SGV
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleExpandAllTopics}
                    title="Mở rộng toàn bộ chủ đề"
                    className="p-1 rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCollapseAllTopics}
                    title="Thu gọn các chủ đề"
                    className="p-1 rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                  >
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên bài, chủ đề, động tác, trò chơi..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    title="Xóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Grade Filter Bar */}
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSelectGradeFilter('all')}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold transition ${
                    gradeFilter === 'all'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Tất cả
                </button>
                {([1, 2, 3, 4, 5] as const).map((g) => {
                  const gradeGrp = fullTreeByGrade.find((x) => x.grade === g);
                  const sgvCnt = gradeGrp?.sgvCount || 0;
                  const active = gradeFilter === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleSelectGradeFilter(g)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition flex items-center gap-1 ${
                        active
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : sgvCnt > 0
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      <span>L{g}</span>
                      {sgvCnt > 0 && (
                        <span
                          className={`text-[9.5px] px-1 rounded ${
                            active ? 'bg-white/20 text-white' : 'bg-emerald-600/10 text-emerald-800'
                          }`}
                        >
                          {sgvCnt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                <span>
                  Hiển thị <strong className="text-slate-700">{totalVisibleLessons}</strong> bài học
                  {isSearching ? ` cho "${searchQuery.trim()}"` : ''}
                </span>
                <span className="text-emerald-700 font-semibold">{allSgvLessons.length} bài có SGV</span>
              </div>
            </div>

            {/* Scrollable Hierarchical Tree */}
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2 custom-scrollbar">
              {filteredTreeByGrade.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <Search className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">
                    Không tìm thấy bài học phù hợp với "{searchQuery}".
                  </p>
                  {gradeFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => handleSelectGradeFilter('all')}
                      className="text-xs font-bold text-emerald-700 hover:underline"
                    >
                      Tìm mở rộng trên tất cả 5 Khối Lớp
                    </button>
                  )}
                </div>
              ) : (
                filteredTreeByGrade.map((gradeGrp) => {
                  const isGradeOpen = isSearching || !!expandedGrades[gradeGrp.grade];
                  const hasPdfAsset = Boolean(SGV_PDF_ASSETS[gradeGrp.grade]);

                  return (
                    <div key={`tree_g_${gradeGrp.grade}`} className="space-y-1">
                      {/* LEVEL 1: KHỐI LỚP */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGrades((prev) => ({
                            ...prev,
                            [gradeGrp.grade]: !prev[gradeGrp.grade]
                          }))
                        }
                        className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition border ${
                          isGradeOpen
                            ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isGradeOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          {isGradeOpen ? (
                            <FolderOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                          )}
                          <span className="text-xs font-extrabold uppercase truncate">
                            SGV Khối Lớp {gradeGrp.grade}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                              gradeGrp.sgvCount > 0
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {gradeGrp.sgvCount}/{gradeGrp.totalLessons} SGV
                          </span>
                        </div>
                      </button>

                      {/* LEVEL 2: CHỦ ĐỀ */}
                      {isGradeOpen && (
                        <div className="ml-3 pl-2.5 border-l-2 border-emerald-200/80 space-y-1.5 pt-0.5">
                          {gradeGrp.sgvCount === 0 && !hasPdfAsset && (
                            <button
                              type="button"
                              onClick={() => {
                                setParseGrade(gradeGrp.grade);
                                setParseTargetLessonLabel(`SGV Khối Lớp ${gradeGrp.grade}`);
                                setActiveTab('parse');
                                setShowMobileTree(false);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-dashed border-amber-300 text-amber-900 text-[11px] font-semibold flex items-center gap-1.5 transition"
                            >
                              <Upload className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span className="truncate">Nạp PDF SGV Lớp {gradeGrp.grade} để tự động trích xuất</span>
                            </button>
                          )}

                          {gradeGrp.topics.map((topicGrp) => {
                            const isTopicOpen =
                              isSearching ||
                              (expandedTopics[topicGrp.topicKey] ??
                                (gradeFilter === gradeGrp.grade || gradeGrp.topics[0]?.topicKey === topicGrp.topicKey));

                            return (
                              <div key={topicGrp.topicKey} className="space-y-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedTopics((prev) => ({
                                      ...prev,
                                      [topicGrp.topicKey]: !isTopicOpen
                                    }))
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg hover:bg-white text-left flex items-center justify-between gap-1.5 transition group"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {isTopicOpen ? (
                                      <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
                                    ) : (
                                      <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                                    )}
                                    {isTopicOpen ? (
                                      <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                    ) : (
                                      <Folder className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
                                    )}
                                    <span className="text-[11.5px] font-bold text-slate-700 group-hover:text-emerald-800 truncate">
                                      {topicGrp.topic}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-semibold text-slate-400 shrink-0 tabular-nums">
                                    {topicGrp.lessons.length} bài
                                  </span>
                                </button>

                                {/* LEVEL 3: ĐƠN VỊ BÀI HỌC */}
                                {isTopicOpen && (
                                  <div className="ml-3 pl-2 border-l border-slate-200 space-y-1">
                                    {topicGrp.lessons.map((node) => {
                                      const isSelected = selectedNode?.nodeId === node.nodeId && activeTab === 'browse';
                                      const isCurrentWeekMatch =
                                        Boolean(matchedActiveLesson && node.sgvLesson?.id === matchedActiveLesson.id);
                                      const hasSgv = Boolean(node.sgvLesson);
                                      const isLessonExpanded = !!expandedLessons[node.nodeId];

                                      return (
                                        <div key={node.nodeId} className="space-y-0.5">
                                          <div
                                            className={`rounded-lg border transition flex items-start gap-1 p-1.5 ${
                                              isSelected
                                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                                : hasSgv
                                                ? 'bg-white text-slate-800 border-slate-200/90 hover:border-emerald-300'
                                                : 'bg-slate-50/90 text-slate-600 border-dashed border-slate-200 hover:border-amber-300'
                                            }`}
                                          >
                                            {hasSgv ? (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setExpandedLessons((prev) => ({
                                                    ...prev,
                                                    [node.nodeId]: !prev[node.nodeId]
                                                  }));
                                                }}
                                                className={`p-0.5 mt-0.5 rounded shrink-0 ${
                                                  isSelected
                                                    ? 'hover:bg-white/20 text-white'
                                                    : 'hover:bg-slate-100 text-slate-400'
                                                }`}
                                                title="Mở nhanh các mục con trong bài"
                                              >
                                                {isLessonExpanded ? (
                                                  <ChevronDown className="w-3 h-3" />
                                                ) : (
                                                  <ChevronRight className="w-3 h-3" />
                                                )}
                                              </button>
                                            ) : (
                                              <span className="p-0.5 mt-0.5 shrink-0">
                                                <FilePlus2 className="w-3 h-3 text-amber-500" />
                                              </span>
                                            )}

                                            <button
                                              type="button"
                                              onClick={() => handleSelectLessonNode(node)}
                                              className="flex-1 min-w-0 text-left"
                                            >
                                              <div className="flex items-start justify-between gap-1.5">
                                                <span className="text-[11.5px] font-bold leading-snug line-clamp-2">
                                                  {node.title}
                                                </span>
                                                {isCurrentWeekMatch && (
                                                  <span
                                                    className={`shrink-0 px-1 py-0.5 rounded text-[9px] font-extrabold ${
                                                      isSelected
                                                        ? 'bg-white/25 text-white'
                                                        : 'bg-amber-100 text-amber-800'
                                                    }`}
                                                  >
                                                    Đang mở
                                                  </span>
                                                )}
                                              </div>
                                              <div
                                                className={`mt-0.5 flex items-center gap-1.5 flex-wrap text-[10px] ${
                                                  isSelected ? 'text-emerald-100' : 'text-slate-500'
                                                }`}
                                              >
                                                {node.sgvLesson ? (
                                                  <>
                                                    <FileCheck2
                                                      className={`w-3 h-3 shrink-0 ${
                                                        isSelected ? 'text-emerald-200' : 'text-emerald-600'
                                                      }`}
                                                    />
                                                    <span>{node.sgvLesson.sgvPages}</span>
                                                    {(() => {
                                                      const u = usageByLessonId.get(node.sgvLesson!.id);
                                                      if (u && u.weeks.length > 0) {
                                                        return (
                                                          <span
                                                            className={`px-1.5 py-0.2 rounded font-bold ${
                                                              isSelected
                                                                ? 'bg-white/20 text-white'
                                                                : 'bg-indigo-50 text-indigo-700'
                                                            }`}
                                                          >
                                                            {u.weekLabel}
                                                          </span>
                                                        );
                                                      }
                                                      return <span>· {node.sgvLesson!.periods} tiết</span>;
                                                    })()}
                                                    {node.sgvLesson.practiceGame?.name && (
                                                      <span className="truncate">
                                                        · TC: {node.sgvLesson.practiceGame.name}
                                                      </span>
                                                    )}
                                                  </>
                                                ) : (
                                                  <span className="text-amber-700 font-medium">
                                                    Chưa nạp SGV · Bấm để xem khung SGK / nạp PDF
                                                  </span>
                                                )}
                                              </div>
                                            </button>
                                          </div>

                                          {/* LEVEL 4: CÁC MỤC CON TRONG BÀI HỌC SGV */}
                                          {hasSgv && isLessonExpanded && node.sgvLesson && (
                                            <div className="ml-4 pl-2 border-l border-emerald-200 space-y-0.5 py-0.5">
                                              <button
                                                type="button"
                                                onClick={() => handleSelectLessonNode(node, 'warmup')}
                                                className="w-full px-2 py-1 rounded-md text-left text-[10.5px] text-slate-600 hover:bg-amber-50 hover:text-amber-900 flex items-center gap-1.5 transition"
                                              >
                                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                                <span className="truncate">
                                                  1. Mở đầu &amp; TC: {node.sgvLesson.warmupGame?.name || 'Khởi động'}
                                                </span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleSelectLessonNode(node, 'movements')}
                                                className="w-full px-2 py-1 rounded-md text-left text-[10.5px] text-slate-600 hover:bg-emerald-50 hover:text-emerald-900 flex items-center gap-1.5 transition"
                                              >
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                                                <span className="truncate">
                                                  2. Kĩ thuật động tác ({node.sgvLesson.movements.length} nội dung)
                                                </span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleSelectLessonNode(node, 'practice')}
                                                className="w-full px-2 py-1 rounded-md text-left text-[10.5px] text-slate-600 hover:bg-blue-50 hover:text-blue-900 flex items-center gap-1.5 transition"
                                              >
                                                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                                                <span className="truncate">
                                                  3. Luyện tập &amp; TC: {node.sgvLesson.practiceGame?.name || 'Vận động'}
                                                </span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleSelectLessonNode(node, 'application')}
                                                className="w-full px-2 py-1 rounded-md text-left text-[10.5px] text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-1.5 transition"
                                              >
                                                <span className="w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0" />
                                                <span className="truncate">4. Vận dụng &amp; Đánh giá (TT 27)</span>
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT PANEL: SGV LESSON VIEWER OR PDF EXTRACTOR */}
          <section
            className={`${
              showMobileTree ? 'hidden md:flex' : 'flex'
            } md:col-span-8 lg:col-span-8 flex-col min-h-0 overflow-hidden bg-white`}
          >
            {/* TAB 1: TRA CỨU HƯỚNG DẪN DẠY HỌC & XEM CHI TIẾT BÀI HỌC SGV */}
            {activeTab === 'browse' && (
              <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                {/* NATURAL-LANGUAGE TEACHING GUIDE SEARCH BAR */}
                <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-emerald-50/40 to-cyan-50/40 space-y-2 shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
                      <Search className="w-3.5 h-3.5 text-emerald-600" />
                      Tra Cứu Hướng Dẫn Dạy Học SGV (Trò chơi · Kỹ thuật · GV tổ chức · HS thực hiện)
                    </div>
                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5 text-[10.5px]">
                      <button
                        type="button"
                        onClick={() => setGuideSearchScope('all')}
                        className={`px-2 py-0.5 rounded font-bold transition ${
                          guideSearchScope === 'all'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Tất cả 5 khối
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuideSearchScope('grade')}
                        className={`px-2 py-0.5 rounded font-bold transition ${
                          guideSearchScope === 'grade'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {gradeFilter === 'all' ? 'Theo bộ lọc' : `Chỉ Lớp ${gradeFilter}`}
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={guideSearchQuery}
                      onChange={(e) => setGuideSearchQuery(e.target.value)}
                      placeholder='Nhập câu hỏi tra cứu: VD "hãy tìm cho tôi hướng dẫn trò chơi làm theo hiệu lệnh", "kỹ thuật cúi đầu", "luyện tập"...'
                      className="w-full pl-9 pr-20 py-2 text-xs bg-white border border-emerald-300 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 placeholder:text-slate-400"
                    />
                    {guideSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setGuideSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10.5px] font-bold flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        Đóng tìm
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap text-[10.5px]">
                    <span className="text-slate-500 font-semibold">Gợi ý nhanh:</span>
                    {[
                      'Hướng dẫn trò chơi làm theo hiệu lệnh',
                      'Trò chơi Dung dăng dung dẻ',
                      'Kỹ thuật động tác cúi đầu',
                      'Tổ chức luyện tập đầu cổ',
                      'Vận dụng đầu cổ'
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setGuideSearchScope('all');
                          setGuideSearchQuery(preset);
                        }}
                        className="px-2 py-0.5 rounded-md bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 font-medium transition"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* MAIN SCROLLABLE RIGHT CONTENT: SEARCH RESULTS OR LESSON DETAIL */}
                <div ref={detailScrollRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                  {guideSearchQuery.trim().length >= 2 ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">
                            Kết quả tra cứu cho “{guideSearchQuery.trim()}” ({guideSearchResults.length} mục phù hợp)
                          </h3>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Hiển thị đầy đủ kỹ thuật/trò chơi, cách GV tổ chức, HS thực hiện, tuần/tiết sử dụng trong PPCT và nút Sao chép / Chèn trực tiếp vào{' '}
                            <strong className="text-emerald-800">
                              Giáo án đang mở: Lớp {activeGrade}
                              {activeWeek ? ` · Tuần ${activeWeek}` : ''}
                            </strong>
                            .
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setGuideSearchQuery('')}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                        >
                          ← Quay lại bài đang xem
                        </button>
                      </div>

                      {guideSearchResults.length === 0 ? (
                        <div className="py-12 px-6 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 space-y-2">
                          <Search className="w-8 h-8 text-slate-300 mx-auto" />
                          <p className="text-sm font-bold text-slate-700">
                            Chưa tìm thấy hướng dẫn dạy học khớp với “{guideSearchQuery.trim()}”
                          </p>
                          <p className="text-xs text-slate-500">
                            Thử nhập tên trò chơi (VD: Làm theo hiệu lệnh, Chạy tiếp sức, Dung dăng dung dẻ), tên động tác (VD: cúi đầu, ngửa đầu, đi kiễng gót) hoặc chọn phạm vi "Tất cả 5 khối".
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {guideSearchResults.map((res) => {
                            const copyKey = `search_copy_${res.id}`;
                            const isCopied = copiedKey === copyKey;
                            const isMatchingOpenWeek =
                              res.lesson.grade === activeGrade &&
                              Boolean(activeWeek && res.usage.weeks.includes(activeWeek));

                            return (
                              <div
                                key={res.id}
                                className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden"
                              >
                                {/* Result Card Header */}
                                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-start justify-between gap-2">
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                                      <span
                                        className={`px-2 py-0.5 rounded font-bold ${
                                          res.category === 'warmup_game'
                                            ? 'bg-amber-100 text-amber-900'
                                            : res.category === 'practice_game'
                                            ? 'bg-blue-100 text-blue-900'
                                            : res.category === 'movement'
                                            ? 'bg-emerald-100 text-emerald-900'
                                            : res.category === 'practice_org'
                                            ? 'bg-indigo-100 text-indigo-900'
                                            : 'bg-slate-200 text-slate-800'
                                        }`}
                                      >
                                        {res.categoryLabel}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-700">
                                        SGV Lớp {res.lesson.grade} · {res.lesson.sgvPages}
                                      </span>
                                      {isMatchingOpenWeek && (
                                        <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold">
                                          Khớp Tuần {activeWeek} đang mở
                                        </span>
                                      )}
                                    </div>
                                    <h4 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                                      {res.title}
                                    </h4>
                                    <p className="text-[11.5px] text-slate-600">
                                      Thuộc: <strong>{res.lesson.topic}</strong> ›{' '}
                                      <strong>{res.lesson.title}</strong> ({res.lesson.periods} tiết)
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenLessonFromSearch(res)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-bold text-slate-700 hover:text-emerald-800 shrink-0 transition"
                                  >
                                    Mở toàn bộ bài →
                                  </button>
                                </div>

                                {/* PPCT Week & Target Lesson Info Bar */}
                                <div className="px-4 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                                  <div className="flex items-center gap-1.5 flex-wrap text-indigo-950">
                                    <CalendarDays className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                    <span className="font-semibold">PPCT sử dụng ở:</span>
                                    <span className="px-2 py-0.5 rounded bg-white border border-indigo-200 font-extrabold text-indigo-800">
                                      {res.usage.summaryBadge}
                                    </span>
                                    {res.usage.entries.length > 0 && (
                                      <span className="text-[10.5px] text-indigo-700">
                                        (
                                        {res.usage.entries
                                          .map((e) => `Tuần ${e.week} – Tiết ${e.period}`)
                                          .join(', ')}
                                        )
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-semibold text-emerald-800">
                                    Chèn vào: <strong>{res.primaryPayload.targetLabel}</strong> (Giáo án Lớp{' '}
                                    {activeGrade}
                                    {activeWeek ? ` · Tuần ${activeWeek}` : ''})
                                  </div>
                                </div>

                                {/* Detailed Verbatim SGV Content */}
                                <div className="p-4 space-y-3 text-xs text-slate-700">
                                  {res.gameSpec && (
                                    <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/80 flex flex-col sm:flex-row gap-3 items-start">
                                      <div className="flex-1 min-w-0 space-y-1.5">
                                        <div className="font-extrabold text-amber-950 flex items-center gap-1.5">
                                          <Gamepad2 className="w-3.5 h-3.5 text-amber-600" />
                                          Hướng dẫn nguyên văn SGV — Trò chơi “{res.gameSpec.name}”
                                        </div>
                                        {res.gameSpec.purpose && (
                                          <p>
                                            <span className="font-bold text-slate-900">Mục đích:</span>{' '}
                                            {res.gameSpec.purpose}
                                          </p>
                                        )}
                                        {res.gameSpec.preparation && (
                                          <p>
                                            <span className="font-bold text-slate-900">Chuẩn bị:</span>{' '}
                                            {res.gameSpec.preparation}
                                          </p>
                                        )}
                                        {res.gameSpec.rules && (
                                          <p className="whitespace-pre-line leading-relaxed">
                                            <span className="font-bold text-slate-900">Cách chơi:</span>{' '}
                                            {res.gameSpec.rules}
                                          </p>
                                        )}
                                        {res.gameSpec.fouls && (
                                          <p className="text-rose-700">
                                            <span className="font-bold">Các trường hợp phạm quy:</span>{' '}
                                            {res.gameSpec.fouls}
                                          </p>
                                        )}
                                      </div>
                                      {renderSideVisual(res.matchedImages, 'amber')}
                                    </div>
                                  )}

                                  {res.movementSpec && (
                                    <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-2">
                                      <div className="flex flex-col sm:flex-row gap-3 items-start">
                                        <div className="flex-1 min-w-0 space-y-1.5">
                                          <div className="font-extrabold text-emerald-950">
                                            Kỹ thuật động tác SGV: {res.movementSpec.name}
                                          </div>
                                          {res.movementSpec.ttcb && (
                                            <p>
                                              <span className="font-bold text-slate-900">TTCB:</span>{' '}
                                              {res.movementSpec.ttcb}
                                            </p>
                                          )}
                                          {res.movementSpec.command && (
                                            <p className="text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-lg font-medium">
                                              {res.movementSpec.command}
                                            </p>
                                          )}
                                          <div className="whitespace-pre-line leading-relaxed">
                                            {res.movementSpec.execution}
                                          </div>
                                        </div>
                                        {renderSideVisual(res.matchedImages, 'emerald')}
                                      </div>
                                      {res.introQuestions && (
                                        <div className="pt-1.5 border-t border-emerald-200/70 whitespace-pre-line">
                                          <span className="font-bold text-emerald-900">
                                            2.2. Làm quen, giới thiệu động tác:
                                          </span>{' '}
                                          {res.introQuestions}
                                        </div>
                                      )}
                                      {res.formationSteps && (
                                        <div className="pt-1.5 border-t border-emerald-200/70 whitespace-pre-line">
                                          <span className="font-bold text-emerald-900">
                                            2.3. Hình thành động tác mới:
                                          </span>{' '}
                                          {res.formationSteps}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {res.practiceOrg && (
                                    <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-2">
                                      <div className="font-extrabold text-blue-950">
                                        3.1. Tổ chức luyện tập động tác (SGV)
                                      </div>
                                      <div className="whitespace-pre-line leading-relaxed">{res.practiceOrg}</div>
                                      {res.fitnessExercises && res.fitnessExercises.length > 0 && (
                                        <div className="pt-1.5 border-t border-blue-200/70">
                                          <div className="font-bold text-blue-900 mb-1">
                                            3.3. Bài tập phát triển thể lực tham khảo:
                                          </div>
                                          <ul className="list-disc pl-4 space-y-0.5">
                                            {res.fitnessExercises.map((ex, i) => (
                                              <li key={i}>{ex}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {res.applicationGuide && (
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-3 items-start">
                                      <div className="flex-1 min-w-0 space-y-1.5">
                                        <div className="font-extrabold text-slate-900">
                                          4. Vận dụng &amp; Đáp án SGK (SGV)
                                        </div>
                                        <div className="whitespace-pre-line leading-relaxed">{res.applicationGuide}</div>
                                      </div>
                                      {renderSideVisual(res.matchedImages, 'slate')}
                                    </div>
                                  )}

                                  {/* Explicit GV & HS Organization Grid */}
                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                                    <div className="p-3 rounded-xl bg-emerald-50/40 border border-emerald-200/80 space-y-1">
                                      <div className="text-[11px] font-extrabold uppercase text-emerald-900 flex items-center gap-1.5">
                                        <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                                        Cách GV tổ chức (Cột 3 Giáo án)
                                      </div>
                                      <div className="text-[11.5px] text-slate-700 whitespace-pre-line leading-relaxed">
                                        {res.primaryPayload.gvCol3}
                                      </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-sky-50/40 border border-sky-200/80 space-y-1">
                                      <div className="text-[11px] font-extrabold uppercase text-sky-900 flex items-center gap-1.5">
                                        <Users className="w-3.5 h-3.5 text-sky-600" />
                                        Hoạt động HS thực hiện (Cột 4 Giáo án)
                                      </div>
                                      <div className="text-[11.5px] text-slate-700 whitespace-pre-line leading-relaxed">
                                        {res.primaryPayload.hsCol4}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Copy & Insert Actions */}
                                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => void copyToClipboard(res.primaryPayload.copyText, copyKey)}
                                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                                        isCopied
                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      {isCopied ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                      {isCopied ? 'Đã sao chép' : 'Sao chép đầy đủ (Nội dung + GV + HS)'}
                                    </button>

                                    {onInsertSgvSection && (
                                      <div className="flex items-center gap-2 flex-wrap">
                                        {res.alternatePayload && (
                                          <button
                                            type="button"
                                            onClick={() => handleInsertPayload(res.alternatePayload!)}
                                            className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-1.5 transition"
                                          >
                                            <CornerDownRight className="w-3.5 h-3.5" />
                                            Chèn vào {res.alternatePayload.targetLabel}
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => handleInsertPayload(res.primaryPayload)}
                                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
                                        >
                                          <CornerDownRight className="w-3.5 h-3.5" />
                                          Chèn vào {res.primaryPayload.targetLabel}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : selectedLesson ? (
                  <>
                    {/* Lesson Header & Actions */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-200">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold flex-wrap mb-1">
                          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-bold">
                            SGV Lớp {selectedLesson.grade}
                          </span>
                          <span>›</span>
                          <span>{selectedLesson.topic}</span>
                          <span>·</span>
                          <span>{selectedLesson.periods} tiết</span>
                          <span>·</span>
                          <span className="font-bold">{selectedLesson.sgvPages}</span>
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                          {selectedLesson.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {selectedLesson.pdfAssetUrl && (
                          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5">
                            <button
                              type="button"
                              onClick={() => setRightViewMode('structured')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                                rightViewMode === 'structured'
                                  ? 'bg-white text-emerald-800 shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <ClipboardList className="w-3.5 h-3.5" />
                              Bóc tách SGV
                            </button>
                            <button
                              type="button"
                              onClick={() => setRightViewMode('pdf')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                                rightViewMode === 'pdf'
                                  ? 'bg-white text-emerald-800 shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Xem PDF gốc
                            </button>
                          </div>
                        )}

                        {selectedLesson.pdfAssetUrl && (
                          <a
                            href={`${selectedLesson.pdfAssetUrl}#page=${parseSgvStartPage(selectedLesson.sgvPages)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition"
                            title="Mở PDF SGV gốc ở tab mới"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}

                        {selectedLesson.source === 'uploaded-sgv-pdf' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustom(selectedLesson.id)}
                            className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa
                          </button>
                        )}

                        {onApplySgvLesson && (
                          <button
                            type="button"
                            onClick={() => {
                              onApplySgvLesson(selectedLesson, activePeriodSlice?.periodIndex);
                              onClose();
                            }}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                            title="Áp dụng đúng phần nội dung, luyện tập, trò chơi và vận dụng của tiết học đã chọn vào giáo án (không đổ dồn cả bài nhiều tiết)"
                          >
                            <Sparkles className="w-4 h-4" />
                            {activePeriodSlice && activePeriodSlice.totalPeriods > 1
                              ? `Áp Dụng Tiết ${activePeriodSlice.periodIndex}/${activePeriodSlice.totalPeriods} Vào Giáo Án`
                              : 'Áp Dụng Bài Vào Giáo Án'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* PPCT USAGE & TARGET LESSON PLAN BANNER */}
                    {selectedLessonUsage && (
                      <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200/90 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap text-indigo-950">
                            <CalendarDays className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="font-bold">Sử dụng trong PPCT:</span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 font-extrabold text-indigo-800">
                              {selectedLessonUsage.summaryBadge}
                            </span>
                          </div>
                          {selectedLessonUsage.entries.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap pl-5">
                              {selectedLessonUsage.entries.map((entry, idx) => {
                                const isCurrent =
                                  selectedLesson.grade === activeGrade &&
                                  activeWeek === entry.week &&
                                  (!activeLessonNum || activeLessonNum === entry.period);
                                const isSelectedSlot = activePeriodSlice?.periodIndex === idx + 1;
                                return (
                                  <button
                                    key={`${entry.week}_${entry.period}_${idx}`}
                                    type="button"
                                    onClick={() => setSelectedUnitPeriodIndex(idx + 1)}
                                    className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition ${
                                      isSelectedSlot
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : isCurrent
                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                        : 'bg-white/90 text-indigo-800 border border-indigo-200/80 hover:bg-indigo-100'
                                    }`}
                                  >
                                    Tiết {idx + 1}/{selectedLessonPeriodPlan.length} · Tuần {entry.week} (T.{entry.period})
                                    {isCurrent ? ' • Đang mở' : ''}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-700 bg-white px-2.5 py-1.5 rounded-lg border border-indigo-200/70">
                          Đang chọn áp dụng:{' '}
                          <span className="text-emerald-800 font-extrabold">
                            {activePeriodSlice ? activePeriodSlice.phaseLabel : `Lớp ${activeGrade}`}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* MULTI-PERIOD PPCT DISTRIBUTION BREAKDOWN */}
                    {rightViewMode === 'structured' && selectedLessonPeriodPlan.length > 1 && activePeriodSlice && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/90 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                            <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
                            Phân bổ nội dung theo PPCT ({selectedLessonPeriodPlan.length} tiết · 1–2 động tác/tiết, xen kẽ học mới &amp; ôn tập)
                          </div>
                          <div className="flex items-center gap-1 flex-wrap">
                            {selectedLessonPeriodPlan.map((slice) => {
                              const isSel = slice.periodIndex === activePeriodSlice.periodIndex;
                              return (
                                <button
                                  key={slice.periodIndex}
                                  type="button"
                                  onClick={() => setSelectedUnitPeriodIndex(slice.periodIndex)}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition ${
                                    isSel
                                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                                      : 'bg-white text-slate-700 border-emerald-200 hover:bg-emerald-100'
                                  }`}
                                >
                                  Tiết {slice.periodIndex}/{slice.totalPeriods}
                                  {slice.ppctSlot ? ` (T.${slice.ppctSlot.period})` : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2 text-[11.5px]">
                          <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80 space-y-1">
                            <div className="font-extrabold text-emerald-900 text-[11px] uppercase">
                              2. Kiến thức mới / Ôn tập
                            </div>
                            <div className="inline-block px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10.5px]">
                              {activePeriodSlice.phaseShortLabel}
                            </div>
                            {activePeriodSlice.newMovements.length > 0 && (
                              <p className="text-slate-700 leading-snug">
                                <span className="font-bold text-emerald-800">Học mới:</span>{' '}
                                {activePeriodSlice.newMovements.map((m) => m.name).join('; ')}
                              </p>
                            )}
                            {activePeriodSlice.reviewMovements.length > 0 && (
                              <p className="text-slate-600 leading-snug">
                                <span className="font-bold text-slate-800">Ôn cũ:</span>{' '}
                                {activePeriodSlice.reviewMovements.map((m) => m.name).join('; ')}
                              </p>
                            )}
                          </div>

                          <div className="p-2.5 rounded-lg bg-white border border-blue-200/80 space-y-1">
                            <div className="font-extrabold text-blue-900 text-[11px] uppercase">
                              3.1–3.3. Luyện tập
                            </div>
                            <p className="text-slate-700 leading-snug">
                              {activePeriodSlice.practice.summaryNote}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-white border border-amber-200/80 space-y-1">
                            <div className="font-extrabold text-amber-900 text-[11px] uppercase">
                              1.3 &amp; 3.4. Trò chơi
                            </div>
                            <p className="text-slate-700 leading-snug">
                              <span className="font-semibold">Khởi động:</span> {activePeriodSlice.warmup.note}
                            </p>
                            <p className="text-slate-700 leading-snug">
                              <span className="font-semibold">Vận động:</span> {activePeriodSlice.practiceGame.note}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-white border border-rose-200/80 space-y-1">
                            <div className="font-extrabold text-rose-900 text-[11px] uppercase flex items-center gap-1">
                              <Dumbbell className="w-3 h-3 text-rose-600 shrink-0" />
                              3.5. Phát triển thể lực
                            </div>
                            <div className="inline-block px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 font-bold text-[10px]">
                              {activePeriodSlice.fitness.phaseActionLabel}
                            </div>
                            <p className="text-slate-700 leading-snug">
                              {activePeriodSlice.fitness.note}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                            <div className="font-extrabold text-slate-800 text-[11px] uppercase">
                              4.2. Vận dụng &amp; Đánh giá
                            </div>
                            <p className="text-slate-700 leading-snug">
                              {activePeriodSlice.application.note}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* EMBEDDED ORIGINAL PDF VIEWER MODE */}
                    {rightViewMode === 'pdf' && selectedLesson.pdfAssetUrl ? (
                      <div className="flex flex-col h-[calc(92vh-275px)] min-h-[420px] rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
                        <div className="px-3 py-2 bg-slate-800 text-slate-100 text-[11px] flex items-center justify-between gap-2 shrink-0">
                          <span className="truncate font-semibold">
                            Đang mở Sách Giáo Viên Lớp {selectedLesson.grade} · {selectedLesson.title} ({selectedLesson.sgvPages})
                          </span>
                          <a
                            href={`${selectedLesson.pdfAssetUrl}#page=${parseSgvStartPage(selectedLesson.sgvPages)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-300 hover:text-emerald-200 font-bold shrink-0 flex items-center gap-1"
                          >
                            Mở toàn màn hình <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <iframe
                          key={`${selectedLesson.id}_pdf`}
                          src={`${selectedLesson.pdfAssetUrl}#page=${parseSgvStartPage(selectedLesson.sgvPages)}`}
                          title={`PDF ${selectedLesson.title}`}
                          className="w-full flex-1 bg-white"
                        />
                      </div>
                    ) : (
                      /* STRUCTURED VERBATIM SGV BREAKDOWN */
                      <>
                        {/* I. Mục tiêu & II. Chuẩn bị */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                            <h4 className="text-xs font-bold uppercase text-slate-700 mb-2 flex items-center gap-1.5">
                              <ClipboardList className="w-3.5 h-3.5 text-emerald-600" />
                              I. Mục tiêu (SGV)
                            </h4>
                            <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                              {selectedLesson.objectives.map((o, i) => (
                                <li key={i}>{o}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                            <h4 className="text-xs font-bold uppercase text-slate-700 mb-2 flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-emerald-600" />
                              II. Chuẩn bị (SGV)
                            </h4>
                            <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                              {selectedLesson.preparation.map((p, i) => (
                                <li key={i}>{p}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* III. HƯỚNG DẪN TỔ CHỨC DẠY HỌC — 1. Mở đầu */}
                        <div
                          ref={(el) => {
                            sectionRefs.current.warmup = el;
                          }}
                          className={`p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2.5 transition ${
                            highlightedSection === 'warmup' ? 'ring-2 ring-amber-500 ring-offset-2' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-extrabold uppercase text-amber-900">
                              III.1. Hoạt động Mở đầu (Khởi động &amp; Trò chơi bổ trợ)
                            </h4>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopySection(selectedLesson, 'warmup_full', `${selectedLesson.id}_wfull`)}
                                className="px-2 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-50 text-amber-900 text-[11px] font-bold flex items-center gap-1"
                              >
                                {copiedKey === `${selectedLesson.id}_wfull` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                {copiedKey === `${selectedLesson.id}_wfull` ? 'Đã chép' : 'Sao chép'}
                              </button>
                              {onInsertSgvSection && (
                                <button
                                  type="button"
                                  onClick={() => handleInsertSectionDirect(selectedLesson, 'warmup_full')}
                                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center gap-1"
                                >
                                  <CornerDownRight className="w-3 h-3" />
                                  Chèn vào Mục 1 Mở đầu
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-xs text-slate-800 whitespace-pre-line">
                            <span className="font-bold">1.1. Khởi động: </span>
                            {selectedLesson.warmupExercises}
                          </div>

                          {selectedLesson.warmupGame?.name && (
                            <div className="p-3 rounded-lg bg-white border border-amber-200/80 space-y-2 text-xs text-slate-700">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-bold text-amber-900 flex items-center gap-1.5">
                                  <Gamepad2 className="w-3.5 h-3.5" />
                                  1.2. Trò chơi bổ trợ khởi động: “{selectedLesson.warmupGame.name}”
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleCopySection(selectedLesson, 'warmup_game', `${selectedLesson.id}_wg`)}
                                    className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10.5px] font-bold flex items-center gap-1"
                                  >
                                    {copiedKey === `${selectedLesson.id}_wg` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    {copiedKey === `${selectedLesson.id}_wg` ? 'Đã chép' : 'Sao chép TC'}
                                  </button>
                                  {onInsertSgvSection && (
                                    <button
                                      type="button"
                                      onClick={() => handleInsertSectionDirect(selectedLesson, 'warmup_game')}
                                      className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-950 text-[10.5px] font-bold flex items-center gap-1"
                                    >
                                      <CornerDownRight className="w-3 h-3" />
                                      Chèn Mục 1.3
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col sm:flex-row gap-3 items-start">
                                <div className="flex-1 min-w-0 space-y-1">
                                  {selectedLesson.warmupGame.purpose && (
                                    <p>
                                      <span className="font-semibold">Mục đích:</span> {selectedLesson.warmupGame.purpose}
                                    </p>
                                  )}
                                  {selectedLesson.warmupGame.preparation && (
                                    <p>
                                      <span className="font-semibold">Chuẩn bị:</span> {selectedLesson.warmupGame.preparation}
                                    </p>
                                  )}
                                  {selectedLesson.warmupGame.rules && (
                                    <p className="whitespace-pre-line">
                                      <span className="font-semibold">Cách chơi:</span> {selectedLesson.warmupGame.rules}
                                    </p>
                                  )}
                                </div>
                                {renderSideVisual(
                                  selectedLessonVisuals.warmupGame ? [selectedLessonVisuals.warmupGame] : null,
                                  'amber'
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* 2. Kiến thức mới (Verbatim Technical Cues + 2.2 + 2.3 GV/HS) */}
                        <div
                          ref={(el) => {
                            sectionRefs.current.movements = el;
                          }}
                          className={`p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3 transition ${
                            highlightedSection === 'movements' ? 'ring-2 ring-emerald-500 ring-offset-2' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-extrabold uppercase text-emerald-900">
                              III.2. Kiến thức mới — Kỹ thuật động tác &amp; Cách GV tổ chức, HS thực hiện
                            </h4>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopySection(selectedLesson, 'movements', `${selectedLesson.id}_mv_all`)}
                                className="px-2 py-1 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-900 text-[11px] font-bold flex items-center gap-1"
                              >
                                {copiedKey === `${selectedLesson.id}_mv_all` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                {copiedKey === `${selectedLesson.id}_mv_all` ? 'Đã chép' : 'Sao chép Mục 2'}
                              </button>
                              {onInsertSgvSection && (
                                <button
                                  type="button"
                                  onClick={() => handleInsertSectionDirect(selectedLesson, 'movements')}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1"
                                >
                                  <CornerDownRight className="w-3 h-3" />
                                  Chèn vào Mục 2.1 Kiến thức mới
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2.5">
                            {selectedLesson.movements.map((mv, idx) => {
                              const mvCopyKey = `${selectedLesson.id}_mv_${idx}`;
                              const mvVisuals = selectedLessonVisuals.movements[idx] || [];
                              return (
                                <div key={idx} className="p-3.5 rounded-xl bg-white border border-emerald-200/80 space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="text-sm font-bold text-emerald-900">
                                      2.1.{idx + 1}. {mv.name}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleCopySection(selectedLesson, 'movements', mvCopyKey, idx)}
                                        className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10.5px] font-bold flex items-center gap-1"
                                      >
                                        {copiedKey === mvCopyKey ? (
                                          <Check className="w-3 h-3 text-emerald-600" />
                                        ) : (
                                          <Copy className="w-3 h-3" />
                                        )}
                                        {copiedKey === mvCopyKey ? 'Đã chép' : 'Sao chép'}
                                      </button>
                                      {onInsertSgvSection && (
                                        <button
                                          type="button"
                                          onClick={() => handleInsertSectionDirect(selectedLesson, 'movements', idx)}
                                          className="px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-[10.5px] font-bold flex items-center gap-1"
                                        >
                                          <CornerDownRight className="w-3 h-3" />
                                          Chèn ĐT này
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex flex-col sm:flex-row gap-3 items-start">
                                    <div className="flex-1 min-w-0 space-y-1.5">
                                      {mv.ttcb && (
                                        <p className="text-xs text-slate-800">
                                          <span className="font-bold text-slate-900">TTCB:</span> {mv.ttcb}
                                        </p>
                                      )}
                                      {mv.command && (
                                        <p className="text-xs text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-lg font-medium">
                                          {mv.command}
                                        </p>
                                      )}
                                      <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                                        {mv.execution}
                                      </div>
                                    </div>
                                    {renderSideVisual(mvVisuals, 'emerald')}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {(selectedLesson.introQuestions || selectedLesson.formationSteps) && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 pt-1">
                              {selectedLesson.introQuestions && (
                                <div className="p-3 rounded-xl bg-white border border-emerald-200/80 space-y-1">
                                  <div className="text-[11px] font-extrabold text-emerald-900 flex items-center gap-1.5">
                                    <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                                    2.2. Làm quen, giới thiệu động tác (Cách GV tổ chức)
                                  </div>
                                  <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                                    {selectedLesson.introQuestions}
                                  </div>
                                </div>
                              )}
                              {selectedLesson.formationSteps && (
                                <div className="p-3 rounded-xl bg-white border border-emerald-200/80 space-y-1">
                                  <div className="text-[11px] font-extrabold text-emerald-900 flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                                    2.3. Hình thành động tác mới (GV tổ chức &amp; HS thực hiện)
                                  </div>
                                  <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                                    {selectedLesson.formationSteps}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* 3. Luyện tập & Trò chơi vận động & Thể lực */}
                        <div
                          ref={(el) => {
                            sectionRefs.current.practice = el;
                          }}
                          className={`p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3 transition ${
                            highlightedSection === 'practice' ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-extrabold uppercase text-blue-900">
                              III.3. Luyện tập, Trò chơi vận động &amp; Phát triển thể lực
                            </h4>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopySection(selectedLesson, 'practice_org', `${selectedLesson.id}_porg`)}
                                className="px-2 py-1 rounded-lg bg-white border border-blue-300 hover:bg-blue-50 text-blue-900 text-[11px] font-bold flex items-center gap-1"
                              >
                                {copiedKey === `${selectedLesson.id}_porg` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                {copiedKey === `${selectedLesson.id}_porg` ? 'Đã chép' : 'Sao chép 3.1'}
                              </button>
                              {onInsertSgvSection && (
                                <button
                                  type="button"
                                  onClick={() => handleInsertSectionDirect(selectedLesson, 'practice_org')}
                                  className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center gap-1"
                                >
                                  <CornerDownRight className="w-3 h-3" />
                                  Chèn vào Mục 3.1–3.3 Luyện tập
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-white border border-blue-200/80 space-y-1.5">
                            <div className="text-xs font-bold text-blue-900">
                              3.1. Tổ chức luyện tập động tác (Cách GV tổ chức &amp; HS thực hiện)
                            </div>
                            <div className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                              {selectedLesson.practiceOrg}
                            </div>
                          </div>

                          {selectedLesson.practiceGame?.name && (
                            <div className="p-3.5 rounded-xl bg-white border border-blue-200/80 space-y-2 text-xs text-slate-700">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-bold text-blue-900 flex items-center gap-1.5">
                                  <Gamepad2 className="w-3.5 h-3.5" />
                                  3.2. Trò chơi vận động: “{selectedLesson.practiceGame.name}”
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleCopySection(selectedLesson, 'practice_game', `${selectedLesson.id}_pg`)}
                                    className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10.5px] font-bold flex items-center gap-1"
                                  >
                                    {copiedKey === `${selectedLesson.id}_pg` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    {copiedKey === `${selectedLesson.id}_pg` ? 'Đã chép' : 'Sao chép TC'}
                                  </button>
                                  {onInsertSgvSection && (
                                    <button
                                      type="button"
                                      onClick={() => handleInsertSectionDirect(selectedLesson, 'practice_game')}
                                      className="px-2.5 py-0.5 rounded bg-blue-100 hover:bg-blue-200 text-blue-950 text-[10.5px] font-bold flex items-center gap-1"
                                    >
                                      <CornerDownRight className="w-3 h-3" />
                                      Chèn vào Mục 3.4 Trò chơi
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col sm:flex-row gap-3 items-start">
                                <div className="flex-1 min-w-0 space-y-1">
                                  {selectedLesson.practiceGame.purpose && (
                                    <p>
                                      <span className="font-semibold">Mục đích:</span> {selectedLesson.practiceGame.purpose}
                                    </p>
                                  )}
                                  {selectedLesson.practiceGame.preparation && (
                                    <p>
                                      <span className="font-semibold">Chuẩn bị:</span> {selectedLesson.practiceGame.preparation}
                                    </p>
                                  )}
                                  {selectedLesson.practiceGame.rules && (
                                    <p className="whitespace-pre-line">
                                      <span className="font-semibold">Cách chơi:</span> {selectedLesson.practiceGame.rules}
                                    </p>
                                  )}
                                  {selectedLesson.practiceGame.fouls && (
                                    <p className="text-rose-700">
                                      <span className="font-semibold">Các trường hợp phạm quy:</span>{' '}
                                      {selectedLesson.practiceGame.fouls}
                                    </p>
                                  )}
                                </div>
                                {renderSideVisual(
                                  selectedLessonVisuals.practiceGame ? [selectedLessonVisuals.practiceGame] : null,
                                  'blue'
                                )}
                              </div>
                            </div>
                          )}

                          {selectedLesson.fitnessExercises?.length > 0 && (
                            <div className="p-3 rounded-lg bg-white/80 border border-blue-100">
                              <div className="text-xs font-bold text-blue-900 mb-1 flex items-center gap-1.5">
                                <Dumbbell className="w-3.5 h-3.5" />
                                3.3. Bài tập phát triển thể lực tham khảo (SGV)
                              </div>
                              <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                                {selectedLesson.fitnessExercises.map((ex, i) => (
                                  <li key={i}>{ex}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {/* 4. Vận dụng & IV. Gợi ý đánh giá */}
                        <div
                          ref={(el) => {
                            sectionRefs.current.application = el;
                          }}
                          className={`p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3 transition ${
                            highlightedSection === 'application' ? 'ring-2 ring-slate-500 ring-offset-2' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-extrabold uppercase text-slate-800">
                              III.4. Vận dụng &amp; Đáp án SGK
                            </h4>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopySection(selectedLesson, 'application', `${selectedLesson.id}_app`)}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-[11px] font-bold flex items-center gap-1"
                              >
                                {copiedKey === `${selectedLesson.id}_app` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                {copiedKey === `${selectedLesson.id}_app` ? 'Đã chép' : 'Sao chép'}
                              </button>
                              {onInsertSgvSection && (
                                <button
                                  type="button"
                                  onClick={() => handleInsertSectionDirect(selectedLesson, 'application')}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1"
                                >
                                  <CornerDownRight className="w-3 h-3" />
                                  Chèn vào Mục 4 Vận dụng
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row gap-3 items-start">
                            <div className="flex-1 min-w-0 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                              {selectedLesson.applicationGuide}
                            </div>
                            {renderSideVisual(
                              selectedLessonVisuals.application ? [selectedLessonVisuals.application] : null,
                              'slate'
                            )}
                          </div>

                          <div>
                            <h4 className="text-xs font-extrabold uppercase text-slate-800 mb-2 flex items-center gap-1.5">
                              <Award className="w-3.5 h-3.5 text-emerald-600" />
                              IV. Gợi ý đánh giá (Thông tư 27 / SGV)
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                                <div className="font-bold text-emerald-800 mb-1">Hoàn thành tốt (HTT)</div>
                                <p className="text-slate-700">{selectedLesson.evaluationRubric.htt}</p>
                              </div>
                              <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                                <div className="font-bold text-blue-800 mb-1">Hoàn thành (HT)</div>
                                <p className="text-slate-700">{selectedLesson.evaluationRubric.ht}</p>
                              </div>
                              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                                <div className="font-bold text-amber-800 mb-1">Chưa hoàn thành (CHT)</div>
                                <p className="text-slate-700">{selectedLesson.evaluationRubric.cht}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </>
                ) : selectedNode?.sgkFallback ? (
                  /* FALLBACK VIEW FOR GRADES 1, 2, 4 LESSONS WITHOUT SGV UPLOADED YET */
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-amber-800 uppercase">
                          Khối Lớp {selectedNode.grade} · {selectedNode.topic} · Chưa nạp dữ liệu Sách Giáo Viên
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">{selectedNode.title}</h3>
                        <p className="text-xs text-slate-600">
                          Hệ thống đã lập sẵn cây thư mục đầy đủ cho Lớp {selectedNode.grade}. Thầy/Cô tải PDF Sách Giáo Viên Lớp {selectedNode.grade} để AI trích xuất nguyên văn bài này và lưu dùng vĩnh viễn.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenParseForNode(selectedNode)}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition shrink-0"
                      >
                        <Upload className="w-4 h-4" />
                        Nạp PDF SGV Lớp {selectedNode.grade} &amp; Trích Xuất Bài Này
                      </button>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs text-slate-700">
                      <div className="font-bold text-slate-900 uppercase text-[11px]">
                        Thông tin khung bài học SGK hiện có (Trang {selectedNode.sgkFallback.startPage}–{selectedNode.sgkFallback.endPage})
                      </div>
                      {selectedNode.sgkFallback.movements.length > 0 && (
                        <div>
                          <span className="font-bold text-slate-800">Động tác / Nội dung chính: </span>
                          {selectedNode.sgkFallback.movements.join(', ')}
                        </div>
                      )}
                      {selectedNode.sgkFallback.subFolders.troChoiKhoiDong.items[0]?.gameName && (
                        <div>
                          <span className="font-bold text-slate-800">Trò chơi bổ trợ khởi động (SGK): </span>
                          {selectedNode.sgkFallback.subFolders.troChoiKhoiDong.items[0].gameName}
                        </div>
                      )}
                      {selectedNode.sgkFallback.subFolders.troChoi.items[0]?.gameName && (
                        <div>
                          <span className="font-bold text-slate-800">Trò chơi vận động (SGK): </span>
                          {selectedNode.sgkFallback.subFolders.troChoi.items[0].gameName}
                        </div>
                      )}
                      {selectedNode.sgkFallback.subFolders.vanDung.question && (
                        <div>
                          <span className="font-bold text-slate-800">Câu hỏi vận dụng SGK: </span>
                          {selectedNode.sgkFallback.subFolders.vanDung.question}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                    <FileText className="w-10 h-10 text-slate-300 mb-3" />
                    <p className="text-sm font-bold text-slate-700">Chọn một bài học từ Cây Thư Mục bên trái</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Bấm vào Khối Lớp → Chủ đề → Bài học để xem hướng dẫn chi tiết Sách Giáo Viên.
                    </p>
                  </div>
                )}
              </div>
              </div>
            )}

            {/* TAB 2: PDF SGV READER & AI LESSON UNIT EXTRACTOR (ALONGSIDE THE FOLDER TREE) */}
            {activeTab === 'parse' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Đọc &amp; Trích Xuất Đơn Vị Bài Học Từ File PDF Sách Giáo Viên
                      </h3>
                      <p className="text-xs text-slate-600">
                        Tải file PDF SGV (Lớp 2, 4 hoặc bộ sách mới), chọn khoảng trang của 1 bài học (4–6 trang) để AI đọc nguyên văn kỹ thuật động tác &amp; trò chơi.
                      </p>
                      {parseTargetLessonLabel && (
                        <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                          <span>Đang chuẩn bị nạp cho:</span>
                          <span className="font-bold">{parseTargetLessonLabel}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={parseGrade}
                        onChange={(e) => setParseGrade(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                        className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-800"
                      >
                        <option value={1}>SGV Lớp 1</option>
                        <option value={2}>SGV Lớp 2</option>
                        <option value={3}>SGV Lớp 3</option>
                        <option value={4}>SGV Lớp 4</option>
                        <option value={5}>SGV Lớp 5</option>
                      </select>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isLoadingPdf}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                      >
                        {isLoadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        Chọn File PDF SGV...
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span className="font-semibold">Hoặc mở nhanh PDF SGV sẵn có:</span>
                    <button
                      type="button"
                      onClick={() => handleLoadBundledPdf(1)}
                      disabled={isLoadingPdf}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 font-semibold transition"
                    >
                      SGV GDTC 1 (113 trang)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadBundledPdf(3)}
                      disabled={isLoadingPdf}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 font-semibold transition"
                    >
                      SGV GDTC 3 (110 trang)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadBundledPdf(5)}
                      disabled={isLoadingPdf}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 font-semibold transition"
                    >
                      SGV GDTC 5 (114 trang)
                    </button>
                  </div>

                  {pdfTotalPages > 0 && (
                    <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs font-bold text-emerald-900">
                          {pdfFileName} ({pdfTotalPages} trang)
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                            Từ trang:
                            <input
                              type="number"
                              min={1}
                              max={pdfTotalPages}
                              value={pageStart}
                              onChange={(e) =>
                                handleUpdatePageRange(Number(e.target.value), Math.max(Number(e.target.value), pageEnd))
                              }
                              className="w-16 px-2 py-1 rounded-lg border border-slate-300 bg-white text-center font-bold"
                            />
                          </label>
                          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                            Đến trang:
                            <input
                              type="number"
                              min={pageStart}
                              max={Math.min(pdfTotalPages, pageStart + 7)}
                              value={pageEnd}
                              onChange={(e) => handleUpdatePageRange(pageStart, Number(e.target.value))}
                              className="w-16 px-2 py-1 rounded-lg border border-slate-300 bg-white text-center font-bold"
                            />
                          </label>
                          <span className="text-[11px] text-slate-500">(tối đa 8 trang/bài)</span>
                          <button
                            type="button"
                            onClick={handleExtractLessonFromPdf}
                            disabled={isExtracting}
                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                          >
                            {isExtracting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                            {isExtracting ? 'AI đang đọc trang SGV...' : 'Trích Xuất Nguyên Văn Bài Học'}
                          </button>
                        </div>
                      </div>

                      {previewThumbs.length > 0 && (
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                          {previewThumbs.map((t) => (
                            <div key={t.page} className="bg-white rounded-lg border border-slate-200 p-1 text-center">
                              <img src={t.dataUrl} alt={`Trang ${t.page}`} className="w-full h-28 object-contain rounded" />
                              <div className="text-[10px] font-bold text-slate-600 mt-1">Trang {t.page}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {extractError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{extractError}</span>
                    </div>
                  )}
                </div>

                {/* Extracted Result Preview */}
                {extractedLesson && (
                  <div className="bg-white rounded-2xl border-2 border-emerald-300 p-5 space-y-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                      <div>
                        <div className="text-xs font-bold text-emerald-700">
                          Đã trích xuất nguyên văn · SGV Lớp {extractedLesson.grade} · {extractedLesson.sgvPages}
                        </div>
                        <h4 className="text-base font-extrabold text-slate-900">{extractedLesson.title}</h4>
                        <p className="text-xs text-slate-500">
                          {extractedLesson.topic} · {extractedLesson.periods} tiết
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveExtracted(false)}
                          className="px-3.5 py-2 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-bold flex items-center gap-1.5"
                        >
                          <Save className="w-4 h-4" />
                          Lưu Vào Cây SGV
                        </button>
                        {onApplySgvLesson && (
                          <button
                            type="button"
                            onClick={() => handleSaveExtracted(true)}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                          >
                            <Sparkles className="w-4 h-4" />
                            Lưu &amp; Áp Dụng Ngay
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1">
                        <div className="font-bold text-amber-900">1. Mở đầu &amp; Trò chơi khởi động</div>
                        <p>
                          <span className="font-semibold">Khởi động:</span> {extractedLesson.warmupExercises}
                        </p>
                        <p>
                          <span className="font-semibold">Trò chơi:</span> {extractedLesson.warmupGame.name}
                        </p>
                        <p className="text-slate-600">{extractedLesson.warmupGame.rules}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
                        <div className="font-bold text-blue-900">3. Trò chơi vận động</div>
                        <p>
                          <span className="font-semibold">Tên trò chơi:</span> {extractedLesson.practiceGame.name}
                        </p>
                        <p>
                          <span className="font-semibold">Chuẩn bị:</span> {extractedLesson.practiceGame.preparation}
                        </p>
                        <p className="text-slate-600">{extractedLesson.practiceGame.rules}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-emerald-900">
                        2. Kỹ thuật động tác ({extractedLesson.movements.length} động tác)
                      </div>
                      {extractedLesson.movements.map((mv, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-emerald-50/40 border border-emerald-200 text-xs space-y-1">
                          <div className="font-bold text-slate-900">{mv.name}</div>
                          {mv.ttcb && (
                            <p>
                              <span className="font-semibold">TTCB:</span> {mv.ttcb}
                            </p>
                          )}
                          {mv.command && <p className="text-indigo-800 font-medium">{mv.command}</p>}
                          <p className="whitespace-pre-line text-slate-700">{mv.execution}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* LIGHTBOX PREVIEW FOR MATCHED SGK IMAGES */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{zoomedImage.title}</div>
                {zoomedImage.sourceLabel && (
                  <div className="text-[11px] text-emerald-300 font-semibold">{zoomedImage.sourceLabel}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition shrink-0"
                title="Đóng xem lớn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={zoomedImage.url}
                alt={zoomedImage.title}
                className="max-w-full max-h-[68vh] object-contain rounded-lg bg-white shadow-xs"
              />
            </div>
            {zoomedImage.caption && (
              <div className="px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
                {zoomedImage.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
