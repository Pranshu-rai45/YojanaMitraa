import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLanguageMeta, SUPPORTED_LANGUAGE_CODES } from '@/constants/languages';
import { LOCALE_RESOURCES } from './translations';

const savedLang = typeof window !== 'undefined' ? localStorage.getItem('ym_lang') || 'en' : 'en';
const initialLang = SUPPORTED_LANGUAGE_CODES.includes(savedLang) ? savedLang : 'en';

export function applyDocumentLanguage(langCode: string) {
  if (typeof document === 'undefined') return;
  const meta = getLanguageMeta(langCode);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir || 'ltr';
}

applyDocumentLanguage(initialLang);

i18n.use(initReactI18next).init({
  resources: LOCALE_RESOURCES,
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
