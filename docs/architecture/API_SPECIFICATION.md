# API Specification

All endpoints are implemented as Next.js App Router Route Handlers (`/api/*`), returning JSON `{ data, error }`. Every input is validated with `zod`.

---

## 1. Authentication

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register voter account | Public | `{ email, password, fullName }` | `{ user: { id, email, role } }` | `400`, `409`, `429` |
| `POST` | `/api/auth/login` | Sign in voter or admin | Public | `{ email, password }` | `{ user: { id, email, role } }` | `400`, `401`, `403`, `429` |
| `POST` | `/api/auth/logout` | Sign out current session | Authenticated | `{}` | `{ success: true }` | `401` |
| `GET` | `/api/auth/me` | Get current user & linked Voter ID summary | Authenticated | — | `{ user, voterId: { status, codePrefix } \| null }` | `401` |

---

## 2. Categories

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | List active categories (optionally by `eventId`) | Public | Query: `?eventId=uuid` | `{ categories: Category[] }` | `400` |
| `POST` | `/api/admin/categories` | Create category | Admin | `{ eventId, name, description?, displayOrder?, votingStartsAt?, votingEndsAt? }` | `{ category: Category }` | `400`, `401`, `403`, `409` |
| `PATCH` | `/api/admin/categories/[id]` | Update category | Admin | Partial category fields + `isActive?` | `{ category: Category }` | `400`, `401`, `403`, `404` |
| `DELETE` | `/api/admin/categories/[id]` | Soft-disable or delete unused category | Admin | — | `{ success: true }` | `401`, `403`, `404`, `409` |

---

## 3. Celebrities

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/celebrities` | List active celebrities | Public | — | `{ celebrities: Celebrity[] }` | — |
| `POST` | `/api/admin/celebrities` | Create celebrity | Admin | `{ fullName, stageName?, bio?, imagePath? }` | `{ celebrity: Celebrity }` | `400`, `401`, `403` |
| `PATCH` | `/api/admin/celebrities/[id]` | Update celebrity | Admin | Partial celebrity fields + `isActive?` | `{ celebrity: Celebrity }` | `400`, `401`, `403`, `404` |
| `POST` | `/api/admin/celebrities/upload-image` | Upload nominee image to Supabase Storage | Admin | `multipart/form-data` (`file`: JPEG/PNG/WebP <= 5MB) | `{ imagePath, publicUrl }` | `400`, `401`, `403`, `413` |

---

## 4. Nominations

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/nominations` | List active nominations with celebrity details | Public | Query: `?eventId=uuid&categoryId=uuid` | `{ nominations: NominationWithCelebrity[] }` | `400` |
| `POST` | `/api/admin/nominations` | Nominate celebrity in category | Admin | `{ eventId, categoryId, celebrityId, displayOrder? }` | `{ nomination: Nomination }` | `400`, `401`, `403`, `409` |
| `PATCH` | `/api/admin/nominations/[id]` | Update nomination order/active state | Admin | `{ displayOrder?, isActive? }` | `{ nomination: Nomination }` | `400`, `401`, `403`, `404` |

---

## 5. Vendors (Contact Records Only — No Vendor Auth)

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/vendors/active` | List active vendors for Voter ID popup | Public | — | `{ vendors: { id, name, phone, whatsapp, location }[] }` | — |
| `GET` | `/api/admin/vendors` | List all vendors with Voter ID & revenue stats | Admin | — | `{ vendors: AdminVendorSummary[] }` | `401`, `403` |
| `POST` | `/api/admin/vendors` | Create vendor contact | Admin | `{ name, phone, whatsapp, location?, notes? }` | `{ vendor: Vendor }` | `400`, `401`, `403` |
| `PATCH` | `/api/admin/vendors/[id]` | Edit vendor or activate/suspend | Admin | `{ name?, phone?, whatsapp?, location?, notes?, isActive? }` | `{ vendor: Vendor }` | `400`, `401`, `403`, `404` |

---

## 6. Voter IDs

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/voter-id/link` | Link an active Voter ID to current user | Voter (Auth) | `{ code: string }` | `{ voterId: { status, codePrefix, linkedAt } }` | `400`, `401`, `403`, `404`, `409`, `429` |
| `GET` | `/api/admin/voter-ids` | List/filter Voter IDs (masked prefix, status, vendor) | Admin | Query: `?vendorId=&status=&eventId=` | `{ voterIds: VoterIdAdminView[] }` | `401`, `403` |
| `POST` | `/api/admin/voter-ids/batches` | Generate batch of Voter IDs assigned to a vendor | Admin | `{ eventId, vendorId, quantity (1..1000), batchLabel }` | `{ batch, generatedCodes: string[] }` | `400`, `401`, `403` |
| `PATCH` | `/api/admin/voter-ids/[id]/status` | Suspend or revoke a Voter ID | Admin | `{ status: 'suspended' \| 'active' \| 'revoked', reason? }` | `{ voterId: VoterIdAdminView }` | `400`, `401`, `403`, `404`, `409` |

---

## 7. Payments (Offline Only)

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/payments` | List offline payments | Admin | Query: `?vendorId=&status=` | `{ payments: Payment[] }` | `401`, `403` |
| `POST` | `/api/admin/payments` | Record offline payment (initially `pending`) | Admin | `{ voterId, vendorId, amountCents, paymentMethod, referenceNumber?, notes? }` | `{ payment: Payment }` | `400`, `401`, `403`, `409` |
| `POST` | `/api/admin/payments/[id]/verify` | Verify or reject payment; verifying activates Voter ID | Admin | `{ decision: 'verified' \| 'rejected', notes? }` | `{ payment: Payment, voterIdStatus: string }` | `400`, `401`, `403`, `404`, `409` |

---

## 8. Votes

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/votes/me` | List categories the current user has voted in | Voter (Auth) | Query: `?eventId=uuid` | `{ votes: { categoryId, nominationId, createdAt }[] }` | `401` |
| `POST` | `/api/votes` | Cast 1 vote in a category (atomic RPC) | Voter (Auth + Active Voter ID) | `{ categoryId, nominationId }` | `{ vote: { id, categoryId, nominationId, createdAt } }` | `400`, `401`, `403` (`VOTER_ID_REQUIRED`), `409` (`ALREADY_VOTED`), `429` |

---

## 9. Results

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/results` | Fetch published results (only if closed & published) | Public | Query: `?eventId=uuid` | `{ published: true, results: CategoryResult[] }` | `403` (`RESULTS_NOT_PUBLISHED`), `404` |
| `POST` | `/api/admin/events/[id]/publish-results` | Publish results after closing voting | Admin | `{}` | `{ event: VotingEvent }` | `401`, `403`, `409` (`VOTING_STILL_OPEN`) |

---

## 10. Settings & Events

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/settings` | Read public platform settings (Voter ID price) | Public | — | `{ voterIdPriceCents, currency }` | — |
| `PATCH` | `/api/admin/settings` | Update Voter ID price | Admin | `{ voterIdPriceCents: number (> 0) }` | `{ settings: PlatformSettings }` | `400`, `401`, `403` |
| `PATCH` | `/api/admin/events/[id]` | Open/close voting event | Admin | `{ status: 'draft' \| 'open' \| 'closed', votingStartsAt?, votingEndsAt? }` | `{ event: VotingEvent }` | `400`, `401`, `403`, `409` |

---

## 11. Reports & Audit Logs

| Method | Route | Purpose | Auth / Perms | Request Schema | Response Schema | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/reports/fundraising` | Verified revenue & Voter ID counts per vendor (live DB aggregation) | Admin | Query: `?eventId=uuid` | `{ totalVerifiedCents, byVendor: VendorRevenueRow[] }` | `401`, `403` |
| `GET` | `/api/admin/audit-logs` | Paginated immutable audit log | Admin | Query: `?entityType=&actorId=&page=&limit=` | `{ logs: AuditLog[], total: number }` | `401`, `403` |
