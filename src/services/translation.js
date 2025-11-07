import axios from 'axios';
import Constants from 'expo-constants';

const RAPIDAPI_KEY = 
  Constants.expoConfig?.extra?.EXPO_PUBLIC_RAPIDAPI_KEY || 
  Constants.manifest?.extra?.EXPO_PUBLIC_RAPIDAPI_KEY ||
  process.env.EXPO_PUBLIC_RAPIDAPI_KEY ||
  '37ea18fb2fmsh75430a0c01b2db3p1a2365jsn7c6dedeadc24'; // Fallback

const RAPIDAPI_HOST = 
  Constants.expoConfig?.extra?.EXPO_PUBLIC_RAPIDAPI_HOST || 
  Constants.manifest?.extra?.EXPO_PUBLIC_RAPIDAPI_HOST ||
  process.env.EXPO_PUBLIC_RAPIDAPI_HOST ||
  'google-translate113.p.rapidapi.com'; // Fallback

const translationCache = new Map();

export const translateText = async (text, targetLanguage, sourceLanguage = 'auto') => {
  if (!text || !targetLanguage) return text;
  
  const cacheKey = `${text}_${sourceLanguage}_${targetLanguage}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  try {
    const options = {
      method: 'POST',
      url: `https://${RAPIDAPI_HOST}/api/v1/translator/text`,
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'X-RapidAPI-Key': RAPIDAPI_KEY,
        'X-RapidAPI-Host': RAPIDAPI_HOST,
      },
      data: new URLSearchParams({
        from: sourceLanguage,
        to: targetLanguage,
        text: text,
      }),
    };

    const response = await axios.request(options);
    const translatedText = response.data.trans;
    
    translationCache.set(cacheKey, translatedText);
    
    return translatedText;
  } catch (error) {
    console.error('Translation error:', error);
    return text;
  }
};

export const translateMessage = async (message, targetLanguage) => {
  return await translateText(message, targetLanguage);
};

export const clearTranslationCache = () => {
  translationCache.clear();
};
