"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, TrendingUp, Users, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Testimonial {
  name: string;
  role: string;
  company?: string;
  avatar?: string;
  quote: string;
  beforeScore: number;
  afterScore: number;
  result: string;
}

interface TrustSignalsProps {
  usersCount?: number;
  avgImprovement?: number;
  successRate?: number;
  showTestimonials?: boolean;
  variant?: "compact" | "full";
  className?: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Maria Santos",
    role: "Engenheira de Software",
    company: "Microsoft",
    quote: "Fui de 52 para 88 em minutos. Recebi 3 solicitações de entrevista em uma semana!",
    beforeScore: 52,
    afterScore: 88,
    result: "3 entrevistas em 1 semana"
  },
  {
    name: "João Silva",
    role: "Gerente de Produto",
    company: "Google",
    quote: "As sugestões da IA foram certeiras. Meu currículo agora realmente reflete minhas conquistas.",
    beforeScore: 61,
    afterScore: 92,
    result: "Consegui emprego dos sonhos"
  },
  {
    name: "Ana Costa",
    role: "Cientista de Dados",
    company: "Amazon",
    quote: "Eu estava cético, mas os resultados falam por si. Aumento de 35 pontos!",
    beforeScore: 48,
    afterScore: 83,
    result: "5 retornos de entrevista"
  }
];

export function TrustSignals({
  usersCount = 10243,
  avgImprovement = 32,
  successRate = 94,
  showTestimonials = true,
  variant = "full",
  className
}: TrustSignalsProps) {
  if (variant === "compact") {
    return (
      <div className={cn("flex flex-wrap items-center justify-center gap-6 md:gap-8", className)}>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
            <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <div className="text-2xl font-bold">{usersCount.toLocaleString()}+</div>
            <div className="text-xs text-muted-foreground">Usuários otimizados</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="text-2xl font-bold">+{avgImprovement}</div>
            <div className="text-xs text-muted-foreground">Melhoria média</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <div className="text-2xl font-bold">{successRate}%</div>
            <div className="text-xs text-muted-foreground">Taxa de sucesso</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-8", className)}>
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border bg-gradient-to-br from-blue-50/50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-950/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-3xl font-black text-blue-600 dark:text-blue-400">
                {usersCount.toLocaleString()}+
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Profissionais otimizaram seus currículos
          </p>
        </div>

        <div className="p-6 rounded-xl border bg-gradient-to-br from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/20 dark:to-teal-950/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                +{avgImprovement}
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Aumento médio de pontos após otimização
          </p>
        </div>

        <div className="p-6 rounded-xl border bg-gradient-to-br from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-3xl font-black text-amber-600 dark:text-amber-400">
                {successRate}%
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Usuários veem melhoria mensurável
          </p>
        </div>
      </div>

      {/* Testimonials */}
      {showTestimonials && (
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-center">Histórias de Sucesso</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((testimonial, idx) => (
              <div
                key={idx}
                className="p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start gap-3 mb-4">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={testimonial.avatar} alt={testimonial.name} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {testimonial.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{testimonial.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {testimonial.role}
                    </div>
                    {testimonial.company && (
                      <div className="text-xs text-primary font-medium">
                        {testimonial.company}
                      </div>
                    )}
                  </div>
                </div>

                {/* Quote */}
                <p className="text-sm text-muted-foreground mb-4 italic">
                  "{testimonial.quote}"
                </p>

                {/* Score Improvement */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                      {testimonial.beforeScore}
                    </div>
                    <div className="text-xs text-muted-foreground">Antes</div>
                  </div>
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <div className="text-center">
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                      {testimonial.afterScore}
                    </div>
                    <div className="text-xs text-muted-foreground">Depois</div>
                  </div>
                </div>

                {/* Result Badge */}
                <div className="mt-3 flex justify-center">
                  <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    {testimonial.result}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rating */}
      <div className="flex items-center justify-center gap-3 p-4 rounded-lg bg-muted/30">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} className="w-5 h-5 fill-amber-400 text-amber-400" />
          ))}
        </div>
        <div className="text-sm">
          <span className="font-bold">4.9/5</span>
          <span className="text-muted-foreground"> de {usersCount.toLocaleString()}+ avaliações</span>
        </div>
      </div>
    </div>
  );
}
