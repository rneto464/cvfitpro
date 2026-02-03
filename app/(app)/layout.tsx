import { ReactNode } from "react";
import { UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/dashboard">
              <h1 className="text-2xl font-bold">CVPro</h1>
            </Link>
            <nav className="flex gap-6">
              <Link href="/analyze" className="text-sm hover:underline">
                Analisar
              </Link>
              <Link href="/optimize" className="text-sm hover:underline">
                Otimizar
              </Link>
              <Link href="/pricing" className="text-sm hover:underline">
                Créditos
              </Link>
            </nav>
          </div>
          {user ? (
            <UserButton />
          ) : (
            <Badge variant="secondary">Dev Mode</Badge>
          )}
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
