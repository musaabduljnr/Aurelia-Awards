# Voter ID Generation

- **Cryptographic Randomness:** [crypto.ts](file:///home/musa-a-abu/Desktop/voting_system/src/lib/crypto.ts) uses `crypto.randomBytes(12)` with Crockford Base32 (`VOTE-XXXX-XXXX-XXXX`), hashed via SHA-256 into `voter_ids.code_hash` (`UNIQUE`). Internal `voter_ids.id` UUIDs are never exposed as credentials.
- **Batch & Individual Generation:** [voter-ids/batches/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/voter-ids/batches/route.ts) supports quantities `1..500`, optional vendor assignment (or unassigned inventory), and snapshots `platform_settings.voter_id_price_cents` and `currency`.
- **One-Time Display:** Generated codes are returned once to the authenticated administrator in the API response.
