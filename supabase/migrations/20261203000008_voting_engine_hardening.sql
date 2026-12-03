-- Phase 10: Harden cast_vote RPC to enforce status = 'published' on categories, nominations, and celebrities

CREATE OR REPLACE FUNCTION public.cast_vote(
  p_user_id UUID,
  p_category_id UUID,
  p_nomination_id UUID
)
RETURNS TABLE (
  vote_id UUID,
  event_id UUID,
  category_id UUID,
  nomination_id UUID,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_suspended BOOLEAN;
  v_voter RECORD;
  v_event RECORD;
  v_category RECORD;
  v_nomination RECORD;
  v_vote_id UUID;
  v_created_at TIMESTAMPTZ;
BEGIN
  -- 1. Authenticated & non-suspended user
  SELECT is_suspended INTO v_user_suspended
  FROM public.users
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  IF v_user_suspended THEN
    RAISE EXCEPTION 'ACCOUNT_SUSPENDED';
  END IF;

  -- 2 & 3. Linked Voter ID & ownership under FOR UPDATE lock
  SELECT id, voter_ids.event_id, status, expires_at
  INTO v_voter
  FROM public.voter_ids
  WHERE assigned_user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'VOTER_ID_REQUIRED';
  END IF;

  -- 4. Active Voter ID status & expiration
  IF v_voter.status <> 'active' OR (v_voter.expires_at IS NOT NULL AND v_voter.expires_at <= NOW()) THEN
    RAISE EXCEPTION 'VOTER_ID_REQUIRED';
  END IF;

  -- 5. Verified offline payment
  IF NOT EXISTS (
    SELECT 1 FROM public.payments
    WHERE voter_id = v_voter.id AND status = 'verified'
  ) THEN
    RAISE EXCEPTION 'VOTER_ID_REQUIRED';
  END IF;

  -- 6. Eligible & published category
  SELECT id, categories.event_id, is_active, status, voting_starts_at, voting_ends_at
  INTO v_category
  FROM public.categories
  WHERE id = p_category_id;

  IF NOT FOUND OR NOT v_category.is_active OR v_category.status <> 'published' THEN
    RAISE EXCEPTION 'CATEGORY_NOT_ELIGIBLE';
  END IF;

  IF v_category.event_id <> v_voter.event_id THEN
    RAISE EXCEPTION 'VOTER_ID_EVENT_MISMATCH';
  END IF;

  -- 7. Voting event status & server-clock window
  SELECT id, status, voting_starts_at, voting_ends_at
  INTO v_event
  FROM public.voting_events
  WHERE id = v_category.event_id;

  IF NOT FOUND OR v_event.status <> 'open' THEN
    RAISE EXCEPTION 'VOTING_CLOSED';
  END IF;

  IF (v_event.voting_starts_at IS NOT NULL AND NOW() < v_event.voting_starts_at)
     OR (v_event.voting_ends_at IS NOT NULL AND NOW() > v_event.voting_ends_at) THEN
    RAISE EXCEPTION 'VOTING_WINDOW_CLOSED';
  END IF;

  -- 8. Category-level voting period
  IF (v_category.voting_starts_at IS NOT NULL AND NOW() < v_category.voting_starts_at)
     OR (v_category.voting_ends_at IS NOT NULL AND NOW() > v_category.voting_ends_at) THEN
    RAISE EXCEPTION 'CATEGORY_WINDOW_CLOSED';
  END IF;

  -- 9. Eligible & published nomination and celebrity
  SELECT n.id, n.category_id, n.is_active AS nom_active, n.status AS nom_status,
         c.is_active AS cel_active, c.status AS cel_status
  INTO v_nomination
  FROM public.nominations n
  JOIN public.celebrities c ON c.id = n.celebrity_id
  WHERE n.id = p_nomination_id;

  IF NOT FOUND
     OR NOT v_nomination.nom_active OR v_nomination.nom_status <> 'published'
     OR NOT v_nomination.cel_active OR v_nomination.cel_status <> 'published'
     OR v_nomination.category_id <> p_category_id THEN
    RAISE EXCEPTION 'NOMINEE_NOT_ELIGIBLE';
  END IF;

  -- 10. Previous votes check (also enforced by UNIQUE constraints)
  IF EXISTS (
    SELECT 1 FROM public.votes
    WHERE (user_id = p_user_id OR voter_id = v_voter.id)
      AND votes.category_id = p_category_id
  ) THEN
    RAISE EXCEPTION 'ALREADY_VOTED';
  END IF;

  INSERT INTO public.votes (event_id, category_id, nomination_id, voter_id, user_id)
  VALUES (v_category.event_id, p_category_id, p_nomination_id, v_voter.id, p_user_id)
  RETURNING id, votes.created_at INTO v_vote_id, v_created_at;

  RETURN QUERY
  SELECT v_vote_id, v_category.event_id, p_category_id, p_nomination_id, v_created_at;
END;
$$;
