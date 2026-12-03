# Voter ID Linking

- **Endpoint:** `POST /api/voter-id/link` (authenticated voter, rate-limited `5 attempts / 5 min` per user).
- **Atomic RPC (`public.link_voter_id`):**
  1. Checks `users.is_suspended = FALSE`.
  2. Verifies user has no existing Voter ID (`UNIQUE (assigned_user_id)`).
  3. Locks target `voter_ids` row by SHA-256 `code_hash` (`FOR UPDATE`).
  4. Rejects if unclaimed/missing, already claimed, `suspended`, `revoked`, `expired`, not `active`, or missing `verified` payment.
  5. Binds `assigned_user_id = p_user_id` and records `voter_id.linked` in `audit_logs` (without logging raw plaintext Voter IDs).
