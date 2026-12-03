# Voting Engine Architecture

## 1. Atomic Vote Submission Flow

Vote submission is executed through a single atomic PostgreSQL `SECURITY DEFINER` RPC (`public.cast_vote(p_user_id, p_category_id, p_nomination_id)`) invoked by the Next.js server API after session verification.

```mermaid
sequenceDiagram
  autonumber
  actor Voter
  participant UI as Public Voting Portal
  participant API as POST /api/votes
  participant DB as PostgreSQL (cast_vote RPC)

  Voter->>UI: Click Vote for Nominee
  UI->>API: POST /api/votes (categoryId, nominationId)
  API->>API: Verify Supabase session & rate limit
  alt No linked/active Voter ID
    API-->>UI: 403 VOTER_ID_REQUIRED + active vendors list
    UI-->>Voter: Show Active Vendor Contact Popup
  else Session valid
    API->>DB: CALL cast_vote(userId, categoryId, nominationId)
    DB->>DB: Lock voter_id row (FOR UPDATE)
    DB->>DB: Validate all 10 eligibility rules
    alt Validation fails or duplicate vote
      DB-->>API: Raise structured SQLSTATE / error code
      API-->>UI: 400 / 403 / 409 Error
    else All checks pass
      DB->>DB: INSERT INTO votes (immutable)
      DB-->>API: 201 Vote Recorded
      API-->>UI: 201 Success
    end
  end
```

---

## 2. The 10-Point Verification Checklist (Server + Database)

Every vote submission must pass all 10 checks inside the `cast_vote` transaction:

1. **Authenticated user:** Valid Supabase Auth session (`user.id`) and `users.is_suspended = FALSE`.
2. **Linked Voter ID:** `voter_ids` row exists where `assigned_user_id = p_user_id`.
3. **ID ownership:** Verified by `assigned_user_id = p_user_id` under `FOR UPDATE` row lock.
4. **Active ID status:** `voter_ids.status = 'active'` and `(expires_at IS NULL OR expires_at > NOW())`.
5. **Verified payment:** `EXISTS (SELECT 1 FROM payments WHERE voter_id = v_voter_id AND status = 'verified')`.
6. **Voting event status:** Parent `voting_events.status = 'open'` and within `[voting_starts_at, voting_ends_at]` (if set).
7. **Eligible category:** `categories.id = p_category_id` exists, `is_active = TRUE`, and belongs to the open event.
8. **Category voting period:** Within category-level `[voting_starts_at, voting_ends_at]` if configured.
9. **Eligible nominee:** `nominations.id = p_nomination_id` exists, `is_active = TRUE`, `category_id = p_category_id`, and linked `celebrities.is_active = TRUE`.
10. **Previous votes:** No existing row in `votes` for `(user_id, category_id)` or `(voter_id, category_id)` — enforced by `UNIQUE` constraints.

---

## 3. Race Condition & Duplicate Vote Prevention

- **Row-Level Locking:** `SELECT ... FROM public.voter_ids WHERE assigned_user_id = p_user_id FOR UPDATE` serializes concurrent requests from the same voter.
- **Database Unique Constraints:** `UNIQUE (user_id, category_id)` and `UNIQUE (voter_id, category_id)` guarantee that even under concurrent requests, at most one vote can ever be committed per category.
- **Immutability:** `BEFORE UPDATE OR DELETE` trigger on `votes` rejects any modification or deletion attempt.
