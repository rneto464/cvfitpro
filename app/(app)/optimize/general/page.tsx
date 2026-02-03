import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OptimizeGeneralPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Otimização Geral</h1>

      <Card>
        <CardHeader>
          <CardTitle>Otimização Geral + Multi-idioma</CardTitle>
          <CardDescription>
            Upload currículo e escolha idiomas para exportação
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Funcionalidade será implementada na Fase 6: Optimization (Paid
            Feature)
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
