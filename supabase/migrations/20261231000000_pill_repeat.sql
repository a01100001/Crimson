-- Pill follow-up that repeats until she checks in. Run AFTER the earlier
-- migrations. It only adds columns, can be run twice, and the app and the
-- reminders function keep working before it has been run (one follow-up only).
alter table public.reminders add column if not exists repeat_minutes int not null default 0 check (repeat_minutes between 0 and 240);
alter table public.reminders add column if not exists repeat_max int not null default 0 check (repeat_max between 0 and 8);
alter table public.reminders add column if not exists last_sent_at timestamptz;
alter table public.reminders add column if not exists sent_count int not null default 0;
