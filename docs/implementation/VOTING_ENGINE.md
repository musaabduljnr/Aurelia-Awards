# Voting Engine Implementation

- **Atomic RPC:** [20261203000008_voting_engine_hardening.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/migrations/20261203000008_voting_engine_hardening.sql) defines `public.cast_vote(p_user_id, p_category_id, p_nomination_id)` as `SECURITY DEFINER`.
- **Server-Side Service:** [voting.service.ts](file:///home/musa-a-abu/Desktop/voting_system/src/server/services/voting.service.ts) invokes `cast_vote` and maps `VOTER_ID_REQUIRED`, `ALREADY_VOTED`, `VOTING_CLOSED`, and `CATEGORY_NOT_ELIGIBLE` into structured HTTP errors (`403`, `409`, `400`).
- **One Vote Per Category:** One active Voter ID can cast one vote in every eligible published category within its event.
