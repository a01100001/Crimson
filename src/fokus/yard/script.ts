// The garden's activities are written down in content/fokus/yard as plain text,
// so a new one is mostly typing. This turns that text into beats.
//
//   == id | Title | kind | when (day, night, spring, summer, autumn, winter; may be empty)
//   cam 268,226          where the camera likes to stand
//   start 232,240 r      where he begins, and which way he looks (r l)
//   1.5 | name=rabbit 312,236 stare l | fox sneak 270,240 | ...    one beat: seconds | orders
//   > What he says, from the start of the beat above.
//   >goose What somebody else says; `name goose The goose` further up says who that is.
//   ?goose What she gets when she taps that somebody.
//   ~                    from here on it goes round and round until she leaves
//   ! What he says when she taps him in the middle of it.
//
// orders:  fox <pose> [x,y] [^hop] [r|l]      name=kind x,y [state] [r|l]      name [x,y] [^hop] [state] [r|l]
//          name -        hold thing@paw[:x:y:turn] ... | hold -      cam x,y      zoom 1|2      fx kind x,y
//          sfx name      shake 2      emote !      sink 12
export type Slot = 's' | 'b' | 'head' | 'back' | 'mouth' | 'lap' | 'feet';
export interface Held { n: string; at: Slot; x: number; y: number; r: number }
export type Order =
  | { o: 'fox'; pose: string; to?: [number, number]; hop?: number; face?: 'r' | 'l' }
  | { o: 'who'; id: string; kind?: string; to?: [number, number]; hop?: number; state?: string; face?: 'r' | 'l' }
  | { o: 'gone'; id: string }
  | { o: 'hold'; things: Held[] }
  | { o: 'cam'; at: [number, number] }
  | { o: 'zoom'; k: number }
  | { o: 'fx'; kind: string; at: [number, number] }
  | { o: 'sfx' | 'emote'; n: string }
  | { o: 'shake' | 'sink'; k: number };
export interface Beat { t: number; orders: Order[]; say?: string; /** somebody else says it */ who?: string }
export interface Activity { id: string; title: string; kind: string; when: string[]; cam: [number, number]; start: [number, number]; face: 'r' | 'l'; beats: Beat[]; loop: number; caught: string[]; names: Record<string, string>; replies: Record<string, string[]> }

const at = (s: string): [number, number] | undefined => { const m = /^(-?\d+),(-?\d+)$/.exec(s); return m ? [Number(m[1]), Number(m[2])] : undefined; };

function order(raw: string): Order {
  const w = raw.trim().split(/\s+/);
  const [a, ...rest] = w;
  if (a === 'hold') return { o: 'hold', things: rest[0] === '-' ? [] : rest.map((x) => { const [n, q] = x.split('@'); const [slot, dx, dy, r] = (q ?? 'b').split(':'); return { n, at: slot as Slot, x: Number(dx ?? 0), y: Number(dy ?? 0), r: Number(r ?? 0) }; }) };
  if (a === 'cam') return { o: 'cam', at: at(rest[0])! };
  if (a === 'zoom' || a === 'shake' || a === 'sink') return (a === 'zoom' ? { o: 'zoom', k: Number(rest[0]) } : { o: a, k: Number(rest[0]) }) as Order;
  if (a === 'fx') return { o: 'fx', kind: rest[0], at: at(rest[1])! };
  if (a === 'sfx' || a === 'emote') return { o: a, n: rest[0] };
  let to: [number, number] | undefined, hop: number | undefined, face: 'r' | 'l' | undefined, word: string | undefined;
  for (const x of rest) {
    const p = at(x);
    if (p) to = p;
    else if (/^\^\d+$/.test(x)) hop = Number(x.slice(1));
    else if (x === 'r' || x === 'l') face = x;
    else word = x;
  }
  if (a === 'fox') return { o: 'fox', pose: word ?? 'stand', to, hop, face };
  if (word === '-') return { o: 'gone', id: a };
  const [id, kind] = a.split('=');
  return { o: 'who', id, kind, to, hop, state: word, face };
}

export function parseYard(src: string): Activity[] {
  const out: Activity[] = [];
  let a: Activity | undefined;
  for (const line of src.split('\n')) {
    const l = line.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('== ')) {
      const [id, title, kind, when] = l.slice(3).split('|').map((x) => x.trim());
      out.push((a = { id, title, kind, when: (when ?? '').split(/\s+/).filter(Boolean), cam: [184, 210], start: [112, 170], face: 'r', beats: [], loop: 0, caught: [], names: {}, replies: {} }));
    } else if (!a) throw new Error(`before the first activity: ${l}`);
    else if (l.startsWith('cam ')) a.cam = at(l.slice(4))!;
    else if (l.startsWith('start ')) { const [p, f] = l.slice(6).split(' '); a.start = at(p)!; a.face = f === 'l' ? 'l' : 'r'; }
    else if (l === '~') a.loop = a.beats.length;
    else if (l.startsWith('> ')) a.beats[a.beats.length - 1].say = l.slice(2);
    else if (/^>\w/.test(l)) { const b = a.beats[a.beats.length - 1], i = l.indexOf(' '); b.who = l.slice(1, i); b.say = l.slice(i + 1); }
    else if (/^\?\w/.test(l)) { const i = l.indexOf(' '); (a.replies[l.slice(1, i)] ??= []).push(l.slice(i + 1)); }
    else if (l.startsWith('name ')) { const [, id, ...w] = l.split(/\s+/); a.names[id] = w.join(' '); }
    else if (l.startsWith('! ')) a.caught.push(l.slice(2));
    else { const [t, ...o] = l.split('|'); if (!(Number(t) > 0)) throw new Error(`${a.id}: no time in "${l}"`); a.beats.push({ t: Number(t), orders: o.map(order) }); }
  }
  return out;
}

export interface When { season: string; night: boolean }
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/** rain doesn't count: it may be dry where the other phone is, and they have to agree */
export const fits = (a: Activity, w: When) => {
  const seasons = a.when.filter((x) => SEASONS.includes(x));
  if (seasons.length && !seasons.includes(w.season)) return false;
  return !(a.when.includes('day') && w.night) && !(a.when.includes('night') && !w.night);
};
