# Vote Submission Flow

1. Voter clicks **Vote** on [CelebrityCard.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/features/voting/CelebrityCard.tsx). Unauthenticated users are redirected to `/login`.
2. Authenticated voter confirms in the **Confirm Official Vote** dialog.
3. `POST /api/votes` verifies session (`requireUser()`), applies rate limiting (`20 req/min` per user), validates UUIDs (`castVoteSchema`), and calls `cast_vote()`.
4. `cast_vote()` locks `voter_ids` (`FOR UPDATE`), verifies all 10 eligibility rules using the PostgreSQL server clock (`NOW()`), and inserts into `votes`.
5. On `403 VOTER_ID_REQUIRED`, the UI opens `VendorContactModal` listing active vendors. On `201`, the UI renders `VoteConfirmation` with the vote reference ID.
