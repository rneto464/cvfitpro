import { ReactNode } from "react";
import Link from "next/link";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <h1 className="text-2xl font-bold">CVPro</h1>
          </Link>
          <nav className="flex gap-6">
            <Link href="/pricing" className="text-sm hover:underline">
              Preços
            </Link>
            <Link href="/sign-in" className="text-sm hover:underline">
              Entrar
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © 2026 CVPro. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
