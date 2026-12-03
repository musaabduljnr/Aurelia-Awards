# Voter ID Lifecycle

- **States:** `unassigned` (Generated) → `assigned_unpaid` (Assigned to active vendor) → `distributed` (Issued to purchaser via `/api/admin/voter-ids/[id]/distribute`) → `payment_pending` (Offline payment recorded) → `active` (Payment verified via `verify_offline_payment` RPC) → Linked (`assigned_user_id` set via `link_voter_id` RPC).
- **Administrative Controls:** `suspended`, `revoked` (irreversible), and `expired` (`expires_at`).
- **Suspended Vendor Protection:** Both [batches/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/voter-ids/batches/route.ts), [assign/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/voter-ids/assign/route.ts), and `trg_prevent_suspended_vendor_assignment` block assigning IDs to suspended vendors.
