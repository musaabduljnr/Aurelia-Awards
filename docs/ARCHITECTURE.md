# Architecture & Design Decisions

## 1. System Overview

The **Celebrity Voting & Awards Platform** is built with Next.js (App Router, TypeScript), Tailwind CSS, `shadcn/ui`, and Supabase (PostgreSQL, Auth, Storage), deployed to Vercel.

The application exposes **exactly two interfaces**:

1. **Public Voting Portal (`/`)**: Allows users to register/sign in, browse award categories and nominees, link a verified Voter ID, cast votes, and view published results once voting has closed and the administrator has published them.
2. **Admin Portal (`/admin`)**: Allows administrators to manage platform settings (including Voter ID price), categories, nominees, vendors, Voter ID batch generation, offline payment verification, results publication, and audit logs.

> **Constraint:** There is **no** vendor portal, **no** vendor authentication, **no** direct public Voter ID checkout, and **no** automatic activation of unverified offline payments.

---

## 2. Architectural Decision Records (ADRs)

### ADR-001: Two-Role Authentication & Contact-Only Vendors
- **Authenticated roles (`profiles.role`):** `admin` and `voter` only, backed by Supabase Auth (`auth.users`).
- **Vendors (`vendors`):** Stored as contact records (name, phone, WhatsApp, active/suspended status) managed exclusively by administrators. Vendors never authenticate or access any portal.

### ADR-002: Database-Level Enforcement of Critical Business Rules
All critical business rules are enforced in **both** Next.js server-side APIs and PostgreSQL constraints/triggers:
- **One Voter ID per user account:** `voter_ids.assigned_user_id` has a `UNIQUE` partial index (`WHERE assigned_user_id IS NOT NULL`), guaranteeing a Voter ID belongs to at most one user and a user cannot link multiple Voter IDs (enforced via `UNIQUE (assigned_user_id)`).
- **One vote per category per user:** `votes` enforces `UNIQUE (user_id, category_id)`.
- **Verified & activated Voter IDs only:** Voting requires a Voter ID where `is_verified = true` and `is_active = true`, linked to the authenticated voter, and verified server-side + via database trigger/function before inserting into `votes`.
- **Immutable voting & audit records:** Database triggers block `UPDATE` and `DELETE` on `votes` and `audit_logs` to protect against unauthorized modification.

### ADR-003: Offline Payment & Voter ID Activation Workflow
1. Administrator configures the Voter ID price in `platform_settings` (initial default: `$75.00 USD` / `7500` cents).
2. Administrator generates a batch of Voter IDs assigned to a specific vendor (`voter_ids.vendor_id`). Newly generated IDs start with `is_verified = false`, `is_active = false`.
3. A user obtains a Voter ID from an active vendor offline. Users without a valid Voter ID who attempt to vote are shown a popup with active vendor contact information (phone and WhatsApp).
4. Administrator records and verifies the offline payment in `offline_payments` (`verified_by`, `verified_at`), which activates the corresponding Voter ID (`is_verified = true`, `is_active = true`).
5. Every administrative and financial action writes an immutable entry to `audit_logs`.

### ADR-004: Results Publication Gate
Public voting results are strictly withheld until **both** conditions in `platform_settings` are met:
- `voting_open = false` (voting has closed)
- `results_published = true` (administrator has explicitly published results)

This is enforced on the server and in database read policies/views so vote tallies cannot be queried prematurely by unauthenticated or voter clients.

### ADR-005: Secrets & Server-Side Authorization
- Public keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) are used for standard SSR/client auth.
- `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only and never exposed to client bundles.
- All Admin Portal mutations and queries verify `profiles.role = 'admin'` on the server before executing.
