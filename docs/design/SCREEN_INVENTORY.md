# Screen Inventory

All **21 screens** from the Google Stitch project (`Aurelia Awards`) mapped to Next.js App Router routes, plus identified missing screens/states.

---

## 1. Public Voting Portal (9 Stitch Screens)

| # | Stitch Screen | Proposed Route | Status |
| :--- | :--- | :--- | :--- |
| 1 | `Public Portal — Homepage` | `/` | Reviewed |
| 2 | `Public Portal — Categories` | `/categories` | Reviewed |
| 3 | `Public Portal — Category Details` | `/categories/[id]` | Reviewed |
| 4 | `Public Portal — Celebrity Profile` | `/celebrities/[id]` | Reviewed |
| 5 | `Public Portal — Voter ID Required` | Modal (`VendorContactModal`) | Reviewed |
| 6 | `Public Portal — Login & Registration` | `/login`, `/register` | Reviewed |
| 7 | `Public Portal — Link Voter ID` | `/link-voter-id` | Reviewed |
| 8 | `Public Portal — Voting Confirmation` | Modal / `/vote/confirmation` | Reviewed |
| 9 | `Public Portal — Results` | `/results` | Reviewed |

---

## 2. Admin Portal (12 Stitch Screens)

| # | Stitch Screen | Proposed Route | Status |
| :--- | :--- | :--- | :--- |
| 10 | `Admin Portal — Login` | `/admin/login` (or `/login?redirect=/admin`) | Reviewed |
| 11 | `Admin Portal — Dashboard` | `/admin` | Reviewed |
| 12 | `Admin Portal — Category Management` | `/admin/categories` | Reviewed |
| 13 | `Admin Portal — Celebrity Management` | `/admin/celebrities` | Reviewed |
| 14 | `Admin Portal — Nomination Management` | `/admin/nominations` | Reviewed |
| 15 | `Admin Portal — Vendor Management` | `/admin/vendors` | Reviewed |
| 16 | `Admin Portal — Voter ID Management` | `/admin/voter-ids` | Reviewed |
| 17 | `Admin Portal — Payment Management` | `/admin/payments` | Reviewed |
| 18 | `Admin Portal — Fundraising Reports` | `/admin/reports` | Reviewed |
| 19 | `Admin Portal — Voting Management` | `/admin/events` | Reviewed |
| 20 | `Admin Portal — Results Management` | `/admin/results` | Reviewed |
| 21 | `Admin Portal — Platform Settings` | `/admin/settings` | Reviewed |

---

## 3. Missing Screens / States Identified for Phase 05+

1. **`Admin Portal — Audit Logs` (`/admin/audit-logs`):** Required by Business Rule 15 and Phase 02 API spec (`GET /api/admin/audit-logs`), but not present as a dedicated Stitch screen. Will reuse `AdminSidebar` + `DataTable` + `Mono MD` metadata drawer.
2. **`Public Portal — Reset Password` (`/reset-password`):** Needed to complete the password recovery flow (`POST /api/auth/recover` -> `/api/auth/callback?next=/reset-password`).
3. **`Public Portal — Results Unpublished / Voting Open` State:** Stitch shows the published results view; Phase 05 must also render an explicit gated state when voting is still open or results are not yet published.
