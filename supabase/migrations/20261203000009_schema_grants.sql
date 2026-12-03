-- Phase 10+ Fix: Explicit PostgreSQL schema & table grants for Supabase roles (RLS still enforces row access)

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT ON public.platform_settings, public.voting_events, public.categories, public.celebrities, public.nominations, public.vendors TO anon, authenticated;
GRANT SELECT, UPDATE ON public.users TO authenticated;
GRANT SELECT ON public.voter_ids, public.votes TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_published_results(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.link_voter_id(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.cast_vote(UUID, UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.verify_offline_payment(UUID, UUID, TEXT, TEXT) TO service_role;
