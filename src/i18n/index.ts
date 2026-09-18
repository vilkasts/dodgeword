import { getLocales } from 'expo-localization';
// use переименован: голое `use` ESLint принимает за React-хук, а i18next.use —
// за одноимённый именованный экспорт. Оба варианта дают шум в линте.
import { init, use as registerPlugin } from 'i18next';
import { initReactI18next } from 'react-i18next';

import enLocale from './locales/en.json';
import ruLocale from './locales/ru.json';

const FALLBACK_LANGUAGE = 'en';
const DEFAULT_NAMESPACE = 'common';

// ru — эталон структуры: если в en не хватает ключа, падает typecheck.
// Так правило «оба языка сразу» (CLAUDE.md) перестаёт быть договорённостью.
const en: typeof ruLocale = enLocale;

const resources = { en, ru: ruLocale };

type SupportedLanguage = keyof typeof resources;

const isSupportedLanguage = (language: string): language is SupportedLanguage =>
  language in resources;

const detectDeviceLanguage = (): SupportedLanguage => {
  const deviceLanguage = getLocales()[0]?.languageCode;

  if (!deviceLanguage || !isSupportedLanguage(deviceLanguage)) {
    return FALLBACK_LANGUAGE;
  }

  return deviceLanguage;
};

registerPlugin(initReactI18next);

init({
  resources,
  lng: detectDeviceLanguage(),
  fallbackLng: FALLBACK_LANGUAGE,
  defaultNS: DEFAULT_NAMESPACE,
  // React экранирует сам, двойное экранирование ломает кавычки в названиях команд
  interpolation: { escapeValue: false },
});

// Аугментация типов i18next возможна только через interface — это требование
// механизма слияния деклараций, а не отход от правила «type вместо interface».
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof DEFAULT_NAMESPACE;
    resources: typeof ruLocale;
  }
}
