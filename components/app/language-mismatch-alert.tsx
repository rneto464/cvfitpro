"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Languages, ArrowRight } from "lucide-react";
import Link from "next/link";
import { getLanguageName, type SupportedLanguage } from "@/lib/ai/language-detector";

interface LanguageMismatchAlertProps {
  resumeLanguage: SupportedLanguage;
  jobLanguage: SupportedLanguage;
  score?: number; // Optional for backwards compatibility
}

export function LanguageMismatchAlert({
  resumeLanguage,
  jobLanguage,
}: LanguageMismatchAlertProps) {
  const resumeName = getLanguageName(resumeLanguage);
  const jobName = getLanguageName(jobLanguage);

  return (
    <Alert className="border-yellow-600 bg-yellow-50 dark:bg-yellow-950/20">
      <Languages className="h-5 w-5 text-yellow-600" />
      <AlertTitle className="text-yellow-900 dark:text-yellow-500 font-semibold">
        Incompatibilidade de Idioma Detectada
      </AlertTitle>
      <AlertDescription className="space-y-3">
        <p className="text-yellow-800 dark:text-yellow-400">
          Seu currículo está em <strong>{resumeName}</strong>, mas a vaga está
          em <strong>{jobName}</strong>. Isso está limitando sua pontuação a{" "}
          <strong>no máximo 20 pontos</strong>.
        </p>

        <div className="bg-yellow-100 dark:bg-yellow-900/30 p-3 rounded-md">
          <p className="text-sm text-yellow-900 dark:text-yellow-300">
            <strong>Por que isso é importante?</strong>
          </p>
          <p className="text-sm text-yellow-800 dark:text-yellow-400 mt-1">
            Sistemas ATS priorizam currículos no mesmo idioma da vaga. Mesmo
            com excelentes qualificações, a diferença de idioma reduz
            drasticamente suas chances.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          <Button asChild variant="default" className="gap-2">
            <Link href="/optimize">
              Otimizar e Traduzir com IA
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/pricing">Ver Planos</Link>
          </Button>
        </div>

        <p className="text-xs text-yellow-700 dark:text-yellow-500">
          Nossa ferramenta de otimização com IA pode traduzir e adaptar seu
          currículo profissionalmente, aumentando significativamente sua
          pontuação ATS.
        </p>
      </AlertDescription>
    </Alert>
  );
}
