// POST { turns } with the user's session. The optional AI half of Foküs.
// OFF until these secrets exist: FOKUS_AI_URL (…/chat/completions),
// FOKUS_AI_KEY, FOKUS_AI_MODEL (FOKUS_AI_REASONING=none for thinking models). Nothing she says is stored or logged here.
import { adminClient, cors, json, userClient } from '../_shared/env.ts';
import { reasoningFor } from '../_shared/logic.ts';
import { cleanTurns, DAILY_MAX, errorCode, personaFor, readAnswer } from '../_shared/fokus.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const url = Deno.env.get('FOKUS_AI_URL');
  const key = Deno.env.get('FOKUS_AI_KEY');
  const model = Deno.env.get('FOKUS_AI_MODEL');
  if (!url || !model || !url.startsWith('https://')) return json({ error: 'off' }, 501);

  const { data: auth } = await userClient(req).auth.getUser();
  if (!auth?.user) return json({ error: 'auth' }, 401);
  const admin = adminClient();
  const { data: member } = await admin.from('members').select('user_id').eq('user_id', auth.user.id).maybeSingle();
  if (!member) return json({ error: 'auth' }, 403);

  let turns;
  let who: unknown;
  try {
    const body = await req.json();
    turns = cleanTurns(body?.turns);
    who = body?.who;
  } catch {
    turns = null;
  }
  if (!turns) return json({ error: 'body' }, 400);
  const { data: ok } = await admin.rpc('fokus_ai_tick', { p_user: auth.user.id, p_max: DAILY_MAX });
  if (!ok) return json({ error: 'rate' }, 429);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({ model, messages: [{ role: 'system', content: personaFor(who) }, ...turns], max_tokens: 220, temperature: 0.9, ...reasoningFor(Deno.env.get('FOKUS_AI_REASONING')) }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      // only the provider's error code (never her words): a wrong model name or key shows here
      console.error('ai status', res.status, errorCode(await res.json().catch(() => null)));
      return json({ error: 'ai' }, 502);
    }
    const text = readAnswer(await res.json());
    if (!text) console.error('ai empty answer');
    return text ? json({ text }) : json({ error: 'ai' }, 502);
  } catch (e) {
    console.error('ai failed', e instanceof Error ? e.name : 'error');
    return json({ error: 'ai' }, 502);
  }
});
