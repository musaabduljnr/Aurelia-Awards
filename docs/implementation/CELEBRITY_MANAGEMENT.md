# Celebrity Management

- **Schema:** [20261203000005_catalog_enhancements.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/migrations/20261203000005_catalog_enhancements.sql) adds `slug` (`UNIQUE`), `status` (`draft | published | archived`), and `archived_at` to `celebrities`.
- **APIs:**
  - `GET /api/admin/celebrities` (filterable by `status` & `search`)
  - `POST /api/admin/celebrities` (validates unique slug, logs `celebrity.created`)
  - `PATCH /api/admin/celebrities/[id]` (edits profile/bio, replaces image with automatic unused-file cleanup, logs `celebrity.image_updated` / `celebrity.archived` / `celebrity.updated`)
  - `DELETE /api/admin/celebrities/[id]` (returns `409 HISTORICAL_NOMINATIONS_EXIST` if nominations exist)
- **UI:** [celebrities/page.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/admin/(protected)/celebrities/page.tsx) supports create, edit, photograph upload, archive/restore, delete confirmation, and search.
