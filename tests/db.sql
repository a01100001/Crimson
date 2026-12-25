-- Security tests for the schema: run with `npm run test:db`.
\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''bbbbbbbb-0000-0000-0000-000000000002'''
\set C '''cccccccc-0000-0000-0000-000000000003'''
insert into auth.users values (:A), (:B), (:C);

create or replace function pg_temp.expect_error(sql text, label text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    return;
  end;
  raise exception 'FAIL (no error): %', label;
end $$;
grant execute on function pg_temp.expect_error(text, text) to public;

-- ---- A creates the couple
set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);
select set_config('test.code', invite_code, false) from public.create_couple('c2FsdA==', 'iv', 'ct', 'tracker');
insert into public.records (couple_id, id, kind, iv, ct, updated_at)
  values (public.my_couple(), repeat('a', 32), 'log', 'iv', 'ct', '2000-01-01');
do $$ begin
  assert (select count(*) from public.members) = 1, 'A sees one member';
  assert (select updated_at > '2020-01-01' from public.records), 'server sets updated_at';
  perform pg_temp.expect_error($q$ select public.create_couple('x','y','z','tracker') $q$, 'A cannot create a second couple');
  perform pg_temp.expect_error($q$ insert into public.records (couple_id, id, kind, iv, ct) values (public.my_couple(), 'NOT-HEX', 'log', 'iv', 'ct') $q$, 'id format enforced');
  perform pg_temp.expect_error($q$ insert into public.records (couple_id, id, kind, iv, ct) values (public.my_couple(), repeat('b', 32), 'secret', 'iv', 'ct') $q$, 'kind whitelist');
end $$;

-- ---- C is a stranger with an account
select set_config('request.jwt.claim.sub', :C, false);
do $$ begin
  assert (select count(*) from public.records) = 0, 'stranger sees no records';
  assert (select count(*) from public.couples) = 0, 'stranger sees no couple';
  assert (select count(*) from public.couple_info()) = 0, 'stranger gets no couple info';
  perform pg_temp.expect_error($q$ select public.join_couple('WRONGCODE1', 'partner') $q$, 'wrong invite code');
end $$;
-- C cannot write into A's couple even knowing its id
reset role;
select set_config('test.couple', (select id::text from public.couples limit 1), false);
set role authenticated;
select set_config('request.jwt.claim.sub', :C, false);
do $$ begin
  perform pg_temp.expect_error(format($q$ insert into public.records (couple_id, id, kind, iv, ct) values (%L, repeat('c', 32), 'log', 'iv', 'ct') $q$, current_setting('test.couple')), 'stranger cannot insert into couple');
end $$;

-- ---- B joins as partner with the code
select set_config('request.jwt.claim.sub', :B, false);
select * from public.join_couple(lower(current_setting('test.code')), 'partner');
insert into public.records (couple_id, id, kind, iv, ct, author)
  values (public.my_couple(), repeat('d', 32), 'signal', 'iv2', 'ct2', auth.uid());
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/b', 'k', 'a');
do $$ begin
  assert (select count(*) from public.records) = 1, 'B sees his own record, and not her log';
  assert (select count(*) from public.members) = 2, 'B sees two members';
  assert (select invite_code from public.couple_info()) is null, 'code cleared after join';
  assert (select my_role from public.couple_info()) = 'partner', 'role';
  perform pg_temp.expect_error($q$ insert into public.records (couple_id, id, kind, iv, ct, author) values (public.my_couple(), repeat('e', 32), 'log', 'iv', 'ct', 'aaaaaaaa-0000-0000-0000-000000000001') $q$, 'cannot forge author');
end $$;
-- until she says so, he can't change it either; then he can read it
update public.records set ct = 'ct-x', author = auth.uid() where id = repeat('a', 32);
select set_config('request.jwt.claim.sub', :A, false);
do $$ begin assert (select ct from public.records where id = repeat('a', 32)) = 'ct', 'her log is untouched'; end $$;
select public.share_cycle(true);
select set_config('request.jwt.claim.sub', :B, false);
do $$ begin assert (select count(*) from public.records) = 2, 'she said yes: B sees both records'; end $$;
-- B tries to move A's record out of the couple: the trigger pins couple_id
update public.records set couple_id = gen_random_uuid(), ct = 'ct-b', author = auth.uid() where id = repeat('a', 32);
do $$ begin
  assert (select ct from public.records where id = repeat('a', 32)) = 'ct-b', 'update applied';
  assert (select couple_id from public.records where id = repeat('a', 32)) = public.my_couple(), 'couple_id pinned';
end $$;

-- ---- C cannot reuse the code, and the couple is full
select set_config('request.jwt.claim.sub', :C, false);
do $$ begin
  perform pg_temp.expect_error(format($q$ select public.join_couple(%L, 'partner') $q$, current_setting('test.code')), 'code is single-use');
end $$;
reset role;
do $$ begin
  perform pg_temp.expect_error(format($q$ insert into public.members (user_id, couple_id, role) values ('cccccccc-0000-0000-0000-000000000003', %L, 'tracker') $q$, current_setting('test.couple')), 'max two members');
end $$;
set role authenticated;

-- ---- A sees B's signal but not B's push subscription
select set_config('request.jwt.claim.sub', :A, false);
do $$ begin
  assert (select count(*) from public.records where kind = 'signal') = 1, 'A sees signal';
  assert (select count(*) from public.push_subscriptions) = 0, 'A cannot read B push subscription';
  perform pg_temp.expect_error($q$ select public.new_invite() $q$, 'no invite when full');
end $$;

-- ---- anon
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  assert public.ping() = 'ok', 'ping';
  perform pg_temp.expect_error($q$ select * from public.records $q$, 'anon cannot read records');
  perform pg_temp.expect_error($q$ select public.couple_info() $q$, 'anon cannot call couple_info');
end $$;
reset role;

-- ---- pill checks and reminders are per person
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
insert into public.pill_checks (local_date) values ('2026-12-23');
insert into public.reminders (kind, local_time, offset_minutes, skip_dates) values ('pill', '09:00', 0, '{2026-12-28}');
do $$ begin
  perform pg_temp.expect_error($q$ insert into public.reminders (kind) values ('pill') $q$, 'one reminder per kind');
  perform pg_temp.expect_error($q$ insert into public.pill_checks (user_id, local_date) values ('bbbbbbbb-0000-0000-0000-000000000002', '2026-12-23') $q$, 'cannot check in for someone else');
  perform pg_temp.expect_error($q$ insert into public.reminders (kind, offset_minutes) values ('pill_nudge', 9999) $q$, 'offset range');
end $$;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);
do $$ begin
  assert (select count(*) from public.pill_checks) = 0, 'partner cannot read her check-ins';
  assert (select count(*) from public.reminders) = 0, 'partner cannot read her reminders';
end $$;
reset role;

-- ---- Foküs: new record kinds, hellos are per person, the AI counter is server-only
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
insert into public.records (couple_id, id, kind, iv, ct) values (public.my_couple(), repeat('f', 32), 'fokusState', 'iv', 'ct');
insert into public.fokus_nudges (due_at) values (now() + interval '1 hour');
do $$ begin
  perform pg_temp.expect_error($q$ insert into public.records (couple_id, id, kind, iv, ct) values (public.my_couple(), repeat('d', 32), 'nonsense', 'iv', 'ct') $q$, 'unknown kinds are still refused');
  perform pg_temp.expect_error($q$ insert into public.fokus_nudges (user_id, due_at) values ('bbbbbbbb-0000-0000-0000-000000000002', now()) $q$, 'cannot plan a hello for someone else');
  perform pg_temp.expect_error($q$ select public.fokus_ai_tick('aaaaaaaa-0000-0000-0000-000000000001', 100) $q$, 'the counter is not hers to call');
  perform pg_temp.expect_error($q$ select * from public.fokus_ai_use $q$, 'the counter is not readable');
end $$;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);
do $$ begin
  assert (select count(*) from public.fokus_nudges) = 0, 'partner cannot see when he visits';
end $$;
reset role;
do $$ begin
  assert public.fokus_ai_tick('aaaaaaaa-0000-0000-0000-000000000001', 2), 'first use';
  assert public.fokus_ai_tick('aaaaaaaa-0000-0000-0000-000000000001', 2), 'second use';
  assert not public.fokus_ai_tick('aaaaaaaa-0000-0000-0000-000000000001', 2), 'third is over the limit';
end $$;

-- ---- what he sees is hers to decide
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
insert into public.calendar_events (couple_id, id, kind, title, starts_on, ends_on) values (public.my_couple(), 'p0', 'period', 'Quiet days', '2027-02-01', '2027-02-05');
insert into public.records (couple_id, id, kind, iv, ct) select public.my_couple(), md5(k), k, 'iv', 'ct' from unnest(array['period', 'doseEvent', 'jokeState']) k;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);
insert into public.reminders (kind) values ('period_soon');
do $$ begin
  assert (select count(*) from public.records where kind in ('period', 'log', 'doseEvent', 'jokeState')) = 4, 'open: he sees them';
  assert (select count(*) from public.calendar_events) = 1, 'open: he sees the dates';
  assert (select feed_token from public.couple_info()) is not null, 'open: he has the address';
  perform pg_temp.expect_error($q$ select public.share_cycle(true) $q$, 'he cannot answer for her');
  perform pg_temp.expect_error($q$ update public.couples set share_cycle = true $q$, 'nor go round it');
  perform pg_temp.expect_error($q$ select feed_token from public.couples $q$, 'nor read the address from the table');
end $$;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
select public.share_cycle(false);
do $$ begin
  assert (select count(*) from public.records where kind in ('period', 'log', 'doseEvent', 'jokeState')) = 4, 'she always sees her own';
  assert (select count(*) from public.calendar_events) = 1, 'and her own dates';
  assert (select feed_token from public.couple_info()) is not null, 'and her address';
end $$;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);
do $$ begin
  assert (select count(*) from public.records where kind in ('period', 'log', 'doseEvent', 'jokeState')) = 0, 'closed: not one of them';
  assert (select count(*) from public.records where kind = 'signal') = 1, 'closed: the rest is still there';
  assert (select count(*) from public.calendar_events) = 0, 'closed: no dates';
  assert (select feed_token from public.couple_info()) is null, 'closed: no address';
  assert public.rotate_feed_token() is null, 'closed: and no new one';
  assert not (select enabled from public.reminders where kind = 'period_soon'), 'closed: his reminder is off';
  perform pg_temp.expect_error($q$ update public.reminders set enabled = true where kind = 'period_soon' $q$, 'closed: and stays off');
end $$;
-- songs: a box for each couple
insert into storage.objects (bucket_id, name) values ('songs', public.my_couple()::text || '/one');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
do $$ begin
  assert (select count(*) from storage.objects) = 1, 'songs: the other phone gets them';
  perform pg_temp.expect_error($q$ insert into storage.objects (bucket_id, name) values ('songs', gen_random_uuid()::text || '/x') $q$, 'songs: not into somebody else''s folder');
  perform pg_temp.expect_error($q$ insert into storage.objects (bucket_id, name) values ('songs', 'x') $q$, 'songs: not outside a folder');
end $$;
select set_config('request.jwt.claim.sub', 'cccccccc-0000-0000-0000-000000000003', false);
do $$ begin
  assert (select count(*) from storage.objects) = 0, 'songs: a stranger sees none';
end $$;
reset role;
