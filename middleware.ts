import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Lista de rotas públicas (usado quando autenticação estiver ativa)
const isPublicRoute = createRouteMatcher([
  "/",
  "/pricing",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/webhooks/clerk",
  "/api/webhooks/abacatepay",
]);

export default clerkMiddleware(async () => {
  // TEMPORÁRIO: Autenticação desabilitada para desenvolvimento
  // Descomente as linhas abaixo quando quiser reativar autenticação:
  //
  // if (!isPublicRoute(request)) {
  //   await auth.protect();
  // }
});

// Para evitar warning do TypeScript
void isPublicRoute;

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
