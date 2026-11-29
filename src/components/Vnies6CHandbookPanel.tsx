import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Search,
  Sparkles,
  X,
  Clock,
  CheckCircle2,
  Gamepad2,
  Compass,
  Users,
  FileText
} from 'lucide-react';
import {
  VNIES_6C_HANDBOOK_META,
  VNIES_6C_PHASE_GUIDES,
  VNIES_6C_CATEGORY_META,
  VNIES_6C_GAMES_BANK,
  Vnies6CGameCategory,
  Vnies6CGameItem
} from '../data/vnies6CGamesBank';

type PanelSubTab = 'games' | 'phases';

const CATEGORY_ORDER: Vnies6CGameCategory[] = [
  'opening',
  'dhdn',
  'bai_the_duc',
  'tu_the_knvd',
  'the_thao_tu_chon',
  'cooldown'
];

export const Vnies6CHandbookPanel: React.FC = () => {
  const [subTab, setSubTab] = useState<PanelSubTab>('games');
  const [selectedCategory, setSelectedCategory] = useState<'all' | Vnies6CGameCategory>('all');
  const [selectedGrade, setSelectedGrade] = useState<number>(0); // 0 = all grades
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGameId, setSelectedGameId] = useState<string>(VNIES_6C_GAMES_BANK[0]?.id || '');
  const [showPdfModal, setShowPdfModal] = useState<boolean>(false);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VNIES_6C_GAMES_BANK.filter((game) => {
      if (selectedCategory !== 'all' && game.category !== selectedCategory) return false;
      if (selectedGrade > 0 && (selectedGrade < game.minGrade || selectedGrade > game.maxGrade)) {
        return false;
      }
      if (!q) return true;
      const haystack = `${game.name} ${game.categoryLabel} ${game.purpose} ${game.howToPlay} ${game.lifeApplication} ${game.equipment}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedCategory, selectedGrade, searchQuery]);

  const activeGame: Vnies6CGameItem | null = useMemo(() => {
    if (filteredGames.length === 0) return null;
    return filteredGames.find((g) => g.id === selectedGameId) || filteredGames[0];
  }, [filteredGames, selectedGameId]);

  return (
    <div className="bg-white rounded-2xl border border-indigo-200/80 shadow-xs overflow-hidden">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-md text-[11px] font-bold text-amber-200">
              <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
              <span>Tài Liệu Chính Thức VNIES – Nike Việt Nam · {VNIES_6C_HANDBOOK_META.totalPages} Trang · {VNIES_6C_HANDBOOK_META.totalGames} Trò Chơi 6C</span>
            </div>
            <h4 className="text-sm sm:text-base font-extrabold text-white leading-snug">
              {VNIES_6C_HANDBOOK_META.title}
            </h4>
            <p className="text-[11.5px] text-blue-100/90 leading-relaxed">
              <strong>Đơn vị biên soạn:</strong> {VNIES_6C_HANDBOOK_META.publisher}. Nhóm tác giả: {VNIES_6C_HANDBOOK_META.authors}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Đọc Sách 6C (PDF · 144 trang)</span>
            </button>
            <a
              href={VNIES_6C_HANDBOOK_META.pdfUrl}
              download="Sach-Huong-Dan-6C-GDTC-Tieu-Hoc-VNIES-Nike.pdf"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Download className="w-4 h-4 text-sky-300" />
              <span>Tải Về Máy</span>
            </a>
          </div>
        </div>

        {/* Golden Rule 20/80 Bar */}
        <div className="mt-4 rounded-xl bg-white/10 border border-white/15 p-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-extrabold text-amber-200 uppercase tracking-wide">
              Nguyên Tắc Vàng 20 / 80 (tr. 17)
            </span>
          </div>
          <div className="flex-1 space-y-1">
            <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-slate-800 border border-white/15">
              <div
                className="bg-amber-400 h-full"
                style={{ width: '20%' }}
                title="Thời gian GV hướng dẫn < 20%"
              />
              <div
                className="bg-emerald-400 h-full"
                style={{ width: '80%' }}
                title="Thời gian HS vận động thực hành > 80%"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-100">
              <span>
                <strong className="text-amber-300">&lt; 20%</strong> GV hướng dẫn ngắn gọn, làm mẫu trực quan
              </span>
              <span>
                <strong className="text-emerald-300">&gt; 80%</strong> HS trực tiếp vận động, trải nghiệm &amp; vui chơi tích cực
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="px-4 sm:px-5 pt-3 pb-0 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('games')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'games'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Kho 40 Trò Chơi Vận Động 6C</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('phases')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'phases'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Ứng Dụng 6C Theo 4 Hoạt Động (HĐ1–HĐ4)</span>
          </button>
        </div>
        <span className="text-[11px] text-slate-500 pb-2">
          Đã tích hợp tự động vào toàn bộ 350 tiết giáo án (35 tuần × 5 khối)
        </span>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5">
        {subTab === 'phases' ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 p-3 text-xs text-slate-700 leading-relaxed">
              <strong className="text-blue-900">Lưu ý sư phạm (Sách VNIES – Nike, tr. 27):</strong> Trong một tiết học GDTC, không ép buộc nhồi nhét máy móc cả 6 chữ C vào mọi thao tác nhỏ, mà <strong>nhấn mạnh linh hoạt những yếu tố C phù hợp nhất cho từng hoạt động HĐ1–HĐ4</strong> để cả 6 yếu tố hòa quyện tự nhiên suốt tiết dạy.
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {VNIES_6C_PHASE_GUIDES.map((phase) => (
                <div
                  key={phase.phaseId}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5 hover:border-blue-300 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h5 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {phase.title}
                      </h5>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-blue-600" />
                          {phase.durationHint}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-indigo-700">{phase.pageRef}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {phase.key6C.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-blue-100/80 text-blue-900 text-[10.5px] font-bold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    {phase.techniques.map((tech, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{tech}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Filters Bar */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  Tất cả ({VNIES_6C_GAMES_BANK.length})
                </button>
                {CATEGORY_ORDER.map((cat) => {
                  const meta = VNIES_6C_CATEGORY_META[cat];
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      {meta.shortLabel} ({meta.count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên trò chơi, mục đích, dụng cụ hoặc kỹ năng (vd: bóng rổ, giao thông, kiến tha mồi...)"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:outline-none text-slate-800"
                  />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-500 mr-0.5">Khối:</span>
                  {[0, 1, 2, 3, 4, 5].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSelectedGrade(g)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        selectedGrade === g
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      {g === 0 ? 'Tất cả' : `Lớp ${g}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Master-Detail Explorer */}
            {filteredGames.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                Không tìm thấy trò chơi phù hợp bộ lọc hiện tại. Thầy/cô hãy chọn "Tất cả" hoặc thử từ khóa khác.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Games List */}
                <div className="lg:col-span-5 max-h-[430px] overflow-y-auto pr-1 space-y-2">
                  {filteredGames.map((game, idx) => {
                    const isSelected = activeGame?.id === game.id;
                    return (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => setSelectedGameId(game.id)}
                        className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 border-blue-500 shadow-2xs ring-1 ring-blue-500/30'
                            : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-slate-900 leading-snug">
                              {idx + 1}. {game.name}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                              {game.purpose}
                            </div>
                          </div>
                          <span className="text-[10.5px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                            tr. {game.pageRef}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10.5px]">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                            {game.categoryLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                            Lớp {game.minGrade}–{game.maxGrade}
                          </span>
                          <span className="text-slate-500 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {game.duration}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Game Detail */}
                {activeGame && (
                  <div className="lg:col-span-7 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/40 via-white to-emerald-50/30 p-4 sm:p-5 space-y-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                          <span className="px-2 py-0.5 rounded bg-blue-600 text-white">
                            {activeGame.categoryLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                            Phù hợp Lớp {activeGame.minGrade}–{activeGame.maxGrade}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                            {activeGame.duration}
                          </span>
                        </div>
                        <h5 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1.5">
                          Trò chơi: {activeGame.name}
                        </h5>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPdfModal(true)}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Sách 6C · tr. {activeGame.pageRef}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-white border border-slate-200/90 p-3 space-y-1">
                        <div className="font-extrabold text-slate-900 text-[11.5px]">Mục đích</div>
                        <p className="text-slate-700 leading-relaxed">{activeGame.purpose}</p>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-200/90 p-3 space-y-1">
                        <div className="font-extrabold text-slate-900 text-[11.5px]">Chuẩn bị sân bãi &amp; dụng cụ</div>
                        <p className="text-slate-700 leading-relaxed">{activeGame.equipment}</p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200/90 p-3 space-y-1 text-xs">
                      <div className="font-extrabold text-slate-900 text-[11.5px]">Cách chơi tóm tắt</div>
                      <p className="text-slate-700 leading-relaxed">{activeGame.howToPlay}</p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-extrabold text-blue-900 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-blue-600" />
                        <span>Kỹ Thuật Lồng Ghép Chiến Lược 6C Khi Tổ Chức</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {activeGame.sixCHighlights.map((h, i) => (
                          <div
                            key={`${h.cKey}_${i}`}
                            className="rounded-xl bg-blue-50/80 border border-blue-200/80 p-2.5 space-y-0.5"
                          >
                            <div className="font-extrabold text-blue-900 text-[11px]">
                              {h.cKey} ({h.label})
                            </div>
                            <p className="text-slate-700 text-[11.5px] leading-relaxed">
                              {h.technique}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/90 p-3 text-xs text-emerald-950">
                      <strong className="text-emerald-900">Vận dụng đời sống &amp; giáo dục tích hợp:</strong>{' '}
                      {activeGame.lifeApplication}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Embedded In-App PDF Reader Modal */}
      {showPdfModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Đọc Sách Hướng Dẫn Chiến Lược 6C VNIES – Nike"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <BookOpen className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold truncate">
                    {VNIES_6C_HANDBOOK_META.title}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {VNIES_6C_HANDBOOK_META.publisher} · {VNIES_6C_HANDBOOK_META.totalPages} trang
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={VNIES_6C_HANDBOOK_META.pdfUrl}
                  download="Sach-Huong-Dan-6C-GDTC-Tieu-Hoc-VNIES-Nike.pdf"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải PDF</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowPdfModal(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                  aria-label="Đóng trình đọc sách 6C"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={VNIES_6C_HANDBOOK_META.pdfUrl}
                title="Sách hướng dẫn Phương pháp dạy học môn GDTC cấp Tiểu học theo Chiến lược 6C"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
