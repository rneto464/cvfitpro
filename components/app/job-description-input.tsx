"use client";

import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface JobDescriptionInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const MIN_CHARACTERS = 50;

export function JobDescriptionInput({
  value,
  onChange,
  disabled,
}: JobDescriptionInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [value]);

  const characterCount = value.length;
  const isValid = characterCount >= MIN_CHARACTERS;
  const remaining = MIN_CHARACTERS - characterCount;

  return (
    <div className="space-y-2">
      <Label htmlFor="job-description">
        Descrição da Vaga
        <span className="text-destructive ml-1">*</span>
      </Label>

      <Textarea
        ref={textareaRef}
        id="job-description"
        placeholder="Cole aqui a descrição completa da vaga...&#10;&#10;Incluindo requisitos, responsabilidades, habilidades necessárias, etc."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        disabled={disabled}
        className="min-h-[200px] resize-none"
        style={{ overflow: "hidden" }}
      />

      <div className="flex items-center justify-between text-sm">
        <div
          className={`transition-colors ${
            !isValid && characterCount > 0
              ? "text-orange-600 dark:text-orange-500"
              : isValid
                ? "text-green-600 dark:text-green-500"
                : "text-muted-foreground"
          }`}
        >
          {characterCount === 0 ? (
            <span>Mínimo {MIN_CHARACTERS} caracteres</span>
          ) : !isValid ? (
            <span>Faltam {remaining} caracteres</span>
          ) : (
            <span className="flex items-center gap-1">
              <span className="text-green-600 dark:text-green-500">✓</span>
              Tamanho adequado
            </span>
          )}
        </div>

        <div className="text-muted-foreground">
          {characterCount.toLocaleString()} caracteres
        </div>
      </div>

      {isFocused && !isValid && characterCount > 0 && (
        <p className="text-xs text-muted-foreground">
          Quanto mais detalhada a descrição, melhor será a análise.
        </p>
      )}
    </div>
  );
}
