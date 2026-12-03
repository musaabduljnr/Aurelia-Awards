# Category Management

- **Schema:** [20261203000005_catalog_enhancements.sql](file:///home/musa-a-abu/Desktop/voting_system/supabase/migrations/20261203000005_catalog_enhancements.sql) adds `slug` (`UNIQUE (event_id, slug)`), `image_path`, `status` (`draft | published | archived`), and `archived_at` to `categories`, plus a `BEFORE DELETE` trigger blocking deletion when `votes` exist.
- **APIs:**
  - `GET /api/admin/categories` (filterable by `status` & `search`)
  - `POST /api/admin/categories` (validates slug uniqueness, logs `category.created`)
  - `PATCH /api/admin/categories/[id]` (edit, publish, unpublish, archive, image cleanup, audit log)
  - `DELETE /api/admin/categories/[id]` (returns `409 HISTORICAL_VOTES_EXIST` if votes exist)
- **Public Access:** [catalog.service.ts](file:///home/musa-a-abu/Desktop/voting_system/src/server/services/catalog.service.ts) + RLS policy return only `is_active = TRUE AND status = 'published'` categories.
- **UI:** [categories/page.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/admin/(protected)/categories/page.tsx) supports create, edit, publish/unpublish/archive, delete confirmation, status filter, and search.
