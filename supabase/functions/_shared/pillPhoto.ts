// What a photo reader is asked about her pill pack or leaflet, and what it may
// send back. Pure, so it is unit-tested. The phone checks the answer again and
// shows it to her as a proposal: nothing read here ever changes the pill log.

export type PhotoKind = 'pack' | 'check' | 'leaflet';
/** about 300 KB of JPEG, which is what the phone sends at most */
export const MAX_IMAGE = 420_000;
export const DAILY_PHOTOS = 30;

const PACK = `You look at one photo of a birth-control pill blister pack and report only what you can see. Reply with ONE JSON object and nothing else:
{"brand": string or null (the name printed on the pack, exactly as printed),
 "active": number or null (how many hormone pills the full strip has, including empty pockets),
 "placebo": number or null (how many inactive/reminder pills, usually another colour; 0 if none),
 "breakDays": number or null (printed pill-free days at the end, if shown),
 "firstWeekday": 0-6 or null (weekday printed next to the FIRST pocket: Monday=0 ... Sunday=6; null if none is printed),
 "empty": array of pocket numbers (1-based, in the pack's printed order, following its arrows) whose foil is pushed through and pill is gone,
 "sure": "high" or "low"}
Count carefully row by row. If you cannot tell something, use null and "sure": "low". Never guess a brand. Never give advice.`;

const LEAFLET = `You look at one photo of the patient leaflet of a birth-control pill. Copy, word for word in the leaflet's own language, only the part that says what to do if a pill is missed, forgotten, taken late, or after vomiting or diarrhoea. Do not summarise, translate, shorten or add anything. Reply with ONE JSON object and nothing else:
{"missedText": string or null (null if that part is not in the photo), "sure": "high" or "low"}`;

export function promptFor(kind: PhotoKind): string {
  return kind === 'leaflet' ? LEAFLET : PACK;
}

export function cleanRequest(x: unknown): { kind: PhotoKind; image: string } | null {
  const o = x as { kind?: unknown; image?: unknown } | null;
  if (!o || (o.kind !== 'pack' && o.kind !== 'check' && o.kind !== 'leaflet')) return null;
  if (typeof o.image !== 'string' || o.image.length > MAX_IMAGE || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.image)) return null;
  return { kind: o.kind, image: o.image };
}

/** The JSON object in the reader's answer, or nothing. */
export function readJson(j: unknown): Record<string, unknown> | null {
  const c = (j as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
  if (typeof c !== 'string') return null;
  const t = c.replace(/<think>[\s\S]*?<\/think>/g, '');
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try {
    const v = JSON.parse(t.slice(a, b + 1));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}
