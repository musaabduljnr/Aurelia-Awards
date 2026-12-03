# Voting Security

- **Session & Role Trust:** User IDs are derived exclusively from the verified Supabase Auth session (`requireUser()`), never from request payloads.
- **Concurrency Safety:** `SELECT ... FOR UPDATE` on `voter_ids` plus `UNIQUE` constraints on `votes` serialize concurrent requests and prevent double-voting.
- **Rate Limiting:** `POST /api/votes` is throttled to `20 requests/minute` per user.
- **Catalog & Window Checks:** Only `status = 'published'` categories, nominations, and celebrities in an `'open'` event within server-clock `[voting_starts_at, voting_ends_at]` can receive votes.
