import { actor, emote, kit, CAST_NAMES } from '../yard/cast';
import { GARDEN, thing, type Thing } from '../yard/farm';
import { hear } from '../yard/noises';
import { C, Px, blend } from '../yard/px';
import type { Beat } from '../yard/script';
import { Yard, type Scene } from '../yard/yard';
import { look, person, type Act, type Look, type View } from './people';
import { CELL, solid, type Folk, type Land, type Solid } from './place';
import { RIPE, job, known, lying, newsOf, standing, wantOf, yet, type Job, type WalkSave } from './save';

// The garden, or somewhere further away, with her in it. The page moves her
// about with a thumb; this class knows what she can walk through, who and what
// is near her, and draws it. In the garden he goes on with whatever he is
// doing; anywhere else he comes along behind her.

export type Near =
  | { k: 'folk'; f: Folk }
  | { k: 'item'; item: string; at: [number, number] }
  | { k: 'plot'; i: number; job: Job }
  | { k: 'fish'; i: number }
  | { k: 'seat'; i: number }
  | { k: 'look'; i: number }
  | { k: 'bus' }
  | { k: 'door' };
const PACE = 88;
/** somebody who has been forgotten */
const grey = (p: Px): Px => { const q = new Px(p.w, p.h).at(p.ox, p.oy); for (let i = 0; i < p.d.length; i++) { const c = p.d[i]; if (c) { const m = 70 + Math.round(((c & 255) * 0.3 + ((c >> 8) & 255) * 0.55 + ((c >> 16) & 255) * 0.15) * 0.5); q.d[i] = ((c & 0xff000000) | (m << 16) | (m << 8) | m) >>> 0; } } return q; };

interface Person { f: Folk; at: [number, number]; to?: [number, number]; look?: Look; since: number; act: string; face: 'l' | 'r'; /** how long he has been out of breath */ ran?: number }

export class Walk extends Yard {
  readonly where: Land;
  me: { x: number; y: number; view: View; flip: boolean; act: Act; since: number };
  /** where the thumb pushes, -1 to 1 */
  stick: [number, number] = [0, 0];
  onNear?: (n: Near | null) => void;
  /** she has walked to what she tapped */
  onReach?: (n: Near) => void;
  onNote?: (i: number) => void;
  /** somebody shy has run away from her */
  onShy?: (f: Folk) => void;
  /** her float has gone under */
  float: null | { at: [number, number]; bite: number; gone: number; in: number } = null;
  near: Near | null = null;
  private her: Look;
  private people: Person[] = [];
  private walls: Solid;
  private way: [number, number][] = [];
  private goal: Near | null = null;
  private trail: [number, number][] = [];
  private lies: { item: string; at: [number, number] }[] = [];
  private pops: { item: string; x: number; y: number; t: number }[] = [];
  private stepped = 0;
  private stuck = 0;
  private sat: number | null = null;
  /** where he goes when she sits down: he knows when he isn't wanted */
  private aside?: [number, number];
  private sc: WalkSave;
  private extra: Thing[] = [];
  private seen = new Set<number>();
  private busy = 0;
  private glance = 1;

  constructor(w: number, h: number, o: Scene & { place: Land; her: string }, save: WalkSave) {
    super(w, h, { ...o, season: o.place.season ?? o.season });
    this.where = o.place;
    this.her = look(o.her);
    this.sc = save;
    this.me = { x: o.place.start[0], y: o.place.start[1], view: 'f', flip: false, act: 'stand', since: 0 };
    this.walls = { w: 0, h: 0, x0: 0, y0: 0, d: new Uint8Array() };
    this.know(save, true);
    this.cam = this.clamp([this.me.x, this.me.y - 20]);
    if (!this.home_) { this.fox.x = this.me.x - 26; this.fox.y = this.me.y - 4; this.fox.pose = 'stand'; }
  }
  /** the garden, where he has things to do */
  get home_() { return this.where.id === GARDEN.id; }
  get speaking() { return Math.hypot(this.fox.x - this.me.x, this.fox.y - this.me.y) < 150; }
  get folk() { return this.people.map((p) => ({ id: p.f.id, at: p.at })); }

  /** She has done something: what lies about, who stands where and what grows may have changed. */
  know(s: WalkSave, first = false) {
    this.sc = s;
    this.lies = lying(this.where, s);
    this.extra = this.where.keeps.filter((k) => (s.stamps[k.place] ?? 0) > 0 && s.been.includes(`done:${k.place}`)).map((k) => ({ n: k.n, x: k.at[0], y: k.at[1] }));
    const old = new Map(this.people.map((p) => [p.f.id, p]));
    this.people = this.where.folk.map((f) => {
      const p = old.get(f.id), at = standing(s, this.where, f);
      if (!p) return { f, at: [...at] as [number, number], look: f.look.startsWith('person ') ? look(f.look.slice(7)) : undefined, since: this.t, act: f.act, face: f.face };
      if (p.at[0] !== at[0] || p.at[1] !== at[1]) p.to = at;
      return p;
    });
    const all = [...this.things, ...this.extra];
    this.walls = solid(this.where, all);
    // somebody large in the road is in the way until he moves
    for (const p of this.people) if (/^(camel|goat)/.test(p.f.look)) this.block(p.to ?? p.at, 30, 12);
    if (!first) this.look();
  }
  private block([x, y]: [number, number], a: number, b: number) { const s = this.walls; for (let j = Math.floor((y - b - s.y0) / CELL); j <= Math.floor((y - s.y0) / CELL); j++) for (let i = Math.floor((x - a - s.x0) / CELL); i <= Math.floor((x + a - s.x0) / CELL); i++) if (i >= 0 && j >= 0 && i < s.w && j < s.h) s.d[j * s.w + i] = 1; }
  private shut(x: number, y: number) { const s = this.walls, i = Math.floor((x - s.x0) / CELL), j = Math.floor((y - s.y0) / CELL); return i < 0 || j < 0 || i >= s.w || j >= s.h || !!s.d[j * s.w + i]; }
  can(x: number, y: number) { return !this.shut(x - 4, y) && !this.shut(x + 4, y) && !this.shut(x, y - 3); }

  /** Put her somewhere: where she was yesterday, if one can stand there. */
  place_(x: number, y: number) { if (this.can(x, y)) { this.me.x = x; this.me.y = y; this.cam = this.clamp([x, y - 20]); if (!this.home_) { this.fox.x = x - 24; this.fox.y = y - 3; } } this.look(); }

  // ------------------------------------------------------------ walking
  /** The shortest way round things, four pixels at a time, then straightened. */
  route(tx: number, ty: number): [number, number][] {
    const s = this.walls, from: [number, number] = [Math.floor((this.me.x - s.x0) / CELL), Math.floor((this.me.y - s.y0) / CELL)], to: [number, number] = [Math.floor((tx - s.x0) / CELL), Math.floor((ty - s.y0) / CELL)];
    const id = (i: number, j: number) => j * s.w + i, prev = new Int32Array(s.w * s.h).fill(-1), q = new Int32Array(s.w * s.h);
    const pos = (n: number): [number, number] => [s.x0 + (n % s.w) * CELL + 2, s.y0 + Math.floor(n / s.w) * CELL + 2];
    let a = 0, b = 0, best = id(...from), bd = Math.hypot(to[0] - from[0], to[1] - from[1]);
    q[b++] = best; prev[best] = best;
    while (a < b) {
      const n = q[a++], i = n % s.w, j = Math.floor(n / s.w), d = Math.hypot(to[0] - i, to[1] - j);
      if (d < bd) { bd = d; best = n; if (d < 1) break; }
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
        const x = i + u, y = j + v;
        if (x < 1 || y < 1 || x >= s.w - 1 || y >= s.h - 1 || prev[id(x, y)] >= 0) continue;
        const p = pos(id(x, y));
        if (!this.can(...p) || (u && v && (!this.can(p[0], p[1] - v * CELL) || !this.can(p[0] - u * CELL, p[1])))) continue;
        prev[id(x, y)] = n; q[b++] = id(x, y);
      }
    }
    const cells: [number, number][] = [];
    for (let n = best; prev[n] !== n; n = prev[n]) cells.push(pos(n));
    cells.reverse();
    const out: [number, number][] = [];
    let at: [number, number] = [this.me.x, this.me.y];
    for (let k = 0; k < cells.length; ) { let m = k; for (let z = Math.min(cells.length - 1, k + 40); z > k; z--) if (this.clear(at, cells[z])) { m = z; break; } out.push(cells[m]); at = cells[m]; k = m + 1; }
    return out;
  }
  private clear([ax, ay]: [number, number], [bx, by]: [number, number]) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3); for (let i = 1; i <= n; i++) if (!this.can(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false; return true; }

  /** What is it that she has tapped? She goes there; if it is somebody or something, the page hears about it when she arrives. */
  go(px: number, py: number) {
    const x = this.cam[0] - this.w / 2 + px, y = this.cam[1] - this.h / 2 + py;
    this.float = null; this.rise();
    const hit = this.all().filter((n) => { const [a, b, r, up] = this.spot(n); return Math.abs(x - a) < r && y > b - up && y < b + 9; }).sort((p, q) => this.spot(q)[1] - this.spot(p)[1])[0] ?? null;
    this.goal = hit;
    if (hit && this.reach(hit)) { this.way = []; this.goal = null; this.turnTo(hit); this.onReach?.(hit); return; }
    const [tx, ty] = hit ? this.spot(hit) : [x, y];
    this.way = this.route(tx, ty);
    if (!hit && this.way.length) this.bits.push({ x: tx, y: ty, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 0.35, c: C('#fff3cf'), r: 3, g: 0 });
  }
  halt() { this.way = []; this.goal = null; this.stick = [0, 0]; }
  /** everything that she could walk up to */
  private all(): Near[] {
    const l = this.where, out: Near[] = this.people.filter((p) => !this.away(p) && !p.f.shy.length).map((p) => ({ k: 'folk', f: p.f }));
    for (const x of this.lies) out.push({ k: 'item', ...x });
    l.patch.forEach((_, i) => { const j = job(this.sc, i); if (j) out.push({ k: 'plot', i, job: j }); });
    l.fish.forEach((_, i) => out.push({ k: 'fish', i }));
    l.seats.forEach((_, i) => out.push({ k: 'seat', i }));
    l.looks.forEach((x, i) => { if (yet(this.sc, l, x.when)) out.push({ k: 'look', i }); });
    if (l.bus) out.push({ k: 'bus' });
    if (this.home_) out.push({ k: 'door' });
    return out;
  }
  /** he is out of sight, or she has a part in what he is doing and can't be in two places */
  private away(p: Person) { if (p.f.id === 'fox') return !!this.fox.hidden || (this.home_ && !this.arrived); const k = p.f.look.split(' ')[0]; return this.home_ && [...this.who.values()].some((w) => w.kind === k); }
  /** middle, half width for a finger, height for a finger */
  private spot(n: Near): [number, number, number, number] {
    const l = this.where;
    switch (n.k) {
      case 'folk': { const p = this.people.find((q) => q.f.id === n.f.id)!; return [p.at[0], p.at[1], p.f.look.startsWith('camel') ? 36 : 17, 48]; }
      case 'item': return [n.at[0], n.at[1], 12, 18];
      case 'plot': return [l.patch[n.i][0], l.patch[n.i][1], 12, 14];
      case 'fish': return [l.fish[n.i].at[0], l.fish[n.i].at[1], 16, 20];
      case 'seat': return [l.seats[n.i].at[0], l.seats[n.i].at[1], 15, 22];
      case 'look': return [l.looks[n.i].at[0], l.looks[n.i].at[1], 15, 30];
      case 'bus': return [l.bus![0], l.bus![1], 42, 50];
      case 'door': return [l.start[0], l.start[1] - 8, 13, 34];
    }
  }
  private reach(n: Near) {
    const [x, y, r] = this.spot(n), dx = Math.abs(this.me.x - x), dy = Math.abs(this.me.y - y), big = n.k === 'bus' || (n.k === 'folk' && r > 30);
    const d = n.k === 'folk' ? 30 : n.k === 'item' ? 15 : n.k === 'plot' ? 19 : n.k === 'door' ? 14 : n.k === 'look' ? 30 : 22;
    return big ? dx < r + 12 && dy < 24 : Math.hypot(dx, dy * 1.15) < d;
  }
  private rank(n: Near) { const [x, y] = this.spot(n); return Math.hypot(this.me.x - x, this.me.y - y) + (n.k === 'folk' ? (n.f.id === 'fox' ? (this.home_ ? 0 : 40) : -8) : n.k === 'item' ? -14 : n.k === 'seat' ? 6 : n.k === 'look' ? 12 : 0) + (n.k === 'plot' && n.job === 'wait' ? 30 : 0); }
  private look() {
    let b: Near | null = null, r = 1e9;
    if (this.sat === null && !this.float) for (const n of this.all()) { if (n.k === 'plot' && n.job === 'wait') continue; if (this.reach(n) && this.rank(n) < r) { r = this.rank(n); b = n; } }
    const key = (n: Near | null) => (n ? JSON.stringify({ ...n, f: n.k === 'folk' ? n.f.id : 0 }) : '');
    if (key(b) !== key(this.near)) { this.near = b; this.onNear?.(b); } else this.near = b;
  }
  turnTo(n: Near) {
    const [x, y] = this.spot(n), dx = x - this.me.x, dy = y - this.me.y;
    if (Math.abs(dx) > Math.abs(dy) * 0.6) { this.me.view = 's'; this.me.flip = dx < 0; } else { this.me.view = dy < 0 ? 'b' : 'f'; this.me.flip = false; }
    if (n.k === 'folk') { const p = this.people.find((q) => q.f.id === n.f.id); if (p) p.face = this.me.x < p.at[0] ? 'l' : 'r'; }
  }
  /** Do this for a moment; she stands still for it. */
  doing(a: Act, secs: number) { this.me.act = a; this.me.since = this.t; this.busy = secs; this.halt(); }
  /** something flies up and into her bag */
  pop(item: string, x = this.me.x, y = this.me.y) { this.pops.push({ item, x, y: y - 30, t: 0 }); hear('pop'); }
  sit(i: number) { const s = this.where.seats[i]; this.halt(); this.sat = i; [this.me.x, this.me.y] = s.at; this.me.view = 'f'; this.me.flip = s.face === 'l'; this.me.act = 'sit'; this.me.since = this.t; this.aside = ([[64, 34], [-64, 34], [70, 0], [-70, 0], [0, 56]] as const).map(([u, v]): [number, number] => [s.at[0] + u, s.at[1] + v]).find(([x, y]) => this.can(x, y) && !this.people.some((p) => p.f.id !== 'fox' && Math.hypot(p.at[0] - x, p.at[1] - y) < 34)); this.look(); }
  get sitting() { return this.sat; }
  rise() { if (this.sat === null) return; this.sat = null; this.trail = []; this.me.act = 'stand'; if (!this.can(this.me.x, this.me.y)) for (let r = 4; r < 60; r += 4) { const a = [[0, r], [r, 0], [-r, 0], [0, -r]].find(([u, v]) => this.can(this.me.x + u, this.me.y + v)); if (a) { this.me.x += a[0]; this.me.y += a[1]; break; } } this.look(); }
  /** The line goes out; after a while it bites, and then she hasn't got long. */
  cast(i: number) { const at = this.where.fish[i].at; this.halt(); this.turnWater(at); const d = this.me.flip ? -1 : 1; this.float = { at: [this.me.x + d * 44, this.me.y + 3], bite: 1.6 + Math.random() * 3.2, gone: 1.3, in: 0 }; this.me.act = 'fish'; this.me.since = this.t; this.look(); hear('plop'); }
  private turnWater([x, y]: [number, number]) { this.me.view = 's'; const r = this.where.wet(x + 44, y + 3), l = this.where.wet(x - 44, y + 3); this.me.flip = l && !r; }
  /** Pull! 'early' and 'late' are the fish's opinion. */
  pull(): 'early' | 'got' | 'late' { const f = this.float!; const r = f.bite > 0 ? 'early' : f.gone > 0 ? 'got' : 'late'; this.float = null; this.me.act = 'stand'; this.burst('splash', ...f.at); hear('splash'); this.look(); return r; }
  get biting() { return !!this.float && this.float.bite <= 0 && this.float.gone > 0; }
  /** a heart for the two of them */
  hearts(id: string) { const p = this.people.find((q) => q.f.id === id); if (p) this.burst('hearts', p.at[0], p.at[1] - 30); }

  protected eye(): [number, number] { return [this.me.x, this.me.y - 20]; }
  // close-ups are for people who only watch
  protected obey(o: Beat['orders'][number]) { if (o.o === 'zoom' || o.o === 'cam' || (o.o === 'shake' && !this.speaking) || (o.o === 'sfx' && !this.speaking)) return; super.obey(o); }

  update(dt: number) {
    this.t += dt;
    if (this.home_) this.play(dt);
    const m = this.me;
    this.busy = Math.max(0, this.busy - dt);
    let [vx, vy] = this.stick, l = Math.hypot(vx, vy);
    if (l > 0.18) { if (this.way.length) { this.way = []; this.goal = null; } if (this.sat !== null) this.rise(); if (this.float) { this.float = null; m.act = 'stand'; } if (l > 1) { vx /= l; vy /= l; l = 1; } }
    else { vx = vy = l = 0; }
    if (this.busy > 0) { vx = vy = l = 0; }
    else if (!l && this.way.length) {
      const [tx, ty] = this.way[0], d = Math.hypot(tx - m.x, ty - m.y);
      if (d < 3) this.way.shift(); else { vx = (tx - m.x) / d; vy = (ty - m.y) / d; l = 1; }
      if (this.goal && this.reach(this.goal)) { const g = this.goal; this.halt(); vx = vy = l = 0; this.turnTo(g); this.look(); this.onReach?.(g); }
    }
    if (l) {
      const s = PACE * dt * (this.way.length ? 1 : 0.35 + 0.65 * l), x0 = m.x, y0 = m.y;
      // along the wall, when straight on is shut
      if (this.can(m.x + vx * s, m.y + vy * s)) { m.x += vx * s; m.y += vy * s; }
      else { if (this.can(m.x + Math.sign(vx) * Math.min(s, Math.abs(vx) * s + 0.4), m.y)) m.x += Math.sign(vx) * Math.min(s, Math.abs(vx) * s + 0.4); if (this.can(m.x, m.y + Math.sign(vy) * Math.min(s, Math.abs(vy) * s + 0.4))) m.y += Math.sign(vy) * Math.min(s, Math.abs(vy) * s + 0.4); }
      const got = Math.hypot(m.x - x0, m.y - y0);
      this.stuck = got < s * 0.2 ? this.stuck + dt : 0;
      if (this.stuck > 0.5 && this.way.length) this.halt();
      if (Math.abs(vx) > Math.abs(vy) * 0.75) { m.view = 's'; m.flip = vx < 0; } else { m.view = vy > 0 ? 'f' : 'b'; m.flip = false; }
      if (m.act !== 'walk') { m.act = 'walk'; m.since = this.t; }
      this.stepped += got;
      if (this.stepped > 15) { this.stepped = 0; if (!this.o.reduced) this.bits.push({ x: m.x, y: m.y, z: 1, vx: 0, vy: 0, vz: 8, t: 0, life: 0.35, c: this.o.season === 'winter' ? C('#ffffff') : C('#e8c993'), r: 1.3, g: 0 }); }
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last[0] - m.x, last[1] - m.y) > 5) this.trail.push([m.x, m.y]);
      this.look();
    } else if (m.act === 'walk' || (this.busy <= 0 && !['stand', 'sit', 'fish'].includes(m.act))) { m.act = 'stand'; m.since = this.t; }
    if (this.float) { const f = this.float; f.in += dt; if (f.bite > 0) { f.bite -= dt; if (f.bite <= 0) { hear('plop'); this.burst('splash', ...f.at); } } else f.gone -= dt; if (f.gone < -2.2) f.bite = 1.4 + Math.random() * 3, f.gone = 1.3; }
    if (!this.home_) this.follow(dt);
    for (const p of this.people) if (p.f.id === 'fox') p.at = [this.fox.x, this.fox.y]; else if (p.to) { const [tx, ty] = p.to, d = Math.hypot(tx - p.at[0], ty - p.at[1]), s = (p.f.shy.length ? 150 : 26) * dt; p.face = tx < p.at[0] ? 'l' : 'r'; if (d <= s) { p.at = [tx, ty]; p.to = undefined; } else p.at = [p.at[0] + ((tx - p.at[0]) / d) * s, p.at[1] + ((ty - p.at[1]) / d) * s]; }
    for (const p of this.people) if (p.f.shy.length) this.bolt(p, dt);
    this.where.notes.forEach((n, i) => { if (!this.seen.has(i) && yet(this.sc, this.where, n.when) && Math.hypot(m.x - n.at[0], m.y - n.at[1]) < n.r) { this.seen.add(i); this.onNote?.(i); } });
    // others move as well: look round now and then, also when she stands still
    this.glance += dt;
    if (this.glance > 0.25) { this.glance = 0; this.look(); }
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 0.8);
    this.settle(dt);
    this.zoom = 1;
  }
  /** Somebody shy: as soon as she is near, he goes to whichever of his places is furthest from her. */
  private bolt(p: Person, dt: number) {
    p.ran = Math.max(0, (p.ran ?? 0) - dt);
    if (p.to || p.ran || Math.hypot(p.at[0] - this.me.x, p.at[1] - this.me.y) > 74) return;
    const far = [...p.f.shy].sort((a, b) => Math.hypot(b[0] - this.me.x, b[1] - this.me.y) - Math.hypot(a[0] - this.me.x, a[1] - this.me.y))[0];
    p.to = far; p.ran = 1.5; this.burst('puff', p.at[0], p.at[1] - 4); hear('squeak'); this.onShy?.(p.f);
  }
  /** He comes along, in her footsteps, and sits down when she takes too long. */
  private follow(dt: number) {
    const f = this.fox, m = this.me, away = Math.hypot(f.x - m.x, f.y - m.y);
    if (this.aside && this.sat !== null) this.trail = Math.hypot(f.x - this.aside[0], f.y - this.aside[1]) > 4 ? [this.aside] : [];
    while (this.trail.length > 90) this.trail.shift();
    const t = away > 30 || (this.sat !== null && this.aside) ? this.trail[0] : undefined;
    if (t) {
      const d = Math.hypot(t[0] - f.x, t[1] - f.y), s = (away > 70 ? PACE * 1.25 : PACE) * dt;
      if (Math.abs(t[0] - f.x) > 1) f.face = t[0] > f.x ? 'r' : 'l';
      f.pose = Math.abs(t[0] - f.x) > Math.abs(t[1] - f.y) * 0.7 ? 'go' : t[1] > f.y ? 'godown' : 'goup';
      if (d <= s + 0.5) { [f.x, f.y] = t; this.trail.shift(); } else { f.x += ((t[0] - f.x) / d) * s; f.y += ((t[1] - f.y) / d) * s; }
      f.since = this.t;
    } else { while (this.trail.length && Math.hypot(this.trail[0][0] - f.x, this.trail[0][1] - f.y) < 12) this.trail.shift(); const w = this.t - f.since; f.pose = w < 0.12 ? f.pose : w < 7 ? 'stand' : 'sit'; if (m.act === 'stand' && w < 0.2) f.face = m.x > f.x ? 'r' : 'l'; }
  }

  protected thin(th: Thing, p: Px) { const m = this.me; return p.h > 40 && th.y > m.y && m.y - 34 > th.y - p.oy - 10 && m.y - 10 < th.y && Math.abs(th.x - m.x) < p.w / 2 - 4 ? 0.5 : 1; }
  protected guests(list: { y: number; go: () => void }[], v: Px, ox: number, oy: number, t: number) {
    const s = this.sc, m = this.me, still = !!this.o.reduced;
    const shadow = (x: number, y: number, w: number) => { for (let j = -2; j <= 2; j++) { const r = w - Math.abs(j) * 2; for (let i = -r; i <= r; i++) { const a = Math.round(x) - ox + i, b = Math.round(y) - oy + j, c = v.get(a, b); if (c) v.dot(a, b, blend(c, C('#2b1d3f'), 0.26)); } } };
    for (const e of this.extra) { const p = thing(e.n, this.o.season, still ? 0 : Math.floor(t * 1.6) % 2); list.push({ y: e.y, go: () => v.blit(p, e.x - ox, e.y - oy) }); }
    this.where.patch.forEach(([x, y], i) => {
      const p = s.plots[i];
      list.push({ y: -1, go: () => v.blit(thing(p?.wet ? 'plot:wet' : 'plot', this.o.season), x - ox, y - oy) });
      if (p) list.push({ y: y + 3, go: () => v.blit(thing(`plant:${p.k}-${p.s}`, this.o.season, still ? 0 : Math.floor(t * 1.6 + i) % 2), x - ox, y + 3 - oy) });
      if (p && p.s >= RIPE && !still) list.push({ y: 9000, go: () => { const k = Math.floor(t * 3 + i) % 4; if (k < 2) v.text(['.x.', 'xxx', '.x.'], { x: C('#fff2a0') }, x - ox + 7, y - oy - 20 + k); } });
    });
    for (const q of this.lies) list.push({ y: q.at[1], go: () => { shadow(q.at[0], q.at[1], 6); v.blit(thing(`item:${q.item}`, this.o.season), q.at[0] - ox, q.at[1] - oy - (still ? 0 : Math.round(Math.abs(Math.sin(t * 2 + q.at[0])) * 1.6))); } });
    // a glint on whatever there is something to say about, until she has heard it
    this.where.looks.forEach((x, i) => { if (!yet(s, this.where, x.when) || s.notes.includes(`look|${this.where.id}|${x.at}|${x.when ?? ''}`)) return; const k = still ? 1 : Math.floor(t * 2.4 + i * 1.7) % 6; if (k < 3) list.push({ y: 9000, go: () => v.text(k === 1 ? ['..x..', '..x..', 'xxxxx', '..x..', '..x..'] : ['.....', '..x..', '.xxx.', '..x..', '.....'], { x: C('#fff2a0') }, x.at[0] - ox - 2, x.at[1] - oy - 24) }); });
    for (const p of this.people) list.push({ y: p.at[1], go: () => {
      if (this.away(p)) return;
      const [x, y] = p.at, walking = !!p.to, a = walking ? 'walk' : p.act, fox = p.f.id === 'fox';
      if (!fox) shadow(x, y, p.look ? 8 : 10);
      const pic = p.look ? person(p.look, a === 'walk' ? 's' : a === 'throw' ? 's' : 'f', a as Act, still ? 0.2 : t - p.since, (n) => (n === 'slipper' ? thing('item:slipper', 'summer') : kit(n))) : CAST_NAMES.includes(p.f.look.split(' ')[0]) ? actor(p.f.look.split(' ')[0], walking ? 'walk' : a, still ? 0 : t + 0.01) : null;
      if (!pic && !fox) return;
      const front = p.look && a !== 'walk' && a !== 'throw';
      if (pic) v.blit(this.where.hush && !fox ? grey(pic) : pic, x - ox, y - oy, { flip: !front && p.face === 'l' });
      const w = wantOf(s, this.where, p.f), k = known(s, this.where, p.f);
      if (walking || p.f.shy.length || this.where.hush) return;
      const tall = p.look || !pic ? 50 : Math.min(70, pic.oy + 2), up = still ? 0 : Math.round(Math.sin(t * 4 + x));
      if (!k.met || newsOf(s, this.where, p.f)) v.blit(emote('?'), x - ox + 6, y - oy - tall + up);
      else if (w) v.blit(emote((s.bag[w.item] ?? 0) >= w.n ? '!' : '...'), x - ox + 6, y - oy - tall + up);
    } });
    if (this.float) { const f = this.float, d = m.flip ? -1 : 1, under = f.bite <= 0 && f.gone > 0; list.push({ y: 9001, go: () => { const [x, y] = f.at; v.line(m.x + d * 36 - ox, m.y - 39 - oy, x - ox, y - 5 - oy, C('#f0dcb8')); if (!under) v.blit(actor('bob', '', t)!, x - ox, y - oy); else { v.oval(x - ox, y - oy, 7, 2.4, C('#dff5f8')); v.blit(emote('!'), m.x - ox, m.y - oy - 50); } } }); }
    list.push({ y: m.y, go: () => {
      if (m.act !== 'sit') shadow(m.x, m.y, 9);
      const p = person(this.her, m.act === 'sit' ? 'f' : m.view, m.act, still ? 0.2 : t - m.since, kit);
      v.blit(p, m.x - ox, m.y - oy, { flip: m.flip && m.view === 's' });
    } });
    for (const q of this.pops) list.push({ y: 9002, go: () => v.blit(thing(`item:${q.item}`, 'summer'), q.x - ox, q.y - oy - Math.sin((q.t / 0.8) * Math.PI) * 16) });
  }
}
