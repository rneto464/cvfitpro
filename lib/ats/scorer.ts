import type { KeywordAnalysis } from "./keyword-matcher";

export interface ScoreBreakdown {
  keywords: number; // 0-100 (40% weight)
  format: number; // 0-100 (20% weight)
  experience: number; // 0-100 (20% weight)
  skills: number; // 0-100 (20% weight)
  total: number; // 0-100
}

export interface ScoringInput {
  keywordAnalysis: KeywordAnalysis;
  resumeText: string;
  languagesMatch: boolean;
}

/**
 * Calculate comprehensive ATS score
 * @param input - Scoring input data
 * @returns Score breakdown with total
 */
export function calculateATSScore(input: ScoringInput): ScoreBreakdown {
  const { keywordAnalysis, resumeText, languagesMatch } = input;

  // Calculate individual scores (0-100 each)
  const keywordScore = calculateKeywordScore(keywordAnalysis);
  const formatScore = calculateFormatScore(resumeText);
  const experienceScore = calculateExperienceScore(resumeText);
  const skillsScore = calculateSkillsScore(keywordAnalysis);

  // Calculate weighted total (40% keywords, 20% format, 20% experience, 20% skills)
  let total = (keywordScore * 0.4) + (formatScore * 0.2) + (experienceScore * 0.2) + (skillsScore * 0.2);

  // Apply language mismatch penalty
  if (!languagesMatch) {
    // Cap score at 20 if languages don't match
    total = Math.min(total, 20);
  }

  return {
    keywords: Math.round(keywordScore),
    format: Math.round(formatScore),
    experience: Math.round(experienceScore),
    skills: Math.round(skillsScore),
    total: Math.round(total),
  };
}

/**
 * Calculate keyword score based on match rate
 * Weight by importance: high (3x), medium (2x), low (1x)
 * Also considers keyword density and context
 */
function calculateKeywordScore(analysis: KeywordAnalysis): number {
  const { matches, missing } = analysis;

  if (matches.length === 0 && missing.length === 0) {
    return 20; // If no keywords detected, give neutral score
  }

  // Calculate weighted matches
  let weightedMatches = 0;
  let weightedTotal = 0;

  // Count matches with weights
  matches.forEach((match) => {
    const weight =
      match.importance === "high" ? 3 : match.importance === "medium" ? 2 : 1;
    // Bonus for multiple occurrences in resume
    const densityBonus = Math.min(match.resumeCount * 0.1, 0.5);
    weightedMatches += weight * (1 + densityBonus);
    weightedTotal += weight;
  });

  // Count missing keywords
  missing.forEach((miss) => {
    const weight =
      miss.importance === "high" ? 3 : miss.importance === "medium" ? 2 : 1;
    weightedTotal += weight;
  });

  const matchRate = weightedTotal > 0 ? weightedMatches / weightedTotal : 0;

  // Convert to 0-100 scale with slight curve to reward high match rates
  const baseScore = matchRate * 100;
  const bonusScore = matchRate > 0.8 ? (matchRate - 0.8) * 50 : 0; // Bonus for 80%+ match

  return Math.min(100, baseScore + bonusScore);
}

/**
 * Calculate format score based on resume structure
 * Follows ATS best practices from top universities
 */
function calculateFormatScore(resumeText: string): number {
  let score = 0;
  const textLower = resumeText.toLowerCase();

  // Check for essential resume sections (max 8 points)
  const essentialSections = [
    /\b(experiência|experience|trabalho|work|professional\s+experience)\b/i,
    /\b(educação|education|formação|academic|educational\s+background)\b/i,
    /\b(habilidades|skills|competências|competencies|technical\s+skills)\b/i,
    /\b(contato|contact|email|telefone|phone|contact\s+information)\b/i,
  ];

  essentialSections.forEach((pattern) => {
    if (pattern.test(textLower)) {
      score += 2;
    }
  });

  // Check for optional but valuable sections (max 4 points)
  const optionalSections = [
    /\b(resumo|summary|objetivo|objective|perfil|profile)\b/i,
    /\b(projetos?|projects?|portfolio)\b/i,
    /\b(certificações|certifications|certificates)\b/i,
    /\b(prêmios|awards|achievements|conquistas)\b/i,
  ];

  optionalSections.forEach((pattern) => {
    if (pattern.test(textLower)) {
      score += 1;
    }
  });

  // Check for structured content (max 4 points)
  const hasBullets = /[•\-\*]\s+/g.test(resumeText);
  const hasNumbers = /\d+\.\s+/g.test(resumeText);
  if (hasBullets && hasNumbers) {
    score += 4; // Both types
  } else if (hasBullets || hasNumbers) {
    score += 2; // One type
  }

  // Check for reasonable length (max 4 points)
  const wordCount = resumeText.split(/\s+/).length;
  if (wordCount >= 300 && wordCount <= 1500) {
    score += 4; // Ideal length
  } else if (wordCount >= 200 && wordCount <= 2000) {
    score += 2; // Acceptable length
  } else if (wordCount > 100) {
    score += 1; // Minimal
  }

  // Penalty for ATS-unfriendly elements
  // Check for tables (indicated by multiple consecutive tabs/pipes)
  const hasTables = /\t{2,}|[\|│]{2,}/.test(resumeText);
  if (hasTables) {
    score -= 2;
  }

  // Check for consistent date formatting
  const dateMatches = resumeText.match(/\d{4}/g);
  if (dateMatches && dateMatches.length >= 2) {
    score += 1; // Bonus for including dates
  }

  // Convert to 0-100 scale
  const scorePercentage = (score / 20) * 100;
  return Math.min(100, Math.max(0, scorePercentage));
}

/**
 * Calculate experience score based on resume content
 * Considers timeline, action verbs, and quantifiable achievements
 */
function calculateExperienceScore(resumeText: string): number {
  let score = 0;

  // Check for years of experience mentioned (max 8 points)
  const yearsPattern = /(\d+)\+?\s*(anos?|years?)/gi;
  const yearsMatches = resumeText.match(yearsPattern);
  if (yearsMatches) {
    const years = yearsMatches.map((m) => {
      const match = m.match(/(\d+)/);
      return match ? parseInt(match[1]) : 0;
    });
    const maxYears = Math.max(...years);

    if (maxYears >= 7) {
      score += 8;
    } else if (maxYears >= 5) {
      score += 7;
    } else if (maxYears >= 3) {
      score += 5;
    } else if (maxYears >= 1) {
      score += 3;
    }
  }

  // Check for date ranges (timeline consistency) (max 4 points)
  const dateRangePatterns = [
    /\d{4}\s*[-–—]\s*(\d{4}|present|atual|current)/gi,
    /\d{1,2}\/\d{4}\s*[-–—]\s*(\d{1,2}\/\d{4}|present|atual|current)/gi,
  ];

  let dateRangeCount = 0;
  dateRangePatterns.forEach((pattern) => {
    const matches = resumeText.match(pattern);
    if (matches) {
      dateRangeCount += matches.length;
    }
  });

  if (dateRangeCount >= 3) {
    score += 4; // Multiple positions
  } else if (dateRangeCount >= 1) {
    score += 2;
  }

  // Check for action verbs (achievement-oriented language) (max 4 points)
  const actionVerbPattern =
    /\b(achieved|developed|implemented|managed|led|created|designed|built|improved|increased|reduced|optimized|launched|delivered|executed|alcançou|desenvolveu|implementou|gerenciou|liderou|criou|melhorou|aumentou|reduziu|otimizou|lançou|entregou)\b/gi;
  const actionVerbMatches = resumeText.match(actionVerbPattern);
  if (actionVerbMatches) {
    const uniqueVerbs = new Set(
      actionVerbMatches.map((v) => v.toLowerCase())
    ).size;
    if (uniqueVerbs >= 5) {
      score += 4;
    } else if (uniqueVerbs >= 3) {
      score += 3;
    } else if (uniqueVerbs >= 1) {
      score += 2;
    }
  }

  // Check for quantifiable achievements (max 4 points)
  const achievementPatterns = [
    /\b\d+%\b/g, // Percentages
    /\b\d+\+?\s*(?:users|clientes|customers|projects?|projetos?|team members|membros)\b/gi,
    /\b\$\d+(?:[.,]\d+)?[kmb]?\b/gi, // Dollar amounts
  ];

  let achievementCount = 0;
  achievementPatterns.forEach((pattern) => {
    const matches = resumeText.match(pattern);
    if (matches) {
      achievementCount += matches.length;
    }
  });

  if (achievementCount >= 5) {
    score += 4;
  } else if (achievementCount >= 3) {
    score += 3;
  } else if (achievementCount >= 1) {
    score += 2;
  }

  // Convert to 0-100 scale
  const scorePercentage = (score / 20) * 100;
  return Math.min(100, scorePercentage);
}

/**
 * Calculate skills score based on technical and soft skills
 */
function calculateSkillsScore(analysis: KeywordAnalysis): number {
  const { matches } = analysis;

  // Count technical skills
  const technicalSkills = matches.filter((m) => m.category === "technical");
  const softSkills = matches.filter((m) => m.category === "soft");

  let score = 0;

  // Technical skills (max 15 points)
  if (technicalSkills.length >= 10) {
    score += 15;
  } else if (technicalSkills.length >= 5) {
    score += 10;
  } else if (technicalSkills.length >= 3) {
    score += 7;
  } else if (technicalSkills.length >= 1) {
    score += 5;
  }

  // Soft skills (max 5 points)
  if (softSkills.length >= 5) {
    score += 5;
  } else if (softSkills.length >= 3) {
    score += 3;
  } else if (softSkills.length >= 1) {
    score += 2;
  }

  // Convert to 0-100 scale
  const scorePercentage = (score / 20) * 100;
  return Math.min(100, scorePercentage);
}

/**
 * Get score interpretation
 */
export function getScoreInterpretation(score: number): {
  level: "excellent" | "good" | "fair" | "poor";
  message: string;
  color: string;
} {
  if (score >= 80) {
    return {
      level: "excellent",
      message: "Excelente compatibilidade com a vaga!",
      color: "green",
    };
  } else if (score >= 60) {
    return {
      level: "good",
      message: "Boa compatibilidade. Algumas melhorias podem aumentar suas chances.",
      color: "blue",
    };
  } else if (score >= 40) {
    return {
      level: "fair",
      message:
        "Compatibilidade moderada. Recomendamos otimizar seu currículo para esta vaga.",
      color: "yellow",
    };
  } else {
    return {
      level: "poor",
      message:
        "Baixa compatibilidade. Considere adaptar seu currículo para corresponder melhor aos requisitos.",
      color: "red",
    };
  }
}
