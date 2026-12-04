-- ════════════════════════════════════════════════════════════════════
-- 001_init.sql — GPT / micro-task reward platform
--
-- Money model
--   * All balances are integer POINTS (default 100 points = $1.00).
--   * profiles.pending_points   — earned, still inside the anti-fraud hold.
--   * profiles.available_points — verified, can be cashed out.
--   * Every balance change writes a row to point_transactions (the ledger).
--
-- Security model
--   * RLS is enabled on every table.
--   * Clients can SELECT their own rows only. No client INSERT/UPDATE/DELETE.
--   * Every balance or withdrawal mutation goes through a SECURITY DEFINER
--     function below, which locks the profile row (SELECT … FOR UPDATE).
-- ════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────
-- 0. Settings (single row; the database is the source of truth)
-- ────────────────────────────────────────────────────────────────────
create table public.app_settings (
  id                        boolean primary key default true
                            constraint app_settings_singleton check (id),
  points_per_usd            integer not null default 100  check (points_per_usd > 0),
  min_cashout_points        bigint  not null default 500  check (min_cashout_points > 0),
  pending_hold_hours        integer not null default 48   check (pending_hold_hours >= 0),
  -- Credits at or below this size skip the hold (0 = every credit is held).
  instant_credit_max_points bigint  not null default 0    check (instant_credit_max_points >= 0),
  -- Referrer earns this % of the referee's credited points (held like any credit).
  referral_bonus_percent    numeric(5,2) not null default 10
                            check (referral_bonus_percent between 0 and 100),
  updated_at                timestamptz not null default now()
);

insert into public.app_settings default values;

-- ────────────────────────────────────────────────────────────────────
-- 1. Tables
-- ────────────────────────────────────────────────────────────────────
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  email            text not null,
  role             text not null default 'user' check (role in ('user', 'admin')),
  available_points bigint not null default 0 check (available_points >= 0),
  pending_points   bigint not null default 0 check (pending_points >= 0),
  daily_streak     integer not null default 0 check (daily_streak >= 0),
  last_active_date date,
  referral_code    text not null unique,
  referred_by      uuid references public.profiles (id) on delete set null,
  utm_source       text,
  utm_medium       text,
  utm_campaign     text,
  is_flagged       boolean not null default false,
  flag_reason      text,
  created_at       timestamptz not null default now()
);

create index profiles_referred_by_idx on public.profiles (referred_by);

create table public.point_transactions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  provider         text not null,
  -- Provider's transaction id. Unique per provider → idempotent postbacks.
  external_tx_id   text,
  type             text not null check (type in (
                     'earn_pending', 'earn_available', 'release_pending',
                     'reversal', 'withdraw_lock', 'withdraw_refund', 'referral_bonus')),
  -- Signed: positive adds to a bucket, negative removes from one.
  points           bigint not null,
  gross_payout_usd numeric(10,4),
  status           text not null default 'completed'
                   check (status in ('completed', 'reversed', 'pending')),
  -- For held credits: when the hold ends and the points can move to available.
  release_at       timestamptz,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  constraint point_transactions_provider_tx_unique unique (provider, external_tx_id)
);

create index point_transactions_user_created_idx on public.point_transactions (user_id, created_at desc);
create index point_transactions_pending_idx on public.point_transactions (release_at)
  where status = 'pending';

create table public.withdrawals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  paypal_email text not null,
  points       bigint not null check (points > 0),
  amount_usd   numeric(10,2) not null check (amount_usd > 0),
  status       text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  admin_note   text,
  processed_by uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  processed_at timestamptz
);

create index withdrawals_user_created_idx on public.withdrawals (user_id, created_at desc);
create index withdrawals_status_idx on public.withdrawals (status, created_at);
-- At most one in-flight cashout per user.
create unique index withdrawals_one_pending_per_user on public.withdrawals (user_id)
  where status = 'pending';

create table public.postback_logs (
  id              uuid primary key default gen_random_uuid(),
  provider        text not null,
  external_tx_id  text,
  raw_payload     jsonb not null default '{}'::jsonb,
  signature_valid boolean not null default false,
  processed       boolean not null default false,
  message         text not null default '',
  ip              text,
  created_at      timestamptz not null default now()
);

create index postback_logs_created_idx on public.postback_logs (created_at desc);
create index postback_logs_tx_idx on public.postback_logs (provider, external_tx_id);

-- ────────────────────────────────────────────────────────────────────
-- 2. Helpers
-- ────────────────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- True when called with the service role key (server-side only), or from a
-- direct database session such as the Supabase SQL editor.
-- NB: uses session_user, not current_user — inside SECURITY DEFINER
-- functions current_user is always the function owner.
create or replace function public._is_service_role()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or session_user in ('postgres', 'supabase_admin');
$$;

create or replace function public._settings()
returns public.app_settings
language sql
stable
set search_path = ''
as $$
  select * from public.app_settings where id;
$$;

create or replace function public.generate_referral_code()
returns text
language plpgsql
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- no 0/O/1/I/L
  code text;
begin
  loop
    code := '';
    for i in 1..8 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where referral_code = code);
  end loop;
  return code;
end;
$$;

-- ────────────────────────────────────────────────────────────────────
-- 3. New user → profile (with referral + UTM capture)
--    The app passes { ref, utm_source, utm_medium, utm_campaign } as
--    user metadata on signUp / signInWithOtp.
-- ────────────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref_code text := upper(nullif(btrim(new.raw_user_meta_data ->> 'ref'), ''));
  v_referrer uuid;
begin
  if v_ref_code is not null then
    select p.id into v_referrer from public.profiles p where p.referral_code = v_ref_code;
  end if;

  insert into public.profiles (id, email, referral_code, referred_by, utm_source, utm_medium, utm_campaign)
  values (
    new.id,
    coalesce(new.email, ''),
    public.generate_referral_code(),
    v_referrer,
    left(nullif(btrim(new.raw_user_meta_data ->> 'utm_source'), ''), 100),
    left(nullif(btrim(new.raw_user_meta_data ->> 'utm_medium'), ''), 100),
    left(nullif(btrim(new.raw_user_meta_data ->> 'utm_campaign'), ''), 100)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in step when a user changes their login email.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- ────────────────────────────────────────────────────────────────────
-- 4. Ledger internals (not callable by clients)
-- ────────────────────────────────────────────────────────────────────

-- Move one held credit (earn_pending / referral_bonus) from pending → available.
create or replace function public._release_transaction(p_tx_id uuid, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx public.point_transactions;
begin
  select * into v_tx from public.point_transactions where id = p_tx_id for update;
  if not found or v_tx.status <> 'pending'
     or v_tx.type not in ('earn_pending', 'referral_bonus') then
    return false;
  end if;

  perform 1 from public.profiles where id = v_tx.user_id for update;

  update public.profiles
     set pending_points   = greatest(pending_points - v_tx.points, 0),
         available_points = available_points + v_tx.points
   where id = v_tx.user_id;

  update public.point_transactions set status = 'completed' where id = v_tx.id;

  insert into public.point_transactions (user_id, provider, type, points, status, metadata)
  values (v_tx.user_id, v_tx.provider, 'release_pending', v_tx.points, 'completed',
          jsonb_build_object('source_tx_id', v_tx.id, 'reason', p_reason));
  return true;
end;
$$;

-- Reverse one credit. Takes points back from whichever bucket holds them.
-- If the user already spent them, takes what is available, records the
-- shortfall and flags the account for review (balances never go negative).
create or replace function public._reverse_transaction(p_tx_id uuid, p_reason text, p_metadata jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx        public.point_transactions;
  v_profile   public.profiles;
  v_taken     bigint;
  v_shortfall bigint := 0;
begin
  select * into v_tx from public.point_transactions where id = p_tx_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'unknown_tx');
  end if;
  if v_tx.status = 'reversed' then
    return jsonb_build_object('ok', true, 'code', 'duplicate', 'transaction_id', v_tx.id);
  end if;
  if v_tx.type not in ('earn_pending', 'earn_available', 'referral_bonus') then
    return jsonb_build_object('ok', false, 'code', 'not_reversible');
  end if;

  select * into v_profile from public.profiles where id = v_tx.user_id for update;

  if v_tx.status = 'pending' then
    v_taken := least(v_tx.points, v_profile.pending_points);
    update public.profiles set pending_points = pending_points - v_taken where id = v_tx.user_id;
  else
    v_taken := least(v_tx.points, v_profile.available_points);
    update public.profiles set available_points = available_points - v_taken where id = v_tx.user_id;
  end if;

  v_shortfall := v_tx.points - v_taken;
  if v_shortfall > 0 then
    update public.profiles
       set is_flagged  = true,
           flag_reason = coalesce(flag_reason || '; ', '')
                         || format('Reversal shortfall of %s pts on %s', v_shortfall, v_tx.id)
     where id = v_tx.user_id;
  end if;

  update public.point_transactions set status = 'reversed' where id = v_tx.id;

  insert into public.point_transactions (user_id, provider, type, points, status, metadata)
  values (v_tx.user_id, v_tx.provider, 'reversal', -v_taken, 'completed',
          coalesce(p_metadata, '{}'::jsonb) || jsonb_build_object(
            'original_tx_id', v_tx.id,
            'original_external_tx_id', v_tx.external_tx_id,
            'from_bucket', case when v_tx.status = 'pending' then 'pending' else 'available' end,
            'shortfall', v_shortfall,
            'reason', p_reason));

  return jsonb_build_object('ok', true, 'code', 'reversed', 'transaction_id', v_tx.id,
                            'points_taken', v_taken, 'shortfall', v_shortfall);
end;
$$;

-- ────────────────────────────────────────────────────────────────────
-- 5. Postback processing (service role only — called by /api/postback)
-- ────────────────────────────────────────────────────────────────────
create or replace function public.process_postback(
  p_provider       text,
  p_external_tx_id text,
  p_user_id        uuid,
  p_points         bigint,
  p_payout_usd     numeric,
  p_action         text,            -- 'credit' | 'reversal'
  p_metadata       jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s           public.app_settings := public._settings();
  v_profile   public.profiles;
  v_existing  public.point_transactions;
  v_tx        public.point_transactions;
  v_held      boolean;
  v_release   timestamptz;
  v_bonus     bigint;
  v_ref_tx    public.point_transactions;
  v_result    jsonb;
begin
  if not public._is_service_role() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_action not in ('credit', 'reversal') then
    return jsonb_build_object('ok', false, 'code', 'invalid_action');
  end if;
  if coalesce(btrim(p_external_tx_id), '') = '' then
    return jsonb_build_object('ok', false, 'code', 'missing_tx_id');
  end if;

  -- Lock the user first: serialises concurrent callbacks for the same user,
  -- so a duplicate arriving in parallel sees the first insert after it commits.
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'unknown_user');
  end if;

  select * into v_existing from public.point_transactions
   where provider = p_provider and external_tx_id = p_external_tx_id;

  -- ── Reversal / chargeback ──
  if p_action = 'reversal' then
    if v_existing.id is null then
      return jsonb_build_object('ok', false, 'code', 'unknown_tx');
    end if;
    v_result := public._reverse_transaction(v_existing.id, 'provider_reversal', p_metadata);

    -- Claw back the referrer's bonus that came from this credit, if any.
    select * into v_ref_tx from public.point_transactions
     where provider = 'referral' and external_tx_id = p_provider || ':' || p_external_tx_id;
    if v_ref_tx.id is not null then
      perform public._reverse_transaction(v_ref_tx.id, 'referee_reversal', '{}'::jsonb);
    end if;
    return v_result;
  end if;

  -- ── Credit ──
  if v_existing.id is not null then
    return jsonb_build_object('ok', true, 'code', 'duplicate', 'transaction_id', v_existing.id);
  end if;
  if p_points is null or p_points <= 0 then
    return jsonb_build_object('ok', false, 'code', 'invalid_points');
  end if;

  v_held := s.pending_hold_hours > 0
            and (p_points > s.instant_credit_max_points or v_profile.is_flagged);
  v_release := case when v_held then now() + make_interval(hours => s.pending_hold_hours) end;

  begin
    insert into public.point_transactions
      (user_id, provider, external_tx_id, type, points, gross_payout_usd, status, release_at, metadata)
    values
      (p_user_id, p_provider, p_external_tx_id,
       case when v_held then 'earn_pending' else 'earn_available' end,
       p_points, p_payout_usd,
       case when v_held then 'pending' else 'completed' end,
       v_release, coalesce(p_metadata, '{}'::jsonb))
    returning * into v_tx;
  exception when unique_violation then
    return jsonb_build_object('ok', true, 'code', 'duplicate');
  end;

  if v_held then
    update public.profiles set pending_points = pending_points + p_points where id = p_user_id;
  else
    update public.profiles set available_points = available_points + p_points where id = p_user_id;
  end if;

  -- Referral bonus for whoever invited this user. Always held for review.
  if v_profile.referred_by is not null and s.referral_bonus_percent > 0 then
    v_bonus := floor(p_points * s.referral_bonus_percent / 100);
    if v_bonus > 0 then
      perform 1 from public.profiles where id = v_profile.referred_by for update;
      insert into public.point_transactions
        (user_id, provider, external_tx_id, type, points, status, release_at, metadata)
      values
        (v_profile.referred_by, 'referral', p_provider || ':' || p_external_tx_id,
         'referral_bonus', v_bonus,
         case when s.pending_hold_hours > 0 then 'pending' else 'completed' end,
         case when s.pending_hold_hours > 0 then now() + make_interval(hours => s.pending_hold_hours) end,
         jsonb_build_object('source_tx_id', v_tx.id, 'referee_id', p_user_id))
      on conflict (provider, external_tx_id) do nothing;

      if found then
        if s.pending_hold_hours > 0 then
          update public.profiles set pending_points = pending_points + v_bonus where id = v_profile.referred_by;
        else
          update public.profiles set available_points = available_points + v_bonus where id = v_profile.referred_by;
        end if;
      end if;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'code', 'credited', 'transaction_id', v_tx.id,
                            'bucket', case when v_held then 'pending' else 'available' end,
                            'release_at', v_release);
end;
$$;

-- ────────────────────────────────────────────────────────────────────
-- 6. User-facing RPCs (authenticated)
-- ────────────────────────────────────────────────────────────────────

-- Atomically lock points and open a PayPal cashout request.
create or replace function public.request_withdrawal(p_points bigint, p_paypal_email text)
returns public.withdrawals
language plpgsql
security definer
set search_path = ''
as $$
declare
  s        public.app_settings := public._settings();
  v_uid    uuid := auth.uid();
  v_email  text := lower(btrim(coalesce(p_paypal_email, '')));
  v_prof   public.profiles;
  v_amount numeric(10,2);
  v_w      public.withdrawals;
begin
  if v_uid is null then
    raise exception 'You need to be signed in.' using errcode = '28000';
  end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' or length(v_email) > 254 then
    raise exception 'Enter a valid PayPal email address.' using errcode = '22023';
  end if;
  if p_points is null or p_points < s.min_cashout_points then
    raise exception 'The minimum cashout is % points.', s.min_cashout_points using errcode = '22023';
  end if;

  select * into v_prof from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profile not found.' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.withdrawals where user_id = v_uid and status = 'pending') then
    raise exception 'You already have a cashout in the queue. You can request another once it is processed.'
      using errcode = '22023';
  end if;
  if v_prof.available_points < p_points then
    raise exception 'You only have % points available.', v_prof.available_points using errcode = '22023';
  end if;

  v_amount := floor(p_points::numeric * 100 / s.points_per_usd) / 100;
  if v_amount <= 0 then
    raise exception 'Amount is too small.' using errcode = '22023';
  end if;

  insert into public.withdrawals (user_id, paypal_email, points, amount_usd)
  values (v_uid, v_email, p_points, v_amount)
  returning * into v_w;

  update public.profiles set available_points = available_points - p_points where id = v_uid;

  insert into public.point_transactions (user_id, provider, type, points, status, metadata)
  values (v_uid, 'paypal', 'withdraw_lock', -p_points, 'completed',
          jsonb_build_object('withdrawal_id', v_w.id, 'amount_usd', v_amount));

  return v_w;
end;
$$;

-- Daily streak. Counts calendar days (UTC) with at least one visit.
create or replace function public.touch_daily_streak()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_prof  public.profiles;
begin
  if v_uid is null then return 0; end if;
  select * into v_prof from public.profiles where id = v_uid for update;
  if not found then return 0; end if;
  if v_prof.last_active_date = v_today then
    return v_prof.daily_streak;
  end if;

  update public.profiles
     set daily_streak = case when v_prof.last_active_date = v_today - 1 then daily_streak + 1 else 1 end,
         last_active_date = v_today
   where id = v_uid
  returning daily_streak into v_prof.daily_streak;
  return v_prof.daily_streak;
end;
$$;

-- Lets a user settle their own matured holds without waiting for a cron.
-- Only releases holds whose time is up, and never for flagged accounts.
create or replace function public.release_my_matured_points()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_count integer := 0;
  r       record;
begin
  if v_uid is null then return 0; end if;
  if exists (select 1 from public.profiles where id = v_uid and is_flagged) then return 0; end if;

  for r in
    select id from public.point_transactions
     where user_id = v_uid and status = 'pending' and release_at <= now()
     order by release_at
  loop
    if public._release_transaction(r.id, 'hold_matured') then v_count := v_count + 1; end if;
  end loop;
  return v_count;
end;
$$;

create or replace function public.my_referral_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.profiles where referred_by = auth.uid();
$$;

-- Public payout ticker: recent paid withdrawals with masked emails only.
create or replace function public.recent_payouts(p_limit integer default 12)
returns table (masked_email text, amount_usd numeric, paid_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select
    left(split_part(w.paypal_email, '@', 1), 1) || '***@' || split_part(w.paypal_email, '@', 2),
    w.amount_usd,
    w.processed_at
  from public.withdrawals w
  where w.status = 'paid' and w.processed_at is not null
  order by w.processed_at desc
  limit least(greatest(coalesce(p_limit, 12), 1), 50);
$$;

-- ────────────────────────────────────────────────────────────────────
-- 7. Admin RPCs (check is_admin() inside; also allowed for service role)
-- ────────────────────────────────────────────────────────────────────
create or replace function public._assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() or public._is_service_role()) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.admin_mark_withdrawal_paid(p_withdrawal_id uuid, p_note text default null)
returns public.withdrawals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_w public.withdrawals;
begin
  perform public._assert_admin();
  select * into v_w from public.withdrawals where id = p_withdrawal_id for update;
  if not found then raise exception 'Withdrawal not found.' using errcode = 'P0002'; end if;
  if v_w.status <> 'pending' then
    raise exception 'This request is already %.', v_w.status using errcode = '22023';
  end if;

  update public.withdrawals
     set status = 'paid', processed_at = now(), processed_by = auth.uid(),
         admin_note = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_withdrawal_id
  returning * into v_w;
  return v_w;
end;
$$;

create or replace function public.admin_reject_withdrawal(p_withdrawal_id uuid, p_reason text)
returns public.withdrawals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_w public.withdrawals;
begin
  perform public._assert_admin();
  if coalesce(btrim(p_reason), '') = '' then
    raise exception 'A rejection reason is required.' using errcode = '22023';
  end if;

  select * into v_w from public.withdrawals where id = p_withdrawal_id for update;
  if not found then raise exception 'Withdrawal not found.' using errcode = 'P0002'; end if;
  if v_w.status <> 'pending' then
    raise exception 'This request is already %.', v_w.status using errcode = '22023';
  end if;

  perform 1 from public.profiles where id = v_w.user_id for update;

  update public.withdrawals
     set status = 'rejected', processed_at = now(), processed_by = auth.uid(),
         admin_note = btrim(p_reason)
   where id = p_withdrawal_id
  returning * into v_w;

  update public.profiles set available_points = available_points + v_w.points where id = v_w.user_id;

  insert into public.point_transactions (user_id, provider, type, points, status, metadata)
  values (v_w.user_id, 'paypal', 'withdraw_refund', v_w.points, 'completed',
          jsonb_build_object('withdrawal_id', v_w.id, 'reason', btrim(p_reason)));
  return v_w;
end;
$$;

-- Release every matured hold (skips flagged accounts). Returns count released.
create or replace function public.admin_release_matured()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
  r record;
begin
  perform public._assert_admin();
  for r in
    select t.id from public.point_transactions t
      join public.profiles p on p.id = t.user_id
     where t.status = 'pending' and t.release_at <= now() and not p.is_flagged
     order by t.release_at
  loop
    if public._release_transaction(r.id, 'admin_bulk_release') then v_count := v_count + 1; end if;
  end loop;
  return v_count;
end;
$$;

-- Release one hold now, regardless of its release time.
create or replace function public.admin_release_transaction(p_tx_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._assert_admin();
  return public._release_transaction(p_tx_id, 'admin_manual_release');
end;
$$;

create or replace function public.admin_reverse_transaction(p_tx_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._assert_admin();
  return public._reverse_transaction(p_tx_id, coalesce(nullif(btrim(p_reason), ''), 'admin_reversal'), '{}'::jsonb);
end;
$$;

create or replace function public.admin_set_user_flag(p_user_id uuid, p_flagged boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._assert_admin();
  update public.profiles
     set is_flagged = p_flagged,
         flag_reason = case when p_flagged then nullif(btrim(coalesce(p_reason, '')), '') else null end
   where id = p_user_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────
-- 8. Row Level Security
-- ────────────────────────────────────────────────────────────────────
alter table public.app_settings       enable row level security;
alter table public.profiles           enable row level security;
alter table public.point_transactions enable row level security;
alter table public.withdrawals        enable row level security;
alter table public.postback_logs      enable row level security;

create policy "settings are public"
  on public.app_settings for select to anon, authenticated using (true);

create policy "users read own profile"
  on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "admins read all profiles"
  on public.profiles for select to authenticated using ((select public.is_admin()));

create policy "users read own transactions"
  on public.point_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy "admins read all transactions"
  on public.point_transactions for select to authenticated using ((select public.is_admin()));

create policy "users read own withdrawals"
  on public.withdrawals for select to authenticated using (user_id = (select auth.uid()));
create policy "admins read all withdrawals"
  on public.withdrawals for select to authenticated using ((select public.is_admin()));

create policy "admins read postback logs"
  on public.postback_logs for select to authenticated using ((select public.is_admin()));

-- No INSERT / UPDATE / DELETE policies exist, and we also revoke the
-- privileges outright so a future permissive policy can't open a hole.
revoke insert, update, delete, truncate on
  public.app_settings, public.profiles, public.point_transactions,
  public.withdrawals, public.postback_logs
from anon, authenticated;

revoke all on public.postback_logs from anon;

-- ────────────────────────────────────────────────────────────────────
-- 9. Function privileges
--    Supabase grants EXECUTE to anon/authenticated by default; lock down.
-- ────────────────────────────────────────────────────────────────────
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_admin()                               to authenticated;
grant execute on function public.recent_payouts(integer)                  to anon, authenticated;
grant execute on function public.request_withdrawal(bigint, text)         to authenticated;
grant execute on function public.touch_daily_streak()                     to authenticated;
grant execute on function public.release_my_matured_points()              to authenticated;
grant execute on function public.my_referral_count()                      to authenticated;
grant execute on function public.admin_mark_withdrawal_paid(uuid, text)   to authenticated;
grant execute on function public.admin_reject_withdrawal(uuid, text)      to authenticated;
grant execute on function public.admin_release_matured()                  to authenticated;
grant execute on function public.admin_release_transaction(uuid)          to authenticated;
grant execute on function public.admin_reverse_transaction(uuid, text)    to authenticated;
grant execute on function public.admin_set_user_flag(uuid, boolean, text) to authenticated;

grant execute on function public.process_postback(text, text, uuid, bigint, numeric, text, jsonb) to service_role;

-- Functions created later in this schema should not be public by default.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
