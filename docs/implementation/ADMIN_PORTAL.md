# Admin Portal Implementation

## Overview
The Admin Portal provides full platform management under `/admin/*`, strictly separated from the Public Voting Portal using the light neutral `Aurelia Awards` palette (`#FBF8FC` canvas, `#FFFFFF` cards, `#775A00` primary accents).

## Security & Architecture
- **Edge Protection:** [middleware.ts](file:///home/musa-a-abu/Desktop/voting_system/src/middleware.ts) redirects unauthenticated `/admin/*` requests (except `/admin/login`) and rejects unauthenticated `/api/admin/*` requests with `401`.
- **Server-Side RBAC:** [layout.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/admin/(protected)/layout.tsx) and every `/api/admin/**` route call `requireAdmin()` to verify `users.role === 'admin'`, `!users.is_suspended`, and `admin_profiles.is_active`.
- **Live Data Only:** [admin.service.ts](file:///home/musa-a-abu/Desktop/voting_system/src/server/services/admin.service.ts) queries live PostgreSQL tables for KPIs, charts, recent transactions, assignments, and audit logs.
- **No Vendor Auth:** Vendors are managed strictly as contact records in `/admin/vendors` without login credentials.
