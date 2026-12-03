# System Architecture

> **Basis of Design:** `docs/product/*` files were not present in the workspace; this architecture is derived strictly from the confirmed project specification and business rules (1–15). Unresolved product decisions are explicitly flagged as **Pending Decisions** with architectural options rather than invented requirements.

---

## 1. High-Level Overview

The **Celebrity Voting & Awards Platform** is a full-stack web application built on **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **shadcn/ui**, and **Supabase** (PostgreSQL, Auth, Storage), deployed to **Vercel**.

The system enforces a strict **two-interface boundary**:

1. **Public Voting Portal (`/`)**: Registration/login, browsing voting events/categories/celebrities, linking a verified Voter ID, casting votes, viewing active vendor contacts when lacking a valid Voter ID, and viewing published results after voting closes.
2. **Admin Portal (`/admin`)**: Full platform management — events, categories, celebrities, nominations, vendors, Voter ID batch generation & assignment, offline payment recording & verification, platform settings (including Voter ID price), results publication, reports, and audit logs.

There is **no vendor portal**, **no vendor authentication**, **no direct public Voter ID checkout**, and **no automatic activation of unverified offline payments**.

---

## 2. Overall Application Architecture

```mermaid
flowchart LR
  subgraph Client["Browser (Responsive UI)"]
    PublicUI["Public Voting Portal (/)"]
    AdminUI["Admin Portal (/admin)"]
  end

  subgraph Vercel["Vercel / Next.js (App Router)"]
    MW["Auth & RBAC Middleware"]
    RSC["Server Components"]
    API["Next.js Server APIs (/api/*)"]
  end

  subgraph Supabase["Supabase Platform"]
    Auth["Supabase Auth (JWT / Sessions)"]
    PG["Supabase PostgreSQL (Tables, Constraints, RPC, RLS)"]
    Storage["Supabase Storage (Celebrity/Nominee Media)"]
  end

  PublicUI --> MW
  AdminUI --> MW
  MW --> RSC
  MW --> API
  RSC --> Auth
  RSC --> PG
  API --> Auth
  API --> PG
  API --> Storage
  PublicUI -.->|"Read Public Media"| Storage
```

---

## 3. Layer Responsibilities

### 3.1 Frontend Layer (React / Next.js Client & Server Components, Tailwind CSS, `shadcn/ui`)
- **Responsive UI rendering:** Mobile-first layouts for Public Voting Portal and Admin Portal.
- **UX state & optimistic feedback:** Form state, client-side Zod pre-validation for immediate feedback, and modal/popup rendering (e.g., active vendor contact popup when an unlinked/unverified user attempts to vote).
- **Zero trust in client state:** Never computes or enforces authoritative eligibility, vote counts, payment verification, or role checks on the client.

### 3.2 Backend Layer (Next.js Server Components, Middleware, `/api/*` Route Handlers)
- **Authentication & Session Verification:** Validates Supabase Auth session cookies on every protected request via `@supabase/ssr`.
- **Server-Side Authorization (RBAC):** Verifies `admin_profiles` / user role from the database before executing any `/admin` or `/api/admin/*` operation.
- **Input Validation & Orchestration:** Validates all payloads with `zod`, coordinates Supabase Storage uploads, calls atomic PostgreSQL RPCs (e.g., `cast_vote`, `verify_offline_payment`, `link_voter_id`), and writes structured `audit_logs`.
- **Rate Limiting & Abuse Protection:** Enforces per-IP and per-user rate limits on auth, Voter ID linking, and vote submission endpoints.

### 3.3 Database Layer (Supabase PostgreSQL)
- **Source of Truth & Invariant Enforcement:**
  - `UNIQUE` constraints (1 Voter ID per user account; 1 vote per category per Voter ID/user).
  - `CHECK` constraints (positive prices/amounts, valid state combinations, results cannot be published while voting is open).
  - `BEFORE INSERT/UPDATE/DELETE` triggers (immutability of `votes` and `audit_logs`, state-transition validation).
  - Atomic `SECURITY DEFINER` RPCs with row-level locking (`SELECT ... FOR UPDATE`) to prevent race conditions.
  - Row-Level Security (RLS) as defense-in-depth.

### 3.4 Storage Layer (Supabase Storage)
- Stores celebrity/nominee portrait images in a dedicated `nominees` bucket.
- Public read access for active nominee images; write/update/delete restricted strictly to verified administrators via server-side APIs or admin RLS policies.

---

## 4. End-to-End Data Flow

1. **Voter Onboarding & Offline Purchase:**
   - User registers on Public Voting Portal -> Supabase Auth creates `auth.users` -> DB trigger creates `users` profile.
   - User attempts to vote without a valid Voter ID -> Backend returns `VOTER_ID_REQUIRED` -> UI displays popup with active vendor contacts (`name`, `phone`, `whatsapp`).
   - User pays an authorized vendor offline -> Admin records & verifies payment in Admin Portal -> DB transaction marks payment `verified`, activates Voter ID, and logs to `audit_logs`.
2. **Voter ID Linking & Voting:**
   - User enters Voter ID code -> Server validates & calls atomic `link_voter_id` RPC -> Binds `voter_ids.assigned_user_id` (1:1).
   - User casts vote -> Server calls atomic `cast_vote` RPC -> Verifies session, active/verified Voter ID, event/category window, nominee eligibility, and uniqueness -> Inserts immutable `votes` row.
3. **Results Publication:**
   - Voting closes (`voting_events.status = 'closed'` or `platform_settings`) -> Admin explicitly publishes results -> Public Results endpoint/RPC returns aggregated vote counts.

---

## 5. Pending Decisions & Architectural Options

| ID | Topic | Pending Question | Architectural Options |
| :--- | :--- | :--- | :--- |
| **PD-01** | **Multi-Event Support** | Does a single Voter ID grant voting rights across all future events, or is it scoped to one `voting_event_id`? | **Option A (Recommended):** Scope `categories`, `nominations`, `voter_ids`, and `votes` to `voting_events` with a default active event, allowing clean multi-event expansion.<br>**Option B:** Global single-event model without `voting_event_id` foreign keys. |
| **PD-02** | **Voter ID Expiration** | Do Voter IDs expire after an event closes or after a fixed duration? | **Option A (Recommended):** Optional `expires_at TIMESTAMPTZ NULL` on `voter_ids` plus event-scoped validity.<br>**Option B:** Non-expiring until revoked or event closes. |
| **PD-03** | **Voter ID Code Format & Delivery** | What code format (e.g., `VOTE-XXXX-XXXX`) and length are expected for offline distribution? | **Option A (Recommended):** 12-char Crockford Base32 (`XXXX-XXXX-XXXX`) generated via `crypto.randomBytes`, stored as SHA-256 hash + masked/prefix display or encrypted/hashed lookup.<br>**Option B:** Plaintext unique random alphanumeric code stored in `voter_ids.code` (simpler for admin re-lookup). |
| **PD-04** | **Rate Limiting Backend** | Should rate limiting use Vercel KV / Upstash Redis or PostgreSQL/in-memory? | **Option A (Recommended):** Upstash Redis via `@upstash/ratelimit` for distributed serverless edge/API enforcement.<br>**Option B:** PostgreSQL sliding-window table (zero extra infra, slightly higher DB load). |
