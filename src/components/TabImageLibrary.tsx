import React, { useState, useMemo, useEffect, useRef, useDeferredValue, useCallback } from 'react';
import {
  Download,
  FileJson,
  Crop,
  Scissors,
  Sparkles,
  Search,
  PlusCircle,
  Trash2,
  Upload,
  CheckSquare,
  Square,
  Layers,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  FolderTree,
  Folder,
  FolderOpen,
  Filter,
  CheckCheck,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  BookOpen,
  Tag,
  Move,
  X,
  Edit3,
  Compass,
  Lock,
  Check,
  RotateCcw,
  Cloud,
  RefreshCw,
  Pin,
  Wrench
} from 'lucide-react';
import { FloatingToolsDrawer, useFloatingToolsOpenState } from './FloatingToolsDrawer';
import { GradeLevel, SgkImageItem, ImageCategory, SubFolderType } from '../types/gdtc';
import { downloadZipOfImages, downloadJsonFile } from '../utils/exportUtils';
import { removeBackgroundCanvas, autoCropCanvas, enhanceContrastCanvas } from '../utils/imageProcessing';
import { isCalisthenicsMovementLesson, isNonCalisthenicsCoordinationText, normalizeViSearch } from '../utils/keywordImageMatcher';
import { Database, Wand2, Eraser } from 'lucide-react';
import {
  SgkLessonFolder,
  getEffectiveSgkCurriculumTree,
  getSgkTreeOverrides,
  saveSgkTreeLessonOverride,
  resetSgkTreeLessonOverride,
  doesImageBelongToSgkLesson,
  findSgkLessonByPage,
  SGK_TREE_OVERRIDES_EVENT,
  getAvailableSgkGrades,
  getImportedSgkBooks
} from '../data/sgkCurriculumTree';
import { getEducationLevelShortBadge } from '../utils/sgkStructureParser';
import { deleteImageDB, saveImagesDB } from '../utils/db';
import { BatchImageUploadModal } from './BatchImageUploadModal';
import { EditImageModal } from './EditImageModal';
import { AssetBindingManagerModal } from './AssetBindingManagerModal';
import { HdDownloadLockedModal } from './HdDownloadLockedModal';
import {
  downloadHighQualityImage,
  downloadStandardLessonImage,
} from '../utils/hocLieuImageDownload';
import { applySmartPlanImageWatermark } from '../utils/smartPlanWatermark';
import { ImageProvenanceTooltip } from './ImageProvenanceTooltip';
import { resolveImageUsageProvenance } from '../utils/imageProvenance';
import { FormationStudioModal } from './FormationStudioModal';
import {
  saveCustomFormationToStorage,
  getSavedCustomFormationsAsync,
  standardFormationDiagrams,
  getGradeFormationStyles,
  mergeCustomFormationsIntoStorage,
  saveGradeFormationStyles
} from '../data/formationDiagrams';
import { getAssetBindingRegistry, mergeAssetBindingRegistry } from '../utils/assetBindingRegistry';
import { sortLibraryImages, LibrarySortMode } from '../utils/libraryImageOrder';
import type { RepoSyncState } from '../services/sharedLibrarySyncService';

interface TabImageLibraryProps {
  images: SgkImageItem[];
  setImages: React.Dispatch<React.SetStateAction<SgkImageItem[]>>;
  onOpenSelectCellModal: (img: SgkImageItem) => void;
  onOpenAiRecreate?: (img: SgkImageItem) => void;
  onAnalyzeVision?: (img: SgkImageItem) => void;
  onOpenSmartClean?: (img: SgkImageItem) => void;
  onOpenCloudSync?: () => void;
  cloudSyncConnected?: boolean;
  cloudSyncing?: boolean;
  isAdminOwner?: boolean;
  repoSyncState?: RepoSyncState;
  onPublishLibraryToRepo?: () => void;
  isGuest?: boolean;
  canDownloadHighQuality?: boolean;
  onOpenContactUpgrade?: () => void;
  onRequireAuth?: (feature: string) => void;
  showToast: (msg: string) => void;
  focusedGrade?: GradeLevel;
  singleGradeFocus?: boolean;
}

interface ImageLibraryCardProps {
  img: SgkImageItem;
  visibleIdx: number;
  isSelected: boolean;
  canReorder: boolean;
  totalFiltered: number;
  badge: { label: string; color: string };
  isGuest: boolean;
  canDownloadHighQuality: boolean;
  onToggleSelect: (id: string, checked: boolean) => void;
  onReorder: (visibleIdx: number, direction: 'prev' | 'next') => void;
  onDelete: (id: string) => void;
  onEdit: (img: SgkImageItem) => void;
  onUpdateMeta: (id: string, updates: Partial<SgkImageItem>) => void;
  onOpenImageToImage: (img: SgkImageItem) => void;
  onOpenSmartClean?: (img: SgkImageItem) => void;
  onDownloadPng: (img: SgkImageItem) => void;
  onDownloadHighQuality: (img: SgkImageItem) => void;
  onAnalyzeVision?: (img: SgkImageItem) => void;
  onOpenStudio: (img: SgkImageItem) => void;
  onOpenSelectCell: (img: SgkImageItem) => void;
  onRequireAuth?: (feature: string) => void;
}

const ImageLibraryCard = React.memo<ImageLibraryCardProps>(({
  img,
  visibleIdx,
  isSelected,
  canReorder,
  totalFiltered,
  badge,
  isGuest,
  canDownloadHighQuality,
  onToggleSelect,
  onReorder,
  onDelete,
  onEdit,
  onUpdateMeta,
  onOpenImageToImage,
  onOpenSmartClean,
  onDownloadPng,
  onDownloadHighQuality,
  onAnalyzeVision,
  onOpenStudio,
  onOpenSelectCell,
  onRequireAuth,
}) => {
  const prov = useMemo(() => resolveImageUsageProvenance(img), [
    img.id,
    img.title,
    img.grade,
    img.page,
    img.lessonId,
    img.lessonTitle,
    img.topicId,
    img.folder,
    img.category,
  ]);

  return (
    <div
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 460px' }}
      className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between md:hover:shadow-md relative ${
        isSelected ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => onToggleSelect(img.id, e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            />
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded tabular-nums">
              #{visibleIdx + 1}
            </span>
            <span className="text-[10px] font-bold text-blue-900 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded tabular-nums">
              Khối Lớp {img.grade}
            </span>
            {img.page ? (
              <span className="text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded tabular-nums">
                Tr.{img.page}
              </span>
            ) : null}
          </label>

          <div className="flex items-center gap-1">
            {canReorder && totalFiltered > 1 && (
              <div className="flex items-center bg-slate-100 rounded border border-slate-200 p-0.5">
                <button
                  type="button"
                  disabled={visibleIdx === 0}
                  onClick={() => onReorder(visibleIdx, 'prev')}
                  className="p-0.5 rounded hover:bg-white disabled:opacity-30 text-slate-600"
                  title="Đưa ảnh lên trước (ưu tiên chèn trước)"
                >
                  <ArrowLeft className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={visibleIdx === totalFiltered - 1}
                  onClick={() => onReorder(visibleIdx, 'next')}
                  className="p-0.5 rounded hover:bg-white disabled:opacity-30 text-slate-600"
                  title="Đưa ảnh xuống sau"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
            <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded border ${badge.color}`}>
              {badge.label}
            </span>
          </div>
        </div>

        <div className="relative group group/imgtip">
          <div className="rounded-xl overflow-hidden bg-slate-50 border border-slate-100 h-44 flex items-center justify-center p-2">
            {img.imgUrl ? (
              <img
                src={img.imgUrl}
                alt={img.title}
                loading="lazy"
                decoding="async"
                className="max-h-full max-w-full object-contain rounded"
              />
            ) : (
              <span className="text-[11px] text-slate-400">Chưa có ảnh</span>
            )}
            <button
              type="button"
              onClick={() => onDelete(img.id)}
              className="absolute top-2 right-2 bg-red-600 text-white p-1.5 rounded-lg md:opacity-0 md:group-hover:opacity-100 transition shadow-xs z-10"
              title="Xóa ảnh khỏi thư viện"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="hidden md:block">
            <ImageProvenanceTooltip image={img} position="bottom" />
          </div>
        </div>

        <div>
          <div className="flex items-start justify-between gap-1">
            <h4 className="font-bold text-slate-900 text-xs leading-snug line-clamp-2">
              {img.title}
            </h4>
            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Chỉnh sửa thông tin hình ảnh');
                  return;
                }
                onEdit(img);
              }}
              className="p-1 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded transition shrink-0"
              title="Sửa chữa thủ công thông tin hình ảnh này"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-600" />
            </button>
          </div>
          <p className="text-[10px] font-semibold text-emerald-700 mt-1 tabular-nums truncate">
            {prov.weekLabel} · Chèn Mục {prov.slotCode}
          </p>
          {img.lessonTitle && (
            <p className="text-[10px] font-semibold text-blue-700 mt-0.5 line-clamp-1">
              {img.lessonTitle}
            </p>
          )}
          <p className="text-slate-500 text-[10.5px] leading-relaxed mt-1 line-clamp-2">
            {img.caption}
          </p>
        </div>
      </div>

      <div className="space-y-2 pt-2.5 mt-2.5 border-t border-slate-100 text-xs">
        <div className="grid grid-cols-2 gap-2 text-[10.5px]">
          <div>
            <label className="text-[9.5px] text-slate-400 font-semibold block mb-0.5">Khối lớp:</label>
            <select
              value={img.grade}
              onChange={(e) => onUpdateMeta(img.id, { grade: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded p-1 text-slate-800 font-semibold focus:outline-none"
            >
              <optgroup label="Tiểu học (Cấp 1)">
                <option value="1">Khối 1</option>
                <option value="2">Khối 2</option>
                <option value="3">Khối 3</option>
                <option value="4">Khối 4</option>
                <option value="5">Khối 5</option>
              </optgroup>
              <optgroup label="THCS (Cấp 2)">
                <option value="6">Khối 6 (THCS)</option>
                <option value="7">Khối 7 (THCS)</option>
                <option value="8">Khối 8 (THCS)</option>
                <option value="9">Khối 9 (THCS)</option>
              </optgroup>
              <optgroup label="THPT (Cấp 3)">
                <option value="10">Khối 10 (THPT)</option>
                <option value="11">Khối 11 (THPT)</option>
                <option value="12">Khối 12 (THPT)</option>
              </optgroup>
            </select>
          </div>

          <div>
            <label className="text-[9.5px] text-slate-400 font-semibold block mb-0.5">Thư mục con:</label>
            <select
              value={img.folder || 'kyThuat'}
              onChange={(e) => {
                const f = e.target.value as SubFolderType;
                let c: ImageCategory = 'dong_tac';
                if (f === 'luyenTap') c = 'tap_luyen';
                else if (f === 'vanDung') c = 'van_dung';
                else if (f === 'troChoiKhoiDong') c = 'tro_choi_khoi_dong';
                else if (f === 'troChoi') c = 'tro_choi';
                else if (f === 'khoiDong') c = 'khoi_dong';
                onUpdateMeta(img.id, { folder: f, category: c });
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded p-1 text-slate-800 font-semibold focus:outline-none"
            >
              <option value="kyThuat">Động tác kỹ thuật</option>
              <option value="luyenTap">Luyện tập</option>
              <option value="vanDung">Vận dụng</option>
              <option value="troChoiKhoiDong">Trò chơi khởi động</option>
              <option value="troChoi">Trò chơi vận động</option>
              <option value="khoiDong">Khởi động chung</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Chỉnh sửa thông tin hình ảnh');
                  return;
                }
                onEdit(img);
              }}
              className="w-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold py-1.5 rounded-xl transition flex items-center justify-center gap-1.5 shadow-2xs"
              title="Sửa chữa thủ công tên ảnh, bài học, khối lớp, thư mục, số trang hoặc thay thế tệp ảnh mới"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-700" />
              <span>✏️ Sửa Thông Tin</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-600" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Tái tạo hình ảnh & lưu học liệu số AI');
                  return;
                }
                onOpenImageToImage(img);
              }}
              className="w-full bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-bold py-1.5 rounded-xl transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
              title="Đưa ảnh thư viện này vào trình tạo Học liệu số AI tại ứng dụng để tái tạo ảnh HD & video"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Tái Tạo Học Liệu AI</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onDownloadPng(img)}
              className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10.5px] font-bold py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer"
              title="Tải phiên bản ảnh thường bằng trình duyệt để chèn vào giáo án"
            >
              <Download className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">Tải ảnh thường</span>
            </button>

            <button
              type="button"
              onClick={() => onDownloadHighQuality(img)}
              className={`w-full text-[10.5px] font-bold py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                canDownloadHighQuality
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-2xs'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300'
              }`}
              title={
                canDownloadHighQuality
                  ? 'Tải hình ảnh chất lượng cao bản gốc'
                  : 'Tải hình ảnh chất lượng cao (Tạm khóa đối với tài khoản trải nghiệm)'
              }
            >
              {canDownloadHighQuality ? (
                <Download className="w-3 h-3 shrink-0" />
              ) : (
                <Lock className="w-3 h-3 text-amber-700 shrink-0" />
              )}
              <span className="truncate">Tải ảnh chất lượng cao</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {onOpenSmartClean && (
              <button
                type="button"
                onClick={() => {
                  if (isGuest && onRequireAuth) {
                    onRequireAuth('Cắt xử lý & làm sạch ảnh thông minh');
                    return;
                  }
                  onOpenSmartClean(img);
                }}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold py-1.5 rounded-lg transition flex items-center justify-center gap-1"
                title="Cắt xén kéo chuột hoặc tẩy chi tiết thừa"
              >
                <Scissors className="w-3 h-3 text-blue-600" /> Cắt Xử Lý
              </button>
            )}

            {onAnalyzeVision && (
              <button
                type="button"
                onClick={() => {
                  if (isGuest && onRequireAuth) {
                    onRequireAuth('Phân tích động tác bằng Gemini Vision AI');
                    return;
                  }
                  onAnalyzeVision(img);
                }}
                className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10.5px] font-bold py-1.5 rounded-lg transition flex items-center justify-center gap-1"
                title="AI phân tích thị giác đọc động tác"
              >
                <Wand2 className="w-3 h-3 text-indigo-600" /> AI Đọc
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Tạo sơ đồ trò chơi trong Studio');
                  return;
                }
                onOpenStudio(img);
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-2 rounded-xl transition flex items-center justify-center gap-1 shadow-2xs"
              title="Phân tích ảnh này để dựng sơ đồ trò chơi đội hình tương tác và lưu vào Kho"
            >
              <Compass className="w-3.5 h-3.5 text-amber-200" />
              <span>Tạo Sơ Đồ Trò Chơi</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Gắn ảnh vào Kế hoạch bài dạy');
                  return;
                }
                onOpenSelectCell(img);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-2 rounded-xl transition flex items-center justify-center gap-1 shadow-2xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Gắn Vào Giáo Án</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

export const TabImageLibrary: React.FC<TabImageLibraryProps> = ({
  images,
  setImages,
  onOpenSelectCellModal,
  onOpenAiRecreate,
  onAnalyzeVision,
  onOpenSmartClean,
  onOpenCloudSync,
  cloudSyncConnected = false,
  cloudSyncing = false,
  isAdminOwner = false,
  repoSyncState,
  onPublishLibraryToRepo,
  isGuest = false,
  canDownloadHighQuality = false,
  onOpenContactUpgrade,
  onRequireAuth,
  showToast,
  focusedGrade,
  singleGradeFocus = false,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterGrade, setFilterGrade] = useState<string>(() =>
    singleGradeFocus && focusedGrade ? String(focusedGrade) : 'all'
  ); // 'all' | '1' | '2' | '3' | '4' | '5'
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('all');
  const [selectedSubFolder, setSelectedSubFolder] = useState<string>('all'); // 'all' | 'khoiDong' | 'troChoiKhoiDong' | 'kyThuat' | 'luyenTap' | 'troChoi' | 'vanDung'
  const [sortMode, setSortMode] = useState<LibrarySortMode>('sgk');
  const [isBatchUploadOpen, setIsBatchUploadOpen] = useState<boolean>(false);
  const [isBindingManagerOpen, setIsBindingManagerOpen] = useState<boolean>(false);
  const [studioRefImage, setStudioRefImage] = useState<SgkImageItem | null>(null);
  const [lockedDownloadItem, setLockedDownloadItem] = useState<SgkImageItem | null>(null);

  useEffect(() => {
    if (singleGradeFocus && focusedGrade) {
      const next = String(focusedGrade);
      if (filterGrade !== next) {
        setFilterGrade(next);
        setSelectedTopicId('all');
        setSelectedLessonId('all');
      }
    }
  }, [singleGradeFocus, focusedGrade]);

  const [treeRevision, setTreeRevision] = useState<number>(0);
  const effectiveTree = useMemo(() => getEffectiveSgkCurriculumTree(), [images, treeRevision]);
  const treeOverridesMap = useMemo(() => getSgkTreeOverrides(), [treeRevision]);
  const importedBooksMap = useMemo(() => getImportedSgkBooks(), [treeRevision]);
  const availableLibraryGrades = useMemo(() => {
    const gradeSet = new Set<number>(getAvailableSgkGrades());
    for (const img of images) {
      const g = parseInt(String(img.grade || ''), 10);
      if (Number.isFinite(g) && g >= 1 && g <= 12) gradeSet.add(g);
    }
    return Array.from(gradeSet).sort((a, b) => a - b);
  }, [images, treeRevision]);
  const secondaryLibraryGrades = useMemo(
    () => availableLibraryGrades.filter((g) => g >= 6),
    [availableLibraryGrades]
  );
  const [inlineTreeEdit, setInlineTreeEdit] = useState<{
    lessonId: string;
    field: 'lessonName' | 'warmupGame' | 'practiceGame';
    value: string;
  } | null>(null);

  useEffect(() => {
    const handleSyncOverrides = () => setTreeRevision((r) => r + 1);
    window.addEventListener(SGK_TREE_OVERRIDES_EVENT, handleSyncOverrides);
    return () => window.removeEventListener(SGK_TREE_OVERRIDES_EVENT, handleSyncOverrides);
  }, []);

  const handleStartInlineTreeEdit = (
    e: React.MouseEvent,
    lessonId: string,
    field: 'lessonName' | 'warmupGame' | 'practiceGame',
    currentValue: string
  ) => {
    e.stopPropagation();
    setInlineTreeEdit({ lessonId, field, value: currentValue });
  };

  const handleCommitInlineTreeEdit = () => {
    if (!inlineTreeEdit) return;
    const trimmed = inlineTreeEdit.value.trim();
    if (!trimmed) {
      showToast('Vui lòng nhập tên hợp lệ trước khi lưu!');
      return;
    }
    if (inlineTreeEdit.field === 'warmupGame') {
      saveSgkTreeLessonOverride(inlineTreeEdit.lessonId, { warmupGameName: trimmed });
      showToast(`✅ Đã đổi tên Trò chơi khởi động thành "${trimmed}"!`);
    } else if (inlineTreeEdit.field === 'practiceGame') {
      saveSgkTreeLessonOverride(inlineTreeEdit.lessonId, { practiceGameName: trimmed });
      showToast(`✅ Đã đổi tên Trò chơi vận động thành "${trimmed}"!`);
    } else if (inlineTreeEdit.field === 'lessonName') {
      saveSgkTreeLessonOverride(inlineTreeEdit.lessonId, { lessonName: trimmed });
      showToast(`✅ Đã đổi tên bài học thành "${trimmed}"!`);
    }
    setTreeRevision((r) => r + 1);
    setInlineTreeEdit(null);
  };

  const handleResetLessonOverride = (e: React.MouseEvent, lessonId: string) => {
    e.stopPropagation();
    resetSgkTreeLessonOverride(lessonId);
    setTreeRevision((r) => r + 1);
    if (inlineTreeEdit?.lessonId === lessonId) setInlineTreeEdit(null);
    showToast('↩️ Đã khôi phục tên gốc cho bài học này!');
  };

  // Tree expanded state (collapsed by default on mobile to keep DOM & scrolling ultra-fast)
  const [isMobileTreeOpen, setIsMobileTreeOpen] = useState<boolean>(false);
  const [expandedGrades, setExpandedGrades] = useState<Record<string, boolean>>((): Record<string, boolean> =>
    typeof window !== 'undefined' && window.innerWidth < 1024 ? {} : { '1': true }
  );
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const deferredSearchTerm = useDeferredValue(searchTerm);

  const getPageChunkSize = () =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 16 : 28;
  const [visibleCount, setVisibleCount] = useState<number>(getPageChunkSize);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);
  const [reclassifyModalImage, setReclassifyModalImage] = useState<SgkImageItem | null>(null);
  const [editingImageItem, setEditingImageItem] = useState<SgkImageItem | null>(null);

  const handleSaveEditedImage = useCallback((updatedItem: SgkImageItem) => {
    setImages((prev) => prev.map((img) => (img.id === updatedItem.id ? updatedItem : img)));
    setEditingImageItem(null);
  }, [setImages]);

  const selectedCount = selectedIds.size;

  const toggleGradeExpand = (grade: string) => {
    setExpandedGrades((prev) => ({ ...prev, [grade]: !prev[grade] }));
  };

  const toggleLessonExpand = (lessonId: string) => {
    setExpandedLessons((prev) => ({ ...prev, [lessonId]: !prev[lessonId] }));
  };

  // Toggle selection (purely local state — instant <1ms on mobile, zero DB churn)
  const handleToggleSelectAll = useCallback((checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(images.map((img) => img.id)));
    } else {
      setSelectedIds(new Set());
    }
  }, [images]);

  const handleToggleSelectOne = useCallback((id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  // Bulk Delete
  const handleBatchDelete = () => {
    if (selectedIds.size === 0) {
      showToast('Vui lòng chọn ít nhất một hình ảnh để xóa!');
      return;
    }
    const countToDelete = selectedIds.size;
    selectedIds.forEach((id) => deleteImageDB(id).catch(() => {}));

    setImages((prev) => prev.filter((img) => !selectedIds.has(img.id)));
    setSelectedIds(new Set());
    setIsConfirmDeleteOpen(false);
    showToast(`🗑️ Đã xóa vĩnh viễn ${countToDelete} hình ảnh khỏi thư viện và IndexedDB!`);
  };

  // Single Delete
  const handleDeleteSingleImage = useCallback((id: string) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Xóa hình ảnh khỏi Thư viện');
      return;
    }
    deleteImageDB(id).catch(() => {});
    setImages((prev) => prev.filter((img) => img.id !== id));
    setSelectedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    showToast('Đã xóa vĩnh viễn hình ảnh khỏi thư viện!');
  }, [isGuest, onRequireAuth, setImages, showToast]);

  // Reclassify single image
  const handleUpdateImageMetadata = useCallback((
    id: string,
    updates: Partial<SgkImageItem>
  ) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Phân loại lại khối lớp / thư mục hình ảnh');
      return;
    }
    setImages((prev) => prev.map((img) => (img.id === id ? { ...img, ...updates } : img)));
    showToast('Đã cập nhật phân loại khối lớp & thư mục cho hình ảnh!');
  }, [isGuest, onRequireAuth, setImages, showToast]);

  // Standard browser-resolution image download for inserting into lesson plans (unlocked for all)
  const handleDownloadSinglePng = useCallback(async (img: SgkImageItem) => {
    await downloadStandardLessonImage(img.imgUrl, img.title || 'anh_gdtc');
    showToast(`💾 Đã tải phiên bản ảnh thường "${img.title}" (dùng để chèn vào giáo án)!`);
  }, [showToast]);

  // High-quality lossless download (locked for trial/experience accounts)
  const handleDownloadHighQuality = useCallback(async (img: SgkImageItem) => {
    if (!canDownloadHighQuality) {
      setLockedDownloadItem(img);
      return;
    }
    const alreadyStamped = Boolean(img.caption?.includes('© PE SmartPlan'));
    const finalUrl = alreadyStamped
      ? img.imgUrl
      : await applySmartPlanImageWatermark(img.imgUrl);
    downloadHighQualityImage(finalUrl, img.title || 'anh_gdtc', 'HD');
    showToast(`✨ Đã tải hình ảnh chất lượng cao "${img.title}" kèm logo bản quyền PE SmartPlan!`);
  }, [canDownloadHighQuality, showToast]);

  // Batch move to another grade
  const handleBatchMoveGrade = (targetGrade: string) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Chuyển khối lớp hàng loạt cho hình ảnh');
      return;
    }
    if (selectedCount === 0) return showToast('Vui lòng chọn ảnh trước khi chuyển khối!');
    setImages((prev) => prev.map((img) => (selectedIds.has(img.id) ? { ...img, grade: targetGrade } : img)));
    showToast(`Đã chuyển ${selectedCount} ảnh sang Khối ${targetGrade}!`);
  };

  // Batch move to another sub-folder
  const handleBatchMoveSubFolder = (targetFolder: SubFolderType) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Chuyển thư mục hàng loạt cho hình ảnh');
      return;
    }
    if (selectedCount === 0) return showToast('Vui lòng chọn ảnh trước khi chuyển thư mục!');
    let newCat: ImageCategory = 'dong_tac';
    if (targetFolder === 'luyenTap') newCat = 'tap_luyen';
    else if (targetFolder === 'vanDung') newCat = 'van_dung';
    else if (targetFolder === 'troChoiKhoiDong') newCat = 'tro_choi_khoi_dong';
    else if (targetFolder === 'troChoi') newCat = 'tro_choi';
    else if (targetFolder === 'khoiDong') newCat = 'khoi_dong';

    setImages((prev) =>
      prev.map((img) =>
        selectedIds.has(img.id)
          ? { ...img, folder: targetFolder, category: newCat }
          : img
      )
    );
    showToast(`Đã chuyển ${selectedCount} ảnh sang thư mục mới!`);
  };

  // Canvas batch operations
  const handleBatchProcess = async (action: 'crop' | 'remove-bg' | 'watermark') => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Xử lý ảnh hàng loạt trên Canvas');
      return;
    }
    const selected = images.filter((i) => selectedIds.has(i.id));
    if (selected.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 hình ảnh để xử lý!');
      return;
    }

    setIsProcessing(true);
    showToast(`Đang xử lý ${selected.length} hình ảnh trên Canvas...`);

    try {
      const updatedImages = [...images];
      for (let i = 0; i < updatedImages.length; i++) {
        const item = updatedImages[i];
        if (!selectedIds.has(item.id)) continue;

        try {
          if (action === 'crop') {
            const cropped = await autoCropCanvas(item.imgUrl);
            updatedImages[i] = { ...item, imgUrl: cropped };
          } else if (action === 'remove-bg') {
            const transparent = await removeBackgroundCanvas(item.imgUrl, 38, true);
            updatedImages[i] = { ...item, imgUrl: transparent };
          } else if (action === 'watermark') {
            const enhanced = await enhanceContrastCanvas(item.imgUrl);
            updatedImages[i] = { ...item, imgUrl: enhanced };
          }
        } catch (itemErr) {
          console.warn('Error processing item', item.id, itemErr);
        }
      }

      setImages(updatedImages);
      if (action === 'crop') {
        showToast(`Đã tự động cắt căn lề chuẩn thành công cho ${selected.length} ảnh!`);
      } else if (action === 'remove-bg') {
        showToast(`Đã bóc tách nền trong suốt tự động cho ${selected.length} ảnh!`);
      } else {
        showToast(`Đã xóa watermark và tăng cường độ sắc nét cho ${selected.length} ảnh!`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeduplicateAndClean = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Dọn trùng lặp Thư viện ảnh');
      return;
    }
    const originalCount = images.length;
    const seen = new Set<string>();
    const cleaned: SgkImageItem[] = [];

    for (const img of images) {
      // Key: title + grade + page
      const key = `${img.grade}_${img.title.trim().toLowerCase()}_${img.page || 0}`;
      if (!seen.has(key) && !seen.has(img.id)) {
        seen.add(key);
        seen.add(img.id);
        cleaned.push(img);
      }
    }

    const removedCount = originalCount - cleaned.length;
    if (removedCount === 0) {
      showToast('✨ Thư viện rất gọn gàng, không có ảnh trùng lặp nào!');
    } else {
      setImages(cleaned);
      showToast(`🧹 Đã dọn dẹp ${removedCount} ảnh trùng lặp và tối ưu thư viện!`);
    }
  };

  const handleExportZip = async (gradeOnly?: string) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tải ZIP toàn bộ Thư viện ảnh & sơ đồ SGK');
      return;
    }
    const targetImages =
      gradeOnly && gradeOnly !== 'all'
        ? images.filter((img) => String(img.grade || '1') === gradeOnly)
        : images;

    const customFormationsAll = await getSavedCustomFormationsAsync();
    const targetCustomFormations =
      gradeOnly && gradeOnly !== 'all'
        ? customFormationsAll.filter((cf) => !cf.grade || cf.grade === 'all' || String(cf.grade) === gradeOnly)
        : customFormationsAll;
    const targetStandardFormations =
      gradeOnly && gradeOnly !== 'all'
        ? standardFormationDiagrams.filter((sf) => !sf.grade || sf.grade === 'all' || String(sf.grade) === gradeOnly)
        : standardFormationDiagrams;

    if (targetImages.length === 0 && targetCustomFormations.length === 0) {
      return showToast('Chưa có hình ảnh hoặc sơ đồ nào trong phạm vi đã chọn để tải về!');
    }

    setIsProcessing(true);
    showToast('📦 Đang đóng gói ZIP giữ nguyên tên, thông tin bài học & sơ đồ các khối...');
    try {
      const dateStr = new Date().toISOString().split('T')[0];
      const fname =
        gradeOnly && gradeOnly !== 'all'
          ? `Kho_Anh_SoDo_GDTC_Khoi_${gradeOnly}_${dateStr}.zip`
          : `Kho_Anh_SoDo_GDTC_5_Khoi_${dateStr}.zip`;

      const { imageCount, formationCount } = await downloadZipOfImages(targetImages, {
        filename: fname,
        gradeFilter: gradeOnly || 'all',
        customFormations: targetCustomFormations,
        standardFormations: targetStandardFormations,
        gradeFormationStyles: getGradeFormationStyles(),
        assetBindings: getAssetBindingRegistry(),
        sgkTreeOverrides: getSgkTreeOverrides()
      });

      showToast(
        `✅ Đã tải ZIP (${imageCount} ảnh · ${formationCount} sơ đồ tự thiết kế + mẫu chuẩn). Khi cần chỉ cần up lại file ZIP này sẽ giữ nguyên 100% thông tin!`
      );
    } catch (err: any) {
      showToast('❌ Lỗi khi nén file ZIP: ' + (err?.message || err));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportJson = async () => {
    const customFormations = await getSavedCustomFormationsAsync();
    if (images.length === 0 && customFormations.length === 0) {
      return showToast('Thư viện chưa có dữ liệu để xuất JSON!');
    }
    const dateStr = new Date().toISOString().split('T')[0];
    downloadJsonFile(
      {
        version: 2,
        generator: 'PE SmartPlan GDTC Pro',
        exportedAt: new Date().toISOString(),
        images,
        customFormations,
        gradeFormationStyles: getGradeFormationStyles(),
        assetBindings: getAssetBindingRegistry(),
        sgkTreeOverrides: getSgkTreeOverrides()
      },
      `Kho_Anh_SoDo_GDTC_${dateStr}.json`
    );
    showToast(
      `✅ Đã xuất JSON chứa ${images.length} ảnh & ${customFormations.length} sơ đồ (giữ nguyên toàn bộ thông tin)!`
    );
  };

  const handleImportJsonLibrary = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const incomingList: SgkImageItem[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.images)
        ? parsed.images
        : [];

      const validIncoming = incomingList.filter(
        (item) => item && typeof item === 'object' && typeof item.imgUrl === 'string' && item.imgUrl.trim().length > 0
      );

      let addedCount = 0;
      let mergedImages = images;
      if (validIncoming.length > 0) {
        const byId = new Map<string, SgkImageItem>();
        images.forEach((img) => {
          if (img?.id) byId.set(img.id, img);
        });
        validIncoming.forEach((img, i) => {
          const safeId = img.id || `imp_json_${Date.now()}_${i}`;
          if (!byId.has(safeId)) addedCount += 1;
          byId.set(safeId, { ...img, id: safeId, selected: false });
        });
        mergedImages = Array.from(byId.values());
        setImages(mergedImages);
        await saveImagesDB(mergedImages);
      }

      let restoredFormations = 0;
      if (Array.isArray(parsed?.customFormations) && parsed.customFormations.length > 0) {
        const { addedCount: fAdded } = mergeCustomFormationsIntoStorage(parsed.customFormations, {
          source: 'library_json_import'
        });
        restoredFormations = fAdded || parsed.customFormations.length;
      }
      if (parsed?.gradeFormationStyles && typeof parsed.gradeFormationStyles === 'object') {
        saveGradeFormationStyles(parsed.gradeFormationStyles);
      }
      if (parsed?.assetBindings && typeof parsed.assetBindings === 'object') {
        mergeAssetBindingRegistry(parsed.assetBindings);
      }
      if (parsed?.sgkTreeOverrides && typeof parsed.sgkTreeOverrides === 'object') {
        for (const [lessonId, ov] of Object.entries(parsed.sgkTreeOverrides)) {
          if (ov && typeof ov === 'object') {
            saveSgkTreeLessonOverride(lessonId, ov as any);
          }
        }
        setTreeRevision((r) => r + 1);
      }

      if (validIncoming.length === 0 && restoredFormations === 0) {
        showToast('File JSON không chứa danh sách hình ảnh hoặc sơ đồ hợp lệ.');
        return;
      }

      showToast(
        `✅ Đã nạp & gộp nguyên bản: thêm ${addedCount} ảnh mới (Tổng ${mergedImages.length} ảnh)${
          restoredFormations > 0 ? ` và ${restoredFormations} sơ đồ` : ''
        }!`
      );
    } catch (err: any) {
      showToast('Không thể đọc file JSON thư viện ảnh: ' + (err?.message || 'Lỗi định dạng'));
    }
  };

  // Tự động quét và phân loại toàn bộ thư viện thành 6 thư mục chuẩn SGK:
  // Khởi động chung | Trò chơi khởi động | Kỹ thuật động tác | Luyện tập | Trò chơi vận động | Vận dụng
  const handleAutoClassifyAllImages = async () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tự động phân loại 6 thư mục cho ảnh SGK');
      return;
    }
    if (images.length === 0) return showToast('Thư viện chưa có hình ảnh nào!');
    setIsProcessing(true);
    showToast('Đang phân tích và chuẩn hóa phân loại 6 thư mục cho toàn bộ thư viện...');

    const currentTree = getEffectiveSgkCurriculumTree();
    let countUpdated = 0;

    const updatedImages = images.map((img) => {
      let newFolder: SubFolderType = img.folder || 'kyThuat';
      let newCat: ImageCategory = img.category || 'dong_tac';
      let newTitle = img.title || '';
      let nextTopicId = img.topicId;
      let nextTopicTitle = img.topicTitle;
      let nextLessonId = img.lessonId;
      let nextLessonTitle = img.lessonTitle;

      // Đồng bộ lại metadata Bài học từ số trang & Khối lớp nếu còn thiếu
      if (img.page && img.page > 0) {
        const matchedLesson = findSgkLessonByPage(Number(img.grade || 1), img.page, currentTree);
        if (matchedLesson) {
          if (!nextTopicId) nextTopicId = matchedLesson.topicId;
          if (!nextTopicTitle) nextTopicTitle = matchedLesson.topicName;
          if (!nextLessonId) nextLessonId = matchedLesson.id;
          if (!nextLessonTitle) nextLessonTitle = matchedLesson.lessonName;
        }
      }

      const lowerTitle = (img.title || '').toLowerCase();
      // Chỉ dùng phần mô tả riêng trước dấu '•' để không bị tên bài học gộp nhiều động tác làm nhiễu
      const leadCaption = (img.caption || '').split('•')[0].toLowerCase();
      const ownText = `${lowerTitle} ${leadCaption}`;

      // Ưu tiên kiểm tra theo thứ tự cụ thể -> tổng quát (tránh "trò chơi khởi động" bị rơi vào "khởi động")
      if (
        ownText.includes('trò chơi khởi động') ||
        ownText.includes('bổ trợ khởi động') ||
        img.category === 'tro_choi_khoi_dong' ||
        img.folder === 'troChoiKhoiDong'
      ) {
        newFolder = 'troChoiKhoiDong';
        newCat = 'tro_choi_khoi_dong';
      } else if (
        ownText.includes('trò chơi vận động') ||
        ownText.includes('mèo đuổi chuột') ||
        ownText.includes('nhanh lên bạn ơi') ||
        ownText.includes('đua ô tô') ||
        ownText.includes('lò cò tiếp sức') ||
        ownText.includes('chạy theo hình tam giác') ||
        ownText.includes('về đúng nhà') ||
        ownText.includes('chuyển bóng tiếp sức') ||
        ownText.includes('trò chơi') ||
        ownText.includes('tiếp sức') ||
        img.category === 'tro_choi' ||
        img.folder === 'troChoi'
      ) {
        newFolder = 'troChoi';
        newCat = 'tro_choi';
      } else if (
        ownText.includes('luyện tập') ||
        ownText.includes('tập luyện') ||
        ownText.includes('cặp đôi') ||
        ownText.includes('tổ nhóm') ||
        ownText.includes('theo tổ') ||
        ownText.includes('4 khu vực') ||
        ownText.includes('sửa sai') ||
        ownText.includes('cá nhân') ||
        img.category === 'tap_luyen' ||
        img.folder === 'luyenTap'
      ) {
        newFolder = 'luyenTap';
        newCat = 'tap_luyen';
      } else if (
        ownText.includes('vận dụng') ||
        ownText.includes('thả lỏng') ||
        ownText.includes('hồi tĩnh') ||
        ownText.includes('câu hỏi vận dụng') ||
        img.category === 'van_dung' ||
        img.folder === 'vanDung'
      ) {
        newFolder = 'vanDung';
        newCat = 'van_dung';
      } else if (
        ownText.includes('khởi động') ||
        ownText.includes('xoay khớp') ||
        ownText.includes('làm nóng') ||
        img.category === 'khoi_dong' ||
        img.folder === 'khoiDong'
      ) {
        newFolder = 'khoiDong';
        newCat = 'khoi_dong';
      } else {
        newFolder = 'kyThuat';
        newCat = 'dong_tac';
      }

      if (newFolder !== img.folder || newCat !== img.category || nextLessonId !== img.lessonId) {
        countUpdated++;
      }

      // Làm sạch tiêu đề mặc định quá chung chung dựa theo leadTitle + leadCaption
      // QUAN TRỌNG: Chỉ gắn tên "Động tác Tay/Chân/Phối hợp/Nhảy..." của Bài thể dục khi ảnh thực sự thuộc Chủ đề 2 (Bài tập thể dục)!
      const isBtdContext =
        isCalisthenicsMovementLesson(nextLessonTitle || img.title || '', nextTopicTitle || img.topicTitle || '') &&
        !isNonCalisthenicsCoordinationText(ownText) &&
        !isNonCalisthenicsCoordinationText(nextLessonTitle || '');

      if (lowerTitle.includes('thư mục ảnh') || (lowerTitle.includes('động tác vươn thở') && !ownText.includes('vươn thở'))) {
        if (newFolder === 'luyenTap') {
          newTitle = `Luyện tập bài học - SGK Lớp ${img.grade || 1}`;
        } else if (newFolder === 'troChoiKhoiDong') {
          newTitle = `Trò chơi khởi động - SGK Lớp ${img.grade || 1}`;
        } else if (newFolder === 'troChoi') {
          newTitle = `Trò chơi vận động - SGK Lớp ${img.grade || 1}`;
        } else if (newFolder === 'khoiDong') {
          newTitle = `Khởi động chung - SGK Lớp ${img.grade || 1}`;
        } else if (newFolder === 'vanDung') {
          newTitle = `Vận dụng thực tế - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('vươn thở')) {
          newTitle = `Động tác Vươn thở - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('tay')) {
          newTitle = `Động tác Tay - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('chân')) {
          newTitle = `Động tác Chân - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('lườn')) {
          newTitle = `Động tác Lườn - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('bụng')) {
          newTitle = `Động tác Bụng - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('vặn mình')) {
          newTitle = `Động tác Vặn mình - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('toàn thân')) {
          newTitle = `Động tác Toàn thân - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('phối hợp')) {
          newTitle = `Động tác Phối hợp - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && ownText.includes('nhảy')) {
          newTitle = `Động tác Nhảy - SGK Lớp ${img.grade || 1}`;
        } else if (isBtdContext && (ownText.includes('điều hòa') || ownText.includes('điều hoà'))) {
          newTitle = `Động tác Điều hòa - SGK Lớp ${img.grade || 1}`;
        } else if (ownText.includes('đi đều')) {
          newTitle = `Động tác Đi đều, Đứng lại - SGK Lớp ${img.grade || 3}`;
        } else if (isBtdContext && ownText.includes('gậy')) {
          newTitle = `Động tác với gậy - SGK Lớp ${img.grade || 5}`;
        } else if (isBtdContext && ownText.includes('thăng bằng')) {
          newTitle = `Động tác Thăng bằng - SGK Lớp ${img.grade || 1}`;
        } else if (nextLessonTitle) {
          const cleanLessonName = nextLessonTitle.replace(/^Bài\s*\d+\s*[:\-–]?\s*/i, '').trim();
          newTitle = `${cleanLessonName || nextLessonTitle} - SGK Lớp ${img.grade || 1}`;
        }
      }

      return {
        ...img,
        topicId: nextTopicId,
        topicTitle: nextTopicTitle,
        lessonId: nextLessonId,
        lessonTitle: nextLessonTitle,
        folder: newFolder,
        category: newCat,
        title: newTitle
      };
    });

    setImages(updatedImages);
    await saveImagesDB(updatedImages);
    setIsProcessing(false);
    showToast(`⚡ Đã chuẩn hóa phân loại ${updatedImages.length} ảnh (cập nhật ${countUpdated} mục) vào 6 thư mục SGK!`);
  };

  const handleUploadSingleImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const g = filterGrade === 'all' ? '1' : filterGrade;
      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const normName = normalizeViSearch(cleanTitle);

      // Tự động nhận diện đúng thư mục con từ tên tệp ảnh (tránh gán nhầm 'vận dụng đầu cổ' vào 'kyThuat')
      let detectedFolder: SubFolderType =
        selectedSubFolder !== 'all' ? (selectedSubFolder as SubFolderType) : 'kyThuat';
      let detectedCategory: ImageCategory = 'dong_tac';

      if (/\bvan dung\b/.test(normName) || /\bhoi tinh\b/.test(normName)) {
        detectedFolder = 'vanDung';
        detectedCategory = 'van_dung';
      } else if (/\btro choi\b/.test(normName) && /\bkhoi dong\b/.test(normName)) {
        detectedFolder = 'troChoiKhoiDong';
        detectedCategory = 'tro_choi_khoi_dong';
      } else if (/\btro choi\b/.test(normName)) {
        detectedFolder = 'troChoi';
        detectedCategory = 'tro_choi';
      } else if (/\bluyen tap\b/.test(normName) || /\btap luyen\b/.test(normName)) {
        detectedFolder = 'luyenTap';
        detectedCategory = 'tap_luyen';
      } else if (/\bkhoi dong\b/.test(normName)) {
        detectedFolder = 'khoiDong';
        detectedCategory = 'khoi_dong';
      } else if (detectedFolder === 'vanDung') {
        detectedCategory = 'van_dung';
      } else if (detectedFolder === 'luyenTap') {
        detectedCategory = 'tap_luyen';
      } else if (detectedFolder === 'troChoiKhoiDong') {
        detectedCategory = 'tro_choi_khoi_dong';
      } else if (detectedFolder === 'troChoi') {
        detectedCategory = 'tro_choi';
      } else if (detectedFolder === 'khoiDong') {
        detectedCategory = 'khoi_dong';
      }

      const folderLabelMap: Record<SubFolderType, string> = {
        khoiDong: 'Khởi động chung',
        troChoiKhoiDong: 'Trò chơi khởi động',
        kyThuat: 'Động tác kỹ thuật',
        luyenTap: 'Luyện tập',
        troChoi: 'Trò chơi vận động',
        vanDung: 'Vận dụng thực tế'
      };

      const newImg: SgkImageItem = {
        id: 'img_user_' + Date.now(),
        title: cleanTitle || file.name.replace(/\.[^/.]+$/, ''),
        grade: g,
        folder: detectedFolder,
        category: detectedCategory,
        matchKeywords: cleanTitle ? [cleanTitle] : undefined,
        imgUrl: e.target?.result as string,
        caption: `Ảnh tải lên (${folderLabelMap[detectedFolder]}) · Khối ${g}`,
        selected: false,
        createdAt: Date.now()
      };
      setImages((prev) => [newImg, ...prev]);
      showToast(`✅ Đã thêm "${newImg.title}" vào mục ${folderLabelMap[detectedFolder]} (Khối ${g})!`);
    };
    reader.readAsDataURL(file);
  };

  const handleBatchImportImages = async (newImages: SgkImageItem[]) => {
    if (newImages.length === 0) return;
    setImages((prev) => {
      const byId = new Map<string, SgkImageItem>();
      const orderedNew: SgkImageItem[] = [];
      const prevMap = new Map<string, SgkImageItem>();
      prev.forEach((item) => {
        if (item?.id) prevMap.set(item.id, item);
      });

      newImages.forEach((item) => {
        byId.set(item.id, { ...item, selected: false });
        if (!prevMap.has(item.id)) {
          orderedNew.push({ ...item, selected: false });
        }
      });

      const updatedExisting = prev.map((item) => (byId.has(item.id) ? byId.get(item.id)! : item));
      const merged = [...orderedNew, ...updatedExisting];
      saveImagesDB(merged).catch((err) => console.error('Save to IndexedDB error:', err));
      return merged;
    });
    setTreeRevision((r) => r + 1);
  };

  // State theo dõi ảnh đang sinh 3D
  const [generating3dId, setGenerating3dId] = useState<string | null>(null);

  // Tạo nhân vật hoạt hình 3D phong cách Pixar, nền trong suốt, KHÔNG CHỮ
  const handleGenerate3dCartoon = async (img: SgkImageItem) => {
    setGenerating3dId(img.id);
    showToast(`AI đang tạo nhân vật 3D hoạt hình Pixar nền trong suốt cho "${img.title}"...`);

    try {
      const cleanName = img.title
        .replace(/\s*-\s*SGK.*$/i, '')
        .replace(/Hình\s+\d+(\.\d+)?:?\s*/i, '')
        .replace(/Trò chơi:?\s*/i, '')
        .replace(/Động tác:?\s*/i, '')
        .trim();

      const res = await fetch('/api/ai/generate-3d-cartoon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movementName: cleanName || img.title,
          grade: img.grade,
          description: img.caption || ''
        })
      });

      const data = await res.json();
      if (data.success && data.imageUrl) {
        const new3dImg: SgkImageItem = {
          id: `img_3d_${Date.now()}`,
          title: `[3D] ${cleanName || img.title} (Nền trong suốt)`,
          grade: img.grade,
          topicId: img.topicId,
          topicTitle: img.topicTitle,
          lessonId: img.lessonId,
          lessonTitle: img.lessonTitle,
          folder: img.folder || 'kyThuat',
          page: img.page || 1,
          category: img.category || 'dong_tac',
          imgUrl: data.imageUrl,
          caption: `Nhân vật hoạt hình 3D Pixar GDTC, nền trong suốt, không chữ, tư thế chuẩn động tác: ${cleanName}`,
          selected: false,
          createdAt: Date.now()
        };

        setImages((prev) => [new3dImg, ...prev]);
        showToast(`✨ Đã tạo thành công nhân vật hoạt hình 3D nền trong suốt không chữ cho "${cleanName}"!`);
      } else {
        throw new Error(data.error || 'Lỗi tạo ảnh');
      }
    } catch (err: any) {
      showToast('Lỗi tạo ảnh 3D: ' + err?.message);
    } finally {
      setGenerating3dId(null);
    }
  };

  // Kiểm tra ảnh khớp chuẩn xác với thư mục bài học trong cây SGK (ưu tiên ID & trang, tránh nhầm tên bài)
  const checkImageMatchesFolder = (img: SgkImageItem, folder: SgkLessonFolder): boolean => {
    return doesImageBelongToSgkLesson(img, folder);
  };

  // Kiểm tra ảnh khớp với thư mục con (6 nhánh chuẩn SGK)
  const checkImageMatchesSubFolder = (img: SgkImageItem, subFolder: string): boolean => {
    if (subFolder === 'all') return true;
    if (img.folder === subFolder) return true;
    if (subFolder === 'kyThuat' && (img.folder === 'kyThuat' || img.category === 'dong_tac')) return true;
    if (subFolder === 'luyenTap' && (img.folder === 'luyenTap' || img.category === 'tap_luyen')) return true;
    if (subFolder === 'vanDung' && (img.folder === 'vanDung' || img.category === 'van_dung')) return true;
    if (subFolder === 'troChoiKhoiDong' && (img.folder === 'troChoiKhoiDong' || img.category === 'tro_choi_khoi_dong')) return true;
    if (subFolder === 'troChoi' && (img.folder === 'troChoi' || img.category === 'tro_choi')) return true;
    if (subFolder === 'khoiDong' && (img.folder === 'khoiDong' || img.category === 'khoi_dong')) return true;
    return false;
  };

  // Precompute all tree counts in ONE single pass (avoids ~80 full scans per render)
  const treeCounts = useMemo(() => {
    const byGrade: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    const byLesson: Record<string, number> = {};
    const bySubFolder: Record<string, Record<string, number>> = {};

    const lessonsByGrade = new Map<string, SgkLessonFolder[]>();
    effectiveTree.forEach((folder) => {
      const gKey = String(folder.grade);
      const list = lessonsByGrade.get(gKey) || [];
      list.push(folder);
      lessonsByGrade.set(gKey, list);
      byLesson[folder.id] = 0;
      bySubFolder[folder.id] = {
        khoiDong: 0,
        troChoiKhoiDong: 0,
        kyThuat: 0,
        luyenTap: 0,
        troChoi: 0,
        vanDung: 0,
      };
    });

    const resolveSubFolderKey = (img: SgkImageItem): SubFolderType => {
      if (img.folder && bySubFolder && (img.folder === 'khoiDong' || img.folder === 'troChoiKhoiDong' || img.folder === 'kyThuat' || img.folder === 'luyenTap' || img.folder === 'troChoi' || img.folder === 'vanDung')) {
        return img.folder;
      }
      if (img.category === 'tap_luyen') return 'luyenTap';
      if (img.category === 'van_dung') return 'vanDung';
      if (img.category === 'tro_choi_khoi_dong') return 'troChoiKhoiDong';
      if (img.category === 'tro_choi') return 'troChoi';
      if (img.category === 'khoi_dong') return 'khoiDong';
      return 'kyThuat';
    };

    images.forEach((img) => {
      const gKey = String(img.grade || '');
      if (byGrade[gKey] !== undefined) byGrade[gKey] += 1;
      const gradeFolders = lessonsByGrade.get(gKey);
      if (!gradeFolders) return;
      const subKey = resolveSubFolderKey(img);
      for (let i = 0; i < gradeFolders.length; i++) {
        const folder = gradeFolders[i];
        if (doesImageBelongToSgkLesson(img, folder)) {
          byLesson[folder.id] += 1;
          bySubFolder[folder.id][subKey] += 1;
        }
      }
    });

    return { byGrade, byLesson, bySubFolder };
  }, [images, effectiveTree]);

  const countByGrade = (g: string) => treeCounts.byGrade[g] || 0;
  const countByLesson = (lessonId: string) => treeCounts.byLesson[lessonId] || 0;
  const countBySubFolder = (lessonId: string, subFolder: string) =>
    treeCounts.bySubFolder[lessonId]?.[subFolder] || 0;

  // Filtered & Deterministically Sorted Image List (uses deferredSearchTerm so typing is instant)
  const filteredImages = useMemo(() => {
    const q = deferredSearchTerm.trim().toLowerCase();
    const activeLessonFolder =
      selectedLessonId !== 'all' ? effectiveTree.find((f) => f.id === selectedLessonId) : undefined;

    const matched = images.filter((img) => {
      const matchSearch =
        !q ||
        img.title.toLowerCase().includes(q) ||
        img.caption.toLowerCase().includes(q) ||
        (img.topicTitle && img.topicTitle.toLowerCase().includes(q)) ||
        (img.lessonTitle && img.lessonTitle.toLowerCase().includes(q));

      const matchGrade = filterGrade === 'all' || img.grade === filterGrade;
      const matchLesson = !activeLessonFolder || checkImageMatchesFolder(img, activeLessonFolder);
      const matchSubFolder =
        selectedSubFolder === 'all' || checkImageMatchesSubFolder(img, selectedSubFolder);

      return matchSearch && matchGrade && matchLesson && matchSubFolder;
    });

    return sortLibraryImages(matched, sortMode, effectiveTree);
  }, [images, deferredSearchTerm, filterGrade, selectedLessonId, selectedSubFolder, sortMode, effectiveTree]);

  // Reset progressive chunk count whenever active filter changes
  useEffect(() => {
    setVisibleCount(getPageChunkSize());
  }, [deferredSearchTerm, filterGrade, selectedLessonId, selectedSubFolder, sortMode]);

  const displayedImages = useMemo(
    () => filteredImages.slice(0, visibleCount),
    [filteredImages, visibleCount]
  );

  // Move an image earlier/later inside the currently browsed folder and persist sortOrder for auto-matcher
  const handleReorderFilteredImage = useCallback((visibleIdx: number, direction: 'prev' | 'next') => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Sắp xếp thứ tự hình ảnh trong thư mục');
      return;
    }
    const swapIdx = direction === 'prev' ? visibleIdx - 1 : visibleIdx + 1;
    if (swapIdx < 0 || swapIdx >= filteredImages.length) return;

    const reorderedVisible = [...filteredImages];
    const [moved] = reorderedVisible.splice(visibleIdx, 1);
    reorderedVisible.splice(swapIdx, 0, moved);

    const orderMap = new Map<string, number>();
    reorderedVisible.forEach((item, idx) => {
      orderMap.set(item.id, (idx + 1) * 10);
    });

    setImages((prev) =>
      prev.map((img) => (orderMap.has(img.id) ? { ...img, sortOrder: orderMap.get(img.id) } : img))
    );
    if (sortMode !== 'sgk') setSortMode('sgk');
    showToast('↕️ Đã cập nhật thứ tự ảnh trong cây thư mục (tự động ưu tiên khi chèn giáo án)!');
  }, [isGuest, onRequireAuth, filteredImages, setImages, sortMode, showToast]);

  const handleResetFolderSortOrder = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Chuẩn hóa thứ tự hình ảnh theo SGK');
      return;
    }
    const visibleIds = new Set(filteredImages.map((it) => it.id));
    setImages((prev) =>
      prev.map((img) => {
        if (!visibleIds.has(img.id) || img.sortOrder === undefined) return img;
        const copy = { ...img };
        delete copy.sortOrder;
        return copy;
      })
    );
    setSortMode('sgk');
    showToast('✅ Đã sắp xếp lại hình ảnh theo đúng thứ tự bài học & trang SGK!');
  };

  const folderBadge = (folder?: SubFolderType, cat?: ImageCategory) => {
    if (folder === 'kyThuat' || cat === 'dong_tac') {
      return { label: '🏃 ĐỘNG TÁC KỸ THUẬT', color: 'bg-blue-50 text-blue-800 border-blue-200' };
    }
    if (folder === 'luyenTap' || cat === 'tap_luyen') {
      return { label: '👥 LUYỆN TẬP', color: 'bg-amber-50 text-amber-800 border-amber-200' };
    }
    if (folder === 'vanDung' || cat === 'van_dung') {
      return { label: '🎯 VẬN DỤNG', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    }
    if (folder === 'troChoiKhoiDong' || cat === 'tro_choi_khoi_dong') {
      return { label: '🎮 TRÒ CHƠI KHỞI ĐỘNG', color: 'bg-purple-100 text-purple-900 border-purple-300' };
    }
    if (folder === 'troChoi' || cat === 'tro_choi') {
      return { label: '🎮 TRÒ CHƠI VẬN ĐỘNG', color: 'bg-rose-50 text-rose-800 border-rose-200' };
    }
    return { label: '⚡ KHỞI ĐỘNG CHUNG', color: 'bg-sky-50 text-sky-800 border-sky-200' };
  };

  const activeBreadcrumbText = useMemo(() => {
    const parts = [];
    if (filterGrade !== 'all') parts.push(`Khối ${filterGrade}`);
    const folder = selectedLessonId !== 'all' ? effectiveTree.find((f) => f.id === selectedLessonId) : undefined;
    if (folder) parts.push(folder.lessonName);
    if (selectedSubFolder !== 'all') {
      if (selectedSubFolder === 'kyThuat') parts.push('🏃 Động tác kỹ thuật');
      else if (selectedSubFolder === 'luyenTap') parts.push('👥 Luyện tập');
      else if (selectedSubFolder === 'vanDung') parts.push('🎯 Vận dụng');
      else if (selectedSubFolder === 'troChoiKhoiDong') {
        const wName = folder?.subFolders.troChoiKhoiDong.items[0]?.gameName;
        parts.push(wName ? `🔥 TC khởi động: ${wName}` : '🔥 Trò chơi khởi động');
      } else if (selectedSubFolder === 'troChoi') {
        const pName = folder?.subFolders.troChoi.items[0]?.gameName;
        parts.push(pName ? `🎮 TC vận động: ${pName}` : '🎮 Trò chơi vận động');
      } else if (selectedSubFolder === 'khoiDong') parts.push('⚡ Khởi động chung');
    }
    return parts.length > 0 ? parts.join(' > ') : 'Tất cả hình ảnh SGK';
  }, [filterGrade, selectedLessonId, selectedSubFolder, effectiveTree]);

  const [isToolsOpen, setToolsOpen, toggleTools] = useFloatingToolsOpenState('gdtc_tab2_tools_open', false);
  const singleImageInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-4 sm:space-y-6">
      <input
        ref={singleImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Thêm ảnh mới vào Thư viện');
            return;
          }
          if (e.target.files && e.target.files[0]) {
            handleUploadSingleImage(e.target.files[0]);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleImportJsonLibrary(file);
          }
          e.target.value = '';
        }}
      />

      <FloatingToolsDrawer
        isOpen={isToolsOpen}
        onToggleOpen={toggleTools}
        onClose={() => setToolsOpen(false)}
        storageKeyPrefix="gdtc_tab2_tools"
        title="Công Cụ Kho Ảnh SGK"
        subtitle={`${images.length} ảnh · ${filterGrade === 'all' ? 'Cả 5 khối' : `Khối ${filterGrade}`}`}
        badgeText="Ảnh"
        icon={Wrench}
      >
        {({ closeOnMobile }) => (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide">
                Nạp ảnh &amp; Khớp bài học
              </p>

              <button
                type="button"
                onClick={() => {
                  if (isGuest && onRequireAuth) {
                    onRequireAuth('Tải lên hàng loạt ảnh SGK / ZIP');
                    return;
                  }
                  closeOnMobile();
                  setIsBatchUploadOpen(true);
                }}
                className="w-full min-h-[38px] bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-between gap-2 shadow-2xs cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Upload className="w-4 h-4 text-sky-200 shrink-0" />
                  <span className="truncate">Tải Hàng Loạt (ZIP / Nhiều Ảnh)</span>
                </span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (isGuest && onRequireAuth) {
                      onRequireAuth('Thêm ảnh mới vào Thư viện');
                      return;
                    }
                    closeOnMobile();
                    singleImageInputRef.current?.click();
                  }}
                  className="min-h-[36px] bg-slate-100 hover:bg-slate-200 text-slate-800 px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex-1 text-left">Thêm 1 Ảnh</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeOnMobile();
                    setIsBindingManagerOpen(true);
                  }}
                  className="min-h-[36px] bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Pin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="flex-1 text-left">Khớp Ảnh &amp; SĐ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeOnMobile();
                    handleDeduplicateAndClean();
                  }}
                  className="min-h-[36px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="flex-1 text-left">Dọn trùng lặp</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeOnMobile();
                    handleAutoClassifyAllImages();
                  }}
                  disabled={isProcessing}
                  className="min-h-[36px] bg-purple-600 hover:bg-purple-700 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="flex-1 text-left">Phân loại TM</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide">
                Xuất / Nhập &amp; Đồng bộ Drive
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    closeOnMobile();
                    handleExportZip('all');
                  }}
                  disabled={isProcessing}
                  className="min-h-[36px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex-1 text-left">Tải ZIP Tất cả</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
                </button>

                {filterGrade !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => {
                      closeOnMobile();
                      handleExportZip(filterGrade);
                    }}
                    disabled={isProcessing}
                    className="min-h-[36px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 disabled:opacity-60 px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span className="flex-1 text-left">ZIP Khối {filterGrade}</span>
                  </button>
                ) : onOpenCloudSync ? (
                  <button
                    type="button"
                    onClick={() => {
                      closeOnMobile();
                      onOpenCloudSync();
                    }}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      cloudSyncConnected
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        : 'bg-sky-600 hover:bg-sky-700 text-white'
                    }`}
                  >
                    {cloudSyncing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="flex-1 text-left">
                      {cloudSyncConnected ? 'Drive ✓' : 'Đồng bộ Drive'}
                    </span>
                  </button>
                ) : null}

                {filterGrade !== 'all' && onOpenCloudSync && (
                  <button
                    type="button"
                    onClick={() => {
                      closeOnMobile();
                      onOpenCloudSync();
                    }}
                    className={`col-span-2 min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      cloudSyncConnected
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        : 'bg-sky-600 hover:bg-sky-700 text-white'
                    }`}
                  >
                    {cloudSyncing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{cloudSyncConnected ? 'Đã đồng bộ Google Drive ✓' : 'Đồng bộ Google Drive'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    closeOnMobile();
                    handleExportJson();
                  }}
                  className="min-h-[36px] bg-slate-800 hover:bg-slate-900 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer tabular-nums"
                >
                  <FileJson className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex-1 text-left">Xuất JSON ({images.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeOnMobile();
                    jsonInputRef.current?.click();
                  }}
                  className="min-h-[36px] bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex-1 text-left">Nhập JSON</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </FloatingToolsDrawer>

      {/* Top Banner Toolbar */}
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="text-blue-600 w-5 h-5 shrink-0" />
                <span>
                  {singleGradeFocus && focusedGrade
                    ? `Thư Viện Ảnh SGK · Khối ${focusedGrade} (${countByGrade(String(focusedGrade))} ảnh)`
                    : `Thư Viện Ảnh SGK (${images.length} ảnh)`}
                </span>
              </h2>
              <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                · IndexedDB
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-0.5 line-clamp-1">
              Khối lớp &gt; Chủ đề &gt; Bài học &gt; Động tác &gt; Luyện tập &gt; Vận dụng
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full xl:w-[540px] shrink-0">
            {isAdminOwner && onPublishLibraryToRepo && repoSyncState && (
              <button
                type="button"
                onClick={onPublishLibraryToRepo}
                disabled={repoSyncState.phase === 'syncing' || repoSyncState.phase === 'checking'}
                title="Đồng bộ trực tiếp toàn bộ ảnh lên đám mây Firebase để mọi giáo viên truy cập trên Vercel đều thấy ngay lập tức"
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer disabled:opacity-75 ${
                  repoSyncState.phase === 'synced'
                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                    : repoSyncState.phase === 'needs_admin_auth'
                      ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-xs'
                      : repoSyncState.phase === 'error'
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
                }`}
              >
                {repoSyncState.phase === 'syncing' || repoSyncState.phase === 'checking' ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span className="truncate">
                      {repoSyncState.progressTotal > 0
                        ? `Đang đồng bộ (${repoSyncState.progressCurrent}/${repoSyncState.progressTotal})`
                        : 'Đang đồng bộ...'}
                    </span>
                  </>
                ) : repoSyncState.phase === 'synced' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">Đã đồng bộ ({repoSyncState.publishedCount})</span>
                  </>
                ) : repoSyncState.phase === 'needs_admin_auth' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Đồng bộ đám mây</span>
                  </>
                ) : repoSyncState.phase === 'error' ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="truncate">Thử đồng bộ lại</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Đồng bộ ({images.length})</span>
                  </>
                )}
              </button>
            )}

            {!isAdminOwner && onPublishLibraryToRepo && (
              <button
                type="button"
                onClick={onPublishLibraryToRepo}
                title="Kiểm tra và tải ảnh SGK mới nhất từ đám mây"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">
                  {repoSyncState?.publishedCount
                    ? `Đám mây (${images.length})`
                    : `Cập nhật kho (${images.length})`}
                </span>
                <RefreshCw className="w-3 h-3 text-emerald-600 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Tải lên hàng loạt ảnh SGK / ZIP');
                  return;
                }
                setIsBatchUploadOpen(true);
              }}
              className="w-full min-h-[40px] bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span className="truncate">Tải Ảnh / ZIP</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
            </button>

            <button
              type="button"
              onClick={toggleTools}
              aria-expanded={isToolsOpen}
              className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                isToolsOpen
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isToolsOpen ? 'Ẩn công cụ' : 'Công cụ Kho Ảnh'}</span>
            </button>
          </div>
        </div>

        {/* Live Cloud Sync Progress / Admin 1-Click Action Banner */}
        {isAdminOwner &&
          repoSyncState &&
          (repoSyncState.phase === 'syncing' ||
            repoSyncState.phase === 'error' ||
            repoSyncState.phase === 'needs_admin_auth') && (
            <div
              className={`px-3 py-2.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                repoSyncState.phase === 'error'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : repoSyncState.phase === 'needs_admin_auth'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {repoSyncState.phase === 'syncing' ? (
                  <RefreshCw className="w-3.5 h-3.5 text-sky-600 animate-spin shrink-0" />
                ) : repoSyncState.phase === 'needs_admin_auth' ? (
                  <Cloud className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                )}
                <span className="font-semibold">
                  {repoSyncState.message || 'Đang đồng bộ ảnh lên đám mây Vercel...'}
                </span>
              </div>
              {repoSyncState.phase === 'needs_admin_auth' && onPublishLibraryToRepo && (
                <button
                  type="button"
                  onClick={onPublishLibraryToRepo}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  Xác nhận Google &amp; Đồng bộ ngay
                </button>
              )}
              {repoSyncState.phase === 'syncing' && repoSyncState.progressTotal > 0 && (
                <div className="w-full sm:w-44 h-2 bg-sky-100 rounded-full overflow-hidden shrink-0">
                  <div
                    className="h-full bg-sky-600 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((repoSyncState.progressCurrent / repoSyncState.progressTotal) * 100))}%`
                    }}
                  />
                </div>
              )}
            </div>
          )}

        {/* Grade Quick Filter Tabs (Hidden in Single-Grade Focus Mode) */}
        {singleGradeFocus && focusedGrade ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2 text-blue-900">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-xs shrink-0">
                Khối {focusedGrade} ({countByGrade(String(focusedGrade))} ảnh)
              </span>
              <span className="text-slate-600 font-medium">
                Đang hiển thị riêng kho ảnh Khối {filterGrade === 'all' ? focusedGrade : filterGrade}
                {Number(filterGrade) >= 6 ? ` (${getEducationLevelShortBadge(Number(filterGrade))})` : ' — các khối khác đã ẩn.'}
              </span>
              {secondaryLibraryGrades.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                  {focusedGrade && filterGrade !== String(focusedGrade) && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterGrade(String(focusedGrade));
                        setSelectedLessonId('all');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] border border-slate-200 transition cursor-pointer"
                    >
                      ← Khối {focusedGrade} (TH)
                    </button>
                  )}
                  {secondaryLibraryGrades.map((g) => {
                    const gStr = String(g);
                    const isAct = filterGrade === gStr;
                    return (
                      <button
                        key={`sec_focus_${g}`}
                        type="button"
                        onClick={() => {
                          setFilterGrade(gStr);
                          setSelectedLessonId('all');
                          setExpandedGrades((prev) => ({ ...prev, [gStr]: true }));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          isAct
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                        }`}
                      >
                        Khối {g} · {getEducationLevelShortBadge(g)} ({countByGrade(gStr)})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-semibold mr-1 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-blue-600" /> Chọn Khối Lớp:
            </span>

            <button
              onClick={() => {
                setFilterGrade('all');
                setSelectedLessonId('all');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition border ${
                filterGrade === 'all'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Tất Cả Khối ({images.length})
            </button>

            {availableLibraryGrades.map((g) => {
              const gStr = String(g);
              const isSecondary = g >= 6;
              const isAct = filterGrade === gStr;
              return (
                <button
                  key={`filter_g_${g}`}
                  onClick={() => {
                    setFilterGrade(gStr);
                    setSelectedLessonId('all');
                    if (isSecondary) {
                      setExpandedGrades((prev) => ({ ...prev, [gStr]: true }));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold transition border whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    isAct
                      ? isSecondary
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : isSecondary
                        ? 'bg-indigo-50/70 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>Khối {g} ({countByGrade(gStr)})</span>
                  {isSecondary && (
                    <span
                      className={`text-[9.5px] px-1 py-0.2 rounded font-extrabold ${
                        isAct ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {getEducationLevelShortBadge(g)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Sub-folder Quick Filter Buttons (6 chuẩn SGK) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-semibold mr-1 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-purple-600" /> 6 Thư Mục Con:
          </span>

          <button
            onClick={() => setSelectedSubFolder('all')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition border text-[11px] ${
              selectedSubFolder === 'all'
                ? 'bg-slate-800 text-white border-slate-800 shadow-2xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Tất cả thư mục
          </button>

          <button
            onClick={() => setSelectedSubFolder('khoiDong')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition border text-[11px] ${
              selectedSubFolder === 'khoiDong'
                ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
            }`}
          >
            ⚡ Khởi Động Chung
          </button>

          <button
            onClick={() => setSelectedSubFolder('troChoiKhoiDong')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition border text-[11px] ${
              selectedSubFolder === 'troChoiKhoiDong'
                ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                : 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
            }`}
          >
            🔥 Trò Chơi Khởi Động
          </button>

          <button
            onClick={() => setSelectedSubFolder('kyThuat')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition border text-[11px] ${
              selectedSubFolder === 'kyThuat'
                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
            }`}
          >
            🏃 Động Tác Kỹ Thuật
          </button>

          <button
            onClick={() => setSelectedSubFolder('luyenTap')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition border text-[11px] ${
              selectedSubFolder === 'luyenTap'
                ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
            }`}
          >
            👥 Luyện Tập (Nhóm / Tổ)
          </button>

          <button
            onClick={() => setSelectedSubFolder('troChoi')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition border text-[11px] ${
              selectedSubFolder === 'troChoi'
                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
            }`}
          >
            🎮 Trò Chơi Vận Động
          </button>

          <button
            onClick={() => setSelectedSubFolder('vanDung')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition border text-[11px] ${
              selectedSubFolder === 'vanDung'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            🎯 Vận Dụng Thực Tế
          </button>
        </div>

        {/* Batch Operations & Selection Bar */}
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleToggleSelectAll(selectedCount !== images.length)}
              className="flex items-center gap-2 font-bold text-slate-700 hover:text-blue-600 transition"
            >
              {selectedCount === images.length && images.length > 0 ? (
                <CheckSquare className="w-4 h-4 text-blue-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>Chọn tất cả ({selectedCount}/{images.length} đã chọn)</span>
            </button>

            {selectedCount > 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (isGuest && onRequireAuth) {
                      onRequireAuth('Xóa hàng loạt hình ảnh');
                      return;
                    }
                    setIsConfirmDeleteOpen(true);
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition shadow-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa {selectedCount} ảnh</span>
                </button>

                <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 text-[11px]">
                  <span className="text-slate-500 font-semibold px-1">Chuyển sang:</span>
                  {(['1', '2', '3', '4', '5'] as const).map((gVal) => (
                    <button
                      key={gVal}
                      onClick={() => handleBatchMoveGrade(gVal)}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-blue-100 hover:text-blue-700 rounded font-bold whitespace-nowrap shrink-0"
                    >
                      Khối {gVal}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleBatchProcess('crop')}
              disabled={selectedCount === 0}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 shadow-2xs"
            >
              <Crop className="w-3.5 h-3.5" /> Cắt căn lề
            </button>
            <button
              onClick={() => handleBatchProcess('remove-bg')}
              disabled={selectedCount === 0}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 shadow-2xs"
            >
              <Scissors className="w-3.5 h-3.5" /> Tách nền
            </button>
            <button
              onClick={() => handleBatchProcess('watermark')}
              disabled={selectedCount === 0}
              className="bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" /> Tăng nét
            </button>
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="relative pt-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên động tác, chủ đề, bài học, lượng vận động..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 p-2 focus:border-blue-500 focus:outline-none text-xs"
          />
        </div>
      </div>

      {/* Main Content Area: Left Hierarchical Folder Tree + Right Images Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
        {/* Mobile Collapsible Tree Trigger (keeps initial mobile paint & scroll super fast) */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileTreeOpen((v) => !v)}
            className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Cây Thư Mục Bài Học SGK</span>
            </span>
            <span className="text-[11px] font-bold text-blue-600 flex items-center gap-1">
              {isMobileTreeOpen ? 'Thu gọn' : 'Mở chọn bài'}
              {isMobileTreeOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </span>
          </button>
        </div>

        {/* Left: Tree Directory Sidebar */}
        <div
          className={`${
            isMobileTreeOpen ? 'flex' : 'hidden lg:flex'
          } lg:col-span-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex-col max-h-[540px] lg:max-h-[800px]`}
        >
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
            <h3 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
              <FolderTree className="w-4 h-4 text-blue-600" />
              <span>CÂY THƯ MỤC BÀI HỌC SGK</span>
            </h3>
            {(filterGrade !== 'all' || selectedLessonId !== 'all' || selectedSubFolder !== 'all') && (
              <button
                onClick={() => {
                  setFilterGrade('all');
                  setSelectedLessonId('all');
                  setSelectedSubFolder('all');
                }}
                className="text-[10px] text-blue-600 hover:underline font-semibold flex items-center gap-0.5"
              >
                <X className="w-3 h-3" /> Hiện tất cả
              </button>
            )}
          </div>
          <p className="text-[10.5px] text-slate-500 mb-2 flex items-center gap-1 leading-snug">
            <Edit3 className="w-3 h-3 text-blue-500 shrink-0" />
            <span>Bấm biểu tượng bút hoặc nháy đúp vào tên trò chơi / bài học để đổi tên thủ công khớp SGK.</span>
          </p>

          {/* Root: Tất cả */}
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 text-xs pr-1">
            <div
              onClick={() => {
                setFilterGrade('all');
                setSelectedLessonId('all');
                setSelectedSubFolder('all');
              }}
              className={`p-2 rounded-xl cursor-pointer font-bold flex items-center justify-between transition ${
                filterGrade === 'all' && selectedLessonId === 'all' && selectedSubFolder === 'all'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4" />
                <span>Tất cả hình ảnh thư viện</span>
              </div>
              <span className="text-[10px] opacity-85 bg-white/20 px-1.5 py-0.5 rounded font-bold tabular-nums">
                {images.length}
              </span>
            </div>

            {/* Tree Nodes by Grade: Primary 1–5 + Imported THCS (6–9) & THPT (10–12) */}
            {availableLibraryGrades.map((g) => {
              const gradeStr = String(g);
              const isGradeExpanded = !!expandedGrades[gradeStr];
              const isGradeActive = filterGrade === gradeStr && selectedLessonId === 'all';
              const gradeLessons = effectiveTree.filter((f) => f.grade === g);
              const gCount = countByGrade(gradeStr);
              const isSecondary = g >= 6;
              const importedMeta = importedBooksMap[gradeStr]?.meta;

              return (
                <div key={`grade_${g}`} className="space-y-1 pt-1">
                  {/* Grade Header */}
                  <div
                    className={`p-2 rounded-xl flex items-center justify-between cursor-pointer transition ${
                      isGradeActive
                        ? isSecondary
                          ? 'bg-indigo-50 border border-indigo-300 text-indigo-900 font-bold'
                          : 'bg-blue-50 border border-blue-300 text-blue-900 font-bold'
                        : 'hover:bg-slate-100 text-slate-800 font-semibold'
                    }`}
                  >
                    <div
                      className="flex items-center gap-1.5 flex-1 min-w-0"
                      onClick={() => {
                        setFilterGrade(gradeStr);
                        setSelectedLessonId('all');
                      }}
                    >
                      <BookOpen className={`w-4 h-4 shrink-0 ${isSecondary ? 'text-indigo-600' : 'text-blue-600'}`} />
                      <span className="text-xs font-bold uppercase truncate">Khối Lớp {g}</span>
                      {isSecondary && (
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 font-extrabold shrink-0">
                          {getEducationLevelShortBadge(g)}
                        </span>
                      )}
                      {importedMeta && (
                        <span className="text-[9.5px] text-slate-400 truncate hidden sm:inline">
                          · {gradeLessons.length} bài
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold tabular-nums">
                        {gCount} ảnh
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleGradeExpand(gradeStr);
                        }}
                        className="p-1 hover:bg-slate-200 rounded"
                      >
                        {isGradeExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Lessons Under this Grade */}
                  {isGradeExpanded && (
                    <div className="pl-3 border-l-2 border-slate-200 space-y-1.5 ml-2">
                      {gradeLessons.map((lesson) => {
                        const isLessonExpanded = !!expandedLessons[lesson.id];
                        const isLessonActive = selectedLessonId === lesson.id && selectedSubFolder === 'all';
                        const lCount = countByLesson(lesson.id);
                        const warmupGameTitle =
                          lesson.subFolders.troChoiKhoiDong.items[0]?.gameName || 'Trò chơi khởi động';
                        const practiceGameTitle =
                          lesson.subFolders.troChoi.items[0]?.gameName || 'Trò chơi vận động';
                        const hasCustomOverride = Boolean(
                          treeOverridesMap[lesson.id] && Object.keys(treeOverridesMap[lesson.id]).length > 0
                        );
                        const isEditingLessonName =
                          inlineTreeEdit?.lessonId === lesson.id && inlineTreeEdit.field === 'lessonName';
                        const isEditingWarmup =
                          inlineTreeEdit?.lessonId === lesson.id && inlineTreeEdit.field === 'warmupGame';
                        const isEditingPractice =
                          inlineTreeEdit?.lessonId === lesson.id && inlineTreeEdit.field === 'practiceGame';

                        return (
                          <div key={lesson.id} className="space-y-1">
                            {/* Lesson Node */}
                            {isEditingLessonName ? (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="p-1 rounded-lg bg-white border border-blue-400 flex items-center gap-1 shadow-2xs"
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
                                  className="flex-1 min-w-0 text-[11px] font-semibold text-slate-900 px-1.5 py-0.5 focus:outline-none"
                                  placeholder="Nhập tên bài học..."
                                />
                                <button
                                  type="button"
                                  onClick={handleCommitInlineTreeEdit}
                                  title="Lưu"
                                  className="p-1 rounded bg-blue-600 text-white shrink-0"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInlineTreeEdit(null)}
                                  title="Hủy"
                                  className="p-1 rounded bg-slate-100 text-slate-600 shrink-0"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div
                                className={`group p-1.5 rounded-lg flex items-center justify-between cursor-pointer transition text-[11px] ${
                                  isLessonActive
                                    ? 'bg-blue-100/70 text-blue-900 font-bold'
                                    : 'hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <div
                                  className="flex items-center gap-1.5 flex-1 truncate"
                                  onClick={() => {
                                    setFilterGrade(gradeStr);
                                    setSelectedLessonId(lesson.id);
                                    setSelectedSubFolder('all');
                                  }}
                                  onDoubleClick={(e) =>
                                    handleStartInlineTreeEdit(e, lesson.id, 'lessonName', lesson.lessonName)
                                  }
                                  title={lesson.lessonName}
                                >
                                  <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                  <span className="truncate">{lesson.lessonName}</span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {hasCustomOverride && (
                                    <button
                                      type="button"
                                      onClick={(e) => handleResetLessonOverride(e, lesson.id)}
                                      title="Khôi phục tên gốc cho bài học này"
                                      className="p-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-800"
                                    >
                                      <RotateCcw className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      handleStartInlineTreeEdit(e, lesson.id, 'lessonName', lesson.lessonName)
                                    }
                                    title="Đổi tên bài học thủ công"
                                    className="p-0.5 rounded text-slate-400 hover:text-blue-700 hover:bg-blue-100 opacity-0 group-hover:opacity-100 transition"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                  <span className="text-[9px] px-1 bg-slate-100 text-slate-600 rounded font-semibold">
                                    {lCount}
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleLessonExpand(lesson.id);
                                    }}
                                    className="p-0.5 hover:bg-slate-200 rounded"
                                  >
                                    {isLessonExpanded ? (
                                      <ChevronDown className="w-3 h-3 text-slate-400" />
                                    ) : (
                                      <ChevronRight className="w-3 h-3 text-slate-400" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* 6 Standard Sub-folders inside each Lesson */}
                            {isLessonExpanded && (
                              <div className="pl-4 space-y-0.5 text-[10.5px]">
                                {/* 1. Khởi động chung */}
                                <div
                                  onClick={() => {
                                    setFilterGrade(gradeStr);
                                    setSelectedLessonId(lesson.id);
                                    setSelectedSubFolder('khoiDong');
                                  }}
                                  className={`p-1 rounded cursor-pointer flex items-center justify-between transition ${
                                    selectedLessonId === lesson.id && selectedSubFolder === 'khoiDong'
                                      ? 'bg-sky-600 text-white font-bold'
                                      : 'hover:bg-sky-50 text-slate-600'
                                  }`}
                                >
                                  <span>⚡ Khởi động chung</span>
                                  <span className="text-[9px] opacity-80 font-semibold tabular-nums">
                                    {countBySubFolder(lesson.id, 'khoiDong')}
                                  </span>
                                </div>

                                {/* 2. Trò chơi khởi động (Hiển thị tên + Sửa thủ công trực tiếp) */}
                                {isEditingWarmup ? (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="p-1.5 rounded bg-white border border-purple-400 shadow-2xs space-y-1"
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
                                      className="w-full px-1.5 py-0.5 border border-slate-300 rounded text-[10.5px] font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
                                      placeholder="Tên trò chơi khởi động..."
                                    />
                                    <div className="flex items-center justify-end gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setInlineTreeEdit(null)}
                                        className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-semibold"
                                      >
                                        Hủy
                                      </button>
                                      <button
                                        type="button"
                                        onClick={handleCommitInlineTreeEdit}
                                        className="px-1.5 py-0.5 rounded bg-purple-600 text-white text-[9.5px] font-bold flex items-center gap-0.5"
                                      >
                                        <Check className="w-2.5 h-2.5" /> Lưu
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => {
                                      setFilterGrade(gradeStr);
                                      setSelectedLessonId(lesson.id);
                                      setSelectedSubFolder('troChoiKhoiDong');
                                    }}
                                    onDoubleClick={(e) =>
                                      handleStartInlineTreeEdit(e, lesson.id, 'warmupGame', warmupGameTitle)
                                    }
                                    className={`group p-1 rounded cursor-pointer flex items-center justify-between gap-1 transition ${
                                      selectedLessonId === lesson.id && selectedSubFolder === 'troChoiKhoiDong'
                                        ? 'bg-purple-600 text-white font-bold'
                                        : 'hover:bg-purple-50 text-slate-600'
                                    }`}
                                  >
                                    <span
                                      className="truncate"
                                      title={`Trò chơi khởi động: ${warmupGameTitle} (Nháy đúp hoặc bấm bút để đổi tên)`}
                                    >
                                      🔥 TC khởi động: <strong>{warmupGameTitle}</strong>
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span className="text-[9px] opacity-80 font-semibold tabular-nums">
                                        {countBySubFolder(lesson.id, 'troChoiKhoiDong')}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) =>
                                          handleStartInlineTreeEdit(e, lesson.id, 'warmupGame', warmupGameTitle)
                                        }
                                        title="Đổi tên Trò chơi khởi động khớp SGK"
                                        className={`p-0.5 rounded transition ${
                                          selectedLessonId === lesson.id && selectedSubFolder === 'troChoiKhoiDong'
                                            ? 'text-purple-100 hover:bg-purple-700'
                                            : 'text-purple-600 hover:bg-purple-100'
                                        }`}
                                      >
                                        <Edit3 className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* 3. Kỹ thuật động tác */}
                                <div
                                  onClick={() => {
                                    setFilterGrade(gradeStr);
                                    setSelectedLessonId(lesson.id);
                                    setSelectedSubFolder('kyThuat');
                                  }}
                                  className={`p-1 rounded cursor-pointer flex items-center justify-between transition ${
                                    selectedLessonId === lesson.id && selectedSubFolder === 'kyThuat'
                                      ? 'bg-blue-600 text-white font-bold'
                                      : 'hover:bg-blue-50 text-slate-600'
                                  }`}
                                >
                                  <span>🏃 Động tác kỹ thuật</span>
                                  <span className="text-[9px] opacity-80 font-semibold tabular-nums">
                                    {countBySubFolder(lesson.id, 'kyThuat')}
                                  </span>
                                </div>

                                {/* 4. Luyện tập */}
                                <div
                                  onClick={() => {
                                    setFilterGrade(gradeStr);
                                    setSelectedLessonId(lesson.id);
                                    setSelectedSubFolder('luyenTap');
                                  }}
                                  className={`p-1 rounded cursor-pointer flex items-center justify-between transition ${
                                    selectedLessonId === lesson.id && selectedSubFolder === 'luyenTap'
                                      ? 'bg-amber-600 text-white font-bold'
                                      : 'hover:bg-amber-50 text-slate-600'
                                  }`}
                                >
                                  <span>👥 Luyện tập (Nhóm/Tổ)</span>
                                  <span className="text-[9px] opacity-80 font-semibold tabular-nums">
                                    {countBySubFolder(lesson.id, 'luyenTap')}
                                  </span>
                                </div>

                                {/* 5. Trò chơi vận động (Hiển thị tên + Sửa thủ công trực tiếp) */}
                                {isEditingPractice ? (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="p-1.5 rounded bg-white border border-rose-400 shadow-2xs space-y-1"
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
                                      className="w-full px-1.5 py-0.5 border border-slate-300 rounded text-[10.5px] font-semibold text-slate-900 focus:outline-none focus:border-rose-500"
                                      placeholder="Tên trò chơi vận động..."
                                    />
                                    <div className="flex items-center justify-end gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setInlineTreeEdit(null)}
                                        className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-semibold"
                                      >
                                        Hủy
                                      </button>
                                      <button
                                        type="button"
                                        onClick={handleCommitInlineTreeEdit}
                                        className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9.5px] font-bold flex items-center gap-0.5"
                                      >
                                        <Check className="w-2.5 h-2.5" /> Lưu
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => {
                                      setFilterGrade(gradeStr);
                                      setSelectedLessonId(lesson.id);
                                      setSelectedSubFolder('troChoi');
                                    }}
                                    onDoubleClick={(e) =>
                                      handleStartInlineTreeEdit(e, lesson.id, 'practiceGame', practiceGameTitle)
                                    }
                                    className={`group p-1 rounded cursor-pointer flex items-center justify-between gap-1 transition ${
                                      selectedLessonId === lesson.id && selectedSubFolder === 'troChoi'
                                        ? 'bg-rose-600 text-white font-bold'
                                        : 'hover:bg-rose-50 text-slate-600'
                                    }`}
                                  >
                                    <span
                                      className="truncate"
                                      title={`Trò chơi vận động: ${practiceGameTitle} (Nháy đúp hoặc bấm bút để đổi tên)`}
                                    >
                                      🎮 TC vận động: <strong>{practiceGameTitle}</strong>
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span className="text-[9px] opacity-80 font-semibold tabular-nums">
                                        {countBySubFolder(lesson.id, 'troChoi')}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) =>
                                          handleStartInlineTreeEdit(e, lesson.id, 'practiceGame', practiceGameTitle)
                                        }
                                        title="Đổi tên Trò chơi vận động khớp SGK"
                                        className={`p-0.5 rounded transition ${
                                          selectedLessonId === lesson.id && selectedSubFolder === 'troChoi'
                                            ? 'text-rose-100 hover:bg-rose-700'
                                            : 'text-rose-600 hover:bg-rose-100'
                                        }`}
                                      >
                                        <Edit3 className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* 6. Vận dụng */}
                                <div
                                  onClick={() => {
                                    setFilterGrade(gradeStr);
                                    setSelectedLessonId(lesson.id);
                                    setSelectedSubFolder('vanDung');
                                  }}
                                  className={`p-1 rounded cursor-pointer flex items-center justify-between transition ${
                                    selectedLessonId === lesson.id && selectedSubFolder === 'vanDung'
                                      ? 'bg-emerald-600 text-white font-bold'
                                      : 'hover:bg-emerald-50 text-slate-600'
                                  }`}
                                >
                                  <span>🎯 Vận dụng thực tế</span>
                                  <span className="text-[9px] opacity-80 font-semibold tabular-nums">
                                    {countBySubFolder(lesson.id, 'vanDung')}
                                  </span>
                                </div>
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
        </div>

        {/* Right: Images Grid View */}
        <div className="lg:col-span-8 space-y-4">
          {/* Active Tree Path Breadcrumb & Sort Controls */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-slate-800 min-w-0">
              <FolderOpen className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-blue-900 truncate">{activeBreadcrumbText}</span>
              <span className="text-slate-400 font-normal shrink-0">({filteredImages.length} ảnh)</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as LibrarySortMode)}
                  className="text-[11px] font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                  title="Chọn cách sắp xếp hình ảnh khi duyệt cây thư mục"
                >
                  <option value="sgk">Thứ tự chuẩn cây SGK</option>
                  <option value="page">Trang SGK tăng dần</option>
                  <option value="title">Tên hình ảnh (A → Z)</option>
                  <option value="newest">Mới cập nhật nhất</option>
                </select>
              </div>

              {filteredImages.some((it) => typeof it.sortOrder === 'number') && (
                <button
                  type="button"
                  onClick={handleResetFolderSortOrder}
                  className="text-[11px] font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 rounded-lg flex items-center gap-1 transition"
                  title="Khôi phục thứ tự mặc định theo mục & số trang SGK"
                >
                  <RotateCcw className="w-3 h-3" /> Chuẩn SGK
                </button>
              )}

              {(filterGrade !== 'all' || selectedLessonId !== 'all' || selectedSubFolder !== 'all') && (
                <button
                  onClick={() => {
                    setFilterGrade('all');
                    setSelectedLessonId('all');
                    setSelectedSubFolder('all');
                  }}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 underline"
                >
                  Quay lại tất cả
                </button>
              )}
            </div>
          </div>

          {filteredImages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-slate-400 text-xs space-y-3">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                <FolderOpen className="w-6 h-6" />
              </div>
              <p className="font-bold text-slate-700 text-sm">Thư mục này chưa có hình ảnh nào.</p>
              <p className="text-slate-500 max-w-md mx-auto">
                Hãy mở tab <strong>"1. Quét & Bóc Tách SGK"</strong>, chọn trang sách của Khối {filterGrade === 'all' ? '1, 2, 3, 4 hoặc 5' : filterGrade} và dùng chuột quét vùng ảnh để tự động lưu vào đây.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {displayedImages.map((img, visibleIdx) => (
                  <ImageLibraryCard
                    key={img.id}
                    img={img}
                    visibleIdx={visibleIdx}
                    isSelected={selectedIds.has(img.id)}
                    canReorder={sortMode === 'sgk'}
                    totalFiltered={filteredImages.length}
                    badge={folderBadge(img.folder, img.category)}
                    isGuest={isGuest}
                    canDownloadHighQuality={canDownloadHighQuality}
                    onToggleSelect={handleToggleSelectOne}
                    onReorder={handleReorderFilteredImage}
                    onDelete={handleDeleteSingleImage}
                    onEdit={setEditingImageItem}
                    onUpdateMeta={handleUpdateImageMetadata}
                    onOpenImageToImage={(targetImg) => {
                      if (onOpenAiRecreate) {
                        onOpenAiRecreate(targetImg);
                      } else {
                        showToast('Vui lòng mở mục Học Liệu GDTC ở thanh công cụ để tái tạo ảnh AI.');
                      }
                    }}
                    onOpenSmartClean={onOpenSmartClean}
                    onDownloadPng={handleDownloadSinglePng}
                    onDownloadHighQuality={handleDownloadHighQuality}
                    onAnalyzeVision={onAnalyzeVision}
                    onOpenStudio={setStudioRefImage}
                    onOpenSelectCell={onOpenSelectCellModal}
                    onRequireAuth={onRequireAuth}
                  />
                ))}
              </div>

              {visibleCount < filteredImages.length && (
                <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2.5 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 24)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
                  >
                    Xem thêm {Math.min(24, filteredImages.length - visibleCount)} ảnh (đang hiện {displayedImages.length}/{filteredImages.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredImages.length)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Hiện tất cả ({filteredImages.length})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Bulk Deletion */}
      {isConfirmDeleteOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-3 bg-red-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Xác nhận xóa hàng loạt</h3>
                <p className="text-xs text-slate-500">Hành động này không thể hoàn tác</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              Bạn có chắc chắn muốn xóa <strong>{selectedCount} hình ảnh</strong> đã chọn khỏi Thư viện ảnh không?
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsConfirmDeleteOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleBatchDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xác nhận xóa {selectedCount} ảnh</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Image Upload Modal */}
      <BatchImageUploadModal
        isOpen={isBatchUploadOpen}
        onClose={() => setIsBatchUploadOpen(false)}
        onImportImages={handleBatchImportImages}
        defaultGrade={filterGrade}
        showToast={showToast}
      />

      {/* Manual Edit Image Metadata Modal */}
      <EditImageModal
        isOpen={!!editingImageItem}
        onClose={() => setEditingImageItem(null)}
        imageItem={editingImageItem}
        onSave={handleSaveEditedImage}
        showToast={showToast}
      />

      {/* Formation Studio from Reference Game Photo Modal */}
      {studioRefImage && (
        <FormationStudioModal
          isOpen={true}
          onClose={() => setStudioRefImage(null)}
          targetRowIndex={studioRefImage.folder === 'troChoiKhoiDong' ? 0 : 3}
          libraryImages={images}
          grade={Number(studioRefImage.grade) || 1}
          initialReferenceImage={studioRefImage}
          openReferencePanelInitially={true}
          onSaveToLibrary={(customFormation) => {
            saveCustomFormationToStorage(customFormation);
            showToast(`💾 Đã lưu sơ đồ "${customFormation.name}" vào Kho Sơ Đồ!`);
          }}
          onApplyFormationToRow={(rowIdx, customFormation) => {
            saveCustomFormationToStorage(customFormation);
            setStudioRefImage(null);
            showToast(
              `✨ Đã lưu sơ đồ "${customFormation.name}" vào Kho Sơ Đồ (Dòng ${rowIdx + 1})! Mở Kho Sơ Đồ ở giáo án để chèn vào Cột 4.`
            );
          }}
        />
      )}
      {/* Asset Binding Manager Modal */}
      <AssetBindingManagerModal
        isOpen={isBindingManagerOpen}
        onClose={() => setIsBindingManagerOpen(false)}
        images={images}
        initialGrade={(filterGrade === 'all' ? '1' : filterGrade) as any}
        showToast={showToast}
      />

      {/* Trial Lock Modal for High-Quality Image Downloads */}
      <HdDownloadLockedModal
        isOpen={Boolean(lockedDownloadItem)}
        onClose={() => setLockedDownloadItem(null)}
        imageTitle={lockedDownloadItem?.title}
        onDownloadStandard={
          lockedDownloadItem
            ? () => {
                handleDownloadSinglePng(lockedDownloadItem);
              }
            : undefined
        }
        onOpenContactUpgrade={onOpenContactUpgrade}
      />
    </div>
  );
};
