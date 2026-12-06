import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Upload,
  Image as ImageIcon,
  LayoutGrid,
  Compass,
  Search,
  Check,
  Plus,
  Sparkles,
  Palette,
  BookOpen,
} from 'lucide-react';
import { DiagramAttachment, SgkImageItem } from '../types/gdtc';
import {
  FormationDiagram,
  getSavedCustomFormations,
  standardFormationDiagrams,
} from '../data/formationDiagrams';
import {
  buildEducationalVisualSvg,
  svgToDataUri,
  VisualDiagramKind,
} from '../utils/slideVisualGenerator';

export interface SecondaryMediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  level: 'thcs' | 'thpt';
  activityLabel: string;
  sportHint?: string;
  libraryImages?: SgkImageItem[];
  onOpenFormationStudio?: () => void;
  onSelect: (attachment: DiagramAttachment) => void;
}

type PickerTab = 'courts' | 'formations' | 'sgk_library' | 'upload';

interface CourtDiagramPreset {
  kind: VisualDiagramKind;
  title: string;
  category: string;
  keywords: string;
}

const COURT_DIAGRAM_PRESETS: CourtDiagramPreset[] = [
  {
    kind: 'volleyball_court',
    title: 'Sơ đồ sân Bóng chuyền (9m × 18m & vạch 3m)',
    category: 'Bóng chuyền',
    keywords: 'bong chuyen luoi dem chuyen phat bong',
  },
  {
    kind: 'badminton_court',
    title: 'Sơ đồ sân Cầu lông & hướng di chuyển 4 góc',
    category: 'Cầu lông',
    keywords: 'cau long vot luoi phat cau dap cau',
  },
  {
    kind: 'football_pitch',
    title: 'Sơ đồ sân Bóng đá & bài tập chuyền – dẫn bóng',
    category: 'Bóng đá',
    keywords: 'bong da san co dan bong sut cau mon',
  },
  {
    kind: 'basketball_court',
    title: 'Sơ đồ sân Bóng rổ & khu vực ném rổ',
    category: 'Bóng rổ',
    keywords: 'bong ro nem ro hai buoc len ro dan bong',
  },
  {
    kind: 'shuttlecock_court',
    title: 'Sơ đồ sân Đá cầu & cự li tâng – chuyền cầu',
    category: 'Đá cầu',
    keywords: 'da cau tang cau mu ban chan luoi',
  },
  {
    kind: 'sprint_track',
    title: 'Sơ đồ đường chạy cự li ngắn & Xuất phát',
    category: 'Điền kinh',
    keywords: 'chay cu li ngan xuat phat chay nhanh chay ben',
  },
  {
    kind: 'long_jump',
    title: 'Sơ đồ khu vực Nhảy xa & Giậm nhảy hố cát',
    category: 'Điền kinh',
    keywords: 'nhay xa giam nhay ho cat kieu ngoi uon than',
  },
  {
    kind: 'high_jump',
    title: 'Sơ đồ khu vực Nhảy cao kiểu bước qua',
    category: 'Điền kinh',
    keywords: 'nhay cao buoc qua xa ngang',
  },
  {
    kind: 'warmup_circle',
    title: 'Sơ đồ đội hình Khởi động vòng tròn',
    category: 'Đội hình chung',
    keywords: 'khoi dong vong tron xoay khop',
  },
  {
    kind: 'calisthenics_4rows',
    title: 'Sơ đồ đội hình 4 hàng ngang so le (1 sải tay)',
    category: 'Đội hình chung',
    keywords: '4 hang ngang so le tap dong loat the duc',
  },
  {
    kind: 'relay_game',
    title: 'Sơ đồ đội hình Trò chơi vận động – Thi đua tiếp sức',
    category: 'Trò chơi',
    keywords: 'tro choi thi dua tiep suc doi hinh',
  },
  {
    kind: 'cooldown_breathe',
    title: 'Sơ đồ đội hình Thả lỏng – Hồi tĩnh cuối buổi',
    category: 'Hồi tĩnh',
    keywords: 'hoi tinh tha long hit tho xuong lop',
  },
];

const FORMATION_PHASE_LABELS: Record<string, string> = {
  all: 'Tất cả',
  nhan_lop: 'Nhận lớp',
  khoi_dong: 'Khởi động',
  tap_mau: 'Quan sát mẫu',
  dong_loat: 'Tập đồng loạt',
  to_nhom: 'Chia tổ/nhóm',
  cap_doi: 'Tập cặp đôi',
  thi_dua: 'Thi đua',
  tro_choi: 'Trò chơi',
  hoi_tinh: 'Hồi tĩnh',
  xuong_lop: 'Xuống lớp',
};

function resizeUploadedImage(file: File, maxDimension = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) {
        reject(new Error('Tệp ảnh trống.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth || 800;
          const h = img.naturalHeight || 600;
          const ratio = Math.min(1, maxDimension / Math.max(w, h));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(120, Math.round(w * ratio));
          canvas.height = Math.max(120, Math.round(h * ratio));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          const isPng = file.type === 'image/png';
          if (!isPng) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(
            isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85)
          );
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const SecondaryMediaPickerModal: React.FC<SecondaryMediaPickerModalProps> = ({
  isOpen,
  onClose,
  level,
  activityLabel,
  sportHint,
  libraryImages = [],
  onOpenFormationStudio,
  onSelect,
}) => {
  const [activeTab, setActiveTab] = useState<PickerTab>('courts');
  const [searchQuery, setSearchQuery] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<string>('all');
  const [customCaption, setCustomCaption] = useState('');
  const [selectedPreview, setSelectedPreview] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  // Reset selection when reopened
  useEffect(() => {
    if (isOpen) {
      setSelectedPreview(null);
      setCustomCaption('');
      setUploadError(null);
      setSearchQuery('');
    }
  }, [isOpen]);

  const courtDiagrams = useMemo(() => {
    const sportLower = (sportHint || '').toLowerCase();
    const list = COURT_DIAGRAM_PRESETS.map((preset) => {
      const svg = buildEducationalVisualSvg(preset.kind, level, preset.title);
      return {
        ...preset,
        url: svgToDataUri(svg),
        isRecommended:
          Boolean(sportLower) &&
          (preset.category.toLowerCase().includes(sportLower) ||
            preset.keywords.includes(sportLower.replace(/[^a-z0-9]/g, ' '))),
      };
    });
    // Float sport-matching diagram to the top
    return list.sort((a, b) => Number(b.isRecommended) - Number(a.isRecommended));
  }, [level, sportHint]);

  const allFormations = useMemo<FormationDiagram[]>(() => {
    const custom = getSavedCustomFormations();
    // Deduplicate standard formations by name + phase so the grid stays clean
    const seen = new Set<string>();
    const combined: FormationDiagram[] = [];
    for (const item of [...custom, ...standardFormationDiagrams]) {
      const key = `${item.phase}__${item.name.trim().toLowerCase()}`;
      if (!seen.has(key) && item.svgDataUrl) {
        seen.add(key);
        combined.push(item);
      }
    }
    return combined;
  }, [isOpen]);

  const filteredFormations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allFormations.filter((item) => {
      if (phaseFilter !== 'all' && item.phase !== phaseFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (FORMATION_PHASE_LABELS[item.phase] || '').toLowerCase().includes(q)
      );
    });
  }, [allFormations, phaseFilter, searchQuery]);

  const filteredCourts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return courtDiagrams;
    return courtDiagrams.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [courtDiagrams, searchQuery]);

  const filteredSgkImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = libraryImages.filter((img) => Boolean(img?.imgUrl));
    if (!q) return list.slice(0, 60);
    return list
      .filter(
        (img) =>
          (img.title || '').toLowerCase().includes(q) ||
          (img.category || '').toLowerCase().includes(q) ||
          (img.lessonTitle || '').toLowerCase().includes(q) ||
          (img.topicTitle || '').toLowerCase().includes(q) ||
          (img.caption || '').toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [libraryImages, searchQuery]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Vui lòng chọn tệp ảnh định dạng JPG, PNG hoặc WebP.');
      return;
    }
    setUploadError(null);
    setIsProcessingUpload(true);
    try {
      const dataUrl = await resizeUploadedImage(file, 960);
      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setSelectedPreview({ url: dataUrl, title: baseTitle || 'Ảnh minh họa kỹ thuật' });
      setCustomCaption(baseTitle || 'Ảnh minh họa kỹ thuật');
    } catch (err: any) {
      setUploadError(err?.message || 'Không thể xử lý tệp ảnh đã chọn.');
    } finally {
      setIsProcessingUpload(false);
    }
  };

  const handleConfirmInsert = () => {
    if (!selectedPreview) return;
    const finalTitle = (customCaption || selectedPreview.title || 'Hình minh họa').trim();
    onSelect({
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      url: selectedPreview.url,
      title: finalTitle,
      userPinned: true,
    });
    onClose();
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const accentBg = level === 'thpt' ? 'bg-teal-700 hover:bg-teal-800' : 'bg-indigo-600 hover:bg-indigo-700';
  const accentRing = level === 'thpt' ? 'border-teal-600 ring-teal-500/20' : 'border-indigo-600 ring-indigo-500/20';
  const accentBadge = level === 'thpt' ? 'bg-teal-100 text-teal-800' : 'bg-indigo-100 text-indigo-800';

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div
          className={`px-4 sm:px-6 py-3.5 text-white flex items-center justify-between gap-3 ${
            level === 'thpt'
              ? 'bg-gradient-to-r from-emerald-800 via-teal-700 to-cyan-700'
              : 'bg-gradient-to-r from-indigo-700 via-blue-700 to-sky-700'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 shrink-0" />
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                Chèn Ảnh Kỹ Thuật &amp; Sơ Đồ Đội Hình / Sân Đấu ({level === 'thpt' ? 'THPT' : 'THCS'})
              </h3>
            </div>
            <p className="text-[11.5px] text-white/85 truncate mt-0.5">
              Đang chèn vào: <strong>{activityLabel}</strong> · Tự động nhúng vào bản in A4 &amp; tệp Word (.DOCX)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer transition"
            aria-label="Đóng cửa sổ chèn ảnh"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('courts')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition cursor-pointer ${
                activeTab === 'courts'
                  ? `${accentBg} text-white border-transparent shadow-xs`
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Sơ đồ Sân đấu &amp; Kĩ thuật ({COURT_DIAGRAM_PRESETS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('formations')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition cursor-pointer ${
                activeTab === 'formations'
                  ? `${accentBg} text-white border-transparent shadow-xs`
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kho Sơ đồ ({allFormations.length})</span>
            </button>

            {libraryImages.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('sgk_library')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition cursor-pointer ${
                  activeTab === 'sgk_library'
                    ? `${accentBg} text-white border-transparent shadow-xs`
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Kho Ảnh SGK ({libraryImages.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition cursor-pointer ${
                activeTab === 'upload'
                  ? `${accentBg} text-white border-transparent shadow-xs`
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Tải ảnh từ máy</span>
            </button>

            {onOpenFormationStudio && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFormationStudio();
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-800 transition cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Studio tự vẽ</span>
              </button>
            )}
          </div>

          {activeTab !== 'upload' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm sân đấu, đội hình..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50/40">
          {activeTab === 'courts' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredCourts.map((item) => {
                const isSelected = selectedPreview?.url === item.url;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => {
                      setSelectedPreview({ url: item.url, title: item.title });
                      setCustomCaption(item.title);
                    }}
                    className={`group text-left bg-white rounded-xl border p-2.5 transition cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? `${accentRing} ring-2 shadow-sm`
                        : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-100">
                      <img
                        src={item.url}
                        alt={item.title}
                        className="w-full h-full object-contain"
                      />
                      {item.isRecommended && (
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-extrabold flex items-center gap-1 shadow-xs">
                          <Sparkles className="w-2.5 h-2.5" />
                          Khớp môn dạy
                        </span>
                      )}
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 leading-snug">
                        {item.title}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${accentBadge}`}>
                        {item.category}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'formations' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(FORMATION_PHASE_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPhaseFilter(key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      phaseFilter === key
                        ? `${accentBg} text-white border-transparent`
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {filteredFormations.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  Không tìm thấy sơ đồ đội hình phù hợp với từ khóa "{searchQuery}".
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredFormations.map((f) => {
                    const isSelected = selectedPreview?.url === f.svgDataUrl;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setSelectedPreview({ url: f.svgDataUrl, title: f.name });
                          setCustomCaption(f.name);
                        }}
                        className={`text-left bg-white rounded-xl border p-2.5 transition cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? `${accentRing} ring-2 shadow-sm`
                            : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                        }`}
                      >
                        <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center p-1">
                          <img
                            src={f.svgDataUrl}
                            alt={f.name}
                            className="max-w-full max-h-full object-contain"
                          />
                          {isSelected && (
                            <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 line-clamp-1">
                            {f.name}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                            {f.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'sgk_library' && (
            <div className="space-y-3">
              {filteredSgkImages.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  Không tìm thấy ảnh SGK phù hợp với từ khóa "{searchQuery}".
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {filteredSgkImages.map((img) => {
                    const isSelected = selectedPreview?.url === img.imgUrl;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => {
                          setSelectedPreview({ url: img.imgUrl, title: img.title || 'Ảnh minh họa' });
                          setCustomCaption(img.title || 'Ảnh minh họa');
                        }}
                        className={`text-left bg-white rounded-xl border p-2 transition cursor-pointer flex flex-col gap-1.5 ${
                          isSelected
                            ? `${accentRing} ring-2 shadow-sm`
                            : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                        }`}
                      >
                        <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center p-1">
                          <img
                            src={img.imgUrl}
                            alt={img.title}
                            loading="lazy"
                            className="max-w-full max-h-full object-contain"
                          />
                          {isSelected && (
                            <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] font-bold text-slate-800 line-clamp-2 leading-snug">
                          {img.title}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="max-w-xl mx-auto py-4 space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-8 text-center bg-white cursor-pointer transition space-y-2.5"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="text-sm font-extrabold text-slate-800">
                  {isProcessingUpload
                    ? 'Đang tối ưu kích thước ảnh...'
                    : 'Bấm để chọn ảnh kỹ thuật / sơ đồ từ máy tính hoặc điện thoại'}
                </div>
                <p className="text-xs text-slate-500">
                  Hỗ trợ JPG, PNG, WebP · Tự động tối ưu độ nét để lưu mượt &amp; xuất chuẩn vào tệp Word (.DOCX)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {uploadError}
                </div>
              )}

              {selectedPreview && (
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-600">Xem trước ảnh đã tải lên:</div>
                  <div className="rounded-xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center max-h-64 p-2">
                    <img
                      src={selectedPreview.url}
                      alt={selectedPreview.title}
                      className="max-h-56 object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with Caption Editor & Confirm */}
        <div className="px-4 sm:px-6 py-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 min-w-0">
            <label className="block text-[10.5px] font-bold text-slate-500 uppercase tracking-wide mb-1">
              Chú thích hiển thị dưới hình trong giáo án &amp; tệp Word
            </label>
            <input
              type="text"
              value={customCaption}
              onChange={(e) => setCustomCaption(e.target.value)}
              disabled={!selectedPreview}
              placeholder={
                selectedPreview
                  ? 'Nhập chú thích hình minh họa...'
                  : 'Chọn một hình ảnh hoặc sơ đồ ở trên trước...'
              }
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
            />
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!selectedPreview}
              onClick={handleConfirmInsert}
              className={`px-4 py-2 rounded-xl text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${accentBg}`}
            >
              <Plus className="w-4 h-4" />
              <span>Chèn vào {activityLabel.split(':')[0]}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
