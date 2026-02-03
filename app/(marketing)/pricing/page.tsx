import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CREDIT_PACKAGES } from "@/types/payments";

export default function PricingPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Planos e Preços</h1>
        <p className="text-muted-foreground">
          Escolha o pacote ideal para suas necessidades
        </p>
      </div>

      <div className="grid md:grid-cols-4 gap-8 max-w-6xl mx-auto">
        {CREDIT_PACKAGES.map((pkg) => (
          <Card
            key={pkg.id}
            className={pkg.popular ? "border-primary shadow-lg" : ""}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{pkg.name}</CardTitle>
                {pkg.popular && <Badge>Popular</Badge>}
                {pkg.one_time_only && <Badge variant="secondary">1x</Badge>}
              </div>
              <CardDescription>{pkg.credits} créditos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">R$ {pkg.price_brl}</div>
              <ul className="space-y-2 text-sm">
                {pkg.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start">
                    <span className="mr-2">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button className="w-full" disabled>
                Comprar
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <div className="mt-12 text-center text-sm text-muted-foreground">
        <p>* Análise gratuita e ilimitada não requer créditos</p>
        <p>* Créditos não expiram</p>
      </div>
    </div>
  );
}
