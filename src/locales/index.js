import { I18n } from 'i18n-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import en from './en.json';
import kn from './kn.json';
import hi from './hi.json';

const i18n = new I18n({
  en,
  kn,
  hi,
});

i18n.defaultLocale = 'en';
i18n.locale = 'en';
i18n.enableFallback = true;

const LANGUAGE_KEY = '@janmitra_language';

export const getStoredLanguage = async () => {
  try {
    const language = await AsyncStorage.getItem(LANGUAGE_KEY);
    return language || 'en';
  } catch (error) {
    console.error('Error getting stored language:', error);
    return 'en';
  }
};

export const setStoredLanguage = async (language) => {
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, language);
    i18n.locale = language;
  } catch (error) {
    console.error('Error storing language:', error);
  }
};

export const initializeLanguage = async () => {
  const language = await getStoredLanguage();
  i18n.locale = language;
  return language;
};

export default i18n;
