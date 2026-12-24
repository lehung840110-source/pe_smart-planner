import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  Loader2,
  Mail,
  MessageSquareHeart,
  Send,
  Sparkles,
  X
} from 'lucide-react';
import {
  EDUCATION_LEVEL_LABELS,
  markTab6WelcomeSurveyHandled,
  Q1_LABELS,
  Q2_LABELS,
  Q3_LABELS,
  Q4_LABELS,
  Q5_LABELS,
  submitTeacherWelcomeSurvey,
  SurveyEducationLevel,
  SurveyQ1Satisfied,
  SurveyQ2ImproveUi,
  SurveyQ3Curriculum,
  SurveyQ4Difficulty,
  SurveyQ5UsefulReturn
} from '../services/teacherSurveyService';

interface Tab6WelcomeSurveyModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacherEmail?: string | null;
  teacherName?: string;
  schoolName?: string;
  weekViewed: number;
  defaultEducationLevel?: SurveyEducationLevel;
  detectedGradesLabel: string;
  detectedClassesLabel?: string;
  onSubmitted?: (savedToCloud: boolean) => void;
}

const GRADE_CHIPS_BY_LEVEL: Record<SurveyEducationLevel, string[]> = {
  tieu_hoc: ['Khối 1', 'Khối 2', 'Khối 3', 'Khối 4', 'Khối 5'],
  thcs: ['Khối 6', 'Khối 7', 'Khối 8', 'Khối 9'],
  thpt: ['Khối 10', 'Khối 11', 'Khối 12'],
  lien_cap: ['Tiểu học (1–5)', 'THCS (6–9)', 'THPT (10–12)']
};

export const Tab6WelcomeSurveyModal: React.FC<Tab6WelcomeSurveyModalProps> = ({
  isOpen,
  onClose,
  teacherEmail,
  teacherName,
  schoolName,
  weekViewed,
  defaultEducationLevel = 'tieu_hoc',
  detectedGradesLabel,
  detectedClassesLabel,
  onSubmitted
}) => {
  const [educationLevel, setEducationLevel] = useState<SurveyEducationLevel>(defaultEducationLevel);
  const [teachingGrades, setTeachingGrades] = useState<string>(
    detectedClassesLabel
      ? `${detectedGradesLabel} (${detectedClassesLabel})`
      : detectedGradesLabel || 'Khối 1'
  );

  // 5 Quick Multiple-Choice Questions
  const [q1Satisfied, setQ1Satisfied] = useState<SurveyQ1Satisfied>('rat_hai_long');
  const [q2ImproveUi, setQ2ImproveUi] = useState<SurveyQ2ImproveUi>('rat_tot');
  const [q3Curriculum, setQ3Curriculum] = useState<SurveyQ3Curriculum>('chuan_xac');
  const [q4Difficulty, setQ4Difficulty] = useState<SurveyQ4Difficulty>('khong_kho_khan');
  const [q4Detail, setQ4Detail] = useState<string>('');
  const [q5UsefulReturn, setQ5UsefulReturn] =
    useState<SurveyQ5UsefulReturn>('rat_huu_ich_se_quay_lai');
  const [unreasonableSuggestion, setUnreasonableSuggestion] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedDone, setSubmittedDone] = useState(false);

  // Keep detected grades synced whenever modal reopens with updated schedule/grade context
  useEffect(() => {
    if (!isOpen) return;
    setSubmittedDone(false);
    setEducationLevel(defaultEducationLevel);
    const defaultLabel = detectedClassesLabel
      ? `${detectedGradesLabel} (Lớp: ${detectedClassesLabel})`
      : detectedGradesLabel || 'Khối 1';
    setTeachingGrades(defaultLabel);
  }, [isOpen, defaultEducationLevel, detectedGradesLabel, detectedClassesLabel]);

  const displayEmail = useMemo(() => {
    const clean = String(teacherEmail || '').trim();
    return clean || 'Khách trải nghiệm';
  }, [teacherEmail]);

  if (!isOpen) return null;

  const handleDismiss = () => {
    if (!submittedDone) {
      markTab6WelcomeSurveyHandled(teacherEmail, 'dismissed');
    }
    onClose();
  };

  const toggleGradeChip = (chip: string) => {
    const parts = teachingGrades
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.includes(chip)) {
      const next = parts.filter((p) => p !== chip);
      setTeachingGrades(next.length > 0 ? next.join(', ') : chip);
    } else {
      const cleanedExisting = parts.filter((p) => !p.includes('('));
      setTeachingGrades([...cleanedExisting, chip].join(', '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await submitTeacherWelcomeSurvey({
        email: teacherEmail || 'guest@pesmartplan.local',
        teacherName: teacherName || '',
        schoolName: schoolName || '',
        educationLevel,
        teachingGrades: teachingGrades.trim() || detectedGradesLabel || 'Khối 1',
        weekViewed,
        q1Satisfied,
        q2ImproveUi,
        q3CurriculumPedagogy: q3Curriculum,
        q4DifficultyLevel: q4Difficulty,
        q4DifficultyDetail: q4Detail,
        q5UsefulAndReturn: q5UsefulReturn,
        unreasonableSuggestion
      });
      setSubmittedDone(true);
      onSubmitted?.(res.savedToCloud);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tab6-welcome-survey-title"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header Banner */}
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 text-white shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>PeSmartPlan 2.0 · Xem &amp; Xuất Giáo Án (Tab 6)</span>
              </div>
              <h2
                id="tab6-welcome-survey-title"
                className="text-base sm:text-lg font-extrabold leading-snug text-white"
              >
                Chào mừng quý thầy cô vừa truy cập PeSmartPlan 2.0!
              </h2>
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 border border-white/25 font-bold text-white max-w-full truncate">
                  <Mail className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                  <span className="truncate">{displayEmail}</span>
                </span>
                {teacherName && (
                  <span className="text-emerald-100 font-medium truncate">
                    ({teacherName})
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Đóng thông báo"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {submittedDone ? (
          <div className="p-6 sm:p-8 text-center space-y-4 overflow-y-auto">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-lg font-extrabold text-slate-900">
                Đã ghi nhận góp ý của quý thầy cô!
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Trân trọng cảm ơn quý thầy cô (<span className="font-semibold text-slate-800">{displayEmail}</span>) đã ủng hộ và đóng góp ý kiến thực tế để <strong className="text-emerald-700">PeSmartPlan 2.0</strong> ngày càng chuẩn xác, hữu ích hơn cho việc soạn giảng môn GDTC.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition cursor-pointer"
              >
                Tiếp tục xem &amp; xuất giáo án Tuần {weekViewed}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-slate-800">
              {/* Teaching Context: Education Level & Classes */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <GraduationCap className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Thông tin giảng dạy của quý thầy cô</span>
                  <span className="ml-auto text-[11px] font-semibold text-slate-500">
                    Đang xem Tuần {weekViewed}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Cấp học đang giảng dạy
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(Object.keys(EDUCATION_LEVEL_LABELS) as SurveyEducationLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setEducationLevel(lvl)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold border text-left transition cursor-pointer ${
                            educationLevel === lvl
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                          }`}
                        >
                          {EDUCATION_LEVEL_LABELS[lvl]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Khối / Lớp quý thầy cô đang dạy
                    </label>
                    <input
                      type="text"
                      value={teachingGrades}
                      onChange={(e) => setTeachingGrades(e.target.value)}
                      maxLength={120}
                      placeholder="VD: Khối 1, 3, 5 (Lớp 1A1, 3A1, 5A2)"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {GRADE_CHIPS_BY_LEVEL[educationLevel].map((chip) => {
                        const active = teachingGrades.includes(chip);
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => toggleGradeChip(chip)}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition cursor-pointer ${
                              active
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Invitation text */}
              <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200/80 text-xs text-sky-950 leading-relaxed flex items-start gap-2">
                <MessageSquareHeart className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <p>
                  Kính mời quý thầy cô dành <strong>30 giây</strong> chọn nhanh trắc nghiệm bên dưới và{' '}
                  <strong>gợi ý, đề xuất những phần còn bất hợp lý hoặc chưa phù hợp</strong> với đặc thù lớp học của thầy cô để đội ngũ hoàn thiện ngay.
                </p>
              </div>

              {/* Quick 5-Question Multiple Choice Survey */}
              <div className="space-y-3.5">
                {/* Question 1 */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <p className="text-xs font-extrabold text-slate-900">
                    1. Thầy cô có hoàn toàn hài lòng với ứng dụng không?
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(Object.keys(Q1_LABELS) as SurveyQ1Satisfied[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setQ1Satisfied(key)}
                        className={`px-2.5 py-2 rounded-lg text-[11.5px] font-bold border text-center transition cursor-pointer ${
                          q1Satisfied === key
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        {Q1_LABELS[key]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question 2 */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <p className="text-xs font-extrabold text-slate-900">
                    2. Về giao diện, ứng dụng có cần cải thiện gì không?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(Object.keys(Q2_LABELS) as SurveyQ2ImproveUi[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setQ2ImproveUi(key)}
                        className={`px-3 py-2 rounded-lg text-[11.5px] font-bold border text-left transition cursor-pointer ${
                          q2ImproveUi === key
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        {Q2_LABELS[key]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question 3 */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <p className="text-xs font-extrabold text-slate-900">
                    3. Cần đảm bảo nội dung chương trình, quy tắc sư phạm như thế nào?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(Object.keys(Q3_LABELS) as SurveyQ3Curriculum[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setQ3Curriculum(key)}
                        className={`px-3 py-2 rounded-lg text-[11.5px] font-bold border text-left transition cursor-pointer ${
                          q3Curriculum === key
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        {Q3_LABELS[key]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question 4 */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <p className="text-xs font-extrabold text-slate-900">
                    4. Khi quý thầy cô sử dụng có gặp khó khăn gì không?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(Object.keys(Q4_LABELS) as SurveyQ4Difficulty[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setQ4Difficulty(key)}
                        className={`px-3 py-2 rounded-lg text-[11.5px] font-bold border text-left transition cursor-pointer ${
                          q4Difficulty === key
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        {Q4_LABELS[key]}
                      </button>
                    ))}
                  </div>
                  {q4Difficulty !== 'khong_kho_khan' && (
                    <input
                      type="text"
                      value={q4Detail}
                      onChange={(e) => setQ4Detail(e.target.value)}
                      maxLength={800}
                      placeholder="Thầy cô mô tả ngắn khó khăn vừa gặp để hệ thống khắc phục ngay..."
                      className="w-full mt-1 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50/40 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  )}
                </div>

                {/* Question 5 */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <p className="text-xs font-extrabold text-slate-900">
                    5. Có phù hợp, hữu ích với công việc soạn giảng hiện tại không, thầy cô sẽ quay lại trong tương lai chứ?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(Object.keys(Q5_LABELS) as SurveyQ5UsefulReturn[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setQ5UsefulReturn(key)}
                        className={`px-3 py-2 rounded-lg text-[11.5px] font-bold border text-left transition cursor-pointer ${
                          q5UsefulReturn === key
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        {Q5_LABELS[key]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Open Suggestion Box */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-900">
                  Gợi ý, đề xuất những phần còn bất hợp lý hoặc chưa phù hợp với quý thầy cô:
                </label>
                <textarea
                  rows={3}
                  value={unreasonableSuggestion}
                  onChange={(e) => setUnreasonableSuggestion(e.target.value)}
                  maxLength={1200}
                  placeholder="VD: Phần nào trong giáo án chưa đúng mẫu trường thầy cô, thiếu sơ đồ động tác nào, hay muốn bổ sung tính năng gì..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-emerald-500 resize-y"
                />
              </div>

              {/* Warm Closing Gratitude */}
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
                <HeartHandshake className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Trân trọng cảm ơn quý thầy cô đã ủng hộ và góp ý!</span>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDismiss}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Để sau · Xem giáo án ngay
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang gửi góp ý...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Gửi góp ý &amp; tiếp tục xem giáo án</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
