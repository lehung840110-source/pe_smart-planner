import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AppLanguage = 'vi' | 'en';

const LANG_STORAGE_KEY = 'pe_smartplan_lang_v1';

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

function detectInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = String(params.get('lang') || '').trim().toLowerCase();
    if (urlLang === 'en' || urlLang === 'vi') {
      localStorage.setItem(LANG_STORAGE_KEY, urlLang);
      return urlLang;
    }
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'vi') {
      return stored;
    }
  } catch {
    // ignore storage/URL parsing errors
  }
  // Direct link access defaults to International English; Vietnamese teachers can switch to VI in 1 click or via ?lang=vi
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => detectInitialLanguage());

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage quota errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dataset.lang = lang;
      document.title =
        lang === 'en'
          ? 'PE SmartPlan 2.0 — International Physical Education Lesson Planner & Visual Studio'
          : 'PE SmartPlan 2.0 – Giáo Án GDTC Tiểu Học Kết Nối Tri Thức';
    }
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'vi' ? 'en' : 'vi'));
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
