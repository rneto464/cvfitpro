"use client";

import { useState } from "react";
import { Info, ChevronUp, ChevronDown } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { ScoreBreakdownDetail } from "@/lib/utils/score-breakdown";
import { getCategoryName } from "@/lib/utils/score-breakdown";

interface ScoreBreakdownProps {
  category: "keywords" | "experience" | "skills" | "format";
  score: number;
  maxScore: number;
  breakdown: ScoreBreakdownDetail;
}

/**
 * Interactive score breakdown component
 * Mobile: Opens drawer on tap
 * Desktop: Shows tooltip on hover
 * Fully accessible with keyboard navigation
 */
export function ScoreBreakdown({
  category,
  score,
  maxScore,
  breakdown
}: ScoreBreakdownProps) {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const [isOpen, setIsOpen] = useState(false);

  const content = (
    <ScoreBreakdownContent
      score={score}
      maxScore={maxScore}
      breakdown={breakdown}
    />
  );

  // Mobile: Use Sheet (bottom drawer)
  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <button
            className="inline-flex items-center gap-1 text-primary hover:text-primary/80 transition-colors touch-manipulation min-h-[44px] px-2 -mx-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label={`Ver detalhes de pontuação: ${getCategoryName(category)}`}
          >
            <Info className="h-4 w-4" />
            <span className="text-xs font-medium">Detalhes</span>
          </button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="h-[85vh] overflow-y-auto rounded-t-2xl"
        >
          <SheetHeader className="sticky top-0 bg-background pb-4 border-b z-10">
            <SheetTitle className="text-left pr-10">
              {getCategoryName(category)}: {score.toFixed(1)}/{maxScore}
            </SheetTitle>
            <p className="text-sm text-muted-foreground text-left pr-10">
              Como sua pontuação foi calculada
            </p>
          </SheetHeader>
          <div className="mt-6 pb-6">{content}</div>
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: Use Tooltip
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className="inline-flex items-center gap-1 text-primary hover:text-primary/80 transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label={`Ver detalhes de pontuação: ${getCategoryName(category)}`}
          >
            <Info className="h-4 w-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="right"
          className="max-w-md p-4 max-h-[80vh] overflow-y-auto"
          sideOffset={10}
        >
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * Shared content component for both mobile and desktop
 */
function ScoreBreakdownContent({
  score,
  maxScore,
  breakdown
}: Omit<ScoreBreakdownProps, "category">) {
  const percentage = ((score / maxScore) * 100).toFixed(0);

  return (
    <div className="space-y-4">
      {/* Score Summary */}
      <div className="flex items-center justify-between pb-3 border-b">
        <div>
          <p className="text-xs text-muted-foreground mb-1">
            Pontuação total
          </p>
          <div className="text-3xl font-bold tabular-nums">
            {score.toFixed(1)}
            <span className="text-base text-muted-foreground ml-1">
              / {maxScore}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-bold ${getPercentageColor(Number(percentage))}`}>
            {percentage}%
          </div>
          <p className="text-xs text-muted-foreground">do máximo</p>
        </div>
      </div>

      {/* Items Breakdown */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Detalhamento
        </h4>
        {breakdown.items.map((item, index) => (
          <div
            key={index}
            className="flex items-start justify-between gap-3 py-2.5 px-3 rounded-lg border bg-card/50"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium">{item.label}</span>
                {item.color && (
                  <Badge
                    variant={
                      item.color === "green"
                        ? "default"
                        : item.color === "red"
                        ? "destructive"
                        : "secondary"
                    }
                    className={`h-5 text-xs ${
                      item.color === "green"
                        ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                        : item.color === "amber"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : item.color === "blue"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        : ""
                    }`}
                  >
                    {item.color === "green"
                      ? "Ótimo"
                      : item.color === "amber"
                      ? "Bom"
                      : item.color === "blue"
                      ? "Ok"
                      : "Atenção"}
                  </Badge>
                )}
              </div>
              {item.details && (
                <p className="text-xs text-muted-foreground leading-relaxed break-words">
                  {item.details}
                </p>
              )}
            </div>
            <span
              className={`text-sm font-bold shrink-0 tabular-nums ${
                item.points > 0
                  ? "text-green-600 dark:text-green-400"
                  : "text-muted-foreground"
              }`}
            >
              {item.points > 0 ? "+" : ""}{item.points.toFixed(1)}
            </span>
          </div>
        ))}
      </div>

      {/* Bonuses */}
      {breakdown.bonuses && breakdown.bonuses.length > 0 && (
        <div className="pt-3 border-t border-green-200 dark:border-green-900">
          <h5 className="text-xs font-semibold text-green-700 dark:text-green-400 mb-2 flex items-center gap-1.5">
            <ChevronUp className="h-3.5 w-3.5" />
            Bônus
          </h5>
          <div className="space-y-2">
            {breakdown.bonuses.map((bonus, index) => (
              <div
                key={index}
                className="flex justify-between items-start gap-3 text-sm py-2 px-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-green-900 dark:text-green-100">
                    {bonus.label}
                  </p>
                  <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">
                    {bonus.reason}
                  </p>
                </div>
                <span className="text-green-600 dark:text-green-400 font-bold shrink-0 tabular-nums">
                  +{bonus.points.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Penalties */}
      {breakdown.penalties && breakdown.penalties.length > 0 && (
        <div className="pt-3 border-t border-red-200 dark:border-red-900">
          <h5 className="text-xs font-semibold text-red-700 dark:text-red-400 mb-2 flex items-center gap-1.5">
            <ChevronDown className="h-3.5 w-3.5" />
            Penalidades
          </h5>
          <div className="space-y-2">
            {breakdown.penalties.map((penalty, index) => (
              <div
                key={index}
                className="flex justify-between items-start gap-3 text-sm py-2 px-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-red-900 dark:text-red-100">
                    {penalty.label}
                  </p>
                  <p className="text-xs text-red-700 dark:text-red-400 mt-0.5">
                    {penalty.reason}
                  </p>
                </div>
                <span className="text-red-600 dark:text-red-400 font-bold shrink-0 tabular-nums">
                  -{penalty.points.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Summary */}
      <div className="pt-4 border-t">
        <div className="flex justify-between items-center">
          <span className="text-sm font-semibold">Pontuação Final</span>
          <div className="text-right">
            <span className="text-lg font-bold tabular-nums">
              {score.toFixed(1)}/{maxScore}
            </span>
            <p className="text-xs text-muted-foreground">
              {percentage}% de aproveitamento
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Get color based on percentage
 */
function getPercentageColor(percentage: number): string {
  if (percentage >= 80) return "text-green-600 dark:text-green-400";
  if (percentage >= 60) return "text-blue-600 dark:text-blue-400";
  if (percentage >= 40) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}
