-- Foküs. Run this AFTER 20261223000000_init.sql. It only adds things, can be
-- run twice, and nothing in the app stops working until it has been run.

-- New kinds of encrypted records (his memory, Ata's lines and notes, the
-- family file, their own pictures and their song).
alter table public.records drop constraint if exists records_kind_check;
alter table public.records add constraint records_kind_check check (kind in (
  'period', 'log', 'prefs', 'note', 'moodmsg', 'signal', 'reward', 'art', 'doseEvent', 'jokeState', 'jokeAck',
  'fokusState', 'fokusLine', 'fokusGift', 'fokusPack', 'fokusImage', 'fokusSong'));

-- "Say hello at this time." The phone plans these a few days ahead. A row says
-- when and nothing else: not what for, not why, not what he will say.
create table if not exists public.fokus_nudges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  due_at timestamptz not null,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, due_at)
);
create index if not exists fokus_nudges_due_idx on public.fokus_nudges (due_at) where sent_at is null;

-- How many times a day the optional AI chat was used. No words are stored.
create table if not exists public.fokus_ai_use (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);

alter table public.fokus_nudges enable row level security;
alter table public.fokus_ai_use enable row level security;
drop policy if exists fokus_nudges_own on public.fokus_nudges;
create policy fokus_nudges_own on public.fokus_nudges for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.fokus_nudges to authenticated;

-- Counts one use and says whether it is still within the day's limit.
-- Only the server may call it.
create or replace function public.fokus_ai_tick(p_user uuid, p_max int) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v int;
begin
  insert into public.fokus_ai_use as u (user_id, day, n) values (p_user, (now() at time zone 'utc')::date, 1)
    on conflict (user_id, day) do update set n = u.n + 1
    returning n into v;
  return v <= p_max;
end $$;
revoke all on function public.fokus_ai_tick(uuid, int) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.fokus_ai_tick(uuid, int) to service_role;
    grant select, update, delete on public.fokus_nudges to service_role;
  end if;
end $$;
