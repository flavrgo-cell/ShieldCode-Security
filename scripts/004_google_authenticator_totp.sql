-- ============================================================================
-- ShieldCode DZ — Google Authenticator (RFC 6238 TOTP) & Safe Browsing Audit
-- Compatible with Supabase (PostgreSQL 15+)
-- Run inside: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Extend `public.profiles` with encrypted TOTP & backup code hash fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS totp_secret_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS totp_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS totp_backup_codes_hash TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS totp_last_used_step BIGINT;

-- 2. Opt-in anti-phishing URL scan log (only hashed user-submitted URLs + verdict)
CREATE TABLE IF NOT EXISTS public.security_url_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  url_sha256 TEXT NOT NULL,
  hostname TEXT NOT NULL,
  verdict TEXT NOT NULL CHECK (verdict IN ('safe', 'suspicious', 'dangerous')),
  provider TEXT NOT NULL,
  signals JSONB NOT NULL DEFAULT '[]'::jsonb,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_security_url_checks_user_checked
  ON public.security_url_checks (user_id, checked_at DESC);

ALTER TABLE public.security_url_checks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "security_url_checks_select_own" ON public.security_url_checks;
CREATE POLICY "security_url_checks_select_own"
  ON public.security_url_checks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "security_url_checks_insert_own" ON public.security_url_checks;
CREATE POLICY "security_url_checks_insert_own"
  ON public.security_url_checks
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
