import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en";
import ko from "./locales/ko";
import uz from "./locales/uz";
import vi from "./locales/vi";

export const supportedLanguages = ["ko", "en", "vi", "uz"] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

export const languageStorageKey = "hanshin-global-bridge-language";

const getInitialLanguage = (): SupportedLanguage => {
  if (typeof window === "undefined") return "ko";

  try {
    const storedLanguage = window.localStorage.getItem(languageStorageKey);
    if (supportedLanguages.includes(storedLanguage as SupportedLanguage)) {
      return storedLanguage as SupportedLanguage;
    }
  } catch {
    return "ko";
  }

  return "ko";
};

export const resources = {
  ko: { common: ko },
  en: { common: en },
  vi: { common: vi },
  uz: { common: uz },
} as const;

i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLanguage(),
  fallbackLng: "ko",
  defaultNS: "common",
  ns: ["common"],
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
