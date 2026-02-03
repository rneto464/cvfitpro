import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function OptimizePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Otimizar Currículo</h1>

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Para Vaga Específica</CardTitle>
            <CardDescription>
              Otimize seu currículo para uma vaga em particular
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Upload seu currículo e descrição da vaga. Opção de incluir cover
              letter personalizada.
            </p>
            <p className="text-sm font-medium mb-4">Custo: 3-5 créditos</p>
            <Button asChild className="w-full">
              <Link href="/optimize/for-job">Começar</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Otimização Geral</CardTitle>
            <CardDescription>
              Melhore seu currículo para o mercado em geral
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Upload seu currículo e escolha idiomas para exportação. Adaptação
              cultural para cada mercado.
            </p>
            <p className="text-sm font-medium mb-4">Custo: 3+ créditos</p>
            <Button asChild className="w-full">
              <Link href="/optimize/general">Começar</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
