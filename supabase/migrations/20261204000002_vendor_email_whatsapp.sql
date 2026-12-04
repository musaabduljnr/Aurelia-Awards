-- Make vendors.phone optional so vendors can be managed with email + WhatsApp only
ALTER TABLE public.vendors
  DROP CONSTRAINT IF EXISTS vendors_phone_check,
  ALTER COLUMN phone DROP NOT NULL;
