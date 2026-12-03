# Deployment Architecture

## 1. Hosting & Infrastructure Stack

| Component | Platform / Service | Purpose |
| :--- | :--- | :--- |
| **Frontend & Server APIs** | **Vercel** (Next.js App Router) | Global CDN for static assets, Serverless/Node.js runtime for SSR and `/api/*` handlers |
| **Database & Auth** | **Supabase** (Managed PostgreSQL 15+ & GoTrue Auth) | Primary relational datastore, RLS, atomic RPCs, JWT/session management |
| **Media Storage** | **Supabase Storage** | Celebrity/nominee images (`nominees` bucket) served via CDN |
| **DNS / TLS** | **Vercel Edge Network** | Automatic HTTPS/TLS termination and custom domain routing |

---

## 2. Environments

| Environment | Purpose | Supabase Project | Vercel Branch |
| :--- | :--- | :--- | :--- |
| **Local Development** | Feature dev & migration testing | Local Supabase CLI (`supabase start`) or dev project | `localhost:3000` |
| **Staging / Preview** | PR verification & QA | Dedicated Staging Supabase project | Vercel Preview Deployments |
| **Production** | Live Public & Admin Portals | Production Supabase project (with PITR backups) | `main` branch |

---

## 3. Environment Variables & Secret Management

All secrets are stored in Vercel Environment Variables (never committed to Git):

| Variable | Scope | Exposure | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Client + Server | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Client + Server | Supabase anonymous key (governed by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | **Server-only** | Bypasses RLS for trusted server-side admin/atomic operations |
| `NEXT_PUBLIC_APP_URL` | Public | Client + Server | Canonical base URL for auth redirects |

---

## 4. CI/CD & Migration Pipeline

1. **Pull Request:**
   - Run `npm run typecheck`, `npm run lint`, unit/integration tests, and `npm run build`.
   - Vercel creates an isolated Preview Deployment.
2. **Database Migrations:**
   - All schema changes are authored as timestamped SQL files in `supabase/migrations/`.
   - Migrations are applied to Staging first, verified, and then applied to Production (`supabase db push`) **before** promoting the production application build.
3. **Production Deployment:**
   - Merge to `main` triggers Vercel Production build and atomic deployment rollout.

---

## 5. Observability, Backups & Disaster Recovery

- **Application Logs:** Vercel Runtime Logs capture API errors, latency, and rate-limit events (never logging raw Voter IDs, passwords, or service keys).
- **Database Audit Trail:** `audit_logs` records all administrative, financial, and lifecycle events inside PostgreSQL.
- **Database Backups:**
  - Supabase automated daily backups + Point-in-Time Recovery (PITR) enabled for Production.
  - Pre-migration logical backup (`pg_dump`) recommended before destructive or major schema changes.
- **Recovery Objectives:**
  - `votes` and `audit_logs` are append-only; accidental deletion is prevented at the DB trigger level.
