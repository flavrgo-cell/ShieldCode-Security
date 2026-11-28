-- ============================================================================
-- ShieldCode DZ — Email-Only Supabase Auth & Nullable Phone Migration
-- Project: https://cetmqkpbyjnwqncvtxkj.supabase.co
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS is_email_verified BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.protected_edahabia_cards
  ALTER COLUMN phone_masked DROP NOT NULL,
  ALTER COLUMN operator DROP NOT NULL;

CREATE OR REPLACE FUNCTION private.handle_supabase_phone_user_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  normalized_email TEXT;
  normalized_phone TEXT;
  resolved_name TEXT;
  email_verified_flag BOOLEAN;
  phone_verified_flag BOOLEAN;
  any_verified_flag BOOLEAN;
BEGIN
  normalized_email := NULLIF(LOWER(BTRIM(COALESCE(NEW.email, ''))), '');
  normalized_phone := NULLIF(BTRIM(COALESCE(NEW.phone, '')), '');
  resolved_name := NULLIF(
    BTRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')),
    ''
  );
  email_verified_flag := (NEW.email_confirmed_at IS NOT NULL);
  phone_verified_flag := (NEW.phone_confirmed_at IS NOT NULL);
  any_verified_flag := (email_verified_flag OR phone_verified_flag);

  INSERT INTO public.profiles (
    id,
    email,
    phone_number,
    full_name,
    is_email_verified,
    is_phone_verified,
    verification_status,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    normalized_email,
    normalized_phone,
    resolved_name,
    email_verified_flag,
    phone_verified_flag,
    CASE WHEN any_verified_flag THEN 'verified' ELSE 'pending' END,
    COALESCE(NEW.created_at, NOW()),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    phone_number = COALESCE(EXCLUDED.phone_number, public.profiles.phone_number),
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    is_email_verified = EXCLUDED.is_email_verified,
    is_phone_verified = EXCLUDED.is_phone_verified,
    verification_status = EXCLUDED.verification_status,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_email_synced
  AFTER UPDATE OF email, email_confirmed_at
  ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_supabase_phone_user_sync();

NOTIFY pgrst, 'reload schema';
