import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en";
import ko from "./locales/ko";
import uz from "./locales/uz";
import vi from "./locales/vi";

export const supportedLanguages = ["ko", "en", "vi", "uz"] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

export const resources = {
  ko: { common: ko },
  en: { common: en },
  vi: { common: vi },
  uz: { common: uz },
} as const;

i18n.use(initReactI18next).init({
  resources,
  lng: "ko",
  fallbackLng: "ko",
  defaultNS: "common",
  ns: ["common"],
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
