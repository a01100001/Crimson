// The rules of the castle game. No drawing, no clock, no DOM: the same code
// runs on the phone, in the tests and in the simulated players that check that
// every level can be won (scripts/game/simulate.mjs).

export const VOID = -1;
export const EMPTY = 0;
// 1..6 are the six things worth stealing
export const LANCE_H = 7; // clears its row
export const LANCE_V = 8; // clears its column
export const KEG = 9; // clears everything around it
export const BAT = 10; // flies to something that is still needed
export const SUN = 11; // clears every tile of one kind
export const RELIC = 12; // something of Foküs's; it has to reach the floor
export const INK = 13; // sits in a cell and spreads when it is left alone
export const CRATE = 14; // breaks when something next to it is matched

export const isColour = (k: number) => k >= 1 && k <= 6;
export const isSpecial = (k: number) => k >= LANCE_H && k <= SUN;
const isLoose = (k: number) => (k >= 1 && k <= RELIC);

export type GoalKey = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6' | 'web' | 'crate' | 'ink' | 'relic';
export type Goals = Partial<Record<GoalKey, number>>;

export interface Level {
  n: number;
  /**
   * One string per row:  . tile   # no cell   w web   W double web   l chained tile
   * L chained tile over a web   c crate   C double crate   i ink   r relic
   */
  map: string[];
  /** which of the six tiles turn up */
  tiles: number[];
  goals: Goals;
  /** one of the two: a number of moves, or a clock that stops while things fall */
  moves?: number;
  seconds?: number;
}

/** What one swap does, in the order in which it happens. The view plays these back. */
export type Fx =
  | { k: 'row' | 'col'; at: number; wide: number }
  | { k: 'keg'; at: number; r: number }
  | { k: 'bat'; at: number; to: number; carries?: number }
  | { k: 'sun'; at: number; cells: number[] }
  | { k: 'nova'; at: number };
export interface Gone { at: number; kind: number; id: number; fx: number }
export interface Snap { kind: Int8Array; id: Int32Array; web: Int8Array; lock: Int8Array; hp: Int8Array }
export type Step =
  | { t: 'swap'; a: number; b: number; back: boolean; snap: Snap }
  | { t: 'clear'; gone: Gone[]; webs: number[]; locks: number[]; crates: number[]; fx: Fx[]; made: { at: number; kind: number; id: number; from: number[] }[]; turned: number[]; chain: number; goals: Goals; snap: Snap }
  | { t: 'fall'; paths: { id: number; kind: number; from: number; to: { at: number; tick: number }[] }[]; ticks: number; snap: Snap }
  | { t: 'relic'; gone: Gone[]; goals: Goals; snap: Snap }
  | { t: 'ink'; from: number; to: number; snap: Snap }
  | { t: 'shuffle'; snap: Snap }
  | { t: 'bonus'; cells: number[]; snap: Snap };

export interface Move { a: number; b: number }

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Game {
  w = 0;
  h = 0;
  kind!: Int8Array;
  id!: Int32Array;
  web!: Int8Array;
  lock!: Int8Array;
  hp!: Int8Array;
  goals: Goals = {};
  left = 0;
  made = 0; // specials made, for the simulated players
  steps: Step[] | null = [];
  private nextId = 1;
  private relicsToCome = 0;
  private inkHit = false;
  private done!: Uint8Array;
  private gone: Gone[] = [];
  private webs: number[] = [];
  private locks: number[] = [];
  private crates: number[] = [];
  private fx: Fx[] = [];
  private cur = -1;

  constructor(public level: Level, private rand: () => number = Math.random) {
    if (!level) return;
    this.h = level.map.length;
    this.w = level.map[0].length;
    const n = this.w * this.h;
    this.kind = new Int8Array(n);
    this.id = new Int32Array(n);
    this.web = new Int8Array(n);
    this.lock = new Int8Array(n);
    this.hp = new Int8Array(n);
    this.done = new Uint8Array(n);
    this.left = level.moves ?? 0;
    this.goals = { ...level.goals };
    let relics = 0;
    const fill: number[] = [];
    for (let i = 0; i < n; i++) {
      const c = level.map[(i / this.w) | 0][i % this.w];
      if (c === '#') { this.kind[i] = VOID; continue; }
      if (c === 'w' || c === 'L') this.web[i] = 1;
      if (c === 'W') this.web[i] = 2;
      if (c === 'l' || c === 'L') this.lock[i] = 1;
      if (c === 'c' || c === 'C') { this.kind[i] = CRATE; this.hp[i] = c === 'C' ? 2 : 1; }
      else if (c === 'i') this.kind[i] = INK;
      else if (c === 'r') { this.kind[i] = RELIC; relics++; }
      else fill.push(i);
      this.id[i] = this.nextId++;
    }
    this.relicsToCome = Math.max(0, (level.goals.relic ?? 0) - relics);
    for (let tries = 0; tries < 300; tries++) {
      for (const i of fill) this.kind[i] = 0;
      for (const i of fill) {
        for (let t = 0; t < 12; t++) {
          this.kind[i] = this.pick();
          if (!this.matchAt(i)) break;
        }
      }
      if (!fill.some((i) => this.matchAt(i)) && this.moves().length >= 3) break;
    }
  }

  clone(): Game {
    const g = new Game(undefined as unknown as Level, this.rand);
    Object.assign(g, this);
    g.kind = this.kind.slice(); g.id = this.id.slice(); g.web = this.web.slice(); g.lock = this.lock.slice(); g.hp = this.hp.slice();
    g.done = new Uint8Array(this.done.length);
    g.goals = { ...this.goals };
    g.steps = null;
    g.reset();
    return g;
  }
  get won(): boolean {
    for (const k in this.goals) if ((this.goals[k as GoalKey] ?? 0) > 0) return false;
    return true;
  }
  snap(): Snap {
    return { kind: this.kind.slice(), id: this.id.slice(), web: this.web.slice(), lock: this.lock.slice(), hp: this.hp.slice() };
  }
  private pick() {
    return this.level.tiles[(this.rand() * this.level.tiles.length) | 0];
  }
  private goal(k: GoalKey) {
    if (this.goals[k]) this.goals[k]!--;
  }

  // ---- looking at the board
  private same(x: number, y: number, k: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.kind[y * this.w + x] === k;
  }
  matchAt(i: number): boolean {
    const k = this.kind[i];
    if (!isColour(k)) return false;
    const x = i % this.w, y = (i / this.w) | 0;
    let n = 1;
    for (let d = 1; this.same(x - d, y, k); d++) n++;
    for (let d = 1; this.same(x + d, y, k); d++) n++;
    if (n >= 3) return true;
    n = 1;
    for (let d = 1; this.same(x, y - d, k); d++) n++;
    for (let d = 1; this.same(x, y + d, k); d++) n++;
    if (n >= 3) return true;
    for (const dx of [-1, 1]) if (this.same(x + dx, y, k)) for (const dy of [-1, 1]) if (this.same(x, y + dy, k) && this.same(x + dx, y + dy, k)) return true;
    return false;
  }
  private near(a: number, b: number) {
    const dx = Math.abs((a % this.w) - (b % this.w)), dy = Math.abs(((a / this.w) | 0) - ((b / this.w) | 0));
    return dx + dy === 1;
  }
  /** can this tile be picked up at all */
  loose(i: number) {
    return i >= 0 && i < this.kind.length && isLoose(this.kind[i]) && !this.lock[i];
  }
  legal(a: number, b: number): boolean {
    if (a === b) return this.loose(a) && isSpecial(this.kind[a]);
    if (!this.near(a, b) || !this.loose(a) || !this.loose(b)) return false;
    const ka = this.kind[a], kb = this.kind[b];
    if (isSpecial(ka) || isSpecial(kb)) return true;
    if (ka === kb) return false;
    this.kind[a] = kb; this.kind[b] = ka;
    const ok = this.matchAt(a) || this.matchAt(b);
    this.kind[a] = ka; this.kind[b] = kb;
    return ok;
  }
  moves(): Move[] {
    const out: Move[] = [];
    for (let i = 0; i < this.kind.length; i++) {
      if (!this.loose(i)) continue;
      if (isSpecial(this.kind[i])) out.push({ a: i, b: i });
      if (i % this.w < this.w - 1 && this.legal(i, i + 1)) out.push({ a: i, b: i + 1 });
      if (i + this.w < this.kind.length && this.legal(i, i + this.w)) out.push({ a: i, b: i + this.w });
    }
    return out;
  }

  // ---- one swap, or a tap on a special (a === b)
  play(a: number, b: number): boolean {
    if (!this.legal(a, b)) {
      if (this.steps && a !== b && this.near(a, b) && this.loose(a) && this.loose(b)) this.steps.push({ t: 'swap', a, b, back: true, snap: this.snap() });
      return false;
    }
    if (this.level.moves) this.left--;
    this.inkHit = false;
    this.first(a, b);
    for (let chain = 1; ; chain++) {
      this.settle();
      const comps = this.matches();
      if (!comps.length) break;
      this.begin();
      const made = this.takeMatches(comps, -1, -1);
      this.finish(made, chain, []);
    }
    if (!this.won) {
      this.spread();
      this.ensureMoves();
    }
    return true;
  }
  /** What the first wave of a move would do, for the simulated players. */
  peek(m: Move): Game {
    const g = this.clone();
    if (g.level.moves) g.left--;
    g.first(m.a, m.b);
    return g;
  }
  private first(a: number, b: number) {
    const ka = this.kind[a], kb = this.kind[b];
    if (a !== b) {
      this.kind[a] = kb; this.kind[b] = ka;
      const t = this.id[a]; this.id[a] = this.id[b]; this.id[b] = t;
      this.steps?.push({ t: 'swap', a, b, back: false, snap: this.snap() });
    }
    this.begin();
    let turned: number[] = [];
    let made: Made[] = [];
    if (a === b) this.clear(a);
    else if (isSpecial(ka) && isSpecial(kb)) turned = this.combine(a, b);
    else {
      const s = isSpecial(ka) ? b : isSpecial(kb) ? a : -1; // where the special is now
      if (s >= 0) {
        const other = s === b ? a : b;
        // matched first, so that a new special can come out of the same swap
        const comps = this.matches().filter((c) => c.cells.includes(other));
        const c = this.kind[other];
        if (this.kind[s] === SUN && isColour(c)) this.sun(s, c);
        else {
          made = this.takeMatches(comps, a, b);
          this.clear(s);
        }
      } else made = this.takeMatches(this.matches(), a, b);
    }
    this.finish(made, 1, turned);
  }

  // ---- clearing
  private reset() {
    this.gone = []; this.webs = []; this.locks = []; this.crates = []; this.fx = []; this.cur = -1;
  }
  private begin() {
    this.done.fill(0);
    this.reset();
  }
  private finish(made: Made[], chain: number, turned: number[]) {
    const out: { at: number; kind: number; id: number; from: number[] }[] = [];
    for (const m of made) {
      if (this.kind[m.at] !== EMPTY) continue;
      this.kind[m.at] = m.kind;
      this.id[m.at] = this.nextId++;
      this.made += m.kind === SUN ? 3 : m.kind === KEG ? 1.6 : 1.2;
      out.push({ at: m.at, kind: m.kind, id: this.id[m.at], from: m.from });
    }
    this.steps?.push({ t: 'clear', gone: this.gone, webs: this.webs, locks: this.locks, crates: this.crates, fx: this.fx, made: out, turned, chain, goals: { ...this.goals }, snap: this.snap() });
  }
  private clear(i: number) {
    const k = this.kind[i];
    if (this.done[i] || k === VOID || k === RELIC || k === EMPTY) return;
    this.done[i] = 1;
    if (k === CRATE) {
      this.crates.push(i);
      if (--this.hp[i] <= 0) {
        this.kind[i] = EMPTY;
        this.gone.push({ at: i, kind: k, id: this.id[i], fx: this.cur });
        this.goal('crate');
        this.sweep(i);
      }
      return;
    }
    if (k === INK) {
      this.inkHit = true;
      this.kind[i] = EMPTY;
      this.gone.push({ at: i, kind: k, id: this.id[i], fx: this.cur });
      this.goal('ink');
      return;
    }
    if (this.lock[i]) {
      this.lock[i] = 0;
      this.locks.push(i);
      return;
    }
    this.sweep(i);
    this.kind[i] = EMPTY;
    this.gone.push({ at: i, kind: k, id: this.id[i], fx: this.cur });
    if (isColour(k)) this.goal(`c${k}` as GoalKey);
    else this.fire(i, k);
  }
  private sweep(i: number) {
    if (this.web[i]) {
      this.web[i]--;
      this.webs.push(i);
      if (!this.web[i]) this.goal('web');
    }
  }
  private around(i: number, fn: (j: number) => void) {
    const x = i % this.w;
    if (x > 0) fn(i - 1);
    if (x < this.w - 1) fn(i + 1);
    if (i >= this.w) fn(i - this.w);
    if (i + this.w < this.kind.length) fn(i + this.w);
  }
  private during(f: Fx, fn: () => void) {
    const was = this.cur;
    this.fx.push(f);
    this.cur = this.fx.length - 1;
    fn();
    this.cur = was;
  }
  private fire(i: number, k: number) {
    if (k === LANCE_H) this.row(i, 0);
    else if (k === LANCE_V) this.col(i, 0);
    else if (k === KEG) this.blast(i, 1);
    else if (k === BAT) this.bat(i);
    else if (k === SUN) this.sun(i, this.common());
  }
  private row(i: number, wide: number) {
    const y = (i / this.w) | 0;
    this.during({ k: 'row', at: i, wide }, () => {
      for (let yy = Math.max(0, y - wide); yy <= Math.min(this.h - 1, y + wide); yy++) for (let x = 0; x < this.w; x++) this.clear(yy * this.w + x);
    });
  }
  private col(i: number, wide: number) {
    const x = i % this.w;
    this.during({ k: 'col', at: i, wide }, () => {
      for (let xx = Math.max(0, x - wide); xx <= Math.min(this.w - 1, x + wide); xx++) for (let y = 0; y < this.h; y++) this.clear(y * this.w + xx);
    });
  }
  private blast(i: number, r: number) {
    const x = i % this.w, y = (i / this.w) | 0;
    this.during({ k: 'keg', at: i, r }, () => {
      for (let yy = Math.max(0, y - r); yy <= Math.min(this.h - 1, y + r); yy++) for (let xx = Math.max(0, x - r); xx <= Math.min(this.w - 1, x + r); xx++) this.clear(yy * this.w + xx);
    });
  }
  private bat(i: number, carries?: number) {
    // it kicks off from its neighbours, then goes where it is needed
    this.around(i, (j) => this.clear(j));
    const to = this.wanted();
    if (to < 0) return;
    this.during({ k: 'bat', at: i, to, carries }, () => {
      this.clear(to);
      if (carries) this.fire(to, carries);
    });
  }
  /** the best place for a bat: whatever is still in the way of winning */
  private wanted(): number {
    let best: number[] = [];
    let top = -1;
    for (let i = 0; i < this.kind.length; i++) {
      const k = this.kind[i];
      if (this.done[i] || k === VOID || k === EMPTY || k === RELIC) continue;
      let v = isSpecial(k) ? 0.5 : 1;
      if (k === INK) v = this.goals.ink ? 9 : 6;
      else if (k === CRATE) v = this.goals.crate ? 8 : 5;
      else if (this.web[i] && this.goals.web) v = this.lock[i] ? 7.5 : 8;
      else if (isColour(k) && this.goals[`c${k}` as GoalKey]) v = 6;
      else if (this.lock[i]) v = 4;
      if (this.goals.relic) for (let j = i - this.w; j >= 0; j -= this.w) if (this.kind[j] === RELIC) v = Math.max(v, 8.5);
      if (v > top) { top = v; best = [i]; } else if (v === top) best.push(i);
    }
    return best.length ? best[(this.rand() * best.length) | 0] : -1;
  }
  private common(): number {
    const n = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < this.kind.length; i++) if (isColour(this.kind[i])) n[this.kind[i]] += 1;
    let best = 0;
    for (let c = 1; c <= 6; c++) if (n[c] * (this.goals[`c${c}` as GoalKey] ? 2 : 1) > (best ? n[best] * (this.goals[`c${best}` as GoalKey] ? 2 : 1) : 0)) best = c;
    return best;
  }
  private sun(i: number, c: number) {
    const cells: number[] = [];
    for (let j = 0; j < this.kind.length; j++) if (this.kind[j] === c) cells.push(j);
    if (this.kind[i] === SUN) { // set off by hand
      this.done[i] = 1;
      this.sweep(i);
      this.kind[i] = EMPTY;
      this.gone.push({ at: i, kind: SUN, id: this.id[i], fx: this.cur });
    }
    this.during({ k: 'sun', at: i, cells }, () => cells.forEach((j) => this.clear(j)));
  }
  /** two specials put together; returns the cells that turned into something else first */
  private combine(a: number, b: number): number[] {
    const ka = this.kind[a], kb = this.kind[b];
    const take = (i: number) => {
      this.done[i] = 1;
      this.sweep(i);
      this.gone.push({ at: i, kind: this.kind[i], id: this.id[i], fx: -1 });
      this.kind[i] = EMPTY;
    };
    take(a); take(b);
    const lance = (k: number) => k === LANCE_H || k === LANCE_V;
    if (ka === SUN && kb === SUN) {
      this.during({ k: 'nova', at: b }, () => { for (let i = 0; i < this.kind.length; i++) this.clear(i); });
      return [];
    }
    if (ka === SUN || kb === SUN) {
      const s = ka === SUN ? kb : ka;
      const c = this.common();
      const cells: number[] = [];
      for (let i = 0; i < this.kind.length; i++) if (this.kind[i] === c && !this.lock[i]) {
        cells.push(i);
        this.goal(`c${c}` as GoalKey);
        this.kind[i] = lance(s) ? (this.rand() < 0.5 ? LANCE_H : LANCE_V) : s;
      }
      this.during({ k: 'sun', at: b, cells }, () => cells.forEach((j) => this.clear(j)));
      return cells;
    }
    if (ka === BAT && kb === BAT) { this.bat(b); this.bat(b); this.bat(b); return []; }
    if (ka === BAT || kb === BAT) { this.bat(b, ka === BAT ? kb : ka); return []; }
    if (lance(ka) && lance(kb)) { this.row(b, 0); this.col(b, 0); return []; }
    if (ka === KEG && kb === KEG) { this.blast(b, 2); return []; }
    this.row(b, 1); this.col(b, 1);
    return [];
  }

  // ---- matches
  matches(): Comp[] {
    const { w, h, kind } = this;
    const n = w * h;
    const parent = new Int16Array(n).fill(-1);
    const find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    const join = (cells: number[]) => {
      for (const c of cells) if (parent[c] < 0) parent[c] = c;
      for (const c of cells) parent[find(c)] = find(cells[0]);
    };
    const runs: { cells: number[]; way: 'h' | 'v' | 'sq' }[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w;) {
      const k = kind[y * w + x];
      let e = x + 1;
      if (isColour(k)) {
        while (e < w && kind[y * w + e] === k) e++;
        if (e - x >= 3) runs.push({ way: 'h', cells: Array.from({ length: e - x }, (_, d) => y * w + x + d) });
      }
      x = e;
    }
    for (let x = 0; x < w; x++) for (let y = 0; y < h;) {
      const k = kind[y * w + x];
      let e = y + 1;
      if (isColour(k)) {
        while (e < h && kind[e * w + x] === k) e++;
        if (e - y >= 3) runs.push({ way: 'v', cells: Array.from({ length: e - y }, (_, d) => (y + d) * w + x) });
      }
      y = e;
    }
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const i = y * w + x, k = kind[i];
      if (isColour(k) && kind[i + 1] === k && kind[i + w] === k && kind[i + w + 1] === k) runs.push({ way: 'sq', cells: [i, i + 1, i + w, i + w + 1] });
    }
    for (const r of runs) join(r.cells);
    const comps = new Map<number, Comp>();
    for (const r of runs) {
      const root = find(r.cells[0]);
      const c = comps.get(root) ?? { cells: [], h: 0, v: 0, sq: false, cross: -1 };
      for (const i of r.cells) {
        if (!c.cells.includes(i)) c.cells.push(i);
        else if (r.way === 'v' && c.h) c.cross = i;
      }
      if (r.way === 'h') c.h = Math.max(c.h, r.cells.length);
      else if (r.way === 'v') c.v = Math.max(c.v, r.cells.length);
      else c.sq = true;
      comps.set(root, c);
    }
    return [...comps.values()];
  }
  private takeMatches(comps: Comp[], a: number, b: number): Made[] {
    const made: Made[] = [];
    for (const c of comps) {
      const long = Math.max(c.h, c.v);
      const kind = long >= 5 ? SUN : c.h && c.v ? KEG : long === 4 ? (c.h ? LANCE_H : LANCE_V) : c.sq ? BAT : 0;
      const free = c.cells.filter((i) => !this.lock[i]);
      if (kind && free.length) {
        const at = free.includes(b) ? b : free.includes(a) ? a : free.includes(c.cross) ? c.cross : free[free.length >> 1];
        made.push({ at, kind, from: c.cells });
      }
      for (const i of c.cells) this.clear(i);
      for (const i of c.cells) this.around(i, (j) => { if (this.kind[j] === CRATE || this.kind[j] === INK) this.clear(j); });
    }
    return made;
  }

  // ---- falling
  private sealed(i: number): boolean {
    for (let j = i - this.w; j >= 0; j -= this.w) {
      const k = this.kind[j];
      if (k === VOID || k === EMPTY) continue;
      return !this.loose(j);
    }
    return false;
  }
  private fall() {
    const { w, h, kind, id } = this;
    const paths = new Map<number, { id: number; kind: number; from: number; to: { at: number; tick: number }[] }>();
    const top = new Int16Array(w).fill(-1);
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (kind[y * w + x] !== VOID) { top[x] = y * w + x; break; }
    let tick = 0;
    const move = (from: number, to: number) => {
      const p = paths.get(id[from]) ?? { id: id[from], kind: kind[from], from, to: [] };
      p.to.push({ at: to, tick });
      paths.set(id[from], p);
      kind[to] = kind[from]; id[to] = id[from];
      kind[from] = EMPTY;
      this.done[to] = 1;
    };
    for (; tick < 60; tick++) {
      let moved = false;
      this.done.fill(0);
      for (let y = h - 1; y >= 0; y--) for (let n = 0; n < w; n++) {
        const x = tick & 1 ? w - 1 - n : n;
        const i = y * w + x;
        if (kind[i] !== EMPTY) continue;
        if (i === top[x]) {
          const relic = this.relicsToCome > 0 && !kind.includes(RELIC);
          if (relic) this.relicsToCome--;
          kind[i] = relic ? RELIC : this.pick();
          id[i] = this.nextId++;
          this.done[i] = 1;
          paths.set(id[i], { id: id[i], kind: kind[i], from: -1, to: [{ at: i, tick }] });
          moved = true;
          continue;
        }
        let up = i - w;
        while (kind[up] === VOID) up -= w;
        if (kind[up] !== EMPTY && this.loose(up)) {
          if (!this.done[up]) { move(up, i); moved = true; }
          continue;
        }
        if (!this.sealed(i)) { moved = true; continue; } // something is on its way
        const sides = (tick + y) & 1 ? [-1, 1] : [1, -1];
        for (const d of sides) {
          const sx = x + d;
          if (sx < 0 || sx >= w || y === 0) continue;
          const src = i - w + d;
          if (kind[src] !== EMPTY && this.loose(src) && !this.done[src] && kind[i + d] !== EMPTY) { move(src, i); moved = true; break; }
        }
      }
      if (!moved) break;
    }
    if (paths.size) this.steps?.push({ t: 'fall', paths: [...paths.values()], ticks: tick, snap: this.snap() });
  }
  private settle() {
    for (;;) {
      this.fall();
      const out: Gone[] = [];
      for (let x = 0; x < this.w; x++) for (let y = this.h - 1; y >= 0; y--) {
        const i = y * this.w + x;
        if (this.kind[i] === VOID) continue;
        if (this.kind[i] === RELIC) {
          out.push({ at: i, kind: RELIC, id: this.id[i], fx: -1 });
          this.kind[i] = EMPTY;
          this.goal('relic');
        }
        break;
      }
      if (!out.length) return;
      this.steps?.push({ t: 'relic', gone: out, goals: { ...this.goals }, snap: this.snap() });
    }
  }

  // ---- after the dust has settled
  private spread() {
    if (this.inkHit) return;
    const from: [number, number][] = [];
    for (let i = 0; i < this.kind.length; i++) if (this.kind[i] === INK) this.around(i, (j) => { if (isColour(this.kind[j]) && !this.lock[j]) from.push([i, j]); });
    if (!from.length) return;
    const [i, j] = from[(this.rand() * from.length) | 0];
    this.kind[j] = INK;
    this.id[j] = this.nextId++;
    // what grew has to go as well
    if (this.goals.ink) this.goals.ink++;
    this.steps?.push({ t: 'ink', from: i, to: j, snap: this.snap() });
  }
  private ensureMoves() {
    if (this.moves().length) return;
    const at: number[] = [];
    for (let i = 0; i < this.kind.length; i++) if (isColour(this.kind[i]) && !this.lock[i]) at.push(i);
    for (let t = 0; t < 400; t++) {
      for (let n = at.length - 1; n > 0; n--) {
        const m = (this.rand() * (n + 1)) | 0;
        const a = at[n], b = at[m];
        const k = this.kind[a]; this.kind[a] = this.kind[b]; this.kind[b] = k;
        const d = this.id[a]; this.id[a] = this.id[b]; this.id[b] = d;
      }
      // the tiles that are there may not do, so later tries bring in others
      if (t > 60) for (const i of at) { this.kind[i] = this.pick(); this.id[i] = this.nextId++; }
      if (!at.some((i) => this.matchAt(i)) && this.moves().length) break;
    }
    this.steps?.push({ t: 'shuffle', snap: this.snap() });
  }

  /** Won with moves to spare: they turn into lances and go off. Only for show. */
  bonus(n: number): void {
    const at: number[] = [];
    for (let i = 0; i < this.kind.length; i++) if (isColour(this.kind[i]) && !this.lock[i]) at.push(i);
    const cells: number[] = [];
    for (let k = 0; k < n && at.length; k++) {
      const i = at.splice((this.rand() * at.length) | 0, 1)[0];
      this.kind[i] = this.rand() < 0.75 ? (this.rand() < 0.5 ? LANCE_H : LANCE_V) : KEG;
      this.id[i] = this.nextId++;
      cells.push(i);
    }
    for (let i = 0; i < this.kind.length; i++) if (isSpecial(this.kind[i]) && !cells.includes(i)) cells.push(i);
    if (!cells.length) return;
    this.steps?.push({ t: 'bonus', cells, snap: this.snap() });
    this.begin();
    for (const i of cells) this.clear(i);
    this.finish([], 1, []);
    this.settle();
  }
}

interface Made { at: number; kind: number; from: number[] }
interface Comp { cells: number[]; h: number; v: number; sq: boolean; cross: number }
