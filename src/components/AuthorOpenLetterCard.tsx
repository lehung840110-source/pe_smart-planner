import React, { useEffect, useState } from 'react';
import { Mail, Phone, MessageSquareHeart, X, ArrowRight } from 'lucide-react';
import { ADMIN_NOTIFICATION_EMAIL } from '../services/googleGmailService';
import { useLanguage } from '../contexts/LanguageContext';
import tributePostcardEnImg from '../assets/images/tribute_postcard_en_1797385280080.jpg';

const AUTHOR_PHONE_VI = '0915900112';
const AUTHOR_PHONE_INTL = '+84 915 900 112';
const AUTHOR_ZALO_URL = 'https://zalo.me/0915900112';
const TRIBUTE_POSTCARD_VI_SRC = '/assets/aistudio/Thi_p_Tri__n_Qu__Th_y_C__819310e0.png';

const AIRMAIL_FRAME_CLASS =
  'bg-[repeating-linear-gradient(-45deg,#dc2626_0px,#dc2626_14px,#ffffff_14px,#ffffff_24px,#1d4ed8_24px,#1d4ed8_38px,#ffffff_38px,#ffffff_48px)]';

interface AuthorOpenLetterCardProps {
  variant?: 'intro' | 'login';
  lang?: 'vi' | 'en';
  onOpenFeedback?: () => void;
}

export const AuthorOpenLetterCard: React.FC<AuthorOpenLetterCardProps> = ({
  variant = 'intro',
  lang,
  onOpenFeedback
}) => {
  const { isEn: ctxIsEn } = useLanguage();
  const isEn = lang ? lang === 'en' : ctxIsEn;
  const isLogin = variant === 'login';
  const [imgFailed, setImgFailed] = useState(false);

  const postcardSrc = isEn ? tributePostcardEnImg : TRIBUTE_POSTCARD_VI_SRC;
  const postcardAlt = isEn
    ? 'Thank You Postcard — Dear PE Teachers — PE Smart Plan'
    : 'Thiệp Tri ân kính gửi Quý Thầy Cô — PE Smart Plan';

  useEffect(() => {
    setImgFailed(false);
  }, [postcardSrc]);

  return (
    <section className={`${AIRMAIL_FRAME_CLASS} p-[5px] sm:p-[6px] rounded-2xl shadow-sm`}>
      <div
        className={`rounded-[12px] bg-white overflow-hidden ${
          isLogin ? 'p-3.5 sm:p-4 space-y-3' : 'p-5 sm:p-6 space-y-5'
        }`}
      >
        {/* Top Layout: Postcard Artwork + Tribute Headline */}
        <div
          className={
            isLogin
              ? 'space-y-2.5'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-center'
          }
        >
          {/* Embedded Airmail Gratitude Postcard Artwork */}
          <div className={isLogin ? 'w-full' : 'lg:col-span-5'}>
            {!imgFailed ? (
              <div className="rounded-xl overflow-hidden border border-sky-100 bg-sky-50/40 shadow-2xs">
                <img
                  src={postcardSrc}
                  alt={postcardAlt}
                  referrerPolicy="no-referrer"
                  loading={isLogin ? 'eager' : 'lazy'}
                  onError={() => setImgFailed(true)}
                  className={`w-full object-cover block ${
                    isLogin ? 'max-h-44 sm:max-h-52 object-center' : 'aspect-[16/9] object-center'
                  }`}
                />
              </div>
            ) : (
              <div className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-rose-50 px-5 py-6 text-center space-y-1">
                <p className="text-2xl font-extrabold text-red-600">
                  {isEn ? '💌 Thank You' : '💌 Tri ân'}
                </p>
                <p className="text-sm font-bold text-blue-900">
                  {isEn ? 'Dear PE Teachers' : 'Kính gửi: Quý Thầy Cô'}
                </p>
                <p className="text-xs text-slate-600">@HL PE SmartPlan 2.0</p>
              </div>
            )}
          </div>

          {/* Tribute Title & Opening */}
          <div className={isLogin ? 'space-y-1.5' : 'lg:col-span-7 space-y-2.5'}>
            <p className="text-xs font-semibold text-blue-700">
              {isEn
                ? '💌 Gratitude Note · @HL PE SmartPlan 2.0 · Long-Term Educator Community'
                : '💌 Thiệp Tri Ân · @HL PE SmartPlan 2.0 · Đồng Hành Kết Nối Lâu Dài'}
            </p>
            <h3
              className={`${
                isLogin ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
              } font-extrabold text-red-600 leading-snug text-balance`}
            >
              {isEn
                ? '❤️ HONORING THE TIRELESS EFFORTS & DEDICATION OF PE TEACHERS WORLDWIDE 🌟'
                : '❤️ TRI ÂN NHỮNG NỖ LỰC ĐÓNG GÓP KHÔNG MỆT MỎI CỦA QUÝ THẦY CÔ 🌟'}
            </h3>
            <p
              className={`${
                isLogin ? 'text-xs' : 'text-xs sm:text-sm'
              } text-slate-700 leading-relaxed`}
            >
              {isEn
                ? '🌹 With our deepest gratitude, we honor the tireless efforts, passion, and everyday dedication of Physical Education teachers — the educators who nurture healthy habits, build resilience, and spark joy for generations of students on every court and field. 🏃‍♂️💪'
                : '🌹 Xin gửi lời tri ân sâu sắc nhất tới những nỗ lực, tâm huyết và sự cống hiến thầm lặng không mệt mỏi của Quý thầy cô bộ môn Giáo dục Thể chất — những người mỗi ngày gieo mầm sức khỏe, rèn ý chí bền bỉ và truyền năng lượng tích cực cho biết bao thế hệ học trò trên sân tập. 🏃‍♂️💪'}
            </p>
          </div>
        </div>

        {/* Hairline Divider + Author Open Letter */}
        {isEn ? (
          <div
            className={`pt-3 border-t border-slate-100 ${
              isLogin ? 'text-xs space-y-2' : 'text-xs sm:text-sm space-y-2.5'
            } text-slate-700 leading-relaxed`}
          >
            <p>
              💡 <strong className="text-slate-900">A truly great application is never just a personal project</strong> — it is a practical tool that belongs to the entire teaching community. As the author of this{' '}
              <strong className="text-blue-900">⚡ fast, time-saving PE lesson planning workspace</strong>, my mission is to take repetitive weekly paperwork off your shoulders so you have more energy for your students, your well-being, and your family.
            </p>
            <p>
              🎁 Right now, PE SmartPlan 2.0 <strong className="text-emerald-800">shares its value freely</strong> with an even greater purpose in mind: building a{' '}
              <strong className="text-slate-900">🌱 connected global community of PE educators</strong> who share ideas, support one another, and elevate Physical Education together every day. ✨
            </p>
            <p>
              💬 I warmly invite fellow PE teachers and colleagues:{' '}
              <strong className="text-blue-900">
                please never hesitate to contact the author directly whenever you need support
              </strong>
              , have suggestions, or would like to collaborate. ❤️{' '}
              <strong className="text-blue-800">@HL PE SmartPlan 2.0</strong> is honored to{' '}
              <strong className="text-slate-900">🤝 walk alongside and stay connected with you</strong> for the long run! 🎓🌟
            </p>
          </div>
        ) : (
          <div
            className={`pt-3 border-t border-slate-100 ${
              isLogin ? 'text-xs space-y-2' : 'text-xs sm:text-sm space-y-2.5'
            } text-slate-700 leading-relaxed`}
          >
            <p>
              💡 <strong className="text-slate-900">Một ứng dụng tốt không phải là ứng dụng của riêng cá nhân nào</strong> — mà là công cụ thực sự hữu ích, thuộc về cả cộng đồng giáo viên. Với tư cách là tác giả xây dựng ứng dụng soạn giáo án GDTC{' '}
              <strong className="text-blue-900">⚡ nhanh chóng, tiết kiệm thời gian</strong>, tôi mong muốn hỗ trợ Quý thầy cô xử lý gọn gàng những công việc giấy tờ lặp đi lặp lại hàng tuần, để thầy cô có thêm thời gian chăm sóc sức khỏe, gia đình và trọn vẹn niềm vui đứng lớp.
            </p>
            <p>
              🎁 Hiện tại, ứng dụng đang <strong className="text-emerald-800">trao đi giá trị miễn phí</strong> đến Quý thầy cô — với mục đích còn lớn lao hơn thế nữa là xây dựng một{' '}
              <strong className="text-slate-900">🌱 mái nhà chuyên môn gắn kết</strong>, cùng sẻ chia kinh nghiệm và nâng đỡ nhau mỗi ngày. ✨
            </p>
            <p>
              💬 Tôi trân trọng kính mời Quý thầy cô, anh chị em đồng nghiệp{' '}
              <strong className="text-blue-900">
                đừng ngần ngại — hãy liên hệ trực tiếp với tác giả bất cứ khi nào cần hỗ trợ
              </strong>
              , góp ý hay mở thêm lượt trải nghiệm. ❤️{' '}
              <strong className="text-blue-800">@HL PE SmartPlan 2.0</strong> mong muốn được{' '}
              <strong className="text-slate-900">🤝 đồng hành và kết nối lâu dài</strong> cùng Quý thầy cô trên mọi chặng đường sự nghiệp trồng người! 🎓🌟
            </p>
          </div>
        )}

        {/* Direct Author Contact Actions */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <a
            href={`mailto:${ADMIN_NOTIFICATION_EMAIL}?subject=${encodeURIComponent(
              isEn
                ? '[PE SmartPlan 2.0] Educator Support & Community Connection'
                : '[PE SmartPlan 2.0] Liên hệ hỗ trợ & kết nối cùng tác giả'
            )}`}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            <span>📧 Email: {ADMIN_NOTIFICATION_EMAIL}</span>
          </a>
          <a
            href={AUTHOR_ZALO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isEn
                ? `💬 Connect (Zalo / Tel): ${AUTHOR_PHONE_INTL}`
                : `💬 Zalo / ĐT: ${AUTHOR_PHONE_VI}`}
            </span>
          </a>
          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <MessageSquareHeart className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{isEn ? '⭐ Send Direct Feedback' : '⭐ Gửi Góp Ý Trực Tiếp'}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

interface AuthorPostLoginWelcomeModalProps {
  isOpen: boolean;
  teacherName?: string;
  lang?: 'vi' | 'en';
  onClose: () => void;
  onOpenFeedback?: () => void;
}

export const AuthorPostLoginWelcomeModal: React.FC<AuthorPostLoginWelcomeModalProps> = ({
  isOpen,
  teacherName,
  lang,
  onClose,
  onOpenFeedback
}) => {
  const { isEn: ctxIsEn } = useLanguage();
  const isEn = lang ? lang === 'en' : ctxIsEn;
  const [imgFailed, setImgFailed] = useState(false);

  const postcardSrc = isEn ? tributePostcardEnImg : TRIBUTE_POSTCARD_VI_SRC;
  const postcardAlt = isEn
    ? 'Thank You Postcard — Dear PE Teachers — PE Smart Plan'
    : 'Thiệp Tri ân kính gửi Quý Thầy Cô — PE Smart Plan';

  useEffect(() => {
    setImgFailed(false);
  }, [postcardSrc]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tribute-postcard-title"
      className="fixed inset-0 z-[130] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      {/* Authentic Airmail Red-White-Blue Striped Outer Postcard Frame */}
      <div
        className={`${AIRMAIL_FRAME_CLASS} p-[7px] sm:p-[9px] rounded-[22px] shadow-2xl w-full max-w-2xl max-h-[94dvh] flex flex-col`}
      >
        <div className="bg-white rounded-[14px] overflow-y-auto flex-1 relative">
          {/* Floating Close Button on Postcard Corner */}
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close appreciation postcard' : 'Đóng thiệp tri ân'}
            className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 shadow-sm flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Top Postcard Hero Artwork */}
          <div className="bg-gradient-to-b from-sky-50/70 to-white border-b border-sky-100">
            {!imgFailed ? (
              <img
                src={postcardSrc}
                alt={postcardAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full max-h-[260px] sm:max-h-[300px] object-cover object-center block"
              />
            ) : (
              <div className="px-6 py-8 text-center bg-gradient-to-br from-sky-50 via-white to-rose-50 space-y-1.5">
                <p className="text-3xl font-extrabold text-red-600">
                  {isEn ? '💌 Thank You' : '💌 Tri ân'}
                </p>
                <p className="text-base font-extrabold text-blue-900">
                  {isEn
                    ? `Dear ${teacherName || 'PE Teachers'}`
                    : `Kính gửi: ${teacherName ? `Quý Thầy/Cô ${teacherName}` : 'Quý Thầy Cô'}`}
                </p>
              </div>
            )}
          </div>

          {/* Stationery Content Area */}
          <div className="p-5 sm:p-6 space-y-4">
            {/* Personalized Greeting & Bold Tribute Title */}
            <div className="text-center space-y-1.5">
              <p className="text-xs font-semibold text-blue-700">
                {isEn
                  ? teacherName
                    ? `Dear ${teacherName} · @HL PE SmartPlan 2.0`
                    : 'Dear Physical Education Educators · @HL PE SmartPlan 2.0'
                  : teacherName
                  ? `Kính gửi Thầy/Cô ${teacherName} · @HL PE SmartPlan 2.0`
                  : 'Kính gửi Quý Thầy Cô Giáo Dục Thể Chất · @HL PE SmartPlan 2.0'}
              </p>
              <h2
                id="tribute-postcard-title"
                className="text-base sm:text-xl font-extrabold text-red-600 leading-snug text-balance"
              >
                {isEn
                  ? '❤️ HONORING THE TIRELESS EFFORTS & DEDICATION OF PE TEACHERS WORLDWIDE 🌟'
                  : '❤️ TRI ÂN NHỮNG NỖ LỰC ĐÓNG GÓP KHÔNG MỆT MỎI CỦA QUÝ THẦY CÔ 🌟'}
              </h2>
            </div>

            {/* Heartfelt Message Body */}
            {isEn ? (
              <div className="pt-3 border-t border-sky-100 space-y-2.5 text-xs sm:text-[13.5px] text-slate-700 leading-relaxed">
                <p>
                  🌹 We extend our <strong className="text-red-700">deepest gratitude</strong> for the tireless efforts, dedication, and daily commitment of Physical Education teachers — who inspire healthy lifestyles, strengthen resilience, and bring joyful energy to generations of students on every field and gym floor! 🏃‍♂️💪
                </p>
                <p>
                  💡 <strong className="text-slate-900">A truly great application is never just a personal project</strong> — it is shared value built for the entire teaching community. As the author of this{' '}
                  <strong className="text-blue-900">⚡ fast, time-saving PE lesson planning app</strong>, I created this workspace to lift repetitive weekly paperwork off your shoulders so you can focus fully on your students.
                </p>
                <p>
                  🎁 Right now, the app <strong className="text-emerald-800">gives its value freely</strong> with an even greater purpose: building a{' '}
                  <strong className="text-slate-900">🌱 warm, collaborative community of PE educators</strong>. 💬 Please{' '}
                  <strong className="text-blue-900">never hesitate to reach out to the author whenever you need support</strong>! ❤️{' '}
                  <strong className="text-blue-800">@HL PE SmartPlan 2.0</strong> looks forward to accompanying and connecting with you for the long run! 🎓✨
                </p>
              </div>
            ) : (
              <div className="pt-3 border-t border-sky-100 space-y-2.5 text-xs sm:text-[13.5px] text-slate-700 leading-relaxed">
                <p>
                  🌹 Xin gửi lời <strong className="text-red-700">tri ân sâu sắc nhất</strong> đến những nỗ lực, sự tận tâm và những đóng góp không mệt mỏi của Quý thầy cô bộ môn Giáo dục Thể chất — những người mỗi ngày bền bỉ rèn luyện thể lực, bồi đắp sức khỏe và truyền ngọn lửa nhiệt huyết tới biết bao thế hệ học sinh! 🏃‍♂️💪
                </p>
                <p>
                  💡 <strong className="text-slate-900">Một ứng dụng tốt không phải là ứng dụng của riêng cá nhân nào</strong> — mà là giá trị chung dành cho cả cộng đồng. Với tư cách là tác giả ứng dụng soạn giáo án GDTC{' '}
                  <strong className="text-blue-900">⚡ nhanh chóng, tiết kiệm thời gian</strong>, tôi xây dựng công cụ này nhằm hỗ trợ Quý thầy cô xử lý gọn gàng các công việc lặp đi lặp lại hàng tuần, để thầy cô thêm thảnh thơi và toàn tâm cho sân tập.
                </p>
                <p>
                  🎁 Hiện tại, ứng dụng <strong className="text-emerald-800">trao đi giá trị miễn phí</strong> với một mục đích lớn lao hơn thế nữa: cùng Quý thầy cô kết nối một{' '}
                  <strong className="text-slate-900">🌱 cộng đồng GDTC sẻ chia và gắn bó</strong>. 💬 Kính mời Quý thầy cô, anh chị em đồng nghiệp{' '}
                  <strong className="text-blue-900">đừng ngần ngại — hãy liên hệ với tác giả bất cứ khi nào cần hỗ trợ</strong>! ❤️{' '}
                  <strong className="text-blue-800">@HL PE SmartPlan 2.0</strong> mong muốn đồng hành kết nối lâu dài cùng Quý thầy cô! 🎓✨
                </p>
              </div>
            )}

            {/* Direct Contact Strip + Primary Action */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${ADMIN_NOTIFICATION_EMAIL}?subject=${encodeURIComponent(
                    isEn
                      ? '[PE SmartPlan 2.0] Educator Support & Community Connection'
                      : '[PE SmartPlan 2.0] Liên hệ hỗ trợ & kết nối cùng tác giả'
                  )}`}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>📧 {ADMIN_NOTIFICATION_EMAIL}</span>
                </a>
                <a
                  href={AUTHOR_ZALO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isEn ? `💬 Zalo: ${AUTHOR_PHONE_INTL}` : `💬 Zalo: ${AUTHOR_PHONE_VI}`}
                  </span>
                </a>
                {onOpenFeedback && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFeedback();
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <MessageSquareHeart className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{isEn ? '⭐ Feedback' : '⭐ Góp Ý'}</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{isEn ? '🚀 Start Planning Lessons' : '🚀 Bắt Đầu Soạn Giáo Án'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
