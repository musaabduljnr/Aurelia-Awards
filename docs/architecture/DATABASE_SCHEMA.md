# Database Schema Specification

All tables reside in the `public` schema of **Supabase PostgreSQL 15+**, with `pgcrypto` enabled for UUID and cryptographic generation. Monetary values are stored as integer cents (`INTEGER`) to avoid floating-point precision errors.

---

## 1. `users`
Application user accounts linked 1:1 to `auth.users`. Represents registered voters and administrators (vendors never have user accounts).

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | — | `PRIMARY KEY`, `REFERENCES auth.users(id) ON DELETE CASCADE` |
| `email` | `TEXT` | NO | — | `UNIQUE` |
| `full_name` | `TEXT` | YES | `NULL` | — |
| `role` | `TEXT` | NO | `'voter'` | `CHECK (role IN ('admin', 'voter'))` |
| `is_suspended` | `BOOLEAN` | NO | `FALSE` | — |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `PRIMARY KEY (id)`, `UNIQUE (email)`, `idx_users_role (role)`.

---

## 2. `admin_profiles`
Extended metadata and permissions for users with `role = 'admin'`. Separates admin governance attributes from general voter records.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | NO | — | `PRIMARY KEY`, `REFERENCES public.users(id) ON DELETE CASCADE` |
| `title` | `TEXT` | YES | `'Administrator'` | — |
| `is_super_admin` | `BOOLEAN` | NO | `FALSE` | — |
| `is_active` | `BOOLEAN` | NO | `TRUE` | — |
| `assigned_by` | `UUID` | YES | `NULL` | `REFERENCES public.users(id) ON DELETE SET NULL` |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `PRIMARY KEY (user_id)`, `idx_admin_profiles_active (is_active)`.

---

## 3. `platform_settings`
Singleton configuration table (`id = 1`) storing global defaults such as the current Voter ID price (`$75.00 USD` = `7500` cents).

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | NO | `1` | `PRIMARY KEY`, `CHECK (id = 1)` |
| `voter_id_price_cents` | `INTEGER` | NO | `7500` | `CHECK (voter_id_price_cents > 0)` |
| `currency` | `TEXT` | NO | `'USD'` | `CHECK (currency = 'USD')` |
| `updated_by` | `UUID` | YES | `NULL` | `REFERENCES public.users(id) ON DELETE SET NULL` |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `PRIMARY KEY (id)`.

---

## 4. `voting_events`
Supports one or more award events, each with its own voting window and results publication state.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `title` | `TEXT` | NO | — | `CHECK (char_length(trim(title)) > 0)` |
| `slug` | `TEXT` | NO | — | `UNIQUE` |
| `description` | `TEXT` | YES | `NULL` | — |
| `status` | `TEXT` | NO | `'draft'` | `CHECK (status IN ('draft', 'open', 'closed'))` |
| `voting_starts_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `voting_ends_at` | `TIMESTAMPTZ` | YES | `NULL` | `CHECK (voting_ends_at IS NULL OR voting_starts_at IS NULL OR voting_ends_at > voting_starts_at)` |
| `results_published` | `BOOLEAN` | NO | `FALSE` | `CHECK (NOT (results_published = TRUE AND status <> 'closed'))` |
| `published_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `published_by` | `UUID` | YES | `NULL` | `REFERENCES public.users(id) ON DELETE SET NULL` |
| `created_by` | `UUID` | YES | `NULL` | `REFERENCES public.users(id) ON DELETE SET NULL` |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `PRIMARY KEY (id)`, `UNIQUE (slug)`, `idx_voting_events_status (status)`.

---

## 5. `categories`
Award categories scoped to a `voting_event`. Supports optional category-level voting period overrides.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `event_id` | `UUID` | NO | — | `REFERENCES public.voting_events(id) ON DELETE CASCADE` |
| `name` | `TEXT` | NO | — | `CHECK (char_length(trim(name)) > 0)` |
| `description` | `TEXT` | YES | `NULL` | — |
| `display_order` | `INTEGER` | NO | `0` | — |
| `voting_starts_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `voting_ends_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `is_active` | `BOOLEAN` | NO | `TRUE` | — |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Unique Constraints:** `UNIQUE (event_id, name)`.
- **Indexes:** `idx_categories_event_order (event_id, display_order)`.

---

## 6. `celebrities`
Master directory of celebrities who can be nominated across one or more categories/events.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `full_name` | `TEXT` | NO | — | `CHECK (char_length(trim(full_name)) > 0)` |
| `stage_name` | `TEXT` | YES | `NULL` | — |
| `bio` | `TEXT` | YES | `NULL` | — |
| `image_path` | `TEXT` | YES | `NULL` | Supabase Storage object path in `nominees` bucket |
| `is_active` | `BOOLEAN` | NO | `TRUE` | — |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `PRIMARY KEY (id)`, `idx_celebrities_active (is_active)`.

---

## 7. `nominations`
Join entity linking a `celebrity` to a `category` within a `voting_event`.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `event_id` | `UUID` | NO | — | `REFERENCES public.voting_events(id) ON DELETE CASCADE` |
| `category_id` | `UUID` | NO | — | `REFERENCES public.categories(id) ON DELETE CASCADE` |
| `celebrity_id` | `UUID` | NO | — | `REFERENCES public.celebrities(id) ON DELETE RESTRICT` |
| `display_order` | `INTEGER` | NO | `0` | — |
| `is_active` | `BOOLEAN` | NO | `TRUE` | — |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Unique Constraints:** `UNIQUE (category_id, celebrity_id)`.
- **Indexes:** `idx_nominations_event_cat (event_id, category_id)`.

---

## 8. `vendors`
Admin-managed contact records for authorized offline Voter ID distributors. Vendors never authenticate.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `name` | `TEXT` | NO | — | `CHECK (char_length(trim(name)) > 0)` |
| `phone` | `TEXT` | NO | — | `CHECK (char_length(trim(phone)) > 0)` |
| `whatsapp` | `TEXT` | NO | — | `CHECK (char_length(trim(whatsapp)) > 0)` |
| `location` | `TEXT` | YES | `NULL` | — |
| `notes` | `TEXT` | YES | `NULL` | — |
| `is_active` | `BOOLEAN` | NO | `TRUE` | — |
| `created_by` | `UUID` | YES | `NULL` | `REFERENCES public.users(id) ON DELETE SET NULL` |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `PRIMARY KEY (id)`, `idx_vendors_active (is_active)`.

---

## 9. `voter_id_batches`
Tracks admin-generated batches of Voter IDs for auditing and vendor inventory tracking.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `event_id` | `UUID` | NO | — | `REFERENCES public.voting_events(id) ON DELETE RESTRICT` |
| `vendor_id` | `UUID` | NO | — | `REFERENCES public.vendors(id) ON DELETE RESTRICT` |
| `batch_label` | `TEXT` | NO | — | — |
| `quantity` | `INTEGER` | NO | — | `CHECK (quantity > 0 AND quantity <= 1000)` |
| `unit_price_cents_snapshot` | `INTEGER` | NO | — | `CHECK (unit_price_cents_snapshot > 0)` |
| `generated_by` | `UUID` | NO | — | `REFERENCES public.users(id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `idx_batches_vendor (vendor_id)`, `idx_batches_event (event_id)`.

---

## 10. `voter_ids`
Individual Voter ID credentials. Internal `id` (UUID) is never exposed as the voter's public credential; `public_code` (or its hash + prefix) is used instead.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `event_id` | `UUID` | NO | — | `REFERENCES public.voting_events(id) ON DELETE RESTRICT` |
| `batch_id` | `UUID` | YES | `NULL` | `REFERENCES public.voter_id_batches(id) ON DELETE SET NULL` |
| `code_hash` | `TEXT` | NO | — | `UNIQUE` (SHA-256 hash of normalized credential) |
| `code_prefix` | `TEXT` | NO | — | Masked/prefix identifier (e.g., `VOTE-7K2M-****`) for admin display |
| `status` | `TEXT` | NO | `'unassigned'` | `CHECK (status IN ('unassigned', 'assigned_unpaid', 'payment_pending', 'active', 'suspended', 'revoked', 'expired'))` |
| `price_cents_snapshot` | `INTEGER` | NO | — | `CHECK (price_cents_snapshot > 0)` |
| `assigned_user_id` | `UUID` | YES | `NULL` | `UNIQUE REFERENCES public.users(id) ON DELETE RESTRICT` |
| `linked_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `activated_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `expires_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `revoked_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `revoked_reason` | `TEXT` | YES | `NULL` | — |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Unique Constraints:** `UNIQUE (code_hash)`, `UNIQUE (assigned_user_id)` (guarantees 1 Voter ID per user account).
- **Indexes:** `idx_voter_ids_status (status)`, `idx_voter_ids_event (event_id)`, `idx_voter_ids_user (assigned_user_id) WHERE assigned_user_id IS NOT NULL`.

---

## 11. `voter_id_assignments`
Tracks assignment history of Voter IDs to vendors (supports reassignment before activation while preserving attribution history).

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `voter_id` | `UUID` | NO | — | `REFERENCES public.voter_ids(id) ON DELETE RESTRICT` |
| `vendor_id` | `UUID` | NO | — | `REFERENCES public.vendors(id) ON DELETE RESTRICT` |
| `assigned_by` | `UUID` | NO | — | `REFERENCES public.users(id) ON DELETE RESTRICT` |
| `is_current` | `BOOLEAN` | NO | `TRUE` | — |
| `assigned_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `unassigned_at` | `TIMESTAMPTZ` | YES | `NULL` | — |

- **Unique Constraints:** Partial unique index `UNIQUE (voter_id) WHERE is_current = TRUE` (at most one active vendor assignment per Voter ID).
- **Indexes:** `idx_assignments_vendor_current (vendor_id, is_current)`.

---

## 12. `payments`
Offline payment records managed and verified exclusively by administrators.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `voter_id` | `UUID` | NO | — | `REFERENCES public.voter_ids(id) ON DELETE RESTRICT` |
| `vendor_id` | `UUID` | NO | — | `REFERENCES public.vendors(id) ON DELETE RESTRICT` |
| `amount_cents` | `INTEGER` | NO | — | `CHECK (amount_cents > 0)` |
| `expected_price_cents_snapshot` | `INTEGER` | NO | — | `CHECK (expected_price_cents_snapshot > 0)` |
| `payment_method` | `TEXT` | NO | `'cash'` | `CHECK (payment_method IN ('cash', 'bank_transfer', 'mobile_money', 'other'))` |
| `reference_number` | `TEXT` | YES | `NULL` | — |
| `notes` | `TEXT` | YES | `NULL` | — |
| `status` | `TEXT` | NO | `'pending'` | `CHECK (status IN ('pending', 'verified', 'rejected'))` |
| `recorded_by` | `UUID` | NO | — | `REFERENCES public.users(id) ON DELETE RESTRICT` |
| `verified_by` | `UUID` | YES | `NULL` | `REFERENCES public.users(id) ON DELETE SET NULL` |
| `verified_at` | `TIMESTAMPTZ` | YES | `NULL` | — |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |
| `updated_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Constraints:** `CHECK ((status = 'verified' AND verified_by IS NOT NULL AND verified_at IS NOT NULL) OR status <> 'verified')`.
- **Unique Constraints:** Partial unique index `UNIQUE (voter_id) WHERE status = 'verified'` (a Voter ID cannot be double-verified).
- **Indexes:** `idx_payments_vendor_status (vendor_id, status)`, `idx_payments_voter_id (voter_id)`.

---

## 13. `votes`
Immutable vote records. Enforces 1 vote per category per Voter ID and per user.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `event_id` | `UUID` | NO | — | `REFERENCES public.voting_events(id) ON DELETE RESTRICT` |
| `category_id` | `UUID` | NO | — | `REFERENCES public.categories(id) ON DELETE RESTRICT` |
| `nomination_id` | `UUID` | NO | — | `REFERENCES public.nominations(id) ON DELETE RESTRICT` |
| `voter_id` | `UUID` | NO | — | `REFERENCES public.voter_ids(id) ON DELETE RESTRICT` |
| `user_id` | `UUID` | NO | — | `REFERENCES public.users(id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Unique Constraints:**
  - `UNIQUE (voter_id, category_id)` — 1 vote per category per Voter ID.
  - `UNIQUE (user_id, category_id)` — 1 vote per category per user account.
- **Indexes:** `idx_votes_event_cat_nom (event_id, category_id, nomination_id)`.
- **Triggers:** `BEFORE UPDATE OR DELETE` raises an exception (strictly immutable).

---

## 14. `audit_logs`
Immutable append-only log of all administrative, financial, and voting-lifecycle actions.

| Column | Type | Nullable | Default | Constraints / Keys |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `actor_id` | `UUID` | YES | `NULL` | `REFERENCES public.users(id) ON DELETE SET NULL` |
| `actor_role` | `TEXT` | NO | — | — |
| `action` | `TEXT` | NO | — | e.g., `payment.verified`, `voter_id.batch_generated`, `settings.price_updated` |
| `entity_type` | `TEXT` | NO | — | e.g., `payment`, `voter_id`, `vendor`, `voting_event` |
| `entity_id` | `TEXT` | YES | `NULL` | — |
| `metadata` | `JSONB` | NO | `'{}'::jsonb` | Before/after snapshots, IP, request ID |
| `created_at` | `TIMESTAMPTZ` | NO | `NOW()` | — |

- **Indexes:** `idx_audit_logs_created (created_at DESC)`, `idx_audit_logs_entity (entity_type, entity_id)`, `idx_audit_logs_actor (actor_id)`.
- **Triggers:** `BEFORE UPDATE OR DELETE` raises an exception (strictly immutable).
