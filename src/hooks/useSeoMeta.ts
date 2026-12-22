import { useEffect } from 'react';
import { GradeLevel } from '../types/gdtc';
import type { AppLanguage } from '../contexts/LanguageContext';

interface SeoMetaParams {
  activeTab: string;
  grade: GradeLevel;
  week: number;
  title?: string;
  lang?: AppLanguage;
  fanpageUrl?: string;
  facebookGroupUrl?: string;
  supportEmail?: string;
  supportPhone?: string;
}

const DEFAULT_FANPAGE_URL = 'https://www.facebook.com/PESMARTPLAN20';
const DEFAULT_FACEBOOK_GROUP_URL = 'https://www.facebook.com/groups/1439037848220116';
const OFFICIAL_VI_URL = 'https://giaoan2018.vercel.app/';
const OFFICIAL_EN_URL = 'https://pe-smart-planner.vercel.app/';
const AUTHOR_ZALO_URL = 'https://zalo.me/0915900112';

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertDynamicJsonLd(payload: Record<string, unknown>) {
  let scriptEl = document.getElementById('dynamic-seo-jsonld') as HTMLScriptElement | null;
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = 'dynamic-seo-jsonld';
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = JSON.stringify(payload);
}

const TAB_SLUG_MAP: Record<string, string> = {
  'tab-scan': 'scan',
  'tab-img-library': 'extract',
  'tab-template': 'template',
  'tab-library': 'library',
  'tab-generator': 'generator',
  'tab-export': 'export',
  'tab-template-lab': 'template-lab',
  'tab-intro': 'intro',
  'tab-feedback': 'feedback',
};

export function useSeoMeta({
  activeTab,
  grade,
  week,
  title,
  lang = 'vi',
  fanpageUrl,
  facebookGroupUrl,
  supportEmail,
  supportPhone,
}: SeoMetaParams) {
  useEffect(() => {
    const isEn = lang === 'en';
    const semesterLabel = week <= 18 ? 'Học kỳ I' : 'Học kỳ II';
    const cleanLesson = (title || '').replace(/\s+/g, ' ').trim();

    let pageTitle = isEn
      ? 'PE SmartPlan 2.0 — K–12 Physical Education Lesson Planner'
      : 'PE SmartPlan 2.0 — Soạn Giáo Án GDTC 2018 & Sơ Đồ Đội Hình';
    let pageDescription = isEn
      ? 'Create K–12 PE lesson plans in minutes for Singapore MOE, Philippines MAPEH, Malaysia PJPK, Indonesia PJOK, IB & Vietnam GDPT 2018 with court diagrams & Word A4 export.'
      : 'Soạn giáo án GDTC GDPT 2018 (Tiểu học CV 2345, THCS/THPT CV 5512) trong 15 phút: bóc tách ảnh SGK 2K–4K, nhấp ảnh tạo sơ đồ đội hình chuẩn sân trường, xuất Word A4.';

    if (isEn) {
      switch (activeTab) {
        case 'tab-scan':
          pageTitle = `Grade ${grade} PE Textbook Visual Extractor — PE SmartPlan 2.0`;
          pageDescription = `Extract crisp 2K–4K Physical Education movement illustrations from Grade ${grade} textbooks to embed directly into lesson plans and court diagrams.`;
          break;
        case 'tab-img-library':
          pageTitle = `PE Movement Visuals & Game Library (Grade ${grade}) — PE SmartPlan 2.0`;
          pageDescription = `Organized Physical Education movement visuals, active warm-up games, and practical schoolyard court formation diagrams for Grade ${grade}.`;
          break;
        case 'tab-library':
          pageTitle = `K–12 PE Lesson Scenarios & Weekly Plans (Week ${week}) — PE SmartPlan 2.0`;
          pageDescription = `Browse structured warm-up drills, skill progressions, active games, and weekly Physical Education teaching templates for Week ${week}.`;
          break;
        case 'tab-generator':
          pageTitle = cleanLesson
            ? `PE Lesson Plan Grade ${grade} Week ${week}: ${cleanLesson.slice(0, 28)} — PE SmartPlan`
            : `K–12 PE Lesson Builder Grade ${grade} Week ${week} — PE SmartPlan 2.0`;
          pageDescription = `Build curriculum-aligned PE lessons with 1-click image-to-court-formation diagrams, differentiation, safety cues, and A4 Microsoft Word export.`;
          break;
        case 'tab-export':
          pageTitle = `Export A4 Word PE Lesson Plans (Grade ${grade} Week ${week}) — PE SmartPlan 2.0`;
          pageDescription = `Preview, print A4, and download clean Microsoft Word (.DOCX) PE lesson plans, court diagrams, and full-semester teaching bundles.`;
          break;
        case 'tab-intro':
          pageTitle = 'About PE SmartPlan 2.0 — K–12 PE Lesson Plans, Diagrams & Community';
          pageDescription = `Discover PE SmartPlan 2.0 features, official app URLs, supported Southeast Asian & International PE curricula, and our global PE teacher community.`;
          break;
        case 'tab-feedback':
          pageTitle = 'PE Teacher Community Feedback & Support — PE SmartPlan 2.0';
          pageDescription = `Read teacher reviews, share feature suggestions, and connect directly with @HL PE SmartPlan 2.0.`;
          break;
        default:
          break;
      }
    } else {
      switch (activeTab) {
        case 'tab-scan':
          pageTitle = `Bóc Tách Ảnh SGK GDTC Lớp ${grade} Kết Nối Tri Thức — PE SmartPlan 2.0`;
          pageDescription = `Xem và bóc tách hình ảnh động tác bài thể dục từ SGK GDTC Lớp ${grade} Kết nối tri thức sắc nét 2K–4K để chèn giáo án Word và dựng sơ đồ đội hình.`;
          break;
        case 'tab-img-library':
          pageTitle = `Kho Ảnh Động Tác & Trò Chơi GDTC Lớp ${grade} — PE SmartPlan 2.0`;
          pageDescription = `Thư viện hình ảnh động tác bài thể dục lớp 1–5, trò chơi vận động và sơ đồ đội hình chuẩn thực tế sân trường theo SGK GDTC Kết nối tri thức.`;
          break;
        case 'tab-library':
          pageTitle = `Kế Hoạch Dạy Học & Kịch Bản GDTC Lớp ${grade} Tuần ${week} — PE SmartPlan 2.0`;
          pageDescription = `Kho kịch bản khởi động, luyện tập, trò chơi vận động và kế hoạch dạy học tuần ${week} (${semesterLabel}) môn GDTC Tiểu học chuẩn GDPT 2018.`;
          break;
        case 'tab-generator':
          pageTitle = cleanLesson
            ? `Giáo Án GDTC Lớp ${grade} Tuần ${week}: ${cleanLesson.slice(0, 28)} — PE SmartPlan`
            : `Soạn Giáo Án GDTC Lớp ${grade} Tuần ${week} (${semesterLabel}) — PE SmartPlan 2.0`;
          pageDescription = `Soạn giáo án tuần ${week} (${semesterLabel}) môn GDTC Lớp ${grade} tích hợp KNS, BVMT, QCN, ATGT, Năng lực số; nhấp ảnh Cột Nội dung để dựng sơ đồ đội hình chuẩn sân trường.`;
          break;
        case 'tab-export':
          pageTitle = `Tải Giáo Án GDTC Lớp ${grade} Tuần ${week} & Trọn Bộ Học Kỳ — PE SmartPlan 2.0`;
          pageDescription = `Xem trước, in A4 và tải file Word (.DOCX) giáo án GDTC Lớp ${grade} Tuần ${week}, tải trọn bộ Học kỳ I, Học kỳ II và giáo án tích hợp cả năm học.`;
          break;
        case 'tab-intro':
          pageTitle = 'PE SmartPlan 2.0 — Giới Thiệu Ứng Dụng, Tính Năng & Cộng Đồng GDTC';
          pageDescription = `Khám phá trọn bộ tính năng PE SmartPlan 2.0, đường dẫn ứng dụng chính thức, Fanpage & cộng đồng giáo viên GDTC 2018 trên Facebook và Zalo hỗ trợ.`;
          break;
        case 'tab-feedback':
          pageTitle = 'Đánh Giá & Góp Ý Cộng Đồng Giáo Viên GDTC — PE SmartPlan 2.0';
          pageDescription = `Nhận xét thực tế từ giáo viên Thể dục Tiểu học, THCS, THPT và hòm thư góp ý phát triển kho học liệu PE SmartPlan 2.0.`;
          break;
        default:
          break;
      }
    }

    document.title = pageTitle;
    setMetaTag('name', 'description', pageDescription);
    setMetaTag('property', 'og:title', pageTitle);
    setMetaTag('property', 'og:description', pageDescription);
    setMetaTag('property', 'og:locale', isEn ? 'en_US' : 'vi_VN');
    setMetaTag('name', 'twitter:title', pageTitle);
    setMetaTag('name', 'twitter:description', pageDescription);

    try {
      const origin = window.location.origin;
      const slug = TAB_SLUG_MAP[activeTab] || 'generator';
      const canonicalParams = new URLSearchParams();
      canonicalParams.set('tab', slug);
      if (activeTab === 'tab-export' || activeTab === 'tab-generator') {
        canonicalParams.set('khoi', String(grade));
        canonicalParams.set('tuan', String(week));
      } else if (activeTab === 'tab-scan' || activeTab === 'tab-img-library') {
        canonicalParams.set('khoi', String(grade));
      }
      const canonicalUrl = `${origin}/?${canonicalParams.toString()}`;
      const ogBannerUrl = `${origin}/assets/aistudio/Banner_PE_SMART_PLAN_401986ac.webp`;
      setCanonicalLink(canonicalUrl);
      setMetaTag('property', 'og:url', canonicalUrl);
      setMetaTag('property', 'og:image', ogBannerUrl);
      setMetaTag('name', 'twitter:image', ogBannerUrl);

      const sameAsLinks = Array.from(
        new Set(
          [
            OFFICIAL_VI_URL,
            OFFICIAL_EN_URL,
            fanpageUrl && /^https?:\/\//i.test(fanpageUrl.trim())
              ? fanpageUrl.trim()
              : DEFAULT_FANPAGE_URL,
            facebookGroupUrl && /^https?:\/\//i.test(facebookGroupUrl.trim())
              ? facebookGroupUrl.trim()
              : DEFAULT_FACEBOOK_GROUP_URL,
            AUTHOR_ZALO_URL,
          ].filter(Boolean)
        )
      );

      upsertDynamicJsonLd({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: pageTitle,
        description: pageDescription,
        url: canonicalUrl,
        inLanguage: isEn ? 'en' : 'vi',
        isPartOf: {
          '@type': 'WebApplication',
          name: 'PE SmartPlan 2.0',
          url: isEn ? OFFICIAL_EN_URL : OFFICIAL_VI_URL,
          sameAs: sameAsLinks,
          applicationCategory: 'EducationalApplication',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: isEn ? 'USD' : 'VND',
          },
        },
        publisher: {
          '@type': 'Organization',
          name: 'PE SmartPlan 2.0 (@HL PE SM2.0)',
          url: isEn ? OFFICIAL_EN_URL : OFFICIAL_VI_URL,
          email: supportEmail || 'quantri@smartplan.pro.vn',
          telephone: supportPhone || '0915900112',
          sameAs: sameAsLinks,
        },
      });
    } catch {
      // Ignore URL errors in restricted sandbox environments
    }
  }, [activeTab, grade, week, title, lang, fanpageUrl, facebookGroupUrl, supportEmail, supportPhone]);
}
