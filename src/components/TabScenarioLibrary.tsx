import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  PlusCircle,
  Search,
  Trash2,
  Edit2,
  ArrowRightCircle,
  Lock,
  Wrench,
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { GradeLevel, ScenarioItem } from '../types/gdtc';
import { FloatingToolsDrawer, useFloatingToolsOpenState } from './FloatingToolsDrawer';

interface TabScenarioLibraryProps {
  scenarios: ScenarioItem[];
  setScenarios: React.Dispatch<React.SetStateAction<ScenarioItem[]>>;
  onOpenAddModal: () => void;
  onEditScenario: (sc: ScenarioItem) => void;
  onInsertToLesson: (sc: ScenarioItem) => void;
  isGuest?: boolean;
  onRequireAuth?: (feature: string) => void;
  showToast: (msg: string) => void;
  focusedGrade?: GradeLevel;
  singleGradeFocus?: boolean;
}

const SCENARIO_CATEGORIES = [
  { value: 'all', label: 'Tất cả loại hoạt động' },
  { value: 'Mở đầu', label: '1. Khởi động & Nhận lớp' },
  { value: 'Động tác mới', label: '2. Dạy Động tác mới' },
  { value: 'Luyện tập', label: '3. Tổ chức Luyện tập' },
  { value: 'Trò chơi', label: '4. Trò chơi vận động' },
  { value: 'Tích hợp', label: '5. Tích hợp KNS & An toàn' }
];

export const TabScenarioLibrary: React.FC<TabScenarioLibraryProps> = ({
  scenarios,
  setScenarios,
  onOpenAddModal,
  onEditScenario,
  onInsertToLesson,
  isGuest = false,
  onRequireAuth,
  showToast,
  focusedGrade,
  singleGradeFocus = false,
}) => {
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<string>(() =>
    singleGradeFocus && focusedGrade ? String(focusedGrade) : 'all'
  );
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showFiltersMobile, setShowFiltersMobile] = useState<boolean>(false);
  const [isToolsDrawerOpen, setIsToolsDrawerOpen, toggleToolsDrawer] = useFloatingToolsOpenState(
    'gdtc_tab4_tools_open',
    false
  );

  useEffect(() => {
    if (singleGradeFocus && focusedGrade) {
      setFilterGrade(String(focusedGrade));
    }
  }, [singleGradeFocus, focusedGrade]);

  const handleOpenAdd = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Thêm kịch bản mới vào Thư viện');
      return;
    }
    onOpenAddModal();
  };

  const handleResetFilters = () => {
    setFilterCategory('all');
    setFilterGrade(singleGradeFocus && focusedGrade ? String(focusedGrade) : 'all');
    setSearchTerm('');
  };

  const handleDelete = (id: string) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Xóa kịch bản trong Thư viện');
      return;
    }
    setScenarios((prev) => prev.filter((s) => s.id !== id));
    showToast('Đã xóa kịch bản khỏi thư viện!');
  };

  const filteredScenarios = scenarios.filter((sc) => {
    const matchCat = filterCategory === 'all' || sc.category === filterCategory;
    const matchGrade = filterGrade === 'all' || sc.grade === 'Chung' || sc.grade === filterGrade;
    const matchSearch =
      sc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sc.gv.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sc.hs.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchGrade && matchSearch;
  });

  const hasActiveFilter = filterCategory !== 'all' || filterGrade !== 'all' || searchTerm.trim() !== '';

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Động tác mới':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Luyện tập':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Trò chơi':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Mở đầu':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Tích hợp':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-5">
      {/* Collapsible Floating Tools Drawer (Tab 4) */}
      <FloatingToolsDrawer
        isOpen={isToolsDrawerOpen}
        onToggleOpen={toggleToolsDrawer}
        onClose={() => setIsToolsDrawerOpen(false)}
        storageKeyPrefix="gdtc_tab4_tools"
        title="Công cụ Kịch bản (Tab 4)"
        subtitle={`Hiển thị ${filteredScenarios.length} / ${scenarios.length} kịch bản`}
        badgeText={`${filteredScenarios.length}/${scenarios.length}`}
        edgeLabel="Kịch bản"
        icon={BookOpen}
      >
        {({ closeOnMobile }) => (
          <>
            <button
              type="button"
              onClick={() => {
                handleOpenAdd();
                closeOnMobile();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-xs transition whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Thêm Kịch Bản Mới</span>
              {isGuest && <Lock className="w-3.5 h-3.5 text-amber-200 shrink-0" />}
            </button>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
              <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                Lọc nhanh theo Khối lớp
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { value: 'all', label: 'Tất cả' },
                  { value: '1', label: 'Khối 1' },
                  { value: '2', label: 'Khối 2' },
                  { value: '3', label: 'Khối 3' },
                  { value: '4', label: 'Khối 4' },
                  { value: '5', label: 'Khối 5' }
                ].map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => {
                      setFilterGrade(g.value);
                      closeOnMobile();
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition whitespace-nowrap ${
                      filterGrade === g.value
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
              <p className="text-[11px] font-bold text-slate-700">Lọc theo Loại Hoạt Động</p>
              <div className="space-y-1">
                {SCENARIO_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => {
                      setFilterCategory(cat.value);
                      closeOnMobile();
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                      filterCategory === cat.value
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  handleResetFilters();
                  closeOnMobile();
                }}
                className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Đặt lại toàn bộ bộ lọc</span>
              </button>
            )}
          </>
        )}
      </FloatingToolsDrawer>

      {/* Top Banner Toolbar (Compact, Decluttered) */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="text-blue-600 w-5 h-5 shrink-0" />
              <span>Thư Viện Kịch Bản Sư Phạm ({filteredScenarios.length}/{scenarios.length})</span>
            </h2>
            <p className="text-slate-500 text-xs mt-0.5 hidden sm:block">
              Lưu trữ kịch bản hoạt động GV &amp; HS. Dễ dàng chèn linh hoạt vào giáo án tuần mới.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 gap-2 w-full md:w-[330px] shrink-0">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="w-full min-h-[40px] bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">Thêm Kịch Bản</span>
              {isGuest && <Lock className="w-3.5 h-3.5 text-amber-200 shrink-0" />}
            </button>

            <button
              type="button"
              onClick={toggleToolsDrawer}
              className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                isToolsDrawerOpen
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isToolsDrawerOpen ? 'Ẩn Công cụ' : 'Menu Công cụ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFiltersMobile((v) => !v)}
              className="col-span-2 md:hidden w-full min-h-[38px] bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Bộ lọc Khối &amp; Hoạt động</span>
              {showFiltersMobile ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Search always handy + collapsible filter selects on mobile */}
        <div className={`grid grid-cols-1 ${singleGradeFocus && focusedGrade ? 'md:grid-cols-3' : 'md:grid-cols-4'} gap-3 pt-2 border-t border-slate-100 text-xs items-end`}>
          <div className={`${singleGradeFocus && focusedGrade ? 'md:col-span-2 md:order-2' : 'md:col-span-2 md:order-3'}`}>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Tìm Kiếm Từ Khóa {singleGradeFocus && focusedGrade ? `(Khối ${focusedGrade} & Dùng chung)` : ''}
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nhập tên động tác, trò chơi, khẩu lệnh giáo viên..."
                className="w-full min-h-[40px] bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className={`${showFiltersMobile ? 'block' : 'hidden'} md:block md:order-1`}>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Loại Hoạt Động</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full min-h-[40px] bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 font-medium text-slate-800 focus:outline-none focus:border-blue-500"
            >
              {SCENARIO_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {!(singleGradeFocus && focusedGrade) && (
            <div className={`${showFiltersMobile ? 'block' : 'hidden'} md:block md:order-2`}>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Khối Lớp</label>
              <select
                value={filterGrade}
                onChange={(e) => setFilterGrade(e.target.value)}
                className="w-full min-h-[40px] bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 font-medium text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="all">Tất cả khối lớp</option>
                <option value="1">Khối 1</option>
                <option value="2">Khối 2</option>
                <option value="3">Khối 3</option>
                <option value="4">Khối 4</option>
                <option value="5">Khối 5</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Scenario Cards Grid */}
      {filteredScenarios.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
          Không tìm thấy kịch bản nào. Hãy bấm "Thêm Kịch Bản Mới" hoặc chuyển sang mục Giáo Án Mẫu để nạp thêm.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredScenarios.map((sc) => (
            <div
              key={sc.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-md transition space-y-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getCategoryColor(
                        sc.category
                      )}`}
                    >
                      {sc.category}
                    </span>
                    <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                      Khối {sc.grade}
                    </span>
                    {sc.lvd && (
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                        LVD: {sc.lvd}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        if (isGuest && onRequireAuth) {
                          onRequireAuth('Chỉnh sửa kịch bản sư phạm');
                          return;
                        }
                        onEditScenario(sc);
                      }}
                      className="text-slate-400 hover:text-blue-600 p-1 rounded hover:bg-slate-50 transition"
                      title={isGuest ? 'Đăng nhập để sửa kịch bản' : 'Sửa kịch bản'}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(sc.id)}
                      className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition"
                      title={isGuest ? 'Đăng nhập để xóa kịch bản' : 'Xóa kịch bản'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="font-bold text-slate-900 text-xs leading-snug">{sc.title}</h4>

                {/* GV & HS script content */}
                <div className="text-xs text-slate-600 space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                  {sc.content && (
                    <div className="pb-2 border-b border-slate-200/60">
                      <span className="font-bold text-indigo-700 block mb-0.5">Cột 1: Nội Dung Hoạt Động:</span>
                      <p className="whitespace-pre-line text-slate-800 font-medium">{sc.content}</p>
                    </div>
                  )}
                  <div>
                    <span className="font-bold text-blue-700 block mb-0.5">Cột 3 - Hoạt Động GV:</span>
                    <p className="whitespace-pre-line text-slate-700">{sc.gv}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-200/60">
                    <span className="font-bold text-emerald-700 block mb-0.5">Cột 4 - Hoạt Động HS:</span>
                    <p className="whitespace-pre-line text-slate-700">{sc.hs}</p>
                  </div>
                </div>
              </div>

              {/* Action */}
              <button
                onClick={() => {
                  if (isGuest && onRequireAuth) {
                    onRequireAuth('Chèn kịch bản vào Kế hoạch bài dạy');
                    return;
                  }
                  onInsertToLesson(sc);
                }}
                className="w-full bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <ArrowRightCircle className="w-3.5 h-3.5" />
                <span>Chèn Vào Kế Hoạch Bài Dạy Tuần Này</span>
                {isGuest && <Lock className="w-3.5 h-3.5 text-amber-500" />}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
