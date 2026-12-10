-- Apply as the Supabase project owner on staging first. No legacy card is enrolled or promoted.
begin;

create table public.shield_biometric_cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  rail text not null check (rail in ('edahabia', 'cib')),
  last4 text not null check (last4 ~ '^[0-9]{4}$'),
  label text not null check (char_length(label) between 1 and 64),
  issuer_ref text not null check (issuer_ref ~ '^[A-Za-z0-9._:-]{8,128}$'),
  active boolean not null default true,
  face_ciphertext text check (char_length(face_ciphertext) <= 8000),
  model text check (model ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$'),
  enrolled_at timestamptz,
  unique (id, owner_id),
  unique (rail, issuer_ref),
  check ((face_ciphertext is null and model is null and enrolled_at is null)
    or (face_ciphertext is not null and model is not null and enrolled_at is not null))
);
create index shield_biometric_cards_owner_idx on public.shield_biometric_cards (owner_id);

create table public.checkout_biometric_otps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  browser_session uuid not null,
  card_id uuid not null,
  purpose text not null check (purpose in ('enroll', 'checkout')),
  nonce text not null unique check (nonce ~ '^[A-Za-z0-9_-]{32}$'),
  actions text[] not null check (cardinality(actions) = 2 and 'blink' = any(actions)
    and ('left' = any(actions) or 'right' = any(actions))),
  product_id integer,
  amount_dzd integer,
  retry_of uuid unique references public.checkout_biometric_otps(id) on delete set null,
  vendor_id text check (char_length(vendor_id) between 8 and 128),
  last_check_at timestamptz,
  profile_enrolled_at timestamptz,
  status text not null default 'reserved' check (status in ('reserved','capture','checking','biometric_failed',
    'retry','enrolled','delivery_pending','otp_sent','otp_checking','verified','locked','unavailable','expired')),
  version integer not null default 0 check (version >= 0),
  attempts_count integer not null default 0 check (attempts_count between 0 and 3),
  created_at timestamptz not null default statement_timestamp(),
  expires_at timestamptz not null default (statement_timestamp() + interval '90 seconds'),
  liveness_verified boolean not null default false,
  biometric_distance double precision check (biometric_distance >= 0 and biometric_distance <= 16),
  otp_hmac_sha256 text check (otp_hmac_sha256 ~ '^[a-f0-9]{64}$'),
  receipt uuid unique,
  verified_at timestamptz,
  foreign key (card_id, owner_id) references public.shield_biometric_cards(id, owner_id) on delete cascade,
  check ((purpose = 'checkout') = (profile_enrolled_at is not null)),
  check ((purpose = 'enroll' and product_id is null and amount_dzd is null and retry_of is null)
    or (purpose = 'checkout' and product_id is not null and amount_dzd is not null and amount_dzd between 1 and 10000000)),
  check ((status in ('delivery_pending','otp_sent','otp_checking')) = (otp_hmac_sha256 is not null)),
  check (status not in ('delivery_pending','otp_sent','otp_checking','verified') or
    (purpose = 'checkout' and liveness_verified and biometric_distance is not null)),
  check ((status = 'verified' and receipt is not null and verified_at is not null)
    or (status <> 'verified' and receipt is null and verified_at is null))
);
create index checkout_biometric_owner_created_idx on public.checkout_biometric_otps (owner_id, purpose, created_at desc);
create index checkout_biometric_expiry_idx on public.checkout_biometric_otps (expires_at);

alter table public.shield_biometric_cards enable row level security;
alter table public.checkout_biometric_otps enable row level security;
revoke all on public.shield_biometric_cards, public.checkout_biometric_otps from public, anon, authenticated;
grant select, insert, update, delete on public.shield_biometric_cards, public.checkout_biometric_otps to service_role;

create function public.shield_reserve_biometric(p_owner uuid, p_session uuid, p_card uuid,
  p_purpose text, p_nonce text, p_actions text[], p_product integer, p_amount integer, p_retry_of uuid)
returns setof public.checkout_biometric_otps
language plpgsql security invoker set search_path = '' as $$
declare
  v_now timestamptz := clock_timestamp();
  v_card public.shield_biometric_cards%rowtype;
begin
  if p_purpose not in ('checkout', 'enroll') then return; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text || ':shield-biometric:' || p_purpose, 0));
  v_now := clock_timestamp();
  select * into v_card from public.shield_biometric_cards
    where id = p_card and owner_id = p_owner and active for share;
  if not found or (p_purpose = 'checkout') <> (v_card.face_ciphertext is not null) then return; end if;
  if (select count(*) from public.checkout_biometric_otps
    where owner_id = p_owner and purpose = p_purpose and created_at > v_now - interval '10 minutes') >= 3 then return; end if;
  if p_retry_of is not null and not exists (
    select 1 from public.checkout_biometric_otps a where a.id = p_retry_of and a.owner_id = p_owner
      and a.browser_session = p_session and a.card_id = p_card and a.purpose = 'checkout'
      and a.product_id = p_product and a.amount_dzd = p_amount and a.retry_of is null
      and a.status = 'retry' and a.expires_at > v_now and a.profile_enrolled_at = v_card.enrolled_at
  ) then return; end if;
  return query insert into public.checkout_biometric_otps
    (owner_id, browser_session, card_id, purpose, nonce, actions, product_id, amount_dzd, retry_of, profile_enrolled_at, created_at, expires_at)
    values (p_owner, p_session, p_card, p_purpose, p_nonce, p_actions, p_product, p_amount, p_retry_of, v_card.enrolled_at,
      date_trunc('milliseconds', v_now), date_trunc('milliseconds', v_now) + interval '90 seconds')
    on conflict (retry_of) do nothing returning *;
end;
$$;

create function public.shield_advance_biometric(p_id uuid, p_owner uuid, p_session uuid, p_card uuid,
  p_version integer, p_status text, p_patch jsonb)
returns setof public.checkout_biometric_otps
language plpgsql security invoker set search_path = '' as $$
declare
  next_status text := coalesce(p_patch->>'status', p_status);
  enrolled timestamptz;
begin
  if not (
    (p_status = 'reserved' and next_status in ('capture','unavailable')) or
    (p_status = 'capture' and next_status = 'checking') or
    (p_status = 'checking' and next_status in ('capture','biometric_failed','retry','delivery_pending','unavailable')) or
    (p_status = 'delivery_pending' and next_status in ('otp_sent','unavailable')) or
    (p_status = 'otp_sent' and next_status = 'otp_checking') or
    (p_status = 'otp_checking' and next_status in ('otp_sent','verified','locked'))
  ) then return; end if;
  select enrolled_at into enrolled from public.shield_biometric_cards where id = p_card and owner_id = p_owner and active for share;
  if not found then return; end if;
  return query update public.checkout_biometric_otps as a
    set status = next_status, version = a.version + 1,
      last_check_at = case when p_status = 'capture' then clock_timestamp() else a.last_check_at end,
      vendor_id = case when p_patch ? 'vendor_id' then p_patch->>'vendor_id' else a.vendor_id end,
      expires_at = coalesce((p_patch->>'expires_at')::timestamptz, a.expires_at),
      attempts_count = coalesce((p_patch->>'attempts_count')::integer, a.attempts_count),
      liveness_verified = coalesce((p_patch->>'liveness_verified')::boolean, a.liveness_verified),
      biometric_distance = coalesce((p_patch->>'biometric_distance')::double precision, a.biometric_distance),
      otp_hmac_sha256 = case when p_patch ? 'otp_hmac_sha256' then p_patch->>'otp_hmac_sha256' else a.otp_hmac_sha256 end,
      receipt = coalesce((p_patch->>'receipt')::uuid, a.receipt),
      verified_at = coalesce((p_patch->>'verified_at')::timestamptz, a.verified_at)
    where a.id = p_id and a.owner_id = p_owner and a.browser_session = p_session and a.card_id = p_card
      and a.version = p_version and a.status = p_status and a.expires_at > clock_timestamp()
      and a.profile_enrolled_at is not distinct from enrolled
      and (p_status <> 'otp_sent' or (a.attempts_count < 3 and (p_patch->>'attempts_count')::int = a.attempts_count + 1))
      and (p_status <> 'capture' or a.last_check_at is null or a.last_check_at <= clock_timestamp() - interval '1500 milliseconds')
    returning a.*;
end;
$$;

-- Authorize use of the enrollment challenge and persist its template in one transaction.
create function public.shield_enroll_biometric(p_id uuid, p_owner uuid, p_session uuid, p_card uuid,
  p_version integer, p_model text, p_ciphertext text) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.shield_biometric_cards
    where id = p_card and owner_id = p_owner and active and face_ciphertext is null for update;
  if not found then return false; end if;
  update public.checkout_biometric_otps set status = 'enrolled', liveness_verified = true, version = version + 1
    where id = p_id and owner_id = p_owner and browser_session = p_session and card_id = p_card and purpose = 'enroll'
      and status = 'checking' and version = p_version and expires_at > clock_timestamp();
  if not found then return false; end if;
  update public.shield_biometric_cards set model = p_model, face_ciphertext = p_ciphertext, enrolled_at = clock_timestamp()
    where id = p_card and owner_id = p_owner;
  return true;
end;
$$;

create function public.shield_purge_biometric_history() returns void
language sql security invoker set search_path = '' as $$
  update public.checkout_biometric_otps set status = 'expired', otp_hmac_sha256 = null, version = version + 1
    where expires_at <= clock_timestamp() and status in ('reserved','capture','checking','delivery_pending','otp_sent','otp_checking');
  delete from public.checkout_biometric_otps where created_at < clock_timestamp() - interval '30 days';
$$;

revoke all on function public.shield_reserve_biometric(uuid, uuid, uuid, text, text, text[], integer, integer, uuid),
  public.shield_advance_biometric(uuid, uuid, uuid, uuid, integer, text, jsonb),
  public.shield_enroll_biometric(uuid, uuid, uuid, uuid, integer, text, text),
  public.shield_purge_biometric_history() from public, anon, authenticated;
grant execute on function public.shield_reserve_biometric(uuid, uuid, uuid, text, text, text[], integer, integer, uuid),
  public.shield_advance_biometric(uuid, uuid, uuid, uuid, integer, text, jsonb),
  public.shield_enroll_biometric(uuid, uuid, uuid, uuid, integer, text, text),
  public.shield_purge_biometric_history() to service_role;
commit;
