# Nomination Management

- **Schema:** [20261203000005_catalog_enhancements.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/migrations/20261203000005_catalog_enhancements.sql) adds `description`, `status` (`draft | published | archived`), `archived_at`, `trg_validate_nomination_event` (ensuring nomination `event_id` matches category `event_id`), and `trg_prevent_nomination_delete_with_votes`.
- **Duplicate Prevention:** Enforced by `uq_nominations_category_celebrity UNIQUE (category_id, celebrity_id)` and mapped to `409 DUPLICATE_NOMINATION`.
- **APIs:** `GET/POST /api/admin/nominations` and `PATCH/DELETE /api/admin/nominations/[id]` with full audit logging.
- **UI:** [nominations/page.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/admin/(protected)/nominations/page.tsx) supports category/celebrity selection, work description, publish/unpublish/archive, delete confirmation, and search/filtering.
