import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  Globe,
  Printer,
  Scale,
  ShieldCheck,
  X,
  XCircle
} from 'lucide-react';
import {
  BuildIntlViPackInput,
  DualStandardAuditInput,
  INTL_VI_CHANGED_EVENT,
  StandardAuditCheckItem,
  StandaloneAppendixDocMeta,
  StandaloneAppendixLessonMeta,
  auditLessonPlanDualStandardsVi,
  buildInternationalStandardPackVi,
  downloadPracticalFeasibilityWordVi,
  downloadStandaloneAppendixWordVi,
  isIntlStandardViEnabled,
  printStandaloneAppendixVi,
  setIntlStandardViEnabled
} from '../utils/internationalPeStandardsVi';

export function useIntlStandardViEnabled(): [boolean, (next: boolean) => void] {
  const [enabled, setEnabledState] = useState<boolean>(() => isIntlStandardViEnabled());

  useEffect(() => {
    const onChanged = (ev: Event) => {
      const detail = (ev as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === 'boolean') {
        setEnabledState(detail.enabled);
      } else {
        setEnabledState(isIntlStandardViEnabled());
      }
    };
    window.addEventListener(INTL_VI_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(INTL_VI_CHANGED_EVENT, onChanged);
  }, []);

  const update = (next: boolean) => {
    setIntlStandardViEnabled(next);
    setEnabledState(next);
  };

  return [enabled, update];
}

export const InternationalStandardViToggle: React.FC<{
  enabled: boolean;
  onToggle: (next: boolean) => void;
  onDownloadStandalone?: () => void;
  standaloneLabel?: string;
  compact?: boolean;
}> = ({ enabled, onToggle, onDownloadStandalone, standaloneLabel, compact = false }) => {
  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <label
        title="Tick chọn để chèn trực tiếp Phụ lục Chuẩn Quốc tế (IB / Cambridge / SHAPE) vào cuối mỗi giáo án khi xem A4, in và xuất Word. Bỏ tick để giữ nguyên giáo án chuẩn Việt Nam gọn nhẹ."
        className={`inline-flex items-center gap-2 rounded-lg border font-bold transition cursor-pointer select-none ${
          compact ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3 py-1.5 text-xs'
        } ${
          enabled
            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-500 shadow-2xs'
            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
        }`}
      >
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
          className="w-3.5 h-3.5 accent-emerald-600 rounded-xs cursor-pointer shrink-0"
        />
        <Globe className={`w-3.5 h-3.5 shrink-0 ${enabled ? 'text-emerald-600' : 'text-slate-500'}`} />
        <span>{compact ? 'Chèn Phụ lục QT' : 'Chèn Phụ lục Quốc tế'}</span>
      </label>

      {onDownloadStandalone && (
        <button
          type="button"
          onClick={onDownloadStandalone}
          title="Xuất file Phụ lục Chuẩn Quốc tế tách riêng (.doc) mà không làm thay đổi cấu trúc file giáo án chính"
          className={`inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold transition cursor-pointer ${
            compact ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3 py-1.5 text-xs'
          }`}
        >
          <FileDown className="w-3.5 h-3.5 shrink-0 text-sky-700" />
          <span>{standaloneLabel || (compact ? 'Phụ lục riêng' : 'Tải Phụ lục riêng')}</span>
        </button>
      )}
    </div>
  );
};

function getScoreBadgeClasses(score: number): string {
  if (score >= 8.5) return 'bg-emerald-50 text-emerald-900 border-emerald-300';
  if (score >= 7.0) return 'bg-sky-50 text-sky-900 border-sky-300';
  if (score >= 5.5) return 'bg-amber-50 text-amber-900 border-amber-300';
  return 'bg-rose-50 text-rose-900 border-rose-300';
}

function getBarColorClass(score: number): string {
  if (score >= 8.5) return 'bg-emerald-600';
  if (score >= 7.0) return 'bg-sky-600';
  if (score >= 5.5) return 'bg-amber-500';
  return 'bg-rose-500';
}

const CheckItemRow: React.FC<{ item: StandardAuditCheckItem }> = ({ item }) => {
  const Icon =
    item.status === 'pass'
      ? CheckCircle2
      : item.status === 'partial'
        ? AlertCircle
        : XCircle;
  const iconColor =
    item.status === 'pass'
      ? 'text-emerald-600'
      : item.status === 'partial'
        ? 'text-amber-500'
        : 'text-rose-500';

  return (
    <div className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs">
      <Icon className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${iconColor}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="font-bold text-sm text-slate-900">{item.label}</div>
          <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-sm bg-slate-100 text-slate-800 border border-slate-200 shrink-0">
            {item.score.toFixed(1)} / {item.maxScore.toFixed(1)} đ
          </span>
        </div>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</p>

        {item.evidences && item.evidences.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {item.evidences.map((ev, idx) => {
              const boxStyle =
                ev.kind === 'appendix_active'
                  ? 'bg-emerald-50/70 border-l-3 border-emerald-500 border-y border-r border-emerald-200/80 text-emerald-950'
                  : ev.kind === 'appendix_preview'
                    ? 'bg-amber-50/55 border-l-3 border-amber-400 border-y border-r border-dashed border-amber-300 text-amber-950'
                    : 'bg-slate-50 border-l-3 border-sky-500 border-y border-r border-slate-200/90 text-slate-800';
              const tagStyle =
                ev.kind === 'appendix_active'
                  ? 'text-emerald-800'
                  : ev.kind === 'appendix_preview'
                    ? 'text-amber-800'
                    : 'text-sky-800';
              return (
                <div key={idx} className={`rounded-md px-2.5 py-1.5 text-[11.5px] leading-relaxed ${boxStyle}`}>
                  <div className={`font-bold text-[10.5px] uppercase tracking-wide mb-0.5 ${tagStyle}`}>
                    Minh chứng · {ev.source}
                  </div>
                  <div className="italic">&ldquo;{ev.excerpt}&rdquo;</div>
                </div>
              );
            })}
          </div>
        )}

        {item.suggestion && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 mt-2">
            <strong>Gợi ý hoàn thiện:</strong> {item.suggestion}
          </p>
        )}
      </div>
    </div>
  );
};

export interface LessonDualStandardScoreBarProps {
  auditInput: DualStandardAuditInput;
  appendixLessonMeta: StandaloneAppendixLessonMeta;
  appendixDocMeta?: StandaloneAppendixDocMeta;
  insertEnabled: boolean;
  onToggleInsert: (next: boolean) => void;
  lessonLabel?: string;
}

export const LessonDualStandardScoreBar: React.FC<LessonDualStandardScoreBarProps> = ({
  auditInput,
  appendixLessonMeta,
  appendixDocMeta,
  insertEnabled,
  onToggleInsert,
  lessonLabel
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'vn' | 'intl' | 'feasibility' | 'diff'>('vn');

  const report = useMemo(() => auditLessonPlanDualStandardsVi(auditInput), [auditInput]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const vnPassCount = report.vnChecks.filter((c) => c.status === 'pass').length;
  const intlPassCount = report.intlChecks.filter((c) => c.status === 'pass').length;
  const feasPassCount = report.feasibility.checks.filter((c) => c.status === 'pass').length;

  const handleDownloadStandalone = () => {
    downloadStandaloneAppendixWordVi([appendixLessonMeta], appendixDocMeta || {});
  };

  const handlePrintStandalone = () => {
    printStandaloneAppendixVi([appendixLessonMeta], appendixDocMeta || {});
  };

  const handleDownloadFeasibilityDoc = () => {
    downloadPracticalFeasibilityWordVi(appendixLessonMeta, report.feasibility, appendixDocMeta || {});
  };

  return (
    <>
      <div className="no-print mb-2.5 rounded-xl border border-slate-200 bg-slate-50/95 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {lessonLabel && (
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 pr-1.5 border-r border-slate-300">
              {lessonLabel}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveTab('vn');
              setModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold transition cursor-pointer hover:brightness-95 ${getScoreBadgeClasses(
              report.vnScore
            )}`}
            title="Nhấn để xem chi tiết rà soát chuẩn Công văn 2345 / 5512 của Bộ GD&ĐT"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Chuẩn VN:</span>
            <span className="tabular-nums">{report.vnScore.toFixed(1)}/10</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('intl');
              setModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold transition cursor-pointer hover:brightness-95 ${getScoreBadgeClasses(
              report.intlScore
            )}`}
            title="Nhấn để xem chi tiết rà soát chuẩn Quốc tế (IB / Cambridge / SHAPE)"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>Quốc tế:</span>
            <span className="tabular-nums">{report.intlScore.toFixed(1)}/10</span>
            {!insertEnabled && (
              <span className="font-normal text-[11px] opacity-85 hidden xl:inline">
                (→ {report.intlScoreWithAppendix.toFixed(1)})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('feasibility');
              setModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold transition cursor-pointer hover:brightness-95 ${getScoreBadgeClasses(
              report.feasibility.feasibilityScore
            )}`}
            title="Nhấn để xem bộ minh chứng khả năng triển khai thực tế theo cấp học & 3 mức cơ sở vật chất"
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span>Thực tế &amp; CSVC:</span>
            <span className="tabular-nums">{report.feasibility.feasibilityScore.toFixed(1)}/10</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label
            title="Tick để chèn Phụ lục Quốc tế trực tiếp vào cuối bản giáo án chính. Bỏ tick để giữ nguyên file giáo án gọn chuẩn VN và tải Phụ lục tách riêng khi cần."
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold cursor-pointer select-none transition ${
              insertEnabled
                ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <input
              type="checkbox"
              checked={insertEnabled}
              onChange={(e) => onToggleInsert(e.target.checked)}
              className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
            />
            <span>Chèn Phụ lục</span>
          </label>

          <button
            type="button"
            onClick={handleDownloadStandalone}
            title="Tải file Phụ lục Chuẩn Quốc tế tách riêng (.doc) cho riêng bài dạy này"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-sky-300 bg-white hover:bg-sky-50 text-sky-900 text-xs font-semibold transition cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            <span>Tải Phụ lục riêng</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('diff');
              setModalOpen(true);
            }}
            title="Xem bảng rà soát 2 chuẩn và điểm khác biệt của bộ giáo án hiện tại"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span>Rà soát &amp; Khác biệt</span>
          </button>
        </div>
      </div>

      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="no-print fixed inset-0 z-[9999] bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
            onClick={() => setModalOpen(false)}
          >
            <div
              className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-700">
                    <Scale className="w-4 h-4 shrink-0" />
                    <span>Rà soát chất lượng Giáo án — Song chuẩn Việt Nam &amp; Quốc tế</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                    {appendixLessonMeta.lessonTitle || 'Bài dạy Giáo dục thể chất'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Khối Lớp {appendixLessonMeta.grade}
                    {appendixLessonMeta.week ? ` · Tuần ${appendixLessonMeta.week}` : ''}
                    {appendixLessonMeta.period ? ` · Tiết ${appendixLessonMeta.period}` : ''}
                    {appendixLessonMeta.topic ? ` · Chủ đề: ${appendixLessonMeta.topic}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Triple Score Summary */}
              <div className="px-5 pt-3.5 pb-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 bg-white border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('vn')}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    activeTab === 'vn'
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      Chuẩn Việt Nam
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-sm">
                      {report.vnRankLabel}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold tabular-nums text-slate-900">
                      {report.vnScore.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-slate-500 font-semibold">/ 10.0</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full transition-all ${getBarColorClass(report.vnScore)}`}
                      style={{ width: `${Math.min(100, report.vnScore * 10)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 truncate">{report.vnFrameworkName}</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('intl')}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    activeTab === 'intl'
                      ? 'border-sky-400 bg-sky-50/40'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-sky-600 shrink-0" />
                      Chuẩn Quốc tế
                    </span>
                    <span
                      className={`text-[11px] font-bold px-1.5 py-0.5 rounded-sm ${
                        insertEnabled
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {insertEnabled ? 'Đã chèn' : 'Tách riêng'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-xl font-extrabold tabular-nums text-slate-900">
                      {report.intlScore.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-slate-500 font-semibold">/ 10.0</span>
                    {!insertEnabled && (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        (→ {report.intlScoreWithAppendix.toFixed(1)})
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full transition-all ${getBarColorClass(report.intlScore)}`}
                      style={{ width: `${Math.min(100, report.intlScore * 10)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 truncate">{report.intlFrameworkName}</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('feasibility')}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    activeTab === 'feasibility'
                      ? 'border-indigo-400 bg-indigo-50/40'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                      Thực tế &amp; CSVC
                    </span>
                    <span className="text-[11px] font-bold text-indigo-900 bg-indigo-100 px-1.5 py-0.5 rounded-sm">
                      {report.feasibility.feasibilityRank}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold tabular-nums text-slate-900">
                      {report.feasibility.feasibilityScore.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-slate-500 font-semibold">/ 10.0</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full transition-all ${getBarColorClass(report.feasibility.feasibilityScore)}`}
                      style={{ width: `${Math.min(100, report.feasibility.feasibilityScore * 10)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 truncate">
                    {report.feasibility.levelLabel} · {report.feasibility.typicalClassSize}
                  </div>
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="px-5 border-b border-slate-200 bg-white flex items-center gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('vn')}
                  className={`px-3 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'vn'
                      ? 'border-emerald-600 text-emerald-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Chuẩn Việt Nam ({vnPassCount}/{report.vnChecks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('intl')}
                  className={`px-3 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'intl'
                      ? 'border-sky-600 text-sky-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Chuẩn Quốc tế ({intlPassCount}/{report.intlChecks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('feasibility')}
                  className={`px-3 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'feasibility'
                      ? 'border-indigo-600 text-indigo-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Minh chứng Thực tế &amp; CSVC ({feasPassCount}/{report.feasibility.checks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('diff')}
                  className={`px-3 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'diff'
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Điểm khác biệt ({report.keyDifferences.length})
                </button>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-5 bg-slate-50/50 space-y-2.5">
                {activeTab === 'vn' && (
                  <>
                    <div className="text-xs text-slate-600 mb-2">
                      Hệ thống tự động kiểm tra trực tiếp nội dung của bài dạy này theo đúng cấu trúc{' '}
                      <strong>{report.vnFrameworkName}</strong>.
                    </div>
                    {report.vnChecks.map((item) => (
                      <CheckItemRow key={item.id} item={item} />
                    ))}
                  </>
                )}

                {activeTab === 'intl' && (
                  <>
                    <div className="text-xs text-slate-600 mb-2">
                      Đánh giá theo bộ tiêu chuẩn <strong>{report.intlFrameworkName}</strong>. Khi để
                      Phụ lục tách riêng, giáo án chính vẫn giữ nguyên form chuẩn Việt Nam và đạt{' '}
                      <strong>{report.intlScoreWithAppendix.toFixed(1)}/10</strong> khi nộp kèm file
                      Phụ lục riêng hoặc tick chọn chèn trực tiếp.
                    </div>
                    {report.intlChecks.map((item) => (
                      <CheckItemRow key={item.id} item={item} />
                    ))}
                  </>
                )}

                {activeTab === 'feasibility' && (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-indigo-950 leading-relaxed flex-1 min-w-[240px]">
                        <div className="font-bold text-indigo-900 mb-0.5">
                          Bối cảnh triển khai thực tế: {report.feasibility.levelLabel} · {report.feasibility.typicalClassSize}
                        </div>
                        <div>{report.feasibility.lessonContextSummary}</div>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadFeasibilityDoc}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer shrink-0 shadow-2xs"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Tải Hồ sơ Minh chứng Thực tế (.doc)</span>
                      </button>
                    </div>

                    {/* I. 4 tiêu chí kiểm chứng từ giáo án */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
                        I. Kiểm chứng khả năng triển khai từ dữ liệu bài dạy này
                      </div>
                      {report.feasibility.checks.map((fc) => {
                        const Icon = fc.status === 'pass' ? CheckCircle2 : AlertCircle;
                        const iconColor = fc.status === 'pass' ? 'text-emerald-600' : 'text-amber-500';
                        return (
                          <div
                            key={fc.id}
                            className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs flex items-start gap-3"
                          >
                            <Icon className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${iconColor}`} />
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="font-bold text-sm text-slate-900">{fc.dimension}</div>
                                <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-sm bg-slate-100 text-slate-800 border border-slate-200">
                                  {fc.score.toFixed(1)} / {fc.maxScore.toFixed(1)} đ
                                </span>
                              </div>
                              <div className="rounded-md px-2.5 py-1.5 text-[11.5px] bg-slate-50 border-l-3 border-sky-500 border-y border-r border-slate-200 text-slate-800">
                                <div className="font-bold text-[10.5px] uppercase tracking-wide text-sky-800 mb-0.5">
                                  Minh chứng trích từ giáo án
                                </div>
                                <div className="italic">{fc.lessonEvidence}</div>
                              </div>
                              <div className="rounded-md px-2.5 py-1.5 text-[11.5px] bg-emerald-50/70 border-l-3 border-emerald-500 border-y border-r border-emerald-200 text-emerald-950">
                                <div className="font-bold text-[10.5px] uppercase tracking-wide text-emerald-800 mb-0.5">
                                  Cơ sở triển khai thực tế tại lớp
                                </div>
                                <div>{fc.practicalProof}</div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* II. 3 Kịch bản Cơ sở vật chất thực tế */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
                        II. Phương án triển khai theo 3 mức Cơ sở vật chất (CSVC) thực tế tại Việt Nam
                      </div>
                      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 border-b border-slate-200 text-slate-800">
                              <th className="py-2.5 px-3 font-bold w-[23%]">Mức độ CSVC &amp; Bối cảnh</th>
                              <th className="py-2.5 px-3 font-bold w-[27%]">Sân bãi &amp; Dụng cụ / Thay thế</th>
                              <th className="py-2.5 px-3 font-bold w-[28%]">Cách tổ chức lớp học</th>
                              <th className="py-2.5 px-3 font-bold w-[22%]">Kết quả kiểm chứng</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {report.feasibility.facilityScenarios.map((sc) => {
                              const badgeClass =
                                sc.tierCode === 'full'
                                  ? 'bg-emerald-50/50'
                                  : sc.tierCode === 'standard'
                                    ? 'bg-sky-50/40'
                                    : 'bg-amber-50/50';
                              return (
                                <tr key={sc.tierCode} className="align-top">
                                  <td className={`py-2.5 px-3 ${badgeClass}`}>
                                    <div className="font-bold text-slate-900">{sc.tierTitle}</div>
                                    <div className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                                      {sc.schoolContext}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-800 leading-relaxed">
                                    {sc.spaceAndEquipmentPlan}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-800 leading-relaxed">
                                    {sc.organizationMethod}
                                  </td>
                                  <td className="py-2.5 px-3 text-emerald-950 bg-emerald-50/20 leading-relaxed font-medium">
                                    {sc.expectedOutcome}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* III. Danh mục hồ sơ minh chứng thực địa */}
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1.5">
                      <div className="text-xs font-bold uppercase tracking-wide text-slate-800">
                        III. Danh mục minh chứng thực địa đề xuất lưu hồ sơ (Dự giờ · SKKN · Kiểm định)
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700 leading-relaxed list-none pl-0">
                        {report.feasibility.verificationChecklist.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {activeTab === 'diff' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 leading-relaxed">
                      <strong>Nguyên tắc tách file:</strong> Mặc định bộ giáo án chính luôn giữ nguyên
                      100% bố cục chuẩn của Bộ GD&amp;ĐT (Công văn 2345 cho Tiểu học, Công văn 5512 cho
                      THCS/THPT) để thầy cô nộp duyệt chuyên môn gọn gàng, không bị dài trang. Khi cần
                      dạy theo hướng song ngữ/quốc tế hoặc dự giờ chất lượng cao, thầy cô có thể{' '}
                      <strong>tải file Phụ lục tách riêng</strong> hoặc{' '}
                      <strong>tick chọn chèn trực tiếp</strong> vào cuối giáo án.
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-200 text-slate-800">
                            <th className="py-2.5 px-3 font-bold w-[22%]">Phương diện</th>
                            <th className="py-2.5 px-3 font-bold w-[39%]">
                              Bộ giáo án chuẩn Việt Nam hiện tại
                            </th>
                            <th className="py-2.5 px-3 font-bold w-[39%]">
                              Điểm bổ sung ở Phụ lục Chuẩn Quốc tế
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {report.keyDifferences.map((row, idx) => (
                            <tr key={idx} className="align-top">
                              <td className="py-2.5 px-3 font-bold text-slate-900 bg-slate-50/60">
                                {row.aspect}
                              </td>
                              <td className="py-2.5 px-3 text-slate-700 leading-relaxed">
                                {row.currentVnStatus}
                              </td>
                              <td className="py-2.5 px-3 text-emerald-950 bg-emerald-50/30 leading-relaxed">
                                {row.internationalUpgrade}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={insertEnabled}
                    onChange={(e) => onToggleInsert(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 cursor-pointer"
                  />
                  <span>Chèn trực tiếp Phụ lục Quốc tế vào giáo án chính</span>
                </label>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handlePrintStandalone}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In Phụ lục riêng (A4)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadStandalone}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-2xs"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Tải file Phụ lục riêng (.doc)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export const InternationalStandardViBlock: React.FC<{
  input: BuildIntlViPackInput;
  enabled: boolean;
}> = ({ input, enabled }) => {
  if (!enabled) return null;
  const pack = buildInternationalStandardPackVi(input);

  return (
    <div
      className="mt-4 p-3 border border-slate-600 bg-slate-50/70 rounded-xs text-[11pt] leading-[1.4] text-slate-950 break-inside-avoid"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      <div className="font-bold uppercase text-[11.5pt] text-slate-950 border-b border-slate-400 pb-1 mb-1.5">
        PHỤ LỤC CHUẨN TRƯỜNG HỌC QUỐC TẾ — {pack.frameworkBadge}
      </div>
      <div className="italic text-[10.5pt] text-slate-700 mb-2">{pack.standardAlignment}</div>

      <div className="mb-1.5">
        <strong>1. Câu hỏi định hướng tìm tòi (Inquiry Question):</strong> {pack.inquiryQuestion}
      </div>

      <div className="mb-2">
        <strong>2. Tiêu chí thành công của học sinh (Success Criteria — &ldquo;Em có thể...&rdquo;):</strong>
        <div className="pl-3 mt-0.5 space-y-0.5">
          {pack.successCriteria.map((item, idx) => (
            <div key={idx}>✓ {item}</div>
          ))}
        </div>
      </div>

      <div className="mb-2">
        <strong>3. Chỉ số vận động &amp; Sinh lý (MVPA · RPE · FITT):</strong>
        <div className="pl-3 mt-0.5 space-y-0.5">
          <div>
            • <em>Thời lượng vận động tích cực:</em> {pack.mvpaAndPhysiology.mvpaTarget}
          </div>
          <div>
            • <em>Mức gắng sức (RPE):</em> {pack.mvpaAndPhysiology.rpeTarget}
          </div>
          <div>
            • <em>Nhịp tim / Khuyến nghị rèn luyện:</em> {pack.mvpaAndPhysiology.fittOrHeartRate}
          </div>
        </div>
      </div>

      <div className="mb-2">
        <strong>4. Phân hóa dạy học theo mô hình STEP &amp; 3 bậc năng lực:</strong>
        <div className="pl-3 mt-0.5 space-y-0.5">
          <div>
            • <strong>S (Không gian):</strong> {pack.stepDifferentiation.space}
          </div>
          <div>
            • <strong>T (Nhiệm vụ):</strong> {pack.stepDifferentiation.task}
          </div>
          <div>
            • <strong>E (Dụng cụ):</strong> {pack.stepDifferentiation.equipment}
          </div>
          <div>
            • <strong>P (Nhóm/Hòa nhập):</strong> {pack.stepDifferentiation.people}
          </div>
          <div className="pt-0.5 text-[10.5pt]">
            <em>Phân tầng 3 bậc:</em> <strong>(a) Đang hình thành:</strong>{' '}
            {pack.stepDifferentiation.emerging} | <strong>(b) Đạt chuẩn:</strong>{' '}
            {pack.stepDifferentiation.proficient} | <strong>(c) Nâng cao:</strong>{' '}
            {pack.stepDifferentiation.extending}
          </div>
        </div>
      </div>

      <div className="mb-2">
        <strong>5. Bảng đánh giá rủi ro &amp; An toàn sân bãi (Risk Assessment):</strong>
        <table className="w-full border-collapse mt-1 text-[10pt] bg-white">
          <thead>
            <tr className="bg-slate-200/80">
              <th className="border border-slate-700 px-2 py-1 text-left w-[32%]">Mối nguy tiềm ẩn</th>
              <th className="border border-slate-700 px-2 py-1 text-left w-[36%]">Biện pháp phòng ngừa</th>
              <th className="border border-slate-700 px-2 py-1 text-left w-[32%]">Phương án xử lý</th>
            </tr>
          </thead>
          <tbody>
            {pack.riskAssessment.map((row, idx) => (
              <tr key={idx}>
                <td className="border border-slate-700 px-2 py-1 align-top">{row.hazard}</td>
                <td className="border border-slate-700 px-2 py-1 align-top">{row.prevention}</td>
                <td className="border border-slate-700 px-2 py-1 align-top">{row.response}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-2">
        <strong>6. Thang Rubric đánh giá định lượng 4 mức (IB / SHAPE):</strong>
        <table className="w-full border-collapse mt-1 text-[9.5pt] bg-white">
          <thead>
            <tr className="bg-slate-200/80">
              <th className="border border-slate-700 px-1.5 py-1 text-left w-[20%]">Tiêu chí</th>
              <th className="border border-slate-700 px-1.5 py-1 text-left w-[20%]">Mức 1 (1–2)</th>
              <th className="border border-slate-700 px-1.5 py-1 text-left w-[20%]">Mức 2 (3–4)</th>
              <th className="border border-slate-700 px-1.5 py-1 text-left w-[20%]">Mức 3 (5–6)</th>
              <th className="border border-slate-700 px-1.5 py-1 text-left w-[20%]">Mức 4 (7–8)</th>
            </tr>
          </thead>
          <tbody>
            {pack.rubric.map((row, idx) => (
              <tr key={idx}>
                <td className="border border-slate-700 px-1.5 py-1 align-top font-bold">
                  {row.criterion}
                  <div className="font-normal italic text-[9pt] text-slate-600">({row.code})</div>
                </td>
                <td className="border border-slate-700 px-1.5 py-1 align-top">{row.level1}</td>
                <td className="border border-slate-700 px-1.5 py-1 align-top">{row.level2}</td>
                <td className="border border-slate-700 px-1.5 py-1 align-top">{row.level3}</td>
                <td className="border border-slate-700 px-1.5 py-1 align-top">{row.level4}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <strong>7. Đánh giá đồng đẳng &amp; Vé phản tư cuối tiết (Exit Ticket — 2 phút):</strong>
        <div className="pl-3 mt-0.5 space-y-0.5">
          <div>• {pack.peerCheckCue}</div>
          {pack.exitTicketPrompts.map((prompt, idx) => (
            <div key={idx}>
              {idx + 1}. {prompt}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
