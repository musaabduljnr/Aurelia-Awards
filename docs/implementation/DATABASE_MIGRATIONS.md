# Database Migrations & Seeding

## Version-Controlled Migrations

1. [20261203000001_initial_schema.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/migrations/20261203000001_initial_schema.sql)
   - Creates all 14 relational tables matching Phase 02 (`users`, `admin_profiles`, `platform_settings`, `voting_events`, `categories`, `celebrities`, `nominations`, `vendors`, `voter_id_batches`, `voter_ids`, `voter_id_assignments`, `payments`, `votes`, `audit_logs`).
   - Enforces `UNIQUE`, `CHECK`, `FOREIGN KEY`, and `updated_at` triggers, plus immutability triggers on `votes` and `audit_logs`.
   - Seeds `platform_settings` (`id = 1`, `voter_id_price_cents = 7500`, `currency = 'USD'`).

2. [20261203000002_rls_and_storage.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/migrations/20261203000002_rls_and_storage.sql)
   - Enables Row-Level Security on all 14 tables.
   - Defines `public.is_admin()`, `public.get_published_results(p_event_id)`, and `nominees` storage bucket policies.

## Development Seed Strategy

- [seed.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/seed.sql): Inserts clearly labeled test event, categories, celebrities, nominations, and active vendor contacts. Contains **no** fake payments and **no** fake votes.
- [seed-admin.mjs](file:///home/musa-a-abu/Desktop/voting_system/scripts/seed-admin.mjs): Development-only script reading `DEV_ADMIN_EMAIL` and `DEV_ADMIN_PASSWORD` from environment variables to provision an initial administrator.
