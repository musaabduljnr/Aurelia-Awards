# Vendor Management

- **Model:** Vendors are admin-managed contact records in `public.vendors` (`id`, `vendor_code`, `name`, `phone`, `whatsapp`, `email`, `location`, `notes`, `is_active`, `created_at`). Vendors have **no** login credentials or portal.
- **Admin Operations:** [vendors/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/vendors/route.ts) & [vendors/[id]/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/vendors/%5Bid%5D/route.ts) support creation, editing, activation/suspension, filtering, and live `assignedCount`, `distributedCount`, `activeCount`, and `verifiedRevenueCents`.
- **Public Integration:** `/api/vendors/active` exposes only `is_active = TRUE` vendor contact details (`name`, `phone`, `whatsapp`, `location`) to the Public Portal's `VendorContactModal`.
