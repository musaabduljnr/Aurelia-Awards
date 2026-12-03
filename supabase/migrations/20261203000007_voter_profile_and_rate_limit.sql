-- Phase 09: Voter Profile Fields (Phone & Terms Acceptance)

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone, terms_accepted_at, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'phone',
    CASE
      WHEN NEW.raw_user_meta_data ->> 'terms_accepted_at' IS NOT NULL
      THEN (NEW.raw_user_meta_data ->> 'terms_accepted_at')::TIMESTAMPTZ
      ELSE NULL
    END,
    'voter'
  );
  RETURN NEW;
END;
$$;
