import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Save,
  Upload,
  Clipboard,
  RotateCcw,
  BookOpen,
  Folder,
  Tag,
  CheckCircle2,
  FileText,
  AlertCircle,
  Sparkles,
  Pin
} from 'lucide-react';
import { SgkImageItem, SubFolderType, ImageCategory } from '../types/gdtc';
import { getEffectiveSgkCurriculumTree, SgkLessonFolder } from '../data/sgkCurriculumTree';
import {
  getAssetBindingRegistry,
  getLessonSlotBindingKey,
  saveLessonSlotBinding,
  removeLessonSlotBinding
} from '../utils/assetBindingRegistry';

interface EditImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageItem: SgkImageItem | null;
  onSave: (updatedItem: SgkImageItem) => void;
  showToast: (msg: string) => void;
}

export const EditImageModal: React.FC<EditImageModalProps> = ({
  isOpen,
  onClose,
  imageItem,
  onSave,
  showToast,
}) => {
  const [title, setTitle] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [grade, setGrade] = useState<string>('1');
  const [folder, setFolder] = useState<SubFolderType>('kyThuat');
  const [page, setPage] = useState<number | string>('');
  const [caption, setCaption] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [pinToAutoMatch, setPinToAutoMatch] = useState(false);
  const [imgUrl, setImgUrl] = useState('');
  const [originalImgUrl, setOriginalImgUrl] = useState('');
  const [isReplaced, setIsReplaced] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const lessonsForGrade: SgkLessonFolder[] = React.useMemo(() => {
    const tree = getEffectiveSgkCurriculumTree();
    return tree.filter((l) => String(l.grade) === String(grade));
  }, [grade]);

  useEffect(() => {
    if (imageItem && isOpen) {
      const gStr = String(imageItem.grade || '1');
      const fVal = imageItem.folder || 'kyThuat';
      const lId = imageItem.lessonId || '';
      setTitle(imageItem.title || '');
      setLessonId(lId);
      setLessonTitle(imageItem.lessonTitle || '');
      setGrade(gStr);
      setFolder(fVal);
      setPage(imageItem.page || '');
      setCaption(imageItem.caption || '');
      setKeywordsText((imageItem.matchKeywords || []).join(', '));
      setImgUrl(imageItem.imgUrl || '');
      setOriginalImgUrl(imageItem.imgUrl || '');
      setIsReplaced(false);

      if (lId) {
        const reg = getAssetBindingRegistry();
        const existingPin = reg.lessonSlots[getLessonSlotBindingKey(Number(gStr), lId, fVal)];
        setPinToAutoMatch(existingPin?.imageId === imageItem.id);
      } else {
        setPinToAutoMatch(false);
      }
    }
  }, [imageItem, isOpen]);

  // Support Ctrl+V paste image directly from clipboard
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            const reader = new FileReader();
            reader.onload = (event) => {
              const base64 = event.target?.result as string;
              if (base64) {
                setImgUrl(base64);
                setIsReplaced(true);
                showToast('✨ Đã dán ảnh mới từ Clipboard thành công!');
              }
            };
            reader.readAsDataURL(blob);
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, showToast]);

  if (!isOpen || !imageItem) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        setImgUrl(base64);
        setIsReplaced(true);
        showToast(`✨ Đã nạp ảnh mới "${file.name}"!`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetImage = () => {
    setImgUrl(originalImgUrl);
    setIsReplaced(false);
    showToast('Đã khôi phục lại ảnh ban đầu!');
  };

  const handleSave = () => {
    if (!title.trim()) {
      showToast('Vui lòng nhập tên/tiêu đề hình ảnh!');
      return;
    }

    let category: ImageCategory = 'dong_tac';
    if (folder === 'luyenTap') category = 'tap_luyen';
    else if (folder === 'vanDung') category = 'van_dung';
    else if (folder === 'troChoiKhoiDong') category = 'tro_choi_khoi_dong';
    else if (folder === 'troChoi') category = 'tro_choi';
    else if (folder === 'khoiDong') category = 'khoi_dong';

    const parsedKeywords = keywordsText
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    const matchedLesson = lessonsForGrade.find((l) => l.id === lessonId);

    const updated: SgkImageItem = {
      ...imageItem,
      title: title.trim(),
      lessonId: lessonId || undefined,
      lessonTitle: lessonTitle.trim() || matchedLesson?.lessonName || '',
      grade,
      folder,
      category,
      page: page ? Number(page) || undefined : undefined,
      caption: caption.trim(),
      matchKeywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
      imgUrl
    };

    onSave(updated);

    if (lessonId && matchedLesson) {
      if (pinToAutoMatch) {
        saveLessonSlotBinding({
          grade: Number(grade),
          lessonId,
          lessonName: matchedLesson.lessonName,
          slot: folder,
          imageId: updated.id,
          imageUrl: updated.imgUrl,
          imageTitle: updated.title,
          keywords: parsedKeywords
        });
      } else {
        const reg = getAssetBindingRegistry();
        const key = getLessonSlotBindingKey(Number(grade), lessonId, folder);
        if (reg.lessonSlots[key]?.imageId === updated.id) {
          removeLessonSlotBinding(Number(grade), lessonId, folder);
        }
      }
    }

    showToast(
      pinToAutoMatch && matchedLesson
        ? `📌 Đã lưu & ghim khóa "${title.trim()}" tự động chèn cho ${matchedLesson.lessonName}!`
        : `✅ Đã lưu thông tin mới cho "${title.trim()}"!`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl">
              <BookOpen className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center gap-2">
                <span>Chỉnh Sửa Thông Tin Hình Ảnh Thư Viện</span>
                <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full font-semibold">
                  Khối Lớp {grade}
                </span>
              </h3>
              <p className="text-xs text-blue-100">
                Hiệu chỉnh chính xác tên động tác, bài học, số trang SGK, ghi chú kỹ thuật hoặc thay thế tệp ảnh mới
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs bg-slate-50">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Left: Image Preview & Replacement Box */}
            <div className="md:col-span-5 bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3">
              <div>
                <span className="font-bold text-slate-700 uppercase tracking-wide block mb-1">
                  Hình Ảnh Minh Họa
                </span>
                <p className="text-[11px] text-slate-500">
                  {isReplaced ? (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã chọn ảnh mới thay thế
                    </span>
                  ) : (
                    'Ảnh hiện tại trong thư viện'
                  )}
                </p>
              </div>

              {/* Preview image */}
              <div className="bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:12px_12px] bg-slate-100 rounded-lg p-2 h-52 flex items-center justify-center overflow-hidden border border-slate-200 relative group">
                <img
                  src={imgUrl}
                  alt={title}
                  className="max-h-full max-w-full object-contain rounded"
                />
              </div>

              {/* Image Replacement Actions */}
              <div className="space-y-1.5">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 py-1.5 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition text-[11px]"
                >
                  <Upload className="w-3.5 h-3.5" /> Chọn tệp ảnh mới thay thế
                </button>

                <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 text-[10.5px] text-slate-500 flex items-center justify-between">
                  <span>💡 Có thể bấm <strong>Ctrl + V</strong> để dán ảnh trực tiếp từ Clipboard</span>
                  {isReplaced && (
                    <button
                      type="button"
                      onClick={handleResetImage}
                      className="text-amber-700 hover:text-amber-900 font-bold underline flex items-center gap-0.5 ml-1 shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" /> Hoàn tác
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Metadata Inputs */}
            <div className="md:col-span-7 bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide flex items-center gap-1.5 border-b pb-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>Thông Tin Chuẩn Hóa Theo Sách Giáo Khoa</span>
              </h4>

              {/* Tên hình ảnh */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Tên / Tiêu đề hình ảnh: <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Động tác Nhảy với gậy (SGK GDTC Lớp 5)"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                />
              </div>

              {/* Tên bài học */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Tên bài học / Chủ đề:
                </label>
                <input
                  type="text"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Ví dụ: Bài 2: Động tác Bụng, Vặn mình, Toàn thân với gậy"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Khối lớp & Thư mục con */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Khối lớp:
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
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
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Thư mục phân loại:
                  </label>
                  <select
                    value={folder}
                    onChange={(e) => setFolder(e.target.value as SubFolderType)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                  >
                    <option value="kyThuat">🏃 Động tác kỹ thuật</option>
                    <option value="luyenTap">👥 Luyện tập (Cá nhân/Nhóm)</option>
                    <option value="vanDung">🎯 Vận dụng thực tế</option>
                    <option value="troChoiKhoiDong">⚡ Trò chơi khởi động</option>
                    <option value="troChoi">🎮 Trò chơi vận động</option>
                    <option value="khoiDong">🔄 Khởi động chung</option>
                  </select>
                </div>
              </div>

              {/* Khớp bài học SGK & Trang */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-9">
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Gắn vào Bài học SGK Lớp {grade} (khớp chèn tự động):
                  </label>
                  <select
                    value={lessonId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setLessonId(nextId);
                      const found = lessonsForGrade.find((l) => l.id === nextId);
                      if (found) {
                        setLessonTitle(found.lessonName);
                        if (!page && found.startPage) setPage(found.startPage);
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                  >
                    <option value="">-- Tự động khớp theo tên &amp; từ khóa --</option>
                    {lessonsForGrade.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.lessonName} (Tr.{l.startPage}–{l.endPage})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Trang SGK:
                  </label>
                  <input
                    type="text"
                    value={page}
                    onChange={(e) => setPage(e.target.value)}
                    placeholder="VD: 44"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                  />
                </div>
              </div>

              {/* Từ khóa khớp tự động */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Từ khóa khớp tự động (cách nhau bằng dấu phẩy):</span>
                </label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="VD: vận dụng đầu cổ, cúi đầu, ngửa đầu, nghiêng đầu"
                  className="w-full bg-indigo-50/50 border border-indigo-200 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                />
              </div>

              {/* Ghim khóa 100% */}
              {lessonId && (
                <label className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pinToAutoMatch}
                    onChange={(e) => setPinToAutoMatch(e.target.checked)}
                    className="mt-0.5 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-[11px] text-emerald-900 leading-snug">
                    <strong className="inline-flex items-center gap-1">
                      <Pin className="w-3 h-3 text-emerald-700" /> Ghim khóa chèn tự động 100%
                    </strong>{' '}
                    cho bài &amp; mục đã chọn (luôn chèn đúng ảnh này khi sinh giáo án &amp; xuất Word, không cần sửa tay).
                  </span>
                </label>
              )}

              {/* Ghi chú kỹ thuật / Mô tả */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Mô tả kỹ thuật động tác / Luật trò chơi:
                </label>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={3}
                  placeholder="Ví dụ: TTCB: Đứng nghiêm, hai tay cầm hai đầu gậy xuôi trước đùi. Nhịp 1: Chân trái bước sang ngang, hai tay đưa gậy lên cao chếch chữ V..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 leading-relaxed font-sans"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between">
          <p className="text-slate-500 text-[11px]">
            Tất cả thông tin chỉnh sửa sẽ được lưu bền vững vào IndexedDB và tự động đồng bộ khi xuất giáo án.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-700 hover:bg-slate-100 transition text-xs"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-2xs transition text-xs"
            >
              <Save className="w-4 h-4" />
              <span>Lưu Thay Đổi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
