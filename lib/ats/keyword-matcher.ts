import { WordTokenizer } from "natural";
import { removeStopwords } from "stopword";

export type KeywordCategory =
  | "technical"
  | "soft"
  | "experience"
  | "education"
  | "action_verb"
  | "achievement";

export interface Keyword {
  term: string;
  category: KeywordCategory;
  importance: "high" | "medium" | "low";
  count: number;
}

export interface KeywordMatch {
  term: string;
  category: KeywordCategory;
  importance: "high" | "medium" | "low";
  resumeCount: number;
  jobCount: number;
}

export interface KeywordAnalysis {
  matches: KeywordMatch[];
  missing: Keyword[];
  totalJobKeywords: number;
  totalMatches: number;
  matchRate: number; // 0-100
}

const tokenizer = new WordTokenizer();

/**
 * Normalize text to handle accented characters
 * Converts "José" to "jose", "ação" to "acao", etc.
 */
function normalizeText(text: string): string {
  return text
    .normalize("NFD") // Decompose accented characters
    .replace(/[\u0300-\u036f]/g, "") // Remove diacritical marks
    .toLowerCase();
}

/**
 * Create case-insensitive regex that matches with or without accents
 */
function createAccentInsensitiveRegex(pattern: string): RegExp {
  // Map of base characters to their accented variants
  const accentMap: Record<string, string> = {
    a: "[aáàâãäåæ]",
    e: "[eéèêë]",
    i: "[iíìîï]",
    o: "[oóòôõö]",
    u: "[uúùûü]",
    c: "[cç]",
    n: "[nñ]",
  };

  let regexPattern = pattern;
  Object.entries(accentMap).forEach(([base, variants]) => {
    regexPattern = regexPattern.replace(new RegExp(base, "gi"), variants);
  });

  return new RegExp(regexPattern, "gi");
}

// Common technical keywords patterns (with accent support)
const TECHNICAL_PATTERNS = [
  // Programming languages
  /\b(javascript|typescript|python|java|c\+\+|c#|c\s*sharp|ruby|php|swift|kotlin|go|golang|rust|scala|perl|r\b|matlab)\b/gi,
  // Frameworks/Libraries (Web)
  /\b(react|react\.?js|angular|vue|vue\.?js|next\.?js|nuxt|svelte|ember|backbone)\b/gi,
  // Backend frameworks
  /\b(node\.?js|express|nest\.?js|django|flask|fastapi|spring|spring\s*boot|laravel|rails|asp\.?net)\b/gi,
  // Mobile
  /\b(react\s*native|flutter|ionic|xamarin|android|ios|swift\s*ui)\b/gi,
  // Databases (SQL)
  /\b(sql|mysql|postgresql|postgres|mariadb|oracle|sql\s*server|sqlite)\b/gi,
  // Databases (NoSQL)
  /\b(mongodb|mongo|redis|cassandra|dynamodb|couchdb|neo4j|elasticsearch|elastic\s*search)\b/gi,
  // Cloud Platforms
  /\b(aws|amazon\s*web\s*services|azure|microsoft\s*azure|gcp|google\s*cloud|cloud\s*platform)\b/gi,
  // DevOps/Infrastructure
  /\b(docker|kubernetes|k8s|ci\/cd|jenkins|gitlab\s*ci|github\s*actions|terraform|ansible|puppet|chef)\b/gi,
  // Version Control & Collaboration
  /\b(git|github|gitlab|bitbucket|svn|mercurial|jira|confluence|trello|asana)\b/gi,
  // Design & Prototyping
  /\b(figma|sketch|adobe\s*xd|photoshop|illustrator|invision)\b/gi,
  // Testing
  /\b(jest|mocha|cypress|selenium|junit|pytest|test\s*ng)\b/gi,
  // Data Science & ML
  /\b(tensorflow|pytorch|scikit-learn|pandas|numpy|keras|spark|hadoop|tableau|power\s*bi)\b/gi,
];

// Date patterns for experience detection (enhanced for multiple formats)
const DATE_PATTERNS = [
  // "Jan 2020 - Dez 2023", "January 2020 - December 2023"
  /\b(jan(?:eiro)?|fev(?:ereiro)?|mar(?:ço)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?|january|february|march|april|may|june|july|august|september|october|november|december)\s+(?:de\s+)?(\d{4})\s*[-–—]\s*(?:(jan(?:eiro)?|fev(?:ereiro)?|mar(?:ço)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?|january|february|march|april|may|june|july|august|september|october|november|december)\s+(?:de\s+)?(\d{4})|present|atual|current)/gi,
  // "01/2020 - 12/2023", "2020/01 - 2023/12"
  /\b(\d{1,2})\/(\d{4})\s*[-–—]\s*(\d{1,2}\/\d{4}|present|atual|current)\b/gi,
  /\b(\d{4})\/(\d{1,2})\s*[-–—]\s*(\d{4}\/\d{1,2}|present|atual|current)\b/gi,
  // "2020 - 2023", "2020-Present"
  /\b(\d{4})\s*[-–—]\s*(\d{4}|present|atual|current)\b/gi,
  // "Janeiro de 2020 - Dezembro de 2023"
  /\b(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})\s*[-–—]\s*((janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+\d{4}|present|atual|current)\b/gi,
];

// Experience-related keywords
const EXPERIENCE_PATTERNS = [
  // Years of experience with accent support
  createAccentInsensitiveRegex("\\b(\\d+)\\+?\\s*(anos?|years?)\\b"),
  // Seniority levels
  createAccentInsensitiveRegex(
    "\\b(senior|junior|pleno|mid|mid-level|lead|principal|staff|trainee|estagiario|intern)\\b"
  ),
  // Job titles/roles
  createAccentInsensitiveRegex(
    "\\b(gerente|manager|coordenador|coordinator|diretor|director|supervisor|especialista|specialist)\\b"
  ),
];

// Education keywords (with accent support)
const EDUCATION_PATTERNS = [
  // Degrees
  createAccentInsensitiveRegex(
    "\\b(graduacao|bacharelado|bachelor|licenciatura|mestrado|master|doutorado|phd|ph\\.d|mba|pos-graduacao|pos graduacao|postgraduate)\\b"
  ),
  // Fields of study
  createAccentInsensitiveRegex(
    "\\b(engenharia|engineering|ciencia|science|administracao|administration|tecnologia|technology|computacao|computer|sistemas|systems)\\b"
  ),
  // Certifications
  createAccentInsensitiveRegex(
    "\\b(certificacao|certification|certified|scrum|pmp|aws certified|microsoft certified|google certified)\\b"
  ),
];

// Action verbs (ATS best practice - achievement-oriented language)
const ACTION_VERBS = [
  // English
  "achieved",
  "developed",
  "implemented",
  "managed",
  "led",
  "created",
  "designed",
  "built",
  "improved",
  "increased",
  "reduced",
  "optimized",
  "launched",
  "delivered",
  "executed",
  "coordinated",
  "spearheaded",
  "established",
  "automated",
  "streamlined",
  // Portuguese
  "alcançou",
  "desenvolveu",
  "implementou",
  "gerenciou",
  "liderou",
  "criou",
  "projetou",
  "construiu",
  "melhorou",
  "aumentou",
  "reduziu",
  "otimizou",
  "lançou",
  "entregou",
  "executou",
  "coordenou",
  "estabeleceu",
  "automatizou",
];

// Soft skills (with accent support)
const SOFT_SKILLS = [
  "comunicação",
  "communication",
  "liderança",
  "leadership",
  "trabalho em equipe",
  "teamwork",
  "team work",
  "resolução de problemas",
  "problem solving",
  "criatividade",
  "creativity",
  "adaptabilidade",
  "adaptability",
  "organização",
  "organization",
  "pensamento crítico",
  "critical thinking",
  "gestão de tempo",
  "time management",
  "colaboração",
  "collaboration",
  "flexibilidade",
  "flexibility",
  "inovação",
  "innovation",
];

/**
 * Extract keywords from text with categorization
 */
export function extractKeywords(text: string): Keyword[] {
  const keywords: Keyword[] = [];

  // Normalize text for accent-insensitive matching
  const normalizedText = normalizeText(text);

  // Helper function to add or update keyword
  const addKeyword = (
    term: string,
    category: KeywordCategory,
    importance: "high" | "medium" | "low"
  ) => {
    const normalizedTerm = normalizeText(term);
    const existing = keywords.find(
      (k) => normalizeText(k.term) === normalizedTerm && k.category === category
    );
    if (existing) {
      existing.count++;
    } else {
      keywords.push({
        term: term.toLowerCase().trim(),
        category,
        importance,
        count: 1,
      });
    }
  };

  // Extract technical keywords (match against normalized text)
  TECHNICAL_PATTERNS.forEach((pattern) => {
    const matches = normalizedText.match(pattern);
    if (matches) {
      matches.forEach((match) => {
        addKeyword(match.trim(), "technical", "high");
      });
    }
  });

  // Extract date patterns (experience timeline) - use original text for dates
  DATE_PATTERNS.forEach((pattern) => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach((match) => {
        addKeyword(match.trim(), "experience", "medium");
      });
    }
  });

  // Extract experience keywords (use normalized text)
  EXPERIENCE_PATTERNS.forEach((pattern) => {
    const matches = normalizedText.match(pattern);
    if (matches) {
      matches.forEach((match) => {
        addKeyword(match.trim(), "experience", "medium");
      });
    }
  });

  // Extract education keywords (use normalized text)
  EDUCATION_PATTERNS.forEach((pattern) => {
    const matches = normalizedText.match(pattern);
    if (matches) {
      matches.forEach((match) => {
        addKeyword(match.trim(), "education", "medium");
      });
    }
  });

  // Extract action verbs (achievement-oriented language) - use normalized text
  ACTION_VERBS.forEach((verb) => {
    const normalizedVerb = normalizeText(verb);
    const verbRegex = new RegExp(`\\b${normalizedVerb}\\b`, "gi");
    const matches = normalizedText.match(verbRegex);
    if (matches) {
      addKeyword(verb, "action_verb", "medium");
    }
  });

  // Extract soft skills (use normalized text)
  SOFT_SKILLS.forEach((skill) => {
    const normalizedSkill = normalizeText(skill).replace(/\s+/g, "\\s+");
    const skillRegex = new RegExp(normalizedSkill, "gi");
    const matches = normalizedText.match(skillRegex);
    if (matches) {
      keywords.push({
        term: skill,
        category: "soft",
        importance: "low",
        count: matches.length,
      });
    }
  });

  // Extract quantifiable achievements (numbers, percentages, metrics) - use normalized text
  const achievementPatterns = [
    /\b\d+%\b/g, // Percentages
    /\b\$\d+(?:[.,]\d+)?[kmb]?\b/gi, // Dollar amounts
    /\b\d+(?:[.,]\d+)?\s*(?:million|thousand|mil|milhao|bilhao|billion)\b/gi, // Large numbers (normalized)
    /\b\d+\+?\s*(?:users|clientes|customers|projects?|projetos?)\b/gi, // Counts
  ];

  achievementPatterns.forEach((pattern) => {
    const matches = normalizedText.match(pattern);
    if (matches) {
      matches.forEach((match) => {
        addKeyword(match.trim(), "achievement", "high");
      });
    }
  });

  // Extract significant bigrams (2-word phrases) - use normalized text
  const bigrams = extractBigrams(normalizedText);
  bigrams.forEach((bigram) => {
    // Only add if not already covered by patterns
    const normalizedBigram = normalizeText(bigram);
    const exists = keywords.some(
      (k) => normalizeText(k.term) === normalizedBigram
    );
    if (!exists && bigram.length > 5) {
      keywords.push({
        term: bigram.toLowerCase(),
        category: "technical",
        importance: "low",
        count: 1,
      });
    }
  });

  return keywords;
}

/**
 * Extract bigrams (2-word phrases) from text
 */
function extractBigrams(text: string): string[] {
  const words = tokenizer.tokenize(text.toLowerCase()) || [];

  // Remove stopwords
  const filtered = removeStopwords(words);

  const bigrams: string[] = [];
  for (let i = 0; i < filtered.length - 1; i++) {
    const bigram = `${filtered[i]} ${filtered[i + 1]}`;
    // Only include if both words are at least 3 characters
    if (filtered[i].length >= 3 && filtered[i + 1].length >= 3) {
      bigrams.push(bigram);
    }
  }

  return bigrams;
}

/**
 * Match keywords between resume and job description
 * Uses accent-insensitive matching for better compatibility
 */
export function extractAndMatchKeywords(
  resumeText: string,
  jobDescriptionText: string
): KeywordAnalysis {
  const resumeKeywords = extractKeywords(resumeText);
  const jobKeywords = extractKeywords(jobDescriptionText);

  const matches: KeywordMatch[] = [];
  const missing: Keyword[] = [];

  // Find matches using normalized comparison (accent-insensitive)
  jobKeywords.forEach((jobKeyword) => {
    const normalizedJobTerm = normalizeText(jobKeyword.term);

    const resumeMatch = resumeKeywords.find(
      (rk) =>
        normalizeText(rk.term) === normalizedJobTerm &&
        rk.category === jobKeyword.category
    );

    if (resumeMatch) {
      matches.push({
        term: jobKeyword.term,
        category: jobKeyword.category,
        importance: jobKeyword.importance,
        resumeCount: resumeMatch.count,
        jobCount: jobKeyword.count,
      });
    } else {
      // Only add to missing if it's important
      if (
        jobKeyword.importance === "high" ||
        jobKeyword.importance === "medium"
      ) {
        missing.push(jobKeyword);
      }
    }
  });

  // Sort matches by importance, then by frequency in job description
  matches.sort((a, b) => {
    const importanceOrder = { high: 0, medium: 1, low: 2 };
    const importanceDiff =
      importanceOrder[a.importance] - importanceOrder[b.importance];
    if (importanceDiff !== 0) return importanceDiff;
    return b.jobCount - a.jobCount; // Higher job count = more important
  });

  // Sort missing by importance, then by frequency
  missing.sort((a, b) => {
    const importanceOrder = { high: 0, medium: 1, low: 2 };
    const importanceDiff =
      importanceOrder[a.importance] - importanceOrder[b.importance];
    if (importanceDiff !== 0) return importanceDiff;
    return b.count - a.count;
  });

  // Calculate weighted match statistics
  const totalJobKeywords = jobKeywords.filter(
    (k) => k.importance === "high" || k.importance === "medium"
  ).length;
  const totalMatches = matches.filter(
    (m) => m.importance === "high" || m.importance === "medium"
  ).length;

  const matchRate =
    totalJobKeywords > 0
      ? Math.round((totalMatches / totalJobKeywords) * 100)
      : 0;

  return {
    matches,
    missing,
    totalJobKeywords,
    totalMatches,
    matchRate,
  };
}
