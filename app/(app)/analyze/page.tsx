"use client";

import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CVUploader } from "@/components/app/cv-uploader";
import { JobDescriptionInput } from "@/components/app/job-description-input";
import { LanguageMismatchAlert } from "@/components/app/language-mismatch-alert";
import { AnalysisResultV2 } from "@/components/app/analysis-result-v2";
import { AnalysisLoading } from "@/components/app/analysis-loading";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { AnalysisResult as AnalysisResultType } from "@/lib/ats/analyzer";

export default function AnalyzePage() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResultType | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const canAnalyze = file !== null && jobDescription.trim().length >= 50;

  const handleAnalyze = async () => {
    if (!file || !canAnalyze) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("jobDescription", jobDescription);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao analisar currículo");
      }

      setResult(data.data);

      // Scroll to results after a short delay
      setTimeout(() => {
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Analisar Currículo</h1>
        <p className="text-muted-foreground">
          Análise gratuita e ilimitada de compatibilidade ATS
        </p>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Análise Gratuita ATS</CardTitle>
          <CardDescription>
            Faça upload do seu currículo e cole a descrição da vaga para receber
            uma análise detalhada de compatibilidade
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* File Upload */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              1. Upload do Currículo
              <span className="text-destructive ml-1">*</span>
            </label>
            <CVUploader onFileSelect={setFile} disabled={loading} />
          </div>

          {/* Job Description */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              2. Descrição da Vaga
            </label>
            <JobDescriptionInput
              value={jobDescription}
              onChange={setJobDescription}
              disabled={loading}
            />
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Analyze Button */}
          <Button
            onClick={handleAnalyze}
            disabled={!canAnalyze || loading}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analisando...
              </>
            ) : (
              "Analisar Currículo"
            )}
          </Button>

          {!canAnalyze && file && (
            <p className="text-sm text-muted-foreground text-center">
              {!file
                ? "Faça upload do currículo para continuar"
                : "A descrição da vaga precisa ter pelo menos 50 caracteres"}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <div ref={resultRef} className="border-t pt-8">
          <AnalysisLoading />
        </div>
      )}

      {/* Results Section */}
      {result && !loading && (
        <div ref={resultRef} className="space-y-6">
          <div className="border-t pt-8">
            <h2 className="text-2xl font-bold mb-6">Resultado da Análise</h2>

            {/* Language Mismatch Alert */}
            {!result.languages_match && (
              <div className="mb-6">
                <LanguageMismatchAlert
                  resumeLanguage={result.resume_language as "pt" | "en" | "es" | "unknown"}
                  jobLanguage={result.job_language as "pt" | "en" | "es" | "unknown"}
                  score={result.score}
                />
              </div>
            )}

            {/* Analysis Result */}
            <AnalysisResultV2 result={result} file={file} jobDescription={jobDescription} />
          </div>
        </div>
      )}
    </div>
  );
}
