// GET ?t=<feed token>  ->  text/calendar
// Subscribe to this URL from Google Calendar, Outlook or Teams.
// Only events she chose to share, with neutral titles, are in it.
import { adminClient } from '../_shared/env.ts';
import { buildIcs } from '../_shared/ics.ts';

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const token = url.searchParams.get('t') ?? '';
  if (!/^[0-9a-f]{48}$/.test(token)) return new Response('not found', { status: 404 });
  const admin = adminClient();
  const { data: couple } = await admin.from('couples').select('id').eq('feed_token', token).maybeSingle();
  if (!couple) return new Response('not found', { status: 404 });
  const { data: events } = await admin
    .from('calendar_events')
    .select('id, title, starts_on, ends_on')
    .eq('couple_id', couple.id);
  const body = buildIcs(events ?? [], Deno.env.get('FEED_NAME') ?? 'Takvim');
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Cache-Control': 'private, max-age=3600',
      'X-Robots-Tag': 'noindex',
    },
  });
});
