import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-16">
      {/* Hero Section */}
      <div className="text-center space-y-6 mb-16">
        <h1 className="text-5xl font-bold tracking-tight">
          Otimize seu Currículo com IA
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Análise gratuita e ilimitada. Otimização profissional com Claude AI.
          Passe nos sistemas ATS e consiga mais entrevistas.
        </p>
        <div className="flex gap-4 justify-center">
          <Button asChild size="lg">
            <Link href="/analyze">Analisar Grátis</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/pricing">Ver Preços</Link>
          </Button>
        </div>
      </div>

      {/* Features Section */}
      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Análise Gratuita</CardTitle>
            <CardDescription>Ilimitada e sem login</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Receba uma análise completa do seu currículo contra qualquer vaga.
              Score ATS, keywords, e sugestões de melhoria.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Otimização com IA</CardTitle>
            <CardDescription>Powered by Claude AI</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Gere versões otimizadas do seu currículo para vagas específicas ou
              para o mercado em geral.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Multi-idioma</CardTitle>
            <CardDescription>Adaptação cultural</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Exporte seu currículo em múltiplos idiomas com adaptação cultural
              para cada mercado.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
