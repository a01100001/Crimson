// Called hourly by pg_cron (see supabase/cron.sql) with x-cron-secret.
// Sends due reminders as discreet pushes.
import { adminClient, json, sendAll } from '../_shared/env.ts';
import { isDue, type EventRow, type ReminderRow } from '../_shared/logic.ts';

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return json({ error: 'forbidden' }, 403);

  const admin = adminClient();
  const now = new Date();
  const { data: reminders } = await admin.from('reminders').select('*').eq('enabled', true);
  let sent = 0;
  for (const r of (reminders ?? []) as ReminderRow[]) {
    let events: EventRow[] = [];
    if (r.kind !== 'daily') {
      const { data: m } = await admin.from('members').select('couple_id').eq('user_id', r.user_id).maybeSingle();
      if (m) {
        const { data: ev } = await admin.from('calendar_events').select('kind, starts_on').eq('couple_id', m.couple_id);
        events = (ev ?? []) as EventRow[];
      }
    }
    const { due, localDate } = isDue(r, now, events);
    if (!due) continue;
    const { data: subs } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', r.user_id);
    sent += await sendAll(admin, subs ?? [], { k: 'reminder', l: r.label });
    await admin.from('reminders').update({ last_sent_on: localDate }).eq('id', r.id);
  }
  return json({ sent });
});
