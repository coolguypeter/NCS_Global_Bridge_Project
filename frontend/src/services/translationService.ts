import { supabase } from '../lib/supabase';

const supportedLanguages = new Set(['ko', 'en', 'vi', 'uz']);
const translationCache = new Map<string, string>();
const fallbackCache = new Map<string, { value: string; expiresAt: number }>();
const inFlightTranslations = new Map<string, Promise<string>>();
const fallbackCacheTtlMs = 10 * 1000;

type TranslationResponse = {
  translations?: unknown;
  debug?: {
    translated?: boolean;
    reason?: string;
  };
};

export function normalizeTranslationLanguage(language: string): string {
  const normalized = language.split('-')[0]?.toLowerCase() || 'ko';
  return supportedLanguages.has(normalized) ? normalized : 'ko';
}

function normalizeTexts(texts: string[]): string[] {
  return texts.map((text) => (typeof text === 'string' ? text : String(text ?? '')));
}

function getCacheKey(language: string, text: string): string {
  return `${language}:${text}`;
}

function hasHangul(value: string): boolean {
  return /[\uAC00-\uD7A3]/.test(value);
}

function getCachedTranslation(cacheKey: string): string | undefined {
  const cachedTranslation = translationCache.get(cacheKey);

  if (cachedTranslation !== undefined) {
    return cachedTranslation;
  }

  const fallback = fallbackCache.get(cacheKey);

  if (!fallback) {
    return undefined;
  }

  if (fallback.expiresAt <= Date.now()) {
    fallbackCache.delete(cacheKey);
    return undefined;
  }

  return fallback.value;
}

function cacheTranslation(cacheKey: string, originalText: string, translatedText: string, isBackendTranslated: boolean) {
  const shouldPermanentCache =
    isBackendTranslated &&
    translatedText.trim() &&
    !(translatedText.trim() === originalText.trim() && hasHangul(originalText));

  if (shouldPermanentCache) {
    translationCache.set(cacheKey, translatedText);
    fallbackCache.delete(cacheKey);
    return;
  }

  fallbackCache.set(cacheKey, {
    value: originalText,
    expiresAt: Date.now() + fallbackCacheTtlMs,
  });
}

async function requestTranslationBatch(texts: string[], language: string): Promise<TranslationResponse> {
  try {
    const { data, error } = await supabase.functions.invoke('translate-text', {
      body: {
        texts,
        targetLang: language,
      },
    });

    if (error) {
      console.error('Translation request failed:', error);
      return {
        translations: texts,
        debug: {
          translated: false,
          reason: 'supabase_function_error',
        },
      };
    }

    const payload = data as TranslationResponse | null;

    if (payload?.debug?.translated === false) {
      console.error('Translation function fell back to originals:', payload.debug);
    }

    return payload ?? {
      translations: texts,
      debug: {
        translated: false,
        reason: 'empty_translation_response',
      },
    };
  } catch (error) {
    console.error('Translation request error:', error);
    return {
      translations: texts,
      debug: {
        translated: false,
        reason: 'translation_request_error',
      },
    };
  }
}

export async function translateTexts(texts: string[], targetLang: string): Promise<string[]> {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const originals = normalizeTexts(texts);
  const language = normalizeTranslationLanguage(targetLang);

  if (language === 'ko') {
    return originals;
  }

  const translatedTexts = [...originals];
  const pendingTexts: string[] = [];
  const pendingKeys: string[] = [];
  const pendingIndexes = new Map<string, number[]>();
  const waitForTranslations: Promise<void>[] = [];

  originals.forEach((text, index) => {
    if (!text.trim()) {
      return;
    }

    const cacheKey = getCacheKey(language, text);
    const cachedTranslation = getCachedTranslation(cacheKey);

    if (cachedTranslation !== undefined) {
      translatedTexts[index] = cachedTranslation;
      return;
    }

    const inFlightTranslation = inFlightTranslations.get(cacheKey);

    if (inFlightTranslation) {
      waitForTranslations.push(
        inFlightTranslation.then((translatedText) => {
          translatedTexts[index] = translatedText;
        }),
      );
      return;
    }

    if (!pendingIndexes.has(cacheKey)) {
      pendingIndexes.set(cacheKey, []);
      pendingKeys.push(cacheKey);
      pendingTexts.push(text);
    }

    pendingIndexes.get(cacheKey)?.push(index);
  });

  if (pendingTexts.length === 0 && waitForTranslations.length === 0) {
    return translatedTexts;
  }

  if (pendingTexts.length > 0) {
    const batchPromise = requestTranslationBatch(pendingTexts, language);

    pendingKeys.forEach((cacheKey, pendingIndex) => {
      const originalText = pendingTexts[pendingIndex];
      const translationPromise = batchPromise
        .then((payload) => {
          const translations = Array.isArray(payload.translations) ? payload.translations : [];
          const backendTranslated = payload.debug?.translated !== false;
          const translatedText =
            typeof translations[pendingIndex] === 'string' && translations[pendingIndex].trim()
              ? translations[pendingIndex]
              : originalText;

          cacheTranslation(cacheKey, originalText, translatedText, backendTranslated);
          return getCachedTranslation(cacheKey) ?? translatedText;
        })
        .finally(() => {
          inFlightTranslations.delete(cacheKey);
        });

      inFlightTranslations.set(cacheKey, translationPromise);

      waitForTranslations.push(
        translationPromise.then((translatedText) => {
          pendingIndexes.get(cacheKey)?.forEach((originalIndex) => {
            translatedTexts[originalIndex] = translatedText;
          });
        }),
      );
    });
  }

  await Promise.all(waitForTranslations);
  return translatedTexts;
}

export function clearTranslationCache() {
  translationCache.clear();
  fallbackCache.clear();
  inFlightTranslations.clear();
}
