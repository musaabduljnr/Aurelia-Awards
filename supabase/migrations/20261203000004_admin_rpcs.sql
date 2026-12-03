-- Phase 06: Atomic Admin RPC for Offline Payment Verification & Voter ID Activation

CREATE OR REPLACE FUNCTION public.verify_offline_payment(
  p_admin_id UUID,
  p_payment_id UUID,
  p_decision TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE (
  payment_id UUID,
  voter_id UUID,
  payment_status TEXT,
  voter_id_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment RECORD;
  v_new_voter_status TEXT;
BEGIN
  IF p_decision NOT IN ('verified', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_DECISION';
  END IF;

  -- Verify actor is an active admin
  IF NOT EXISTS (
    SELECT 1
    FROM public.users u
    JOIN public.admin_profiles ap ON ap.user_id = u.id
    WHERE u.id = p_admin_id
      AND u.role = 'admin'
      AND u.is_suspended = FALSE
      AND ap.is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'ADMIN_REQUIRED';
  END IF;

  SELECT id, payments.voter_id, vendor_id, amount_cents, status
  INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND';
  END IF;

  IF v_payment.status <> 'pending' THEN
    RAISE EXCEPTION 'PAYMENT_ALREADY_PROCESSED';
  END IF;

  IF p_decision = 'verified' THEN
    UPDATE public.payments
    SET status = 'verified',
        verified_by = p_admin_id,
        verified_at = NOW(),
        notes = COALESCE(p_notes, notes)
    WHERE id = p_payment_id;

    UPDATE public.voter_ids
    SET status = 'active',
        activated_at = NOW()
    WHERE id = v_payment.voter_id;

    v_new_voter_status := 'active';
  ELSE
    UPDATE public.payments
    SET status = 'rejected',
        verified_by = p_admin_id,
        verified_at = NOW(),
        notes = COALESCE(p_notes, notes)
    WHERE id = p_payment_id;

    UPDATE public.voter_ids
    SET status = 'assigned_unpaid'
    WHERE id = v_payment.voter_id;

    v_new_voter_status := 'assigned_unpaid';
  END IF;

  INSERT INTO public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  VALUES (
    p_admin_id,
    'admin',
    CASE WHEN p_decision = 'verified' THEN 'payment.verified' ELSE 'payment.rejected' END,
    'payment',
    p_payment_id::TEXT,
    jsonb_build_object(
      'voter_id', v_payment.voter_id,
      'vendor_id', v_payment.vendor_id,
      'amount_cents', v_payment.amount_cents,
      'decision', p_decision
    )
  );

  RETURN QUERY
  SELECT p_payment_id, v_payment.voter_id, p_decision, v_new_voter_status;
END;
$$;
