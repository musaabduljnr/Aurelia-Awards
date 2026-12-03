-- Phase 03: Row-Level Security (RLS), Results Gate, and Storage Policies
-- Aligned with Phase 02 Technical Architecture (AUTH_AND_SECURITY.md)

-- ============================================================================
-- ADMIN AUTHORIZATION HELPER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    JOIN public.admin_profiles ap ON ap.user_id = u.id
    WHERE u.id = auth.uid()
      AND u.role = 'admin'
      AND u.is_suspended = FALSE
      AND ap.is_active = TRUE
  );
$$;

-- ============================================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voting_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.celebrities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nominations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voter_id_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voter_ids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voter_id_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- USERS & ADMIN PROFILES
-- ============================================================================
CREATE POLICY "Users can read own record or admin reads all"
  ON public.users FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own non-role fields"
  ON public.users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT u.role FROM public.users u WHERE u.id = auth.uid())
    AND is_suspended = (SELECT u.is_suspended FROM public.users u WHERE u.id = auth.uid())
  );

CREATE POLICY "Admins can manage users"
  ON public.users FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can read admin profiles"
  ON public.admin_profiles FOR SELECT
  USING (public.is_admin());

-- ============================================================================
-- PLATFORM SETTINGS
-- ============================================================================
CREATE POLICY "Public can read platform settings"
  ON public.platform_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins can update platform settings"
  ON public.platform_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- VOTING EVENTS, CATEGORIES, CELEBRITIES, NOMINATIONS
-- ============================================================================
CREATE POLICY "Public can read open or closed events"
  ON public.voting_events FOR SELECT
  USING (status IN ('open', 'closed') OR public.is_admin());

CREATE POLICY "Admins can manage voting events"
  ON public.voting_events FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read active categories"
  ON public.categories FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read active celebrities"
  ON public.celebrities FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins can manage celebrities"
  ON public.celebrities FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read active nominations"
  ON public.nominations FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins can manage nominations"
  ON public.nominations FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- VENDORS (Public reads active vendor contacts only; admins manage all)
-- ============================================================================
CREATE POLICY "Public can read active vendors"
  ON public.vendors FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins can manage vendors"
  ON public.vendors FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- VOTER ID BATCHES, VOTER IDS, ASSIGNMENTS, PAYMENTS
-- ============================================================================
CREATE POLICY "Admins can manage voter id batches"
  ON public.voter_id_batches FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Voters can read own linked voter id"
  ON public.voter_ids FOR SELECT
  USING (assigned_user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins can manage voter ids"
  ON public.voter_ids FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can manage voter id assignments"
  ON public.voter_id_assignments FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can manage payments"
  ON public.payments FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- VOTES (Voters read own votes; inserts go through server/RPC; immutable)
-- ============================================================================
CREATE POLICY "Voters can read own votes or admin reads all"
  ON public.votes FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

-- ============================================================================
-- AUDIT LOGS (Admin read & insert only; immutable)
-- ============================================================================
CREATE POLICY "Admins can read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.is_admin());

-- ============================================================================
-- GATED PUBLIC RESULTS RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_published_results(p_event_id UUID)
RETURNS TABLE (
  category_id UUID,
  category_name TEXT,
  nomination_id UUID,
  celebrity_id UUID,
  celebrity_name TEXT,
  stage_name TEXT,
  image_path TEXT,
  vote_count BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
  v_published BOOLEAN;
BEGIN
  SELECT status, results_published
  INTO v_status, v_published
  FROM public.voting_events
  WHERE id = p_event_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Voting event not found';
  END IF;

  IF v_status <> 'closed' OR v_published = FALSE THEN
    RAISE EXCEPTION 'Results are not available until voting closes and results are published';
  END IF;

  RETURN QUERY
  SELECT
    c.id AS category_id,
    c.name AS category_name,
    n.id AS nomination_id,
    cel.id AS celebrity_id,
    cel.full_name AS celebrity_name,
    cel.stage_name,
    cel.image_path,
    COUNT(v.id)::BIGINT AS vote_count
  FROM public.categories c
  JOIN public.nominations n ON n.category_id = c.id AND n.is_active = TRUE
  JOIN public.celebrities cel ON cel.id = n.celebrity_id AND cel.is_active = TRUE
  LEFT JOIN public.votes v ON v.nomination_id = n.id
  WHERE c.event_id = p_event_id AND c.is_active = TRUE
  GROUP BY c.id, c.name, c.display_order, n.id, cel.id, cel.full_name, cel.stage_name, cel.image_path, n.display_order
  ORDER BY c.display_order ASC, vote_count DESC, n.display_order ASC;
END;
$$;

-- ============================================================================
-- SUPABASE STORAGE BUCKET FOR CELEBRITY/NOMINEE MEDIA
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('nominees', 'nominees', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view nominee images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'nominees');

CREATE POLICY "Admins can upload nominee images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'nominees' AND public.is_admin());

CREATE POLICY "Admins can update nominee images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'nominees' AND public.is_admin());

CREATE POLICY "Admins can delete nominee images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'nominees' AND public.is_admin());
