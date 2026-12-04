-- Grant SELECT on admin_profiles to authenticated so getAuthenticatedContext() can read it.
-- Row-level security ("Admins can read admin profiles") still restricts access to active admins via public.is_admin().
GRANT SELECT ON public.admin_profiles TO authenticated;
