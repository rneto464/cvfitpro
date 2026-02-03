import { franc } from "franc-min";

export type SupportedLanguage = "pt" | "en" | "es" | "unknown";

export interface LanguageDetectionResult {
  language: SupportedLanguage;
  confidence: number; // 0-100
  rawCode?: string; // ISO-639-3 code from franc
}

// Map ISO-639-3 (franc output) to ISO-639-1
const LANGUAGE_MAP: Record<string, SupportedLanguage> = {
  por: "pt", // Portuguese
  eng: "en", // English
  spa: "es", // Spanish
  // Add more mappings as needed
};

const MIN_TEXT_LENGTH = 50;

/**
 * Detect the language of a text using franc-min
 * @param text - Text to analyze
 * @returns Language detection result with confidence
 */
export function detectLanguage(text: string): LanguageDetectionResult {
  // Validate minimum text length
  if (!text || text.trim().length < MIN_TEXT_LENGTH) {
    return {
      language: "unknown",
      confidence: 0,
    };
  }

  // Detect language using franc
  const detectedCode = franc(text, { minLength: MIN_TEXT_LENGTH });

  // If franc returns 'und' (undetermined), return unknown
  if (detectedCode === "und") {
    return {
      language: "unknown",
      confidence: 0,
      rawCode: detectedCode,
    };
  }

  // Map to supported language
  const language = LANGUAGE_MAP[detectedCode] || "unknown";

  // Calculate confidence based on text length and detection
  // Longer texts generally give more reliable results
  const textLength = text.length;
  let confidence = 0;

  if (language !== "unknown") {
    // Base confidence on text length
    if (textLength >= 500) {
      confidence = 95;
    } else if (textLength >= 300) {
      confidence = 85;
    } else if (textLength >= 150) {
      confidence = 70;
    } else if (textLength >= MIN_TEXT_LENGTH) {
      confidence = 50;
    }
  }

  return {
    language,
    confidence,
    rawCode: detectedCode,
  };
}

/**
 * Check if two languages are compatible (same language)
 * @param lang1 - First language code
 * @param lang2 - Second language code
 * @returns true if languages match, false if different or unknown
 */
export function areLanguagesCompatible(
  lang1: SupportedLanguage,
  lang2: SupportedLanguage
): boolean {
  // If either is unknown, consider them incompatible
  if (lang1 === "unknown" || lang2 === "unknown") {
    return false;
  }

  // Otherwise, check if they match
  return lang1 === lang2;
}

/**
 * Get human-readable language name
 */
export function getLanguageName(lang: SupportedLanguage): string {
  const names: Record<SupportedLanguage, string> = {
    pt: "Português",
    en: "English",
    es: "Español",
    unknown: "Desconhecido",
  };

  return names[lang] || "Desconhecido";
}

/**
 * Detect languages for both resume and job description
 * Returns comprehensive analysis including compatibility
 */
export function detectLanguages(resume: string, jobDescription: string) {
  const resumeLang = detectLanguage(resume);
  const jobLang = detectLanguage(jobDescription);
  const compatible = areLanguagesCompatible(resumeLang.language, jobLang.language);

  return {
    resume: resumeLang,
    job: jobLang,
    compatible,
    resumeLanguageName: getLanguageName(resumeLang.language),
    jobLanguageName: getLanguageName(jobLang.language),
  };
}
