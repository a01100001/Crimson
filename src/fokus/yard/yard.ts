import { actor, CAST_NAMES, emote, FX, GLYPH, kit, type Fx } from './cast';
import { C, Px, blend, rnd } from './px';
import { DOOR, GARDEN, MAP, WORLD, thing, type Place, type Season, type Thing } from './farm';
import { paintFox, type FoxPose } from './fox';
import { hear } from './noises';
import { POSES, walk } from './poses';
import type { Activity, Beat, Held } from './script';

// The garden while somebody is looking at it: plays one activity, moves the
// camera, and paints a picture a couple of hundred pixels wide. It knows
// nothing about the page; the page asks for the picture.

export interface Scene { season: Season; hour: number; rain: boolean; reduced?: boolean; /** the garden, unless somebody says so */ place?: Place; /** the eve of a tournament, or the day itself */ fest?: 'eve' | 'day' }
/** how much there is to see at all */
export const SPAN: [number, number] = [WORLD.x1 - WORLD.x0, WORLD.y1 - WORLD.y0];
export type Tap = 'fox' | 'hen' | 'scarecrow' | 'veg' | 'pond' | 'house' | 'tree' | 'things' | 'poster' | `who:${string}` | null;
interface Who { kind: string; state: string; x: number; y: number; x0: number; y0: number; x1: number; y1: number; hop: number; face: 'r' | 'l'; z: number; since: number }
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; c: number; r: number; g: number; glyph?: string[] }

const WHITE = C('#ffffff'), RAIN = C('#cfe4f2'), GLOW = C('#fff2a0'), FOAM = C('#dff5f8');
const JOG = 78;
/** what has a light in it, and where: from its feet, and how far it reaches */
const LAMPS = ['hotel', 'boxhouse', 'lamp', 'house', 'farmhouse', 'cabin', 'stall', 'hut'];
const GLOWS: Record<string, [number, number, number][]> = { 'hotel:lit': [[-63, -52, 26], [-31, -52, 26], [31, -52, 26], [59, -52, 26], [0, -14, 34], [0, -94, 34]], 'town:lit': [[-10, -21, 24], [14, -20, 16]], 'boxhouse:lit': [[-8, -20, 26]], 'lamp:lit': [[0, -30, 46]], 'house:lit': [[-31, -38, 30], [31, -38, 30], [0, -4, 26]], 'farmhouse:lit': [[-26, -30, 30], [28, -30, 30]], 'cabin:lit': [[-26, -26, 32], [24, -26, 32]], 'stall:lit': [[-22, -40, 40], [22, -40, 40]], 'hut:lit': [[0, -20, 36]], campfire: [[0, -8, 64]] };
const HEN: [number, number][] = [[150, 182], [70, 172], [186, 282], [206, 160]];
/** he keeps to the path, mostly */
function route(from: [number, number], to: [number, number]): [number, number][] {
  const out: [number, number][] = [];
  const zone = (p: [number, number]) => (p[1] > 470 ? 'over' : p[0] < 6 ? 'west' : p[0] > 206 && p[1] < 292 ? 'east' : p[1] > 262 ? 'south' : 'north');
  const a = zone(from), b = zone(to);
  const J: [number, number] = [112, 174];
  if (a !== b || b === 'north') {
    if (a === 'south') out.push([112, 280], J);
    else if (a === 'east') out.push([212, 176], J);
    else if (a === 'over') out.push([172, 522], [172, 472], [166, 410], [130, 318], [111, 278], J);
    else if (a === 'west') out.push([-40, 292], [30, 288], [111, 278], J);
    else out.push(J);
    if (b === 'south') out.push([111, 278]);
    if (b === 'east') out.push([212, 176]);
    if (b === 'over') out.push([111, 278], [130, 318], [166, 410], [172, 472], [172, 522]);
    if (b === 'west') out.push([111, 278], [30, 288], [-40, 292]);
  }
  out.push(to);
  return out.filter((p, i) => { const q = i ? out[i - 1] : from; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 3; });
}

export class Yard {
  view: Px;
  cam: [number, number];
  readonly place: Place;
  zoom = 1;
  /** what he is saying, and which beat it belongs to */
  onSay?: (text: string, who?: string) => void;
  /** a beat has begun (the page may want to know, tests do) */
  onBeat?: (i: number) => void;
  onLoop?: () => void;
  /** he has reached the place */
  arrived = false;
  protected land: Px;
  protected things: Thing[];
  protected who = new Map<string, Who>();
  protected bits: Bit[] = [];
  protected act?: Activity;
  protected i = -1;
  protected bt = 0;
  protected t = 0;
  protected want: [number, number];
  /** where the camera goes back to after a close-up */
  protected home: [number, number] = [0, 0];
  protected fox = { x: DOOR.x, y: DOOR.y + 6, x0: 0, y0: 0, x1: 0, y1: 0, hop: 0, z: 0, pose: 'stand', since: 0, face: 'r' as 'r' | 'l', sink: 0, hidden: false };
  protected held: Held[] = [];
  protected mark = '';
  protected shake = 0;
  protected scare = 'still';
  protected path: [number, number][] = [];
  protected caughtFor = 0;
  protected nudge?: { x: number; y: number; t: number };
  protected steps = 0;
  protected lights: [number, number, number][] = [];
  protected night: number;
  /** dark enough for a lamp */
  protected lamplit = false;
  protected free = false;
  protected shown: [number, number, number, number] = [0, 0, 1, 1];

  constructor(public w: number, public h: number, readonly o: Scene) {
    const place = (this.place = o.place ?? GARDEN);
    this.cam = [place.door.x, place.door.y];
    this.view = new Px(w, h);
    this.land = place.ground(o.season);
    const hr = o.hour;
    this.night = hr < 5.5 || hr >= 21 ? 1 : hr < 7 ? (7 - hr) / 1.5 : hr >= 17.5 ? (hr - 17.5) / 3.5 : 0;
    const lit = this.night > 0.35 || o.rain;
    this.things = place.layout(o.season, o.fest).filter((x) => x.n !== 'sunpatch' || (this.night < 0.2 && !o.rain)).map((x) => (lit && LAMPS.includes(x.n) ? { ...x, n: `${x.n}:lit` } : lit && x.n.startsWith('town:') ? { ...x, n: `${x.n}-lit` } : x)).sort((a, b) => a.y - b.y);
    this.lamplit = lit;
    if (lit) this.lights = this.things.flatMap((x) => (GLOWS[x.n] ?? GLOWS[x.n.replace(/:.*-lit$/, ':lit')] ?? []).map(([dx, dy, r]) => [x.x + dx, x.y + dy, r] as [number, number, number]));
    this.want = [...this.cam] as [number, number];
    this.cam = this.clamp(this.cam);
  }

  /** Begin. `walk`: he has only just left the house, and we go after him. */
  start(a: Activity, walkThere: boolean) {
    this.act = a;
    this.i = -1;
    this.bt = 0;
    this.who.clear();
    this.bits = [];
    this.held = [];
    this.mark = '';
    this.scare = 'still';
    this.zoom = 1;
    this.arrived = false;
    const f = this.fox;
    f.sink = 0; f.z = 0; f.hidden = false; f.pose = 'stand';
    this.who.set('hen', this.newWho('hen', ...HEN[a.id.length % HEN.length], 'peck'));
    this.want = this.home = a.cam;
    if (walkThere && !this.o.reduced) {
      f.x = DOOR.x; f.y = DOOR.y + 6;
      this.path = route([f.x, f.y], a.start);
      this.free = true;
    } else {
      this.path = [];
      [f.x, f.y] = a.start;
      f.face = a.face;
      this.next();
      if (this.o.reduced) { this.cam = this.clamp(this.want); this.finish(); }
    }
  }
  /** Straight from one activity to the next, without going home first. */
  change(a: Activity) {
    const at: [number, number] = [this.fox.x, Math.min(this.place.box.y1 - 20, this.fox.y)];
    this.start(a, true);
    if (this.o.reduced) return;
    if (this.place.wet(...at)) { at[1] = 278; }
    [this.fox.x, this.fox.y] = at;
    this.path = route(at, a.start);
  }
  get activity() { return this.act; }
  /** where he is in the last picture, from 0 to 1 each way: the curtain closes on him */
  get foxAt(): [number, number] {
    const [ox, oy, vw, vh] = this.shown, f = this.fox, c = (n: number) => Math.max(0.08, Math.min(0.92, n));
    return [c((f.x - ox) / vw), c((f.y - f.z - 18 - oy) / vh)];
  }
  get beat() { return this.i; }
  get looping() { return !!this.act && this.i >= this.act.loop && this.act.loop > 0; }

  protected newWho(kind: string, x: number, y: number, state = 'idle', face: 'r' | 'l' = 'r'): Who { return { kind, state, x, y, x0: x, y0: y, x1: x, y1: y, hop: 0, face, z: 0, since: this.t }; }

  protected next() {
    const a = this.act!;
    this.finish();
    this.i++;
    if (this.i >= a.beats.length) {
      this.i = a.loop || Math.max(0, a.beats.length - 2);
      this.onLoop?.();
    }
    this.arrived = true;
    this.bt = 0;
    const b = a.beats[this.i];
    const f = this.fox;
    f.x0 = f.x; f.y0 = f.y; f.x1 = f.x; f.y1 = f.y; f.hop = 0;
    for (const w of this.who.values()) { w.x0 = w.x1 = w.x; w.y0 = w.y1 = w.y; w.hop = 0; }
    this.mark = '';
    for (const o of b.orders) this.obey(o);
    this.onBeat?.(this.i);
    if (b.say) this.onSay?.(b.say, b.who && (a.names[b.who] ?? b.who));
  }
  protected obey(o: Beat['orders'][number]) {
    const f = this.fox;
    switch (o.o) {
      case 'fox':
        if (o.pose !== f.pose) f.since = this.t;
        f.pose = o.pose;
        if (o.to) { [f.x1, f.y1] = o.to; if (!o.face && Math.abs(f.x1 - f.x) > 2) f.face = f.x1 > f.x ? 'r' : 'l'; }
        if (o.hop) f.hop = o.hop;
        if (o.face) f.face = o.face;
        break;
      case 'who': {
        if (o.id === 'SCARE') { this.scare = o.state ?? 'still'; break; }
        let w = this.who.get(o.id);
        if (o.kind || !w) { w = this.newWho(o.kind ?? o.id, o.to?.[0] ?? f.x, o.to?.[1] ?? f.y, o.state, o.face); this.who.set(o.id, w); break; }
        if (o.state) { w.state = o.state; w.since = this.t; }
        if (o.to) { [w.x1, w.y1] = o.to; if (Math.abs(w.x1 - w.x) > 2) w.face = w.x1 > w.x ? 'r' : 'l'; }
        if (o.hop) w.hop = o.hop;
        if (o.face) w.face = o.face;
        break;
      }
      case 'gone': this.who.delete(o.id); break;
      case 'hold': this.held = o.things; break;
      case 'cam': this.want = o.at; if (!this.act!.beats[this.i].orders.some((x) => x.o === 'zoom')) this.home = o.at; break;
      case 'zoom': this.zoom = o.k; if (o.k > 1) { const c = this.act!.beats[this.i].orders.find((x) => x.o === 'cam'); if (c?.o === 'cam') this.want = c.at; this.cam = this.clamp(this.want); } else this.want = this.home; break;
      case 'fx': this.burst(o.kind as Fx, ...o.at); break;
      case 'sfx': hear(o.n); break;
      case 'emote': this.mark = o.n; break;
      case 'shake': if (!this.o.reduced) this.shake = o.k; break;
      case 'sink': f.sink = o.k; break;
    }
  }
  /** everybody is where this beat wanted them */
  protected finish() {
    const f = this.fox;
    if (this.i >= 0) { f.x = f.x1; f.y = f.y1; f.z = 0; }
    for (const w of this.who.values()) { w.x = w.x1; w.y = w.y1; w.z = 0; }
  }

  burst(kind: Fx, x: number, y: number) {
    const d = FX[kind];
    if (!d || this.o.reduced) return;
    for (let i = 0; i < d.n; i++) {
      const a = Math.random() * Math.PI * 2, v = d.spread * (0.3 + 0.7 * Math.random());
      this.bits.push({ x: x + Math.cos(a) * 3, y, z: 2 + Math.random() * 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.35, vz: d.up * (0.5 + 0.6 * Math.random()), t: 0, life: d.life * (0.7 + 0.5 * Math.random()), c: d.c[i % d.c.length], r: d.r, g: d.g, glyph: GLYPH[kind] });
    }
  }

  /** She caught him. Returns false while he is still on his way. */
  catch(): boolean {
    if (!this.arrived || this.o.reduced) return this.arrived;
    this.caughtFor = 2.3;
    this.zoom = 1;
    hear('squeak');
    return true;
  }

  update(dt: number) {
    if (!this.act) return;
    this.t += dt;
    this.play(dt);
    this.settle(dt);
  }
  /** his part: the walk there, then one beat after another */
  protected play(dt: number) {
    if (!this.act) return;
    const f = this.fox;
    if (this.caughtFor > 0) {
      this.caughtFor -= dt;
    } else if (this.path.length) {
      // out of the door and down the path
      const [tx, ty] = this.path[0], dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy), s = JOG * dt;
      if (Math.abs(dx) > 1) f.face = dx > 0 ? 'r' : 'l';
      f.pose = Math.abs(dx) > Math.abs(dy) * 0.7 ? 'go' : dy > 0 ? 'godown' : 'goup';
      if (d <= s) { f.x = tx; f.y = ty; this.path.shift(); if (!this.path.length) { this.free = false; f.face = this.act.face; f.pose = 'stand'; this.next(); } }
      else { f.x += (dx / d) * s; f.y += (dy / d) * s; }
      if (Math.floor(this.t * 5) !== this.steps) { this.steps = Math.floor(this.t * 5); if (this.steps % 2) this.bits.push({ x: f.x, y: f.y, z: 1, vx: 0, vy: 0, vz: 9, t: 0, life: 0.4, c: this.o.season === 'winter' ? WHITE : C('#e8c993'), r: 1.4, g: 0 }); }
    } else {
      const b = this.act.beats[this.i];
      this.bt += dt;
      const k = Math.min(1, this.bt / b.t);
      f.x = f.x0 + (f.x1 - f.x0) * k; f.y = f.y0 + (f.y1 - f.y0) * k; f.z = f.hop * 4 * k * (1 - k);
      for (const w of this.who.values()) { w.x = w.x0 + (w.x1 - w.x0) * k; w.y = w.y0 + (w.y1 - w.y0) * k; w.z = w.hop * 4 * k * (1 - k); }
      if (this.bt >= b.t) { this.next(); if (this.o.reduced) { this.finish(); this.cam = this.clamp(this.want); } }
    }
  }
  /** everything that goes on by itself: bits in the air, a rustling bush, the camera */
  protected settle(dt: number) {
    const f = this.fox;
    for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= b.g * dt; if (b.z < 0) { b.z = 0; b.vx *= 0.7; b.vz = 0; } }
    this.bits = this.bits.filter((b) => b.t < b.life);
    this.shake = Math.max(0, this.shake - dt * 9);
    if (this.nudge && this.t - this.nudge.t > 0.7) this.nudge = undefined;
    // the camera strolls behind
    const her = this.eye(), go: [number, number] = her ?? (this.free ? [f.x, f.y - 24] : this.want);
    const e = 1 - Math.exp(-dt * (her || this.free ? 5 : 3));
    const c = this.clamp(go);
    if (this.zoom === 1) this.cam = this.clamp([this.cam[0] + (c[0] - this.cam[0]) * e, this.cam[1] + (c[1] - this.cam[1]) * e]);
  }
  /** somebody the camera would rather follow */
  protected eye(): [number, number] | undefined { return undefined; }
  /** Look around by hand. */
  pan(dx: number, dy: number) { this.want = this.clamp([this.want[0] + dx, this.want[1] + dy]); this.cam = this.clamp([this.cam[0] + dx, this.cam[1] + dy]); }
  protected clamp([x, y]: [number, number]): [number, number] {
    const w = this.w / this.zoom / 2, h = this.h / this.zoom / 2;
    const b = this.place.box;
    return [Math.max(b.x0 + w, Math.min(b.x1 - w, x)), Math.max(b.y0 + h, Math.min(b.y1 - h, y))];
  }
  /** A bigger or smaller window on the same garden: he carries on, nothing starts again. */
  resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.view = new Px(w, h);
    this.cam = this.clamp(this.cam);
  }

  /** What is under this pixel of the picture? */
  tap(px: number, py: number): Tap {
    const x = this.cam[0] - this.w / this.zoom / 2 + px / this.zoom, y = this.cam[1] - this.h / this.zoom / 2 + py / this.zoom, f = this.fox;
    if (Math.abs(x - f.x) < 15 && y > f.y - f.z - 46 && y < f.y + 4) return 'fox';
    const hen = this.who.get('hen');
    if (hen && !this.act?.replies.hen && Math.abs(x - hen.x) < 13 && y > hen.y - 24 && y < hen.y + 4) { hen.state = 'stare'; hear('cluck'); this.burst('feathers', hen.x, hen.y - 8); return 'hen'; }
    // the neighbours have something to say as well
    for (const [id, w] of this.who) {
      if (id === 'hen' && !this.act?.replies.hen) continue;
      if (!this.act?.replies[id]) continue;
      const p = actor(w.kind, w.state, 0.01);
      if (p && Math.abs(x - w.x) < p.w / 2 && y > w.y - p.oy && y < w.y + 4) { hear('squeak'); return `who:${id}`; }
    }
    let best: Thing | undefined;
    for (const th of this.things) { const p = thing(th.n, this.o.season); if (x > th.x - p.ox && x < th.x - p.ox + p.w && y > th.y - p.oy && y < th.y - p.oy + p.h && p.get(Math.floor(x - th.x + p.ox), Math.floor(y - th.y + p.oy)) && (!best || th.y > best.y)) best = th; }
    if (best) {
      this.nudge = { x: best.x, y: best.y, t: this.t };
      const n = best.n.split(':')[0];
      if (n === 'tree' || n === 'apple' || n === 'fir' || n === 'bush') this.burst('leaves', best.x, best.y - 18);
      hear('rustle');
      return n === 'poster' ? 'poster' : n === 'scarecrow' ? 'scarecrow' : n === 'crop' ? 'veg' : n === 'house' ? 'house' : n === 'tree' || n === 'apple' || n === 'fir' || n === 'bush' || n === 'grass' ? 'tree' : 'things';
    }
    if (this.place.wet(x, y)) { this.burst('splash', x, y); hear('plop'); return 'pond'; }
    return null;
  }

  protected pose(): Px {
    const f = this.fox;
    let q: FoxPose;
    const k = this.act && this.i >= 0 ? Math.min(1, this.bt / this.act.beats[this.i].t) : 0;
    const t = this.o.reduced ? 0.4 : this.t - f.since;
    if (this.caughtFor > 0) q = this.caughtFor > 1.7 ? POSES.caught(t, (2.3 - this.caughtFor) / 0.6) : POSES.shy(t, 0);
    else if (f.pose === 'go') q = walk('s')(this.t);
    else if (f.pose === 'godown') q = walk('f')(this.t);
    else if (f.pose === 'goup') q = walk('b')(this.t);
    else q = (POSES[f.pose] ?? POSES.stand)(t, this.o.reduced ? 0.45 : k);
    const hold: FoxPose['hold'] = [];
    if (this.o.season === 'winter' && !q.r && f.sink < 30) hold.push({ n: 'scarf', at: 'lap', x: q.v === 's' ? 2 : 0, y: (q.sit ? -11 : -11) - (q.tall ?? 0) });
    if (this.caughtFor <= 0) for (const h of this.held) hold.push({ n: h.n, at: h.at, x: h.x, y: h.y, r: h.r });
    return paintFox({ ...q, hold }, (n) => kit(n), this.t);
  }

  draw(): Px {
    const { view, o } = this, z = this.zoom;
    const vw = Math.ceil(this.w / z), vh = Math.ceil(this.h / z);
    const v = z === 1 ? view : new Px(vw, vh);
    const sh = this.shake > 0 ? Math.round((Math.random() - 0.5) * this.shake * 2) : 0;
    const W = this.place.box, ox = Math.max(W.x0, Math.min(W.x1 - vw, Math.round(this.cam[0] - vw / 2) + sh)), oy = Math.max(W.y0, Math.min(W.y1 - vh, Math.round(this.cam[1] - vh / 2)));
    this.shown = [ox, oy, vw, vh];
    const garden = this.place === GARDEN;
    const L = this.land;
    for (let y = 0; y < vh; y++) { const s = (y + oy + L.oy) * L.w + ox + L.ox; v.d.set(L.d.subarray(s, s + vw), y * vw); }
    const t = o.reduced ? 0 : this.t, still = !!o.reduced;
    // light on the water
    const wet = this.place.wet;
    for (const [sx, sy, rx, ry] of this.place.shine) for (let i = 0; i < 14; i++) { const p = (t * 0.35 + rnd(i, 5)) % 1; const x = sx - rx + rnd(i, 6) * rx * 2, y = sy - ry + rnd(i, 7) * ry * 2, l = Math.round(Math.sin(p * Math.PI) * 6); if (wet(x - 5, y) && wet(x + 7, y)) for (let j = 0; j < l; j++) v.dot(x - ox + j - l / 2, y - oy, FOAM); }
    const f = this.fox;
    const list: { y: number; go: () => void }[] = [];
    for (const th of this.things) {
      const p0 = thing(th.n, o.season);
      if (th.x + p0.w < ox || th.x - p0.w > ox + vw || th.y - p0.h > oy + vh || th.y + 30 < oy) continue;
      let fr = th.sway && !still ? Math.floor(t * 1.6 + th.x * 0.05) % 2 : 0;
      if (th.n === 'scarecrow') fr = this.scare === 'hit' ? (Math.floor(t * 8) % 2 ? 1 : 2) : this.scare === 'spin' ? [1, 3, 2, 0][Math.floor(t * 16) % 4] : this.scare === 'lean' ? 2 : this.scare === 'bald' ? 4 : 0;
      const nd = this.nudge && this.nudge.x === th.x && this.nudge.y === th.y ? Math.sin((t - this.nudge.t) * 34) * 2 * (1 - (t - this.nudge.t) / 0.7) : 0;
      list.push({ y: th.low ? -1 : th.y, go: () => v.blit(thing(th.n, o.season, fr), th.x - ox + nd, th.y - oy, { alpha: this.thin(th, p0) }) });
    }
    // the hammock hangs in front of him and behind him
    const inside = garden && Math.abs(f.x - 284) < 12 && Math.abs(f.y - 118) < 8 && ['lie', 'tug', 'soaked'].includes(f.pose) && this.caughtFor <= 0;
    const swing = inside && !still ? Math.round(Math.sin(t * 1.5) * 1.4) : 0;
    if (garden) list.push({ y: 136, go: () => v.blit(thing('hammock', o.season, inside ? 1 : 0), 284 - ox + swing, 112 - oy) });
    for (const w of this.who.values()) list.push({ y: w.kind === 'hole' ? 0 : ['can', 'bees', 'flies'].includes(w.kind) ? 9999 : w.y, go: () => { const p = CAST_NAMES.includes(w.kind) ? actor(w.kind, w.state, still ? 0 : t - w.since + 0.01) : null; if (p) v.blit(p, w.x - ox, w.y - w.z - oy, { flip: w.face === 'l' && !['legfish', 'can', 'potplant', 'gerald', 'mirror'].includes(w.kind) }); } });
    if (!f.hidden) list.push({ y: inside ? 135 : f.y, go: () => {
      if (!f.sink && !inside) for (let j = -2; j <= 2; j++) { const r = Math.round((11 - Math.abs(j) * 2) * (1 - f.z / 90)); for (let i = -r; i <= r; i++) { const x = Math.round(f.x) - ox + i, y = Math.round(f.y) - oy + j; const c = v.get(x, y); if (c) v.dot(x, y, blend(c, C('#2b1d3f'), 0.28)); } }
      const p = this.pose(), lying = inside ? { x: f.x - 21 + swing, y: f.y - 14 } : { x: f.x, y: f.y };
      // cut at the water line
      v.blit(p, lying.x - ox, lying.y - f.z - oy + (f.sink ? Math.min(f.sink, 25) : 0), { flip: f.face === 'l', sink: f.sink ? p.h - p.oy + f.sink : 0 });
      if (f.sink) for (let i = -15; i <= 15; i++) if (Math.abs(i) > 9 || (i + Math.floor(t * 3)) % 4) v.dot(f.x - ox + i, f.y - oy - 1 + Math.round(Math.sin(i * 0.9 + t * 4) * 0.7), FOAM);
      if (inside && this.who.has('can')) { const c = this.who.get('can')!; if (c.x < f.x) v.line(f.x - 22 - ox + swing, f.y - 22 - oy, c.x + 9 - ox, c.y + 2 - oy, C('#f0dcb8')); }
      // the lodger is on a lead
      const lodger = [...this.who.values()].find((w) => w.kind === 'scorpion');
      if (lodger && !f.sink) v.line(f.x + (lodger.x > f.x ? 12 : -12) - ox, f.y - 15 - f.z - oy, lodger.x + (lodger.face === 'l' ? -1 : 1) - ox, lodger.y - 9 - oy, C('#8fd5c8'));
      if (this.mark) v.blit(emote(this.mark), f.x - ox + (inside ? 26 : f.face === 'l' ? -14 : 14), f.y - f.z - oy - (inside ? 40 : f.sink ? 30 : 44) + (still ? 0 : Math.round(Math.sin(t * 6)))) ;
    } });
    this.guests(list, v, ox, oy, t);
    list.sort((a, b) => a.y - b.y);
    for (const x of list) x.go();
    for (const b of this.bits) {
      const x = b.x - ox, y = b.y - b.z - oy;
      if (b.glyph) v.text(b.glyph, { x: b.c }, Math.round(x - 2), Math.round(y - 2));
      else if (b.r > 1.2) v.oval(x, y, b.r * (1 - (b.t / b.life) * 0.5), b.r * (1 - (b.t / b.life) * 0.5), b.c);
      else v.dot(x, y, b.c);
    }
    if (!still) this.air(v, ox, oy, vw, vh, t);
    // smoke
    if (!still && garden) for (let i = 0; i < 5; i++) { const k = (t * 0.22 + i / 5) % 1; const x = 86 + Math.sin(k * 5 + i) * 4 + k * 9 - ox, y = 20 - k * 34 - oy; const r = 2 + k * 4; for (let j = -r; j <= r; j++) for (let q = -r; q <= r; q++) if (q * q + j * j <= r * r) { const c = v.get(Math.round(x + q), Math.round(y + j)); if (c) v.dot(x + q, y + j, blend(c, WHITE, 0.55 * (1 - k))); } }
    this.dusk(v, ox, oy, vw, vh);
    if (z !== 1) for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) view.d[y * this.w + x] = v.d[Math.floor(y / z) * vw + Math.floor(x / z)];
    return view;
  }

  /** a tree in front of somebody who matters can be seen through */
  protected thin(_th: Thing, _p: Px): number { return 1; }
  /** whoever else is standing about */
  protected guests(_list: { y: number; go: () => void }[], _v: Px, _ox: number, _oy: number, _t: number) {}
  /** petals, leaves, snow, rain, butterflies, fireflies */
  protected air(v: Px, ox: number, oy: number, w: number, h: number, t: number) {
    const s = this.o.season;
    if (this.o.rain && s !== 'winter') {
      for (let i = 0; i < 46; i++) { const y = ((rnd(i, 21) + t * 1.7) % 1) * (h + 20) - 10, x = (rnd(i, 22 + Math.floor(t * 1.7 + rnd(i, 21))) * (w + 30) - y * 0.12) % w; v.line(x, y, x - 1, y + 6, RAIN); }
      return;
    }
    const far = this.place.air;
    const n = far ? 12 : s === 'winter' ? (this.o.rain ? 60 : 26) : s === 'autumn' ? 9 : s === 'spring' ? 8 : 0;
    const cs = far ? [C(far)] : s === 'winter' ? [WHITE] : s === 'autumn' ? [C('#dd8238'), C('#b0532f'), C('#f2b14c')] : [C('#fbd0d6'), C('#ee9fb0')];
    for (let i = 0; i < n; i++) {
      const k = (t * (0.05 + 0.04 * rnd(i, 31)) + rnd(i, 32)) % 1, wx = rnd(i, 33) * (w + 60) + Math.sin(t * 0.9 + i) * 8 - k * 40, wy = k * (h + 20) - 10;
      // the same flake wherever the camera goes
      const x = Math.round((((wx - ox) % (w + 20)) + w + 20) % (w + 20)) - 10, y = Math.round((((wy - oy) % (h + 20)) + h + 20) % (h + 20)) - 10;
      v.dot(x, y, cs[i % cs.length]);
      if (s !== 'winter' || i % 3 === 0) v.dot(x + (Math.floor(t * 4 + i) % 2 ? 1 : 0), y + 1, cs[i % cs.length]);
    }
    if (s === 'winter' || s === 'autumn') return;
    if (this.night > 0.6) { for (let i = 0; i < 14; i++) if (Math.sin(t * 2 + i * 1.7) > 0) { v.dot(rnd(i, 41) * MAP.w + Math.sin(t * 0.5 + i) * 14 - ox, 180 + rnd(i, 42) * 200 + Math.cos(t * 0.4 + i) * 9 - oy, GLOW); } }
    else for (let i = 0; i < 4; i++) { const p = actor('butterfly', String(i % 3), t + i); if (p) v.blit(p, 60 + i * 74 + Math.sin(t * 0.6 + i * 2) * 26 - ox, 250 + Math.sin(t * 0.9 + i) * 30 + (i % 2) * 40 - oy); }
  }

  /** evening colours, with warm pools round the lamps */
  protected dusk(v: Px, ox: number, oy: number, w: number, h: number) {
    const n = this.night, wetDay = this.o.rain ? 0.35 : 0;
    if (n <= 0 && !wetDay) return;
    // orange first, then blue
    const e = Math.sin(Math.min(1, n) * Math.PI);
    const r = (1 - 0.6 * n + 0.14 * e) * (1 - 0.22 * wetDay), g = (1 - 0.54 * n - 0.03 * e) * (1 - 0.12 * wetDay), b = (1 - 0.24 * n - 0.16 * e) * (1 - 0.02 * wetDay);
    const L = this.lights.map(([x, y, q]) => [x - ox, y - oy, q] as const).filter(([x, y, q]) => x > -q && y > -q && x < w + q && y < h + q), d = v.d, fl = 1 + 0.03 * Math.sin(this.t * 9);
    // most of the picture is far from any lamp, and there a small table is enough
    const tr = new Uint8Array(256), tg = new Uint8Array(256), tb = new Uint8Array(256);
    for (let i = 0; i < 256; i++) { tr[i] = Math.min(255, i * r); tg[i] = Math.min(255, i * g); tb[i] = Math.min(255, i * b); }
    const most = Math.max(n, wetDay * 0.4);
    for (let y = 0; y < h; y++) {
      const near = L.filter(([, ly, lr]) => Math.abs(y - ly) * 1.15 < lr * 1.03);
      for (let x = 0; x < w; x++) {
        const c = d[y * w + x];
        let k = 0;
        for (const [lx, ly, lr] of near) { const dx = x - lx, dy = (y - ly) * 1.15, q = dx * dx + dy * dy, R = lr * lr * fl; if (q < R) { const m = 1 - q / R; if (m > k) k = m; } }
        if (k <= 0) { d[y * w + x] = (0xff000000 | (tb[(c >> 16) & 255] << 16) | (tg[(c >> 8) & 255] << 8) | tr[c & 255]) >>> 0; continue; }
        // bands instead of a smooth fade: it is a pixel picture
        k = Math.max(0, Math.min(1, Math.ceil(k * 5 + ((x + ox + y + oy) & 1) * 0.35 - 0.35) / 4.4)) * most;
        const R2 = Math.min(255, (c & 255) * (r + (1.06 - r) * k)), G2 = Math.min(255, ((c >> 8) & 255) * (g + (0.94 - g) * k)), B2 = Math.min(255, ((c >> 16) & 255) * (b + (0.72 - b) * k));
        d[y * w + x] = (0xff000000 | (B2 << 16) | (G2 << 8) | R2) >>> 0;
      }
    }
  }
}
