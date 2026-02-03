"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  TrendingUp,
  ArrowRight,
  AlertCircle,
  Target,
  Sparkles
} from "lucide-react";
import Link from "next/link";
import type { AnalysisResult as AnalysisResultType } from "@/lib/ats/analyzer";
import { ScoreBreakdown } from "./score-breakdown";
import {
  getKeywordsBreakdown,
  getExperienceBreakdown,
  getSkillsBreakdown,
  getFormatBreakdown
} from "@/lib/utils/score-breakdown";

interface AnalysisResultProps {
  result: AnalysisResultType;
}

export function AnalysisResult({ result }: AnalysisResultProps) {
  const { classification, riskLevel } = getClassification(result.score);
  const scoreColor = getScoreColor(result.score);

  return (
    <div className="space-y-6">
      {/* Top Section - Two Columns */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column - Score Display */}
        <Card className="relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-5"
            style={{
              background: `linear-gradient(135deg, ${scoreColor} 0%, transparent 100%)`
            }}
          />
          <CardHeader>
            <CardTitle>Resultado da Análise</CardTitle>
            <CardDescription>
              Compatibilidade ATS do seu currículo
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Large Score Display */}
            <div className="flex flex-col items-center text-center">
              <div
                className="text-7xl font-bold mb-2"
                style={{ color: scoreColor }}
              >
                {result.score.toFixed(2)}
              </div>
              <div className="text-2xl text-muted-foreground font-medium mb-4">
                de 100
              </div>

              {/* Classification Badge */}
              <Badge
                className={`text-sm px-4 py-1 mb-2 ${
                  classification === "Excelente"
                    ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-950 dark:text-green-300"
                    : classification === "Bom"
                    ? "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300"
                    : classification === "Regular"
                    ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300"
                    : "bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-300"
                }`}
              >
                {classification}
              </Badge>

              {/* Risk Level */}
              {riskLevel && (
                <div className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="text-muted-foreground">
                    Risco de Rejeição: <span className="font-semibold text-red-600">{riskLevel}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Detailed Feedback */}
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {result.interpretation.message}. {getFeedbackText(result.score)}
              </p>
            </div>

            {/* CTA for Low Scores */}
            {result.score < 60 && (
              <Button asChild className="w-full gap-2" size="lg">
                <Link href="/optimize">
                  <Sparkles className="h-4 w-4" />
                  Otimizar com IA
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Right Column - Score Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Composição da Nota</CardTitle>
            <CardDescription>
              Detalhamento da pontuação por categoria
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Score Breakdown with Horizontal Progress Bars */}
            <div className="space-y-4">
              {/* Hard Skills / Keywords */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Palavras-chave</span>
                    <ScoreBreakdown
                      category="keywords"
                      score={result.scoreBreakdown.keywords}
                      maxScore={40}
                      breakdown={getKeywordsBreakdown(result)}
                    />
                  </div>
                  <span className="text-sm font-bold">
                    {result.scoreBreakdown.keywords.toFixed(1)}/40
                  </span>
                </div>
                <Progress
                  value={(result.scoreBreakdown.keywords / 40) * 100}
                  className="h-3"
                  style={{
                    "--progress-color": getProgressColor(result.scoreBreakdown.keywords, 40)
                  } as React.CSSProperties}
                />
              </div>

              {/* Experience */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Experiência</span>
                    <ScoreBreakdown
                      category="experience"
                      score={result.scoreBreakdown.experience}
                      maxScore={20}
                      breakdown={getExperienceBreakdown(result)}
                    />
                  </div>
                  <span className="text-sm font-bold">
                    {result.scoreBreakdown.experience.toFixed(1)}/20
                  </span>
                </div>
                <Progress
                  value={(result.scoreBreakdown.experience / 20) * 100}
                  className="h-3"
                  style={{
                    "--progress-color": getProgressColor(result.scoreBreakdown.experience, 20)
                  } as React.CSSProperties}
                />
              </div>

              {/* Skills */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Habilidades</span>
                    <ScoreBreakdown
                      category="skills"
                      score={result.scoreBreakdown.skills}
                      maxScore={20}
                      breakdown={getSkillsBreakdown(result)}
                    />
                  </div>
                  <span className="text-sm font-bold">
                    {result.scoreBreakdown.skills.toFixed(1)}/20
                  </span>
                </div>
                <Progress
                  value={(result.scoreBreakdown.skills / 20) * 100}
                  className="h-3"
                  style={{
                    "--progress-color": getProgressColor(result.scoreBreakdown.skills, 20)
                  } as React.CSSProperties}
                />
              </div>

              {/* Format */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Formato</span>
                    <ScoreBreakdown
                      category="format"
                      score={result.scoreBreakdown.format}
                      maxScore={20}
                      breakdown={getFormatBreakdown(result)}
                    />
                  </div>
                  <span className="text-sm font-bold">
                    {result.scoreBreakdown.format.toFixed(1)}/20
                  </span>
                </div>
                <Progress
                  value={(result.scoreBreakdown.format / 20) * 100}
                  className="h-3"
                  style={{
                    "--progress-color": getProgressColor(result.scoreBreakdown.format, 20)
                  } as React.CSSProperties}
                />
              </div>
            </div>

            {/* Quick Suggestions Box */}
            <div className="pt-4 border-t">
              <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                SUGESTÕES RÁPIDAS
              </h4>
              <ul className="space-y-2">
                {getQuickSuggestions(result).map((suggestion, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <span className="text-primary mt-0.5">•</span>
                    <span className="text-muted-foreground">{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Middle Section - Missing Keywords */}
      {result.missing_keywords.length > 0 && (
        <Card className="border-red-200 bg-red-50/50 dark:border-red-900 dark:bg-red-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900 dark:text-red-200">
              <AlertTriangle className="h-5 w-5" />
              Palavras-chave Ausentes
            </CardTitle>
            <CardDescription>
              Termos importantes da vaga que não foram encontrados no seu CV
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Critical Missing Keywords */}
            {(() => {
              const criticalMissing = result.keyword_analysis.missing
                .filter(m => m.importance === "high")
                .slice(0, 10);

              if (criticalMissing.length > 0) {
                return (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 text-red-900 dark:text-red-200">
                      Críticas (Alta Prioridade)
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {criticalMissing.map((keyword, index) => (
                        <Badge
                          key={index}
                          className="bg-red-100 text-red-800 border-red-300 hover:bg-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800"
                        >
                          {keyword.term}
                        </Badge>
                      ))}
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {/* Other Missing Keywords */}
            {(() => {
              const otherMissing = result.keyword_analysis.missing
                .filter(m => m.importance !== "high")
                .slice(0, 8);

              if (otherMissing.length > 0) {
                return (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 text-orange-900 dark:text-orange-200">
                      Importantes
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {otherMissing.map((keyword, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="border-orange-300 text-orange-800 hover:bg-orange-50 dark:border-orange-700 dark:text-orange-300"
                        >
                          {keyword.term}
                        </Badge>
                      ))}
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {/* Matched Keywords Preview */}
            {result.keyword_analysis.matches.length > 0 && (
              <div className="pt-2 border-t border-green-200 dark:border-green-900">
                <h4 className="text-sm font-semibold mb-2 text-green-900 dark:text-green-200 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Palavras-chave Encontradas ({result.keyword_analysis.matches.length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {result.keyword_analysis.matches.slice(0, 12).map((match, index) => (
                    <Badge
                      key={index}
                      variant="success"
                      className="gap-1"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {match.term}
                    </Badge>
                  ))}
                  {result.keyword_analysis.matches.length > 12 && (
                    <Badge variant="outline" className="text-muted-foreground">
                      +{result.keyword_analysis.matches.length - 12} mais
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Bottom Section - Two Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Strengths Card */}
        <Card className="border-green-200 bg-green-50/30 dark:border-green-900 dark:bg-green-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-900 dark:text-green-200">
              <CheckCircle2 className="h-5 w-5" />
              Pontos Fortes
            </CardTitle>
            <CardDescription>
              Aspectos positivos identificados no seu currículo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {result.strengths.map((strength, index) => (
                <li key={index} className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground">{strength}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Optimization Tips Card */}
        <Card className="border-blue-200 bg-blue-50/30 dark:border-blue-900 dark:bg-blue-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-200">
              <Lightbulb className="h-5 w-5" />
              Dicas de Otimização
            </CardTitle>
            <CardDescription>
              Recomendações prioritárias para melhorar sua pontuação
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {result.recommendations.slice(0, 5).map((recommendation, index) => (
                <li key={index} className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex-shrink-0 mt-0.5">
                    {index + 1}
                  </div>
                  <span className="text-sm text-foreground">{recommendation}</span>
                </li>
              ))}
            </ul>

            {result.recommendations.length > 5 && (
              <Button
                variant="outline"
                className="w-full mt-4 gap-2"
                asChild
              >
                <a href="#detailed-recommendations">
                  Ver todas as recomendações
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Additional Detailed Sections */}
      <Card id="detailed-recommendations">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Análise Detalhada por Seção
          </CardTitle>
          <CardDescription>
            Avaliação específica de cada parte do seu currículo
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {Object.entries(result.sections_analysis).map(([section, data]) => (
            <div key={section} className="pb-6 last:pb-0 border-b last:border-b-0">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold capitalize">{getSectionName(section)}</h4>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{data.score}/100</span>
                  {data.score >= 80 ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : data.score >= 60 ? (
                    <AlertCircle className="h-4 w-4 text-blue-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                  )}
                </div>
              </div>
              <Progress value={data.score} className="h-2 mb-3" />
              <ul className="space-y-2">
                {data.feedback.map((item: string, index: number) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-primary mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* All Recommendations Card */}
      {result.recommendations.length > 5 && (
        <Card>
          <CardHeader>
            <CardTitle>Todas as Recomendações</CardTitle>
            <CardDescription>
              Lista completa de sugestões para otimização
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {result.recommendations.map((recommendation, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex-shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="text-sm flex-1">{recommendation}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Final CTA */}
      {result.score < 70 && (
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">
                  Quer melhorar sua pontuação automaticamente?
                </h3>
                <p className="text-muted-foreground mb-4">
                  Nossa IA pode otimizar seu currículo, incorporando todas as recomendações
                  acima e adaptando-o especificamente para esta vaga. Aumente suas chances
                  de ser selecionado!
                </p>
                <ul className="space-y-2 text-sm text-muted-foreground mb-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    Adiciona palavras-chave automaticamente
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    Otimiza estrutura e formatação
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    Melhora descrições e conquistas
                  </li>
                </ul>
              </div>
              <div>
                <Button asChild size="lg" className="gap-2">
                  <Link href="/optimize">
                    <Sparkles className="h-5 w-5" />
                    Otimizar com IA
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Gratuito • Sem cartão de crédito
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Helper Functions

function getClassification(score: number): {
  classification: string;
  riskLevel: string | null
} {
  if (score >= 80) {
    return { classification: "Excelente", riskLevel: null };
  } else if (score >= 60) {
    return { classification: "Bom", riskLevel: null };
  } else if (score >= 40) {
    return { classification: "Regular", riskLevel: "MÉDIO" };
  } else {
    return { classification: "Abaixo do corte", riskLevel: "ALTO" };
  }
}

function getScoreColor(score: number): string {
  if (score >= 80) return "#22c55e"; // green-600
  if (score >= 60) return "#3b82f6"; // blue-600
  if (score >= 40) return "#f59e0b"; // amber-600
  return "#ef4444"; // red-600
}

function getProgressColor(value: number, max: number): string {
  const percentage = (value / max) * 100;
  if (percentage >= 80) return "#22c55e";
  if (percentage >= 60) return "#3b82f6";
  if (percentage >= 40) return "#f59e0b";
  return "#ef4444";
}

function getFeedbackText(score: number): string {
  if (score >= 80) {
    return "Seu currículo está excepcionalmente bem otimizado para esta vaga. Continue refinando os detalhes e você terá excelentes chances de passar pelo ATS.";
  } else if (score >= 60) {
    return "Seu currículo tem boa compatibilidade com a vaga, mas algumas melhorias estratégicas podem aumentar significativamente suas chances de aprovação.";
  } else if (score >= 40) {
    return "Seu currículo precisa de ajustes importantes para se alinhar melhor com os requisitos da vaga. Foque nas palavras-chave críticas e na estrutura.";
  } else {
    return "Seu currículo precisa de melhorias significativas para esta vaga específica. Recomendamos fortemente utilizar nossa ferramenta de otimização com IA.";
  }
}

function getQuickSuggestions(result: AnalysisResultType): string[] {
  const suggestions: string[] = [];

  // Missing high-priority keywords
  const criticalMissing = result.keyword_analysis.missing
    .filter(k => k.importance === "high")
    .slice(0, 3);

  if (criticalMissing.length > 0) {
    suggestions.push(
      `Adicione: ${criticalMissing.map(k => k.term).join(", ")}`
    );
  }

  // Low keyword score
  if (result.scoreBreakdown.keywords < 20) {
    suggestions.push("Aumente palavras-chave relevantes da vaga");
  }

  // Format issues
  if (result.scoreBreakdown.format < 12) {
    suggestions.push("Melhore a formatação (seções claras, bullet points)");
  }

  // Experience issues
  if (result.scoreBreakdown.experience < 12) {
    suggestions.push("Adicione verbos de ação e métricas quantificáveis");
  }

  // Skills issues
  if (result.scoreBreakdown.skills < 12) {
    suggestions.push("Liste mais habilidades técnicas relevantes");
  }

  // Default if no issues
  if (suggestions.length === 0) {
    suggestions.push("Revise para erros de digitação");
    suggestions.push("Mantenha o currículo atualizado");
  }

  return suggestions.slice(0, 4);
}

function getSectionName(section: string): string {
  const names: Record<string, string> = {
    experience: "Experiência Profissional",
    education: "Educação e Formação",
    skills: "Habilidades Técnicas",
    format: "Formato e Estrutura",
  };
  return names[section] || section;
}
