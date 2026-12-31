// Called every 15 minutes by pg_cron (see supabase/cron.sql) with x-cron-secret.
// Sends due reminders as discreet pushes.
import { adminClient, json, sendAll } from '../_shared/env.ts';
import { HELLO_LATE_MS, isDue, reminderPayload, type EventRow, type ReminderRow } from '../_shared/logic.ts';

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return json({ error: 'forbidden' }, 403);

  const admin = adminClient();
  const now = new Date();
  const { data: reminders } = await admin.from('reminders').select('*').eq('enabled', true);
  let sent = 0;
  for (const r of (reminders ?? []) as ReminderRow[]) {
    let events: EventRow[] = [];
    if (r.kind === 'period_soon' || r.kind === 'pms_soon') {
      const { data: m } = await admin.from('members').select('couple_id').eq('user_id', r.user_id).maybeSingle();
      if (m) {
        const { data: ev } = await admin.from('calendar_events').select('kind, starts_on').eq('couple_id', m.couple_id);
        events = (ev ?? []) as EventRow[];
      }
    }
    let checked = false;
    if (r.kind.startsWith('pill')) {
      const { localDate } = isDue({ ...r, enabled: false }, now, []);
      const { data: c } = await admin.from('pill_checks').select('local_date').eq('user_id', r.user_id).eq('local_date', localDate).maybeSingle();
      checked = !!c;
    }
    const { due, localDate, again } = isDue(r, now, events, checked);
    if (!due) continue;
    // pill_partner goes to the other phone; everything else to the owner.
    let targets = [r.user_id];
    if (r.kind === 'pill_partner') {
      const { data: m } = await admin.from('members').select('couple_id').eq('user_id', r.user_id).maybeSingle();
      const { data: others } = m ? await admin.from('members').select('user_id').eq('couple_id', m.couple_id).neq('user_id', r.user_id) : { data: [] };
      targets = (others ?? []).map((o) => o.user_id);
    }
    if (!targets.length) continue;
    const { data: subs } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').in('user_id', targets);
    sent += await sendAll(admin, subs ?? [], reminderPayload(r.kind, r.label));
    await admin.from('reminders').update({ last_sent_on: localDate }).eq('id', r.id);
    // Kept apart: before 20261231000000_pill_repeat.sql has run these columns
    // don't exist, and the line above must still go through.
    const { error: e2 } = await admin.from('reminders').update({ last_sent_at: now.toISOString(), sent_count: again ? (r.sent_count ?? 1) + 1 : 1 }).eq('id', r.id);
    if (e2 && !again) console.error('repeat columns', e2.message);
  }

  // Foküs saying hello. Kept apart and last: whatever goes wrong here, the
  // pill reminders above have already gone out.
  try {
    const { data: due } = await admin
      .from('fokus_nudges')
      .select('id, user_id')
      .is('sent_at', null)
      .lte('due_at', now.toISOString())
      .gte('due_at', new Date(now.getTime() - HELLO_LATE_MS).toISOString());
    const said = new Set<string>();
    for (const n of due ?? []) {
      await admin.from('fokus_nudges').update({ sent_at: now.toISOString() }).eq('id', n.id);
      if (said.has(n.user_id)) continue; // one hello at a time
      said.add(n.user_id);
      const { data: subs } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', n.user_id);
      sent += await sendAll(admin, subs ?? [], { k: 'fokus' });
    }
    await admin.from('fokus_nudges').delete().lt('due_at', new Date(now.getTime() - 7 * 86_400_000).toISOString());
  } catch (e) {
    console.error('hello failed', (e as Error).message);
  }
  return json({ sent });
});
