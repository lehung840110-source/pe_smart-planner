import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AppLanguage = 'vi' | 'en';

const LEGACY_LANG_STORAGE_KEY = 'pe_smartplan_lang_v1';
const MANUAL_LANG_STORAGE_KEY = 'pe_smartplan_lang_manual_v2';

interface LanguageContextValue {
  lang: AppLanguage;
  isEn: boolean;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  /** Concise bilingual helper: returns Vietnamese in 'vi' mode, English in 'en' mode */
  bi: (vi: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'vi',
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
  bi: (vi) => vi,
});

export function detectDomainDefaultLanguage(): AppLanguage | null {
  if (typeof window === 'undefined') return null;
  const host = String(window.location.hostname || '').trim().toLowerCase();
  if (host === 'pe-smart-planner.vercel.app' || host.includes('pe-smart-planner')) {
    return 'en';
  }
  if (
    host === 'smartplan.pro.vn' ||
    host === 'www.smartplan.pro.vn' ||
    host === 'pe.smartplan.pro.vn' ||
    host === 'www.pe.smartplan.pro.vn' ||
    host === 'giaoan2018.vercel.app' ||
    host.includes('giaoan2018')
  ) {
    return 'vi';
  }
  return null;
}

export function detectInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  const domainDefault = detectDomainDefaultLanguage();
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = String(params.get('lang') || '').trim().toLowerCase();
    if (urlLang === 'en' || urlLang === 'vi') {
      localStorage.setItem(MANUAL_LANG_STORAGE_KEY, urlLang);
      localStorage.setItem(LEGACY_LANG_STORAGE_KEY, urlLang);
      return urlLang;
    }

    const manualStored = localStorage.getItem(MANUAL_LANG_STORAGE_KEY);
    if (manualStored === 'en' || manualStored === 'vi') {
      return manualStored;
    }

    if (domainDefault) {
      return domainDefault;
    }

    const legacyStored = localStorage.getItem(LEGACY_LANG_STORAGE_KEY);
    if (legacyStored === 'en' || legacyStored === 'vi') {
      return legacyStored;
    }
  } catch {
    // ignore storage/URL parsing errors
  }
  return domainDefault || 'vi';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => detectInitialLanguage());

  useEffect(() => {
    try {
      localStorage.setItem(LEGACY_LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage quota errors
    }
    if (typeof document !== 'undefined') {
      const nextTitle =
        lang === 'en'
          ? 'PE SmartPlan 2.0 — K–12 Physical Education Lesson Planner'
          : 'PE SmartPlan 2.0 — Soạn Giáo Án GDTC 2018 & Sơ Đồ Đội Hình';
      const nextDescription =
        lang === 'en'
          ? 'Plan K–12 Physical Education lessons in minutes with PE SmartPlan 2.0. Supports Singapore MOE, Philippines MAPEH, Malaysia PJPK, Indonesia PJOK, IB & Vietnam GDPT 2018 with court diagrams & A4 Word export.'
          : 'Soạn giáo án GDTC GDPT 2018 (Tiểu học CV 2345, THCS/THPT CV 5512) trong 15 phút: bóc tách ảnh SGK 2K–4K, phân tích ảnh tạo sơ đồ đội hình chuẩn sân trường, xuất Word A4.';

      document.documentElement.lang = lang;
      document.documentElement.dataset.lang = lang;
      document.title = nextTitle;

      const setMeta = (selector: string, attr: string, value: string) => {
        const el = document.querySelector(selector);
        if (el) el.setAttribute(attr, value);
      };
      setMeta('meta[name="description"]', 'content', nextDescription);
      setMeta('meta[property="og:title"]', 'content', nextTitle);
      setMeta('meta[property="og:description"]', 'content', nextDescription);
      setMeta('meta[name="twitter:title"]', 'content', nextTitle);
      setMeta('meta[name="twitter:description"]', 'content', nextDescription);

      if (typeof window !== 'undefined') {
        const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
        setMeta('link[rel="canonical"]', 'href', canonicalUrl);
        setMeta('meta[property="og:url"]', 'content', canonicalUrl);
      }
    }
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    try {
      localStorage.setItem(MANUAL_LANG_STORAGE_KEY, next);
      localStorage.setItem(LEGACY_LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AppLanguage = prev === 'vi' ? 'en' : 'vi';
      try {
        localStorage.setItem(MANUAL_LANG_STORAGE_KEY, next);
        localStorage.setItem(LEGACY_LANG_STORAGE_KEY, next);
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const bi = useCallback(
    (vi: string, en: string) => (lang === 'en' ? en : vi),
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isEn: lang === 'en',
      setLang,
      toggleLang,
      bi,
    }),
    [lang, setLang, toggleLang, bi]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
