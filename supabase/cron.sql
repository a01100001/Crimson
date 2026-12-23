-- Run ONCE in the Supabase SQL editor after deploying the edge functions.
-- Replace the two placeholders first:
--   <PROJECT_REF>  your project ref (the part before .supabase.co)
--   <CRON_SECRET>  the same value you set with `supabase secrets set CRON_SECRET=...`
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'dongu-reminders',
  '*/15 * * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  );
  $$
);
