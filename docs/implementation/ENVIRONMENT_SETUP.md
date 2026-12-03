# Environment Setup

## 1. Prerequisites
- **Node.js 20+ & npm** (not currently installed in the sandbox container)
- **Supabase CLI** (or a hosted Supabase project)

## 2. Configuration Steps
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Populate `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Apply database migrations & development seed:
   ```bash
   supabase db push
   psql "$DATABASE_URL" -f supabase/seed.sql
   ```
5. Provision initial development administrator:
   ```bash
   DEV_ADMIN_EMAIL=admin@example.com DEV_ADMIN_PASSWORD=your-strong-password node scripts/seed-admin.mjs
   ```
