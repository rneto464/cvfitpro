# CVPro - SaaS de Otimização de Currículos com IA

Sistema completo de análise e otimização de currículos usando Claude AI e detecção ATS.

## 🚀 Stack Técnica

- **Framework**: Next.js 14 App Router + TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui
- **Auth**: Clerk (Google OAuth)
- **Database**: Supabase (PostgreSQL + Storage)
- **Payments**: Abacatepay (a implementar)
- **AI**: Claude 3.5 Sonnet (a implementar)

## 📋 Status de Implementação

### ✅ Fase 1: Foundation (CONCLUÍDA)
- [x] Setup Next.js 14 + TypeScript strict mode
- [x] Configuração Tailwind CSS + shadcn/ui (16 componentes)
- [x] Autenticação com Clerk
- [x] Sincronização Clerk ↔ Supabase via webhook
- [x] Database Supabase com schema completo
- [x] Storage configurado para PDFs
- [x] Estrutura de pastas e tipos TypeScript
- [x] Rotas e páginas (marketing + app)
- [x] Health checks e debug endpoints

### 🔄 Próximas Fases

**Fase 2: Analysis** → Parser PDF/DOCX, detecção idioma, análise ATS
**Fase 3: Optimization** → Integração Claude AI, gerador LaTeX/PDF
**Fase 4: Payments** → Abacatepay, checkout, webhooks
**Fase 5: Polish & Deploy** → SEO, Analytics, Vercel

## 🛠️ Configuração

### 1. Instale dependências
```bash
npm install
```

### 2. Configure variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha:

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://...supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Anthropic (futuro)
ANTHROPIC_API_KEY=sk-ant-...

# Abacatepay (futuro)
ABACATEPAY_API_KEY=...
ABACATEPAY_WEBHOOK_SECRET=...
```

### 3. Execute schema SQL no Supabase

- Supabase Dashboard → SQL Editor → New Query
- Cole conteúdo de `supabase/schema.sql`
- Execute

### 4. Configure Storage no Supabase

- Storage → Create bucket
- Nome: `resumes`, Public: No, Max: 10MB
- MIME types: PDF, DOC, DOCX

### 5. Configure webhook do Clerk

- Clerk Dashboard → Webhooks → Add endpoint
- URL: `https://seu-dominio.com/api/webhooks/clerk`
- Events: `user.created`, `user.updated`, `user.deleted`
- Copie Signing Secret para `.env.local`

### 6. Inicie servidor
```bash
npm run dev
```

Acesse: http://localhost:3000

## 📁 Estrutura

```
app/
├── (marketing)/    # Landing, pricing
├── (app)/          # Dashboard, analyze, optimize
└── api/            # Webhooks, health, debug

components/ui/      # shadcn/ui
lib/db/             # Supabase queries
types/              # TypeScript types
supabase/           # SQL schema
```

## 🧪 Scripts

```bash
npm run dev          # Desenvolvimento
npm run build        # Build produção
npm run type-check   # Verificar tipos
```

## 🔍 Endpoints

- `GET /api/health` - Status do sistema
- `GET /api/debug` - Debug (dev only)
- `POST /api/webhooks/clerk` - Sync Clerk → Supabase

## 🗄️ Banco de Dados

4 tabelas principais:
- **users** - Sincronizado do Clerk
- **analyses** - Análises gratuitas
- **optimizations** - Otimizações pagas
- **credit_transactions** - Histórico de créditos

Veja `supabase/schema.sql` para detalhes.

## 🎨 Componentes

16 componentes shadcn/ui:
button, card, input, label, textarea, select, dialog, dropdown-menu, separator, badge, toast, alert, progress, skeleton, tabs, avatar

## 📝 Próximos Passos

1. **Fase 2**: Análise ATS gratuita
2. **Fase 3**: Otimização com Claude AI
3. **Fase 4**: Sistema de pagamentos
4. **Fase 5**: Deploy e polish

## 📄 Licença

Projeto privado - Todos os direitos reservados
