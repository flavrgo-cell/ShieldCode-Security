-- ShieldCode DZ — Persistent Biometric PFE Vault for Vercel + Supabase
-- Run once in Supabase SQL Editor alongside scripts/000_full_supabase_setup.sql.
-- Zero-Exposure PCI-DSS: NEVER stores raw 16-digit PANs, CVV2, PINs, expiry plaintext, or selfie images.

begin;

create table if not exists public.shield_pfe_biometric_cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default '00000000-0000-4000-8000-534849454c44',
  rail text not null check (rail in ('edahabia', 'cib')),
  last4 text not null check (last4 ~ '^[0-9]{4}$'),
  label text not null check (char_length(label) between 1 and 96),
  active boolean not null default true,
  model text check (model ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$'),
  face_ciphertext text check (char_length(face_ciphertext) <= 8000),
  enrolled_at timestamptz,
  pan_hash text check (pan_hash ~ '^[a-f0-9]{64}$'),
  expiry_hash text check (expiry_hash ~ '^[a-f0-9]{64}$'),
  holder_name text check (char_length(holder_name) <= 96),
  phone_masked text check (char_length(phone_masked) <= 48),
  operator text check (char_length(operator) <= 48),
  ccp_masked text check (char_length(ccp_masked) <= 48),
  owner_email text check (char_length(owner_email) <= 160),
  updated_at timestamptz not null default now(),
  unique (owner_id, rail)
);

create table if not exists public.shield_pfe_biometric_attempts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  browser_session uuid not null,
  card_id uuid not null references public.shield_pfe_biometric_cards(id) on delete cascade,
  purpose text not null check (purpose in ('enroll', 'checkout')),
  nonce text not null unique,
  actions text[] not null,
  product_id integer,
  amount_dzd integer,
  retry_of uuid unique references public.shield_pfe_biometric_attempts(id) on delete set null,
  vendor_id text,
  last_check_at timestamptz,
  profile_enrolled_at timestamptz,
  status text not null default 'reserved',
  version integer not null default 0,
  attempts_count integer not null default 0,
  liveness_verified boolean not null default false,
  biometric_distance double precision,
  otp_hmac_sha256 text,
  receipt uuid unique,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists shield_pfe_cards_lookup_idx
  on public.shield_pfe_biometric_cards (owner_id, rail, last4) where active = true;

create index if not exists shield_pfe_attempts_owner_idx
  on public.shield_pfe_biometric_attempts (owner_id, purpose, created_at desc);

-- Lock down direct browser/anon access; Next.js server routes use SUPABASE_SERVICE_ROLE_KEY exclusively.
alter table public.shield_pfe_biometric_cards enable row level security;
alter table public.shield_pfe_biometric_attempts enable row level security;
revoke all on public.shield_pfe_biometric_cards, public.shield_pfe_biometric_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.shield_pfe_biometric_cards, public.shield_pfe_biometric_attempts to service_role;

-- Seed default unshielded demo cards so /edahabia is ready immediately after first SQL run.
insert into public.shield_pfe_biometric_cards (id, owner_id, rail, last4, label)
values
  ('11111111-1111-4111-8111-111111114821', '00000000-0000-4000-8000-534849454c44', 'edahabia', '4821', 'البطاقة الذهبية · بريد الجزائر'),
  ('22222222-2222-4222-8222-222222229042', '00000000-0000-4000-8000-534849454c44', 'cib', '9042', 'البطاقة البنكية · CIB SATIM')
on conflict (owner_id, rail) do nothing;

commit;
