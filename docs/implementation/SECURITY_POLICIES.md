# Security & Row-Level Security Policies

All 14 tables in `public` have `ENABLE ROW LEVEL SECURITY` enforced in [20261203000002_rls_and_storage.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/migrations/20261203000002_rls_and_storage.sql):

- **Public Reads:** `platform_settings`, open/closed `voting_events`, active `categories`, active `celebrities`, active `nominations`, and active `vendors` (contact info only).
- **Voter-Owned Access:** `users` (own record, non-role updates only), `voter_ids` (own linked record only), `votes` (own vote history only).
- **Admin-Only Access:** `admin_profiles`, `voter_id_batches`, `voter_id_assignments`, `payments`, `audit_logs`, and all write operations on catalog/vendor/settings tables, verified via `public.is_admin()` (`users.role = 'admin' AND NOT is_suspended AND admin_profiles.is_active`).
- **Immutability:** `votes` and `audit_logs` block all `UPDATE` and `DELETE` operations via database triggers.
- **Gated Results:** `public.get_published_results(p_event_id)` throws an exception unless `status = 'closed' AND results_published = TRUE`.
