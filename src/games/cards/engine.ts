// The rules. A match is a seed and a list of moves, nothing else: both phones
// play the same list and always arrive at the same table. That's why a turn
// can wait for a day, and why nothing is ever overwritten.
import { CARD, dealtIn, EDITION, ROWS, type Row } from './cards';
import { within } from './decks';
import { duoOf } from './duos';
import { NUM, type SkillId } from './skills';
import { CLASH, kitOf, plain, type Kit } from './lanes';

export type Side = 0 | 1;
export type Weather = 'rain' | 'damp' | 'gas';
export const WEATHER_ROW: Record<Weather, Row> = { rain: 'mud', damp: 'tower', gas: 'court' };
export const HAND = 10, CANDLES = 2, MAX_PLAYS = 3, SWAPS = 3;
/** Two decks in the order that they'll be dealt in: ten for the hand, and the rest to draw from. */
export type Piles = [string[], string[]];
/** What it's like outside, where the match was started. It's written down with the match, so it's the same day on both phones. */
export type Sky = 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' | 'cold';
/** what they brought: their decks, the sky, and how many each of them may throw back */
export interface War { piles: Piles; sky?: Sky; swaps?: [number, number]; /** 2: the lanes (lanes.ts). None: the rules from before */ rules?: 2 }
/** the row that likes a sky, and by how much; the small ones have snowballs, and in the cold three's a fire */
export const SKY = { row: { rain: 'mud', cloud: 'tower', sun: 'court' } as Partial<Record<Sky, Row>>, plus: 1, small: 4, ball: 2, fire: 3 };

/** going first is a bit harder, so whoever does may swap one more */
export const swaps = (t: Table, side: Side) => (t.own ? t.own.swaps[side] : t.first === side ? 3 : 2);

export interface Unit {
  uid: number; card: string;
  /** whose side of the table it's on, and whose card it is */
  side: Side; owner: Side; row: Row; base: number; mod: number;
  shape?: 'chair' | 'chick' | 'osban' | 'starbud'; mute?: boolean; dance?: boolean; stays?: boolean; round: number;
  /** who's holding a shield over it */
  ward?: number;
  /** it's playing by the lanes, and which of its side's turns it came down in */
  r2?: true; at?: number;
}
export type Move =
  | { t: 'ready'; swap: string[]; favour?: string }
  | { t: 'play'; card: string; row: Row; unit?: number; on?: Row; /** it was dark outside, where it was played */ night?: true }
  | { t: 'end' }
  | { t: 'leave' }
  /** a card goes under their feet, face down */
  | { t: 'trap'; card: string; row: Row }
  /** throws some back before a turn, with whatever's left of the three */
  | { t: 'swap'; cards: string[] }
  /** with the lanes: one of yours goes for one of theirs in the lane opposite */
  | { t: 'attack'; unit: number; target: number };

/** Only when each of them has brought a deck. A match without one is played the way it always was. */
export interface Own { piles: Piles; swaps: [number, number]; /** lying in one of the other one's rows. They're told that it's there, and not where */ traps: [Trap?, Trap?]; laid: [number, number]; sky?: Sky; /** the ones who've had their moment */ duos: string[]; /** what a side has seen in the other one's hand */ seen: Piles;
  /** with the lanes: who's been beaten, side by side; whether each has stolen yet; whether this turn's attack has gone; how many turns there have been */
  rules?: 2; grave?: Piles; stole?: [boolean, boolean]; hit?: boolean; turns?: number }
export interface Trap { card: string; row: Row }

export interface Table {
  rng: number; deck: string[]; hands: [string[], string[]]; gone: [string[], string[]]; field: Unit[];
  weather: Weather[]; turn: Side; plays: number; ready: [boolean, boolean]; left: [boolean, boolean]; locked: [boolean, boolean];
  candles: [number, number]; round: number; first: Side; uid: number;
  /** a row that a side can't use on its next turn, and the last card that it put down in this round */
  shut: [Row?, Row?]; last: [number?, number?]; over?: Side | 'draw'; rounds: { sums: [number, number]; won: Side | 'draw' }[];
  own?: Own;
}
/** Something for the eyes. `after` is the table once it has happened. */
export type Ev = { after: Table } & (
  | { e: 'deal' } | { e: 'swap'; side: Side; n: number } | { e: 'turn'; side: Side }
  | { e: 'play'; side: Side; uid: number; card: string }
  | { e: 'skill'; uid: number; skill: SkillId; hits: number[]; row?: Row; note?: string }
  | { e: 'home'; uids: number[]; by?: number } | { e: 'back'; uid: number } | { e: 'draw'; side: Side; n: number }
  | { e: 'trap'; side: Side } | { e: 'sprung'; uid: number; card: string; row: Row; by: Side } | { e: 'peek'; side: Side; cards: string[] } | { e: 'duo'; side: Side; duo: string; uids: [number, number]; hits: number[] }
  | { e: 'muted'; uid: number } | { e: 'leave'; side: Side }
  | { e: 'attack'; side: Side; uid: number; target: number; /** what each of them lost */ hurt: [number, number] } | { e: 'took'; side: Side; from: 'hand' | 'grave' }
  | { e: 'round'; won: Side | 'draw'; sums: [number, number] } | { e: 'hatch'; uid: number } | { e: 'over'; won: Side | 'draw' });

const two = (p: Piles): Piles => [[...p[0]], [...p[1]]];
export const other = (s: Side): Side => (s ? 0 : 1);
export const clone = (t: Table): Table => ({ ...t, deck: [...t.deck], hands: [[...t.hands[0]], [...t.hands[1]]], gone: [[...t.gone[0]], [...t.gone[1]]], field: t.field.map((u) => ({ ...u })), weather: [...t.weather], ready: [...t.ready], left: [...t.left], locked: [...t.locked], candles: [...t.candles], rounds: [...t.rounds], shut: [...t.shut], last: [...t.last], ...(t.own ? { own: { piles: two(t.own.piles), swaps: [...t.own.swaps], traps: [...t.own.traps], laid: [...t.own.laid], sky: t.own.sky, duos: [...t.own.duos], seen: two(t.own.seen), ...(t.own.rules ? { rules: t.own.rules, grave: two(t.own.grave!), stole: [...t.own.stole!] as [boolean, boolean], hit: t.own.hit, turns: t.own.turns } : {}) } } : {}) });

function rand(t: Table): number { // mulberry32
  t.rng = (t.rng + 0x6d2b79f5) | 0;
  let x = Math.imul(t.rng ^ (t.rng >>> 15), 1 | t.rng);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

export function deal(seed: number, first: Side = 0, edition = EDITION, war?: War): Table {
  const piles = war?.piles, t: Table = { rng: seed | 0, deck: piles ? [] : dealtIn(edition).map((c) => c.id), hands: [[], []], gone: [[], []], field: [], weather: [], turn: first, plays: 0, ready: [false, false], left: [false, false], locked: [false, false], candles: [CANDLES, CANDLES], round: 1, first, uid: 1, rounds: [], shut: [undefined, undefined], last: [undefined, undefined] };
  if (piles) { // the top of a pile is at its end
    t.hands = [piles[0].slice(0, HAND), piles[1].slice(0, HAND)]; t.own = { piles: [piles[0].slice(HAND).reverse(), piles[1].slice(HAND).reverse()], swaps: [...(war!.swaps ?? [SWAPS, SWAPS])], traps: [undefined, undefined], laid: [0, 0], sky: war!.sky, duos: [], seen: [[], []], ...(war!.rules === 2 ? { rules: 2 as const, grave: [[], []] as Piles, stole: [false, false] as [boolean, boolean], hit: false, turns: 0 } : {}) }; return t;
  }
  for (let i = t.deck.length - 1; i > 0; i--) { const j = Math.floor(rand(t) * (i + 1)); [t.deck[i], t.deck[j]] = [t.deck[j], t.deck[i]]; }
  for (let i = 0; i < HAND; i++) for (const s of [0, 1] as Side[]) t.hands[s].push(t.deck.pop()!);
  return t;
}

// ---- counting
const skillOf = (u: Unit): SkillId | undefined => (u.mute || u.shape || u.r2 ? undefined : CARD[u.card].skill);
/** with the lanes: what it does, as long as it's still itself */
export const kitU = (u: Unit): Kit | undefined => { if (!u.r2 || u.mute || u.shape) return undefined; const k = kitOf(u.card); return k.k ? k : undefined; };
export const lanes = (t: Table) => t.own?.rules === 2;
/** what a card counts for when it comes down */
export const printed = (t: Table, card: string) => (lanes(t) ? kitOf(card).p : CARD[card].power);
export const stubborn = (u: Unit) => skillOf(u) === 'stubborn';
const has = (t: Table, side: Side, k: SkillId) => t.field.find((u) => u.side === side && skillOf(u) === k);
/** somebody in armour is standing in front of it */
export const warded = (t: Table, u: Unit) => u.ward !== undefined && t.field.some((x) => x.uid === u.ward && x.side === u.side && skillOf(x) === 'shield');
const forted = (t: Table, u: Unit) => u.row === 'mud' && !!has(t, u.side, 'nogrownups');

/** the two who married into it */
const son = (u: Unit) => u.card === 'knight' || u.card === 'lord';

/** the one with the döner, as long as he isn't a chair */
const baba = (u: Unit) => u.card === 'father' && !u.shape;

/** what a card is worth before the weather gets to it */
export function raw(t: Table, u: Unit): number {
  if (u.r2) return rawLanes(t, u);
  if (stubborn(u)) return u.base;
  let p = u.base + u.mod; const k = skillOf(u);
  if (k === 'bracelets' && t.field.some((x) => x !== u && skillOf(x) === 'bracelets')) p += NUM.bracelets;
  if (k === 'doner' && !t.field.some((x) => x.side === u.side && son(x))) p += NUM.himself;
  if ((k === 'bickers' && t.field.some(baba)) || (baba(u) && t.field.some((x) => skillOf(x) === 'bickers'))) p += NUM.bickers;
  if (k === 'allofus') p += NUM.allofus * (t.field.filter((x) => x.side === u.side).length - 1);
  const sky = t.own?.sky;
  if (sky) { if (SKY.row[sky] === u.row) p += SKY.plus; else if (sky === 'snow' && CARD[u.card].power <= SKY.small && !u.shape) p += SKY.ball; else if (sky === 'cold' && t.field.filter((x) => x.side === u.side && x.row === u.row).length >= SKY.fire) p += SKY.plus; }
  for (const x of t.field) {
    if (x === u || x.side !== u.side) continue; const s = skillOf(x);
    if (s === 'doner' && son(u)) p += NUM.doner; else if (s === 'cup' && u.row === 'tower') p += NUM.cup; else if (s === 'warmhands' && u.row === 'tower') p += NUM.warmhands; else if (s === 'decree' && u.row === 'court') p += NUM.decree;
  }
  return p;
}
/** the lanes: what's printed, what's happened to it, the sky, and whoever's cheering it on */
function rawLanes(t: Table, u: Unit): number {
  let p = u.base + u.mod; const sky = t.own?.sky;
  if (sky) { if (SKY.row[sky] === u.row) p += SKY.plus; else if (sky === 'snow' && kitOf(u.card).p <= SKY.small) p += SKY.ball; else if (sky === 'cold' && t.field.filter((x) => x.side === u.side && x.row === u.row).length >= SKY.fire) p += SKY.plus; }
  const foot = plain(u.card);
  for (const x of t.field) { if (x === u || x.side !== u.side) continue; const k = kitU(x); if (k?.k !== 'rally') continue; if ((k.v === 'foot' && foot && x.row === u.row) || (k.v === 'lane' && x.row === u.row) || (k.v === 'all' && foot)) p += k.n ?? 0; }
  return p;
}
/** theirs, in one lane */
export const across = (t: Table, by: Side, row: Row) => t.field.filter((u) => u.side !== by && u.row === row);
/** who an attack or a strike may pick in that lane: a guard, if there is one */
export const targets = (t: Table, by: Side, row: Row) => { const l = across(t, by, row), g = l.filter((u) => kitU(u)?.k === 'guard'); return g.length ? g : l; };
/** can it go for somebody this turn? It has to have been there since before it */
export const rested = (t: Table, u: Unit) => !!u.r2 && u.side === t.turn && (u.at ?? 0) < (t.own?.turns ?? 0);
/** every attack that there is just now */
export function attacks(t: Table, side: Side = t.turn): Extract<Move, { t: 'attack' }>[] {
  if (!lanes(t) || t.own!.hit || side !== t.turn || !t.ready[side] || t.over !== undefined) return [];
  return t.field.filter((u) => u.side === side && rested(t, u) && power(t, u) > 0).flatMap((u) => targets(t, side, u.row).map((v) => ({ t: 'attack' as const, unit: u.uid, target: v.uid })));
}
export function power(t: Table, u: Unit): number {
  if (u.r2) return Math.max(0, raw(t, u));
  if (u.dance) return 1;
  const p = Math.max(0, raw(t, u)); if (stubborn(u)) return p;
  const w = t.weather.find((k) => WEATHER_ROW[k] === u.row);
  if (!w || forted(t, u) || warded(t, u) || has(t, u.side, 'cardigan') || (w === 'gas' && skillOf(u) === 'gas')) return p;
  return Math.max(Math.min(1, p), p - NUM[w]);
}
export const sum = (t: Table, side: Side, row?: Row) => t.field.reduce((s, u) => (u.side === side && (!row || u.row === row) ? s + power(t, u) : s), 0);

/** can a skill from `by`'s side do anything to it? */
const open = (t: Table, u: Unit, by: Side) => !stubborn(u) && !u.dance && !(u.side !== by && (forted(t, u) || warded(t, u)));
const best = (t: Table, list: Unit[], sign: 1 | -1) => list.reduce<Unit | undefined>((b, u) => (!b || (power(t, u) - power(t, b)) * sign > 0 ? u : b), undefined);
const foes = (t: Table, by: Side) => t.field.filter((u) => u.side !== by && open(t, u, by));

/** skills that happen once, when the card lands, and so can happen twice */
const ONCE = new Set<SkillId>(['cardigan', 'knows', 'offyougo', 'cheeks', 'drop', 'osban', 'brother', 'listen', 'habits', 'eats', 'hug', 'spoonful', 'charge', 'lostproperty', 'crumbs', 'atchoo', 'oneword', 'otherhand', 'countten', 'taxes', 'echo', 'stillon', 'newhead', 'overtime', 'clears', 'exchange', 'scissors', 'sulking', 'signed', 'onestar', 'nobodyleaves', 'readagain', 'rightthere', 'twoseats', 'dontshake', 'fanfare', 'donotdisturb', 'shield', 'occupied']);
/** the last card that you played, if it's still yours, still itself, and has got something to do again */
function again(t: Table, side: Side): Unit | undefined { const u = t.field.find((x) => x.uid === t.last[side]), k = u && skillOf(u); return u && u.side === side && k && ONCE.has(k) ? u : undefined; }

export interface Need { kind: 'unit' | 'row'; units?: number[]; rows?: Row[] }
/** what a card wants to know before it's put down; undefined when it doesn't ask */
export function needs(t: Table, side: Side, card: string, night = false): Need | undefined {
  if (lanes(t)) { // only ever somebody in the lane opposite
    const k = kitOf(card), row = CARD[card].row; if (!k.k || t.locked[side] || row === 'any') return undefined; let l: Unit[] = [];
    if (k.k === 'strike' && k.v === 'one') l = targets(t, side, row); else if (k.k === 'steal' && k.v === 'field' && !t.own!.stole![side]) l = across(t, side, row).filter((u) => power(t, u) <= (k.n ?? 0));
    return l.length ? { kind: 'unit', units: l.map((u) => u.uid) } : undefined;
  }
  let k = CARD[card].skill, self: Unit | undefined; if (!k || t.locked[side]) return undefined;
  if (k === 'oncemore') { self = night ? again(t, side) : undefined; k = self && CARD[self.card].skill; } // it asks what the last one asked
  const mine = t.field.filter((u) => u.side === side && u !== self && open(t, u, side)), theirs = foes(t, side); let list: Unit[] = [];
  if (k === 'occupied') return t.left[other(side)] ? undefined : { kind: 'row', rows: ROWS };
  if (k === 'habits') list = theirs; else if (k === 'spoonful' || k === 'shield') list = mine; else if (k === 'otherhand') list = [...mine, ...theirs]; else if (k === 'newhead') list = theirs.filter((u) => power(t, u) <= NUM.newhead); else if (k === 'clears') list = t.field.filter((u) => u.side === side && u !== self && !stubborn(u) && u.shape !== 'osban');
  else if (k === 'countten' || k === 'taxes') { const rows = ROWS.filter((r) => theirs.some((u) => u.row === r)); return rows.length ? { kind: 'row', rows } : undefined; }
  else return undefined;
  return list.length ? { kind: 'unit', units: list.map((u) => u.uid) } : undefined;
}

/** everybody in your hand wants the one row that's occupied: then you may just wait */
export const stuck = (t: Table, side: Side) => !!t.shut[side] && t.hands[side].every((c) => CARD[c].row === t.shut[side]);

/** once in a match; twice when there's a storm, and nobody can find the candles */
export const canTrap = (t: Table, side: Side) => !!t.own && !t.own.traps[side] && t.own.laid[side] < (t.own.sky === 'storm' ? 2 : 1);

export function legal(t: Table, m: Move, side: Side = t.turn): boolean {
  if (t.over !== undefined || side !== t.turn) return false;
  if (m.t === 'ready') return !t.ready[side] && m.swap.length <= swaps(t, side) && within(t.hands[side], m.swap) && (m.favour === undefined || !!CARD[m.favour]?.favour);
  if (!t.ready[side]) return false;
  if (m.t === 'attack') return attacks(t, side).some((a) => a.unit === m.unit && a.target === m.target);
  if (m.t === 'swap') return !!t.own && !lanes(t) && t.plays === 0 && m.cards.length > 0 && m.cards.length <= Math.min(swaps(t, side), t.own.piles[side].length) && within(t.hands[side], m.cards);
  if (m.t === 'trap') return !!t.own && canTrap(t, side) && !t.left[other(side)] && t.plays < MAX_PLAYS && t.hands[side].length > 1 && t.hands[side].includes(m.card) && ROWS.includes(m.row);
  if (m.t === 'leave') return true;
  if (m.t === 'end') return !t.left[other(side)] && (t.plays > 0 || stuck(t, side) || (lanes(t) && !!t.own!.hit));
  if (!t.hands[side].includes(m.card) || (t.plays >= MAX_PLAYS && !t.left[other(side)])) return false;
  const c = CARD[m.card]; if (!ROWS.includes(m.row) || (c.row !== 'any' && c.row !== m.row) || t.shut[side] === m.row) return false;
  const n = needs(t, side, m.card, !!m.night); if (!n) return true;
  return n.kind === 'unit' ? m.unit !== undefined && n.units!.includes(m.unit) : m.on !== undefined && n.rows!.includes(m.on);
}

export function apply(before: Table, m: Move): { table: Table; events: Ev[] } {
  const t = clone(before), events: Ev[] = [], me = t.turn, them = other(me);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const say = (x: any) => void events.push({ ...x, after: clone(t) });
  if (!legal(before, m)) return { table: before, events };

  const pile = (s: Side) => t.own?.piles[s] ?? t.deck;
  const drawCards = (s: Side, n: number) => { let k = 0; const d = pile(s); while (k < n && d.length) { t.hands[s].push(d.pop()!); k++; } if (k) say({ e: 'draw', side: s, n: k }); };
  /** what somebody cooked isn't a card, and nobody can bring it back */
  const goes = (u: Unit) => { if (u.shape !== 'osban') t.gone[u.owner].push(u.card); };
  /** with the lanes, whoever's beaten goes to the graveyard, and whoever's still standing at the end of a round goes home */
  const beaten = (u: Unit) => { if (lanes(t)) t.own!.grave![u.owner].push(u.card); else goes(u); };
  const send = (list: Unit[], by?: number) => {
    list = list.filter((u) => t.field.includes(u)); if (!list.length) return;
    const ghosts = list.filter((u) => skillOf(u) === 'dead'), rest = list.filter((u) => !ghosts.includes(u));
    t.field = t.field.filter((u) => !rest.includes(u)); rest.forEach(beaten); if (rest.length) say({ e: 'home', uids: rest.map((u) => u.uid), by });
    for (const g of ghosts) { g.mod = 0; g.base = CARD[g.card].power; say({ e: 'back', uid: g.uid }); }
  };
  /** anybody who's got nothing left goes home */
  const sweep = (by?: number) => { for (let i = 0; i < 4; i++) { const out = t.field.filter((u) => !stubborn(u) && raw(t, u) <= 0); if (!out.length) return; send(out, by); } };
  /** one particular card of theirs, or the dog, if he's there to take the blame */
  const blamed = (u: Unit | undefined, by: Side) => { if (!u || u.side === by) return u; const d = has(t, u.side, 'himagain'); return d && open(t, d, by) ? d : u; };

  const startTurn = (s: Side) => {
    t.shut[other(s)] = undefined; t.turn = s; t.plays = 0; if (t.own?.rules) { t.own.hit = false; t.own.turns!++; } say({ e: 'turn', side: s });
    for (const u of [...t.field]) {
      if (u.side !== s || !t.field.includes(u)) continue; const k = skillOf(u);
      if (k === 'tomorrow') { u.mod += NUM.tomorrow; say({ e: 'skill', uid: u.uid, skill: k, hits: [u.uid] }); }
      else if (k === 'rentday') { u.mod -= NUM.rentday; say({ e: 'skill', uid: u.uid, skill: k, hits: [u.uid] }); sweep(); }
      else if (k === 'constantly') { const v = blamed(best(t, foes(t, s), -1), s); if (v) { v.mod -= NUM.constantly; say({ e: 'skill', uid: u.uid, skill: k, hits: [v.uid] }); sweep(u.uid); } }
    }
    if (!t.hands[s].length) leave(s);
  };
  const endRound = () => {
    const sums: [number, number] = [sum(t, 0), sum(t, 1)], won: Side | 'draw' = sums[0] === sums[1] ? 'draw' : sums[0] > sums[1] ? 0 : 1;
    for (const s of [0, 1] as Side[]) if (won !== s) t.candles[s]--;
    t.rounds.push({ sums, won }); say({ e: 'round', won, sums });
    if (!t.candles[0] || !t.candles[1]) { t.over = !t.candles[0] && !t.candles[1] ? 'draw' : t.candles[0] ? 0 : 1; say({ e: 'over', won: t.over }); return; }
    const stay = t.field.filter((u) => !u.mute && !u.shape && u.round === t.round && (skillOf(u) === 'dayoff' || skillOf(u) === 'anyminute')), out = t.field.filter((u) => !stay.includes(u));
    t.field = stay; out.forEach(goes); if (t.own) { t.own.traps.forEach((x, s) => { if (x) t.gone[s as Side].push(x.card); }); t.own.traps = [undefined, undefined]; } t.weather = []; t.left = [false, false]; t.locked = [false, false]; t.shut = [undefined, undefined]; t.last = [undefined, undefined]; t.round++;
    say({ e: 'home', uids: out.map((u) => u.uid) });
    for (const u of stay) if (skillOf(u) === 'anyminute') { u.shape = 'chick'; u.base = NUM.anyminute; u.mod = 0; say({ e: 'hatch', uid: u.uid }); }
    for (const s of [0, 1] as Side[]) drawCards(s, 1);
    if (!t.own || t.round < 3) t.first = other(t.first); startTurn(t.first); // they take turns at going first; with decks, whoever began does it only once
  };
  const leave = (s: Side) => { t.left[s] = true; t.shut[other(s)] = undefined; say({ e: 'leave', side: s }); if (t.left[0] && t.left[1]) endRound(); else startTurn(other(s)); };

  const throwBack = (cards: string[]) => { const h = t.hands[me], d = pile(me); for (const c of cards) { h.splice(h.indexOf(c), 1); } for (const _ of cards) if (d.length) h.push(d.pop()!); for (const c of cards) d.unshift(c); if (t.own) t.own.swaps[me] -= cards.length; };
  if (m.t === 'ready') {
    throwBack(m.swap);
    if (m.favour) t.hands[me].push(m.favour); t.ready[me] = true; say({ e: 'swap', side: me, n: m.swap.length }); return { table: t, events };
  }
  if (m.t === 'leave') { leave(me); return { table: t, events }; }
  if (m.t === 'end') { startTurn(them); return { table: t, events }; }

  if (m.t === 'attack') { // they go at each other. Whoever started it hits first
    const a = t.field.find((x) => x.uid === m.unit)!, d = t.field.find((x) => x.uid === m.target)!, pa = power(t, a), pd = power(t, d); t.own!.hit = true;
    d.mod -= pa; const back = CLASH.mode === 'trade' ? pd : power(t, d); a.mod -= back;
    say({ e: 'attack', side: me, uid: a.uid, target: d.uid, hurt: [back, pa] }); sweep(a.uid); return { table: t, events };
  }
  if (m.t === 'swap') { throwBack(m.cards); say({ e: 'swap', side: me, n: m.cards.length }); return { table: t, events }; }
  if (m.t === 'trap') { const h = t.hands[me]; h.splice(h.indexOf(m.card), 1); t.own!.traps[me] = { card: m.card, row: m.row }; t.own!.laid[me]++; t.plays++; say({ e: 'trap', side: me }); if (t.plays >= MAX_PLAYS) startTurn(them); return { table: t, events }; }

  // ---- a card goes down
  const c = CARD[m.card], hand = t.hands[me], behind = sum(t, me) < sum(t, them); hand.splice(hand.indexOf(m.card), 1);
  const v2 = lanes(t), u: Unit = { uid: t.uid++, card: c.id, side: c.skill === 'guest' && !t.locked[me] && !v2 ? them : me, owner: me, row: m.row, base: printed(t, c.id), mod: 0, round: t.round, ...(v2 ? { r2: true as const, at: t.own!.turns } : {}) };
  const mute = t.locked[me] && !!c.skill && c.skill !== 'stubborn'; t.locked[me] = false; if (mute) u.mute = true;
  if (c.skill === 'oncemore' && !m.night && !mute && !v2) { u.shape = 'starbud'; u.base = NUM.asleep; }
  t.field.push(u); t.plays++; say({ e: 'play', side: me, uid: u.uid, card: c.id }); if (mute) say({ e: 'muted', uid: u.uid });
  // somebody left something here, and it's been waiting for a foot
  const trap = u.side === me ? t.own?.traps[them] : undefined; let caught = false;
  if (trap && trap.row === u.row) {
    t.own!.traps[them] = undefined; t.gone[them].push(trap.card); caught = !stubborn(u);
    if (caught) { if (c.skill || v2) u.mute = true; u.shape = undefined; u.base = printed(t, c.id); u.mod -= printed(t, trap.card); }
    say({ e: 'sprung', uid: u.uid, card: trap.card, row: u.row, by: them }); sweep();
  }
  // whoever's easily frightened has gone before the newcomer has even looked round
  if (t.field.includes(u) && u.base >= NUM.scare) for (const x of [...t.field]) if (x !== u && skillOf(x) === 'bolts') { const i = ROWS.indexOf(x.row), next = [ROWS[(i + 1) % 3], ROWS[(i + 2) % 3]]; x.row = next.find((r) => !t.weather.some((w) => WEATHER_ROW[w] === r)) ?? next[0]; x.mod += NUM.bolts; say({ e: 'skill', uid: x.uid, skill: 'bolts', hits: [x.uid], row: x.row }); }
  /** what a card does when it lands. The star has it done once more, by somebody who's landed already */
  const perform = (u: Unit, k: SkillId | undefined) => {
  const id = u.uid, at = t.field.find((x) => x.uid === m.unit), hit = (list: Unit[], row?: Row, note?: string) => say({ e: 'skill', uid: id, skill: k, hits: list.map((x) => x.uid), row, note });
  const theirs = () => foes(t, me), mine = () => t.field.filter((x) => x.side === me && x !== u && open(t, x, me)), strong = () => blamed(best(t, theirs(), 1), me);
  switch (k) {
    case 'cardigan': { const v = best(t, mine(), -1); if (v) { v.mod += NUM.cardigan; hit([v]); } else hit([]); break; }
    case 'knows': { const deck = pile(me), top = deck.slice(-4); if (hand.length && top.length) { const a = hand.reduce((x, y) => (CARD[y].power < CARD[x].power ? y : x)), b = top.reduce((x, y) => (CARD[y].power > CARD[x].power ? y : x)); hand.splice(hand.indexOf(a), 1, b); deck.splice(deck.indexOf(b), 1); deck.unshift(a); } hit([]); break; }
    case 'offyougo': { // back where it came from, with nothing to show for it
      const v = strong(); if (v) {
        hit([v]); if (skillOf(v) === 'dead') { v.mod = 0; v.base = CARD[v.card].power; say({ e: 'back', uid: v.uid }); }
        else { t.field = t.field.filter((x) => x !== v); if (v.shape !== 'osban') t.hands[v.owner].push(v.card); say({ e: 'home', uids: [v.uid], by: id }); }
      }
      drawCards(me, 1); break; // somebody always brings him something
    }
    case 'cheeks': { const l: Unit[] = []; for (let i = 0; i < 3; i++) { const f = theirs(); if (!f.length) break; const v = blamed(f[Math.floor(rand(t) * f.length)], me)!; v.mod -= NUM.cheeks; l.push(v); } if (l.length) { hit([...new Set(l)]); sweep(id); } break; }
    case 'drop': { // nobody knows what he's going to play, and that includes him
      const n = Math.floor(rand(t) * 4), v = n === 0 ? theirs() : n === 1 ? mine() : [];
      if (n === 0 && v.length) { v.forEach((x) => (x.mod -= NUM.drop)); hit(v, undefined, 'BASS!'); sweep(id); } else if (n === 1 && v.length) { v.forEach((x) => (x.mod += NUM.drop)); hit(v, undefined, 'ENCORE!'); } else if (n === 2) { hit([u], undefined, 'REMIX!'); drawCards(me, 1); } else { u.mod += NUM.solo; hit([u], undefined, 'SOLO!'); } break; }
    case 'doner': hit(mine().filter(son).concat(u)); break;
    case 'osban': { const b: Unit = { uid: t.uid++, card: u.card, side: me, owner: me, row: u.row, base: NUM.osban, mod: 0, round: t.round, shape: 'osban' }; t.field.push(b); hit([u, b]); break; }
    case 'brother': { const deck = pile(me), j = deck.findIndex((x) => x === 'knight' || x === 'lord'); if (j >= 0) { deck.push(deck.splice(j, 1)[0]); hit([], undefined, 'COME HERE!'); drawCards(me, 1); } else { u.mod += NUM.brother; hit([u], undefined, 'NO ANSWER'); } break; }
    case 'listen': { const v = strong(); if (v) { v.mod -= NUM.listen; if (CARD[v.card].skill && !v.shape) v.mute = true; hit([v]); sweep(id); } break; }
    case 'guest': hit([u]); drawCards(me, 2); break;
    case 'habits': { const v = blamed(at, me); if (v) { const gone = raw(t, v) <= NUM.habits && skillOf(v) !== 'dead'; v.mod -= NUM.habits; hit([v]); sweep(id); if (gone) { u.mod += NUM.habits; hit([u]); } } break; }
    case 'eats': { const n = t.weather.length; t.weather = []; if (n) { u.mod += NUM.eats * n; hit([u]); } break; }
    case 'hug': { const v = strong(); if (v) { v.mod -= NUM.hug; u.mod -= 1; hit([v, u]); sweep(id); } break; }
    case 'spoonful': if (at) { at.mod += NUM.spoonful; hit([at]); } break;
    case 'charge': { const n = t.field.filter((x) => x.side === them).length; if (n) { u.mod += n; hit([u]); } break; }
    case 'lostproperty': { const g = t.gone[me].filter((x) => CARD[x].skill !== 'stubborn').sort((a, b) => CARD[b].power - CARD[a].power)[0]; if (g) { t.gone[me].splice(t.gone[me].indexOf(g), 1); const r = CARD[g].row; const b: Unit = { uid: t.uid++, card: g, side: me, owner: me, row: r === 'any' ? 'mud' : r, base: CARD[g].power, mod: 0, round: t.round, mute: true }; t.field.push(b); hit([b]); } break; }
    case 'crumbs': { const v = t.field.filter((x) => x !== u && open(t, x, me) && power(t, x) <= NUM.crumbs); if (v.length) { hit(v); send(v, id); } break; }
    case 'rain': case 'damp': case 'gas': { if (!t.weather.includes(k)) t.weather.push(k); hit(t.field.filter((x) => x.row === WEATHER_ROW[k] && x !== u && !stubborn(x)), WEATHER_ROW[k]); break; }
    case 'atchoo': { const l = t.field.filter((x) => x !== u && open(t, x, me)), top = Math.max(0, ...l.map((x) => power(t, x))); const v = l.filter((x) => power(t, x) === top); if (v.length) { hit(v); send(v, id); } break; }
    case 'oneword': { const v = strong(); if (v) { v.shape = 'chair'; v.base = NUM.chair; v.mod = 0; hit([v]); } break; }
    case 'otherhand': { if (!at) break; if (at.side === me) { at.mod += NUM.otherhand; hit([at]); } else { const v = blamed(at, me)!; v.mod -= NUM.otherhand; hit([v]); sweep(id); } break; }
    case 'countten': { const v = theirs().filter((x) => x.row === m.on); if (v.length) { v.forEach((x) => (x.mod -= NUM.countten)); hit(v, m.on); sweep(id); } break; }
    case 'taxes': { const v = theirs().filter((x) => x.row === m.on); if (v.length) { v.forEach((x) => (x.mod -= NUM.taxes)); u.mod += v.length * NUM.taxes; hit(v, m.on); sweep(id); } break; }
    case 'echo': { const v = best(t, t.field.filter((x) => x.side === them), 1); if (v) { u.base = Math.max(1, power(t, v)); hit([u, v]); } break; }
    case 'stillon': { const n = Math.floor(t.gone[me].length / 2); if (n) { u.mod += n; hit([u]); } break; }
    case 'newhead': if (at) { const v = blamed(at, me)!; if (power(t, v) <= NUM.newhead) { v.side = me; hit([v]); } else hit([]); } break;
    case 'overtime': { t.weather = []; const v = mine(); v.forEach((x) => (x.mod += NUM.overtime)); hit(v); break; }
    case 'clears': if (at) { t.field = t.field.filter((x) => x !== at); hand.push(at.card); hit([at]); } break;
    case 'exchange': { const o = t.hands[them]; if (hand.length && o.length) { const a = hand.reduce((x, y) => (CARD[y].power < CARD[x].power ? y : x)), b = o[Math.floor(rand(t) * o.length)]; hand.splice(hand.indexOf(a), 1, b); o.splice(o.indexOf(b), 1, a); hit([]); } break; }
    case 'scissors': { const v = strong(); if (v) { const n = Math.min(NUM.scissors, power(t, v)); v.mod -= n; u.mod += n; hit([v, u]); sweep(id); } break; }
    case 'sulking': if (behind) { u.mod += NUM.sulking; hit([u]); } break;
    case 'myturn': if (!hand.length) { u.mod += NUM.myturn; hit([u]); } break;
    case 'signed': hit([]); drawCards(me, 1); drawCards(them, 1); break;
    case 'onestar': { const v = strong(); if (v) { v.mod -= Math.floor(power(t, v) / 2); hit([v]); sweep(id); } break; }
    case 'nobodyleaves': t.locked[them] = true; hit([]); break;
    case 'readagain': hit([]); drawCards(me, 1); break;
    case 'rightthere': { const v = mine(); v.forEach((x) => (x.mod = Math.max(0, x.mod) + NUM.rightthere)); hit(v); break; }
    case 'twoseats': { const v = mine().sort((a, b) => power(t, a) - power(t, b)).slice(0, 2); v.forEach((x) => (x.mod += NUM.twoseats)); if (v.length) hit(v); break; }
    case 'dontshake': u.base = 10 + Math.floor(rand(t) * 9); hit([u]); break;
    case 'fanfare': { const v = best(t, t.field.filter((x) => x.side === them && !x.dance && !warded(t, x)), 1); if (v) { v.dance = true; hit([v]); } break; }
    case 'donotdisturb': { const v = [strong(), best(t, mine(), -1)].filter(Boolean) as Unit[]; if (v.length) { hit(v); send(v, id); } break; }
    case 'bracelets': if (t.field.some((x) => x !== u && skillOf(x) === 'bracelets')) hit(t.field.filter((x) => skillOf(x) === 'bracelets')); break;
    case 'cup': case 'warmhands': { const v = mine().filter((x) => x.row === 'tower'); if (v.length) hit(v); break; }
    case 'decree': { const v = mine().filter((x) => x.row === 'court'); if (v.length) hit(v); break; }
    case 'peeks': { const v = [...t.hands[them]].sort((a, b) => CARD[b].power - CARD[a].power || (a < b ? -1 : 1)).slice(0, NUM.peeks); if (t.own) t.own.seen[me] = v; hit([]); if (v.length) say({ e: 'peek', side: me, cards: v }); break; }
    case 'bickers': { const v = t.field.find(baba); if (v) hit([u, v]); break; }
    case 'shield': { const v = at ?? u; v.ward = id; hit([v]); break; }
    case 'occupied': if (m.on && !t.left[them]) { t.shut[them] = m.on; hit([], m.on); } break;
    case 'oncemore': {
      if (!m.night) { hit([], undefined, 'ZZZ'); break; }
      const v = again(t, me), w = v ?? t.field.find((x) => x.uid === t.last[me] && x.side === me && !stubborn(x)) ?? u; hit([w]); if (v) perform(v, skillOf(v)); else { w.mod += NUM.oncemore; hit([w], undefined, 'SHINE'); } break;
    }
    default: break;
  }
  };
  /** the lanes: six kinds of thing, and only ever in the lane opposite */
  const kit = (u: Unit) => {
    const k = kitU(u), at = t.field.find((x) => x.uid === m.unit), id = u.uid, show = CARD[u.card].skill ?? 'stubborn'; if (!k) return;
    const hit = (list: Unit[], note?: string) => say({ e: 'skill', uid: id, skill: show, hits: list.map((x) => x.uid), note }), n = k.n ?? 0;
    const best = (l: string[]) => l.reduce<string | undefined>((b, c) => (!b || kitOf(c).p > kitOf(b).p ? c : b), undefined);
    if (k.k === 'strike') { const v = k.v === 'lane' ? across(t, me, u.row) : at && at.side !== me ? [at] : []; v.forEach((x) => (x.mod -= n)); hit(v); sweep(id); }
    else if (k.k === 'rally') hit(t.field.filter((x) => x.side === me && x !== u && (k.v === 'all' ? plain(x.card) : x.row === u.row && (k.v === 'lane' || plain(x.card)))));
    else if (k.k === 'guard') hit([u]);
    else if (k.k === 'revive') { const g = t.own!.grave![me], c = best(g); if (!c) { hit([], 'NOBODY'); return; } g.splice(g.indexOf(c), 1); const r = CARD[c].row; const b: Unit = { uid: t.uid++, card: c, side: me, owner: me, row: r === 'any' ? u.row : r, base: kitOf(c).p, mod: 0, round: t.round, mute: true, r2: true, at: t.own!.turns }; t.field.push(b); hit([b]); }
    else if (k.k === 'steal') {
      if (t.own!.stole![me]) { hit([], 'ONCE A MATCH'); return; }
      if (k.v === 'field') { if (at && at.side !== me && power(t, at) <= n) { t.own!.stole![me] = true; at.side = me; at.at = t.own!.turns; at.ward = undefined; hit([at]); } return; }
      const from = k.v === 'grave' ? t.own!.grave![them] : t.hands[them], c = k.v === 'grave' ? best(from) : from[Math.floor(rand(t) * from.length)]; if (!c) { hit([], 'NOTHING'); return; }
      t.own!.stole![me] = true; from.splice(from.indexOf(c), 1); hand.push(c); hit([]); say({ e: 'took', side: me, from: k.v === 'grave' ? 'grave' : 'hand' }); if (k.v === 'hand') drawCards(them, 1);
    }
    else if (k.k === 'spy') { if (k.v === 'draw') { hit([]); drawCards(me, n); const d = t.own!.piles[me]; for (let i = 0; i < n && hand.length > 1; i++) { const w = hand.reduce((x, y) => (kitOf(y).p < kitOf(x).p ? y : x)); hand.splice(hand.indexOf(w), 1); d.unshift(w); } } else { const v = [...t.hands[them]].sort((a, b) => kitOf(b).p - kitOf(a).p || (a < b ? -1 : 1)).slice(0, n); t.own!.seen[me] = v; hit([]); if (v.length) say({ e: 'peek', side: me, cards: v }); } }
  };
  if (v2) { if (!mute && !caught) kit(u); } else perform(u, mute || caught ? undefined : c.skill); if (baba(u) && t.field.includes(u)) { const x = t.field.find((y) => skillOf(y) === 'bickers'); if (x) say({ e: 'skill', uid: x.uid, skill: 'bickers', hits: [x.uid, u.uid] }); }
  if (t.own && !mute && !caught && t.field.includes(u) && !u.shape) for (const d of duoOf(u.card)) {
    const w = t.field.find((x) => x.side === me && x !== u && !x.mute && !x.shape && x.card === (d.a === u.card ? d.b : d.a)); if (!w || t.own.duos.includes(d.id)) continue; t.own.duos.push(d.id);
    const pair = [u, w], a = u.card === d.a ? u : w, b = a === u ? w : u, f = foes(t, me), rest = t.field.filter((x) => x.side === me && !pair.includes(x) && open(t, x, me)); let hits: Unit[] = [], out: Unit[] = [];
    const by = (sign: 1 | -1, n: number) => [...f].sort((x, y) => (power(t, x) - power(t, y)) * sign || x.uid - y.uid).slice(0, n);
    if (d.id === 'dinner') { rest.forEach((x) => (x.mod += 2)); hits = rest; }
    else if (d.id === 'coats') { t.weather = []; hits = [...rest, ...pair]; hits.forEach((x) => (x.mod += 1)); }
    else if (d.id === 'loud') { hits = by(-1, 3); hits.forEach((x) => (x.mod -= 3)); }
    else if (d.id === 'eclipse' || d.id === 'spoons') { if (d.id === 'eclipse') t.weather = []; pair.forEach((x) => (x.mod += 7)); }
    else if (d.id === 'confession') { b.mod += 8; hits = f; f.forEach((x) => (x.mod -= 1)); }
    else if (d.id === 'therapy') out = by(-1, 1); else if (d.id === 'shift') out = by(1, 2);
    else if (d.id === 'throne') { pair.forEach((x) => (x.mod += 4)); t.locked[them] = true; }
    say({ e: 'duo', side: me, duo: d.id, uids: [a.uid, b.uid], hits: [...hits, ...out].map((x) => x.uid) }); if (out.length) send(out, u.uid); sweep(u.uid);
  }
  if (t.field.includes(u)) t.last[me] = u.uid;
  if (!hand.length) leave(me); else if (t.plays >= MAX_PLAYS && !t.left[them]) startTurn(them);
  return { table: t, events };
}

/** the table after a list of moves; anything that isn't allowed is skipped */
export function replay(seed: number, first: Side, moves: Move[], edition = EDITION, war?: War): Table { return moves.reduce((t, m) => apply(t, m).table, deal(seed, first, edition, war)); }

/** every way to put a card down */
export function plays(t: Table, side: Side = t.turn, night = false): Extract<Move, { t: 'play' }>[] {
  const out: Extract<Move, { t: 'play' }>[] = [];
  for (const card of t.hands[side]) { const c = CARD[card], dark = night && c.skill === 'oncemore' && !lanes(t) ? { night: true as const } : {}, rows = (c.row === 'any' ? ROWS : [c.row]).filter((r) => r !== t.shut[side]), n = needs(t, side, card, night); for (const row of rows) { if (!n) out.push({ t: 'play', card, row, ...dark }); else if (n.kind === 'unit') n.units!.forEach((unit) => out.push({ t: 'play', card, row, unit, ...dark })); else n.rows!.forEach((on) => out.push({ t: 'play', card, row, on, ...dark })); } }
  return out;
}
