import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Upload,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Wand2,
  Trash2,
  FileUp,
  Image as ImageIcon,
  ArrowRight,
  Layers,
  Search,
  FolderTree,
  Folder,
  FolderOpen,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  Maximize2,
  BookOpen,
  CheckCircle2,
  Scissors,
  Crop,
  Eraser,
  Download,
  Filter,
  X,
  Save,
  Check,
  Edit3,
  RotateCcw,
  Gamepad2,
  Flame,
  Users,
  HelpCircle,
  Target,
  Pin,
  Tag,
  Move,
  Wrench,
  Loader2,
  RefreshCw,
  ScanSearch,
  Zap
} from 'lucide-react';
import { FloatingToolsDrawer, useFloatingToolsOpenState } from './FloatingToolsDrawer';
import * as pdfjsLib from 'pdfjs-dist';
import { getPdfJsDocumentOptions, ensurePdfJsWorkerConfigured } from '../utils/pdfjsConfig';
import {
  GradeLevel,
  SgkGradeLevel,
  ImportedSgkBookMeta,
  SgkImageItem,
  ImageCategory,
  SubFolderType
} from '../types/gdtc';
import {
  removeBackgroundCanvas,
  autoCropCanvas,
  smartExtendFloor,
} from '../utils/imageProcessing';
import {
  sgkCurriculumTree,
  SgkLessonFolder,
  getEffectiveSgkCurriculumTree,
  getSgkTreeOverrides,
  saveSgkTreeLessonOverride,
  resetSgkTreeLessonOverride,
  doesImageBelongToSgkLesson,
  SGK_TREE_OVERRIDES_EVENT,
  getImportedSgkBooks,
  saveImportedSgkBook,
  deleteImportedSgkBook,
  getAvailableSgkGrades
} from '../data/sgkCurriculumTree';
import {
  analyzeUploadedSgkPdf,
  buildShortTopicChipLabel,
  getEducationLevelLabel,
  getEducationLevelShortBadge
} from '../utils/sgkStructureParser';
import { ImageProvenanceTooltip } from './ImageProvenanceTooltip';
import { resolveImageUsageProvenance } from '../utils/imageProvenance';
import { standardMovementsLibrary } from '../data/movementLibrary';
import { standardFormationDiagrams } from '../data/formationDiagrams';
import { saveLessonSlotBinding } from '../utils/assetBindingRegistry';
import { AssetBindingManagerModal } from './AssetBindingManagerModal';
import { SgkAutoExtractModal, BatchScanConfig } from './SgkAutoExtractModal';
import {
  AutoDetectedFigureCandidate,
  AutoDetectEngineMode,
  buildSgkImageItemFromCandidate,
  detectAndCropFiguresOnCanvas,
  renderPdfPageToOffscreenCanvas
} from '../utils/sgkAutoFigureExtractor';

// Configure pdf.js worker once
ensurePdfJsWorkerConfigured();

interface TabScanProps {
  images?: SgkImageItem[];
  onImageExtracted: (newImg: SgkImageItem) => void;
  onNavigateToGallery: () => void;
  onAnalyzeVision?: (img: SgkImageItem) => void;
  onOpenSmartClean?: (img: SgkImageItem) => void;
  onOpenBatchUpload?: () => void;
  showToast?: (msg: string) => void;
  initialGrade?: GradeLevel;
  initialPage?: number;
  singleGradeFocus?: boolean;
}

const SUBFOLDER_LABELS: Record<SubFolderType, string> = {
  khoiDong: '1. Khởi động chung',
  troChoiKhoiDong: '2. Trò chơi khởi động',
  kyThuat: '3. Kỹ thuật động tác',
  luyenTap: '4. Luyện tập',
  troChoi: '5. Trò chơi vận động',
  vanDung: '6. Vận dụng & Câu hỏi'
};

export const TabScan: React.FC<TabScanProps> = ({
  images = [],
  onImageExtracted,
  onNavigateToGallery,
  onAnalyzeVision,
  onOpenSmartClean,
  onOpenBatchUpload,
  showToast,
  initialGrade,
  initialPage,
  singleGradeFocus = false,
}) => {
  // Active Grade & Textbook selection (Supports Grades 1–12: Tiểu học, THCS, THPT)
  const [selectedGrade, setSelectedGrade] = useState<SgkGradeLevel>(initialGrade || 1);
  const [fileName, setFileName] = useState<string>('SGK GDTC Lớp 1 (Kết nối tri thức)');
  const [currentPage, setCurrentPage] = useState<number>(initialPage || 28); // Default to Bài 1 (Trang 28 PDF)
  const [totalPages, setTotalPages] = useState<number>(97);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingText, setLoadingText] = useState<string>('Đang mở trang sách...');
  const [zoomScale, setZoomScale] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1440 ? 1.15 : 1.0
  );

  // Automatic SGK Structure Recognition (Cấp 2, Cấp 3 & Custom PDFs)
  const [isAnalyzingStructure, setIsAnalyzingStructure] = useState<boolean>(false);
  const [analysisStatusText, setAnalysisStatusText] = useState<string>('');
  const [lastAnalysisBanner, setLastAnalysisBanner] = useState<{
    meta: ImportedSgkBookMeta;
    warning?: string;
    firstLessonPage?: number;
  } | null>(null);

  // Effective Tree + Inline Tree Metadata Editing
  const [treeRevision, setTreeRevision] = useState<number>(0);
  const effectiveTree = useMemo(() => getEffectiveSgkCurriculumTree(), [treeRevision]);
  const treeOverridesMap = useMemo(() => getSgkTreeOverrides(), [treeRevision]);
  const importedBooksMap = useMemo(() => getImportedSgkBooks(), [treeRevision]);
  const importedSecondaryGrades = useMemo(
    () => getAvailableSgkGrades().filter((g) => g >= 6),
    [treeRevision]
  );
  const activeImportedBook = importedBooksMap[String(selectedGrade)] || null;
  const [isEditingLessonMeta, setIsEditingLessonMeta] = useState<boolean>(false);
  const [editWarmupGame, setEditWarmupGame] = useState<string>('');
  const [editPracticeGame, setEditPracticeGame] = useState<string>('');
  const [inlineTreeEdit, setInlineTreeEdit] = useState<{
    lessonId: string;
    field: 'lessonName' | 'warmupGame' | 'practiceGame' | 'kyThuatItem';
    itemIndex?: number;
    value: string;
    pageValue?: string;
  } | null>(null);

  useEffect(() => {
    const handleSyncOverrides = () => setTreeRevision((r) => r + 1);
    window.addEventListener(SGK_TREE_OVERRIDES_EVENT, handleSyncOverrides);
    return () => window.removeEventListener(SGK_TREE_OVERRIDES_EVENT, handleSyncOverrides);
  }, []);

  // Search by Lesson or Movement
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isTreeExpanded, setIsTreeExpanded] = useState<boolean>(true);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('k1_cd2_b1');
  const [selectedSubCategory, setSelectedSubCategory] = useState<SubFolderType>('kyThuat');
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('all');

  // Extraction states & Auto-save prevention
  const [autoSaveOnCrop, setAutoSaveOnCrop] = useState<boolean>(false); // Mặc định FALSE: chỉ quét khi người dùng bấm Lưu
  const [pendingCrop, setPendingCrop] = useState<SgkImageItem | null>(null);
  const [pendingCropTitle, setPendingCropTitle] = useState<string>('');
  const [pendingCropGrade, setPendingCropGrade] = useState<string>('1');
  const [pendingCropFolder, setPendingCropFolder] = useState<SubFolderType>('kyThuat');
  const [pendingCropLessonId, setPendingCropLessonId] = useState<string>('');
  const [pendingCropKeywords, setPendingCropKeywords] = useState<string>('');
  const [pinToBindingRegistry, setPinToBindingRegistry] = useState<boolean>(true);
  const [isBindingManagerOpen, setIsBindingManagerOpen] = useState<boolean>(false);

  // Interactive Precision Crop Box state (8 resize handles + move + keyboard nudge)
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [cropCursor, setCropCursor] = useState<string>('crosshair');
  const [autoTrimMargins, setAutoTrimMargins] = useState<boolean>(true);

  const [recentExtracted, setRecentExtracted] = useState<SgkImageItem[]>([]);
  const [isBatchScanning, setIsBatchScanning] = useState<boolean>(false);
  const [batchPercent, setBatchPercent] = useState<number>(0);
  const [batchStatus, setBatchStatus] = useState<string>('');
  const [batchCandidates, setBatchCandidates] = useState<AutoDetectedFigureCandidate[]>([]);
  const [batchSavedCount, setBatchSavedCount] = useState<number>(0);

  // Automatic SGK Figure Scanning & Extraction Modal State
  const [autoModalMode, setAutoModalMode] = useState<'closed' | 'review' | 'batch'>('closed');
  const [isScanningPage, setIsScanningPage] = useState<boolean>(false);
  const [pageCandidates, setPageCandidates] = useState<AutoDetectedFigureCandidate[]>([]);
  const [pageScanEngine, setPageScanEngine] = useState<'ai' | 'local'>('ai');
  const [pageScanWarning, setPageScanWarning] = useState<string | undefined>(undefined);

  // Refs
  const pdfDocRef = useRef<any>(null);
  const renderTaskRef = useRef<any>(null);
  const uploadedPdfCacheRef = useRef<Map<SgkGradeLevel, { pdf: any; fileName: string; totalPages: number }>>(new Map());
  const skipNextGradeLoadRef = useRef<boolean>(false);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const viewportContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelBatchRef = useRef<boolean>(false);
  const isDrawingRef = useRef<boolean>(false);
  const startCoordRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragModeRef = useRef<null | 'draw' | 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'>(null);
  const dragOriginRectRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const subFolderLockRef = useRef<{ page: number; folder: SubFolderType; itemTitle?: string } | null>(null);

  // Map grade to default local PDF file
  const gradePdfMap: Record<GradeLevel, { file: string; name: string; defaultPage: number }> = {
    1: { file: '/assets/aistudio/SGK_GDTC1_8dda41ef.pdf', name: 'SGK GDTC Lớp 1 (Kết nối tri thức)', defaultPage: 28 },
    2: { file: '/assets/aistudio/giao-duc-the-chat-2-ket-noi-tri-thuc-voi-cuoc-song_1806713a.pdf', name: 'SGK GDTC Lớp 2 (Kết nối tri thức)', defaultPage: 23 },
    3: { file: '/assets/aistudio/SGK_GDTC_3_e88153f9.pdf', name: 'SGK GDTC Lớp 3 (Kết nối tri thức)', defaultPage: 27 },
    4: { file: '/assets/aistudio/SGK-GDTC-4-KNTT_1eb26d75.pdf', name: 'SGK GDTC Lớp 4 (Kết nối tri thức)', defaultPage: 26 },
    5: { file: '/assets/aistudio/SGK_GDTC_5_fe099e32.pdf', name: 'SGK GDTC Lớp 5 (Kết nối tri thức)', defaultPage: 25 },
  };

  // Load Grade PDF on mount or grade switch
  useEffect(() => {
    setSelectedTopicFilter('all');
    if (skipNextGradeLoadRef.current) {
      skipNextGradeLoadRef.current = false;
      return;
    }
    subFolderLockRef.current = null;

    const cachedUploaded = uploadedPdfCacheRef.current.get(selectedGrade);
    if (cachedUploaded) {
      pdfDocRef.current = cachedUploaded.pdf;
      setFileName(cachedUploaded.fileName);
      setTotalPages(cachedUploaded.totalPages);
      const firstLesson = effectiveTree.find((f) => f.grade === selectedGrade);
      const targetPg = Math.min(cachedUploaded.totalPages, firstLesson?.startPage || 1);
      setCurrentPage(targetPg);
      renderPdfPage(cachedUploaded.pdf, targetPg, zoomScale);
      return;
    }

    if (selectedGrade <= 5) {
      const preset = gradePdfMap[selectedGrade as GradeLevel];
      loadPdfFromPath(preset.file, preset.name, initialPage || preset.defaultPage);
    } else {
      const importedRec = getImportedSgkBooks()[String(selectedGrade)];
      const firstLesson = effectiveTree.find((f) => f.grade === selectedGrade);
      pdfDocRef.current = null;
      setFileName(importedRec?.meta?.bookTitle || `SGK GDTC Lớp ${selectedGrade}`);
      setTotalPages(importedRec?.meta?.totalPages || 100);
      const targetPg = firstLesson?.startPage || 1;
      setCurrentPage(targetPg);
      renderFallbackPage(targetPg);
    }
  }, [selectedGrade]);

  // Sync when initialGrade or initialPage changes from parent
  useEffect(() => {
    if (initialGrade && initialGrade !== selectedGrade) {
      setSelectedGrade(initialGrade);
    }
  }, [initialGrade]);

  useEffect(() => {
    if (initialPage && initialPage > 0 && initialPage !== currentPage) {
      subFolderLockRef.current = null;
      setCurrentPage(initialPage);
      if (pdfDocRef.current) {
        renderPdfPage(pdfDocRef.current, initialPage, zoomScale);
      }
    }
  }, [initialPage]);

  // Tự động đồng bộ bài học & thư mục con khi đổi trang, nhưng TÔN TRỌNG khóa mục tiêu khi người dùng vừa bấm chọn nhánh trong Cây Thư Mục
  useEffect(() => {
    const matched = effectiveTree.find(
      (f) => f.grade === selectedGrade && currentPage >= f.startPage && currentPage <= f.endPage
    ) || effectiveTree.find((f) => f.grade === selectedGrade);

    if (matched) {
      setSelectedFolderId(matched.id);

      // Nếu người dùng vừa bấm chọn rõ 1 nhánh trong cây cho trang này, giữ nguyên lựa chọn đó
      if (subFolderLockRef.current && subFolderLockRef.current.page === currentPage) {
        setSelectedSubCategory(subFolderLockRef.current.folder);
        return;
      }

      const isTroChoiKd = matched.subFolders.troChoiKhoiDong.items.some((it) => it.page === currentPage);
      const isTroChoiVd = matched.subFolders.troChoi.items.some((it) => it.page === currentPage);
      const isLuyenTap = matched.subFolders.luyenTap.items.some((it) => it.page === currentPage);
      const isKyThuat = matched.subFolders.kyThuat.items.some((it) => it.page === currentPage);
      const isKhoiDong = matched.subFolders.khoiDong.suggestedPage === currentPage;
      const isVanDung = matched.subFolders.vanDung.suggestedPage === currentPage;

      if (isKyThuat) {
        setSelectedSubCategory('kyThuat');
      } else if (isLuyenTap) {
        setSelectedSubCategory('luyenTap');
      } else if (isTroChoiVd) {
        setSelectedSubCategory('troChoi');
      } else if (isTroChoiKd) {
        setSelectedSubCategory('troChoiKhoiDong');
      } else if (isKhoiDong) {
        setSelectedSubCategory('khoiDong');
      } else if (isVanDung) {
        setSelectedSubCategory('vanDung');
      }
    }
  }, [selectedGrade, currentPage, effectiveTree]);

  const loadPdfFromPath = async (url: string, name: string, targetPage = 10) => {
    setIsLoading(true);
    setLoadingText(`Đang mở sách ${name}...`);
    pdfDocRef.current = null;
    try {
      const loadingTask = pdfjsLib.getDocument(getPdfJsDocumentOptions({ url }));
      const pdf = await loadingTask.promise;
      pdfDocRef.current = pdf;
      setFileName(name);
      setTotalPages(pdf.numPages);
      const pageToRender = Math.min(targetPage, pdf.numPages);
      setCurrentPage(pageToRender);
      await renderPdfPage(pdf, pageToRender, zoomScale);
    } catch (err) {
      console.warn('PDF path loading fallback notice:', err);
      pdfDocRef.current = null;
      setFileName(name);
      setTotalPages(97);
      const safePage = Math.max(1, Math.min(targetPage, 97));
      setCurrentPage(safePage);
      // Fallback: draw high-resolution mock textbook page if file path unavailable
      renderFallbackPage(safePage);
    } finally {
      setIsLoading(false);
    }
  };

  const renderPdfPage = async (pdfDoc: any, pageNum: number, scale: number) => {
    if (!pdfDoc) return;
    try {
      // Cancel any previous overlapping render task cleanly to prevent corrupted or blank pages
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore cancel errors
        }
        renderTaskRef.current = null;
      }

      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale });
      const canvas = pdfCanvasRef.current;
      const drawCanvas = drawCanvasRef.current;
      if (!canvas || !drawCanvas) return;

      // Supersample backing canvas to >= 2.25x High-DPI so text, JBIG2 layers & cropped PNGs are razor-sharp
      const renderDpr = Math.min(3, Math.max(window.devicePixelRatio || 1, 2.25));
      const cssW = Math.max(1, Math.floor(viewport.width));
      const cssH = Math.max(1, Math.floor(viewport.height));
      const backingW = Math.floor(viewport.width * renderDpr);
      const backingH = Math.floor(viewport.height * renderDpr);

      canvas.width = backingW;
      canvas.height = backingH;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      drawCanvas.width = backingW;
      drawCanvas.height = backingH;
      drawCanvas.style.width = `${cssW}px`;
      drawCanvas.style.height = `${cssH}px`;

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      // Paint opaque white background so transparent/JBIG2 MRC text masks composite cleanly
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, backingW, backingH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.setTransform(renderDpr, 0, 0, renderDpr, 0, 0);

      const renderContext: any = {
        canvasContext: ctx,
        viewport,
        intent: 'display',
      };

      const task = page.render(renderContext);
      renderTaskRef.current = task;
      await task.promise;
      if (renderTaskRef.current === task) {
        renderTaskRef.current = null;
      }

      // Clear drawing layer
      const dCtx = drawCanvas.getContext('2d');
      dCtx?.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    } catch (e: any) {
      if (e?.name !== 'RenderingCancelledException') {
        console.warn('Page render error:', e);
      }
    }
  };

  const renderFallbackPage = (pageNum: number) => {
    const canvas = pdfCanvasRef.current;
    const drawCanvas = drawCanvasRef.current;
    if (!canvas || !drawCanvas) return;

    const baseW = 780;
    const baseH = 1040;
    const w = Math.round(baseW * zoomScale);
    const h = Math.round(baseH * zoomScale);
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    drawCanvas.width = w;
    drawCanvas.height = h;
    drawCanvas.style.width = `${w}px`;
    drawCanvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const matchedFolder = effectiveTree.find(
      (f) => f.grade === selectedGrade && pageNum >= f.startPage && pageNum <= f.endPage
    ) || effectiveTree.find((f) => f.id === selectedFolderId);

    // Book Header
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(40 * zoomScale, 30 * zoomScale, (baseW - 80) * zoomScale, 6 * zoomScale);
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold ${Math.round(20 * zoomScale)}px Inter, sans-serif`;
    ctx.fillText(`SGK GIÁO DỤC THỂ CHẤT LỚP ${selectedGrade} · TRANG ${pageNum}`, 40 * zoomScale, 65 * zoomScale);
    ctx.font = `${Math.round(13 * zoomScale)}px Inter, sans-serif`;
    ctx.fillStyle = '#475569';
    ctx.fillText(`${matchedFolder?.topicName || 'KẾT NỐI TRI THỨC'} · ${matchedFolder?.lessonName || ''}`, 40 * zoomScale, 90 * zoomScale);

    // Box 1: Khởi động
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(40 * zoomScale, 110 * zoomScale, (baseW - 80) * zoomScale, 130 * zoomScale);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(40 * zoomScale, 110 * zoomScale, (baseW - 80) * zoomScale, 130 * zoomScale);
    ctx.fillStyle = '#1e40af';
    ctx.font = `bold ${Math.round(14 * zoomScale)}px Inter, sans-serif`;
    ctx.fillText('1. KHỞI ĐỘNG CHUNG VÀ TRÒ CHƠI BỔ TRỢ', 55 * zoomScale, 140 * zoomScale);
    ctx.fillStyle = '#475569';
    ctx.font = `${Math.round(12 * zoomScale)}px Inter, sans-serif`;
    ctx.fillText(matchedFolder?.subFolders.khoiDong.description || 'Xoay các khớp cổ tay, cổ chân, khớp gối, khớp hông nhịp nhàng 2 lần x 8 nhịp.', 55 * zoomScale, 170 * zoomScale);

    // Box 2: Kỹ thuật động tác
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(40 * zoomScale, 260 * zoomScale, (baseW - 80) * zoomScale, 360 * zoomScale);
    ctx.strokeRect(40 * zoomScale, 260 * zoomScale, (baseW - 80) * zoomScale, 360 * zoomScale);
    ctx.fillStyle = '#065f46';
    ctx.font = `bold ${Math.round(14 * zoomScale)}px Inter, sans-serif`;
    ctx.fillText('2. KIẾN THỨC MỚI & KỸ THUẬT ĐỘNG TÁC CHUẨN', 55 * zoomScale, 290 * zoomScale);
    ctx.fillStyle = '#334155';
    ctx.font = `${Math.round(12 * zoomScale)}px Inter, sans-serif`;
    const movements = matchedFolder?.subFolders.kyThuat.items || [];
    movements.forEach((m, idx) => {
      ctx.fillText(`• ${m.name}: ${m.desc}`, 55 * zoomScale, (325 + idx * 45) * zoomScale);
    });

    // Box 3: Luyện tập & Vận dụng
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(40 * zoomScale, 640 * zoomScale, (baseW - 80) * zoomScale, 340 * zoomScale);
    ctx.strokeRect(40 * zoomScale, 640 * zoomScale, (baseW - 80) * zoomScale, 340 * zoomScale);
    ctx.fillStyle = '#7c2d12';
    ctx.font = `bold ${Math.round(14 * zoomScale)}px Inter, sans-serif`;
    ctx.fillText('3. LUYỆN TẬP TỔ NHÓM & VẬN DỤNG THỰC TẾ', 55 * zoomScale, 670 * zoomScale);
    ctx.fillStyle = '#475569';
    ctx.font = `${Math.round(12 * zoomScale)}px Inter, sans-serif`;
    ctx.fillText('Luyện tập cá nhân, cặp đôi quan sát sửa sai và tổ nhóm 4 khu vực sân tập.', 55 * zoomScale, 705 * zoomScale);
    ctx.fillText(matchedFolder?.subFolders.vanDung.description || 'Vận dụng rèn luyện thể dục buổi sáng tại nhà nâng cao sức khỏe.', 55 * zoomScale, 740 * zoomScale);
  };

  const handleZoom = (delta: number) => {
    const newZoom = Math.min(Math.max(Number((zoomScale + delta).toFixed(2)), 0.5), 2.5);
    setCropRect(null);
    setZoomScale(newZoom);
    if (pdfDocRef.current) {
      renderPdfPage(pdfDocRef.current, currentPage, newZoom);
    } else {
      renderFallbackPage(currentPage);
    }
  };

  const handlePageChange = (newPage: number, preserveLock = false) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCropRect(null);
    if (!preserveLock) {
      subFolderLockRef.current = null;
    }
    setCurrentPage(newPage);
    if (pdfDocRef.current) {
      renderPdfPage(pdfDocRef.current, newPage, zoomScale);
    } else {
      renderFallbackPage(newPage);
    }
  };

  const runStructureAnalysis = async (pdf: any, uploadedName: string) => {
    setIsAnalyzingStructure(true);
    setAnalysisStatusText('Đang nhận diện bìa sách & trích xuất Mục lục SGK...');
    try {
      const result = await analyzeUploadedSgkPdf(pdf, uploadedName, (statusMsg) => {
        setAnalysisStatusText(statusMsg);
      });

      const detectedGrade = result.meta.grade;
      uploadedPdfCacheRef.current.set(detectedGrade, {
        pdf,
        fileName: uploadedName,
        totalPages: pdf.numPages,
      });

      // Save parsed structure persistently into the Curriculum Tree (Grades 6–12 or custom uploaded book)
      saveImportedSgkBook(result.meta, result.lessons);
      setTreeRevision((r) => r + 1);

      if (detectedGrade !== selectedGrade) {
        skipNextGradeLoadRef.current = true;
        setSelectedGrade(detectedGrade);
      }
      setSelectedTopicFilter('all');
      if (result.lessons[0]) {
        setSelectedFolderId(result.lessons[0].id);
        setSelectedSubCategory('kyThuat');
      }

      setLastAnalysisBanner({
        meta: result.meta,
        warning: result.warning,
        firstLessonPage: result.lessons[0]?.startPage || 1,
      });

      showToast?.(
        `✅ Đã nhận diện ${result.meta.bookTitle} (${getEducationLevelLabel(result.meta.educationLevel)}) · ${result.meta.topicCount} chủ đề · ${result.meta.lessonCount} bài học và nạp vào Cây Thư Viện!`
      );
    } catch (err: any) {
      console.error('SGK structure analysis error:', err);
      showToast?.(`⚠️ Chưa phân tích tự động được cấu trúc SGK: ${String(err?.message || 'Lỗi không xác định')}`);
    } finally {
      setIsAnalyzingStructure(false);
      setAnalysisStatusText('');
    }
  };

  const handleFileUpload = async (file: File) => {
    setIsLoading(true);
    setLoadingText(`Đang mở ${file.name}...`);
    setCropRect(null);
    setLastAnalysisBanner(null);
    subFolderLockRef.current = null;
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument(getPdfJsDocumentOptions({ data: arrayBuffer }));
      const pdf = await loadingTask.promise;
      pdfDocRef.current = pdf;
      setFileName(file.name);
      setTotalPages(pdf.numPages);
      setCurrentPage(1);
      await renderPdfPage(pdf, 1, zoomScale);
      setIsLoading(false);

      // Automatically recognize Grade 6–12 (THCS / THPT) or custom SGK structure and populate Curriculum Tree
      await runStructureAnalysis(pdf, file.name);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
      showToast?.('Không thể mở tệp PDF này. Vui lòng kiểm tra lại định dạng PDF.');
    }
  };

  const handleReanalyzeCurrentPdf = async () => {
    if (!pdfDocRef.current || isAnalyzingStructure) return;
    await runStructureAnalysis(pdfDocRef.current, fileName);
  };

  const handleDeleteImportedBook = (gradeToDelete: SgkGradeLevel) => {
    const confirmed = window.confirm(
      `Bạn có muốn xóa cấu trúc Cây Thư Viện SGK Khối ${gradeToDelete} đã nạp không? (Ảnh đã cắt trong Thư viện ảnh vẫn được giữ nguyên)`
    );
    if (!confirmed) return;
    deleteImportedSgkBook(gradeToDelete);
    uploadedPdfCacheRef.current.delete(gradeToDelete);
    setTreeRevision((r) => r + 1);
    if (lastAnalysisBanner?.meta.grade === gradeToDelete) {
      setLastAnalysisBanner(null);
    }
    if (selectedGrade === gradeToDelete) {
      setSelectedGrade(initialGrade || 1);
    }
    showToast?.(`🗑️ Đã xóa cấu trúc cây SGK Khối ${gradeToDelete} đã nạp.`);
  };

  // Render live precision selection box with 8 handles, rule-of-thirds guides, and pixel readout
  const drawPrecisionCropOverlay = (box: { x: number; y: number; w: number; h: number } | null) => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const ctx = drawCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    if (!box || box.w < 4 || box.h < 4) return;

    const dprScale = drawCanvas.clientWidth > 0 ? drawCanvas.width / drawCanvas.clientWidth : 1;

    // Dim outside area
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
    ctx.clearRect(box.x, box.y, box.w, box.h);

    // Rule-of-thirds precision guides
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = Math.max(1, 1 * dprScale);
    ctx.setLineDash([4 * dprScale, 4 * dprScale]);
    ctx.beginPath();
    ctx.moveTo(box.x + box.w / 3, box.y);
    ctx.lineTo(box.x + box.w / 3, box.y + box.h);
    ctx.moveTo(box.x + (box.w * 2) / 3, box.y);
    ctx.lineTo(box.x + (box.w * 2) / 3, box.y + box.h);
    ctx.moveTo(box.x, box.y + box.h / 3);
    ctx.lineTo(box.x + box.w, box.y + box.h / 3);
    ctx.moveTo(box.x, box.y + (box.h * 2) / 3);
    ctx.lineTo(box.x + box.w, box.y + (box.h * 2) / 3);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp outer frame
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5 * dprScale;
    ctx.strokeRect(box.x, box.y, box.w, box.h);

    // 8 resize handles
    const handleSize = Math.round(10 * dprScale);
    const half = handleSize / 2;
    const handles = [
      { x: box.x, y: box.y },
      { x: box.x + box.w / 2, y: box.y },
      { x: box.x + box.w, y: box.y },
      { x: box.x + box.w, y: box.y + box.h / 2 },
      { x: box.x + box.w, y: box.y + box.h },
      { x: box.x + box.w / 2, y: box.y + box.h },
      { x: box.x, y: box.y + box.h },
      { x: box.x, y: box.y + box.h / 2 }
    ];
    for (const h of handles) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(h.x - half, h.y - half, handleSize, handleSize);
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2 * dprScale;
      ctx.strokeRect(h.x - half, h.y - half, handleSize, handleSize);
    }

    // Pixel dimensions badge
    const label = `${Math.round(box.w)} × ${Math.round(box.h)} px`;
    ctx.font = `bold ${Math.round(12 * dprScale)}px Inter, sans-serif`;
    const textW = ctx.measureText(label).width;
    const badgeW = textW + 14 * dprScale;
    const badgeH = 22 * dprScale;
    const pad = 4 * dprScale;
    const gap = 6 * dprScale;
    const badgeX = Math.max(pad, Math.min(box.x, drawCanvas.width - badgeW - pad));
    const badgeY = box.y > badgeH + gap ? box.y - badgeH - gap : box.y + gap;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, badgeX + 7 * dprScale, badgeY + 15 * dprScale);
  };

  useEffect(() => {
    drawPrecisionCropOverlay(cropRect);
  }, [cropRect]);

  const hitTestCropHandle = (
    px: number,
    py: number,
    box: { x: number; y: number; w: number; h: number } | null
  ): null | 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' => {
    if (!box) return null;
    const drawCanvas = drawCanvasRef.current;
    const dprScale = drawCanvas && drawCanvas.clientWidth > 0 ? drawCanvas.width / drawCanvas.clientWidth : 1;
    const tol = 12 * dprScale;
    const nearL = Math.abs(px - box.x) <= tol;
    const nearR = Math.abs(px - (box.x + box.w)) <= tol;
    const nearT = Math.abs(py - box.y) <= tol;
    const nearB = Math.abs(py - (box.y + box.h)) <= tol;
    const inX = px >= box.x - tol && px <= box.x + box.w + tol;
    const inY = py >= box.y - tol && py <= box.y + box.h + tol;

    if (nearL && nearT) return 'nw';
    if (nearR && nearT) return 'ne';
    if (nearR && nearB) return 'se';
    if (nearL && nearB) return 'sw';
    if (nearT && inX) return 'n';
    if (nearB && inX) return 's';
    if (nearL && inY) return 'w';
    if (nearR && inY) return 'e';
    if (px > box.x && px < box.x + box.w && py > box.y && py < box.y + box.h) return 'move';
    return null;
  };

  const getCursorForHandle = (hit: ReturnType<typeof hitTestCropHandle>): string => {
    switch (hit) {
      case 'nw':
      case 'se':
        return 'nwse-resize';
      case 'ne':
      case 'sw':
        return 'nesw-resize';
      case 'n':
      case 's':
        return 'ns-resize';
      case 'e':
      case 'w':
        return 'ew-resize';
      case 'move':
        return 'move';
      default:
        return 'crosshair';
    }
  };

  // Keyboard fine-tuning for active crop box (Arrow keys = 2px, Shift+Arrow = 10px, Enter = cut, Esc = clear)
  useEffect(() => {
    if (!cropRect || pendingCrop) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const canvas = drawCanvasRef.current;
      if (!canvas) return;
      const step = e.shiftKey ? 10 : 2;
      if (e.key === 'Escape') {
        e.preventDefault();
        setCropRect(null);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void handleConfirmPrecisionCrop();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCropRect((prev) => (prev ? { ...prev, x: Math.max(0, prev.x - step) } : null));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCropRect((prev) => (prev ? { ...prev, x: Math.min(canvas.width - prev.w, prev.x + step) } : null));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCropRect((prev) => (prev ? { ...prev, y: Math.max(0, prev.y - step) } : null));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCropRect((prev) => (prev ? { ...prev, y: Math.min(canvas.height - prev.h, prev.y + step) } : null));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cropRect, pendingCrop]);

  const handleConfirmPrecisionCrop = async () => {
    if (!cropRect || cropRect.w < 16 || cropRect.h < 16) return;
    const { x, y, w, h } = cropRect;
    setCropRect(null);
    await extractCroppedArea(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // Precision adjustable drawing/resizing/moving on the PDF canvas
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const rect = drawCanvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) * drawCanvas.width) / rect.width;
    const py = ((e.clientY - rect.top) * drawCanvas.height) / rect.height;

    const hit = hitTestCropHandle(px, py, cropRect);
    startCoordRef.current = { x: px, y: py };
    isDrawingRef.current = true;
    if (hit && cropRect) {
      dragModeRef.current = hit;
      dragOriginRectRef.current = { ...cropRect };
    } else {
      dragModeRef.current = 'draw';
      dragOriginRectRef.current = null;
      setCropRect({ x: px, y: py, w: 0, h: 0 });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const rect = drawCanvas.getBoundingClientRect();
    const px = Math.max(0, Math.min(drawCanvas.width, ((e.clientX - rect.left) * drawCanvas.width) / rect.width));
    const py = Math.max(0, Math.min(drawCanvas.height, ((e.clientY - rect.top) * drawCanvas.height) / rect.height));

    if (!isDrawingRef.current) {
      setCropCursor(getCursorForHandle(hitTestCropHandle(px, py, cropRect)));
      return;
    }

    const mode = dragModeRef.current;
    const startX = startCoordRef.current.x;
    const startY = startCoordRef.current.y;
    const orig = dragOriginRectRef.current;

    if (mode === 'draw') {
      const nextBox = {
        x: Math.min(startX, px),
        y: Math.min(startY, py),
        w: Math.abs(px - startX),
        h: Math.abs(py - startY)
      };
      setCropRect(nextBox);
      return;
    }

    if (!orig) return;
    const dx = px - startX;
    const dy = py - startY;
    const minSize = 24;

    if (mode === 'move') {
      const nextX = Math.max(0, Math.min(drawCanvas.width - orig.w, orig.x + dx));
      const nextY = Math.max(0, Math.min(drawCanvas.height - orig.h, orig.y + dy));
      setCropRect({ ...orig, x: nextX, y: nextY });
      return;
    }

    let x1 = orig.x;
    let y1 = orig.y;
    let x2 = orig.x + orig.w;
    let y2 = orig.y + orig.h;

    if (mode === 'nw' || mode === 'w' || mode === 'sw') x1 = Math.min(x2 - minSize, Math.max(0, orig.x + dx));
    if (mode === 'ne' || mode === 'e' || mode === 'se') x2 = Math.max(x1 + minSize, Math.min(drawCanvas.width, orig.x + orig.w + dx));
    if (mode === 'nw' || mode === 'n' || mode === 'ne') y1 = Math.min(y2 - minSize, Math.max(0, orig.y + dy));
    if (mode === 'sw' || mode === 's' || mode === 'se') y2 = Math.max(y1 + minSize, Math.min(drawCanvas.height, orig.y + orig.h + dy));

    setCropRect({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
  };

  const handleMouseUp = async () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const mode = dragModeRef.current;
    dragModeRef.current = null;
    dragOriginRectRef.current = null;

    if (mode === 'draw' && cropRect && (cropRect.w < 20 || cropRect.h < 20)) {
      setCropRect(null);
      return;
    }
    // If user enabled 1-step autoSaveOnCrop, immediately cut on draw completion; otherwise keep frame adjustable!
    if (mode === 'draw' && autoSaveOnCrop && cropRect && cropRect.w >= 24 && cropRect.h >= 24) {
      await handleConfirmPrecisionCrop();
    }
  };

  const extractCroppedArea = async (x: number, y: number, w: number, h: number, customTitle?: string) => {
    const pdfCanvas = pdfCanvasRef.current;
    if (!pdfCanvas) return;

    // Cắt CHÍNH XÁC 100% tọa độ vùng chọn người dùng vừa khoanh
    const safeX = Math.max(0, Math.min(x, pdfCanvas.width - 1));
    const safeY = Math.max(0, Math.min(y, pdfCanvas.height - 1));
    const safeW = Math.max(1, Math.min(w, pdfCanvas.width - safeX));
    const safeH = Math.max(1, Math.min(h, pdfCanvas.height - safeY));

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = safeW;
    cropCanvas.height = safeH;
    const cCtx = cropCanvas.getContext('2d')!;
    cCtx.drawImage(pdfCanvas, safeX, safeY, safeW, safeH, 0, 0, safeW, safeH);

    // Optional tight auto-trim of pure white page border around the cropped illustration
    let finalCanvas = cropCanvas;
    if (autoTrimMargins && safeW > 40 && safeH > 40) {
      try {
        const imgData = cCtx.getImageData(0, 0, safeW, safeH);
        const px = imgData.data;
        let minX = safeW, minY = safeH, maxX = -1, maxY = -1;
        for (let py = 0; py < safeH; py++) {
          for (let pxIdx = 0; pxIdx < safeW; pxIdx++) {
            const off = (py * safeW + pxIdx) * 4;
            if (px[off + 3] > 20 && (px[off] < 246 || px[off + 1] < 246 || px[off + 2] < 246)) {
              if (pxIdx < minX) minX = pxIdx;
              if (pxIdx > maxX) maxX = pxIdx;
              if (py < minY) minY = py;
              if (py > maxY) maxY = py;
            }
          }
        }
        if (maxX > minX && maxY > minY) {
          const pad = 6;
          const tx = Math.max(0, minX - pad);
          const ty = Math.max(0, minY - pad);
          const tw = Math.min(safeW - tx, maxX - minX + 1 + pad * 2);
          const th = Math.min(safeH - ty, maxY - minY + 1 + pad * 2);
          if (tw >= 24 && th >= 24) {
            const trimmedCanvas = document.createElement('canvas');
            trimmedCanvas.width = tw;
            trimmedCanvas.height = th;
            trimmedCanvas.getContext('2d')!.drawImage(cropCanvas, tx, ty, tw, th, 0, 0, tw, th);
            finalCanvas = trimmedCanvas;
          }
        }
      } catch {
        finalCanvas = cropCanvas;
      }
    }

    const cleanDataUrl = finalCanvas.toDataURL('image/png');

    // 1. Tự động xác định bài học theo trang đang mở & khối lớp (Ưu tiên theo trang trước)
    const activeFolder = effectiveTree.find(
      (f) => f.grade === selectedGrade && currentPage >= f.startPage && currentPage <= f.endPage
    ) || effectiveTree.find((f) => f.id === selectedFolderId) ||
         effectiveTree.find((f) => f.grade === selectedGrade);

    // 2. Xác định phân loại thư mục theo: (a) Khóa lựa chọn từ Cây Thư Mục, hoặc (b) Suy diễn chuẩn xác theo trang & hạng mục đang chọn
    const isLockedForThisPage = subFolderLockRef.current && subFolderLockRef.current.page === currentPage;
    let autoFolder: SubFolderType = isLockedForThisPage
      ? subFolderLockRef.current!.folder
      : selectedSubCategory;
    let autoTitle = customTitle || '';

    if (!autoTitle && activeFolder) {
      const lessonTitle = activeFolder.lessonName.split(':')[1]?.trim() || activeFolder.lessonName;
      const kyThuatItem = activeFolder.subFolders.kyThuat.items.find((it) => it.page === currentPage);
      const luyenTapItem = activeFolder.subFolders.luyenTap.items.find((it) => it.page === currentPage);
      const troChoiKdItem = activeFolder.subFolders.troChoiKhoiDong.items.find((it) => it.page === currentPage);
      const troChoiVdItem = activeFolder.subFolders.troChoi.items.find((it) => it.page === currentPage);

      if (isLockedForThisPage) {
        const lockedItemTitle = subFolderLockRef.current?.itemTitle;
        if (autoFolder === 'troChoiKhoiDong') {
          const gName = troChoiKdItem?.gameName || activeFolder.subFolders.troChoiKhoiDong.items[0]?.gameName || 'Trò chơi khởi động';
          autoTitle = `${gName} - Trò chơi khởi động (Khối ${selectedGrade}, Trang ${currentPage})`;
        } else if (autoFolder === 'troChoi') {
          const gName = troChoiVdItem?.gameName || activeFolder.subFolders.troChoi.items[0]?.gameName || 'Trò chơi vận động';
          autoTitle = `${gName} - Trò chơi vận động (Khối ${selectedGrade}, Trang ${currentPage})`;
        } else if (autoFolder === 'khoiDong') {
          autoTitle = `Khởi động - ${lessonTitle} (SGK Lớp ${selectedGrade}, Trang ${currentPage})`;
        } else if (autoFolder === 'luyenTap') {
          autoTitle = `${luyenTapItem?.name || `Luyện tập - ${lessonTitle}`} - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
        } else if (autoFolder === 'vanDung') {
          autoTitle = `Vận dụng - ${lessonTitle} - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
        } else {
          autoTitle = `${lockedItemTitle || kyThuatItem?.name || activeFolder.movements[0] || lessonTitle} (Khối ${selectedGrade}) - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
        }
      } else if (kyThuatItem && selectedSubCategory === 'kyThuat') {
        autoFolder = 'kyThuat';
        autoTitle = `${kyThuatItem.name} - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
      } else if (luyenTapItem && selectedSubCategory === 'luyenTap') {
        autoFolder = 'luyenTap';
        autoTitle = `${luyenTapItem.name} - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
      } else if (troChoiKdItem && selectedSubCategory === 'troChoiKhoiDong') {
        autoFolder = 'troChoiKhoiDong';
        autoTitle = `${troChoiKdItem.gameName} - Trò chơi khởi động (Khối ${selectedGrade}, Trang ${currentPage})`;
      } else if (troChoiVdItem && selectedSubCategory === 'troChoi') {
        autoFolder = 'troChoi';
        autoTitle = `${troChoiVdItem.gameName} - Trò chơi vận động (Khối ${selectedGrade}, Trang ${currentPage})`;
      } else if (troChoiVdItem) {
        autoFolder = 'troChoi';
        autoTitle = `${troChoiVdItem.gameName} - Trò chơi vận động (Khối ${selectedGrade}, Trang ${currentPage})`;
      } else if (troChoiKdItem) {
        autoFolder = 'troChoiKhoiDong';
        autoTitle = `${troChoiKdItem.gameName} - Trò chơi khởi động (Khối ${selectedGrade}, Trang ${currentPage})`;
      } else if (luyenTapItem) {
        autoFolder = 'luyenTap';
        autoTitle = `${luyenTapItem.name} - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
      } else if (kyThuatItem) {
        autoFolder = 'kyThuat';
        autoTitle = `${kyThuatItem.name} - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
      } else if (activeFolder.subFolders.khoiDong.suggestedPage === currentPage) {
        autoFolder = 'khoiDong';
        autoTitle = `Khởi động - ${lessonTitle} (SGK Lớp ${selectedGrade}, Trang ${currentPage})`;
      } else if (activeFolder.subFolders.vanDung.suggestedPage === currentPage) {
        autoFolder = 'vanDung';
        autoTitle = `Vận dụng - ${lessonTitle} (SGK Lớp ${selectedGrade}, Trang ${currentPage})`;
      } else {
        const pageOffset = currentPage - activeFolder.startPage;
        if (pageOffset <= 1) {
          autoFolder = 'kyThuat';
          autoTitle = `Kỹ thuật động tác - ${lessonTitle} (SGK Lớp ${selectedGrade}, Trang ${currentPage})`;
        } else if (pageOffset >= 2 && pageOffset < (activeFolder.endPage - activeFolder.startPage)) {
          autoFolder = 'luyenTap';
          autoTitle = `Luyện tập - ${lessonTitle} (SGK Lớp ${selectedGrade}, Trang ${currentPage})`;
        } else {
          autoFolder = 'vanDung';
          autoTitle = `Vận dụng - ${lessonTitle} (SGK Lớp ${selectedGrade}, Trang ${currentPage})`;
        }
      }
    }

    // Refined title override ONLY when the user explicitly typed a customTitle (never overwrite locked branch with naive movement keywords inside lessonName!)
    if (customTitle) {
      const lowerTitle = customTitle.toLowerCase();
      if (lowerTitle.includes('trò chơi khởi động') || lowerTitle.includes('bổ trợ khởi động')) {
        autoFolder = 'troChoiKhoiDong';
      } else if (
        lowerTitle.includes('trò chơi vận động') ||
        lowerTitle.includes('tiếp sức') ||
        lowerTitle.includes('kéo co') ||
        lowerTitle.includes('mèo đuổi chuột') ||
        lowerTitle.includes('đua ô tô') ||
        lowerTitle.includes('nhanh lên bạn ơi')
      ) {
        autoFolder = 'troChoi';
      } else if (lowerTitle.includes('khởi động') || lowerTitle.includes('xoay khớp')) {
        autoFolder = 'khoiDong';
      } else if (lowerTitle.includes('vận dụng') || lowerTitle.includes('hồi tĩnh')) {
        autoFolder = 'vanDung';
      } else if (
        lowerTitle.includes('luyện tập') ||
        lowerTitle.includes('tập luyện') ||
        lowerTitle.includes('đồng loạt') ||
        lowerTitle.includes('tổ nhóm') ||
        lowerTitle.includes('cặp đôi')
      ) {
        autoFolder = 'luyenTap';
      } else if (lowerTitle.includes('động tác') || lowerTitle.includes('kỹ thuật')) {
        autoFolder = 'kyThuat';
      }
    }

    if (!autoTitle) {
      autoTitle = `Động tác thể dục - SGK Lớp ${selectedGrade} (Trang ${currentPage})`;
    }

    // Determine category from autoFolder strictly according to GDTC standards
    let cat: ImageCategory = 'dong_tac';
    if (autoFolder === 'khoiDong') cat = 'khoi_dong';
    else if (autoFolder === 'troChoiKhoiDong') cat = 'tro_choi_khoi_dong';
    else if (autoFolder === 'troChoi') cat = 'tro_choi';
    else if (autoFolder === 'kyThuat') cat = 'dong_tac';
    else if (autoFolder === 'luyenTap') cat = 'tap_luyen';
    else if (autoFolder === 'vanDung') cat = 'van_dung';

    const newImg: SgkImageItem = {
      id: `crop_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: autoTitle,
      grade: String(selectedGrade), // Cắt SGK lớp nào -> lưu đúng vào khối lớp đó!
      topicId: activeFolder?.topicId,
      topicTitle: activeFolder?.topicName,
      lessonId: activeFolder?.lessonId,
      lessonTitle: activeFolder?.lessonName,
      folder: autoFolder,
      page: currentPage,
      category: cat,
      imgUrl: cleanDataUrl,
      caption: `Trích xuất từ SGK GDTC Lớp ${selectedGrade} (Trang ${currentPage}) · ${activeFolder?.topicName || ''} · ${activeFolder?.lessonName || ''}`,
      selected: false,
      createdAt: Date.now()
    };

    if (autoSaveOnCrop) {
      onImageExtracted(newImg);
      if (activeFolder) {
        const cleanLessonShort = activeFolder.lessonName.replace(/^Bài\s*\d+\s*[:\-–]?\s*/i, '').trim();
        saveLessonSlotBinding({
          grade: selectedGrade,
          lessonId: activeFolder.id,
          lessonName: activeFolder.lessonName,
          slot: autoFolder,
          imageId: newImg.id,
          imageUrl: newImg.imgUrl,
          imageTitle: newImg.title,
          keywords: [autoTitle, cleanLessonShort]
        });
      }
      setRecentExtracted((prev) => [newImg, ...prev.slice(0, 6)]);
    } else {
      // Chế độ an toàn: Mở hộp thoại xác nhận + khóa khớp bài học & từ khóa tự động
      const cleanLessonShort = (activeFolder?.lessonName || '').replace(/^Bài\s*\d+\s*[:\-–]?\s*/i, '').trim();
      const suggestedKws =
        autoFolder === 'vanDung' && cleanLessonShort
          ? `vận dụng ${cleanLessonShort}, ${cleanLessonShort}`
          : cleanLessonShort || autoTitle;
      setPendingCrop(newImg);
      setPendingCropTitle(newImg.title);
      setPendingCropGrade(String(selectedGrade));
      setPendingCropFolder(autoFolder);
      setPendingCropLessonId(activeFolder?.id || '');
      setPendingCropKeywords(suggestedKws);
      setPinToBindingRegistry(true);
    }
  };

  const handleConfirmSavePendingCrop = () => {
    if (!pendingCrop) return;
    let cat: ImageCategory = 'dong_tac';
    if (pendingCropFolder === 'khoiDong') cat = 'khoi_dong';
    else if (pendingCropFolder === 'troChoiKhoiDong') cat = 'tro_choi_khoi_dong';
    else if (pendingCropFolder === 'troChoi') cat = 'tro_choi';
    else if (pendingCropFolder === 'kyThuat') cat = 'dong_tac';
    else if (pendingCropFolder === 'luyenTap') cat = 'tap_luyen';
    else if (pendingCropFolder === 'vanDung') cat = 'van_dung';

    const matchedLessonObj = effectiveTree.find((f) => f.id === pendingCropLessonId);
    const parsedKeywords = pendingCropKeywords
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length >= 2);

    const confirmedImg: SgkImageItem = {
      ...pendingCrop,
      title: pendingCropTitle.trim() || pendingCrop.title,
      grade: pendingCropGrade,
      topicId: matchedLessonObj?.topicId || pendingCrop.topicId,
      topicTitle: matchedLessonObj?.topicName || pendingCrop.topicTitle,
      lessonId: matchedLessonObj?.lessonId || pendingCrop.lessonId,
      lessonTitle: matchedLessonObj?.lessonName || pendingCrop.lessonTitle,
      folder: pendingCropFolder,
      category: cat,
      matchKeywords: parsedKeywords
    };
    onImageExtracted(confirmedImg);

    if (pinToBindingRegistry && matchedLessonObj) {
      saveLessonSlotBinding({
        grade: Number(pendingCropGrade) || selectedGrade,
        lessonId: matchedLessonObj.id,
        lessonName: matchedLessonObj.lessonName,
        slot: pendingCropFolder,
        imageId: confirmedImg.id,
        imageUrl: confirmedImg.imgUrl,
        imageTitle: confirmedImg.title,
        keywords: parsedKeywords
      });
      showToast?.(`📌 Đã lưu & ghim khóa tự động cho "${matchedLessonObj.lessonName}" (${SUBFOLDER_LABELS[pendingCropFolder]})!`);
    }

    setRecentExtracted((prev) => [confirmedImg, ...prev.slice(0, 6)]);
    setPendingCrop(null);
  };

  const handleDownloadPendingCrop = () => {
    if (!pendingCrop) return;
    const a = document.createElement('a');
    a.href = pendingCrop.imgUrl;
    const cleanTitle = (pendingCropTitle.trim() || pendingCrop.title || 'anh_sgk_crop')
      .replace(/[^\w\s-]/gi, '')
      .trim()
      .replace(/\s+/g, '_');
    a.download = `${cleanTitle}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCancelPendingCrop = () => {
    setPendingCrop(null);
  };

  const handleGenerate3dFromPendingCrop = async () => {
    if (!pendingCrop) return;
    const cleanName = pendingCropTitle.trim().replace(/\s*-\s*SGK.*$/i, '').trim() || pendingCrop.title;
    setGenerating3dScanId('pending_crop');
    try {
      const res = await fetch('/api/ai/generate-3d-cartoon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movementName: cleanName,
          grade: pendingCropGrade,
          description: pendingCrop.caption,
          sourceImageBase64: pendingCrop.imgUrl,
          style: 'sgk_vector'
        })
      });
      const data = await res.json();
      if (data.success && data.imageUrl) {
        let cat: ImageCategory = 'dong_tac';
        if (pendingCropFolder === 'khoiDong') cat = 'khoi_dong';
        else if (pendingCropFolder === 'troChoiKhoiDong') cat = 'tro_choi_khoi_dong';
        else if (pendingCropFolder === 'troChoi') cat = 'tro_choi';
        else if (pendingCropFolder === 'kyThuat') cat = 'dong_tac';
        else if (pendingCropFolder === 'luyenTap') cat = 'tap_luyen';
        else if (pendingCropFolder === 'vanDung') cat = 'van_dung';

        const new3d: SgkImageItem = {
          id: `crop_ai_${Date.now()}`,
          title: `[Tái tạo SGK] ${cleanName} (Nền trong suốt)`,
          grade: pendingCropGrade,
          topicId: pendingCrop.topicId,
          topicTitle: pendingCrop.topicTitle,
          lessonId: pendingCrop.lessonId,
          lessonTitle: pendingCrop.lessonTitle,
          folder: pendingCropFolder,
          page: pendingCrop.page || 1,
          category: cat,
          imgUrl: data.imageUrl,
          caption: `Nhân vật hoạt hình 3D Pixar GDTC, nền trong suốt, không chữ, tư thế: ${cleanName}`,
          selected: false,
          createdAt: Date.now()
        };
        onImageExtracted(new3d);
        setRecentExtracted((prev) => [new3d, ...prev.slice(0, 6)]);
        setPendingCrop(null);
      }
    } catch (e: any) {
      console.warn('3D error', e);
    } finally {
      setGenerating3dScanId(null);
    }
  };

  const [generating3dScanId, setGenerating3dScanId] = useState<string | null>(null);

  const handleGenerate3dFromScan = async (img: SgkImageItem) => {
    setGenerating3dScanId(img.id);
    try {
      const cleanName = img.title.replace(/\s*-\s*SGK.*$/i, '').trim();
      const res = await fetch('/api/ai/generate-3d-cartoon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movementName: cleanName,
          grade: img.grade,
          description: img.caption
        })
      });
      const data = await res.json();
      if (data.success && data.imageUrl) {
        const new3d: SgkImageItem = {
          id: `crop_3d_${Date.now()}`,
          title: `[3D] ${cleanName} (Nền trong suốt)`,
          grade: img.grade,
          topicId: img.topicId,
          topicTitle: img.topicTitle,
          lessonId: img.lessonId,
          lessonTitle: img.lessonTitle,
          folder: img.folder || 'kyThuat',
          page: img.page || 1,
          category: img.category || 'dong_tac',
          imgUrl: data.imageUrl,
          caption: `Nhân vật hoạt hình 3D Pixar GDTC, nền trong suốt, không chữ, tư thế: ${cleanName}`,
          selected: false,
          createdAt: Date.now()
        };
        onImageExtracted(new3d);
        setRecentExtracted((prev) => [new3d, ...prev.slice(0, 6)]);
      }
    } catch (e: any) {
      console.warn('3D error', e);
    } finally {
      setGenerating3dScanId(null);
    }
  };

  // Jump to specific Lesson + SubFolder in the Curriculum Tree
  const handleSelectLessonFolder = (
    folder: SgkLessonFolder,
    subCat: SubFolderType,
    specificPage?: number,
    specificItemTitle?: string
  ) => {
    let targetPage = specificPage;
    if (!targetPage) {
      if (subCat === 'kyThuat') targetPage = folder.subFolders.kyThuat.items[0]?.page || folder.startPage;
      else if (subCat === 'khoiDong') targetPage = folder.subFolders.khoiDong.suggestedPage;
      else if (subCat === 'troChoiKhoiDong') targetPage = folder.subFolders.troChoiKhoiDong.suggestedPage || folder.startPage;
      else if (subCat === 'luyenTap') targetPage = folder.subFolders.luyenTap.items[0]?.page || folder.startPage;
      else if (subCat === 'troChoi') targetPage = folder.subFolders.troChoi.suggestedPage || folder.endPage;
      else if (subCat === 'vanDung') targetPage = folder.subFolders.vanDung.suggestedPage;
      else targetPage = folder.startPage;
    }

    subFolderLockRef.current = { page: targetPage, folder: subCat, itemTitle: specificItemTitle };
    setSelectedFolderId(folder.id);
    setSelectedSubCategory(subCat);
    setSelectedGrade(folder.grade);
    handlePageChange(targetPage, true);
  };

  // Active Lesson Folder + live image counts per (lessonId, subFolder)
  const activeLessonFolder = useMemo(() => {
    return (
      effectiveTree.find((f) => f.id === selectedFolderId) ||
      effectiveTree.find((f) => f.grade === selectedGrade && currentPage >= f.startPage && currentPage <= f.endPage) ||
      effectiveTree.find((f) => f.grade === selectedGrade) ||
      null
    );
  }, [effectiveTree, selectedFolderId, selectedGrade, currentPage]);

  const activeTopicRange = useMemo(() => {
    if (!activeLessonFolder) return null;
    const sameTopic = effectiveTree.filter(
      (f) => f.grade === selectedGrade && f.topicId === activeLessonFolder.topicId
    );
    if (sameTopic.length === 0) return null;
    const startPage = Math.min(...sameTopic.map((f) => f.startPage));
    const endPage = Math.max(...sameTopic.map((f) => f.endPage));
    return {
      title: activeLessonFolder.topicName,
      startPage,
      endPage,
      lessonCount: sameTopic.length,
    };
  }, [effectiveTree, selectedGrade, activeLessonFolder]);

  // Draw numbered preview bounding boxes on drawCanvas after auto-detecting figures on current page
  const drawAutoDetectedOverlay = (candidates: AutoDetectedFigureCandidate[]) => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const ctx = drawCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    if (candidates.length === 0) return;

    const dprScale = drawCanvas.clientWidth > 0 ? drawCanvas.width / drawCanvas.clientWidth : 1;
    candidates.forEach((cand, idx) => {
      const x1 = (cand.box_2d[1] / 1000) * drawCanvas.width;
      const y1 = (cand.box_2d[0] / 1000) * drawCanvas.height;
      const w = ((cand.box_2d[3] - cand.box_2d[1]) / 1000) * drawCanvas.width;
      const h = ((cand.box_2d[2] - cand.box_2d[0]) / 1000) * drawCanvas.height;

      ctx.fillStyle = cand.selected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(x1, y1, w, h);
      ctx.strokeStyle = cand.selected ? '#059669' : '#94a3b8';
      ctx.lineWidth = 2.5 * dprScale;
      ctx.strokeRect(x1, y1, w, h);

      const badgeText = `#${idx + 1}`;
      ctx.font = `bold ${Math.round(12 * dprScale)}px Inter, sans-serif`;
      const bw = ctx.measureText(badgeText).width + 12 * dprScale;
      const bh = 20 * dprScale;
      ctx.fillStyle = cand.selected ? '#059669' : '#64748b';
      ctx.fillRect(x1, Math.max(0, y1 - bh), bw, bh);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(badgeText, x1 + 6 * dprScale, Math.max(14 * dprScale, y1 - 5 * dprScale));
    });
  };

  // 1-Click Automatic Scan & Figure Extraction for Current Page
  const handleAutoScanCurrentPage = async (engine: AutoDetectEngineMode = 'ai') => {
    const canvas = pdfCanvasRef.current;
    if (!canvas || canvas.width < 32 || canvas.height < 32) {
      showToast?.('⚠️ Trang SGK chưa sẵn sàng để quét. Vui lòng đợi trang tải xong.');
      return;
    }

    setCropRect(null);
    setAutoModalMode('review');
    setIsScanningPage(true);
    setPageScanWarning(undefined);
    setPageCandidates([]);

    try {
      const lessonForPage =
        effectiveTree.find(
          (f) => f.grade === selectedGrade && currentPage >= f.startPage && currentPage <= f.endPage
        ) || activeLessonFolder;

      const result = await detectAndCropFiguresOnCanvas({
        canvas,
        pageNum: currentPage,
        grade: selectedGrade,
        lesson: lessonForPage,
        mode: engine,
        defaultSubFolder: selectedSubCategory,
        autoTrim: autoTrimMargins,
      });

      setPageCandidates(result.candidates);
      setPageScanEngine(result.usedEngine);
      setPageScanWarning(result.warning);
      drawAutoDetectedOverlay(result.candidates);

      if (result.candidates.length === 0) {
        showToast?.(`Trang ${currentPage} chưa phát hiện hình minh họa tách biệt (có thể là trang chữ).`);
      }
    } catch (err: any) {
      setPageScanWarning(`Không thể tự quét trang ${currentPage}: ${String(err?.message || 'Lỗi không xác định')}`);
    } finally {
      setIsScanningPage(false);
    }
  };

  const handleUpdateCandidate = (id: string, patch: Partial<AutoDetectedFigureCandidate>) => {
    setPageCandidates((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...patch } : c));
      drawAutoDetectedOverlay(next);
      return next;
    });
  };

  const handleDeleteCandidate = (id: string) => {
    setPageCandidates((prev) => {
      const next = prev.filter((c) => c.id !== id);
      drawAutoDetectedOverlay(next);
      return next;
    });
  };

  const handleToggleAllCandidates = (checked: boolean) => {
    setPageCandidates((prev) => {
      const next = prev.map((c) => ({ ...c, selected: checked }));
      drawAutoDetectedOverlay(next);
      return next;
    });
  };

  const handleSaveReviewedCandidates = (pinToRegistry: boolean) => {
    const selected = pageCandidates.filter((c) => c.selected);
    if (selected.length === 0) return;

    // Prioritize starred "Ảnh tốt nhất" first so they get pinned to lesson slots ahead of secondary shots
    const ordered = [...selected].sort((a, b) => Number(Boolean(b.isBest)) - Number(Boolean(a.isBest)));

    const lessonForPage =
      effectiveTree.find(
        (f) => f.grade === selectedGrade && currentPage >= f.startPage && currentPage <= f.endPage
      ) || activeLessonFolder;

    const savedList: SgkImageItem[] = [];
    const pinnedSlots = new Set<string>();

    for (const cand of ordered) {
      const newImg = buildSgkImageItemFromCandidate({
        candidate: cand,
        grade: selectedGrade,
        lesson: lessonForPage,
      });
      onImageExtracted(newImg);
      savedList.push(newImg);

      if (pinToRegistry && lessonForPage) {
        const slotKey = `${lessonForPage.id}_${cand.subFolder}`;
        if (!pinnedSlots.has(slotKey)) {
          pinnedSlots.add(slotKey);
          saveLessonSlotBinding({
            grade: selectedGrade,
            lessonId: lessonForPage.id,
            lessonName: lessonForPage.lessonName,
            slot: cand.subFolder,
            imageId: newImg.id,
            imageUrl: newImg.imgUrl,
            imageTitle: newImg.title,
            keywords: newImg.matchKeywords || [newImg.title],
          });
        }
      }
    }

    setRecentExtracted((prev) => [...savedList.reverse(), ...prev].slice(0, 24));
    setPageCandidates([]);
    drawAutoDetectedOverlay([]);
    setAutoModalMode('closed');
    showToast?.(`✅ Đã lưu ${savedList.length} hình ảnh tốt nhất từ Trang ${currentPage} vào Thư viện Khối ${selectedGrade}!`);
  };

  // Batch Automatic Extraction across Lesson / Topic / Custom Page Range (Staged for Review & Curation!)
  const handleStartBatchScan = async (config: BatchScanConfig) => {
    const pdfDoc = pdfDocRef.current;
    if (!pdfDoc) {
      showToast?.('⚠️ Vui lòng mở tệp PDF SGK trước khi chạy quét tự động hàng loạt.');
      return;
    }

    const startPg = Math.max(1, Math.min(totalPages, config.startPage));
    const endPg = Math.max(startPg, Math.min(totalPages, config.endPage));
    const totalToScan = endPg - startPg + 1;

    cancelBatchRef.current = false;
    setIsBatchScanning(true);
    setBatchPercent(0);
    setBatchCandidates([]);
    setBatchSavedCount(0);
    setBatchStatus(`Đang khởi tạo quét tự động ${totalToScan} trang (Tr.${startPg}–${endPg})...`);

    let totalFound = 0;

    try {
      for (let idx = 0; idx < totalToScan; idx++) {
        if (cancelBatchRef.current) {
          setBatchStatus(
            `Đã dừng quét tại trang ${startPg + idx}. Phát hiện ${totalFound} ảnh chờ duyệt — hãy xóa ảnh chưa đạt, sửa tên và bấm Lưu vào Thư viện.`
          );
          break;
        }

        const pageNum = startPg + idx;
        setBatchStatus(
          `Đang quét trang ${pageNum}/${endPg} (${idx + 1}/${totalToScan}) · Đã phát hiện ${totalFound} ảnh chờ duyệt...`
        );

        const lessonForPage =
          effectiveTree.find(
            (f) => f.grade === selectedGrade && pageNum >= f.startPage && pageNum <= f.endPage
          ) || activeLessonFolder;

        try {
          const offCanvas = await renderPdfPageToOffscreenCanvas(pdfDoc, pageNum, 1.9);
          const result = await detectAndCropFiguresOnCanvas({
            canvas: offCanvas,
            pageNum,
            grade: selectedGrade,
            lesson: lessonForPage,
            mode: config.engine,
            autoTrim: config.autoTrim,
          });

          if (result.candidates.length > 0) {
            totalFound += result.candidates.length;
            setBatchCandidates((prev) => [...prev, ...result.candidates]);
          }
        } catch (pageErr) {
          console.warn(`Auto-extract page ${pageNum} warning:`, pageErr);
        }

        const pct = Math.round(((idx + 1) / totalToScan) * 100);
        setBatchPercent(pct);

        // Short yield so UI updates smoothly and Stop button responds immediately
        await new Promise((resolve) => setTimeout(resolve, config.engine === 'ai' ? 120 : 40));
      }

      if (!cancelBatchRef.current) {
        setBatchPercent(100);
        setBatchStatus(
          totalFound > 0
            ? `Quét xong Tr.${startPg}–${endPg} (${totalFound} ảnh): Hãy xóa ảnh không tốt, sửa tên động tác/trò chơi và chọn ảnh tốt nhất để Lưu vào Thư viện!`
            : `Đã quét xong Tr.${startPg}–${endPg} nhưng không tìm thấy hình minh họa phù hợp.`
        );
      }
    } finally {
      setIsBatchScanning(false);
    }
  };

  const handleUpdateBatchCandidate = (id: string, patch: Partial<AutoDetectedFigureCandidate>) => {
    setBatchCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleDeleteBatchCandidate = (id: string) => {
    setBatchCandidates((prev) => prev.filter((c) => c.id !== id));
  };

  const handleDeleteUnselectedBatchCandidates = () => {
    setBatchCandidates((prev) => prev.filter((c) => c.selected));
  };

  const handleToggleAllBatchCandidates = (checked: boolean) => {
    setBatchCandidates((prev) => prev.map((c) => ({ ...c, selected: checked })));
  };

  const handleCommitBatchCandidates = (pinToRegistry: boolean) => {
    const selected = batchCandidates.filter((c) => c.selected);
    if (selected.length === 0) return;

    // Prioritize starred "Ảnh tốt nhất" so they get pinned first into each lesson slot
    const ordered = [...selected].sort((a, b) => Number(Boolean(b.isBest)) - Number(Boolean(a.isBest)));
    const savedList: SgkImageItem[] = [];
    const pinnedSlots = new Set<string>();

    for (const cand of ordered) {
      const matchedLesson =
        (cand.lessonId ? effectiveTree.find((f) => f.id === cand.lessonId) : null) ||
        effectiveTree.find(
          (f) => f.grade === selectedGrade && cand.pageNum >= f.startPage && cand.pageNum <= f.endPage
        ) ||
        activeLessonFolder;

      const newImg = buildSgkImageItemFromCandidate({
        candidate: cand,
        grade: selectedGrade,
        lesson: matchedLesson,
      });
      onImageExtracted(newImg);
      savedList.push(newImg);

      if (pinToRegistry && matchedLesson) {
        const slotKey = `${matchedLesson.id}_${cand.subFolder}`;
        if (!pinnedSlots.has(slotKey)) {
          pinnedSlots.add(slotKey);
          saveLessonSlotBinding({
            grade: selectedGrade,
            lessonId: matchedLesson.id,
            lessonName: matchedLesson.lessonName,
            slot: cand.subFolder,
            imageId: newImg.id,
            imageUrl: newImg.imgUrl,
            imageTitle: newImg.title,
            keywords: newImg.matchKeywords || [newImg.title],
          });
        }
      }
    }

    setRecentExtracted((prev) => [...savedList.reverse(), ...prev].slice(0, 30));
    setBatchSavedCount(savedList.length);
    setBatchCandidates([]);
    setBatchStatus(`Đã lưu ${savedList.length} ảnh tốt nhất vào Thư viện Khối ${selectedGrade}!`);
    showToast?.(`✅ Đã lưu ${savedList.length} ảnh đã chọn lọc vào Thư viện Khối ${selectedGrade}!`);
  };

  const handleStopBatchScan = () => {
    cancelBatchRef.current = true;
  };

  useEffect(() => {
    if (activeLessonFolder) {
      setEditWarmupGame(activeLessonFolder.subFolders.troChoiKhoiDong.items[0]?.gameName || '');
      setEditPracticeGame(activeLessonFolder.subFolders.troChoi.items[0]?.gameName || '');
    }
  }, [activeLessonFolder]);

  const matchesSubFolderType = (img: SgkImageItem, sub: SubFolderType): boolean => {
    if (img.folder === sub) return true;
    if (!img.folder) {
      if (sub === 'khoiDong') return img.category === 'khoi_dong';
      if (sub === 'troChoiKhoiDong') return img.category === 'tro_choi_khoi_dong';
      if (sub === 'kyThuat') return img.category === 'dong_tac';
      if (sub === 'luyenTap') return img.category === 'tap_luyen';
      if (sub === 'troChoi') return img.category === 'tro_choi';
      if (sub === 'vanDung') return img.category === 'van_dung';
    }
    return false;
  };

  const getFolderSubCount = (lesson: SgkLessonFolder, sub?: SubFolderType): number => {
    if (!images || images.length === 0) return 0;
    return images.filter((img) => {
      if (!doesImageBelongToSgkLesson(img, lesson)) return false;
      if (!sub) return true;
      return matchesSubFolderType(img, sub);
    }).length;
  };

  const handleSaveLessonMeta = () => {
    if (!activeLessonFolder) return;
    saveSgkTreeLessonOverride(activeLessonFolder.id, {
      warmupGameName: editWarmupGame.trim() || activeLessonFolder.subFolders.troChoiKhoiDong.items[0]?.gameName,
      practiceGameName: editPracticeGame.trim() || activeLessonFolder.subFolders.troChoi.items[0]?.gameName,
      vanDungQuestion: 'Câu hỏi vận dụng sách giáo khoa.',
      vanDungAnswerGuide: ''
    });
    setTreeRevision((r) => r + 1);
    setIsEditingLessonMeta(false);
    showToast?.('✅ Đã lưu tên trò chơi mới cho cây thư mục & giáo án!');
  };

  const handleResetLessonMeta = (targetLessonId?: string) => {
    const idToReset = targetLessonId || activeLessonFolder?.id;
    if (!idToReset) return;
    resetSgkTreeLessonOverride(idToReset);
    setTreeRevision((r) => r + 1);
    if (!targetLessonId) setIsEditingLessonMeta(false);
    if (inlineTreeEdit?.lessonId === idToReset) setInlineTreeEdit(null);
    showToast?.('↩️ Đã khôi phục tên gốc theo dữ liệu SGK mặc định!');
  };

  const handleStartInlineTreeEdit = (
    e: React.MouseEvent,
    lessonId: string,
    field: 'lessonName' | 'warmupGame' | 'practiceGame' | 'kyThuatItem',
    currentValue: string,
    options?: { page?: number; itemIndex?: number }
  ) => {
    e.stopPropagation();
    setInlineTreeEdit({
      lessonId,
      field,
      itemIndex: options?.itemIndex,
      value: currentValue,
      pageValue: options?.page ? String(options.page) : undefined
    });
  };

  const handleCommitInlineTreeEdit = () => {
    if (!inlineTreeEdit) return;
    const trimmed = inlineTreeEdit.value.trim();
    if (!trimmed) {
      showToast?.('Vui lòng nhập tên hợp lệ trước khi lưu!');
      return;
    }

    const parsedPage = inlineTreeEdit.pageValue ? parseInt(inlineTreeEdit.pageValue, 10) : NaN;
    const validPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : undefined;

    if (inlineTreeEdit.field === 'warmupGame') {
      saveSgkTreeLessonOverride(inlineTreeEdit.lessonId, {
        warmupGameName: trimmed,
        ...(validPage ? { warmupGamePage: validPage } : {})
      });
      showToast?.(`✅ Đã đổi tên Trò chơi khởi động thành "${trimmed}"!`);
    } else if (inlineTreeEdit.field === 'practiceGame') {
      saveSgkTreeLessonOverride(inlineTreeEdit.lessonId, {
        practiceGameName: trimmed,
        ...(validPage ? { practiceGamePage: validPage } : {})
      });
      showToast?.(`✅ Đã đổi tên Trò chơi vận động thành "${trimmed}"!`);
    } else if (inlineTreeEdit.field === 'lessonName') {
      saveSgkTreeLessonOverride(inlineTreeEdit.lessonId, {
        lessonName: trimmed
      });
      showToast?.(`✅ Đã đổi tên bài học thành "${trimmed}"!`);
    } else if (inlineTreeEdit.field === 'kyThuatItem' && typeof inlineTreeEdit.itemIndex === 'number') {
      saveSgkTreeLessonOverride(inlineTreeEdit.lessonId, {
        kyThuatItemNames: { [inlineTreeEdit.itemIndex]: trimmed }
      });
      showToast?.(`✅ Đã đổi tên mục kỹ thuật thành "${trimmed}"!`);
    }

    setTreeRevision((r) => r + 1);
    setInlineTreeEdit(null);
  };

  // Dynamic Topic Filter Tabs (Built-in presets for Primary 1-5; auto-generated topics for Grades 6-12 & custom imported SGK)
  const topicFilterTabs = useMemo(() => {
    if (selectedGrade <= 5 && !activeImportedBook) {
      return [
        { id: 'all', label: 'Tất cả', fullTitle: 'Tất cả chủ đề' },
        { id: 'dhdn', label: 'ĐHĐN', fullTitle: 'Đội hình đội ngũ' },
        {
          id: 'the_duc',
          label: selectedGrade === 5 ? 'TD gậy' : selectedGrade === 4 ? 'TD vòng' : 'Bài TD',
          fullTitle: 'Bài tập thể dục',
        },
        { id: 'knvd', label: 'KN Vận động', fullTitle: 'Tư thế & Kỹ năng vận động cơ bản' },
        { id: 'bong_ro', label: 'Bóng rổ', fullTitle: 'Thể thao tự chọn: Bóng rổ' },
        { id: 'boi', label: 'Bơi lội', fullTitle: 'Thể thao tự chọn: Bơi lội' },
      ];
    }

    const gradeLessons = effectiveTree.filter((f) => f.grade === selectedGrade);
    const seenTopics = new Map<string, string>();
    for (const f of gradeLessons) {
      if (!seenTopics.has(f.topicId)) {
        seenTopics.set(f.topicId, f.topicName);
      }
    }

    const dynamicTabs: Array<{ id: string; label: string; fullTitle: string }> = [
      { id: 'all', label: 'Tất cả', fullTitle: 'Tất cả chủ đề' },
    ];
    let idx = 1;
    for (const [tId, tName] of seenTopics.entries()) {
      dynamicTabs.push({
        id: `topic:${tId}`,
        label: buildShortTopicChipLabel(tName, idx),
        fullTitle: tName,
      });
      idx += 1;
    }
    return dynamicTabs;
  }, [effectiveTree, selectedGrade, activeImportedBook]);

  // Filter lessons for the Tree View
  const filteredTree = useMemo(() => {
    return effectiveTree.filter((f) => {
      const matchGrade = f.grade === selectedGrade;

      let matchTopic = true;
      if (selectedTopicFilter.startsWith('topic:')) {
        const targetTopicId = selectedTopicFilter.slice('topic:'.length);
        matchTopic = f.topicId === targetTopicId;
      } else if (selectedTopicFilter === 'dhdn') {
        matchTopic = f.topicId.includes('cd1') || f.topicName.includes('ĐỘI HÌNH');
      } else if (selectedTopicFilter === 'the_duc') {
        matchTopic = f.topicId.includes('cd2') || f.topicName.includes('THỂ DỤC');
      } else if (selectedTopicFilter === 'knvd') {
        matchTopic = f.topicId.includes('cd3') || f.topicName.includes('KĨ NĂNG') || f.topicName.includes('TƯ THẾ');
      } else if (selectedTopicFilter === 'bong_ro') {
        matchTopic = f.topicId.includes('br') || f.topicName.includes('BÓNG RỔ');
      } else if (selectedTopicFilter === 'boi') {
        matchTopic = f.topicId.includes('boi') || f.topicName.includes('BƠI');
      }

      const q = searchQuery.toLowerCase();
      const matchQuery =
        !searchQuery ||
        f.lessonName.toLowerCase().includes(q) ||
        f.topicName.toLowerCase().includes(q) ||
        f.movements.some((m) => m.toLowerCase().includes(q)) ||
        f.subFolders.troChoiKhoiDong.items.some((g) => g.gameName.toLowerCase().includes(q)) ||
        f.subFolders.troChoi.items.some((g) => g.gameName.toLowerCase().includes(q)) ||
        f.subFolders.vanDung.question.toLowerCase().includes(q);
      return matchGrade && matchTopic && matchQuery;
    });
  }, [effectiveTree, selectedGrade, selectedTopicFilter, searchQuery]);

  // One-time auto-loader of authentic textbook figures for all 5 grades
  const handleAutoLoadDefaultSgkFigures = async () => {
    setIsLoading(true);
    setLoadingText('Đang nạp bộ sưu tập ảnh động tác SGK chuẩn của 5 khối lớp...');

    const sampleImages: SgkImageItem[] = [
      // ===== KHỐI 1 =====
      {
        id: 'auto_k1_vuon_tho',
        title: 'Động tác Vươn thở - SGK Lớp 1 (Trang 36)',
        grade: '1',
        topicId: 'k1_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI THỂ DỤC',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác Vươn thở và Động tác Tay',
        folder: 'kyThuat',
        page: 36,
        category: 'dong_tac',
        imgUrl: standardMovementsLibrary[0].svgDataUrl,
        caption: 'Nhịp 1: Chân trái bước sang ngang, hai tay vươn cao chếch chữ V hít sâu; Nhịp 2: Bắt chéo tay thở ra',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k1_tay',
        title: 'Động tác Tay - SGK Lớp 1 (Trang 37)',
        grade: '1',
        topicId: 'k1_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI THỂ DỤC',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác Vươn thở và Động tác Tay',
        folder: 'kyThuat',
        page: 37,
        category: 'dong_tac',
        imgUrl: standardMovementsLibrary[1].svgDataUrl,
        caption: 'Nhịp 1: Hai tay dang ngang bằng vai lòng bàn tay ngửa; Nhịp 2: Vỗ tay trước ngực',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k1_luyen_tap',
        title: 'Luyện tập theo tổ nhóm 4 khu vực - Khối 1',
        grade: '1',
        topicId: 'k1_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI THỂ DỤC',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác Vươn thở và Động tác Tay',
        folder: 'luyenTap',
        page: 38,
        category: 'tap_luyen',
        imgUrl: standardFormationDiagrams[4].svgDataUrl,
        caption: 'Đội hình phân chia 4 tổ tại 4 khu vực sân bãi, tổ trưởng chỉ huy đếm nhịp',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k1_van_dung',
        title: 'Vận dụng tập thể dục buổi sáng - Khối 1',
        grade: '1',
        topicId: 'k1_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI THỂ DỤC',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác Vươn thở và Động tác Tay',
        folder: 'vanDung',
        page: 39,
        category: 'van_dung',
        imgUrl: standardFormationDiagrams[1].svgDataUrl,
        caption: 'Tự giác tập luyện bài thể dục vào buổi sáng ở nhà rèn luyện sức khỏe',
        selected: false,
        createdAt: Date.now()
      },

      // ===== KHỐI 2 =====
      {
        id: 'auto_k2_vuon_tho',
        title: 'Động tác Vươn thở - SGK Lớp 2 (PDF Tr.24)',
        grade: '2',
        topicId: 'k2_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác vươn thở, động tác tay',
        folder: 'kyThuat',
        page: 24,
        category: 'dong_tac',
        imgUrl: '/assets/sgk_chuan/k2_vuon_tho.svg',
        caption: 'Động tác Vươn thở chuẩn SGK Lớp 2 (Kết nối tri thức)',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k2_dua_ngua',
        title: 'Trò chơi: Ném trúng đích - SGK Lớp 2 (PDF Tr.25)',
        grade: '2',
        topicId: 'k2_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác vươn thở, động tác tay',
        folder: 'troChoi',
        page: 25,
        category: 'tro_choi',
        imgUrl: '/assets/sgk_chuan/k2_tro_choi_dua_ngua.svg',
        caption: 'Trò chơi vận động Ném trúng đích SGK Lớp 2 rèn lực tay và định hướng mục tiêu',
        selected: false,
        createdAt: Date.now()
      },

      // ===== KHỐI 3 =====
      {
        id: 'auto_k3_di_deu',
        title: 'Động tác Đi đều, Đứng lại - SGK Lớp 3 (Trang 27)',
        grade: '3',
        topicId: 'k3_cd1',
        topicTitle: 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ',
        lessonId: 'b4',
        lessonTitle: 'Bài 4: Động tác Đi đều, Đứng lại',
        folder: 'kyThuat',
        page: 27,
        category: 'dong_tac',
        imgUrl: standardMovementsLibrary[7].svgDataUrl,
        caption: 'Chân trái bước nhịp 1, chân phải bước nhịp 2; tay đánh tự nhiên vuông góc',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k3_chay_tam_giac',
        title: 'Trò chơi: Chạy theo hình tam giác - SGK Lớp 3 (Trang 29)',
        grade: '3',
        topicId: 'k3_cd1',
        topicTitle: 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ',
        lessonId: 'b4',
        lessonTitle: 'Bài 4: Động tác Đi đều, Đứng lại',
        folder: 'troChoi',
        page: 29,
        category: 'tro_choi',
        imgUrl: standardFormationDiagrams[7].svgDataUrl,
        caption: 'Sơ đồ chạy qua 3 cọc mốc A, B, C cự ly 8-10m tiếp sức vui tươi, an toàn',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k3_cap_doi',
        title: 'Luyện tập cặp đôi sửa sai bước chân - Khối 3',
        grade: '3',
        topicId: 'k3_cd1',
        topicTitle: 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ',
        lessonId: 'b4',
        lessonTitle: 'Bài 4: Động tác Đi đều, Đứng lại',
        folder: 'luyenTap',
        page: 28,
        category: 'tap_luyen',
        imgUrl: standardFormationDiagrams[5].svgDataUrl,
        caption: 'Hai học sinh đứng đối diện nhau, 1 bạn đếm nhịp và 1 bạn bước chân kiểm tra',
        selected: false,
        createdAt: Date.now()
      },

      // ===== KHỐI 4 =====
      {
        id: 'auto_k4_vuon_tho_vong',
        title: 'Động tác Vươn thở với vòng - SGK Lớp 4 (PDF Tr.27)',
        grade: '4',
        topicId: 'k4_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI VÒNG',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác vươn thở, động tác tay, động tác chân với vòng',
        folder: 'kyThuat',
        page: 27,
        category: 'dong_tac',
        imgUrl: '/assets/sgk_chuan/k4_vuon_tho_vong.svg',
        caption: 'Bài tập thể dục phát triển chung với vòng thể dục chuẩn SGK Lớp 4',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k4_chuyen_vong',
        title: 'Trò chơi: Chuyền vòng tiếp sức - SGK Lớp 4 (PDF Tr.37)',
        grade: '4',
        topicId: 'k4_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI VÒNG',
        lessonId: 'b3',
        lessonTitle: 'Bài 3: Động tác nhảy, động tác điều hoà với vòng',
        folder: 'troChoi',
        page: 37,
        category: 'tro_choi',
        imgUrl: '/assets/sgk_chuan/k4_tro_choi_chuyen_vong.svg',
        caption: 'Trò chơi Chuyền vòng tiếp sức SGK Lớp 4 phát triển khéo léo và tinh thần đồng đội',
        selected: false,
        createdAt: Date.now()
      },

      // ===== KHỐI 5 =====
      {
        id: 'auto_k5_gay',
        title: 'Động tác Vươn thở, Tay, Chân với gậy - SGK Lớp 5 (Trang 24)',
        grade: '5',
        topicId: 'k5_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI GẬY',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác Vươn thở, Tay, Chân với gậy',
        folder: 'kyThuat',
        page: 24,
        category: 'dong_tac',
        imgUrl: standardMovementsLibrary[8].svgDataUrl,
        caption: 'Bài tập thể dục phát triển chung phối hợp với gậy thể dục 1m',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k5_chuyen_gay',
        title: 'Trò chơi: Chuyền gậy tiếp sức - SGK Lớp 5 (Trang 26)',
        grade: '5',
        topicId: 'k5_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI GẬY',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác Vươn thở, Tay, Chân với gậy',
        folder: 'troChoi',
        page: 26,
        category: 'tro_choi',
        imgUrl: standardFormationDiagrams[8].svgDataUrl,
        caption: 'Sơ đồ 4 làn tiếp sức chạy vòng qua cọc cờ 10m và chuyền gậy an toàn',
        selected: false,
        createdAt: Date.now()
      },
      {
        id: 'auto_k5_van_dung',
        title: 'Vận dụng xếp gậy thể dục ngăn nắp - Khối 5',
        grade: '5',
        topicId: 'k5_cd2',
        topicTitle: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI GẬY',
        lessonId: 'b1',
        lessonTitle: 'Bài 1: Động tác Vươn thở, Tay, Chân với gậy',
        folder: 'vanDung',
        page: 27,
        category: 'van_dung',
        imgUrl: standardFormationDiagrams[15].svgDataUrl,
        caption: 'Sau giờ học thu gom và xếp gậy trật tự vào giá thiết bị nhà trường',
        selected: false,
        createdAt: Date.now()
      }
    ];

    const confirmLoad = window.confirm(
      'Bạn có chắc chắn muốn nạp bộ sưu tập ảnh động tác SGK mẫu cho cả 5 khối lớp vào Thư viện không?'
    );
    if (!confirmLoad) {
      setIsLoading(false);
      return;
    }

    for (const img of sampleImages) {
      onImageExtracted(img);
    }

    setRecentExtracted((prev) => [...sampleImages, ...prev]);
    setIsLoading(false);
  };

  const [isToolsOpen, setToolsOpen, toggleTools] = useFloatingToolsOpenState('gdtc_tab1_tools_open', false);

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFileUpload(e.target.files[0]);
            e.target.value = '';
          }
        }}
      />

      <FloatingToolsDrawer
        isOpen={isToolsOpen}
        onToggleOpen={toggleTools}
        onClose={() => setToolsOpen(false)}
        storageKeyPrefix="gdtc_tab1_tools"
        title="Công Cụ Quét SGK"
        subtitle={`Khối ${selectedGrade} (${getEducationLevelShortBadge(selectedGrade)}) · Trang ${currentPage}/${totalPages}`}
        badgeText="SGK"
        icon={Wrench}
      >
        {({ closeOnMobile }) => (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-extrabold text-emerald-700 uppercase tracking-wide">
                Tự Động Quét &amp; Tách Ảnh SGK (Không cần khoanh tay)
              </p>

              <button
                type="button"
                disabled={isScanningPage || isBatchScanning}
                onClick={() => {
                  closeOnMobile();
                  handleAutoScanCurrentPage('ai');
                }}
                className="w-full min-h-[38px] bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-2xs cursor-pointer"
              >
                <ScanSearch className="w-4 h-4 text-emerald-100 shrink-0" />
                <span className="truncate">Tự tách ảnh Trang {currentPage} (AI)</span>
              </button>

              <button
                type="button"
                disabled={isScanningPage}
                onClick={() => {
                  closeOnMobile();
                  setAutoModalMode('batch');
                }}
                className="w-full min-h-[38px] bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-2xs cursor-pointer"
              >
                <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate">Quét tự động cả bài / cả chủ đề / cả sách</span>
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide">
                Nạp sách (Cấp 1, 2, 3) &amp; Ảnh hàng loạt
              </p>

              {onOpenBatchUpload && (
                <button
                  type="button"
                  onClick={() => {
                    closeOnMobile();
                    onOpenBatchUpload();
                  }}
                  className="w-full min-h-[38px] bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-2xs cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-blue-200 shrink-0" />
                  <span className="truncate">Tải Hàng Loạt Ảnh (ZIP / Nhiều Ảnh)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  closeOnMobile();
                  fileInputRef.current?.click();
                }}
                className="w-full min-h-[38px] bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"
              >
                <FileUp className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="truncate">Nạp SGK PDF (Lớp 1–12 · Tự phân tích)</span>
              </button>

              {pdfDocRef.current && (
                <button
                  type="button"
                  disabled={isAnalyzingStructure}
                  onClick={() => {
                    closeOnMobile();
                    handleReanalyzeCurrentPdf();
                  }}
                  className="w-full min-h-[38px] bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-900 border border-amber-200 px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"
                >
                  {isAnalyzingStructure ? (
                    <Loader2 className="w-4 h-4 text-amber-600 animate-spin shrink-0" />
                  ) : (
                    <RefreshCw className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span className="truncate">
                    {isAnalyzingStructure ? 'Đang phân tích cấu trúc...' : 'Phân tích lại cấu trúc SGK (AI)'}
                  </span>
                </button>
              )}

              {activeImportedBook && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                  <div className="font-bold text-slate-800 truncate">
                    {activeImportedBook.meta.bookTitle} ({getEducationLevelShortBadge(activeImportedBook.meta.grade)})
                  </div>
                  <div className="text-slate-500">
                    {activeImportedBook.meta.bookSeries} · {activeImportedBook.meta.topicCount} chủ đề · {activeImportedBook.meta.lessonCount} bài
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      closeOnMobile();
                      handleDeleteImportedBook(activeImportedBook.meta.grade);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Xóa cây SGK Khối {activeImportedBook.meta.grade} đã nạp</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  closeOnMobile();
                  handleAutoLoadDefaultSgkFigures();
                }}
                className="w-full min-h-[38px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Nạp SGK Mặc Định (K1–K5)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  closeOnMobile();
                  setIsBindingManagerOpen(true);
                }}
                className="w-full min-h-[38px] bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-2xs cursor-pointer"
              >
                <Pin className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Quản Lý Khớp Ảnh &amp; Sơ Đồ</span>
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide">
                Chế độ cắt &amp; Zoom trang
              </p>

              <label
                className={`flex items-center gap-2 text-xs px-3 py-2 rounded-xl border select-none transition cursor-pointer ${
                  autoSaveOnCrop
                    ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                }`}
              >
                <input
                  type="checkbox"
                  checked={autoSaveOnCrop}
                  onChange={(e) => setAutoSaveOnCrop(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 cursor-pointer shrink-0"
                />
                <span>{autoSaveOnCrop ? '⚡ Tự lưu ngay khi nhả chuột' : '🛡️ Hỏi xác nhận trước khi lưu'}</span>
              </label>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setZoomScale(0.85);
                    if (pdfDocRef.current) renderPdfPage(pdfDocRef.current, currentPage, 0.85);
                    else renderFallbackPage(currentPage);
                  }}
                  className={`min-h-[36px] text-xs font-bold px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
                    Math.round(zoomScale * 100) === 85
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  ⭐ Chuẩn 85%
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomScale(1.0);
                    if (pdfDocRef.current) renderPdfPage(pdfDocRef.current, currentPage, 1.0);
                    else renderFallbackPage(currentPage);
                  }}
                  className="min-h-[36px] text-xs font-bold px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                >
                  Zoom 100%
                </button>
              </div>
            </div>
          </div>
        )}
      </FloatingToolsDrawer>

      {/* Top Controls & Navigation Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-2.5">
          {singleGradeFocus ? (
            <div className="lg:col-span-3 min-h-[42px] px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2 text-blue-900">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-extrabold truncate">SGK GDTC Khối {selectedGrade}</span>
              </div>
              {selectedGrade >= 6 && (
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-600 text-white shrink-0">
                  {getEducationLevelShortBadge(selectedGrade)}
                </span>
              )}
            </div>
          ) : (
            /* Grade Selector (5 Equal-Width Columns for Primary 1-5) */
            <div className="lg:col-span-5 grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-xl">
              {([1, 2, 3, 4, 5] as SgkGradeLevel[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`w-full min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center justify-center gap-1 cursor-pointer ${
                    selectedGrade === g ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                  <span>Khối {g}</span>
                </button>
              ))}
            </div>
          )}

          {/* Search Box by Lesson or Movement */}
          <div className={`relative ${singleGradeFocus ? 'lg:col-span-7' : 'lg:col-span-5'}`}>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Tìm trong SGK Khối ${selectedGrade} theo bài học, động tác...`}
              className="w-full min-h-[42px] bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Quick Tool Toggle Button */}
          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={toggleTools}
              aria-expanded={isToolsOpen}
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                isToolsOpen
                  ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isToolsOpen ? 'Ẩn công cụ' : 'Công cụ SGK'}</span>
            </button>
          </div>
        </div>

        {/* Imported Secondary / High School SGK Quick Switcher (THCS Lớp 6–9 & THPT Lớp 10–12) */}
        {importedSecondaryGrades.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
            <span className="text-[11px] font-bold text-indigo-800 mr-1 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>SGK Cấp 2–3 đã nạp:</span>
            </span>
            {singleGradeFocus && initialGrade && selectedGrade >= 6 && (
              <button
                type="button"
                onClick={() => setSelectedGrade(initialGrade)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
              >
                ← Về Khối {initialGrade} (TH)
              </button>
            )}
            {importedSecondaryGrades.map((g) => {
              const rec = importedBooksMap[String(g)];
              const badge = getEducationLevelShortBadge(g);
              const isAct = selectedGrade === g;
              return (
                <button
                  key={`imported_g_${g}`}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  title={rec ? `${rec.meta.bookTitle} · ${rec.meta.bookSeries} (${rec.meta.lessonCount} bài)` : `SGK Khối ${g}`}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                    isAct
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-indigo-50/70 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                  }`}
                >
                  <span>Khối {g}</span>
                  <span
                    className={`text-[9.5px] px-1 py-0.2 rounded font-extrabold ${
                      isAct ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {badge}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-600 border border-dashed border-slate-300 transition cursor-pointer"
            >
              + Nạp thêm SGK PDF
            </button>
          </div>
        )}

        {/* Live Structure Analysis Progress or Result Banner */}
        {isAnalyzingStructure && (
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs">
            <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-bold">Đang tự động nhận diện &amp; phân tích cấu trúc SGK: </span>
              <span className="text-indigo-700">{analysisStatusText || 'Đang xử lý mục lục...'}</span>
            </div>
          </div>
        )}

        {!isAnalyzingStructure && lastAnalysisBanner && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-bold flex flex-wrap items-center gap-1.5">
                  <span>
                    Đã nạp {lastAnalysisBanner.meta.bookTitle} ({getEducationLevelLabel(lastAnalysisBanner.meta.educationLevel)})
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {lastAnalysisBanner.meta.topicCount} chủ đề · {lastAnalysisBanner.meta.lessonCount} bài học
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-emerald-200 text-emerald-700">
                    {lastAnalysisBanner.meta.bookSeries}
                  </span>
                </div>
                {lastAnalysisBanner.warning && (
                  <p className="text-[11px] text-amber-800 mt-0.5">{lastAnalysisBanner.warning}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {lastAnalysisBanner.firstLessonPage && lastAnalysisBanner.firstLessonPage !== currentPage && (
                <button
                  type="button"
                  onClick={() => handlePageChange(lastAnalysisBanner.firstLessonPage!, true)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer"
                >
                  Mở Bài 1 (Tr.{lastAnalysisBanner.firstLessonPage})
                </button>
              )}
              <button
                type="button"
                onClick={handleReanalyzeCurrentPdf}
                className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                title="Phân tích lại mục lục bằng AI"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Phân tích lại</span>
              </button>
              <button
                type="button"
                onClick={() => setLastAnalysisBanner(null)}
                className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-700 transition cursor-pointer"
                title="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Page Navigators & Compact Zoom Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 transition"
              title="Trang trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1 text-slate-700 font-semibold tabular-nums">
              <span>Trang</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={currentPage}
                onChange={(e) => handlePageChange(parseInt(e.target.value, 10) || 1)}
                className="w-12 text-center border border-slate-300 rounded-md py-0.5 px-1 font-bold text-blue-700"
              />
              <span>/ {totalPages}</span>
            </div>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 transition"
              title="Trang sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 1-Click Automatic Image Scanning & Batch Extraction Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isLoading || isScanningPage || isBatchScanning}
              onClick={() => handleAutoScanCurrentPage('ai')}
              className="h-[32px] px-3 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white text-[11.5px] font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer whitespace-nowrap"
              title="Tự động nhận diện và trích xuất toàn bộ hình minh họa động tác/trò chơi trên trang này không cần khoanh tay"
            >
              {isScanningPage ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <ScanSearch className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isScanningPage ? 'Đang tự tách...' : 'Tự tách ảnh trang này'}</span>
            </button>

            <button
              type="button"
              disabled={isLoading || isScanningPage}
              onClick={() => setAutoModalMode('batch')}
              className={`h-[32px] px-3 rounded-lg text-[11.5px] font-bold flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
                isBatchScanning
                  ? 'bg-amber-500 text-white border-amber-600 animate-pulse'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
              }`}
              title="Tự động quét nhiều trang liên tiếp cho cả bài học, cả chủ đề hoặc cả cuốn SGK"
            >
              {isBatchScanning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Zap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              )}
              <span>
                {isBatchScanning
                  ? `Đang quét ${batchPercent}% (${batchCandidates.length} ảnh)`
                  : batchCandidates.length > 0
                  ? `Duyệt ${batchCandidates.length} ảnh vừa quét`
                  : activeLessonFolder
                  ? `Quét tự động cả bài (Tr.${activeLessonFolder.startPage}–${activeLessonFolder.endPage})`
                  : 'Quét tự động nhiều trang'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleZoom(-0.15)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition text-slate-600"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-semibold text-slate-700 min-w-[42px] text-center text-xs tabular-nums">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              onClick={() => handleZoom(0.15)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition text-slate-600"
              title="Phóng to rõ nét"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setZoomScale(0.85);
                if (pdfDocRef.current) renderPdfPage(pdfDocRef.current, currentPage, 0.85);
                else renderFallbackPage(currentPage);
              }}
              className={`text-[11px] font-bold px-2 py-1 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                Math.round(zoomScale * 100) === 85
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              }`}
              title="Thu phóng 85%"
            >
              85%
            </button>
            <button
              onClick={() => {
                setZoomScale(1.15);
                if (pdfDocRef.current) renderPdfPage(pdfDocRef.current, currentPage, 1.15);
                else renderFallbackPage(currentPage);
              }}
              className={`text-[11px] font-bold px-2 py-1 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                Math.round(zoomScale * 100) === 115
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              }`}
              title="Thu phóng lớn rõ nét 115%"
            >
              115%
            </button>
            <button
              type="button"
              onClick={async () => {
                const containerW = viewportContainerRef.current?.clientWidth || 900;
                const availableW = Math.max(420, containerW - 40);
                let nextScale = 1.25;
                if (pdfDocRef.current) {
                  try {
                    const page = await pdfDocRef.current.getPage(currentPage);
                    const baseVp = page.getViewport({ scale: 1 });
                    if (baseVp.width > 0) {
                      nextScale = Math.min(2.2, Math.max(0.7, Math.round((availableW / baseVp.width) * 20) / 20));
                    }
                  } catch {
                    nextScale = 1.25;
                  }
                }
                setZoomScale(nextScale);
                if (pdfDocRef.current) renderPdfPage(pdfDocRef.current, currentPage, nextScale);
                else renderFallbackPage(currentPage);
              }}
              className="text-[11px] font-bold px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition whitespace-nowrap flex items-center gap-1 cursor-pointer"
              title="Tự động phóng to trang sách vừa khít chiều ngang màn hình"
            >
              <Maximize2 className="w-3 h-3 shrink-0" />
              <span>Vừa khung</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Full-Screen 3-Column Workspace: Compact Left Tree + Extra-Wide Center SGK Viewer + Compact Right Gallery */}
      <div className="flex flex-col lg:flex-row items-stretch gap-3.5 xl:gap-4">
        {/* 1. Left Column: Detailed 6-Branch Curriculum Tree Navigation (Full height matching Center SGK Column) */}
        <div className="w-full lg:w-[300px] xl:w-[335px] 2xl:w-[365px] shrink-0 lg:relative">
          <div className="h-[520px] lg:h-auto lg:absolute lg:inset-0 bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-col">
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100 shrink-0">
            <h3 className="font-bold text-xs text-slate-900 flex items-center gap-1.5 min-w-0">
              <FolderTree className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">Cây Thư Mục SGK · Khối {selectedGrade}</span>
              {selectedGrade >= 6 && (
                <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 shrink-0">
                  {getEducationLevelShortBadge(selectedGrade)}
                </span>
              )}
            </h3>
            <span className="text-[11px] font-semibold text-slate-500 tabular-nums whitespace-nowrap shrink-0">
              {filteredTree.length} bài · 6 phân mục/bài
            </span>
          </div>
          {activeImportedBook && (
            <div className="mb-2 px-2 py-1 rounded-lg bg-indigo-50/70 border border-indigo-100 text-[10.5px] text-indigo-900 flex items-center justify-between gap-2">
              <span className="truncate font-semibold">
                📘 {activeImportedBook.meta.bookTitle} · {activeImportedBook.meta.bookSeries}
              </span>
              <span className="text-[9.5px] font-bold text-indigo-600 whitespace-nowrap shrink-0">
                {activeImportedBook.meta.analyzedBy === 'gemini-ai' ? 'AI phân tích' : 'Mục lục'}
              </span>
            </div>
          )}
          <p className="text-[10.5px] text-slate-500 mb-2 flex items-center gap-1 leading-snug">
            <Edit3 className="w-3 h-3 text-blue-500 shrink-0" />
            <span>Bấm biểu tượng bút hoặc nháy đúp vào tên trò chơi / bài học để đổi tên thủ công khớp SGK.</span>
          </p>

          {/* Quick Topic Filter Buttons (Dynamic for Cấp 2 & Cấp 3 / Imported SGK) */}
          <div className="flex flex-wrap gap-1 pb-2 mb-2.5 border-b border-slate-100">
            {topicFilterTabs.map((tab) => (
              <button
                key={tab.id}
                title={tab.fullTitle}
                onClick={() => setSelectedTopicFilter(tab.id)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTopicFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-3 text-xs pr-1">
            {filteredTree.map((lesson) => {
              const isSelected = selectedFolderId === lesson.id;
              const totalLessonImgs = getFolderSubCount(lesson);
              const kdCount = getFolderSubCount(lesson, 'khoiDong');
              const tckdCount = getFolderSubCount(lesson, 'troChoiKhoiDong');
              const ktCount = getFolderSubCount(lesson, 'kyThuat');
              const ltCount = getFolderSubCount(lesson, 'luyenTap');
              const tcCount = getFolderSubCount(lesson, 'troChoi');
              const vdCount = getFolderSubCount(lesson, 'vanDung');
              const warmupGameTitle = lesson.subFolders.troChoiKhoiDong.items[0]?.gameName || 'Trò chơi khởi động';
              const practiceGameTitle = lesson.subFolders.troChoi.items[0]?.gameName || 'Trò chơi vận động';
              const hasCustomOverride = Boolean(treeOverridesMap[lesson.id] && Object.keys(treeOverridesMap[lesson.id]).length > 0);
              const isEditingLessonName =
                inlineTreeEdit?.lessonId === lesson.id && inlineTreeEdit.field === 'lessonName';
              const isEditingWarmup =
                inlineTreeEdit?.lessonId === lesson.id && inlineTreeEdit.field === 'warmupGame';
              const isEditingPractice =
                inlineTreeEdit?.lessonId === lesson.id && inlineTreeEdit.field === 'practiceGame';

              return (
                <div
                  key={lesson.id}
                  className={`border rounded-xl p-2.5 transition ${
                    isSelected ? 'bg-blue-50/60 border-blue-300 ring-1 ring-blue-200' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  {/* Topic + Grade + Page Range */}
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                    <span className="text-blue-800 truncate">{lesson.topicName}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasCustomOverride && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleResetLessonMeta(lesson.id);
                          }}
                          title="Khôi phục toàn bộ tên gốc của bài học này"
                          className="normal-case tracking-normal inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold transition"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Gốc</span>
                        </button>
                      )}
                      <span className="tabular-nums whitespace-nowrap text-slate-500">
                        Tr.{lesson.startPage}-{lesson.endPage} · {totalLessonImgs} ảnh
                      </span>
                    </div>
                  </div>

                  {/* Lesson Title (with inline rename) */}
                  {isEditingLessonName ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1 flex items-center gap-1 bg-white border border-blue-400 rounded-lg p-1 shadow-2xs"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={inlineTreeEdit.value}
                        onChange={(e) =>
                          setInlineTreeEdit((prev) => (prev ? { ...prev, value: e.target.value } : null))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCommitInlineTreeEdit();
                          if (e.key === 'Escape') setInlineTreeEdit(null);
                        }}
                        className="flex-1 min-w-0 text-xs font-semibold text-slate-900 px-1.5 py-0.5 focus:outline-none"
                        placeholder="Nhập tên bài học..."
                      />
                      <button
                        type="button"
                        onClick={handleCommitInlineTreeEdit}
                        title="Lưu tên bài học"
                        className="p-1 rounded bg-blue-600 hover:bg-blue-700 text-white shrink-0"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInlineTreeEdit(null)}
                        title="Hủy"
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => handleSelectLessonFolder(lesson, 'kyThuat', lesson.subFolders.kyThuat.items[0]?.page || lesson.startPage)}
                      onDoubleClick={(e) => handleStartInlineTreeEdit(e, lesson.id, 'lessonName', lesson.lessonName)}
                      className="group font-bold text-slate-900 text-xs mt-1 cursor-pointer hover:text-blue-700 leading-snug flex items-start justify-between gap-1.5"
                    >
                      <div className="flex items-start gap-1.5 min-w-0">
                        <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span>{lesson.lessonName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleStartInlineTreeEdit(e, lesson.id, 'lessonName', lesson.lessonName)}
                        title="Đổi tên bài học thủ công"
                        className="p-0.5 rounded text-slate-400 hover:text-blue-700 hover:bg-blue-100/80 opacity-70 group-hover:opacity-100 shrink-0 transition"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* 6 Authentic SGK Sub-folders */}
                  <div className="mt-2 pl-2.5 space-y-1 border-l border-slate-300 text-[11px]">
                    {/* 1. Khởi động chung */}
                    <div
                      onClick={() => handleSelectLessonFolder(lesson, 'khoiDong', lesson.subFolders.khoiDong.suggestedPage)}
                      className={`cursor-pointer py-1 px-2 rounded-md flex items-center justify-between gap-1.5 transition ${
                        isSelected && selectedSubCategory === 'khoiDong'
                          ? 'bg-sky-600 text-white font-semibold'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <Flame className="w-3 h-3 shrink-0" />
                        <span className="truncate">1. Khởi động chung</span>
                      </span>
                      <span className="text-[10px] tabular-nums whitespace-nowrap shrink-0 opacity-85">
                        P.{lesson.subFolders.khoiDong.suggestedPage} · {kdCount} ảnh
                      </span>
                    </div>

                    {/* 2. Trò chơi khởi động + Tên trò chơi (Inline Editable) */}
                    {isEditingWarmup ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-md bg-white border-2 border-amber-500 shadow-xs space-y-1.5"
                      >
                        <div className="text-[10px] font-bold text-amber-800 flex items-center gap-1">
                          <Gamepad2 className="w-3 h-3" />
                          <span>Sửa tên Trò chơi khởi động khớp SGK</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            autoFocus
                            value={inlineTreeEdit.value}
                            onChange={(e) =>
                              setInlineTreeEdit((prev) => (prev ? { ...prev, value: e.target.value } : null))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommitInlineTreeEdit();
                              if (e.key === 'Escape') setInlineTreeEdit(null);
                            }}
                            className="flex-1 min-w-0 px-2 py-1 border border-slate-300 rounded text-[11px] font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                            placeholder="Nhập tên trò chơi khởi động..."
                          />
                          <input
                            type="number"
                            min={1}
                            value={inlineTreeEdit.pageValue || ''}
                            onChange={(e) =>
                              setInlineTreeEdit((prev) => (prev ? { ...prev, pageValue: e.target.value } : null))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommitInlineTreeEdit();
                              if (e.key === 'Escape') setInlineTreeEdit(null);
                            }}
                            title="Trang SGK"
                            className="w-12 px-1.5 py-1 border border-slate-300 rounded text-[11px] text-center tabular-nums text-slate-900 focus:outline-none focus:border-amber-500"
                            placeholder="Tr."
                          />
                        </div>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setInlineTreeEdit(null)}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={handleCommitInlineTreeEdit}
                            className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Lưu tên
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => handleSelectLessonFolder(lesson, 'troChoiKhoiDong', lesson.subFolders.troChoiKhoiDong.suggestedPage, warmupGameTitle)}
                        onDoubleClick={(e) =>
                          handleStartInlineTreeEdit(e, lesson.id, 'warmupGame', warmupGameTitle, {
                            page: lesson.subFolders.troChoiKhoiDong.suggestedPage
                          })
                        }
                        className={`group cursor-pointer py-1 px-2 rounded-md flex items-center justify-between gap-1.5 transition ${
                          isSelected && selectedSubCategory === 'troChoiKhoiDong'
                            ? 'bg-amber-600 text-white font-semibold'
                            : 'text-amber-900 bg-amber-50/70 hover:bg-amber-100'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Gamepad2 className="w-3 h-3 shrink-0" />
                          <span className="truncate" title={`2. TC Khởi động: ${warmupGameTitle} (Nháy đúp hoặc bấm bút để đổi tên)`}>
                            2. TC Khởi động: <strong>{warmupGameTitle}</strong>
                          </span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] tabular-nums whitespace-nowrap opacity-85">
                            P.{lesson.subFolders.troChoiKhoiDong.suggestedPage} · {tckdCount} ảnh
                          </span>
                          <button
                            type="button"
                            onClick={(e) =>
                              handleStartInlineTreeEdit(e, lesson.id, 'warmupGame', warmupGameTitle, {
                                page: lesson.subFolders.troChoiKhoiDong.suggestedPage
                              })
                            }
                            title="Đổi tên Trò chơi khởi động khớp SGK"
                            className={`p-0.5 rounded transition ${
                              isSelected && selectedSubCategory === 'troChoiKhoiDong'
                                ? 'text-amber-100 hover:bg-amber-700 hover:text-white'
                                : 'text-amber-700 hover:bg-amber-200/80 hover:text-amber-950'
                            }`}
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 3. Kỹ thuật động tác */}
                    <div className="space-y-0.5">
                      <div
                        onClick={() => handleSelectLessonFolder(lesson, 'kyThuat', lesson.subFolders.kyThuat.items[0]?.page || lesson.startPage)}
                        className={`cursor-pointer py-1 px-2 rounded-md flex items-center justify-between gap-1.5 transition ${
                          isSelected && selectedSubCategory === 'kyThuat'
                            ? 'bg-blue-600 text-white font-semibold'
                            : 'text-blue-800 font-semibold hover:bg-blue-100/80'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Layers className="w-3 h-3 shrink-0" />
                          <span className="truncate">3. Kỹ thuật động tác ({lesson.subFolders.kyThuat.items.length})</span>
                        </span>
                        <span className="text-[10px] tabular-nums whitespace-nowrap shrink-0 opacity-85">
                          {ktCount} ảnh
                        </span>
                      </div>
                      {lesson.subFolders.kyThuat.items.map((it, idx) => {
                        const isEditingItem =
                          inlineTreeEdit?.lessonId === lesson.id &&
                          inlineTreeEdit.field === 'kyThuatItem' &&
                          inlineTreeEdit.itemIndex === idx;
                        if (isEditingItem) {
                          return (
                            <div
                              key={idx}
                              onClick={(e) => e.stopPropagation()}
                              className="pl-3 py-0.5 flex items-center gap-1"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={inlineTreeEdit.value}
                                onChange={(e) =>
                                  setInlineTreeEdit((prev) => (prev ? { ...prev, value: e.target.value } : null))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleCommitInlineTreeEdit();
                                  if (e.key === 'Escape') setInlineTreeEdit(null);
                                }}
                                className="flex-1 min-w-0 px-1.5 py-0.5 bg-white border border-blue-400 rounded text-[10.5px] text-slate-900 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={handleCommitInlineTreeEdit}
                                className="p-0.5 rounded bg-blue-600 text-white"
                                title="Lưu"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineTreeEdit(null)}
                                className="p-0.5 rounded bg-slate-200 text-slate-600"
                                title="Hủy"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={idx}
                            onClick={() => handleSelectLessonFolder(lesson, 'kyThuat', it.page, it.name)}
                            onDoubleClick={(e) =>
                              handleStartInlineTreeEdit(e, lesson.id, 'kyThuatItem', it.name, { itemIndex: idx })
                            }
                            className="group pl-4 py-0.5 text-[10.5px] text-slate-600 hover:text-blue-700 cursor-pointer flex items-center justify-between gap-1.5"
                          >
                            <span className="truncate">• {it.name}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[10px] text-slate-400 tabular-nums whitespace-nowrap">P.{it.page}</span>
                              <button
                                type="button"
                                onClick={(e) =>
                                  handleStartInlineTreeEdit(e, lesson.id, 'kyThuatItem', it.name, { itemIndex: idx })
                                }
                                title="Đổi tên mục kỹ thuật"
                                className="p-0.5 rounded text-slate-400 hover:text-blue-700 hover:bg-blue-100 opacity-0 group-hover:opacity-100 transition"
                              >
                                <Edit3 className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* 4. Luyện tập */}
                    <div className="space-y-0.5">
                      <div
                        onClick={() => handleSelectLessonFolder(lesson, 'luyenTap', lesson.subFolders.luyenTap.items[0]?.page || lesson.startPage + 1)}
                        className={`cursor-pointer py-1 px-2 rounded-md flex items-center justify-between gap-1.5 transition ${
                          isSelected && selectedSubCategory === 'luyenTap'
                            ? 'bg-indigo-600 text-white font-semibold'
                            : 'text-slate-700 hover:bg-slate-200/70'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Users className="w-3 h-3 shrink-0" />
                          <span className="truncate">4. Ảnh Luyện tập (Tổ/Cặp)</span>
                        </span>
                        <span className="text-[10px] tabular-nums whitespace-nowrap shrink-0 opacity-85">
                          P.{lesson.subFolders.luyenTap.items[0]?.page || lesson.startPage + 1} · {ltCount} ảnh
                        </span>
                      </div>
                    </div>

                    {/* 5. Trò chơi vận động + Tên trò chơi (Inline Editable) */}
                    {isEditingPractice ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-md bg-white border-2 border-purple-500 shadow-xs space-y-1.5"
                      >
                        <div className="text-[10px] font-bold text-purple-800 flex items-center gap-1">
                          <Target className="w-3 h-3" />
                          <span>Sửa tên Trò chơi vận động khớp SGK</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            autoFocus
                            value={inlineTreeEdit.value}
                            onChange={(e) =>
                              setInlineTreeEdit((prev) => (prev ? { ...prev, value: e.target.value } : null))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommitInlineTreeEdit();
                              if (e.key === 'Escape') setInlineTreeEdit(null);
                            }}
                            className="flex-1 min-w-0 px-2 py-1 border border-slate-300 rounded text-[11px] font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
                            placeholder="Nhập tên trò chơi vận động..."
                          />
                          <input
                            type="number"
                            min={1}
                            value={inlineTreeEdit.pageValue || ''}
                            onChange={(e) =>
                              setInlineTreeEdit((prev) => (prev ? { ...prev, pageValue: e.target.value } : null))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommitInlineTreeEdit();
                              if (e.key === 'Escape') setInlineTreeEdit(null);
                            }}
                            title="Trang SGK"
                            className="w-12 px-1.5 py-1 border border-slate-300 rounded text-[11px] text-center tabular-nums text-slate-900 focus:outline-none focus:border-purple-500"
                            placeholder="Tr."
                          />
                        </div>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setInlineTreeEdit(null)}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={handleCommitInlineTreeEdit}
                            className="px-2 py-0.5 rounded bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-bold flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Lưu tên
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => handleSelectLessonFolder(lesson, 'troChoi', lesson.subFolders.troChoi.suggestedPage, practiceGameTitle)}
                        onDoubleClick={(e) =>
                          handleStartInlineTreeEdit(e, lesson.id, 'practiceGame', practiceGameTitle, {
                            page: lesson.subFolders.troChoi.suggestedPage
                          })
                        }
                        className={`group cursor-pointer py-1 px-2 rounded-md flex items-center justify-between gap-1.5 transition ${
                          isSelected && selectedSubCategory === 'troChoi'
                            ? 'bg-purple-600 text-white font-semibold'
                            : 'text-purple-900 bg-purple-50/70 hover:bg-purple-100'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Target className="w-3 h-3 shrink-0" />
                          <span className="truncate" title={`5. TC Vận động: ${practiceGameTitle} (Nháy đúp hoặc bấm bút để đổi tên)`}>
                            5. TC Vận động: <strong>{practiceGameTitle}</strong>
                          </span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] tabular-nums whitespace-nowrap opacity-85">
                            P.{lesson.subFolders.troChoi.suggestedPage} · {tcCount} ảnh
                          </span>
                          <button
                            type="button"
                            onClick={(e) =>
                              handleStartInlineTreeEdit(e, lesson.id, 'practiceGame', practiceGameTitle, {
                                page: lesson.subFolders.troChoi.suggestedPage
                              })
                            }
                            title="Đổi tên Trò chơi vận động khớp SGK"
                            className={`p-0.5 rounded transition ${
                              isSelected && selectedSubCategory === 'troChoi'
                                ? 'text-purple-100 hover:bg-purple-700 hover:text-white'
                                : 'text-purple-700 hover:bg-purple-200/80 hover:text-purple-950'
                            }`}
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 6. Hình ảnh & Câu hỏi Vận dụng */}
                    <div
                      onClick={() => handleSelectLessonFolder(lesson, 'vanDung', lesson.subFolders.vanDung.suggestedPage)}
                      className={`cursor-pointer py-1 px-2 rounded-md transition space-y-0.5 ${
                        isSelected && selectedSubCategory === 'vanDung'
                          ? 'bg-emerald-600 text-white'
                          : 'text-emerald-950 bg-emerald-50/60 hover:bg-emerald-100/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 font-semibold">
                        <span className="flex items-center gap-1.5 truncate">
                          <HelpCircle className="w-3 h-3 shrink-0" />
                          <span className="truncate">6. Vận dụng (Ảnh &amp; Câu hỏi SGK)</span>
                        </span>
                        <span className="text-[10px] tabular-nums whitespace-nowrap shrink-0 opacity-85">
                          P.{lesson.subFolders.vanDung.suggestedPage} · {vdCount} ảnh
                        </span>
                      </div>
                      <p className={`text-[10px] pl-4 line-clamp-2 leading-tight ${
                        isSelected && selectedSubCategory === 'vanDung' ? 'text-emerald-50' : 'text-slate-600'
                      }`}>
                        Câu hỏi vận dụng sách giáo khoa (Kèm ảnh SGK)
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </div>

        {/* 2. Center Column: Largest Viewport for Reading & Cropping SGK Pages */}
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          {/* Structured Lesson Metadata & Target Category Lock Bar */}
          {activeLessonFolder && (
            <div className="bg-white rounded-2xl border border-slate-200 p-2.5 sm:p-3 shadow-xs space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    Khối {selectedGrade} · Trang hiện hành {currentPage}/{totalPages} · Khoảng trang bài Tr.{activeLessonFolder.startPage}-{activeLessonFolder.endPage}
                  </div>
                  <div className="font-bold text-slate-900 truncate mt-0.5">
                    {activeLessonFolder.lessonName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingLessonMeta((v) => !v)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isEditingLessonMeta ? 'Đóng chỉnh sửa' : 'Chỉnh sửa mục bài'}</span>
                </button>
              </div>

              {/* Quick Subfolder Target Lock Selector (Single Row on Wide Desktops) */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-600">
                  Mục tiêu phân loại khi cắt ảnh trang {currentPage}:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-1">
                  {(['khoiDong', 'troChoiKhoiDong', 'kyThuat', 'luyenTap', 'troChoi', 'vanDung'] as SubFolderType[]).map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => {
                        subFolderLockRef.current = { page: currentPage, folder: sub };
                        setSelectedSubCategory(sub);
                      }}
                      className={`px-2 py-1 rounded-md text-[10.5px] font-semibold border text-left truncate transition cursor-pointer ${
                        selectedSubCategory === sub
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {SUBFOLDER_LABELS[sub]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Explicit Readout or Inline Editor for Games & Application Question */}
              {!isEditingLessonMeta ? (
                <div className="grid grid-cols-1 gap-1.5 pt-1 text-[11px] text-slate-700 bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-amber-800 whitespace-nowrap shrink-0">Trò chơi Khởi động:</span>
                    <span className="font-medium text-right truncate">
                      {activeLessonFolder.subFolders.troChoiKhoiDong.items[0]?.gameName} (P.{activeLessonFolder.subFolders.troChoiKhoiDong.suggestedPage})
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-purple-800 whitespace-nowrap shrink-0">Trò chơi Vận động:</span>
                    <span className="font-medium text-right truncate">
                      {activeLessonFolder.subFolders.troChoi.items[0]?.gameName} (P.{activeLessonFolder.subFolders.troChoi.suggestedPage})
                    </span>
                  </div>
                  <div className="pt-1 border-t border-slate-200/80">
                    <span className="font-semibold text-emerald-800">Mục 4.2 Vận dụng: </span>
                    <span className="text-slate-700">Câu hỏi vận dụng sách giáo khoa (Đính kèm hình ảnh trang {activeLessonFolder.subFolders.vanDung.suggestedPage} SGK)</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 pt-1 bg-slate-50 rounded-xl p-2.5 border border-blue-200 text-[11px]">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-0.5">Tên Trò chơi Khởi động</label>
                      <input
                        type="text"
                        value={editWarmupGame}
                        onChange={(e) => setEditWarmupGame(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-0.5">Tên Trò chơi Vận động</label>
                      <input
                        type="text"
                        value={editPracticeGame}
                        onChange={(e) => setEditPracticeGame(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-2 text-[11px] text-emerald-900">
                    Mục 4.2 trong giáo án các khối được chuẩn hóa ghi <strong>"Câu hỏi vận dụng sách giáo khoa."</strong> kèm hình ảnh cắt từ trang SGK (bỏ gợi ý trả lời giải phẫu và dặn dò về nhà).
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleResetLessonMeta()}
                      className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Khôi phục gốc
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveLessonMeta}
                      className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-1"
                    >
                      <Save className="w-3 h-3" /> Lưu mục SGK
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Precision Crop Live Confirmation Bar (appears when a frame is drawn on the PDF) */}
          {cropRect && cropRect.w >= 16 && cropRect.h >= 16 && (
            <div className="bg-blue-950 text-white px-3.5 py-2.5 rounded-xl border border-blue-700 flex flex-wrap items-center justify-between gap-2 shadow-md text-xs">
              <div className="flex items-center gap-2">
                <Move className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="font-semibold">
                  Vùng khoanh: <strong className="tabular-nums text-sky-300">{Math.round(cropRect.w)} × {Math.round(cropRect.h)} px</strong>
                </span>
                <span className="text-[11px] text-slate-300 hidden sm:inline">
                  (Kéo 8 góc/cạnh để căn chuẩn · Phím mũi tên dịch 2px)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-sky-100 cursor-pointer select-none bg-white/10 px-2 py-1 rounded-lg">
                  <input
                    type="checkbox"
                    checked={autoTrimMargins}
                    onChange={(e) => setAutoTrimMargins(e.target.checked)}
                    className="rounded border-slate-400 text-sky-500"
                  />
                  <span>Tự ôm sát viền trắng</span>
                </label>
                <button
                  type="button"
                  onClick={() => setCropRect(null)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold transition"
                >
                  Hủy (Esc)
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPrecisionCrop}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold flex items-center gap-1.5 shadow-sm transition"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Cắt Chuẩn Vùng Khoanh (Enter)</span>
                </button>
              </div>
            </div>
          )}

          {/* PDF Canvas Viewport (Expanded Full-Height & Full-Width Center Stage) */}
          <div
            ref={viewportContainerRef}
            className="flex-1 bg-slate-900 rounded-2xl border border-slate-700 relative overflow-auto custom-scrollbar flex items-start justify-center p-3 sm:p-4 min-h-[600px] lg:min-h-[680px] lg:max-h-[calc(100vh-230px)]"
          >
            {/* Instruction Tooltip Overlay */}
            <div className="absolute top-3 left-3 z-20 bg-slate-800/95 text-white px-3 py-1.5 rounded-lg border border-slate-700 text-[11px] flex items-center gap-2 shadow-md">
              <Scissors className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>
                {cropRect
                  ? 'Kéo 8 nút góc/cạnh để chỉnh chính xác từng pixel rồi bấm "Cắt Chuẩn" (Enter)'
                  : autoSaveOnCrop
                  ? `Tự lưu & ghim khóa vào: Khối ${selectedGrade} · ${SUBFOLDER_LABELS[selectedSubCategory]}`
                  : `Khoanh khung chọn hình → căn chỉnh 8 góc → lưu vào: Khối ${selectedGrade} · ${SUBFOLDER_LABELS[selectedSubCategory]}`}
              </span>
            </div>

            {/* Loading Indicator */}
            {isLoading && (
              <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center z-30 text-white">
                <div className="w-10 h-10 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
                <p className="mt-3 text-xs font-semibold text-slate-200">{loadingText}</p>
              </div>
            )}

            {/* Re-attach Local PDF prompt for previously imported Cấp 2–3 trees */}
            {!isLoading && selectedGrade >= 6 && !pdfDocRef.current && activeImportedBook && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-indigo-950/95 text-white px-4 py-2.5 rounded-xl border border-indigo-400/50 shadow-xl flex flex-wrap items-center gap-3 text-xs max-w-[92%]">
                <span className="font-medium">
                  Cây thư mục <strong>{activeImportedBook.meta.bookTitle}</strong> đã lưu sẵn. Mở lại tệp PDF để xem &amp; cắt hình trên trang sách:
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Mở tệp PDF SGK Khối {selectedGrade}</span>
                </button>
              </div>
            )}

            {/* Canvas Stacking Wrapper */}
            <div className="relative shadow-2xl rounded-lg bg-white overflow-hidden my-auto pt-0">
              <canvas ref={pdfCanvasRef} className="block" />
              <canvas
                ref={drawCanvasRef}
                style={{ cursor: cropCursor }}
                className="absolute top-0 left-0"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
              />
            </div>
          </div>
        </div>

        {/* 3. Right Column: Compact Live Extracted Gallery for this Session (Full height matching Center SGK Column) */}
        <div className="w-full lg:w-[250px] xl:w-[285px] 2xl:w-[310px] shrink-0 lg:relative">
          <div className="h-[420px] lg:h-auto lg:absolute lg:inset-0 bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-col">
            <div className="flex justify-between items-center pb-2.5 mb-2.5 border-b border-slate-100 shrink-0">
              <h3 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Ảnh Bóc Tách Tức Thì</span>
              </h3>
              <button
                onClick={onNavigateToGallery}
                className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
              >
                <span>Vào Thư Viện</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2.5 pr-1">
            {recentExtracted.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-xs space-y-2">
                <ImageIcon className="w-8 h-8 mx-auto text-slate-300 stroke-1" />
                <p className="font-semibold text-slate-600">Chưa có ảnh nào được cắt</p>
                <p className="text-[11px] text-slate-400 px-4">
                  Bấm <strong>Tự tách ảnh trang này</strong> / <strong>Quét tự động cả bài</strong> để trích xuất tự động, hoặc dùng chuột kéo chọn vùng động tác.
                </p>
              </div>
            ) : (
              recentExtracted.map((img) => {
                const prov = resolveImageUsageProvenance(img);
                return (
                <div
                  key={img.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2 hover:border-blue-300 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative group/imgtip shrink-0">
                      <img
                        src={img.imgUrl}
                        alt={img.title}
                        className="w-16 h-16 object-contain rounded-lg border bg-white shadow-2xs"
                      />
                      <ImageProvenanceTooltip image={img} position="bottom" />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="font-bold text-slate-800 truncate">{img.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{img.caption}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
                        <span className="text-blue-700 bg-blue-50 font-bold px-1.5 py-0.5 rounded tabular-nums">
                          Khối {img.grade} · Trang {img.page}
                        </span>
                        <span className="text-emerald-700 bg-emerald-50 font-bold px-1.5 py-0.5 rounded">
                          {img.category === 'dong_tac'
                            ? 'Động tác'
                            : img.category === 'tap_luyen'
                            ? 'Luyện tập'
                            : img.category === 'khoi_dong'
                            ? 'Khởi động'
                            : img.category === 'tro_choi_khoi_dong'
                            ? 'TC Khởi động'
                            : img.category === 'tro_choi'
                            ? 'TC Vận động'
                            : 'Vận dụng'}
                        </span>
                        <span className="text-sky-700 bg-sky-50 font-semibold px-1.5 py-0.5 rounded tabular-nums">
                          {prov.weekLabel} · Mục {prov.slotCode}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 pt-1.5 border-t border-slate-200/60 text-[10px]">
                    <button
                      disabled={generating3dScanId === img.id}
                      onClick={() => handleGenerate3dFromScan(img)}
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold py-1 px-1.5 rounded-lg flex items-center justify-center gap-1 shadow-2xs transition shrink-0"
                      title="Tạo nhân vật hoạt hình 3D Pixar, nền trong suốt, không có chữ kèm theo"
                    >
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      <span>{generating3dScanId === img.id ? '3D...' : 'Tạo 3D'}</span>
                    </button>

                    {onAnalyzeVision && (
                      <button
                        onClick={() => onAnalyzeVision(img)}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1 px-1.5 rounded-lg flex items-center justify-center gap-1 shadow-2xs transition"
                        title="Dùng Gemini Vision đọc động tác và tự động điền vào giáo án"
                      >
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        <span>AI Đọc & Điền</span>
                      </button>
                    )}
                    {onOpenSmartClean && (
                      <button
                        onClick={() => onOpenSmartClean(img)}
                        className="bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold py-1 px-2 rounded-lg transition"
                        title="Tẩy sạch chữ thừa và icon hoạt hình"
                      >
                        <Eraser className="w-3 h-3 inline mr-0.5 text-purple-600" />
                        Tẩy
                      </button>
                    )}
                  </div>
                </div>
                );
              })
            )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Xác Nhận Lưu Vùng Ảnh Vừa Quét (Ngăn chặn làm đầy thư viện bừa bãi) */}
      {pendingCrop && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crop className="w-5 h-5 text-blue-200" />
                <h3 className="font-bold text-sm">Xác Nhận Lưu Vùng Ảnh Vừa Quét</h3>
              </div>
              <button
                onClick={handleCancelPendingCrop}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Preview image */}
              <div className="flex items-center justify-center p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-56 overflow-hidden">
                <img
                  src={pendingCrop.imgUrl}
                  alt={pendingCrop.title}
                  className="max-h-48 object-contain rounded shadow-xs"
                />
              </div>

              {/* Title Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tên Động tác / Hình ảnh:
                </label>
                <input
                  type="text"
                  value={pendingCropTitle}
                  onChange={(e) => setPendingCropTitle(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:outline-none focus:border-blue-500"
                  placeholder="Nhập tên động tác (VD: Động tác Vươn thở nhịp 1)..."
                />
              </div>

              {/* Grade and Folder Selection */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Khối Lớp:</label>
                  <select
                    value={pendingCropGrade}
                    onChange={(e) => setPendingCropGrade(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-1.5 text-slate-800 font-medium focus:outline-none focus:border-blue-500"
                  >
                    <optgroup label="Tiểu học (Cấp 1)">
                      <option value="1">Khối Lớp 1</option>
                      <option value="2">Khối Lớp 2</option>
                      <option value="3">Khối Lớp 3</option>
                      <option value="4">Khối Lớp 4</option>
                      <option value="5">Khối Lớp 5</option>
                    </optgroup>
                    <optgroup label="THCS (Cấp 2)">
                      <option value="6">Khối Lớp 6 (THCS)</option>
                      <option value="7">Khối Lớp 7 (THCS)</option>
                      <option value="8">Khối Lớp 8 (THCS)</option>
                      <option value="9">Khối Lớp 9 (THCS)</option>
                    </optgroup>
                    <optgroup label="THPT (Cấp 3)">
                      <option value="10">Khối Lớp 10 (THPT)</option>
                      <option value="11">Khối Lớp 11 (THPT)</option>
                      <option value="12">Khối Lớp 12 (THPT)</option>
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Thư Mục Mục Tiêu (Tự Động Phân Loại):</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPendingCropFolder('kyThuat')}
                      className={`px-2 py-1.5 rounded-lg text-left font-semibold border transition text-[11px] flex items-center gap-1 ${
                        pendingCropFolder === 'kyThuat'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      🏃 Động Tác Mới
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingCropFolder('luyenTap')}
                      className={`px-2 py-1.5 rounded-lg text-left font-semibold border transition text-[11px] flex items-center gap-1 ${
                        pendingCropFolder === 'luyenTap'
                          ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      👥 Luyện Tập
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingCropFolder('troChoi')}
                      className={`px-2 py-1.5 rounded-lg text-left font-semibold border transition text-[11px] flex items-center gap-1 ${
                        pendingCropFolder === 'troChoi'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      🎯 Trò Chơi Vận Động
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingCropFolder('troChoiKhoiDong')}
                      className={`px-2 py-1.5 rounded-lg text-left font-semibold border transition text-[11px] flex items-center gap-1 ${
                        pendingCropFolder === 'troChoiKhoiDong'
                          ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      🎮 Trò Chơi K.Động
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingCropFolder('khoiDong')}
                      className={`px-2 py-1.5 rounded-lg text-left font-semibold border transition text-[11px] flex items-center gap-1 ${
                        pendingCropFolder === 'khoiDong'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      ⚡ Khởi Động Chung
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingCropFolder('vanDung')}
                      className={`px-2 py-1.5 rounded-lg text-left font-semibold border transition text-[11px] flex items-center gap-1 col-span-2 ${
                        pendingCropFolder === 'vanDung'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      🌱 Vận Dụng & Hồi Tĩnh
                    </button>
                  </div>
                </div>
              </div>

              {/* Direct Lesson + Keyword Binding for 100% Automatic Insertion */}
              <div className="space-y-2.5 bg-indigo-50/70 p-3 rounded-xl border border-indigo-200 text-xs">
                <div>
                  <label className="block font-bold text-indigo-950 mb-1">
                    Bài Học SGK Khớp Tự Động (Khối {pendingCropGrade}):
                  </label>
                  <select
                    value={pendingCropLessonId}
                    onChange={(e) => setPendingCropLessonId(e.target.value)}
                    className="w-full bg-white border border-indigo-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Tự động khớp theo từ khóa / trang --</option>
                    {effectiveTree
                      .filter((f) => String(f.grade) === String(pendingCropGrade))
                      .map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.lessonName} (Tr.{f.startPage}–{f.endPage})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-indigo-950 mb-1 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Từ khóa khớp nội dung động tác / vận dụng:</span>
                  </label>
                  <input
                    type="text"
                    value={pendingCropKeywords}
                    onChange={(e) => setPendingCropKeywords(e.target.value)}
                    className="w-full bg-white border border-indigo-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    placeholder="VD: vận dụng đầu cổ, đầu cổ, động tác cúi đầu..."
                  />
                </div>

                <label className="flex items-start gap-2 cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={pinToBindingRegistry}
                    onChange={(e) => setPinToBindingRegistry(e.target.checked)}
                    className="mt-0.5 rounded border-indigo-400 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-[11px] text-indigo-900 leading-snug">
                    <strong>Ghim khóa chèn tự động 100%:</strong> Tự động chèn đúng ảnh này vào mục đã chọn mỗi khi tạo/xuất Word &amp; PDF (không phải chọn hay sửa lại).
                  </span>
                </label>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCancelPendingCrop}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition"
                >
                  ❌ Huỷ Bỏ
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPendingCrop}
                  className="px-3.5 py-2 text-xs font-bold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded-xl transition flex items-center gap-1.5"
                  title="Tải ảnh PNG vừa cắt trực tiếp về máy tính"
                >
                  <Download className="w-4 h-4 text-emerald-700" />
                  <span>💾 Tải Về Máy (PNG)</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleGenerate3dFromPendingCrop}
                  disabled={generating3dScanId === 'pending_crop'}
                  className="px-3.5 py-2 text-xs font-bold text-purple-700 bg-purple-100 hover:bg-purple-200 rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
                  title="Tạo nhân vật chuẩn SGK với nền trong suốt không chữ"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>{generating3dScanId === 'pending_crop' ? 'Đang tạo...' : '🎨 Tái Tạo Ảnh SGK Trong Suốt'}</span>
                </button>

                <button
                  onClick={handleConfirmSavePendingCrop}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{pinToBindingRegistry ? '📌 Lưu & Ghim Khóa Tự Động' : '💾 Lưu Vào Thư Viện'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quản Lý Khớp Ảnh – Động Tác – Sơ Đồ Đội Hình */}
      <AssetBindingManagerModal
        isOpen={isBindingManagerOpen}
        onClose={() => setIsBindingManagerOpen(false)}
        images={images}
        initialGrade={selectedGrade <= 5 ? (selectedGrade as GradeLevel) : (initialGrade || 1)}
        showToast={(msg) => showToast?.(msg)}
      />

      {/* Trình Quét & Trích Xuất Hình Ảnh SGK Tự Động (1 Trang & Hàng Loạt — Có Duyệt, Xóa, Sửa & Chọn Ảnh Tốt Nhất) */}
      <SgkAutoExtractModal
        mode={autoModalMode}
        onClose={() => {
          setAutoModalMode('closed');
          if (autoModalMode === 'review') {
            drawAutoDetectedOverlay([]);
          }
        }}
        grade={selectedGrade}
        currentPage={currentPage}
        totalPages={totalPages}
        activeLesson={activeLessonFolder}
        gradeLessons={effectiveTree.filter((f) => f.grade === selectedGrade)}
        topicRange={activeTopicRange}
        isScanningPage={isScanningPage}
        pageCandidates={pageCandidates}
        pageScanEngine={pageScanEngine}
        pageScanWarning={pageScanWarning}
        onUpdateCandidate={handleUpdateCandidate}
        onDeleteCandidate={handleDeleteCandidate}
        onToggleAllCandidates={handleToggleAllCandidates}
        onRescanCurrentPage={(engine) => handleAutoScanCurrentPage(engine)}
        onSaveReviewedCandidates={handleSaveReviewedCandidates}
        isBatchScanning={isBatchScanning}
        batchPercent={batchPercent}
        batchStatus={batchStatus}
        batchCandidates={batchCandidates}
        batchSavedCount={batchSavedCount}
        onStartBatchScan={handleStartBatchScan}
        onStopBatchScan={handleStopBatchScan}
        onUpdateBatchCandidate={handleUpdateBatchCandidate}
        onDeleteBatchCandidate={handleDeleteBatchCandidate}
        onDeleteUnselectedBatchCandidates={handleDeleteUnselectedBatchCandidates}
        onToggleAllBatchCandidates={handleToggleAllBatchCandidates}
        onCommitBatchCandidates={handleCommitBatchCandidates}
        onNavigateToGallery={onNavigateToGallery}
      />
    </div>
  );
};
