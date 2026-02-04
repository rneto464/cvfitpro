"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Target,
  FileDown,
  Loader2
} from "lucide-react";
import type { AnalysisResult as AnalysisResultType } from "@/lib/ats/analyzer";
import { ScoreVisualizer } from "./score-visualizer";
import { OptimizationCTA } from "./optimization-cta";
import { MissingKeywordsImpact } from "./missing-keywords-impact";
import { TrustSignals } from "./trust-signals";
import { ActionPlan } from "./action-plan";
import { ScoreBreakdown } from "./score-breakdown";
import {
  getKeywordsBreakdown,
  getExperienceBreakdown,
  getSkillsBreakdown,
  getFormatBreakdown
} from "@/lib/utils/score-breakdown";
import { cn } from "@/lib/utils";
import { trackConversionEvent } from "@/lib/utils/conversion";

interface AnalysisResultProps {
  result: AnalysisResultType;
  file?: File | null;
  jobDescription?: string;
}

export function AnalysisResultV2({ result, file, jobDescription }: AnalysisResultProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGeneratePdf = async () => {
    if (!file) return;
    setIsGenerating(true);
    try {
      const formData = new FormData();
      formData.append('pdf', file);
      if (jobDescription) {
        formData.append('jobDescription', jobDescription);
      }
      
      const response = await fetch('http://localhost:3001/api/v1/pdf/process', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) throw new Error('Failed to generate PDF');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'curriculo-otimizado.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error(err);
      alert('Erro ao gerar PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    // Track page view
    trackConversionEvent('analysis_result_viewed', {
      score: result.score,
      missingKeywords: result.missing_keywords.length,
      languageMatch: result.languages_match
    });

    // Trigger entrance animations
    setIsVisible(true);

    // Track scroll depth
    const handleScroll = () => {
      const scrollPercent = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;

      if (scrollPercent > 75) {
        trackConversionEvent('analysis_scroll_deep', { depth: scrollPercent, score: result.score });
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [result]);

  return (
    <div className="space-y-12 pb-24 lg:pb-12">
      {/* Hero Section - Score Reveal */}
      <section
        className={cn(
          "text-center space-y-8 transition-all duration-700",
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        )}
      >
        {/* Animated Headline */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-4">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-primary">Análise IA Completa</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black">
            Sua Pontuação de Compatibilidade
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Analisamos seu currículo em relação à descrição da vaga usando algoritmos ATS
          </p>
        </div>

        {/* Score Visualization */}
        <ScoreVisualizer score={result.score} animated={true} size="lg" />

        {/* PDF Download Button */}
        {file && (
          <div className="flex justify-center mt-4 mb-8">
            <Button 
              onClick={handleGeneratePdf} 
              disabled={isGenerating}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg shadow-md transition-all flex items-center gap-2"
              size="lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Gerando PDF Otimizado...
                </>
              ) : (
                <>
                  <FileDown className="h-5 w-5" />
                  Baixar Currículo Otimizado (PDF)
                </>
              )}
            </Button>
          </div>
        )}

        {/* Primary CTA - Prominent if score needs improvement */}
        {result.score < 80 && (
          <div className="max-w-2xl mx-auto">
            <OptimizationCTA
              score={result.score}
              position="hero"
              showBenefits={result.score < 60}
              showProjection={true}
              variant="card"
            />
          </div>
        )}

        {/* Success message for high scores */}
        {result.score >= 80 && (
          <div className="max-w-2xl mx-auto p-6 rounded-xl border bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20">
            <div className="flex items-center justify-center gap-3 mb-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              <h3 className="text-2xl font-bold text-emerald-900 dark:text-emerald-200">
                Pontuação Excelente!
              </h3>
            </div>
            <p className="text-emerald-700 dark:text-emerald-300 mb-4">
              Seu currículo está bem otimizado para sistemas ATS. Você está em ótima posição para conseguir entrevistas!
            </p>
            {result.score < 90 && (
              <OptimizationCTA
                score={result.score}
                position="hero"
                showBenefits={false}
                showProjection={false}
                variant="default"
              />
            )}
          </div>
        )}
      </section>

      <Separator />

      {/* What's Holding You Back - Problems Section */}
      {result.score < 80 && (
        <>
          <section className="space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl md:text-3xl font-bold">
                O que está te impedindo?
              </h2>
              <p className="text-muted-foreground">
                Esses problemas estão impedindo você de alcançar uma pontuação maior
              </p>
            </div>

            {/* Top Issues Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {getTopIssues(result).map((issue, idx) => (
                <Card key={idx} className="border-2">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
                        issue.severity === 'critical'
                          ? "bg-red-100 dark:bg-red-900"
                          : issue.severity === 'high'
                          ? "bg-orange-100 dark:bg-orange-900"
                          : "bg-amber-100 dark:bg-amber-900"
                      )}>
                        <AlertCircle className={cn(
                          "w-6 h-6",
                          issue.severity === 'critical'
                            ? "text-red-600 dark:text-red-400"
                            : issue.severity === 'high'
                            ? "text-orange-600 dark:text-orange-400"
                            : "text-amber-600 dark:text-amber-400"
                        )} />
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold">{issue.title}</h3>
                          <Badge variant="destructive" className="shrink-0">
                            {issue.impact}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {issue.description}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Quick Fix CTA */}
            {result.score < 60 && (
              <div className="text-center">
                <OptimizationCTA
                  score={result.score}
                  position="breakdown"
                  showBenefits={false}
                  showProjection={false}
                  variant="default"
                  className="max-w-lg mx-auto"
                />
              </div>
            )}
          </section>

          <Separator />
        </>
      )}

      {/* Score Breakdown - Vital Signs */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold">
            Detalhamento da Pontuação
          </h2>
          <p className="text-muted-foreground">
            Como seu currículo se sai nas principais categorias
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {[
            {
              label: "Palavras-chave",
              category: "keywords" as const,
              score: result.scoreBreakdown.keywords,
              max: 100,
              icon: Target,
              description: "Correspondência com a vaga",
              breakdown: getKeywordsBreakdown(result)
            },
            {
              label: "Experiência",
              category: "experience" as const,
              score: result.scoreBreakdown.experience,
              max: 100,
              icon: TrendingUp,
              description: "Histórico profissional",
              breakdown: getExperienceBreakdown(result)
            },
            {
              label: "Habilidades",
              category: "skills" as const,
              score: result.scoreBreakdown.skills,
              max: 100,
              icon: Sparkles,
              description: "Técnicas e comportamentais",
              breakdown: getSkillsBreakdown(result)
            },
            {
              label: "Formato",
              category: "format" as const,
              score: result.scoreBreakdown.format,
              max: 100,
              icon: CheckCircle2,
              description: "Estrutura amigável ao ATS",
              breakdown: getFormatBreakdown(result)
            }
          ].map((category, idx) => {
            const percentage = (category.score / category.max) * 100;
            const Icon = category.icon;

            return (
              <Card key={idx} className="relative overflow-hidden">
                <CardContent className="pt-6">
                  {/* Circular Progress */}
                  <div className="flex flex-col items-center text-center space-y-3">
                    <div className="relative w-32 h-32">
                      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="8"
                          className="text-muted/20"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 40}`}
                          strokeDashoffset={`${2 * Math.PI * 40 * (1 - percentage / 100)}`}
                          className={cn(
                            "transition-all duration-500",
                            percentage >= 80 ? "text-emerald-500" :
                            percentage >= 60 ? "text-blue-500" :
                            percentage >= 40 ? "text-amber-500" : "text-red-500"
                          )}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="text-2xl font-bold">
                          {category.score.toFixed(1)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          de {category.max}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <Icon className="w-4 h-4 text-primary" />
                        <h3 className="font-semibold">{category.label}</h3>
                        <ScoreBreakdown
                          category={category.category}
                          score={category.score}
                          maxScore={category.max}
                          breakdown={category.breakdown}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {category.description}
                      </p>
                    </div>

                    {/* Status Badge */}
                    <Badge className={cn(
                      percentage >= 80 ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300" :
                      percentage >= 60 ? "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300" :
                      percentage >= 40 ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300" :
                      "bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-300"
                    )}>
                      {percentage >= 80 ? "Excelente" :
                       percentage >= 60 ? "Bom" :
                       percentage >= 40 ? "Precisa Melhorar" : "Crítico"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <Separator />

      {/* Missing Keywords Impact */}
      {result.missing_keywords.length > 0 && (
        <>
          <section>
            <MissingKeywordsImpact
              keywordAnalysis={result.keyword_analysis}
              currentScore={result.score}
              ctaEnabled={result.score < 80}
            />
          </section>
          <Separator />
        </>
      )}

      {/* What You're Doing Right */}
      {result.strengths.length > 0 && (
        <>
          <section className="space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl md:text-3xl font-bold">
                O Que Você Está Fazendo Certo
              </h2>
              <p className="text-muted-foreground">
                Esses pontos fortes estão aumentando sua pontuação ATS
              </p>
            </div>

            <Card className="border-2 border-emerald-200 dark:border-emerald-900 bg-emerald-50/30 dark:bg-emerald-950/20">
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.strengths.map((strength, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-sm">{strength}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>
          <Separator />
        </>
      )}

      {/* Personalized Action Plan */}
      <section>
        <ActionPlan result={result} showCTA={result.score < 80} />
      </section>

      {/* Social Proof & Testimonials */}
      {result.score < 80 && (
        <>
          <Separator />
          <section>
            <TrustSignals
              usersCount={10243}
              avgImprovement={32}
              successRate={94}
              showTestimonials={true}
              variant="full"
            />
          </section>
        </>
      )}

      {/* Final Push CTA */}
      {result.score < 70 && (
        <>
          <Separator />
          <section>
            <OptimizationCTA
              score={result.score}
              position="final"
              showBenefits={true}
              showProjection={true}
              variant="card"
            />
          </section>
        </>
      )}

      {/* Floating Mobile CTA */}
      {result.score < 80 && (
        <OptimizationCTA
          score={result.score}
          position="final"
          variant="floating"
        />
      )}
    </div>
  );
}

/**
 * Get top issues preventing higher score
 */
function getTopIssues(result: AnalysisResultType): Array<{
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium';
  impact: string;
}> {
  const issues: Array<{
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium';
    impact: string;
  }> = [];

  // Language mismatch
  if (!result.languages_match) {
    issues.push({
      title: "Incompatibilidade de Idioma",
      description: `Seu currículo (${result.resume_language}) não corresponde ao idioma da vaga (${result.job_language}). O ATS penaliza fortemente isso.`,
      severity: 'critical',
      impact: '-15 a -20 pts'
    });
  }

  // Critical missing keywords
  const highPriorityMissing = result.keyword_analysis.missing.filter(k => k.importance === "high");
  if (highPriorityMissing.length > 0) {
    issues.push({
      title: `${highPriorityMissing.length} Palavras-chave Críticas Ausentes`,
      description: `Termos essenciais como "${highPriorityMissing.slice(0, 2).map(k => k.term).join('", "')}" estão ausentes. O ATS filtra currículos sem eles.`,
      severity: highPriorityMissing.length > 5 ? 'critical' : 'high',
      impact: `-${Math.round(highPriorityMissing.length * 2.5)} pts`
    });
  }

  // Low keyword score overall
  if (result.scoreBreakdown.keywords < 15) {
    issues.push({
      title: "Alinhamento Fraco de Palavras-chave",
      description: "Seu currículo tem poucas palavras-chave correspondentes à descrição da vaga, tornando-o invisível ao ATS.",
      severity: 'high',
      impact: '-10 a -15 pts'
    });
  }

  // Format issues
  if (result.scoreBreakdown.format < 10) {
    issues.push({
      title: "Problemas de Formatação",
      description: "Sistemas ATS têm dificuldade em analisar a estrutura do seu currículo. Use seções padrão e evite tabelas/gráficos.",
      severity: 'high',
      impact: '-8 a -12 pts'
    });
  }

  // Experience issues
  if (result.scoreBreakdown.experience < 10) {
    issues.push({
      title: "Seção de Experiência Fraca",
      description: "Faltam verbos de ação, conquistas quantificáveis ou datas claras para as posições.",
      severity: 'medium',
      impact: '-6 a -10 pts'
    });
  }

  // Skills issues
  if (result.scoreBreakdown.skills < 10) {
    issues.push({
      title: "Habilidades Insuficientes Listadas",
      description: "Poucas habilidades técnicas ou comportamentais identificadas que correspondem aos requisitos da vaga.",
      severity: 'medium',
      impact: '-5 a -8 pts'
    });
  }

  // Return top 4 most severe issues
  return issues
    .sort((a, b) => {
      const severityOrder = { critical: 0, high: 1, medium: 2 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    })
    .slice(0, 4);
}
