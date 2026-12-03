# Offline Payment Management

- **Recording (`POST /api/admin/payments`):** Records `cash`, `bank_transfer`, `mobile_money`, or `other` payments as `status = 'pending'`. Enforces unique `reference_number`, exact `amountCents === price_cents_snapshot`, matching `currency`, and valid vendor attribution. Never auto-activates Voter IDs.
- **Verification (`POST /api/admin/payments/[id]/verify`):** Calls atomic `verify_offline_payment()` RPC with `FOR UPDATE` locks, `ConfirmDialog` UI confirmation, `PAYMENT_TERMS_MISMATCH` checks, duplicate verification prevention (`uq_verified_payment_per_voter_id`), and `audit_logs` recording.
