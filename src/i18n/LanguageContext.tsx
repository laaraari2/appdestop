import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { type Language, type Translations, translations } from './translations';
import { STORAGE_KEYS, switchLanguageStorage } from '../services/dataStorageService';

interface LanguageContextType {
  language: Language;
  dir: 'rtl' | 'ltr';
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: keyof Translations, fallback?: string) => string;
}

const LANGUAGE_STORAGE_KEY = 'mouain_language_v1';

const LanguageContext = createContext<LanguageContextType | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'ar' || saved === 'fr') return saved;
    } catch {
      // ignore
    }
    return 'ar';
  });

  const dir: 'rtl' | 'ltr' = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      document.documentElement.lang = language;
      document.documentElement.dir = dir;
    } catch {
      // ignore
    }
  }, [language, dir]);

  const setLanguage = useCallback((lang: Language) => {
    if (lang === language) return;
    void switchLanguageStorage(language, lang, STORAGE_KEYS).then(() => {
      setLanguageState(lang);
    });
  }, [language]);

  const toggleLanguage = useCallback(() => {
    const nextLang = language === 'ar' ? 'fr' : 'ar';
    void switchLanguageStorage(language, nextLang, STORAGE_KEYS).then(() => {
      setLanguageState(nextLang);
    });
  }, [language]);

  const t = useCallback(
    (key: keyof Translations, fallback?: string): string => {
      const currentDict = translations[language];
      if (currentDict && key in currentDict) {
        return currentDict[key];
      }
      const arDict = translations.ar;
      if (arDict && key in arDict) {
        return arDict[key];
      }
      return fallback || String(key);
    },
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      dir,
      setLanguage,
      toggleLanguage,
      t,
    }),
    [language, dir, setLanguage, toggleLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    // Graceful fallback if rendered outside provider
    const fallbackT = (key: keyof Translations, fallback?: string) =>
      translations.ar[key] || fallback || String(key);
    return {
      language: 'ar',
      dir: 'rtl',
      setLanguage: () => {},
      toggleLanguage: () => {},
      t: fallbackT,
    };
  }
  return context;
}
