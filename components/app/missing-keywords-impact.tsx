"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, TrendingUp, Sparkles, ArrowRight } from "lucide-react";
import Link from "next/link";
import { calculateKeywordImpact, trackConversionEvent } from "@/lib/utils/conversion";
import { cn } from "@/lib/utils";
import type { AnalysisResult } from "@/lib/ats/analyzer";

interface MissingKeywordsImpactProps {
  keywordAnalysis: AnalysisResult["keyword_analysis"];
  currentScore: number;
  ctaEnabled?: boolean;
}

export function MissingKeywordsImpact({
  keywordAnalysis,
  currentScore,
  ctaEnabled = true
}: MissingKeywordsImpactProps) {
  const highPriorityMissing = keywordAnalysis.missing.filter(k => k.importance === "high");
  const mediumPriorityMissing = keywordAnalysis.missing.filter(k => k.importance === "medium");

  const impact = calculateKeywordImpact(
    keywordAnalysis.missing.length,
    highPriorityMissing.length
  );

  const projectedScore = Math.min(100, currentScore + impact.estimatedPoints);

  const impactColors = {
    critical: {
      border: "border-red-200 dark:border-red-900",
      bg: "bg-red-50/50 dark:bg-red-950/20",
      text: "text-red-900 dark:text-red-200",
      badge: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-300"
    },
    high: {
      border: "border-orange-200 dark:border-orange-900",
      bg: "bg-orange-50/50 dark:bg-orange-950/20",
      text: "text-orange-900 dark:text-orange-200",
      badge: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950 dark:text-orange-300"
    },
    medium: {
      border: "border-amber-200 dark:border-amber-900",
      bg: "bg-amber-50/50 dark:bg-amber-950/20",
      text: "text-amber-900 dark:text-amber-200",
      badge: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300"
    },
    low: {
      border: "border-blue-200 dark:border-blue-900",
      bg: "bg-blue-50/50 dark:bg-blue-950/20",
      text: "text-blue-900 dark:text-blue-200",
      badge: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300"
    }
  };

  const colors = impactColors[impact.impact];

  const handleCTAClick = () => {
    trackConversionEvent('keywords_cta_clicked', {
      currentScore,
      missingCount: keywordAnalysis.missing.length,
      highPriorityCount: highPriorityMissing.length,
      estimatedImpact: impact.estimatedPoints
    });
  };

  if (keywordAnalysis.missing.length === 0) {
    return (
      <div className="rounded-xl border border-green-200 dark:border-green-900 bg-green-50/30 dark:bg-green-950/20 p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6 text-green-600 dark:text-green-400" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-green-900 dark:text-green-200 mb-2">
              Excelente Cobertura de Palavras-chave!
            </h3>
            <p className="text-sm text-green-700 dark:text-green-300">
              Seu currículo contém todas as palavras-chave importantes da descrição da vaga.
              Ótimo trabalho alinhando sua experiência com os requisitos da função!
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("rounded-xl border p-6 md:p-8 space-y-6", colors.border, colors.bg)}>
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className={cn(
          "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
          impact.impact === 'critical' || impact.impact === 'high'
            ? "bg-red-100 dark:bg-red-900"
            : "bg-amber-100 dark:bg-amber-900"
        )}>
          <AlertTriangle className={cn(
            "w-6 h-6",
            impact.impact === 'critical' || impact.impact === 'high'
              ? "text-red-600 dark:text-red-400"
              : "text-amber-600 dark:text-amber-400"
          )} />
        </div>
        <div className="flex-1">
          <h3 className={cn("text-xl md:text-2xl font-bold mb-2", colors.text)}>
            Palavras-chave Críticas Ausentes
          </h3>
          <p className="text-sm md:text-base text-muted-foreground">
            Seu currículo está faltando {keywordAnalysis.missing.length} palavra{keywordAnalysis.missing.length > 1 ? 's' : ''}-chave importante{keywordAnalysis.missing.length > 1 ? 's' : ''} da descrição da vaga
          </p>
        </div>
      </div>

      {/* Impact Projection */}
      <div className="p-4 rounded-lg bg-background/80 border space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">
            Impacto Potencial na Pontuação
          </span>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-destructive">
              -{impact.estimatedPoints}
            </span>
            <span className="text-sm text-muted-foreground">pontos perdidos</span>
          </div>
        </div>

        <div className="relative h-3 rounded-full bg-muted overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-red-500 to-orange-500 transition-all duration-500"
            style={{ width: `${currentScore}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-40 transition-all duration-500"
            style={{ width: `${projectedScore}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-red-500 to-orange-500" />
            <span className="text-muted-foreground">Atual: {currentScore}/100</span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              Potencial: {projectedScore}/100
            </span>
          </div>
        </div>
      </div>

      {/* Critical Keywords */}
      {highPriorityMissing.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-red-900 dark:text-red-200">
              Crítico (Alta Prioridade)
            </h4>
            <Badge variant="destructive" className="font-bold">
              -{Math.round(highPriorityMissing.length * 2.5)} pts
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {highPriorityMissing.slice(0, 10).map((keyword, idx) => (
              <Badge
                key={idx}
                className={cn(colors.badge, "text-sm px-3 py-1 font-medium")}
              >
                {keyword.term}
              </Badge>
            ))}
            {highPriorityMissing.length > 10 && (
              <Badge variant="outline" className="text-muted-foreground">
                +{highPriorityMissing.length - 10} mais
              </Badge>
            )}
          </div>
        </div>
      )}

      {/* Medium Priority Keywords */}
      {mediumPriorityMissing.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-orange-900 dark:text-orange-200">
              Importante (Prioridade Média)
            </h4>
            <Badge variant="outline" className="border-orange-300 text-orange-700 dark:text-orange-300">
              -{Math.round(mediumPriorityMissing.length * 1.2)} pts
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {mediumPriorityMissing.slice(0, 8).map((keyword, idx) => (
              <Badge
                key={idx}
                variant="outline"
                className="border-orange-300 text-orange-800 dark:text-orange-300 text-sm px-3 py-1"
              >
                {keyword.term}
              </Badge>
            ))}
            {mediumPriorityMissing.length > 8 && (
              <Badge variant="outline" className="text-muted-foreground">
                +{mediumPriorityMissing.length - 8} mais
              </Badge>
            )}
          </div>
        </div>
      )}

      {/* CTA */}
      {ctaEnabled && (
        <div className="pt-4 border-t space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-semibold">
                A IA pode adicionar essas palavras-chave naturalmente
              </p>
              <p className="text-xs text-muted-foreground">
                Nossa IA integrará as palavras-chave ausentes nas descrições de sua experiência
                de forma autêntica, sem enchimento de palavras-chave.
              </p>
            </div>
          </div>

          <Button
            asChild
            size="lg"
            className="w-full gap-2 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white border-0 shadow-lg"
            onClick={handleCTAClick}
          >
            <Link href="/optimize">
              <Sparkles className="w-5 h-5" />
              Adicionar Todas as Palavras-chave com IA
              <ArrowRight className="w-5 h-5" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
