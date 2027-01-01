// POST { kind: 'pack' | 'check' | 'leaflet', image: data:image/jpeg;base64,… }
// with the user's session. Reads one photo of her pill pack or leaflet and
// sends back what it saw, for the phone to show her as a proposal.
// OFF until these secrets exist: FOKUS_AI_URL (…/chat/completions, a service
// that takes pictures), FOKUS_AI_KEY, FOKUS_AI_MODEL. The photo is passed on
// once and never stored or logged here.
import { adminClient, cors, json, userClient } from '../_shared/env.ts';
import { reasoningFor } from '../_shared/logic.ts';
import { cleanRequest, DAILY_PHOTOS, promptFor, readJson } from '../_shared/pillPhoto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const url = Deno.env.get('FOKUS_AI_URL');
  const key = Deno.env.get('FOKUS_AI_KEY');
  const model = Deno.env.get('FOKUS_AI_VISION_MODEL') || Deno.env.get('FOKUS_AI_MODEL');
  if (!url || !model || !url.startsWith('https://')) return json({ error: 'off' }, 501);

  const { data: auth } = await userClient(req).auth.getUser();
  if (!auth?.user) return json({ error: 'auth' }, 401);
  const admin = adminClient();
  const { data: member } = await admin.from('members').select('user_id').eq('user_id', auth.user.id).maybeSingle();
  if (!member) return json({ error: 'auth' }, 403);

  let body;
  try {
    body = cleanRequest(await req.json());
  } catch {
    body = null;
  }
  if (!body) return json({ error: 'body' }, 400);
  const { data: ok } = await admin.rpc('fokus_ai_tick', { p_user: auth.user.id, p_max: DAILY_PHOTOS });
  if (!ok) return json({ error: 'rate' }, 429);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: promptFor(body.kind) },
          { role: 'user', content: [{ type: 'image_url', image_url: { url: body.image } }, { type: 'text', text: 'Here is the photo.' }] },
        ],
        max_tokens: body.kind === 'leaflet' ? 1500 : 300,
        temperature: 0,
        ...reasoningFor(Deno.env.get('FOKUS_AI_REASONING')),
      }),
      signal: AbortSignal.timeout(40_000),
    });
    if (!res.ok) {
      console.error('reader status', res.status);
      return json({ error: 'ai' }, 502);
    }
    const read = readJson(await res.json());
    return read ? json({ read }) : json({ error: 'ai' }, 502);
  } catch {
    return json({ error: 'ai' }, 502);
  }
});
