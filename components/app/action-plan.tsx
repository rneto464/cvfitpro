"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  Sparkles,
  ChevronRight
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { trackConversionEvent } from "@/lib/utils/conversion";
import type { AnalysisResult } from "@/lib/ats/analyzer";

interface ActionPlanProps {
  result: AnalysisResult;
  showCTA?: boolean;
}

interface ActionItem {
  title: string;
  description: string;
  priority: "critical" | "high" | "medium";
  estimatedImpact: string;
  canAutomate: boolean;
}

export function ActionPlan({ result, showCTA = true }: ActionPlanProps) {
  const actions = generateActionItems(result);

  const handleStepCTA = (step: number) => {
    trackConversionEvent('action_plan_step_clicked', {
      step,
      score: result.score,
      component: 'ActionPlan'
    });
  };

  const handleMainCTA = () => {
    trackConversionEvent('action_plan_main_cta_clicked', {
      score: result.score,
      totalActions: actions.length,
      component: 'ActionPlan'
    });
  };

  const priorityColors = {
    critical: {
      badge: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-300",
      border: "border-red-300 dark:border-red-700",
      number: "bg-red-600 text-white"
    },
    high: {
      badge: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950 dark:text-orange-300",
      border: "border-orange-300 dark:border-orange-700",
      number: "bg-orange-600 text-white"
    },
    medium: {
      badge: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300",
      border: "border-blue-300 dark:border-blue-700",
      number: "bg-blue-600 text-white"
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-3xl font-bold">
          Seu Plano de Ação Personalizado
        </h2>
        <p className="text-muted-foreground">
          Siga estes passos para otimizar seu currículo para máxima compatibilidade com ATS
        </p>
      </div>

      {/* Action Steps */}
      <div className="space-y-4">
        {actions.map((action, idx) => {
          const colors = priorityColors[action.priority];

          return (
            <div
              key={idx}
              className={cn(
                "relative p-6 rounded-xl border-2 bg-card hover:shadow-md transition-all",
                colors.border
              )}
            >
              {/* Connector Line */}
              {idx < actions.length - 1 && (
                <div className="absolute left-8 top-full h-4 w-0.5 bg-border" />
              )}

              <div className="flex items-start gap-4">
                {/* Step Number */}
                <div className="shrink-0">
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold shadow-md",
                    colors.number
                  )}>
                    {idx + 1}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 space-y-3">
                  {/* Title & Priority */}
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <h3 className="text-lg font-semibold">
                      {action.title}
                    </h3>
                    <Badge className={colors.badge}>
                      {action.priority === 'critical' ? 'Crítica' : action.priority === 'high' ? 'Alta' : 'Média'} prioridade
                    </Badge>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-muted-foreground">
                    {action.description}
                  </p>

                  {/* Impact */}
                  <div className="flex items-center gap-2 text-sm">
                    <Badge variant="outline" className="font-normal">
                      Impacto: {action.estimatedImpact}
                    </Badge>
                    {action.canAutomate && (
                      <Badge className="bg-primary/10 text-primary border-primary/20">
                        <Sparkles className="w-3 h-3 mr-1" />
                        IA pode corrigir isso
                      </Badge>
                    )}
                  </div>

                  {/* Individual CTA */}
                  {showCTA && action.canAutomate && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => handleStepCTA(idx + 1)}
                    >
                      <Link href="/optimize">
                        Deixar a IA fazer isso
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main CTA */}
      {showCTA && (
        <div className="p-8 rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-background border-2 border-primary/20 space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-2">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-2xl font-bold">
              Ou Corrija Tudo de Uma Vez
            </h3>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Deixe nossa IA implementar automaticamente todas as melhorias de uma só vez.
              Economize tempo e garanta que nada seja perdido.
            </p>
          </div>

          {/* Benefits Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: Circle, text: "Completar todos os passos" },
              { icon: Circle, text: "Processo de 2 minutos" },
              { icon: Circle, text: "Resultados profissionais" }
            ].map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-2 justify-center md:justify-start">
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm text-muted-foreground">{benefit.text}</span>
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <Button
            asChild
            size="lg"
            className="w-full gap-2 text-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xl"
            onClick={handleMainCTA}
          >
            <Link href="/optimize">
              <Sparkles className="w-5 h-5" />
              Otimizar Tudo com IA
              <ArrowRight className="w-5 h-5" />
            </Link>
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Junte-se a mais de 10.000 profissionais que escolheram a otimização automática
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Generate prioritized action items based on analysis
 */
function generateActionItems(result: AnalysisResult): ActionItem[] {
  const actions: ActionItem[] = [];

  // Critical: Language mismatch
  if (!result.languages_match) {
    actions.push({
      title: "Traduzir Currículo para Corresponder ao Idioma da Vaga",
      description: `Seu currículo está em ${result.resume_language} mas a vaga está em ${result.job_language}. Isso impacta severamente a pontuação do ATS.`,
      priority: "critical",
      estimatedImpact: "+15-20 pontos",
      canAutomate: true
    });
  }

  // Critical/High: Missing keywords
  const highPriorityKeywords = result.keyword_analysis.missing.filter(k => k.importance === "high");
  if (highPriorityKeywords.length > 0) {
    actions.push({
      title: `Adicionar ${highPriorityKeywords.length} Palavras-chave Críticas`,
      description: `Integre palavras-chave essenciais como "${highPriorityKeywords.slice(0, 3).map(k => k.term).join('", "')}" naturalmente nas descrições de sua experiência.`,
      priority: highPriorityKeywords.length > 5 ? "critical" : "high",
      estimatedImpact: `+${Math.round(highPriorityKeywords.length * 2.5)} pontos`,
      canAutomate: true
    });
  }

  // High: Low keyword score overall
  if (result.scoreBreakdown.keywords < 20 && highPriorityKeywords.length === 0) {
    actions.push({
      title: "Melhorar Alinhamento de Palavras-chave",
      description: "Revise a descrição da vaga e incorpore termos técnicos e habilidades relevantes que você possui ao longo do seu currículo.",
      priority: "high",
      estimatedImpact: "+8-12 pontos",
      canAutomate: true
    });
  }

  // High: Format issues
  if (result.scoreBreakdown.format < 12) {
    actions.push({
      title: "Corrigir Estrutura e Formatação do Currículo",
      description: "Garanta cabeçalhos de seção claros (EXPERIÊNCIA, EDUCAÇÃO, HABILIDADES), use marcadores e remova elementos não amigáveis ao ATS como tabelas.",
      priority: "high",
      estimatedImpact: "+5-8 pontos",
      canAutomate: true
    });
  }

  // Medium: Experience section
  if (result.scoreBreakdown.experience < 12) {
    actions.push({
      title: "Fortalecer Descrições de Experiência",
      description: "Use verbos de ação fortes, adicione conquistas quantificáveis (números, %, $) e garanta que as datas estão incluídas para cada posição.",
      priority: "medium",
      estimatedImpact: "+4-7 pontos",
      canAutomate: true
    });
  }

  // Medium: Skills section
  if (result.scoreBreakdown.skills < 12) {
    actions.push({
      title: "Expandir Seção de Habilidades",
      description: "Crie uma seção dedicada de habilidades com habilidades técnicas e comportamentais relevantes que correspondem aos requisitos da vaga.",
      priority: "medium",
      estimatedImpact: "+3-6 pontos",
      canAutomate: true
    });
  }

  // Medium: Missing medium-priority keywords
  const mediumKeywords = result.keyword_analysis.missing.filter(k => k.importance === "medium");
  if (mediumKeywords.length > 3 && result.scoreBreakdown.keywords >= 20) {
    actions.push({
      title: "Adicionar Palavras-chave de Suporte",
      description: `Inclua termos adicionais relevantes como "${mediumKeywords.slice(0, 3).map(k => k.term).join('", "')}" para otimizar ainda mais seu currículo.`,
      priority: "medium",
      estimatedImpact: `+${Math.round(mediumKeywords.length * 1.2)} pontos`,
      canAutomate: true
    });
  }

  // Ensure we always have at least 3 actions
  if (actions.length === 0) {
    actions.push({
      title: "Ajustar Posicionamento de Palavras-chave",
      description: "Otimize a colocação e frequência de palavras-chave ao longo do seu currículo para melhor análise do ATS.",
      priority: "medium",
      estimatedImpact: "+2-4 pontos",
      canAutomate: true
    });
  }

  // Limit to top 5 most impactful actions
  return actions.slice(0, 5);
}
