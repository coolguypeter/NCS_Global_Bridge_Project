import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { ko } from '../locales/ko';
import { en } from '../locales/en';
import { vi } from '../locales/vi';
import { uz } from '../locales/uz';

type Language = 'ko' | 'en' | 'vi' | 'uz';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (path: string) => string;
}

const translations: Record<Language, any> = { ko, en, vi, uz };

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  // LocalStorage에서 언어 설정을 불러오거나 기본값 'ko' 사용
  const [language, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('app_language');
    return (saved as Language) || 'ko';
  });

  const setLanguage = (lang: Language) => {
    setLangState(lang);
    localStorage.setItem('app_language', lang);
  };

  // 객체 경로를 따라 텍스트를 찾는 번역 함수
  const t = (path: string): string => {
    const keys = path.split('.');
    let result = translations[language];
    
    for (const key of keys) {
      if (result && result[key]) {
        result = result[key];
      } else {
        // 번역이 없는 경우 경로 자체를 반환하고 경고 출력 (개발용)
        console.warn(`Translation missing for: ${path} in ${language}`);
        return path;
      }
    }
    
    return result as string;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
};
