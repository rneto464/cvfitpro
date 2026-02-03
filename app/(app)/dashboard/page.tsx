import { currentUser } from "@clerk/nextjs/server";
import { getUserByClerkId } from "@/lib/db/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function DashboardPage() {
  const clerkUser = await currentUser();

  // MODO DESENVOLVIMENTO: Usar dados mock se não estiver autenticado
  const mockUser = {
    credits: 100,
    firstName: "Desenvolvedor",
  };

  const user = clerkUser
    ? await getUserByClerkId(clerkUser.id)
    : null;

  // Se não houver Clerk user, usar dados mock
  const displayName = clerkUser?.firstName || mockUser.firstName;
  const credits = user?.credits ?? mockUser.credits;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">
          Olá, {displayName}!
        </h1>
        <p className="text-muted-foreground">
          Você tem <span className="font-bold">{credits}</span> créditos
          disponíveis
          {!clerkUser && (
            <span className="ml-2 text-xs text-orange-500">
              (Modo de desenvolvimento)
            </span>
          )}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Analisar Currículo</CardTitle>
            <CardDescription>
              Análise gratuita e ilimitada contra vagas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/analyze">Começar Análise</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Otimizar com IA</CardTitle>
            <CardDescription>
              Otimização profissional usando Claude AI
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" disabled={credits === 0}>
              <Link href="/optimize">Otimizar Currículo</Link>
            </Button>
            {credits === 0 && (
              <p className="text-sm text-muted-foreground mt-2 text-center">
                Você precisa de créditos para otimizar.{" "}
                <Link href="/pricing" className="underline">
                  Comprar créditos
                </Link>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
