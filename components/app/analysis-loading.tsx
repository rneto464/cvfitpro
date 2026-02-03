"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { FileText, Search, Target, BarChart3, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";

const LOADING_STEPS = [
  {
    icon: FileText,
    label: "Lendo currículo...",
    duration: 1000,
  },
  {
    icon: Search,
    label: "Extraindo palavras-chave...",
    duration: 2000,
  },
  {
    icon: Target,
    label: "Analisando compatibilidade...",
    duration: 2500,
  },
  {
    icon: BarChart3,
    label: "Calculando pontuação...",
    duration: 1500,
  },
  {
    icon: CheckCircle2,
    label: "Análise concluída!",
    duration: 500,
  },
];

export function AnalysisLoading() {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Calculate total duration
    const totalDuration = LOADING_STEPS.reduce((sum, step) => sum + step.duration, 0);

    // Animate progress bar
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + (100 / totalDuration) * 50;
      });
    }, 50);

    // Cycle through steps
    let cumulativeDuration = 0;
    LOADING_STEPS.forEach((step, index) => {
      cumulativeDuration += step.duration;
      setTimeout(() => {
        setCurrentStep(index);
      }, cumulativeDuration);
    });

    return () => clearInterval(progressInterval);
  }, []);

  const CurrentIcon = LOADING_STEPS[currentStep].icon;

  return (
    <div className="space-y-6">
      {/* Loading Animation Card */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardContent className="pt-12 pb-12">
          <div className="max-w-md mx-auto space-y-6">
            {/* Animated Icon */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping" />
                <div className="relative bg-primary text-primary-foreground p-6 rounded-full">
                  <CurrentIcon className="h-8 w-8" />
                </div>
              </div>
            </div>

            {/* Current Step Text */}
            <div className="text-center space-y-2">
              <h3 className="text-xl font-semibold">
                {LOADING_STEPS[currentStep].label}
              </h3>
              <p className="text-sm text-muted-foreground">
                Aguarde enquanto analisamos seu currículo
              </p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Processando...</span>
                <span>{Math.round(progress)}%</span>
              </div>
            </div>

            {/* Step Indicators */}
            <div className="flex justify-center gap-2 pt-4">
              {LOADING_STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div
                    key={index}
                    className={`flex flex-col items-center gap-1 transition-all duration-300 ${
                      index <= currentStep ? "opacity-100" : "opacity-30"
                    }`}
                  >
                    <div
                      className={`p-2 rounded-full border-2 transition-colors ${
                        index < currentStep
                          ? "bg-green-100 border-green-500 text-green-700 dark:bg-green-950 dark:text-green-400"
                          : index === currentStep
                          ? "bg-primary/10 border-primary text-primary animate-pulse"
                          : "bg-muted border-muted-foreground/20 text-muted-foreground"
                      }`}
                    >
                      {index < currentStep ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skeleton Preview */}
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="pt-6">
              <Skeleton className="h-32 w-32 rounded-full mx-auto mb-4" />
              <Skeleton className="h-4 w-32 mx-auto mb-2" />
              <Skeleton className="h-3 w-48 mx-auto" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="pt-6 space-y-2">
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 space-y-2">
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
