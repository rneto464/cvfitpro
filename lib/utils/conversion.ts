/**
 * Conversion tracking and optimization utilities
 */

export type CTAVariant = 'urgent' | 'primary' | 'encouraging' | 'subtle';
export type CTAPosition = 'hero' | 'keywords' | 'breakdown' | 'recommendations' | 'final';

/**
 * Get CTA copy based on score and position
 */
export function getCTACopy(score: number, position: CTAPosition): {
  title: string;
  description: string;
  buttonText: string;
  variant: CTAVariant;
} {
  // Critical: 0-39
  if (score < 40) {
    switch (position) {
      case 'hero':
        return {
          title: 'Problemas Críticos Detectados',
          description: 'Seu currículo pode ser automaticamente rejeitado pelo ATS. Deixe nossa IA corrigir esses problemas imediatamente.',
          buttonText: 'Corrigir Problemas Críticos com IA',
          variant: 'urgent'
        };
      case 'keywords':
        return {
          title: 'Adicionar Palavras-chave Ausentes Automaticamente',
          description: 'Nossa IA pode integrar todas as palavras-chave ausentes naturalmente na sua experiência.',
          buttonText: 'Auto-Adicionar Palavras-chave',
          variant: 'urgent'
        };
      default:
        return {
          title: 'Transforme Seu Currículo com IA',
          description: 'Junte-se a mais de 10.000 profissionais que melhoraram suas pontuações ATS em mais de 30 pontos.',
          buttonText: 'Iniciar Otimização com IA',
          variant: 'urgent'
        };
    }
  }

  // Needs Improvement: 40-59
  if (score < 60) {
    switch (position) {
      case 'hero':
        return {
          title: 'Aumente Sua Pontuação em Mais de 30 Pontos',
          description: 'Você está perto! A otimização com IA pode rapidamente levá-lo ao status pronto para entrevista.',
          buttonText: 'Otimizar com IA Agora',
          variant: 'primary'
        };
      case 'keywords':
        return {
          title: 'Desbloqueie Pontuação Mais Alta',
          description: 'Adicionar essas palavras-chave pode aumentar sua pontuação em 15-25 pontos.',
          buttonText: 'Adicionar Palavras-chave com IA',
          variant: 'primary'
        };
      default:
        return {
          title: 'Fique Pronto para Entrevista em 2 Minutos',
          description: 'Deixe a IA cuidar de todas as melhorias enquanto você foca na sua busca de emprego.',
          buttonText: 'Otimizar Currículo',
          variant: 'primary'
        };
    }
  }

  // Good: 60-79
  if (score < 80) {
    switch (position) {
      case 'hero':
        return {
          title: 'Você Está Quase Lá!',
          description: 'Chegue a 80+ e aumente significativamente suas chances de entrevista.',
          buttonText: 'Alcançar Pontuação 80+',
          variant: 'encouraging'
        };
      case 'keywords':
        return {
          title: 'Aperfeiçoe Seu Currículo',
          description: 'Ajuste essas palavras-chave para maximizar sua compatibilidade com ATS.',
          buttonText: 'Aperfeiçoar com IA',
          variant: 'encouraging'
        };
      default:
        return {
          title: 'Termine Forte',
          description: 'Alguns ajustes com IA podem levar seu currículo ao status excelente.',
          buttonText: 'Aperfeiçoar Seu Currículo',
          variant: 'encouraging'
        };
    }
  }

  // Excellent: 80-100
  return {
    title: 'Adicione o Toque Final',
    description: 'Torne seu currículo já excelente absolutamente perfeito.',
    buttonText: 'Ajustar Currículo',
    variant: 'subtle'
  };
}

/**
 * Calculate estimated impact of missing keywords
 */
export function calculateKeywordImpact(
  missingCount: number,
  highPriorityCount: number
): {
  estimatedPoints: number;
  projectedScore: number;
  impact: 'low' | 'medium' | 'high' | 'critical';
} {
  // Each high-priority keyword is worth ~2-3 points
  // Each medium priority is worth ~1-1.5 points
  const mediumPriorityCount = missingCount - highPriorityCount;
  const estimatedPoints = Math.round(
    highPriorityCount * 2.5 + mediumPriorityCount * 1.2
  );

  let impact: 'low' | 'medium' | 'high' | 'critical' = 'low';
  if (estimatedPoints >= 20) impact = 'critical';
  else if (estimatedPoints >= 12) impact = 'high';
  else if (estimatedPoints >= 6) impact = 'medium';

  return {
    estimatedPoints,
    projectedScore: Math.min(100, estimatedPoints), // Simplified, actual score would need full context
    impact
  };
}

/**
 * Get readiness level based on score
 */
export function getReadinessLevel(score: number): {
  level: string;
  color: string;
  gradient: string;
  icon: 'rocket-off' | 'rocket-preparing' | 'rocket-ready' | 'rocket-launch';
  description: string;
  riskLevel: string | null;
} {
  if (score >= 80) {
    return {
      level: 'Pronto para Carreira',
      color: 'text-emerald-600 dark:text-emerald-400',
      gradient: 'from-emerald-500 to-teal-500',
      icon: 'rocket-launch',
      description: 'Seu currículo está otimizado e pronto para conseguir entrevistas',
      riskLevel: null
    };
  }

  if (score >= 60) {
    return {
      level: 'Pronto',
      color: 'text-blue-600 dark:text-blue-400',
      gradient: 'from-blue-500 to-cyan-500',
      icon: 'rocket-ready',
      description: 'Boa compatibilidade - algumas melhorias farão você se destacar',
      riskLevel: null
    };
  }

  if (score >= 40) {
    return {
      level: 'Preparando',
      color: 'text-amber-600 dark:text-amber-400',
      gradient: 'from-amber-500 to-orange-500',
      icon: 'rocket-preparing',
      description: 'Precisa melhorar - o ATS pode filtrar sua candidatura',
      riskLevel: 'MÉDIO'
    };
  }

  return {
    level: 'Despreparado',
    color: 'text-red-600 dark:text-red-400',
    gradient: 'from-red-500 to-rose-500',
    icon: 'rocket-off',
    description: 'Problemas críticos detectados - alto risco de rejeição pelo ATS',
    riskLevel: 'ALTO'
  };
}

/**
 * Analytics event tracking
 */
export function trackConversionEvent(
  event: string,
  properties?: Record<string, any>
) {
  // In production, integrate with analytics service (PostHog, Mixpanel, etc.)
  if (typeof window !== 'undefined' && (window as any).analytics) {
    (window as any).analytics.track(event, properties);
  }

  // Console log for development
  if (process.env.NODE_ENV === 'development') {
    console.log('[Analytics]', event, properties);
  }
}

/**
 * Calculate projected improvement with AI
 */
export function calculateProjectedImprovement(currentScore: number): {
  projectedScore: number;
  improvement: number;
  confidenceLevel: 'conservative' | 'typical' | 'optimistic';
} {
  // Based on average improvements from AI optimization
  // Lower scores have more room for improvement
  let improvementPercent: number;

  if (currentScore < 40) {
    improvementPercent = 40; // 40% improvement for low scores
  } else if (currentScore < 60) {
    improvementPercent = 35; // 35% for medium-low
  } else if (currentScore < 80) {
    improvementPercent = 25; // 25% for medium-high
  } else {
    improvementPercent = 15; // 15% for already high scores
  }

  const improvement = Math.round(currentScore * (improvementPercent / 100));
  const projectedScore = Math.min(100, currentScore + improvement);

  let confidenceLevel: 'conservative' | 'typical' | 'optimistic' = 'typical';
  if (currentScore < 50) confidenceLevel = 'optimistic';
  if (currentScore > 75) confidenceLevel = 'conservative';

  return {
    projectedScore,
    improvement,
    confidenceLevel
  };
}

/**
 * Get urgency level for CTA
 */
export function getUrgencyLevel(score: number): 'critical' | 'high' | 'medium' | 'low' {
  if (score < 40) return 'critical';
  if (score < 60) return 'high';
  if (score < 80) return 'medium';
  return 'low';
}
