import { GARDEN, ground as gardenGround, type Place, type Season, type Thing } from '../yard/farm';
import { C, Px, blend, noise, rnd, tone } from '../yard/px';
import './things';
import './creatures';
import './guests';
import './town';
import './weather';

// Reads the places she can walk to. A place is text: the colour of the ground,
// the roads, what stands where, who lives there and what they'd like. The
// garden is in content/fokus/walk; every other place is in the family file,
// because places are memories. How to write one:
//
//   == hill | A hill | sand | 560x520      land: garden, sand, wood, island
//   needs 5                stamps it takes, from the place before it
//   lamp gate              the road there is dark until that lamp is lit (saga.ts)
//   post 40,50             his letterbox (post.ts)
//   rest 4                 and the days that must have gone by since that one opened
//   season summer          always; without it the place goes by the calendar
//   start 60,440           where she gets off
//   bus 40,450             where the bus waits (the way home)
//   road 9 : 0,460 120,440 200,380
//   pool 420,330 60x36     sea 470 (all below that line)     terrace 40,60 200x160
//   put olive : 100,200 160,200           rows olive 3x2 48x50 : 300,120
//   scatter dune 14 : 0,0 560x300
//   pick date 4 : 100,210 140,250 ...     four of these spots, others tomorrow
//   fish fish:5 boot:2 : 214,352
//   patch 60,300 3x2       her own bed
//   seat 200,300 l         she can sit down there
//   note 200,200 40 | what he says when she first comes near
//   gone tree 40,60        takes one thing out of the garden
//   keep hill slipperhouse : 300,300      a souvenir, once that place is finished
//   souvenir slipperhouse : 300,300       the same, written in that place: it goes into the garden
//   item date | a date | dates
//
//   folk miller | The miller | person beard hat:straw … | 210,180 l
//   act throw              what he does all day
//   > Hello. (the first time; "fox: …" is Foküs, "a | b // reply | c // reply" a choice)
//   hands seed:carrot 2     given when they first meet
//   want slipper 2 | What he asks for // in several bubbles
//   thanks What he says then
//   gets seed:date 2, feather 1           besides the stamp
//   goes 300,200           he moves over there once it's done
//   ~ what he says on every other day
//   shy 200,300 90,120 ... he runs from one of these to the next when she comes near
//   name Old Tom           what he's called, once she knows it
//   more miller            goes on with somebody who has been written already
//   look 200,300 | the well | What there is to say about it // and more
//   + what there is to say the second time
//   plot The Name of It    what happens here has a name, and an end:
//   end > The last scene   (or a line that only says end, after thanks)
//   {The miller} Hello     somebody else says this line, anywhere where people talk
//   hush | text            nobody here knows anybody today; he says why
//
// What he has told her changes who is about. A line that begins with [the-tale]
// is there once she has seen that tale, [!the-tale] until then; [one/two] is
// either of them, [one !two] both at once. A tale that doesn't exist yet hasn't
// been seen, so what belongs to it can be written before it is. Two of them are
// said or asked only once, however late she comes back to him:
//
//   [the-tale] > What he has to say about it
//   [the-tale] want slipper 1 | What he asks for since then, besides the rest
//
// What she has done here counts as well: [@miller:2] is there once he has had two
// favours, [@end] once the story of this place is over, [@window:3] after three
// chapters of the long story called window (saga.ts). For >, want, ~, note and look.
//
// In the family file, a part that begins with == garden, or with the name of another
// place and nothing else, adds to that place.

export interface Say { who?: string; text: string; pick?: { label: string; reply: string }[] }
export interface Want { /** he only asks since she has seen something */ since?: string; item: string; n: number; ask: Say[]; thanks: Say[]; gets: [string, number][]; /** and that's how it ends */ end?: boolean; goes?: [number, number] }
export interface Folk { id: string; name: string; look: string; at: [number, number]; face: 'l' | 'r'; act: string; hello: Say[]; /** put into her hands when they first meet */ hands: [string, number][]; wants: Want[]; /** what he asks for besides, since she has seen a tale */ later: Want[]; /** what he has to say about one, once */ news: { since: string; say: Say[]; end?: boolean }[]; idle: string[]; /** those of them that wait for something she does */ idleAt: Record<string, string>; shy: [number, number][]; /** he is only here for the story */ cameo?: boolean }
export interface Land extends Place {
  /** the same ground, roughly, for the map */
  afar(season: Season): Px;
  name: string; needs: number; rest: number; season?: Season; start: [number, number]; bus?: [number, number]; folk: Folk[];
  picks: { item: string; n: number; spots: [number, number][] }[]; fish: { at: [number, number]; bag: [string, number][] }[];
  patch: [number, number][]; seats: { at: [number, number]; face: 'l' | 'r' }[]; notes: { at: [number, number]; r: number; text: string; when?: string }[]; looks: { at: [number, number]; what: string; say: Say[][]; when?: string }[]; plot?: string; keeps: { place: string; n: string; at: [number, number] }[]; souvenirs: { place: string; n: string; at: [number, number] }[]; items: Record<string, [string, string]>; own: Thing[];
  /** what two of them say to each other as she walks past */
  hears: { who: string[]; say: Say[]; when?: string }[];
  /** small things, one a day, and what stands in the garden after a few of them */
  jobs: import('./saga').Job[]; prizes: { n: number; thing: string; at: [number, number]; say: string }[];
  lamp?: string; post?: [number, number];
  /** today they have all forgotten who they are */
  hush?: string;
}

const xy = (s: string): [number, number] => s.split(',').map(Number) as [number, number];
const list = (s: string) => s.trim().split(/\s+/).filter(Boolean).map(xy);
const things_ = (s: string) => s.split(',').map((x): [string, number] => { const [i, n = '1'] = x.trim().split(' '); return [i, Number(n)]; });
export function sayOf(s: string): Say[] {
  return s.split(' // ').length > 1 && s.includes(' | ')
    ? ((): Say[] => { const [q, ...o] = s.split(' | '), l = q.split(' // ').map(who); return [...l.slice(0, -1), { ...l[l.length - 1], pick: o.map((x) => { const [label, ...reply] = x.split(' // '); return { label: label.trim(), reply: reply.join(' // ').trim() }; }) }]; })()
    : s.split(' // ').map(who);
}
const who = (s: string): Say => { const m = /^(fox|all): (.*)$/.exec(s.trim()) ?? /^\{([^}]+)\} (.*)$/.exec(s.trim()); return m ? { who: m[1], text: m[2] } : { text: s.trim() }; };

/** Has she seen it? "one/two !three": either of the first two, and not the third. */
export const holds = (when: string, seen: (tale: string) => boolean, day = 0) => when.trim().split(/\s+/).every((x) => { const d = /^%(\d+)=(\d+)$/.exec(x); if (d) return day % Number(d[1]) === Number(d[2]); return /^!?[@#]/.test(x) ? true : x[0] === '!' ? !x.slice(1).split('/').some(seen) : x.split('/').some(seen); });
const GATE = /^\[([^\]]*)\]\s*/;
/** Leaves out everything that she can't know about yet. */
export function sift(src: string, seen: (tale: string) => boolean, day = 0): string {
  let gone = '';
  return src.split('\n').filter((row) => {
    const x = row.trim(), when = GATE.exec(x)?.[1], k = x.replace(GATE, '').split(/\s/)[0];
    // somebody who isn't here takes all of his lines with him; a favour takes its thanks
    if (gone === 'folk' && /^(>|~|act|name|want|thanks|gets|hands|goes|shy|end)$/.test(k)) return false;
    if (gone === 'look' && k === '+') return false;
    if (gone === 'want' && /^(thanks|gets|goes|end)$/.test(k)) return false;
    if (gone === 'mail' && /^(gets|from)$/.test(k)) return false; // and a letter what was in it
    if (k) gone = '';
    if (when === undefined || holds(when, seen, day)) return true;
    if (k === 'folk' || k === 'more') gone = 'folk'; else if (k === 'want') gone = 'want'; else if (k === 'look' || k === 'mail') gone = k;
    return false;
  }).join('\n');
}

type Shape = { roads: { r: number; p: [number, number][] }[]; pools: [number, number, number, number][]; sea: number; terraces: [number, number, number, number][] };
const PAL: Record<string, Record<string, number>> = Object.fromEntries(Object.entries({
  sand: { g: '#e8cc94', g2: '#dcbc82', g3: '#f2dcaa', g4: '#c49e64', path: '#f3e2bc', path2: '#d3b27c', path3: '#fbf0d4', water: '#4fb0b8', water2: '#3a93a3', water3: '#a9e6e0', deep: '#2f7c90', tuft: '#a8a45c', tuft2: '#c9b86a' },
  island: { g: '#6fb554', g2: '#5fa34c', g3: '#8ccb62', g4: '#468844', path: '#d9b98a', path2: '#c09c6c', path3: '#ecd3a6', water: '#46bfc4', water2: '#2fa0b4', water3: '#b5f0e6', deep: '#2382a0', tuft: '#3f8040', tuft2: '#a3dc74' },
}).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([q, c]) => [q, C(c)]))]));
const WOODS: Record<Season, Record<string, number>> = Object.fromEntries(Object.entries({
  spring: { g: '#79b25a', g2: '#6aa352', g3: '#93c86a', g4: '#558f4a', path: '#c9a878', path2: '#b08e62', path3: '#dcc096', water: '#5aa6c4', water2: '#458cb0', water3: '#a9dfe6', deep: '#357399', tuft: '#4d8a4a', tuft2: '#a3d673' },
  summer: { g: '#6fa650', g2: '#609748', g3: '#88bd5e', g4: '#4b8242', path: '#c9a474', path2: '#af8a5e', path3: '#dcbc90', water: '#4f9cc0', water2: '#3c82aa', water3: '#9fd9e8', deep: '#2f6a94', tuft: '#437c44', tuft2: '#93c964' },
  autumn: { g: '#b59a4c', g2: '#a48944', g3: '#cbb160', g4: '#87743c', path: '#c0966a', path2: '#a57e56', path3: '#d3ae84', water: '#5590a8', water2: '#427894', water3: '#a3cdd2', deep: '#336282', tuft: '#96703a', tuft2: '#e0a848' },
  winter: { g: '#e6edf7', g2: '#d7e1f0', g3: '#f7faff', g4: '#bccbe2', path: '#d0cdd9', path2: '#b7b4c8', path3: '#e4e2ec', water: '#9ccbe2', water2: '#80b4d3', water3: '#e4f6fb', deep: '#5f98bd', tuft: '#a9bbd6', tuft2: '#ffffff' },
} as Record<string, Record<string, string>>).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([q, c]) => [q, C(c)]))])) as Record<Season, Record<string, number>>;

const near = (x: number, y: number, s: Shape) => { let d = 99; for (const { r, p } of s.roads) for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1))); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u) - r); } return d; };
/** below 1 is water */
const pool = (x: number, y: number, s: Shape) => { let q = 9; for (const [cx, cy, rx, ry] of s.pools) { const a = Math.atan2((y - cy) / ry, (x - cx) / rx); q = Math.min(q, Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.07 * Math.sin(a * 3 + cx) + 0.04 * Math.sin(a * 5))); } return q; };
const shore = (x: number, s: Shape) => s.sea + 9 * Math.sin(x / 58) + 4 * Math.sin(x / 21);

function paint(land: string, w: number, h: number, s: Shape, season: Season, step = 1): Px {
  const c = PAL[land] ?? WOODS[season], p = new Px(w, h), sandy = land === 'sand', snow = season === 'winter' && land === 'wood';
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const n = noise(x, y, 30, 1) * 0.65 + noise(x, y, 9, 2) * 0.35;
    let v = n > 0.62 ? c.g3 : n < 0.36 ? c.g2 : c.g;
    if (((n > 0.59 && n <= 0.62) || (n < 0.39 && n >= 0.36)) && (x + y) % 2) v = n > 0.5 ? c.g3 : c.g2;
    for (const [tx, ty, tw, th] of s.terraces) if (x >= tx && y >= ty && x < tx + tw && y < ty + th) {
      // steps of rice, each with its own bank and its own bit of sky
      const k = y - ty + 7 * Math.sin((x - tx) / 34) + 3 * Math.sin((x - tx) / 13), row = Math.floor(k / 22), m = k - row * 22, green = rnd(row, 77) > 0.35;
      v = m < 3 ? c.g4 : m < 5 ? c.path2 : m < 7 ? c.water2 : (x + row * 3) % 5 < 2 && m > 9 && (Math.floor(m) % 5) < 3 ? (green ? c.g3 : C('#c9d86a')) : green ? blend(c.water, c.g, 0.55) : blend(c.water, C('#c9d86a'), 0.4);
      if (m >= 7 && noise(x, y, 5, 14) > 0.8) v = c.water3;
    }
    const d = near(x, y, s) + (noise(x, y, 7, 3) - 0.5) * 7;
    if (d < 0) { v = noise(x, y, 5, 9) > 0.7 ? c.path3 : noise(x, y, 6, 8) < 0.27 ? c.path2 : c.path; if (d > -1.4) v = c.path2; } else if (d < 1.2) v = c.g4;
    const q = pool(x, y, s);
    if (q < 1.14) v = snow ? c.g4 : sandy ? c.g4 : c.path;
    if (q < 1.07) v = c.path2;
    if (q < 1.015) v = tone(c.path2, 0.75);
    if (q < 1) v = q < 0.6 ? c.deep : q < 0.8 ? c.water2 : c.water;
    if (q >= 0.6 && q < 0.63 && (x + y) % 2) v = c.deep;
    if (q < 0.95 && noise(x * 0.5, y * 2, 5, 12) > 0.79) v = c.water3;
    if (s.sea < h) {
      const e = y - shore(x, s);
      if (e > -58 && land === 'island') v = e > -52 || (x + y) % 2 ? (noise(x, y, 11, 6) > 0.6 ? C('#fbeecb') : C('#f3deb0')) : v;
      if (e > -7) v = C('#d9bd8a');
      if (e > 0) v = e < 2.4 ? C('#ffffff') : e < 26 ? c.water : e < 60 ? c.water2 : c.deep;
      if (e > 24 && e < 28 && (x + y) % 2) v = c.water;
      if (e > 6 && noise(x * 0.4, y * 2.2, 6, 15) > 0.78) v = c.water3;
    }
    if (step === 1) p.d[y * w + x] = v; else p.box(x, y, step, step, v);
  }
  if (step > 1) return p;
  for (let i = 0; i < (w * h) / 170; i++) {
    const x = Math.floor(rnd(i, 1) * w), y = Math.floor(rnd(i, 2) * h), k = rnd(i, 3);
    if (near(x, y, s) < 4 || pool(x, y, s) < 1.2 || y > shore(x, s) - 60 || s.terraces.some(([a, b, q, r]) => x > a - 4 && y > b - 4 && x < a + q + 4 && y < b + r + 4)) continue;
    if (sandy) { if (k < 0.3) { p.dot(x, y, c.g4); p.dot(x + 2, y + 1, c.g4); p.dot(x + 1, y, c.g3); } else if (k < 0.44) { p.dot(x, y, c.tuft); p.dot(x + 1, y - 1, c.tuft); p.dot(x - 1, y - 1, c.tuft2); p.dot(x, y - 2, c.tuft); } else if (k > 0.96) { p.oval(x, y, 2, 1.2, C('#a8937a')); p.dot(x - 1, y - 1, C('#e0d2b6')); } continue; }
    if (k < 0.6) { p.dot(x, y, c.tuft); p.dot(x + 1, y - 1, c.tuft); p.dot(x - 1, y - 1, c.tuft); if (k < 0.3) { p.dot(x, y - 1, c.tuft); p.dot(x + 1, y - 2, c.tuft2); } }
    else if (k < 0.76 && !snow) { const f = season === 'autumn' ? [C('#dd8238'), C('#b0532f'), C('#f2b14c')][i % 3] : [C('#fdfaff'), C('#ee9fb0'), C('#e6b84c'), C('#b79be0')][i % 4]; p.dot(x, y - 1, f); p.dot(x - 1, y, f); p.dot(x + 1, y, f); p.dot(x, y + 1, f); p.dot(x, y, C('#e6b84c')); }
  }
  return p;
}

/** Where nothing can be walked through: half its width, how deep it is, and how far that sits above its feet. 0 is no obstacle. */
const BASE: Record<string, [number, number]> = {
  tree: [6, 5], apple: [5, 4], fir: [6, 5], bush: [15, 8], house: [48, 34], farmhouse: [54, 34], cabin: [46, 32], stall: [42, 20], hut: [28, 18], fence: [10, 4], well: [15, 10], scarecrow: [4, 4], hive: [10, 6], lamp: [3, 3], beacon: [4, 3], pinwheel: [3, 3], bucketcrown: [4, 3], lantern: [3, 3], snowmoth: [8, 5], mothsign: [4, 3], mailbox: [5, 4], stump: [9, 5], rock: [11, 6], compost: [14, 9], bench: [15, 5], hay: [14, 8], basket: [9, 5], ladder: [7, 3], sign: [4, 3], line: [0, 0],
  datepalm: [5, 4], palm: [5, 4], olive: [7, 5], prickly: [12, 13], jar: [8, 5], jars: [18, 8], stonewall: [20, 6], tea: [0, 0], slipperhouse: [21, 9], trough: [19, 7], logs: [18, 9], campfire: [11, 6], boat: [24, 8], banana: [4, 4], frangipani: [4, 4], parasol: [3, 3], outrigger: [32, 9], shrine: [11, 8], bus: [40, 16], hotel: [84, 34], tub: [25, 15], town: [27, 22], firwarm: [6, 5], stone: [7, 5], poster: [4, 3], forkthrone: [13, 9], boxhouse: [24, 14], teatable: [12, 7], stop: [4, 3], crate: [11, 8], rail: [0, 0], half: [18, 14],
};
export const CELL = 4;
export interface Solid { w: number; h: number; x0: number; y0: number; d: Uint8Array }
/** One bit for every four pixels: can she stand there? */
export function solid(l: Land, things: Thing[]): Solid {
  const { x0, y0, x1, y1 } = l.box, w = Math.ceil((x1 - x0) / CELL), h = Math.ceil((y1 - y0) / CELL), d = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i * CELL + 2, y = y0 + j * CELL + 2; if (i < 2 || j < 6 || i > w - 3 || j > h - 3 || l.wet(x, y)) d[j * w + i] = 1; }
  // the gate has two halves, and a way through
  for (const t of things.flatMap((q) => (q.n === 'gate' ? [{ ...q, n: 'half', x: q.x - 28 }, { ...q, n: 'half', x: q.x + 28 }] : [q]))) {
    const b = BASE[t.n.split(':')[0]];
    if (!b || !b[0]) continue;
    for (let j = Math.floor((t.y - b[1] - y0) / CELL); j <= Math.floor((t.y - y0) / CELL); j++) for (let i = Math.floor((t.x - b[0] - x0) / CELL); i <= Math.floor((t.x + b[0] - x0) / CELL); i++) if (i >= 0 && j >= 0 && i < w && j < h) d[j * w + i] = 1;
  }
  return { w, h, x0, y0, d };
}

const ELSE = /^(case |post\b)/;
let kept: { key: string; px: Px } | undefined;
export function parseLands(src: string): Land[] {
  const out: Land[] = [];
  for (const part of `\n${src}`.split(/\n== /).slice(1)) {
    if (ELSE.test(part)) continue; // a story that goes through all of them: saga.ts, and letters: post.ts
    const [head, ...rows] = part.split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'));
    const [id, name, land, size] = head.split('|').map((x) => x.trim());
    const garden = land === 'garden', [w, h] = garden ? [0, 0] : size.split('x').map(Number);
    const s: Shape = { roads: [], pools: [], sea: 1e6, terraces: [] }, things: Thing[] = [], gone: string[] = [], scatter: [string, number, number, number, number, number][] = [];
    const l: Land = {
      id, name, needs: 0, rest: 0, start: [0, 0], folk: [], picks: [], fish: [], patch: [], seats: [], notes: [], looks: [], hears: [], jobs: [], prizes: [], keeps: [], souvenirs: [], items: {}, own: things, door: { x: 0, y: 0 }, shine: [],
      box: garden ? GARDEN.box : { x0: 0, y0: 0, x1: w, y1: h },
      // the last one is kept: she comes and goes
      ground: (q) => (kept?.key === `${id}${q}` ? kept.px : (kept = { key: `${id}${q}`, px: garden ? gardenGround(q) : paint(land, w, h, s, q) }).px),
      afar: (q) => (garden ? l.ground(q) : paint(land, w, h, s, q, 5)),
      wet: (x, y) => (garden ? GARDEN.wet(x, y) : pool(x, y, s) < 1 || y > shore(x, s) || s.terraces.some(([a, b, q, r]) => x > a && y > b && x < a + q && y < b + r)),
      layout: (q) => {
        const all = garden ? [...GARDEN.layout(q).filter((t) => !gone.includes(`${t.n} ${t.x},${t.y}`)), ...things] : [...things];
        // what is only there to fill the place keeps off the roads and out of the water
        for (const [n, k, x, y, a, b] of scatter) for (let i = 0; i < k; i++) { const u = x + rnd(i, n.length * 7 + 1) * a, v = y + rnd(i, n.length * 7 + 2) * b; if (near(u, v, s) > 9 && pool(u, v, s) > 1.25 && v < shore(u, s) - 8 && !all.some((t) => Math.abs(t.x - u) < 17 && Math.abs(t.y - v) < 13)) all.push({ n: n === 'grass' ? `grass:${i % 4}` : n, x: Math.round(u), y: Math.round(v), sway: n === 'dune' ? 0 : 1, low: n === 'dune' }); }
        return all;
      },
      ...(land === 'sand' ? { air: '#f6e0ae' } : land === 'island' ? { air: '#fdfaff' } : {}),
    };
    let f: Folk | undefined, want: Want | undefined;
    for (const line of rows) {
      const since = GATE.exec(line)?.[1].trim(), row = line.replace(GATE, '');
      // what depends on her walk is asked while she walks
      const now = since?.split(/\s+/).filter((x) => /^!?@/.test(x)).join(' ') || undefined;
      const [, k, rest = ''] = /^(\S+)\s*(.*)$/.exec(row)!, [a, b = ''] = rest.split(' : ');
      if (k === '>' && since && f) { const n = f.news.find((x) => x.since === since); if (n) n.say.push(...sayOf(rest)); else f.news.push({ since, say: sayOf(rest) }); }
      else if (k === 'end' && since && f) { const n = f.news.find((x) => x.since === since); if (n) { n.end = true; n.say.push(...sayOf(rest.slice(2))); } else f.news.push({ since, say: sayOf(rest.slice(2)), end: true }); }
      else if (k === 'end' && want) want.end = true;
      else if (k === 'plot') l.plot = rest;
      else if (k === 'hear') l.hears.push({ who: a.trim().split(','), say: rest.slice(rest.indexOf(' : ') + 3).split(' // ').map(who), when: now });
      else if (k === 'job') { const [q, ask, thanks] = rest.split(' | '), [w, item, n = '1'] = q.split(' '); l.jobs.push({ id: `${id}.${w}.${item}.${ask.length}`, land: id, who: w, item, n: Number(n), ask: ask.split(' // ').map(who), thanks: thanks.split(' // ').map(who) }); }
      else if (k === 'prize') { const [q, say] = rest.split(' | '), [n, thing_, at] = q.split(' '); l.prizes.push({ n: Number(n), thing: thing_, at: xy(at), say }); }
      else if (k === '+') l.looks[l.looks.length - 1]?.say.push(sayOf(rest));
      else if (k === 'look') { const [p, what, ...t] = rest.split(' | '); l.looks.push({ at: xy(p), what, say: [sayOf(t.join(' | '))], when: now }); }
      else if (k === '>') f?.hello.push(...sayOf(rest));
      else if (k === '~' && f) { f.idle.push(rest); if (now) f.idleAt[rest] = now; }
      else if (k === 'act' && f) f.act = rest;
      else if (k === 'want' && f) { const [q, ...ask] = rest.split(' | '), [item, n = '1'] = q.trim().split(' '); want = { since, item, n: Number(n), ask: sayOf(ask.join(' | ')), thanks: [], gets: [] }; (since ? f.later : f.wants).push(want); }
      else if (k === 'thanks' && want) want.thanks.push(...sayOf(rest));
      else if (k === 'gets' && want) want.gets = things_(rest);
      else if (k === 'hands' && f) f.hands = things_(rest);
      else if (k === 'goes' && want) want.goes = xy(rest);
      else if (k === 'shy' && f) f.shy = list(rest);
      else if (k === 'name' && f) f.name = rest;
      else if (k === 'more') { f = l.folk.find((x) => x.id === rest); want = undefined; }
      else if (k === 'hush') l.hush = rest.replace(/^\|\s*/, '');
      else if (k === 'folk') { const [i, n, lk, at] = rest.split('|').map((x) => x.trim()), [p, face] = at.split(' '); f = { id: i, name: n, look: lk, at: xy(p), face: face === 'l' ? 'l' : 'r', act: 'stand', hello: [], hands: [], wants: [], later: [], news: [], idle: [], idleAt: {}, shy: [] }; want = undefined; l.folk.push(f); }
      else if (k === 'needs') l.needs = Number(rest);
      else if (k === 'lamp') l.lamp = rest;
      else if (k === 'post') l.post = xy(rest);
      else if (k === 'rest') l.rest = Number(rest);
      else if (k === 'season') l.season = rest as Season;
      else if (k === 'start') { l.start = xy(rest); l.door = { x: l.start[0], y: l.start[1] }; }
      else if (k === 'bus') { l.bus = xy(rest); things.push({ n: 'bus', x: l.bus[0], y: l.bus[1] }); }
      else if (k === 'road') s.roads.push({ r: Number(a), p: list(b) });
      else if (k === 'pool') { const [p, z] = rest.split(' '), [rx, ry] = z.split('x').map(Number); s.pools.push([...xy(p), rx, ry]); l.shine.push([...xy(p), rx * 0.7, ry * 0.6]); }
      else if (k === 'sea') { s.sea = Number(rest); l.shine.push([w * 0.25, s.sea + 45, w * 0.25, 26], [w * 0.75, s.sea + 45, w * 0.25, 26]); }
      else if (k === 'terrace') { const [p, z] = rest.split(' '); s.terraces.push([...xy(p), ...(z.split('x').map(Number) as [number, number])]); }
      else if (k === 'put') for (const [x, y] of list(b)) things.push({ n: a.trim(), x, y, sway: /palm|olive|tree|fir|bush|grass|banana|frangipani|reeds|campfire|tea|stall|thistle|sunflower/.test(a) ? 1 : 0, low: /carpet|picnic|towel|dock|bridge|lily|dune/.test(a) });
      else if (k === 'rows') { const [n, q, g] = a.trim().split(' '), [nx, ny] = q.split('x').map(Number), [gx, gy] = g.split('x').map(Number); for (const [x, y] of list(b)) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) things.push({ n, x: x + i * gx + (j % 2) * 7, y: y + j * gy, sway: 1 }); }
      else if (k === 'scatter') { const [n, c] = a.trim().split(' '), [p, z] = b.split(' '); scatter.push([n, Number(c), ...xy(p), ...(z.split('x').map(Number) as [number, number])]); }
      else if (k === 'pick') { const [item, n] = a.trim().split(' '); l.picks.push({ item, n: Number(n), spots: list(b) }); }
      else if (k === 'fish') { const bag = a.trim().split(' ').map((x): [string, number] => { const [i, n] = x.split(':'); return [i, Number(n)]; }); for (const at of list(b)) l.fish.push({ at, bag }); }
      else if (k === 'patch') { const [p, z] = rest.split(' '), [nx, ny] = z.split('x').map(Number), [x, y] = xy(p); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) l.patch.push([x + i * 26, y + j * 24]); }
      else if (k === 'seat') { const [p, face] = rest.split(' '); l.seats.push({ at: xy(p), face: face === 'l' ? 'l' : 'r' }); }
      else if (k === 'note') { const [p, ...t] = rest.split(' | '), [q, r] = p.trim().split(' '); l.notes.push({ at: xy(q), r: Number(r), text: t.join(' | '), when: now }); }
      else if (k === 'gone') gone.push(rest);
      else if (k === 'keep') { const [p, n] = a.trim().split(' '); for (const at of list(b)) l.keeps.push({ place: p, n, at }); }
      else if (k === 'souvenir') for (const at of list(b)) l.souvenirs.push({ place: id, n: a.trim(), at });
      else if (k === 'item') { const [i, one, many] = rest.split('|').map((x) => x.trim()); l.items[i] = [one, many]; }
      else throw new Error(`A line that isn't understood in ${id}: ${row}`);
    }
    out.push(l);
  }
  return out;
}
/** The garden and whatever the family has added to it, as far as she can know about it. A file that can't be read leaves the garden as it is. */
/** `day`: a number that goes up by one every day, for whoever only comes now and then */
export function landsOf(garden: string, family?: string, seen: (tale: string) => boolean = () => true, day = 0): Land[] {
  if (!family) return parseLands(sift(garden, seen, day));
  try {
    const parts = `\n${sift(family, seen, day)}`.split(/\n== /).slice(1).filter((p) => !ELSE.test(p)), row = (p: string) => (p + '\n').slice(0, (p + '\n').indexOf('\n')), body = (p: string) => p.slice(row(p).length);
    // a part with only a name adds to that place
    const adds = (p: string) => !row(p).includes('|'), more = (id: string) => parts.filter((p) => adds(p) && row(p).trim() === id).map(body).join('\n');
    const all = parseLands([sift(garden, seen, day) + more('garden'), ...parts.filter((p) => !adds(p)).map((p) => `${p}\n${more(p.split(' ')[0])}`)].join('\n== '));
    all[0].keeps.push(...all.slice(1).flatMap((l) => l.souvenirs));
    return all;
  } catch { return parseLands(sift(garden, seen, day)); }
}
