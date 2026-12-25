import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ru from './ru.json';
import en from './en.json';

export const LANGUAGE_STORAGE_KEY = 'devhub_language';
export type AppLanguage = 'ru' | 'en';

export function normalizeLanguage(value: string | null | undefined): AppLanguage {
  return value === 'en' ? 'en' : 'ru';
}

function getSavedLanguage(): AppLanguage {
  try {
    return normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return 'ru';
  }
}

const initialLanguage = getSavedLanguage();

i18n.use(initReactI18next).init({
  resources: {
    ru: { translation: ru },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: 'ru',
  interpolation: {
    escapeValue: false,
  },
});

document.documentElement.lang = initialLanguage;
document.title = i18n.t('app.title');

// Язык гостя живёт в localStorage, у авторизованного пользователя — ещё и в профиле.
i18n.on('languageChanged', (lng) => {
  const language = normalizeLanguage(lng);
  document.documentElement.lang = language;
  document.title = i18n.t('app.title');

  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Приватный режим может запрещать localStorage — язык просто не запомнится.
  }
});

export default i18n;
