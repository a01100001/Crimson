// POST { signalId, kind?, h? } with the user's session. Sends a discreet push to the
// OTHER member of the couple. The push carries no health data at all; the
// phone picks a line of its own (h is a code that means nothing here) and the real content is read from the
// encrypted record when the app is opened.
// POST { test: endpoint } sends one to the caller's own phone, and only there.
import { adminClient, cors, json, sendAll, userClient } from '../_shared/env.ts';
import { PARTNER_PUSH_KINDS, partnerPayload, withinRate, type PushKind } from '../_shared/logic.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const user = userClient(req);
  const { data: auth } = await user.auth.getUser();
  if (!auth?.user) return json({ error: 'auth' }, 401);

  let body: { signalId?: string; kind?: PushKind; h?: string; test?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'body' }, 400);
  }
  if (typeof body.test === 'string') {
    const admin = adminClient();
    const { data: mine } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', auth.user.id).eq('endpoint', body.test);
    return json({ sent: await sendAll(admin, mine ?? [], { k: 'test' }) });
  }
  if (!body.signalId || !/^[0-9a-f]{32}$/.test(body.signalId)) return json({ error: 'signalId' }, 400);
  const kind: PushKind = body.kind && PARTNER_PUSH_KINDS.includes(body.kind) ? body.kind : 'signal';

  // RLS on the user's own client proves the signal is in their couple.
  const { data: sig } = await user
    .from('records')
    .select('couple_id, author, kind, updated_at')
    .eq('id', body.signalId)
    .eq('kind', 'signal')
    .maybeSingle();
  if (!sig || sig.author !== auth.user.id) return json({ error: 'signal' }, 404);

  const admin = adminClient();
  const { data: recent } = await admin
    .from('records')
    .select('updated_at')
    .eq('couple_id', sig.couple_id)
    .eq('kind', 'signal')
    .eq('author', auth.user.id)
    .gte('updated_at', new Date(Date.now() - 3_600_000).toISOString());
  if (!withinRate((recent ?? []).map((r) => r.updated_at), new Date(), 30)) return json({ error: 'rate' }, 429);

  const { data: others } = await admin.from('members').select('user_id').eq('couple_id', sig.couple_id).neq('user_id', auth.user.id);
  const ids = (others ?? []).map((m) => m.user_id);
  if (!ids.length) return json({ sent: 0 });
  const { data: subs } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').in('user_id', ids);
  const sent = await sendAll(admin, subs ?? [], partnerPayload(kind, body.h));
  return json({ sent });
});
