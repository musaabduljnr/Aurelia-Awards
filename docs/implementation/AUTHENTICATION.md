# Authentication Implementation

## Implemented Endpoints & Guards

- **Registration (`POST /api/auth/register`):** [route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/auth/register/route.ts) — Creates a Supabase Auth user; the `on_auth_user_created` database trigger provisions `public.users` with `role = 'voter'` (never `'admin'`).
- **Login (`POST /api/auth/login`):** [route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/auth/login/route.ts) — Authenticates via Supabase Auth, checks `is_suspended`, and logs admin logins to `audit_logs`.
- **Logout (`POST /api/auth/logout`):** [route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/auth/logout/route.ts) — Clears session cookies.
- **Session Context (`GET /api/auth/me`):** [route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/auth/me/route.ts) — Returns current user, admin flag, and linked Voter ID summary.
- **Password Recovery (`POST /api/auth/recover` & `GET /api/auth/callback`):** [recover/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/auth/recover/route.ts) and [callback/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/auth/callback/route.ts).
- **Route Protection:** [middleware.ts](file:///home/musa-a-abu/Desktop/voting_system/src/middleware.ts), [guards.ts](file:///home/musa-a-abu/Desktop/voting_system/src/server/auth/guards.ts), and [layout.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/admin/layout.tsx).
