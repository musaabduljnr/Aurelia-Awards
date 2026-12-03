# Account Security

- **1:1 Ownership Enforcement:** `voter_ids.assigned_user_id` is `UNIQUE` in PostgreSQL and locked via `FOR UPDATE` in `link_voter_id` and `cast_vote`.
- **Credential Protection:** Voter IDs are stored as SHA-256 `code_hash` + masked `code_prefix`, never stored in `localStorage`, and never logged in plaintext.
- **Rate Limiting:** [rate-limit.ts](file:///home/musa-a-abu/Desktop/voting_system/src/lib/rate-limit.ts) throttles repeated login and Voter ID linking attempts (`429 RATE_LIMIT_EXCEEDED`).
- **Admin Controls:** [users/page.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/admin/(protected)/users/page.tsx) & `/api/admin/users/[id]` allow searching users, viewing linked IDs, and suspending/unsuspending accounts with audit logging.
