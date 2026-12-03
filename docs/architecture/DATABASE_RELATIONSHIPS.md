# Database Relationships & Cardinality

## 1. Entity Relationship Diagram

```mermaid
erDiagram
  users ||--o| admin_profiles : "may have admin profile"
  users ||--o| voter_ids : "links at most one"
  users ||--o{ votes : "casts"
  users ||--o{ audit_logs : "performs"

  voting_events ||--o{ categories : "contains"
  voting_events ||--o{ nominations : "includes"
  voting_events ||--o{ voter_id_batches : "scopes"
  voting_events ||--o{ voter_ids : "scopes"
  voting_events ||--o{ votes : "records"

  categories ||--o{ nominations : "has"
  celebrities ||--o{ nominations : "nominated in"
  nominations ||--o{ votes : "receives"

  vendors ||--o{ voter_id_batches : "receives"
  vendors ||--o{ voter_id_assignments : "attributed"
  vendors ||--o{ payments : "collects offline"

  voter_id_batches ||--o{ voter_ids : "generates"
  voter_ids ||--o{ voter_id_assignments : "assigned via"
  voter_ids ||--o{ payments : "paid via"
  voter_ids ||--o{ votes : "authorizes"
```

---

## 2. Key Cardinality & Business Rule Mapping

### 2.1 One Voter ID per User Account (`users` 1 — 0..1 `voter_ids`)
- `voter_ids.assigned_user_id` has a `UNIQUE` constraint referencing `users(id)`.
- A user can link **at most one** Voter ID, and a Voter ID can belong to **at most one** user account.

### 2.2 One Vote per Category per Voter ID (`voter_ids` + `categories` 1 — 0..1 `votes`)
- `votes` enforces both `UNIQUE (voter_id, category_id)` and `UNIQUE (user_id, category_id)`.
- Even if a Voter ID were ever inspected independently, a user/Voter ID pair can never cast more than one vote in the same category.

### 2.3 Payment Verification & No Auto-Activation (`voter_ids` 1 — 0..* `payments`)
- A Voter ID may have rejected or pending payment attempts, but a partial unique index `UNIQUE (voter_id) WHERE status = 'verified'` ensures only one verified payment activates a Voter ID.
- Unverified (`pending` / `rejected`) payments never transition `voter_ids.status` to `active`.

### 2.4 Vendor Attribution (`vendors` 1 — 0..* `voter_id_assignments`, `payments`)
- `voter_id_assignments` links each Voter ID to an authorized vendor (`UNIQUE (voter_id) WHERE is_current = TRUE`).
- `payments.vendor_id` snapshots the attributed vendor at payment time so verified fundraising revenue per vendor remains accurate even if an unassigned Voter ID was previously reassigned.

### 2.5 Historical Price Snapshots
- `platform_settings.voter_id_price_cents` holds the current price (default `7500` = `$75.00 USD`).
- `voter_id_batches.unit_price_cents_snapshot`, `voter_ids.price_cents_snapshot`, and `payments.expected_price_cents_snapshot` capture the price at generation/payment time. Modifying the global price in `platform_settings` never alters historical revenue reports.

### 2.6 Multi-Event Support
- `voting_events` scopes `categories`, `nominations`, `voter_id_batches`, `voter_ids`, and `votes`.
- For single-event deployments, one active `voting_events` row is seeded and used as the default event.
