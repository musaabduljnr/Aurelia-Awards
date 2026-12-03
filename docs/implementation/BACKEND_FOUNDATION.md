# Backend Foundation

## Implemented Modules

- **Environment & Secrets:** [env.ts](file:///home/musa-a-abu/Desktop/voting_system/src/lib/env.ts) validates public Supabase variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`) and guards `SUPABASE_SERVICE_ROLE_KEY` against browser access.
- **Error Handling:** [errors.ts](file:///home/musa-a-abu/Desktop/voting_system/src/lib/errors.ts) defines `AppError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, and `handleApiError()`.
- **Database Clients:**
  - Browser client: [client.ts](file:///home/musa-a-abu/Desktop/voting_system/src/server/db/client.ts)
  - Server SSR & Service-Role clients: [server.ts](file:///home/musa-a-abu/Desktop/voting_system/src/server/db/server.ts)
- **Server-Side Services (`src/server/services/`):**
  - `auth.service.ts` — Voter registration, password login, logout, and password recovery.
  - `audit.service.ts` — Immutable `audit_logs` writer.
  - `catalog.service.ts` — Active categories, celebrities, and nominations queries.
  - `vendor.service.ts` — Active vendor contact queries.
  - `voter-id.service.ts` — Linked Voter ID lookup.
  - `payment.service.ts` — Admin-guarded offline payment listing.
  - `voting.service.ts` — Voter vote history lookup (full atomic voting RPC deferred to Phase 04/05).
  - `results.service.ts` — Gated `get_published_results` RPC wrapper.
