-- Phase 07: Category, Celebrity & Nomination Enhancements, Slugs, Publication Status & Historical Protection

-- ============================================================================
-- 1. CATEGORIES ENHANCEMENTS
-- ============================================================================
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS image_path TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived')),
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- Backfill slugs for any existing categories
UPDATE public.categories
SET slug = regexp_replace(lower(trim(name)), '[^a-z0-9]+', '-', 'g')
WHERE slug IS NULL;

ALTER TABLE public.categories
  ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_event_slug
  ON public.categories (event_id, slug);

-- ============================================================================
-- 2. CELEBRITIES ENHANCEMENTS
-- ============================================================================
ALTER TABLE public.celebrities
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived')),
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

UPDATE public.celebrities
SET slug = regexp_replace(lower(trim(full_name)), '[^a-z0-9]+', '-', 'g') || '-' || substr(id::text, 1, 6)
WHERE slug IS NULL;

ALTER TABLE public.celebrities
  ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_celebrities_slug
  ON public.celebrities (slug);

-- ============================================================================
-- 3. NOMINATIONS ENHANCEMENTS
-- ============================================================================
ALTER TABLE public.nominations
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived')),
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- Ensure nomination.event_id always matches category.event_id
CREATE OR REPLACE FUNCTION public.validate_nomination_event()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_cat_event_id UUID;
BEGIN
  SELECT event_id INTO v_cat_event_id
  FROM public.categories
  WHERE id = NEW.category_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Category not found';
  END IF;

  IF v_cat_event_id IS DISTINCT FROM NEW.event_id THEN
    RAISE EXCEPTION 'Nomination event_id must match category event_id';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_nomination_event ON public.nominations;
CREATE TRIGGER trg_validate_nomination_event
  BEFORE INSERT OR UPDATE ON public.nominations
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_nomination_event();

-- ============================================================================
-- 4. HISTORICAL VOTE PROTECTION ON DELETE
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_delete_with_votes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_TABLE_NAME = 'categories' AND EXISTS (SELECT 1 FROM public.votes WHERE category_id = OLD.id) THEN
    RAISE EXCEPTION 'Cannot delete category with historical voting records; archive it instead';
  END IF;
  IF TG_TABLE_NAME = 'nominations' AND EXISTS (SELECT 1 FROM public.votes WHERE nomination_id = OLD.id) THEN
    RAISE EXCEPTION 'Cannot delete nomination with historical voting records; archive it instead';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_category_delete_with_votes ON public.categories;
CREATE TRIGGER trg_prevent_category_delete_with_votes
  BEFORE DELETE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_delete_with_votes();

DROP TRIGGER IF EXISTS trg_prevent_nomination_delete_with_votes ON public.nominations;
CREATE TRIGGER trg_prevent_nomination_delete_with_votes
  BEFORE DELETE ON public.nominations
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_delete_with_votes();

-- ============================================================================
-- 5. REFINE PUBLIC RLS POLICIES FOR PUBLISHED RECORDS ONLY
-- ============================================================================
DROP POLICY IF EXISTS "Public can read active categories" ON public.categories;
CREATE POLICY "Public can read published categories"
  ON public.categories FOR SELECT
  USING ((is_active = TRUE AND status = 'published') OR public.is_admin());

DROP POLICY IF EXISTS "Public can read active celebrities" ON public.celebrities;
CREATE POLICY "Public can read published celebrities"
  ON public.celebrities FOR SELECT
  USING ((is_active = TRUE AND status = 'published') OR public.is_admin());

DROP POLICY IF EXISTS "Public can read active nominations" ON public.nominations;
CREATE POLICY "Public can read published nominations"
  ON public.nominations FOR SELECT
  USING ((is_active = TRUE AND status = 'published') OR public.is_admin());
