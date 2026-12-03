-- Phase 08: Vendor Codes, Voter ID Distribution, Payment Security & Price History

-- ============================================================================
-- 1. VENDORS: vendor_code & optional email
-- ============================================================================
ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS vendor_code TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT;

UPDATE public.vendors
SET vendor_code = 'VND-' || upper(substr(id::text, 1, 8))
WHERE vendor_code IS NULL;

ALTER TABLE public.vendors
  ALTER COLUMN vendor_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_vendors_code ON public.vendors (vendor_code);

-- ============================================================================
-- 2. VOTER IDS: 'distributed' state, purchaser info & currency snapshot
-- ============================================================================
ALTER TABLE public.voter_ids
  DROP CONSTRAINT IF EXISTS voter_ids_status_check;

ALTER TABLE public.voter_ids
  ADD CONSTRAINT voter_ids_status_check CHECK (
    status IN (
      'unassigned',
      'assigned_unpaid',
      'distributed',
      'payment_pending',
      'active',
      'suspended',
      'revoked',
      'expired'
    )
  );

ALTER TABLE public.voter_ids
  ADD COLUMN IF NOT EXISTS currency_snapshot TEXT NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS distributed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS distributed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS purchaser_name TEXT,
  ADD COLUMN IF NOT EXISTS purchaser_contact TEXT;

-- Prevent assigning Voter IDs to suspended vendors
CREATE OR REPLACE FUNCTION public.prevent_suspended_vendor_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_active BOOLEAN;
BEGIN
  SELECT is_active INTO v_active
  FROM public.vendors
  WHERE id = NEW.vendor_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'VENDOR_NOT_FOUND';
  END IF;

  IF v_active = FALSE THEN
    RAISE EXCEPTION 'VENDOR_SUSPENDED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_suspended_vendor_assignment ON public.voter_id_assignments;
CREATE TRIGGER trg_prevent_suspended_vendor_assignment
  BEFORE INSERT ON public.voter_id_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_suspended_vendor_assignment();

-- ============================================================================
-- 3. PAYMENTS: currency, payment_date, purchaser_ref, unique reference & 'reversed'
-- ============================================================================
ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS payments_status_check;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_status_check CHECK (
    status IN ('pending', 'verified', 'rejected', 'reversed')
  );

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS purchaser_ref TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_reference_number
  ON public.payments (reference_number)
  WHERE reference_number IS NOT NULL AND char_length(trim(reference_number)) > 0;

-- ============================================================================
-- 4. PRICE HISTORY TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  previous_price_cents INTEGER NOT NULL CHECK (previous_price_cents > 0),
  new_price_cents INTEGER NOT NULL CHECK (new_price_cents > 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  changed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read price history" ON public.price_history;
CREATE POLICY "Admins can read price history"
  ON public.price_history FOR SELECT
  USING (public.is_admin());

-- ============================================================================
-- 5. HARDENED ATOMIC PAYMENT VERIFICATION RPC
-- ============================================================================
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
  v_voter RECORD;
  v_new_voter_status TEXT;
BEGIN
  IF p_decision NOT IN ('verified', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_DECISION';
  END IF;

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

  SELECT id, payments.voter_id, vendor_id, amount_cents, expected_price_cents_snapshot, currency, status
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

  SELECT id, status, price_cents_snapshot, currency_snapshot
  INTO v_voter
  FROM public.voter_ids
  WHERE id = v_payment.voter_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'VOTER_ID_NOT_FOUND';
  END IF;

  IF p_decision = 'verified' THEN
    IF v_voter.status IN ('revoked', 'expired', 'suspended') THEN
      RAISE EXCEPTION 'VOTER_ID_INELIGIBLE';
    END IF;

    IF v_payment.amount_cents <> v_payment.expected_price_cents_snapshot
       OR v_payment.currency <> v_voter.currency_snapshot THEN
      RAISE EXCEPTION 'PAYMENT_TERMS_MISMATCH';
    END IF;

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
      'currency', v_payment.currency,
      'decision', p_decision
    )
  );

  RETURN QUERY
  SELECT p_payment_id, v_payment.voter_id, p_decision, v_new_voter_status;
END;
$$;
