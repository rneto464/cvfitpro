"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Zap, CheckCircle2, TrendingUp } from "lucide-react";
import Link from "next/link";
import { getCTACopy, trackConversionEvent, calculateProjectedImprovement } from "@/lib/utils/conversion";
import type { CTAPosition } from "@/lib/utils/conversion";
import { cn } from "@/lib/utils";

interface OptimizationCTAProps {
  score: number;
  position: CTAPosition;
  showBenefits?: boolean;
  showProjection?: boolean;
  variant?: "default" | "floating" | "card";
  className?: string;
}

export function OptimizationCTA({
  score,
  position,
  showBenefits = false,
  showProjection = false,
  variant = "default",
  className
}: OptimizationCTAProps) {
  const ctaCopy = getCTACopy(score, position);
  const projection = calculateProjectedImprovement(score);

  const handleClick = () => {
    trackConversionEvent('optimization_cta_clicked', {
      score,
      position,
      variant: ctaCopy.variant,
      component: 'OptimizationCTA'
    });
  };

  const variantStyles = {
    urgent: "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white border-0 shadow-xl shadow-red-500/25",
    primary: "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white border-0 shadow-xl shadow-blue-500/25",
    encouraging: "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white border-0 shadow-xl shadow-emerald-500/25",
    subtle: "bg-primary hover:bg-primary/90 text-primary-foreground"
  };

  // Floating CTA for mobile
  if (variant === "floating") {
    return (
      <div className={cn(
        "fixed bottom-0 left-0 right-0 z-50 p-4 bg-background/95 backdrop-blur-sm border-t shadow-2xl lg:hidden",
        className
      )}>
        <Button
          asChild
          size="lg"
          className={cn("w-full gap-2", variantStyles[ctaCopy.variant])}
          onClick={handleClick}
        >
          <Link href="/optimize">
            <Sparkles className="w-5 h-5" />
            {ctaCopy.buttonText}
            <ArrowRight className="w-5 h-5" />
          </Link>
        </Button>
      </div>
    );
  }

  // Card variant with full details
  if (variant === "card") {
    return (
      <div className={cn(
        "rounded-xl border p-6 md:p-8 bg-gradient-to-br from-background via-background to-muted/20",
        className
      )}>
        <div className="flex flex-col gap-6">
          {/* Header */}
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-2xl md:text-3xl font-bold">
                {ctaCopy.title}
              </h3>
              {showProjection && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-bold">
                    +{projection.improvement} pts
                  </span>
                </div>
              )}
            </div>
            <p className="text-muted-foreground text-base md:text-lg">
              {ctaCopy.description}
            </p>
          </div>

          {/* Projection Bar */}
          {showProjection && (
            <div className="space-y-3 p-4 rounded-lg bg-muted/50 border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Pontuação Atual</span>
                <span className="font-bold">{score}/100</span>
              </div>
              <div className="relative h-3 rounded-full bg-background overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
                  style={{ width: `${score}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-40 transition-all duration-500 delay-300"
                  style={{ width: `${projection.projectedScore}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Pontuação Projetada com IA</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {projection.projectedScore}/100
                </span>
              </div>
            </div>
          )}

          {/* Benefits */}
          {showBenefits && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { icon: Zap, text: "Processo de 2 minutos" },
                { icon: TrendingUp, text: `Média de +${projection.improvement} pontos de aumento` },
                { icon: CheckCircle2, text: "94% de taxa de sucesso" }
              ].map((benefit, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <benefit.icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-muted-foreground">{benefit.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* CTA Button */}
          <Button
            asChild
            size="lg"
            className={cn("w-full gap-2 text-lg font-semibold", variantStyles[ctaCopy.variant])}
            onClick={handleClick}
          >
            <Link href="/optimize">
              <Sparkles className="w-5 h-5" />
              {ctaCopy.buttonText}
              <ArrowRight className="w-5 h-5" />
            </Link>
          </Button>

          {/* Trust Signal */}
          <p className="text-xs text-center text-muted-foreground">
            Junte-se a mais de 10.000 profissionais que otimizaram seus currículos
          </p>
        </div>
      </div>
    );
  }

  // Default inline variant
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="space-y-2">
        <h4 className="text-lg font-semibold">{ctaCopy.title}</h4>
        <p className="text-sm text-muted-foreground">{ctaCopy.description}</p>
      </div>

      <Button
        asChild
        size="lg"
        className={cn("w-full gap-2", variantStyles[ctaCopy.variant])}
        onClick={handleClick}
      >
        <Link href="/optimize">
          <Sparkles className="w-4 h-4" />
          {ctaCopy.buttonText}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </Button>
    </div>
  );
}
