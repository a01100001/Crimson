-- Döngü: schema for exactly one couple (two accounts).
-- Health data is stored ONLY as AES-GCM ciphertext produced on the phone.
-- The server never has the key; it stores opaque ids, ciphertext and timestamps.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- tables

create table public.couples (
  id uuid primary key default gen_random_uuid(),
  salt text not null,                 -- PBKDF2 salt for the shared passphrase (not secret)
  check_iv text not null,             -- encrypted known value, lets a phone verify the passphrase
  check_ct text not null,
  invite_code text unique,            -- one-time code for the second phone, cleared on join
  invite_expires timestamptz,
  feed_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  created_at timestamptz not null default now()
);

create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  role text not null check (role in ('tracker', 'partner')),
  created_at timestamptz not null default now(),
  unique (couple_id, role)
);

create table public.records (
  couple_id uuid not null references public.couples (id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{32}$'),
  kind text not null check (kind in ('period', 'log', 'prefs', 'note', 'moodmsg', 'signal', 'reward', 'art', 'doseEvent', 'jokeState', 'jokeAck')),
  iv text not null check (length(iv) <= 64),
  ct text not null check (length(ct) <= 400000), -- photos for the silhouette are the largest records
  deleted boolean not null default false,
  author uuid not null default auth.uid() references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (couple_id, id)
);
create index records_sync_idx on public.records (couple_id, updated_at);

create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- Opt-in only. Predicted dates with neutral titles, for the calendar feed and
-- reminder pushes. This is the ONE place dates exist in plain text, and only
-- if she turns "Takvim paylaşımı" on in the app.
create table public.calendar_events (
  couple_id uuid not null references public.couples (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('period', 'pms', 'fertile')),
  title text not null check (length(title) <= 80),
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  primary key (couple_id, id)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- pill: daily pill time; pill_nudge: follow-up if not checked in;
  -- pill_partner: heads-up to the other phone if still not checked in (her switch).
  kind text not null check (kind in ('daily', 'period_soon', 'pms_soon', 'pill', 'pill_nudge', 'pill_partner')),
  label text not null default 'Küçük bir hatırlatma' check (length(label) <= 80),
  local_time time not null default '09:00',
  tz text not null default 'Europe/Istanbul',
  offset_days int not null default 2 check (offset_days between 0 and 14),
  offset_minutes int not null default 0 check (offset_minutes between 0 and 720),
  skip_dates date[] not null default '{}', -- e.g. pill-free days, so no reminder is sent
  enabled boolean not null default true,
  last_sent_on date,
  created_at timestamptz not null default now()
);
create index reminders_user_idx on public.reminders (user_id);
create unique index reminders_one_per_kind on public.reminders (user_id, kind);

-- "Checked in today" marks for pill reminders. Only the date: what was
-- taken stays inside the encrypted records.
create table public.pill_checks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  local_date date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, local_date)
);

-- ---------------------------------------------------------------- helpers

create or replace function public.my_couple() returns uuid
language sql stable security definer set search_path = public as $$
  select couple_id from public.members where user_id = auth.uid()
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.couple_id := old.couple_id; -- a row can never move to another couple
  end if;
  return new;
end $$;

create trigger records_touch before insert or update on public.records
  for each row execute function public.touch_updated_at();

create or replace function public.limit_members() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.members where couple_id = new.couple_id) >= 2 then
    raise exception 'Bu çift zaten iki kişi';
  end if;
  return new;
end $$;

create trigger members_limit before insert on public.members
  for each row execute function public.limit_members();

-- ---------------------------------------------------------------- RPCs

create or replace function public.create_couple(p_salt text, p_check_iv text, p_check_ct text, p_role text)
returns table (couple_id uuid, invite_code text)
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_code text := upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 10));
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  if exists (select 1 from public.members m where m.user_id = auth.uid()) then
    raise exception 'Bu hesap zaten bir çifte bağlı';
  end if;
  insert into public.couples (salt, check_iv, check_ct, invite_code, invite_expires)
    values (p_salt, p_check_iv, p_check_ct, v_code, now() + interval '24 hours')
    returning id into v_id;
  insert into public.members (user_id, couple_id, role) values (auth.uid(), v_id, p_role);
  return query select v_id, v_code;
end $$;

create or replace function public.new_invite()
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 10));
  v_couple uuid := public.my_couple();
begin
  if v_couple is null then raise exception 'Çift bulunamadı'; end if;
  if (select count(*) from public.members where couple_id = v_couple) >= 2 then
    raise exception 'Bu çift zaten iki kişi';
  end if;
  update public.couples set invite_code = v_code, invite_expires = now() + interval '24 hours' where id = v_couple;
  return v_code;
end $$;

create or replace function public.join_couple(p_code text, p_role text)
returns table (couple_id uuid, salt text, check_iv text, check_ct text)
language plpgsql security definer set search_path = public as $$
declare
  v_couple public.couples;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  if exists (select 1 from public.members m where m.user_id = auth.uid()) then
    raise exception 'Bu hesap zaten bir çifte bağlı';
  end if;
  select * into v_couple from public.couples c
    where c.invite_code = upper(trim(p_code)) and c.invite_expires > now()
    for update;
  if not found then raise exception 'Davet kodu geçersiz ya da süresi dolmuş'; end if;
  insert into public.members (user_id, couple_id, role) values (auth.uid(), v_couple.id, p_role);
  update public.couples set invite_code = null, invite_expires = null where id = v_couple.id;
  return query select v_couple.id, v_couple.salt, v_couple.check_iv, v_couple.check_ct;
end $$;

create or replace function public.couple_info()
returns table (couple_id uuid, salt text, check_iv text, check_ct text, invite_code text, feed_token text, my_role text, member_count int)
language sql stable security definer set search_path = public as $$
  select c.id, c.salt, c.check_iv, c.check_ct,
         case when c.invite_expires > now() then c.invite_code end,
         c.feed_token,
         (select role from public.members where user_id = auth.uid()),
         (select count(*)::int from public.members where couple_id = c.id)
  from public.couples c where c.id = public.my_couple()
$$;

create or replace function public.rotate_feed_token()
returns text
language sql security definer set search_path = public as $$
  update public.couples set feed_token = encode(extensions.gen_random_bytes(24), 'hex')
  where id = public.my_couple() returning feed_token
$$;

-- Keep-alive target for the scheduled ping; reveals nothing.
create or replace function public.ping() returns text
language sql stable as $$ select 'ok'::text $$;

revoke all on function public.create_couple(text, text, text, text) from public, anon;
revoke all on function public.new_invite() from public, anon;
revoke all on function public.join_couple(text, text) from public, anon;
revoke all on function public.couple_info() from public, anon;
revoke all on function public.rotate_feed_token() from public, anon;
grant execute on function public.create_couple(text, text, text, text) to authenticated;
grant execute on function public.new_invite() to authenticated;
grant execute on function public.join_couple(text, text) to authenticated;
grant execute on function public.couple_info() to authenticated;
grant execute on function public.rotate_feed_token() to authenticated;
grant execute on function public.ping() to anon, authenticated;

-- ---------------------------------------------------------------- RLS

alter table public.couples enable row level security;
alter table public.members enable row level security;
alter table public.records enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.calendar_events enable row level security;
alter table public.reminders enable row level security;
alter table public.pill_checks enable row level security;

-- couples / members: read own couple only; writes happen through RPCs above.
create policy couples_read on public.couples for select to authenticated using (id = public.my_couple());
create policy members_read on public.members for select to authenticated using (couple_id = public.my_couple());

create policy records_read on public.records for select to authenticated
  using (couple_id = public.my_couple());
create policy records_insert on public.records for insert to authenticated
  with check (couple_id = public.my_couple() and author = auth.uid());
create policy records_update on public.records for update to authenticated
  using (couple_id = public.my_couple())
  with check (couple_id = public.my_couple() and author = auth.uid());

create policy push_own on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy events_rw on public.calendar_events for all to authenticated
  using (couple_id = public.my_couple()) with check (couple_id = public.my_couple());

create policy reminders_own on public.reminders for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy pill_checks_own on public.pill_checks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update on public.records to authenticated;
grant select, insert, delete on public.pill_checks to authenticated;
grant select on public.couples, public.members to authenticated;
grant select, insert, update, delete on public.push_subscriptions, public.calendar_events, public.reminders to authenticated;

-- Realtime: partner signals arrive instantly while the app is open.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.records;
  end if;
end $$;
