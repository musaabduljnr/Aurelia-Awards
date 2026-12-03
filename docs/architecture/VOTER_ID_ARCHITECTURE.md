# Voter ID Architecture

## 1. Credential Security & Generation

- **Never Expose Internal IDs:** `voter_ids.id` (UUID) is an internal primary key and **must never** be used or exposed as a Voter ID credential.
- **Cryptographic Generation:** Server-side batch generation uses `crypto.randomBytes` to generate a 12-character Crockford Base32 credential formatted as `VOTE-XXXX-XXXX-XXXX` (excluding ambiguous characters `I, L, O, U`).
- **Storage:**
  - The normalized uppercase code (without hyphens) is hashed with SHA-256 and stored in `voter_ids.code_hash` (`UNIQUE`).
  - A masked prefix (`VOTE-XXXX-****`) is stored in `voter_ids.code_prefix` for admin identification.
  - The raw plaintext codes are returned **once** to the administrator upon batch generation (for offline printing/distribution to the assigned vendor) and are not stored in plaintext in the database.

---

## 2. Voter ID Lifecycle & State Machine

```mermaid
stateDiagram-v2
  [*] --> unassigned : Admin generates ID
  unassigned --> assigned_unpaid : Assigned to active vendor
  assigned_unpaid --> payment_pending : Admin records offline payment
  payment_pending --> assigned_unpaid : Admin rejects payment
  payment_pending --> active : Admin verifies offline payment
  assigned_unpaid --> active : Admin records & verifies payment directly
  active --> suspended : Admin suspends Voter ID
  suspended --> active : Admin reactivates Voter ID
  active --> revoked : Admin revokes Voter ID
  suspended --> revoked : Admin revokes Voter ID
  assigned_unpaid --> revoked : Admin revokes Voter ID
  active --> expired : expires_at reached or event closed
```

---

## 3. Lifecycle Rules & Transitions

| Transition | Actor | Preconditions & Enforcement |
| :--- | :--- | :--- |
| **Generation (`unassigned` / `assigned_unpaid`)** | Admin | Snapshots `platform_settings.voter_id_price_cents`. If generated for a vendor, creates `voter_id_assignments` (`is_current = TRUE`) and transitions to `assigned_unpaid`. |
| **Vendor Reassignment** | Admin | Allowed **only** while status is `unassigned` or `assigned_unpaid` (before payment verification). Marks previous `voter_id_assignments.is_current = FALSE` and inserts new current assignment. |
| **Payment Recording (`payment_pending`)** | Admin | Inserts `payments` with `status = 'pending'`. **Does not** activate the Voter ID. |
| **Payment Verification (`active`)** | Admin | Atomic DB transaction: sets `payments.status = 'verified'`, `verified_by`, `verified_at`, and transitions `voter_ids.status = 'active'`, `activated_at = NOW()`. |
| **Account Linking** | Voter (or Admin) | Atomic `link_voter_id(p_user_id, p_code_hash)` RPC: requires `voter_ids.status = 'active'`, `assigned_user_id IS NULL`, and user has no existing Voter ID (`UNIQUE (assigned_user_id)`). |
| **Ownership Enforcement** | Server + DB | Once `assigned_user_id` is set, only that `user_id` can use the Voter ID. Re-linking to another user is blocked. |
| **Suspension / Revocation** | Admin | `suspended` temporarily blocks voting (reversible); `revoked` permanently invalidates the Voter ID (irreversible). Both are logged in `audit_logs`. |
| **Expiration** | System / Admin | Optional `expires_at` or event closure (`voting_events.status = 'closed'`) prevents further voting. |
