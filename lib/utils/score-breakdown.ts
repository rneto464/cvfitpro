import type { AnalysisResult } from "@/lib/ats/analyzer";

export interface ScoreBreakdownDetail {
  items: Array<{
    label: string;
    points: number;
    color?: "green" | "amber" | "blue" | "red";
    details?: string;
  }>;
  penalties?: Array<{
    label: string;
    points: number;
    reason: string;
  }>;
  bonuses?: Array<{
    label: string;
    points: number;
    reason: string;
  }>;
}

/**
 * Generate detailed breakdown for keywords score
 */
export function getKeywordsBreakdown(result: AnalysisResult): ScoreBreakdownDetail {
  const highMatches = result.keyword_analysis.matches.filter(m => m.importance === "high");
  const mediumMatches = result.keyword_analysis.matches.filter(m => m.importance === "medium");
  const lowMatches = result.keyword_analysis.matches.filter(m => m.importance === "low");

  // Calculate points based on actual scoring logic
  // High importance: 5 pts each, Medium: 3 pts each, Low: 1 pt each
  const highPoints = Math.min(highMatches.length * 5, 20); // Max 20 pts from high
  const mediumPoints = Math.min(mediumMatches.length * 3, 12); // Max 12 pts from medium
  const lowPoints = Math.min(lowMatches.length * 1, 8); // Max 8 pts from low

  const items = [];

  if (highMatches.length > 0) {
    const topTerms = highMatches.slice(0, 5).map(m => m.term).join(", ");
    items.push({
      label: `${highMatches.length} palavra(s)-chave crítica(s)`,
      points: highPoints,
      color: "green" as const,
      details: topTerms + (highMatches.length > 5 ? `, +${highMatches.length - 5} mais` : "")
    });
  } else {
    items.push({
      label: "Nenhuma palavra-chave crítica encontrada",
      points: 0,
      color: "red" as const,
      details: "Adicione termos de alta prioridade da vaga"
    });
  }

  if (mediumMatches.length > 0) {
    const topTerms = mediumMatches.slice(0, 5).map(m => m.term).join(", ");
    items.push({
      label: `${mediumMatches.length} palavra(s)-chave importante(s)`,
      points: mediumPoints,
      color: "amber" as const,
      details: topTerms + (mediumMatches.length > 5 ? `, +${mediumMatches.length - 5} mais` : "")
    });
  }

  if (lowMatches.length > 0) {
    const topTerms = lowMatches.slice(0, 5).map(m => m.term).join(", ");
    items.push({
      label: `${lowMatches.length} palavra(s)-chave complementar(es)`,
      points: lowPoints,
      color: "blue" as const,
      details: topTerms + (lowMatches.length > 5 ? `, +${lowMatches.length - 5} mais` : "")
    });
  }

  // Penalties for missing critical keywords
  const penalties = [];
  const criticalMissing = result.keyword_analysis.missing.filter(m => m.importance === "high");
  if (criticalMissing.length > 0) {
    penalties.push({
      label: `${criticalMissing.length} palavra(s)-chave crítica(s) ausente(s)`,
      points: Math.min(criticalMissing.length * 2, 10),
      reason: criticalMissing.slice(0, 3).map(m => m.term).join(", ") +
        (criticalMissing.length > 3 ? `, +${criticalMissing.length - 3} mais` : "")
    });
  }

  // Bonus for exceeding expectations
  const bonuses = [];
  if (highMatches.length >= 10) {
    bonuses.push({
      label: "Excelente cobertura de palavras-chave",
      points: 2,
      reason: "Mais de 10 termos críticos encontrados"
    });
  }

  return {
    items,
    penalties: penalties.length > 0 ? penalties : undefined,
    bonuses: bonuses.length > 0 ? bonuses : undefined
  };
}

/**
 * Generate detailed breakdown for experience score
 */
export function getExperienceBreakdown(result: AnalysisResult): ScoreBreakdownDetail {
  const items = [];
  const penalties = [];
  const bonuses = [];

  const experienceSection = result.sections_analysis.experience;
  const feedback = experienceSection.feedback;

  // Check for date ranges
  const hasDates = feedback.some(f => f.includes("períodos de experiência"));
  if (hasDates) {
    const dateMatches = feedback.find(f => f.includes("períodos"))?.match(/\d+/);
    const count = dateMatches ? parseInt(dateMatches[0]) : 0;
    items.push({
      label: "Períodos de experiência documentados",
      points: Math.min(count * 2, 6),
      color: "green" as const,
      details: `${count} período(s) com datas claras`
    });
  } else {
    penalties.push({
      label: "Faltam datas nas experiências",
      points: 4,
      reason: "Adicione períodos (ex: 'Jan 2020 - Dez 2023')"
    });
  }

  // Check for action verbs
  const hasVerbs = feedback.some(f => f.includes("verbos de ação"));
  if (hasVerbs) {
    const verbMatches = feedback.find(f => f.includes("verbos"))?.match(/\d+/);
    const count = verbMatches ? parseInt(verbMatches[0]) : 0;
    items.push({
      label: "Verbos de ação identificados",
      points: Math.min(count * 0.5, 6),
      color: "green" as const,
      details: `${count} verbo(s) forte(s) encontrado(s)`
    });
  } else {
    penalties.push({
      label: "Poucos verbos de ação",
      points: 3,
      reason: "Use verbos fortes (Desenvolveu, Gerenciou, Implementou)"
    });
  }

  // Check for metrics
  const hasMetrics = feedback.some(f => f.includes("métricas"));
  if (hasMetrics) {
    const metricMatches = feedback.find(f => f.includes("métricas"))?.match(/\d+/);
    const count = metricMatches ? parseInt(metricMatches[0]) : 0;
    items.push({
      label: "Resultados quantificáveis",
      points: Math.min(count * 1, 8),
      color: "green" as const,
      details: `${count} métrica(s) com números/percentagens`
    });

    if (count >= 5) {
      bonuses.push({
        label: "Excelente documentação de resultados",
        points: 2,
        reason: "5+ métricas quantificáveis encontradas"
      });
    }
  } else {
    items.push({
      label: "Sem métricas quantificáveis",
      points: 0,
      color: "red" as const,
      details: "Adicione números, percentagens ou valores"
    });
  }

  return {
    items,
    penalties: penalties.length > 0 ? penalties : undefined,
    bonuses: bonuses.length > 0 ? bonuses : undefined
  };
}

/**
 * Generate detailed breakdown for skills score
 */
export function getSkillsBreakdown(result: AnalysisResult): ScoreBreakdownDetail {
  const items = [];
  const penalties = [];

  const technicalMatches = result.keyword_analysis.matches.filter(
    m => m.category === "technical"
  );
  const softMatches = result.keyword_analysis.matches.filter(
    m => m.category === "soft"
  );

  // Technical skills
  if (technicalMatches.length > 0) {
    const topSkills = technicalMatches.slice(0, 6).map(m => m.term).join(", ");
    items.push({
      label: `${technicalMatches.length} habilidade(s) técnica(s)`,
      points: Math.min(technicalMatches.length * 1.2, 12),
      color: (technicalMatches.length >= 8 ? "green" : "amber") as "green" | "amber",
      details: topSkills + (technicalMatches.length > 6 ? `, +${technicalMatches.length - 6} mais` : "")
    });
  } else {
    items.push({
      label: "Nenhuma habilidade técnica identificada",
      points: 0,
      color: "red" as const,
      details: "Adicione seção 'HABILIDADES TÉCNICAS'"
    });
    penalties.push({
      label: "Seção de skills ausente",
      points: 8,
      reason: "Liste ferramentas, tecnologias e metodologias"
    });
  }

  // Soft skills
  if (softMatches.length > 0) {
    const topSkills = softMatches.slice(0, 4).map(m => m.term).join(", ");
    items.push({
      label: `${softMatches.length} soft skill(s)`,
      points: Math.min(softMatches.length * 1.5, 8),
      color: "blue" as const,
      details: topSkills
    });
  } else {
    items.push({
      label: "Poucas soft skills",
      points: 0,
      color: "amber" as const,
      details: "Considere adicionar: liderança, comunicação, trabalho em equipe"
    });
  }

  return {
    items,
    penalties: penalties.length > 0 ? penalties : undefined
  };
}

/**
 * Generate detailed breakdown for format score
 */
export function getFormatBreakdown(result: AnalysisResult): ScoreBreakdownDetail {
  const items = [];
  const penalties = [];
  const bonuses = [];

  const formatSection = result.sections_analysis.format;
  const feedback = formatSection.feedback;

  // Bullet points
  if (feedback.some(f => f.includes("adequadamente"))) {
    items.push({
      label: "Bullet points utilizados",
      points: 4,
      color: "green" as const,
      details: "Formatação clara e escaneável"
    });
  } else {
    items.push({
      label: "Sem bullet points",
      points: 0,
      color: "red" as const,
      details: "Use marcadores (•, -, *)"
    });
    penalties.push({
      label: "Formatação não ideal",
      points: 3,
      reason: "ATS prefere bullet points para listar itens"
    });
  }

  // Length/word count
  const lengthFeedback = feedback.find(f => f.includes("palavras"));
  if (lengthFeedback) {
    if (lengthFeedback.includes("ideal")) {
      items.push({
        label: "Tamanho ideal do currículo",
        points: 6,
        color: "green" as const,
        details: lengthFeedback
      });
      bonuses.push({
        label: "Comprimento perfeito",
        points: 2,
        reason: "Entre 300-1500 palavras"
      });
    } else if (lengthFeedback.includes("aceitável")) {
      items.push({
        label: "Tamanho aceitável",
        points: 4,
        color: "blue" as const,
        details: lengthFeedback
      });
    } else if (lengthFeedback.includes("curto")) {
      items.push({
        label: "Currículo muito curto",
        points: 2,
        color: "amber" as const,
        details: lengthFeedback
      });
    } else if (lengthFeedback.includes("longo")) {
      items.push({
        label: "Currículo muito longo",
        points: 2,
        color: "amber" as const,
        details: lengthFeedback
      });
      penalties.push({
        label: "Excesso de conteúdo",
        points: 2,
        reason: "Seja mais conciso e focado"
      });
    }
  }

  // ATS-friendly structure
  const hasTables = feedback.some(f => f.includes("tabelas"));
  if (hasTables) {
    penalties.push({
      label: "Uso de tabelas detectado",
      points: 4,
      reason: "ATS não lê tabelas - use formatação linear"
    });
  } else {
    items.push({
      label: "Estrutura ATS-friendly",
      points: 4,
      color: "green" as const,
      details: "Sem elementos problemáticos"
    });
  }

  // Standard sections
  const hasStandardSections = !result.formatting_issues.some(
    issue => issue.includes("não identificada")
  );
  if (hasStandardSections) {
    items.push({
      label: "Seções padrão identificadas",
      points: 6,
      color: "green" as const,
      details: "Experiência, Educação, Habilidades"
    });
  } else {
    penalties.push({
      label: "Seções mal estruturadas",
      points: 4,
      reason: "Use títulos claros e padrão"
    });
  }

  return {
    items,
    penalties: penalties.length > 0 ? penalties : undefined,
    bonuses: bonuses.length > 0 ? bonuses : undefined
  };
}

/**
 * Get category display name
 */
export function getCategoryName(category: string): string {
  const names: Record<string, string> = {
    keywords: "Palavras-chave",
    experience: "Experiência",
    skills: "Habilidades",
    format: "Formato"
  };
  return names[category] || category;
}
