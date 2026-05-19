type SupportedLanguage = "ko" | "en" | "vi" | "uz";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supportedLanguages = new Set<SupportedLanguage>(["ko", "en", "vi", "uz"]);
const languageNames: Record<SupportedLanguage, string> = {
  ko: "Korean",
  en: "English",
  vi: "Vietnamese",
  uz: "Uzbek",
};

const maxTexts = 50;
const maxTextLength = 4000;
const maxTotalCharacters = 20000;
const defaultModel = "gemini-2.5-flash";
const fallbackModels = ["gemini-2.0-flash"];

type GeminiAttempt = {
  model: string;
  status?: number;
  reason: string;
  detail?: string;
};

type TranslationDebug = {
  translated: boolean;
  reason?: string;
  targetLang?: SupportedLanguage;
  requestedModel?: string;
  usedModel?: string;
  attemptedModels?: string[];
  attempts?: GeminiAttempt[];
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function fallbackResponse(
  translations: string[],
  debug: Omit<TranslationDebug, "translated">,
): Response {
  return jsonResponse({
    translations,
    debug: {
      translated: false,
      ...debug,
    },
  });
}

function normalizeTexts(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  return value.map((item) => {
    if (typeof item === "string") {
      return item;
    }

    if (item === null || item === undefined) {
      return "";
    }

    return String(item);
  });
}

function sanitizeEnvString(value: string | undefined): string {
  const trimmed = value?.trim();

  if (!trimmed) {
    return "";
  }

  const firstControlCharacterIndex = trimmed.search(/[\u0000-\u001F\u007F-\u009F]/);
  const safePrefix =
    firstControlCharacterIndex === -1
      ? trimmed
      : trimmed.slice(0, firstControlCharacterIndex);

  return safePrefix.replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim();
}

function normalizeModelName(value: string | undefined): string {
  const sanitized = sanitizeEnvString(value);

  if (!sanitized) {
    return defaultModel;
  }

  const model = sanitized.replace(/^models\//, "").trim();

  if (!/^[A-Za-z0-9._-]+$/.test(model)) {
    return defaultModel;
  }

  return model;
}

function getModelCandidates(configuredModel: string | undefined): string[] {
  const candidates = [
    normalizeModelName(configuredModel),
    defaultModel,
    ...fallbackModels,
  ];

  return candidates.filter((model, index) => model && candidates.indexOf(model) === index);
}

function hasHangul(value: string): boolean {
  return /[\uAC00-\uD7A3]/.test(value);
}

function isLikelyUntranslated(
  originals: string[],
  translations: string[],
  targetLang: SupportedLanguage,
): boolean {
  if (targetLang === "ko") {
    return false;
  }

  return translations.some((translation, index) => {
    const original = originals[index]?.trim();
    const translated = translation?.trim();
    return Boolean(original && translated && original === translated && hasHangul(original));
  });
}

function toTranslationArray(value: unknown, expectedLength: number): string[] | null {
  const parsedTranslations =
    Array.isArray(value)
      ? value
      : typeof value === "object" &&
          value !== null &&
          Array.isArray((value as { translations?: unknown }).translations)
        ? (value as { translations: unknown[] }).translations
        : null;

  if (!parsedTranslations) {
    console.error("Gemini translation parse failed: response is not an array.");
    return null;
  }

  if (parsedTranslations.length !== expectedLength) {
    console.error(
      `Gemini translation parse failed: expected ${expectedLength} items, received ${parsedTranslations.length}.`,
    );
    return null;
  }

  return parsedTranslations.map((item) => (typeof item === "string" ? item : String(item ?? "")));
}

function parseTranslations(rawText: string, expectedLength: number): string[] | null {
  const withoutFence = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return toTranslationArray(JSON.parse(withoutFence), expectedLength);
  } catch {
    // Fall through to extracting a JSON array from a response with surrounding prose.
  }

  const startIndex = withoutFence.indexOf("[");
  const endIndex = withoutFence.lastIndexOf("]");

  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
    console.error("Gemini translation parse failed: no JSON array found in response.");
    return null;
  }

  try {
    const parsed = JSON.parse(withoutFence.slice(startIndex, endIndex + 1));
    return toTranslationArray(parsed, expectedLength);
  } catch (error) {
    console.error("Failed to parse Gemini translation response:", error);
    return null;
  }
}

function getGeminiText(data: unknown): string {
  const candidates = (data as { candidates?: unknown })?.candidates;

  if (!Array.isArray(candidates)) {
    return "";
  }

  const parts = (candidates[0] as { content?: { parts?: unknown } })?.content?.parts;

  if (!Array.isArray(parts)) {
    return "";
  }

  return parts
    .map((part) => ((part as { text?: unknown })?.text))
    .filter((text): text is string => typeof text === "string")
    .join("");
}

async function requestGeminiTranslation(apiKey: string, model: string, prompt: string): Promise<Response> {
  const url = new URL(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
  );

  return fetch(url.toString(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 4096,
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "STRING",
          },
        },
      },
    }),
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  let texts: string[] = [];

  try {
    const body = await req.json();
    const normalizedTexts = normalizeTexts(body?.texts);

    if (!normalizedTexts) {
      return jsonResponse({ translations: [] });
    }

    texts = normalizedTexts;

    const targetLang = body?.targetLang;

    if (!supportedLanguages.has(targetLang)) {
      return fallbackResponse(texts, {
        reason: "unsupported_target_language",
      });
    }

    const language = targetLang as SupportedLanguage;

    if (language === "ko" || texts.length === 0) {
      return jsonResponse({ translations: texts });
    }

    const translations = [...texts];
    const candidates: Array<{ index: number; text: string }> = [];
    let totalCharacters = 0;

    for (const [index, text] of texts.entries()) {
      const trimmed = text.trim();

      if (!trimmed || trimmed.length > maxTextLength || candidates.length >= maxTexts) {
        continue;
      }

      if (totalCharacters + trimmed.length > maxTotalCharacters) {
        continue;
      }

      candidates.push({ index, text });
      totalCharacters += trimmed.length;
    }

    if (candidates.length === 0) {
      return jsonResponse({ translations });
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    const configuredModel = Deno.env.get("GEMINI_MODEL");
    const requestedModel = normalizeModelName(configuredModel);
    const modelCandidates = getModelCandidates(configuredModel);

    console.info("translate-text request", {
      targetLang: language,
      textCount: texts.length,
      translatableCount: candidates.length,
      hasGeminiApiKey: Boolean(apiKey),
      requestedModel,
      modelCandidates,
    });

    if (!apiKey) {
      console.error("GEMINI_API_KEY is not configured.");
      return fallbackResponse(translations, {
        reason: "missing_gemini_api_key",
        targetLang: language,
        requestedModel,
        attemptedModels: modelCandidates,
      });
    }

    const targetLanguageName = languageNames[language];
    const inputTexts = candidates.map(({ text }) => text);
    const prompt = [
      "You are a translation engine for campus user-generated content.",
      `Target language: ${targetLanguageName} (${language}).`,
      "Source text may contain Korean, Korean campus slang, shorthand, or mixed numbers.",
      "Translate each text naturally into the target language.",
      "Do not return Korean source text unchanged when it contains translatable Korean.",
      "Return ONLY a valid JSON array of strings.",
      "Do not include markdown.",
      "Do not include explanations.",
      "Keep the same order and same number of items.",
      "Preserve URLs, emojis, numbers, dates, and code-like values.",
      "Input JSON array:",
      JSON.stringify(inputTexts),
    ].join("\n");

    const attempts: GeminiAttempt[] = [];

    for (const model of modelCandidates) {
      let geminiResponse: Response;

      try {
        geminiResponse = await requestGeminiTranslation(apiKey, model, prompt);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error(`Gemini translation fetch failed with model ${model}:`, error);
        attempts.push({
          model,
          reason: "fetch_error",
          detail: detail.slice(0, 500),
        });
        continue;
      }

      if (!geminiResponse.ok) {
        const errorText = await geminiResponse.text();
        console.error(
          `Gemini translation request failed with model ${model}: ${geminiResponse.status} ${errorText.slice(0, 500)}`,
        );
        attempts.push({
          model,
          status: geminiResponse.status,
          reason: "http_error",
          detail: errorText.slice(0, 500),
        });
        continue;
      }

      let geminiData: unknown;

      try {
        geminiData = await geminiResponse.json();
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error(`Gemini translation JSON parse failed with model ${model}:`, error);
        attempts.push({
          model,
          status: geminiResponse.status,
          reason: "response_json_parse_error",
          detail: detail.slice(0, 500),
        });
        continue;
      }

      const rawTranslationText = getGeminiText(geminiData);
      console.info("Gemini raw translation response preview:", rawTranslationText.slice(0, 500));

      if (!rawTranslationText.trim()) {
        console.error(`Gemini translation response did not include text content with model ${model}.`);
        attempts.push({
          model,
          status: geminiResponse.status,
          reason: "empty_content",
        });
        continue;
      }

      const parsedTranslations = parseTranslations(rawTranslationText, candidates.length);

      if (!parsedTranslations) {
        attempts.push({
          model,
          status: geminiResponse.status,
          reason: "translation_json_parse_error",
          detail: rawTranslationText.slice(0, 500),
        });
        continue;
      }

      if (isLikelyUntranslated(inputTexts, parsedTranslations, language)) {
        console.error(
          `Gemini returned likely untranslated Korean text with model ${model}: ${rawTranslationText.slice(0, 500)}`,
        );
        attempts.push({
          model,
          status: geminiResponse.status,
          reason: "likely_untranslated_response",
          detail: rawTranslationText.slice(0, 500),
        });
        continue;
      }

      for (const [candidateIndex, translatedText] of parsedTranslations.entries()) {
        const originalIndex = candidates[candidateIndex].index;
        translations[originalIndex] = translatedText || texts[originalIndex];
      }

      return jsonResponse({
        translations,
        debug: {
          translated: true,
          targetLang: language,
          requestedModel,
          usedModel: model,
          attemptedModels: modelCandidates,
          attempts,
        },
      });
    }

    return fallbackResponse(translations, {
      reason: "gemini_translation_failed",
      targetLang: language,
      requestedModel,
      attemptedModels: modelCandidates,
      attempts,
    });
  } catch (error) {
    console.error("translate-text function error:", error);
    return fallbackResponse(texts, {
      reason: "unexpected_function_error",
      attempts: [
        {
          model: "n/a",
          reason: "unexpected_function_error",
          detail: error instanceof Error ? error.message.slice(0, 500) : String(error).slice(0, 500),
        },
      ],
    });
  }
});
