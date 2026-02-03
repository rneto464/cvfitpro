import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OptimizeForJobPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Otimizar para Vaga</h1>

      <Card>
        <CardHeader>
          <CardTitle>Otimização para Vaga Específica</CardTitle>
          <CardDescription>
            Upload currículo, cole descrição da vaga e opcionalmente gere cover
            letter
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Funcionalidade será implementada na Fase 5: Optimization (Paid
            Feature)
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
