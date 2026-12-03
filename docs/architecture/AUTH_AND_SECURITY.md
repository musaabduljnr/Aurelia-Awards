# Authentication & Security Architecture

## 1. Authentication & Authorization Flow

```mermaid
flowchart TD
  Req["Incoming Request (/ or /admin or /api/*)"] --> Session["Verify Supabase Auth Cookie (@supabase/ssr)"]
  Session -->|"Invalid / Missing"| PublicCheck{"Public Route?"}
  PublicCheck -->|"Yes (/, /results, /api/public/*)"| AllowPublic["Serve Public Data (RLS-filtered)"]
  PublicCheck -->|"No"| Reject401["401 Unauthorized / Redirect to /login"]

  Session -->|"Valid JWT -> user.id"| LoadUser["Query public.users & admin_profiles on Server"]
  LoadUser -->|"is_suspended = TRUE"| Reject403["403 Forbidden (Account Suspended)"]
  LoadUser --> RouteCheck{"Target is /admin or /api/admin/*?"}

  RouteCheck -->|"No (Voter Action)"| AllowVoter["Execute Voter Action (DB Ownership + RLS)"]
  RouteCheck -->|"Yes"| AdminCheck{"users.role = 'admin' AND admin_profiles.is_active = TRUE?"}
  AdminCheck -->|"No"| RejectAdmin403["403 Forbidden"]
  AdminCheck -->|"Yes"| AllowAdmin["Execute Admin Action + Write audit_logs"]
```

---

## 2. Role & Session Model

- **Supabase Auth (`@supabase/ssr`):** HTTP-only, `Secure`, `SameSite=Lax` session cookies refreshed in Next.js `middleware.ts`.
- **Voter Registration:** Self-registration via Public Portal creates `auth.users` -> DB trigger creates `public.users` with `role = 'voter'` (hardcoded in trigger; client metadata cannot set `role = 'admin'`).
- **Admin Role Assignment:**
  - Admins are promoted **only** by an existing super-admin (or initial database seed) updating `users.role = 'admin'` and inserting an active row in `admin_profiles`.
  - Server-side `requireAdmin()` helper checks **both** `users.role = 'admin'`, `users.is_suspended = FALSE`, and `admin_profiles.is_active = TRUE`.
- **Vendors:** Never have `auth.users` or `public.users` accounts; managed purely as contact rows in `vendors`.

---

## 3. Row-Level Security (RLS) Summary

| Table | Public / Anon | Authenticated Voter | Administrator |
| :--- | :--- | :--- | :--- |
| `users` | None | Read/update own non-role fields | Read all; update suspension |
| `admin_profiles` | None | None | Read/manage (super-admin) |
| `platform_settings` | Read | Read | Read / Update |
| `voting_events` | Read (`open` / `closed`) | Read (`open` / `closed`) | Full CRUD |
| `categories`, `celebrities`, `nominations` | Read (`is_active = TRUE`) | Read (`is_active = TRUE`) | Full CRUD |
| `vendors` | Read (`is_active = TRUE`) | Read (`is_active = TRUE`) | Full CRUD |
| `voter_ids` | None | Read own (`assigned_user_id = auth.uid()`) | Full CRUD (via server/RPC) |
| `voter_id_assignments` | None | None | Full CRUD |
| `payments` | None | None | Read / Insert / Verify |
| `votes` | None | Read own; Insert via `cast_vote` RPC | Read all (immutable) |
| `audit_logs` | None | None | Read; Insert via server (immutable) |

---

## 4. Security Controls

1. **Input Validation:** Every API route parses request bodies and query params with `zod` schemas before touching the database.
2. **Rate Limiting:**
   - `/api/auth/*`: 10 req/min per IP.
   - `/api/voter-id/link`: 5 req/min per user (prevents brute-forcing Voter ID codes).
   - `/api/votes`: 20 req/min per user.
3. **Secure Voter ID Handling:** Stored as SHA-256 `code_hash` + masked `code_prefix`. Internal `voter_ids.id` UUIDs are never exposed as credentials.
4. **Payment Verification Controls:** Unverified (`pending`/`rejected`) payments cannot activate a Voter ID; only `verify_offline_payment` (admin-only) transitions both `payments.status = 'verified'` and `voter_ids.status = 'active'` atomically.
5. **Protection Against Result Manipulation:**
   - `votes` has `BEFORE UPDATE OR DELETE` immutability triggers.
   - `get_published_results()` raises an exception unless `voting_events.status = 'closed'` AND `results_published = TRUE`.
6. **Secret Management:** `SUPABASE_SERVICE_ROLE_KEY` is used exclusively in server-only modules (`import "server-only"`) and never bundled into client code.
7. **Audit Logging:** All admin mutations, price changes, batch generations, payment verifications, and result publications write immutable records to `audit_logs`.
