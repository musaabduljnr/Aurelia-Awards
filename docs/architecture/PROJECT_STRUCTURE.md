# Project Structure

This Next.js (App Router, TypeScript) project structure separates the **Public Voting Portal**, **Admin Portal**, shared UI components, domain features, server-side services, database utilities, validation schemas, auth helpers, types, and tests.

```text
voting_system/
├── docs/
│   ├── ARCHITECTURE.md
│   └── architecture/
│       ├── SYSTEM_ARCHITECTURE.md
│       ├── DATABASE_SCHEMA.md
│       ├── DATABASE_RELATIONSHIPS.md
│       ├── API_SPECIFICATION.md
│       ├── AUTH_AND_SECURITY.md
│       ├── VOTER_ID_ARCHITECTURE.md
│       ├── VOTING_ENGINE.md
│       ├── PROJECT_STRUCTURE.md
│       └── DEPLOYMENT_ARCHITECTURE.md
├── supabase/
│   ├── config.toml
│   └── migrations/
│       ├── 20261203000001_initial_schema.sql
│       └── 20261203000002_rls_and_storage.sql
├── src/
│   ├── middleware.ts                     # Session refresh & /admin route guard
│   ├── app/
│   │   ├── layout.tsx                    # Root layout & global styles
│   │   ├── globals.css
│   │   ├── (public)/                     # Public Voting Portal (no vendor portal)
│   │   │   ├── page.tsx                  # Nominees & voting home
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── link-voter-id/page.tsx
│   │   │   └── results/page.tsx
│   │   ├── admin/                        # Admin Portal
│   │   │   ├── layout.tsx                # Admin shell + server-side requireAdmin()
│   │   │   ├── page.tsx                  # Live fundraising & voting overview
│   │   │   ├── events/page.tsx
│   │   │   ├── categories/page.tsx
│   │   │   ├── celebrities/page.tsx
│   │   │   ├── vendors/page.tsx
│   │   │   ├── voter-ids/page.tsx
│   │   │   ├── payments/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   └── audit-logs/page.tsx
│   │   └── api/                          # Next.js Server-Side APIs
│   │       ├── auth/
│   │       ├── categories/
│   │       ├── celebrities/
│   │       ├── nominations/
│   │       ├── vendors/
│   │       ├── voter-id/
│   │       ├── votes/
│   │       ├── results/
│   │       ├── settings/
│   │       └── admin/                    # Admin-only endpoints (RBAC guarded)
│   ├── components/
│   │   ├── ui/                           # shadcn/ui primitives
│   │   ├── layout/                       # Public navbar, Admin sidebar
│   │   └── shared/                       # Empty states, error boundaries, status badges
│   ├── features/                         # Domain-grouped UI + client hooks
│   │   ├── voting/                       # Nominee cards, Vote button, VendorContactModal
│   │   ├── voter-id/                     # Voter ID linking form & status banner
│   │   ├── results/                      # Published results charts/tables
│   │   └── admin/                        # Admin tables, batch generator, payment verifier
│   ├── server/
│   │   ├── services/                     # Business logic (voting, payments, voter-ids, audit)
│   │   ├── auth/                         # requireUser(), requireAdmin(), session helpers
│   │   └── db/                           # Supabase server & service-role clients
│   ├── lib/
│   │   ├── utils.ts                      # cn() and formatting helpers
│   │   ├── crypto.ts                     # Server-side Voter ID code generation & SHA-256
│   │   └── rate-limit.ts                 # Rate limiter wrapper
│   ├── validations/                      # Zod schemas shared by APIs & forms
│   │   ├── auth.schema.ts
│   │   ├── vendor.schema.ts
│   │   ├── voter-id.schema.ts
│   │   ├── payment.schema.ts
│   │   ├── vote.schema.ts
│   │   └── catalog.schema.ts
│   └── types/                            # TypeScript interfaces & generated Supabase DB types
│       ├── database.types.ts
│       └── domain.types.ts
├── tests/
│   ├── unit/                             # Validation, crypto, business rule unit tests
│   ├── integration/                      # API route & RBAC integration tests
│   └── db/                               # PostgreSQL constraint & RPC tests
├── .env.example
├── components.json
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```
