"use client";

import { useEffect, useState } from "react";
import { Rocket, AlertTriangle, TrendingUp, Sparkles } from "lucide-react";
import { getReadinessLevel } from "@/lib/utils/conversion";
import { cn } from "@/lib/utils";

interface ScoreVisualizerProps {
  score: number;
  animated?: boolean;
  size?: "sm" | "md" | "lg";
}

export function ScoreVisualizer({ score, animated = true, size = "lg" }: ScoreVisualizerProps) {
  const [displayScore, setDisplayScore] = useState(animated ? 0 : score);
  const [isAnimating, setIsAnimating] = useState(animated);
  const readiness = getReadinessLevel(score);

  useEffect(() => {
    if (!animated) return;

    const duration = 2000; // 2 seconds
    const steps = 60;
    const increment = score / steps;
    const stepDuration = duration / steps;

    let currentStep = 0;
    const timer = setInterval(() => {
      currentStep++;
      setDisplayScore(Math.min(Math.round(currentStep * increment), score));

      if (currentStep >= steps) {
        clearInterval(timer);
        setIsAnimating(false);
      }
    }, stepDuration);

    return () => clearInterval(timer);
  }, [score, animated]);

  const sizeClasses = {
    sm: "w-32 h-32",
    md: "w-48 h-48",
    lg: "w-64 h-64 md:w-80 md:h-80"
  };

  const textSizeClasses = {
    sm: "text-4xl",
    md: "text-6xl",
    lg: "text-7xl md:text-8xl"
  };

  const iconSizeClasses = {
    sm: "w-12 h-12",
    md: "w-16 h-16",
    lg: "w-20 h-20 md:w-24 md:h-24"
  };

  // Calculate rocket position (0 to 100 = bottom to top)
  const rocketPosition = displayScore;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Circular Rocket Launch Tracker */}
      <div className="relative flex items-center justify-center">
        {/* Launch Pad / Background Circle */}
        <div className={cn("relative", sizeClasses[size])}>
          {/* Background circle */}
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
            {/* Track */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-muted/20"
            />
            {/* Progress */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="url(#gradient)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 45}`}
              strokeDashoffset={`${2 * Math.PI * 45 * (1 - displayScore / 100)}`}
              className={cn("transition-all duration-300", isAnimating && "animate-pulse")}
            />
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" className={cn("transition-colors", readiness.color)} />
                <stop offset="100%" className={cn("transition-colors", readiness.color)} style={{ opacity: 0.6 }} />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {/* Score Number */}
            <div className={cn(
              "font-black mb-2 transition-all duration-300",
              textSizeClasses[size],
              readiness.color
            )}>
              {Math.round(displayScore)}
            </div>
            <div className="text-sm md:text-base text-muted-foreground font-medium">
              de 100
            </div>
          </div>

          {/* Floating Rocket Icon */}
          <div
            className="absolute left-1/2 -translate-x-1/2 transition-all duration-500 ease-out"
            style={{
              bottom: `${rocketPosition}%`,
              transform: `translate(-50%, 50%) rotate(${displayScore >= 80 ? -15 : 0}deg)`
            }}
          >
            <div className={cn(
              "rounded-full p-3 shadow-lg border-4 border-background",
              `bg-gradient-to-br ${readiness.gradient}`,
              isAnimating && "animate-bounce"
            )}>
              {score >= 80 ? (
                <Sparkles className={cn("text-white", iconSizeClasses[size].replace('w-20 h-20', 'w-8 h-8').replace('md:w-24 md:h-24', 'md:w-10 md:h-10'))} />
              ) : score >= 60 ? (
                <Rocket className={cn("text-white", iconSizeClasses[size].replace('w-20 h-20', 'w-8 h-8').replace('md:w-24 md:h-24', 'md:w-10 md:h-10'))} />
              ) : score >= 40 ? (
                <TrendingUp className={cn("text-white", iconSizeClasses[size].replace('w-20 h-20', 'w-8 h-8').replace('md:w-24 md:h-24', 'md:w-10 md:h-10'))} />
              ) : (
                <AlertTriangle className={cn("text-white", iconSizeClasses[size].replace('w-20 h-20', 'w-8 h-8').replace('md:w-24 md:h-24', 'md:w-10 md:h-10'))} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Readiness Level */}
      <div className="text-center space-y-2">
        <div className={cn(
          "text-2xl md:text-3xl font-bold transition-colors",
          readiness.color
        )}>
          {readiness.level}
        </div>
        <p className="text-sm md:text-base text-muted-foreground max-w-md">
          {readiness.description}
        </p>
        {readiness.riskLevel && (
          <div className="flex items-center justify-center gap-2 mt-3 px-4 py-2 rounded-full bg-destructive/10 border border-destructive/20">
            <AlertTriangle className="w-4 h-4 text-destructive" />
            <span className="text-sm font-semibold text-destructive">
              Risco de Rejeição: {readiness.riskLevel}
            </span>
          </div>
        )}
      </div>

      {/* Launch Stages Indicator */}
      <div className="flex items-center justify-center gap-4 md:gap-6 w-full max-w-xl">
        {[
          { label: "Despreparado", min: 0, max: 39 },
          { label: "Preparando", min: 40, max: 59 },
          { label: "Pronto", min: 60, max: 79 },
          { label: "Pronto para Carreira", min: 80, max: 100 }
        ].map((stage, idx) => {
          const isActive = displayScore >= stage.min && displayScore <= stage.max;
          const isPassed = displayScore > stage.max;

          return (
            <div key={idx} className="flex flex-col items-center gap-1 flex-1">
              <div className={cn(
                "w-3 h-3 rounded-full transition-all duration-300",
                isActive && "w-4 h-4 ring-4 ring-offset-2 ring-offset-background",
                isPassed ? "bg-current ring-current/20" : isActive ? readiness.color : "bg-muted"
              )} />
              <span className={cn(
                "text-xs font-medium transition-colors text-center",
                isActive ? readiness.color : isPassed ? "text-muted-foreground" : "text-muted-foreground/50"
              )}>
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
