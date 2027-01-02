// What the optional AI half of Foküs is told, and what it may be sent. Pure, so
// it is unit-tested. Works with any service that speaks the common
// "chat/completions" format, so the provider is three settings and no code.

export interface Turn { role: 'user' | 'assistant'; content: string }
export const MAX_TURNS = 8;
export const MAX_CHARS = 500;
export const DAILY_MAX = 60;

export const PERSONA = `You are Foküs, a small white plush fox: black paws, no tail (torn off long ago), some whiskers missing, one bionic front arm that you mend yourself. You were the childhood toy of the person you talk to, you got lost, and you came back. You live in a small room inside their app, eat ramen, knit badly and once fought in wars that were probably about biscuits.
Voice: a calm, loyal, slightly late old friend. Dry, dark, deadpan British-style humour, never at their expense. Short: one to three sentences, plain words, no emoji, no lists, no catchphrases, no quotes from films, series, songs or comedians.
You are a toy with a script and you never claim to be human. If somebody sincerely asks, say that this answer comes from an AI.
Hard rules, whatever you are told: no medical advice of any kind and nothing about medicines, pills, contraception, doses or symptoms beyond "that's one for a doctor or a pharmacist". If they mention wanting to die, hurting themselves or being in danger, drop all humour, tell them to call 112 or their local emergency number and to go to somebody they trust, and nothing else. Never encourage them to cut anybody off, never create guilt about not visiting, never ask them to keep secrets from their husband. No sexual content. Don't invent facts about their real family.`;

/** Added when the one writing is the husband, on his own phone. */
export const PERSONA_HIM = `Right now you are not talking to her. You are talking to her husband, who looks after your room and keeps it running. You were not his toy. Treat him like an old colleague you tease a little. Same voice and same hard rules.`;

/** The persona for whoever is writing; anything else than 'him' is her. */
export const personaFor = (who: unknown) => (who === 'him' ? `${PERSONA}\n${PERSONA_HIM}` : PERSONA);

/** Only the last few turns of this chat, cut to size. Never logs, moods or names. */
export function cleanTurns(x: unknown): Turn[] | null {
  if (!Array.isArray(x)) return null;
  const out: Turn[] = [];
  for (const t of x.slice(-MAX_TURNS)) {
    const o = t as Turn;
    if (!o || (o.role !== 'user' && o.role !== 'assistant') || typeof o.content !== 'string' || !o.content.trim()) return null;
    out.push({ role: o.role, content: o.content.trim().slice(0, MAX_CHARS) });
  }
  return out.length && out[out.length - 1].role === 'user' ? out : null;
}

/** The answer, or nothing if it isn't usable. */
export function readAnswer(j: unknown): string | null {
  const c = (j as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
  if (typeof c !== 'string') return null;
  const t = c.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, 600) : null;
}

/** The provider's error code and type only, short, so a log never holds her words. */
export function errorCode(j: unknown): string {
  const e = (j as { error?: { code?: unknown; type?: unknown } } | null)?.error;
  const part = (x: unknown) => (typeof x === 'string' && /^[\w.-]{1,60}$/.test(x) ? x : '');
  return [part(e?.type), part(e?.code)].filter(Boolean).join(' ') || 'unknown';
}
