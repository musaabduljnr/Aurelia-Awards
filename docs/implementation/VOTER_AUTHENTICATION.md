# Voter Authentication

- **Registration (`POST /api/auth/register` & `/register`):** Collects `fullName`, `email`, `phone`, `password`, `confirmPassword`, and `acceptTerms` (`true`). Supabase Auth stores hashed credentials; `on_auth_user_created` provisions `public.users` with `role = 'voter'`, `phone`, and `terms_accepted_at`.
- **Login, Logout & Recovery:** Rate-limited `/api/auth/login` (`10 req/min` per IP), `/api/auth/logout`, `/api/auth/recover`, `/reset-password`, and `/api/auth/callback`.
- **Profile (`/profile` & `/api/profile`):** Allows voters to view/edit `fullName` and `phone`, check account status, view their linked Voter ID (`code_prefix`, `status`), and review voting history. `role` and `is_suspended` cannot be modified by voters.
