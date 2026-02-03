import { detectLanguages } from "../ai/language-detector";
import { extractAndMatchKeywords, type KeywordAnalysis } from "./keyword-matcher";
import { calculateATSScore, getScoreInterpretation, type ScoreBreakdown } from "./scorer";

export interface SectionAnalysis {
  experience: {
    score: number;
    feedback: string[];
  };
  education: {
    score: number;
    feedback: string[];
  };
  skills: {
    score: number;
    feedback: string[];
  };
  format: {
    score: number;
    feedback: string[];
  };
}

export interface AnalysisResult {
  score: number;
  scoreBreakdown: ScoreBreakdown;
  interpretation: ReturnType<typeof getScoreInterpretation>;
  resume_language: string;
  job_language: string;
  languages_match: boolean;
  strengths: string[];
  weaknesses: string[];
  keyword_analysis: KeywordAnalysis;
  missing_keywords: string[];
  formatting_issues: string[];
  recommendations: string[];
  sections_analysis: SectionAnalysis;
}

/**
 * Analyze resume against job description
 * Main orchestrator function that combines all analysis steps
 */
export async function analyzeResume(
  resumeText: string,
  jobDescription: string
): Promise<AnalysisResult> {
  // Validate inputs
  if (!resumeText || resumeText.trim().length < 100) {
    throw new Error("Texto do currículo muito curto (mínimo 100 caracteres)");
  }

  if (!jobDescription || jobDescription.trim().length < 50) {
    throw new Error("Descrição da vaga muito curta (mínimo 50 caracteres)");
  }

  // Step 1: Detect languages
  const languageDetection = detectLanguages(resumeText, jobDescription);

  // Step 2: Extract and match keywords
  const keywordAnalysis = extractAndMatchKeywords(resumeText, jobDescription);

  // Step 3: Calculate score
  const scoreBreakdown = calculateATSScore({
    keywordAnalysis,
    resumeText,
    languagesMatch: languageDetection.compatible,
  });

  // Step 4: Get interpretation
  const interpretation = getScoreInterpretation(scoreBreakdown.total);

  // Step 5: Generate section analysis
  const sectionsAnalysis = analyzeSections(resumeText, keywordAnalysis, scoreBreakdown);

  // Step 6: Identify strengths and weaknesses
  const { strengths, weaknesses } = identifyStrengthsAndWeaknesses(
    scoreBreakdown,
    keywordAnalysis,
    languageDetection.compatible
  );

  // Step 7: Generate recommendations
  const recommendations = generateRecommendations(
    scoreBreakdown,
    keywordAnalysis,
    languageDetection.compatible,
    sectionsAnalysis
  );

  // Step 8: Identify formatting issues
  const formattingIssues = identifyFormattingIssues(resumeText);

  // Step 9: Extract missing keywords (top 10)
  const missingKeywords = keywordAnalysis.missing
    .slice(0, 10)
    .map((k) => k.term);

  return {
    score: scoreBreakdown.total,
    scoreBreakdown,
    interpretation,
    resume_language: languageDetection.resume.language,
    job_language: languageDetection.job.language,
    languages_match: languageDetection.compatible,
    strengths,
    weaknesses,
    keyword_analysis: keywordAnalysis,
    missing_keywords: missingKeywords,
    formatting_issues: formattingIssues,
    recommendations,
    sections_analysis: sectionsAnalysis,
  };
}

/**
 * Analyze individual sections of the resume with detailed feedback
 */
function analyzeSections(
  resumeText: string,
  keywordAnalysis: KeywordAnalysis,
  scoreBreakdown: ScoreBreakdown
): SectionAnalysis {
  const textLower = resumeText.toLowerCase();

  // Experience analysis
  const experienceFeedback: string[] = [];
  const hasExperience =
    /\b(experiência|experience|trabalho|work|professional\s+experience)\b/i.test(
      textLower
    );

  if (!hasExperience) {
    experienceFeedback.push(
      "Seção de experiência não encontrada - adicione 'EXPERIÊNCIA PROFISSIONAL' como título"
    );
  } else {
    experienceFeedback.push("Seção de experiência identificada");
  }

  // Check for date ranges
  const dateRanges =
    resumeText.match(
      /\d{4}\s*[-–—]\s*(\d{4}|present|atual|current)/gi
    ) || [];
  if (dateRanges.length === 0) {
    experienceFeedback.push(
      "Adicione datas para cada posição (ex: 'Jan 2020 - Dez 2023')"
    );
  } else if (dateRanges.length >= 2) {
    experienceFeedback.push(
      `${dateRanges.length} períodos de experiência detectados`
    );
  }

  // Check for action verbs
  const actionVerbCount = (
    resumeText.match(
      /\b(achieved|developed|implemented|managed|led|created|designed|built|improved|increased|reduced|optimized|alcançou|desenvolveu|implementou|gerenciou|liderou|criou|melhorou|aumentou|reduziu|otimizou)\b/gi
    ) || []
  ).length;

  if (actionVerbCount < 3) {
    experienceFeedback.push(
      "Use mais verbos de ação para descrever responsabilidades"
    );
  } else {
    experienceFeedback.push(`${actionVerbCount} verbos de ação encontrados`);
  }

  // Check for quantifiable achievements
  const metricsCount = (
    resumeText.match(/\b(\d+%|\$\d+|\d+\+?\s*(users|clientes|projects?))\b/gi) ||
    []
  ).length;

  if (metricsCount === 0) {
    experienceFeedback.push(
      "Adicione métricas e resultados quantificáveis (%, números, valores)"
    );
  } else {
    experienceFeedback.push(`${metricsCount} métricas quantificáveis encontradas`);
  }

  // Education analysis
  const educationFeedback: string[] = [];
  const hasEducation =
    /\b(educação|education|formação|academic|educational)\b/i.test(textLower);

  if (!hasEducation) {
    educationFeedback.push(
      "Seção de educação não encontrada - adicione 'EDUCAÇÃO' ou 'FORMAÇÃO ACADÊMICA'"
    );
  } else {
    educationFeedback.push("Seção de educação identificada");
  }

  // Check for degrees
  const hasDegree =
    /\b(graduação|bacharelado|bachelor|mestrado|master|doutorado|phd|mba)\b/gi.test(
      resumeText
    );
  if (hasDegree) {
    educationFeedback.push("Grau acadêmico mencionado");
  } else {
    educationFeedback.push("Considere especificar seu grau acadêmico");
  }

  // Check for certifications
  const hasCertifications =
    /\b(certificação|certification|certified)\b/gi.test(resumeText);
  if (hasCertifications) {
    educationFeedback.push("Certificações identificadas");
  }

  // Skills analysis
  const skillsFeedback: string[] = [];
  const technicalMatches = keywordAnalysis.matches.filter(
    (m) => m.category === "technical"
  );
  const softMatches = keywordAnalysis.matches.filter(
    (m) => m.category === "soft"
  );

  if (technicalMatches.length === 0) {
    skillsFeedback.push(
      "Nenhuma habilidade técnica identificada - adicione uma seção 'HABILIDADES TÉCNICAS'"
    );
  } else if (technicalMatches.length < 5) {
    skillsFeedback.push(
      `${technicalMatches.length} habilidades técnicas encontradas - considere adicionar mais`
    );
  } else if (technicalMatches.length >= 10) {
    skillsFeedback.push(
      `Excelente! ${technicalMatches.length} habilidades técnicas identificadas`
    );
  } else {
    skillsFeedback.push(
      `${technicalMatches.length} habilidades técnicas encontradas`
    );
  }

  if (softMatches.length >= 3) {
    skillsFeedback.push(`${softMatches.length} soft skills identificadas`);
  } else if (softMatches.length > 0) {
    skillsFeedback.push(
      `${softMatches.length} soft skills - considere adicionar mais (liderança, comunicação, etc.)`
    );
  }

  // Format analysis
  const formatFeedback: string[] = [];
  const hasBullets = /[•\-\*]\s+/g.test(resumeText);

  if (!hasBullets) {
    formatFeedback.push("Use bullet points (•, -, *) para listar itens");
  } else {
    formatFeedback.push("Bullet points utilizados adequadamente");
  }

  const wordCount = resumeText.split(/\s+/).length;
  if (wordCount < 200) {
    formatFeedback.push(
      `Currículo muito curto (${wordCount} palavras) - adicione mais detalhes`
    );
  } else if (wordCount > 2000) {
    formatFeedback.push(
      `Currículo muito longo (${wordCount} palavras) - seja mais conciso`
    );
  } else if (wordCount >= 300 && wordCount <= 1500) {
    formatFeedback.push(`Tamanho ideal (${wordCount} palavras)`);
  } else {
    formatFeedback.push(`Tamanho aceitável (${wordCount} palavras)`);
  }

  // Check for ATS-unfriendly elements
  const hasTables = /\t{2,}|[\|│]{2,}/.test(resumeText);
  if (hasTables) {
    formatFeedback.push(
      "Evite tabelas - ATS pode não processar corretamente"
    );
  }

  return {
    experience: {
      score: Math.round((scoreBreakdown.experience / 20) * 100),
      feedback: experienceFeedback,
    },
    education: {
      score: hasEducation && hasDegree ? 80 : hasEducation ? 60 : 30,
      feedback: educationFeedback,
    },
    skills: {
      score: Math.round((scoreBreakdown.skills / 20) * 100),
      feedback: skillsFeedback,
    },
    format: {
      score: Math.round((scoreBreakdown.format / 20) * 100),
      feedback: formatFeedback,
    },
  };
}

/**
 * Identify strengths and weaknesses
 */
function identifyStrengthsAndWeaknesses(
  scoreBreakdown: ScoreBreakdown,
  keywordAnalysis: KeywordAnalysis,
  languagesMatch: boolean
) {
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  // Keyword analysis
  if (scoreBreakdown.keywords >= 30) {
    strengths.push(`Excelente correspondência de palavras-chave (${keywordAnalysis.matchRate}%)`);
  } else if (scoreBreakdown.keywords < 15) {
    weaknesses.push(`Baixa correspondência de palavras-chave (${keywordAnalysis.matchRate}%)`);
  }

  // Format
  if (scoreBreakdown.format >= 15) {
    strengths.push("Currículo bem formatado e estruturado");
  } else if (scoreBreakdown.format < 10) {
    weaknesses.push("Formatação precisa de melhorias");
  }

  // Experience
  if (scoreBreakdown.experience >= 15) {
    strengths.push("Experiência relevante bem documentada");
  } else if (scoreBreakdown.experience < 10) {
    weaknesses.push("Experiência não está claramente destacada");
  }

  // Skills
  if (scoreBreakdown.skills >= 15) {
    strengths.push("Boa variedade de habilidades técnicas e comportamentais");
  } else if (scoreBreakdown.skills < 10) {
    weaknesses.push("Poucas habilidades identificadas");
  }

  // Language mismatch
  if (!languagesMatch) {
    weaknesses.push("Currículo e vaga estão em idiomas diferentes");
  } else {
    strengths.push("Idioma do currículo corresponde à vaga");
  }

  // Default messages if lists are empty
  if (strengths.length === 0) {
    strengths.push("Currículo tem potencial com melhorias");
  }

  if (weaknesses.length === 0) {
    weaknesses.push("Nenhuma fraqueza crítica identificada");
  }

  return { strengths, weaknesses };
}

/**
 * Generate prioritized recommendations based on ATS best practices
 * Following guidelines from Harvard, MIT, Princeton, Stanford career services
 */
function generateRecommendations(
  scoreBreakdown: ScoreBreakdown,
  keywordAnalysis: KeywordAnalysis,
  languagesMatch: boolean,
  sectionsAnalysis: SectionAnalysis
): string[] {
  const recommendations: string[] = [];

  // CRITICAL ISSUES (Priority 1)
  if (!languagesMatch) {
    recommendations.push(
      "CRÍTICO: Traduza seu currículo para o mesmo idioma da vaga. ATS systems penalize language mismatches severely."
    );
  }

  // HIGH PRIORITY (Priority 2)
  // Missing high-importance keywords
  const highPriorityMissing = keywordAnalysis.missing.filter(
    (k) => k.importance === "high"
  );
  if (highPriorityMissing.length > 0) {
    const topMissing = highPriorityMissing.slice(0, 5).map((k) => k.term);
    recommendations.push(
      `PRIORIDADE ALTA: Inclua estas palavras-chave essenciais em seu currículo: ${topMissing.join(", ")}. Integre-as naturalmente em suas descrições de experiência.`
    );
  }

  // Very low keyword match
  if (scoreBreakdown.keywords < 15) {
    recommendations.push(
      `PRIORIDADE ALTA: Sua taxa de correspondência de palavras-chave é apenas ${keywordAnalysis.matchRate}%. Revise a descrição da vaga e incorpore termos relevantes onde você tem experiência real.`
    );
  }

  // MEDIUM PRIORITY (Priority 3)
  // Format issues
  if (scoreBreakdown.format < 12) {
    recommendations.push(
      "FORMATO: Use seções padrão com títulos claros (EXPERIÊNCIA PROFISSIONAL, EDUCAÇÃO, HABILIDADES). Evite tabelas, caixas de texto, cabeçalhos/rodapés que ATS não consegue ler."
    );
  }

  // Missing action verbs and achievements
  if (scoreBreakdown.experience < 12) {
    recommendations.push(
      "EXPERIÊNCIA: Comece cada item com verbos de ação fortes (Desenvolveu, Implementou, Gerenciou, Aumentou, Reduziu). Inclua métricas quantificáveis (percentagens, números, valores)."
    );
  }

  // Insufficient technical skills
  const technicalMatches = keywordAnalysis.matches.filter(
    (m) => m.category === "technical"
  );
  if (technicalMatches.length < 5 && scoreBreakdown.skills < 12) {
    recommendations.push(
      "HABILIDADES: Crie uma seção dedicada de habilidades técnicas. Liste ferramentas, tecnologias e metodologias relevantes que você domina e que aparecem na vaga."
    );
  }

  // Missing dates/timeline
  if (
    sectionsAnalysis.experience.feedback.some((f) =>
      f.includes("tempo de experiência")
    )
  ) {
    recommendations.push(
      "DATAS: Inclua datas consistentes para todas as experiências profissionais (ex: 'Jan 2020 - Dez 2023' ou '01/2020 - 12/2023'). Isso ajuda ATS a entender sua linha do tempo."
    );
  }

  // LOW PRIORITY (Priority 4)
  // Missing optional sections that add value
  if (scoreBreakdown.total >= 60 && scoreBreakdown.total < 80) {
    recommendations.push(
      "OTIMIZAÇÃO: Considere adicionar seções como PROJETOS, CERTIFICAÇÕES ou PRÊMIOS para destacar-se. Use bullet points para cada item."
    );
  }

  // Medium keyword match - room for improvement
  if (
    scoreBreakdown.keywords >= 15 &&
    scoreBreakdown.keywords < 30 &&
    keywordAnalysis.missing.length > 0
  ) {
    const mediumMissing = keywordAnalysis.missing
      .filter((k) => k.importance === "medium")
      .slice(0, 5)
      .map((k) => k.term);
    if (mediumMissing.length > 0) {
      recommendations.push(
        `MELHORIA: Para aumentar sua pontuação, considere adicionar: ${mediumMissing.join(", ")}`
      );
    }
  }

  // Good score but could be excellent
  if (scoreBreakdown.total >= 70 && scoreBreakdown.total < 90) {
    recommendations.push(
      "EXCELENTE TRABALHO: Seu currículo está bem otimizado! Para atingir pontuação máxima, revise pequenos detalhes de formatação e garanta que todas as palavras-chave importantes estejam presentes."
    );
  }

  // Perfect or near-perfect score
  if (scoreBreakdown.total >= 90) {
    recommendations.push(
      "PARABÉNS: Seu currículo está excepcionalmente otimizado para esta vaga! Certifique-se de revisar para erros de digitação antes de enviar."
    );
  }

  // General AI optimization suggestion for lower scores
  if (scoreBreakdown.total < 60 && recommendations.length < 5) {
    recommendations.push(
      "FERRAMENTA IA: Para melhorias personalizadas e específicas, use nossa ferramenta de Otimização com IA que pode reescrever seções do seu currículo."
    );
  }

  // Ensure we always have at least one recommendation
  if (recommendations.length === 0) {
    recommendations.push(
      "Continue refinando seu currículo com base nas palavras-chave da vaga. Revise regularmente e mantenha atualizado."
    );
  }

  return recommendations;
}

/**
 * Identify formatting issues based on ATS best practices
 */
function identifyFormattingIssues(resumeText: string): string[] {
  const issues: string[] = [];
  const textLower = resumeText.toLowerCase();

  // Essential contact information
  const hasEmail = /@/.test(resumeText);
  if (!hasEmail) {
    issues.push("Email não encontrado - adicione informações de contato no topo do currículo");
  }

  const hasPhone = /\(?\d{2,3}\)?[-.\s]?\d{4,5}[-.\s]?\d{4}/.test(resumeText);
  if (!hasPhone) {
    issues.push(
      "Telefone não identificado - inclua um número de contato válido"
    );
  }

  // Essential sections
  const hasExperience =
    /\b(experiência|experience|trabalho|work|professional\s+experience)\b/i.test(
      textLower
    );
  const hasEducation =
    /\b(educação|education|formação|academic|educational)\b/i.test(textLower);
  const hasSkills =
    /\b(habilidades|skills|competências|competencies)\b/i.test(textLower);

  if (!hasExperience) {
    issues.push(
      "Seção 'EXPERIÊNCIA PROFISSIONAL' não identificada - use um título claro e padrão"
    );
  }
  if (!hasEducation) {
    issues.push(
      "Seção 'EDUCAÇÃO' não identificada - adicione sua formação acadêmica"
    );
  }
  if (!hasSkills) {
    issues.push(
      "Seção 'HABILIDADES' não identificada - crie uma lista de competências técnicas"
    );
  }

  // Formatting structure
  const hasBullets = /[•\-\*]\s+/g.test(resumeText);
  if (!hasBullets) {
    issues.push(
      "Sem bullet points - use marcadores para listar responsabilidades e conquistas"
    );
  }

  // Dates and timeline
  const hasDateRanges =
    /\d{4}\s*[-–—]\s*(\d{4}|present|atual|current)/gi.test(resumeText);
  if (!hasDateRanges) {
    issues.push(
      "Datas de experiência não encontradas - inclua período em cada cargo (ex: 'Jan 2020 - Dez 2023')"
    );
  }

  // ATS-unfriendly elements
  const hasTables = /\t{2,}|[\|│]{2,}/.test(resumeText);
  if (hasTables) {
    issues.push(
      "Possível uso de tabelas detectado - ATS pode não ler tabelas corretamente, use formatação linear"
    );
  }

  // Length concerns
  const wordCount = resumeText.split(/\s+/).length;
  if (wordCount < 200) {
    issues.push(
      "Currículo muito curto (menos de 200 palavras) - adicione mais detalhes sobre sua experiência"
    );
  } else if (wordCount > 2000) {
    issues.push(
      "Currículo muito longo (mais de 2000 palavras) - considere ser mais conciso e focado"
    );
  }

  // Action verbs
  const actionVerbCount = (
    resumeText.match(
      /\b(achieved|developed|implemented|managed|led|created|designed|built|improved|increased|reduced|optimized|alcançou|desenvolveu|implementou|gerenciou|liderou|criou|melhorou|aumentou|reduziu|otimizou)\b/gi
    ) || []
  ).length;

  if (actionVerbCount < 3) {
    issues.push(
      "Poucos verbos de ação - inicie cada bullet point com verbos fortes (Desenvolveu, Gerenciou, Implementou)"
    );
  }

  // Quantifiable achievements
  const hasMetrics =
    /\b(\d+%|\$\d+|\d+\+?\s*(users|clientes|projects?|projetos?))\b/gi.test(
      resumeText
    );
  if (!hasMetrics) {
    issues.push(
      "Faltam métricas quantificáveis - adicione números, percentagens ou resultados mensuráveis"
    );
  }

  return issues;
}
