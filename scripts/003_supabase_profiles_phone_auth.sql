-- ============================================================================
-- ShieldCode — Supabase Profiles, Phone Auth Trigger & Strict RLS Policies
-- Compatible with Supabase (PostgreSQL 15+)
-- Run this script inside: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Create `public.profiles` linked 1:1 with `auth.users`
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number TEXT,
  full_name TEXT,
  is_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'suspended')),
  anti_phishing_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone_number
  ON public.profiles (phone_number)
  WHERE phone_number IS NOT NULL;

-- 2. Enable strict Row Level Security (RLS) so users can only access their own row
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 3. Automatic `updated_at` timestamp trigger on `public.profiles`
CREATE OR REPLACE FUNCTION public.handle_profile_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_profile_updated_at();

-- 4. Automatic Trigger syncing `auth.users` Phone OTP signups & confirmations into `public.profiles`
CREATE OR REPLACE FUNCTION public.handle_supabase_phone_user_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_phone TEXT;
  resolved_name TEXT;
  verified_flag BOOLEAN;
BEGIN
  normalized_phone := NULLIF(BTRIM(COALESCE(NEW.phone, '')), '');
  resolved_name := NULLIF(
    BTRIM(
      COALESCE(
        NEW.raw_user_meta_data ->> 'full_name',
        NEW.raw_user_meta_data ->> 'name',
        ''
      )
    ),
    ''
  );
  verified_flag := (NEW.phone_confirmed_at IS NOT NULL);

  INSERT INTO public.profiles (
    id,
    phone_number,
    full_name,
    is_phone_verified,
    verification_status,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    normalized_phone,
    resolved_name,
    verified_flag,
    CASE WHEN verified_flag THEN 'verified' ELSE 'pending' END,
    COALESCE(NEW.created_at, NOW()),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE
  SET
    phone_number = COALESCE(EXCLUDED.phone_number, public.profiles.phone_number),
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    is_phone_verified = EXCLUDED.is_phone_verified,
    verification_status = EXCLUDED.verification_status,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_phone_registered ON auth.users;
CREATE TRIGGER on_auth_user_phone_registered
  AFTER INSERT OR UPDATE OF phone, phone_confirmed_at, raw_user_meta_data
  ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_supabase_phone_user_sync();

-- 5. Privilege-escalation guard: prevent `authenticated` / `anon` clients from mutating
--    verification status or phone number directly via PostgREST `UPDATE`
CREATE OR REPLACE FUNCTION public.guard_profile_verification_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', TRUE), '');
BEGIN
  IF jwt_role IN ('authenticated', 'anon') THEN
    IF NEW.is_phone_verified IS DISTINCT FROM OLD.is_phone_verified
       OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.phone_number IS DISTINCT FROM OLD.phone_number THEN
      RAISE EXCEPTION 'Protected verification columns cannot be modified directly by client role'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_verification_cols ON public.profiles;
CREATE TRIGGER trg_profiles_guard_verification_cols
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_verification_columns();

-- 6. Strict Algerian +213 mobile check (Ooredoo 5, Mobilis 6, Djezzy 7) & OTP drain ledger
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS chk_profiles_dz_phone_e164;
ALTER TABLE public.profiles
  ADD CONSTRAINT chk_profiles_dz_phone_e164
  CHECK (phone_number IS NULL OR phone_number ~ '^\+213[567][0-9]{8}$');

CREATE TABLE IF NOT EXISTS public.otp_rate_limits (
  phone_hash TEXT NOT NULL,
  ip_subnet TEXT NOT NULL,
  window_count SMALLINT NOT NULL DEFAULT 1,
  daily_count SMALLINT NOT NULL DEFAULT 1,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  blocked_until TIMESTAMPTZ,
  PRIMARY KEY (phone_hash, ip_subnet)
);

-- Service-role only: zero client policies so callers cannot read or reset rate limits
ALTER TABLE public.otp_rate_limits ENABLE ROW LEVEL SECURITY;
