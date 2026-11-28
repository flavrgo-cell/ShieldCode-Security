-- ============================================================================
-- ShieldCode DZ — Unified Master Supabase PostgreSQL Setup (All Tables + Seeds)
-- Project: https://cetmqkpbyjnwqncvtxkj.supabase.co
-- Run once inside: https://supabase.com/dashboard/project/cetmqkpbyjnwqncvtxkj/sql/new
-- ============================================================================

-- 1. Core Payment Accounts, Transactions & Verification Logs
CREATE TABLE IF NOT EXISTS public.payment_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id TEXT UNIQUE NOT NULL,
  provider TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  anti_phishing_code TEXT NOT NULL,
  institution_code VARCHAR(10),
  institution_name TEXT,
  account_type VARCHAR(32) DEFAULT 'bank_rib',
  rib_or_rip VARCHAR(24),
  ccp_number VARCHAR(20),
  phone_number VARCHAR(24),
  currency VARCHAR(8) DEFAULT 'DZD',
  is_verified BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  currency TEXT DEFAULT 'DZD',
  merchant_name TEXT NOT NULL,
  merchant_id TEXT,
  institution_code VARCHAR(10),
  provider VARCHAR(32),
  status TEXT NOT NULL DEFAULT 'pending',
  selfie_url TEXT NOT NULL,
  verification_token TEXT UNIQUE NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  device_info JSONB,
  approved_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL,
  action TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Official Algerian Financial & Postal Institutions Directory (16 Institutions)
CREATE TABLE IF NOT EXISTS public.algerian_institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(10) UNIQUE NOT NULL,
  bic VARCHAR(16) NOT NULL,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  type VARCHAR(24) NOT NULL CHECK (type IN ('Postal', 'Bank')),
  ownership VARCHAR(24) NOT NULL CHECK (ownership IN ('Postal', 'Public', 'Private', 'Islamic')),
  rails TEXT[] NOT NULL DEFAULT ARRAY['CIB', 'RIB']::TEXT[],
  bin_prefixes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  rib_prefix VARCHAR(8) NOT NULL,
  supports_edahabia BOOLEAN NOT NULL DEFAULT FALSE,
  supports_cib BOOLEAN NOT NULL DEFAULT TRUE,
  supports_baridimob BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Zero-Exposure Protected Edahabia Cards Table
CREATE TABLE IF NOT EXISTS public.protected_edahabia_cards (
  id TEXT PRIMARY KEY,
  institution_name TEXT NOT NULL DEFAULT 'Algérie Poste • بريد الجزائر',
  card_label TEXT NOT NULL,
  holder_name TEXT NOT NULL,
  bin_prefix VARCHAR(8) NOT NULL DEFAULT '6280',
  last4 VARCHAR(4) NOT NULL,
  masked_pan TEXT NOT NULL,
  card_blind_index TEXT NOT NULL,
  phone_masked TEXT NOT NULL,
  operator TEXT NOT NULL,
  secret_word VARCHAR(24) NOT NULL,
  protect_sms_links BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Institution Developer API Keys Table (SHA-256 Fingerprints Only)
CREATE TABLE IF NOT EXISTS public.partner_api_keys (
  id TEXT PRIMARY KEY,
  institution_name TEXT NOT NULL,
  label TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  masked_key TEXT NOT NULL,
  last4 VARCHAR(8) NOT NULL,
  environment VARCHAR(16) NOT NULL DEFAULT 'live',
  sha256_hash TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  requests_today INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_algerian_inst_code ON public.algerian_institutions(code);
CREATE INDEX IF NOT EXISTS idx_payment_accounts_inst ON public.payment_accounts(institution_code);
CREATE INDEX IF NOT EXISTS idx_payment_accounts_rib ON public.payment_accounts(rib_or_rip);
CREATE INDEX IF NOT EXISTS idx_protected_cards_blind ON public.protected_edahabia_cards(card_blind_index);
CREATE INDEX IF NOT EXISTS idx_partner_keys_hash ON public.partner_api_keys(sha256_hash);
CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON public.transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_token ON public.transactions(verification_token);
CREATE INDEX IF NOT EXISTS idx_logs_transaction_id ON public.verification_logs(transaction_id);

-- Enable RLS & Policies on Platform Tables
ALTER TABLE public.algerian_institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protected_edahabia_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'algerian_institutions' AND policyname = 'algerian_institutions_all') THEN
    CREATE POLICY "algerian_institutions_all" ON public.algerian_institutions FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payment_accounts' AND policyname = 'payment_accounts_all') THEN
    CREATE POLICY "payment_accounts_all" ON public.payment_accounts FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'protected_edahabia_cards' AND policyname = 'protected_edahabia_cards_all') THEN
    CREATE POLICY "protected_edahabia_cards_all" ON public.protected_edahabia_cards FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'partner_api_keys' AND policyname = 'partner_api_keys_all') THEN
    CREATE POLICY "partner_api_keys_all" ON public.partner_api_keys FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'transactions' AND policyname = 'transactions_all') THEN
    CREATE POLICY "transactions_all" ON public.transactions FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'verification_logs' AND policyname = 'verification_logs_all') THEN
    CREATE POLICY "verification_logs_all" ON public.verification_logs FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 5. User Profiles (+213 Phone Auth + Google Authenticator RFC 6238 TOTP)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number TEXT,
  full_name TEXT,
  is_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'suspended')),
  anti_phishing_code TEXT,
  totp_secret_encrypted TEXT,
  totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  totp_verified_at TIMESTAMPTZ,
  totp_backup_codes_hash TEXT[] NOT NULL DEFAULT '{}',
  totp_last_used_step BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_profiles_dz_phone_e164
    CHECK (phone_number IS NULL OR phone_number ~ '^\+213[567][0-9]{8}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone_number
  ON public.profiles (phone_number)
  WHERE phone_number IS NOT NULL;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_profile_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_profile_updated_at();

CREATE OR REPLACE FUNCTION public.handle_supabase_phone_user_sync()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  normalized_phone TEXT;
  resolved_name TEXT;
  verified_flag BOOLEAN;
BEGIN
  normalized_phone := NULLIF(BTRIM(COALESCE(NEW.phone, '')), '');
  resolved_name := NULLIF(
    BTRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')),
    ''
  );
  verified_flag := (NEW.phone_confirmed_at IS NOT NULL);

  INSERT INTO public.profiles (
    id, phone_number, full_name, is_phone_verified, verification_status, created_at, updated_at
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
  ON CONFLICT (id) DO UPDATE SET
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
  FOR EACH ROW EXECUTE FUNCTION public.handle_supabase_phone_user_sync();

CREATE OR REPLACE FUNCTION public.guard_profile_verification_columns()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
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
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_verification_columns();

-- 6. OTP Rate-Limit Ledger & Safe Browsing URL Audit Table
CREATE TABLE IF NOT EXISTS public.otp_rate_limits (
  phone_hash TEXT NOT NULL,
  ip_subnet TEXT NOT NULL,
  window_count SMALLINT NOT NULL DEFAULT 1,
  daily_count SMALLINT NOT NULL DEFAULT 1,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  blocked_until TIMESTAMPTZ,
  PRIMARY KEY (phone_hash, ip_subnet)
);

ALTER TABLE public.otp_rate_limits ENABLE ROW LEVEL SECURITY;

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
  ON public.security_url_checks FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "security_url_checks_insert_own" ON public.security_url_checks;
CREATE POLICY "security_url_checks_insert_own"
  ON public.security_url_checks FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 7. Seed 16 Official Algerian Financial & Postal Institutions
INSERT INTO public.algerian_institutions (
  code, bic, name, name_ar, type, ownership, rails, bin_prefixes, rib_prefix,
  supports_edahabia, supports_cib, supports_baridimob, sort_order
)
VALUES
  ('007', 'BAPODZAL', 'Algérie Poste (CCP / BaridiMob)', 'بريد الجزائر (الحساب البريدي / بريدي موب)', 'Postal', 'Postal', ARRAY['Edahabia', 'BaridiMob', 'CCP / RIP'], ARRAY['6280'], '00799999', TRUE, FALSE, TRUE, 1),
  ('001', 'BNALDZAL', 'BNA (Banque Nationale d''Algérie)', 'البنك الوطني الجزائري (BNA)', 'Bank', 'Public', ARRAY['CIB / SATIM', 'RIB', 'Wimpay'], ARRAY['6281', '5057'], '001', FALSE, TRUE, FALSE, 2),
  ('002', 'BEXADZAL', 'BEA (Banque Extérieure d''Algérie)', 'بنك الجزائر الخارجي (BEA)', 'Bank', 'Public', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6282'], '002', FALSE, TRUE, FALSE, 3),
  ('003', 'BADRDZAL', 'BADR Bank (Banque de l''Agriculture et du Développement Rural)', 'بنك الفلاحة والتنمية الريفية (BADR)', 'Bank', 'Public', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6283'], '003', FALSE, TRUE, FALSE, 4),
  ('004', 'CPALDZAL', 'CPA (Crédit Populaire d''Algérie)', 'القرض الشعبي الجزائري (CPA)', 'Bank', 'Public', ARRAY['CIB / SATIM', 'RIB', 'Wimpay'], ARRAY['6284'], '004', FALSE, TRUE, FALSE, 5),
  ('005', 'CNEPDZAL', 'CNEP-Banque (Caisse Nationale d''Épargne et de Prévoyance)', 'الصندوق الوطني للتوفير والاحتياط (CNEP)', 'Bank', 'Public', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6285'], '005', FALSE, TRUE, FALSE, 6),
  ('006', 'BDLODZAL', 'BDL (Banque de Développement Local)', 'بنك التنمية المحلية (BDL)', 'Bank', 'Public', ARRAY['CIB / SATIM', 'RIB', 'DigitBDL'], ARRAY['6286'], '006', FALSE, TRUE, FALSE, 7),
  ('021', 'SOGEDZAL', 'Société Générale Algérie (SGA)', 'سوسيتي جنرال الجزائر (SGA)', 'Bank', 'Private', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6289'], '021', FALSE, TRUE, FALSE, 8),
  ('020', 'BNPADZAL', 'BNP Paribas El Djazaïr', 'بي إن بي باريبا الجزائر', 'Bank', 'Private', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6288'], '020', FALSE, TRUE, FALSE, 9),
  ('027', 'AGBODZAL', 'AGB (Gulf Bank Algeria)', 'بنك الخليج الجزائر (AGB)', 'Bank', 'Private', ARRAY['CIB / SATIM', 'RIB', 'Visa'], ARRAY['6290'], '027', FALSE, TRUE, FALSE, 10),
  ('029', 'BRKADZAL', 'Al Baraka Bank Algeria', 'بنك البركة الجزائري', 'Bank', 'Islamic', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6291'], '029', FALSE, TRUE, FALSE, 11),
  ('034', 'ASALDZAL', 'Al Salam Bank Algeria', 'مصرف السلام الجزائر', 'Bank', 'Islamic', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6292'], '034', FALSE, TRUE, FALSE, 12),
  ('031', 'HBKADZAL', 'The Housing Bank for Trade & Finance (HBTF Algeria)', 'بنك الإسكان للتجارة والتمويل الجزائر', 'Bank', 'Private', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6293'], '031', FALSE, TRUE, FALSE, 13),
  ('032', 'FRANDZAL', 'Fransabank El Djazaïr', 'فرنسابنك الجزائر', 'Bank', 'Private', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6294'], '032', FALSE, TRUE, FALSE, 14),
  ('026', 'NATXDZAL', 'Natixis Algérie', 'ناتيكسيس الجزائر', 'Bank', 'Private', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6295'], '026', FALSE, TRUE, FALSE, 15),
  ('014', 'ARABDZAL', 'Arab Bank PLC Algeria', 'البنك العربي الجزائر', 'Bank', 'Private', ARRAY['CIB / SATIM', 'RIB'], ARRAY['6296'], '014', FALSE, TRUE, FALSE, 16)
ON CONFLICT (code) DO UPDATE SET
  bic = EXCLUDED.bic,
  name = EXCLUDED.name,
  name_ar = EXCLUDED.name_ar,
  rails = EXCLUDED.rails,
  is_active = TRUE;

-- 8. Seed Demo Algerian Accounts & Protected Edahabia Card
INSERT INTO public.payment_accounts (
  account_id, provider, owner_email, owner_name, anti_phishing_code,
  institution_code, institution_name, account_type, rib_or_rip, ccp_number, phone_number, currency, is_verified
)
VALUES
  ('6280••••4821', 'edahabia', 'bachir.ibrahimi@shieldcode.dz', 'البشير الإبراهيمي', 'Bachir34', '007', 'Algérie Poste (CCP / BaridiMob)', 'edahabia', '00799999002481930501', '0024819305', '+213550123456', 'DZD', TRUE),
  ('BARI-12345', 'baridimob', 'amine.benali@shieldcode.dz', 'أمين بن علي', 'SECURE-DOLPHIN-42', '007', 'Algérie Poste (CCP / BaridiMob)', 'baridimob', '00799999004881122334', '0048811223', '+213661234567', 'DZD', TRUE),
  ('ECCP-11111', 'eccp', 'sara.mansouri@shieldcode.dz', 'سارة منصوري', 'VERIFIED-TIGER-77', '004', 'CPA (Crédit Populaire d''Algérie)', 'cib_eccp', '00400112000987654321', NULL, '+213770987654', 'DZD', TRUE),
  ('BNA-001-7788', 'eccp', 'karim.bouzid@shieldcode.dz', 'كريم بوزيد', 'BNA-SAFE-2026', '001', 'BNA (Banque Nationale d''Algérie)', 'bank_rib', '00100605030011223344', NULL, '+213551445566', 'DZD', TRUE),
  ('BEA-002-3310', 'eccp', 'yasmine.khelifi@shieldcode.dz', 'ياسمين خليفي', 'BEA-SHIELD-99', '002', 'BEA (Banque Extérieure d''Algérie)', 'bank_rib', '00200012000044556677', NULL, '+213662334455', 'DZD', TRUE),
  ('BADR-003-5521', 'eccp', 'mourad.ziani@shieldcode.dz', 'مراد زياني', 'BADR-TRUST-11', '003', 'BADR Bank', 'bank_rib', '00300415000099887766', NULL, '+213771556677', 'DZD', TRUE),
  ('CNEP-005-8840', 'eccp', 'nadia.belkacem@shieldcode.dz', 'نادية بلقاسم', 'CNEP-DZ-55', '005', 'CNEP-Banque', 'bank_rib', '00500190000022334455', NULL, '+213554778899', 'DZD', TRUE),
  ('BDL-006-4419', 'eccp', 'sofiane.hadj@shieldcode.dz', 'سفيان حاج', 'BDL-PROTECT-24', '006', 'BDL (Banque de Développement Local)', 'bank_rib', '00600204000066778899', NULL, '+213665889900', 'DZD', TRUE),
  ('SGA-021-9012', 'eccp', 'ines.djelloul@shieldcode.dz', 'إيناس جلول', 'SGA-GUARD-71', '021', 'Société Générale Algérie (SGA)', 'bank_rib', '02100005113001122334', NULL, '+213772112233', 'DZD', TRUE),
  ('RDPAY-67890', 'redotpay', 'walid.cherif@shieldcode.dz', 'وليد شريف', 'TRUSTED-EAGLE-99', NULL, 'RedotPay Global Visa', 'redotpay', NULL, NULL, '+213558990011', 'USD', TRUE)
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO public.protected_edahabia_cards (
  id, institution_name, card_label, holder_name, bin_prefix, last4, masked_pan,
  card_blind_index, phone_masked, operator, secret_word, protect_sms_links, is_active
)
VALUES (
  'edhb_demo_4821',
  'Algérie Poste • بريد الجزائر',
  'البطاقة الذهبية الرئيسية',
  'البشير الإبراهيمي',
  '6280',
  '4821',
  '6280 •••• •••• 4821',
  'f892c94c2c134bb2f2bc2f2a1f48e913e2cfbe09128d4efbc9e1893c11d14821',
  '+213 550 •• •• 56',
  'Ooredoo Algeria',
  'Bachir34',
  TRUE,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

NOTIFY pgrst, 'reload schema';
