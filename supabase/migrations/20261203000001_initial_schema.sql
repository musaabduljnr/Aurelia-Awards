-- Phase 03: Relational Schema, Constraints, Indexes, and Integrity Triggers
-- Aligned with Phase 02 Technical Architecture (DATABASE_SCHEMA.md)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_record_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Records in % are immutable and cannot be modified or deleted', TG_TABLE_NAME;
END;
$$;

-- ============================================================================
-- 1. USERS (Linked 1:1 to auth.users; only 'admin' and 'voter' roles)
-- ============================================================================
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'voter' CHECK (role IN ('admin', 'voter')),
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON public.users (role);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a voter row on Supabase Auth signup (never admin)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'full_name',
    'voter'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. ADMIN PROFILES
-- ============================================================================
CREATE TABLE public.admin_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'Administrator',
  is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_admin_profiles_active ON public.admin_profiles (is_active);

CREATE TRIGGER trg_admin_profiles_updated_at
  BEFORE UPDATE ON public.admin_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. PLATFORM SETTINGS (Singleton row: id = 1)
-- ============================================================================
CREATE TABLE public.platform_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  voter_id_price_cents INTEGER NOT NULL DEFAULT 7500 CHECK (voter_id_price_cents > 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency = 'USD'),
  updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.platform_settings (id, voter_id_price_cents, currency)
VALUES (1, 7500, 'USD')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. VOTING EVENTS
-- ============================================================================
CREATE TABLE public.voting_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
  voting_starts_at TIMESTAMPTZ,
  voting_ends_at TIMESTAMPTZ,
  results_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_event_window CHECK (
    voting_ends_at IS NULL OR voting_starts_at IS NULL OR voting_ends_at > voting_starts_at
  ),
  CONSTRAINT chk_results_require_closed_event CHECK (
    NOT (results_published = TRUE AND status <> 'closed')
  )
);

CREATE INDEX idx_voting_events_status ON public.voting_events (status);

CREATE TRIGGER trg_voting_events_updated_at
  BEFORE UPDATE ON public.voting_events
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. CATEGORIES
-- ============================================================================
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.voting_events(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  voting_starts_at TIMESTAMPTZ,
  voting_ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_categories_event_name UNIQUE (event_id, name)
);

CREATE INDEX idx_categories_event_order ON public.categories (event_id, display_order);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. CELEBRITIES
-- ============================================================================
CREATE TABLE public.celebrities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) > 0),
  stage_name TEXT,
  bio TEXT,
  image_path TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_celebrities_active ON public.celebrities (is_active);

CREATE TRIGGER trg_celebrities_updated_at
  BEFORE UPDATE ON public.celebrities
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. NOMINATIONS
-- ============================================================================
CREATE TABLE public.nominations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.voting_events(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  celebrity_id UUID NOT NULL REFERENCES public.celebrities(id) ON DELETE RESTRICT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_nominations_category_celebrity UNIQUE (category_id, celebrity_id)
);

CREATE INDEX idx_nominations_event_cat ON public.nominations (event_id, category_id);

CREATE TRIGGER trg_nominations_updated_at
  BEFORE UPDATE ON public.nominations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. VENDORS (Contact records only — no login or portal)
-- ============================================================================
CREATE TABLE public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) > 0),
  whatsapp TEXT NOT NULL CHECK (char_length(trim(whatsapp)) > 0),
  location TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_vendors_active ON public.vendors (is_active);

CREATE TRIGGER trg_vendors_updated_at
  BEFORE UPDATE ON public.vendors
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. VOTER ID BATCHES
-- ============================================================================
CREATE TABLE public.voter_id_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.voting_events(id) ON DELETE RESTRICT,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  batch_label TEXT NOT NULL CHECK (char_length(trim(batch_label)) > 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 1000),
  unit_price_cents_snapshot INTEGER NOT NULL CHECK (unit_price_cents_snapshot > 0),
  generated_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_batches_vendor ON public.voter_id_batches (vendor_id);
CREATE INDEX idx_batches_event ON public.voter_id_batches (event_id);

-- ============================================================================
-- 10. VOTER IDS (1:1 with user account; never expose internal UUID as credential)
-- ============================================================================
CREATE TABLE public.voter_ids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.voting_events(id) ON DELETE RESTRICT,
  batch_id UUID REFERENCES public.voter_id_batches(id) ON DELETE SET NULL,
  code_hash TEXT NOT NULL UNIQUE,
  code_prefix TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unassigned' CHECK (
    status IN ('unassigned', 'assigned_unpaid', 'payment_pending', 'active', 'suspended', 'revoked', 'expired')
  ),
  price_cents_snapshot INTEGER NOT NULL CHECK (price_cents_snapshot > 0),
  assigned_user_id UUID UNIQUE REFERENCES public.users(id) ON DELETE RESTRICT,
  linked_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_voter_ids_status ON public.voter_ids (status);
CREATE INDEX idx_voter_ids_event ON public.voter_ids (event_id);
CREATE INDEX idx_voter_ids_user ON public.voter_ids (assigned_user_id) WHERE assigned_user_id IS NOT NULL;

CREATE TRIGGER trg_voter_ids_updated_at
  BEFORE UPDATE ON public.voter_ids
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 11. VOTER ID ASSIGNMENTS (Vendor attribution history)
-- ============================================================================
CREATE TABLE public.voter_id_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id UUID NOT NULL REFERENCES public.voter_ids(id) ON DELETE RESTRICT,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  assigned_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  is_current BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unassigned_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_current_voter_id_assignment
  ON public.voter_id_assignments (voter_id)
  WHERE is_current = TRUE;

CREATE INDEX idx_assignments_vendor_current ON public.voter_id_assignments (vendor_id, is_current);

-- ============================================================================
-- 12. PAYMENTS (Offline payments recorded and verified by admins only)
-- ============================================================================
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id UUID NOT NULL REFERENCES public.voter_ids(id) ON DELETE RESTRICT,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  expected_price_cents_snapshot INTEGER NOT NULL CHECK (expected_price_cents_snapshot > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (
    payment_method IN ('cash', 'bank_transfer', 'mobile_money', 'other')
  ),
  reference_number TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  recorded_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_verified_payment_metadata CHECK (
    (status = 'verified' AND verified_by IS NOT NULL AND verified_at IS NOT NULL)
    OR (status <> 'verified')
  )
);

CREATE UNIQUE INDEX uq_verified_payment_per_voter_id
  ON public.payments (voter_id)
  WHERE status = 'verified';

CREATE INDEX idx_payments_vendor_status ON public.payments (vendor_id, status);
CREATE INDEX idx_payments_voter_id ON public.payments (voter_id);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 13. VOTES (1 vote per category per Voter ID and per user; immutable)
-- ============================================================================
CREATE TABLE public.votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.voting_events(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  nomination_id UUID NOT NULL REFERENCES public.nominations(id) ON DELETE RESTRICT,
  voter_id UUID NOT NULL REFERENCES public.voter_ids(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_votes_voter_category UNIQUE (voter_id, category_id),
  CONSTRAINT uq_votes_user_category UNIQUE (user_id, category_id)
);

CREATE INDEX idx_votes_event_cat_nom ON public.votes (event_id, category_id, nomination_id);

CREATE TRIGGER trg_votes_immutable
  BEFORE UPDATE OR DELETE ON public.votes
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_record_mutation();

-- ============================================================================
-- 14. AUDIT LOGS (Immutable append-only trail)
-- ============================================================================
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL CHECK (char_length(trim(action)) > 0),
  entity_type TEXT NOT NULL CHECK (char_length(trim(entity_type)) > 0),
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created ON public.audit_logs (created_at DESC);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs (actor_id);

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_record_mutation();
