-- Development-Only Seed Script
-- WARNING: Never run in production. Contains test catalog & vendor data only.
-- Contains NO fake payments, NO fake votes, and NO hardcoded admin passwords.

DO $$
DECLARE
  v_event_id UUID := '11111111-1111-1111-1111-111111111111';
  v_cat_actor UUID := '22222222-2222-2222-2222-222222222201';
  v_cat_music UUID := '22222222-2222-2222-2222-222222222202';
  v_cel_1 UUID := '33333333-3333-3333-3333-333333333301';
  v_cel_2 UUID := '33333333-3333-3333-3333-333333333302';
  v_cel_3 UUID := '33333333-3333-3333-3333-333333333303';
BEGIN
  -- 1. Sample Voting Event (open for dev testing)
  INSERT INTO public.voting_events (id, title, slug, description, status, results_published)
  VALUES (
    v_event_id,
    'TEST: Annual Celebrity Awards 2026',
    'test-celebrity-awards-2026',
    'Development test voting event',
    'open',
    FALSE
  )
  ON CONFLICT (slug) DO NOTHING;

  -- 2. Sample Categories
  INSERT INTO public.categories (id, event_id, name, description, display_order, is_active)
  VALUES
    (v_cat_actor, v_event_id, 'Best Actor (Test)', 'Development sample acting category', 1, TRUE),
    (v_cat_music, v_event_id, 'Best Music Artist (Test)', 'Development sample music category', 2, TRUE)
  ON CONFLICT (event_id, name) DO NOTHING;

  -- 3. Sample Celebrities
  INSERT INTO public.celebrities (id, full_name, stage_name, bio, is_active)
  VALUES
    (v_cel_1, 'Test Celebrity One', 'Star One', 'Development test nominee profile.', TRUE),
    (v_cel_2, 'Test Celebrity Two', 'Star Two', 'Development test nominee profile.', TRUE),
    (v_cel_3, 'Test Celebrity Three', 'Star Three', 'Development test nominee profile.', TRUE)
  ON CONFLICT (id) DO NOTHING;

  -- 4. Sample Nominations
  INSERT INTO public.nominations (event_id, category_id, celebrity_id, display_order, is_active)
  VALUES
    (v_event_id, v_cat_actor, v_cel_1, 1, TRUE),
    (v_event_id, v_cat_actor, v_cel_2, 2, TRUE),
    (v_event_id, v_cat_music, v_cel_3, 1, TRUE)
  ON CONFLICT (category_id, celebrity_id) DO NOTHING;

  -- 5. Sample Authorized Vendors (Test Contact Records Only)
  INSERT INTO public.vendors (id, name, phone, whatsapp, location, is_active)
  VALUES
    ('44444444-4444-4444-4444-444444444401', 'Test Vendor Alpha', '+1-555-0101', '+1-555-0101', 'Downtown Desk (Test)', TRUE),
    ('44444444-4444-4444-4444-444444444402', 'Test Vendor Beta', '+1-555-0102', '+1-555-0102', 'Westside Booth (Test)', TRUE)
  ON CONFLICT (id) DO NOTHING;
END $$;
