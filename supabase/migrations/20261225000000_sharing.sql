-- What he sees of her cycle is hers to decide. Run this AFTER the first two
-- files. It only adds rules, can be run twice, and changes no data.
--
-- Her phone and his answer to the same switch without it. With it the database
-- refuses as well: until she says yes, her cycle, pill, moods and the shared
-- calendar dates are never handed to the other account.

alter table public.couples add column if not exists share_cycle boolean not null default false;

/* May the person who is asking see her cycle? She always may. */
create or replace function public.sees_cycle() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'tracker' or c.share_cycle
    from public.members m join public.couples c on c.id = m.couple_id
    where m.user_id = auth.uid()), false)
$$;

-- Her answer. Only her account can give it.
create or replace function public.share_cycle(p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_couple uuid;
begin
  select couple_id into v_couple from public.members where user_id = auth.uid() and role = 'tracker';
  if v_couple is null then raise exception 'not yours to change'; end if;
  update public.couples set share_cycle = coalesce(p_on, false) where id = v_couple;
  if not coalesce(p_on, false) then
    -- his "before her period" reminders would give it away
    update public.reminders r set enabled = false
      from public.members m
      where m.couple_id = v_couple and m.role = 'partner' and r.user_id = m.user_id and r.kind in ('period_soon', 'pms_soon');
  end if;
end $$;
revoke all on function public.sees_cycle() from public, anon;
revoke all on function public.share_cycle(boolean) from public, anon;
grant execute on function public.sees_cycle() to authenticated;
grant execute on function public.share_cycle(boolean) to authenticated;

drop policy if exists records_read on public.records;
create policy records_read on public.records for select to authenticated
  using (couple_id = public.my_couple() and (kind not in ('period', 'log', 'doseEvent', 'jokeState') or (select public.sees_cycle())));
drop policy if exists records_update on public.records;
create policy records_update on public.records for update to authenticated
  using (couple_id = public.my_couple() and (kind not in ('period', 'log', 'doseEvent', 'jokeState') or (select public.sees_cycle())))
  with check (couple_id = public.my_couple() and author = auth.uid());

drop policy if exists events_rw on public.calendar_events;
create policy events_rw on public.calendar_events for all to authenticated
  using (couple_id = public.my_couple() and (select public.sees_cycle()))
  with check (couple_id = public.my_couple() and (select public.sees_cycle()));

drop policy if exists reminders_own on public.reminders;
create policy reminders_own on public.reminders for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and (kind not in ('period_soon', 'pms_soon') or not enabled or (select public.sees_cycle())));

-- The address of the calendar feed opens the same dates, so it goes by the same rule.
create or replace function public.couple_info()
returns table (couple_id uuid, salt text, check_iv text, check_ct text, invite_code text, feed_token text, my_role text, member_count int)
language sql stable security definer set search_path = public as $$
  select c.id, c.salt, c.check_iv, c.check_ct,
         case when c.invite_expires > now() then c.invite_code end,
         case when public.sees_cycle() then c.feed_token end,
         (select role from public.members where user_id = auth.uid()),
         (select count(*)::int from public.members where couple_id = c.id)
  from public.couples c where c.id = public.my_couple()
$$;
create or replace function public.rotate_feed_token()
returns text
language sql security definer set search_path = public as $$
  update public.couples set feed_token = encode(extensions.gen_random_bytes(24), 'hex')
  where id = public.my_couple() and public.sees_cycle() returning feed_token
$$;
-- Neither the address nor her answer can be read around that function.
revoke select on public.couples from authenticated;
grant select (id, created_at) on public.couples to authenticated;
