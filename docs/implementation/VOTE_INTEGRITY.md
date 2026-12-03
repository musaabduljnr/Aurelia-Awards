# Vote Record Integrity

- **Uniqueness Constraints:** `votes` enforces `UNIQUE (voter_id, category_id)` and `UNIQUE (user_id, category_id)`.
- **Immutability:** `trg_votes_immutable` (`BEFORE UPDATE OR DELETE ON public.votes`) raises an exception on any modification or deletion attempt.
- **RLS Protection:** Direct client inserts/updates/deletes are blocked; voters can only read their own vote history, and public results never expose voter identities.
