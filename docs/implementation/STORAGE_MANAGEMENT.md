# Storage Management (Supabase Storage)

- **Bucket:** `nominees` (public read for published nominee media; admin-only write/update/delete via RLS and server-side `requireAdmin()`).
- **Service:** [storage.service.ts](file:///home/musa-a-abu/Desktop/voting_system/src/server/services/storage.service.ts):
  - `uploadCatalogImage(file, folder)` validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size (`<= 5MB`), generating collision-free UUID paths (`celebrities/<uuid>.<ext>` or `categories/<uuid>.<ext>`).
  - `deleteCatalogImageIfUnused(imagePath)` verifies no remaining `celebrities` or `categories` rows reference `imagePath` before removing it from Supabase Storage.
- **Endpoint:** [upload-image/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/celebrities/upload-image/route.ts).
