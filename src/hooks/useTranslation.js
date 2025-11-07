import { useState, useEffect } from 'react';
import i18n, { getStoredLanguage, setStoredLanguage } from '../locales';

export const useTranslation = () => {
  const [currentLanguage, setCurrentLanguage] = useState(i18n.locale);

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    const language = await getStoredLanguage();
    i18n.locale = language;
    setCurrentLanguage(language);
  };

  const changeLanguage = async (language) => {
    await setStoredLanguage(language);
    i18n.locale = language;
    setCurrentLanguage(language);
  };

  const t = (key, options) => {
    return i18n.t(key, options);
  };

  return {
    t,
    currentLanguage,
    changeLanguage,
  };
};
