// The battlefield: puts the cast on the terraces, moves them, and runs effects.
import { CAST, type Act } from './cast';
import { doner } from './cast-family';
import { back, clamp, during, ease, INK, key, lerp, Pen, TAU } from './pen';
import { sfx } from './sound';
import { KIND, LAYER, WORLDS, type Land, type World } from './worlds';

export interface Actor {
  uid: string; id: string; row: number; x: number; y: number; tx: number; ty: number;
  /** a jump from one place to another */
  jump?: { x0: number; y0: number; t0: number; dur: number; h: number };
  act: Act; t0: number; dur: number; power: number; base: number; was: number; bump: number; seed: number; born: number; gone?: number; size: number;
  /** lost its skill; has to dance; can be picked right now */
  mute?: boolean; dance?: boolean; pick?: boolean; /** somebody's holding a shield over it */ ward?: boolean;
}
/** rows further away are a bit smaller */
export const DEEP = [0.86, 0.91, 0.96, 1.02, 1.08, 1.14];
interface Fx { t0: number; dur: number; front: boolean; draw(p: Pen, k: number, t: number): void }

export interface StageOptions { calm: boolean; fps?: (n: number) => void }

export class Stage {
  p: Pen; land: Land = { W: 0, H: 0, top: 0, rows: [], mid: 0, x0: 0, w: 0, VW: 0, VH: 0 };
  world: World = WORLDS[0]; actors: Actor[] = []; fx: Fx[] = [];
  /** where the camera is looking, and how close */
  private look?: { a: Actor; z: number; t0: number; dur: number; dy: number };
  now = 0; shake = 0; calm: boolean; bottom = 0;
  private sky = document.createElement('canvas'); private ground = document.createElement('canvas');
  private dpr = 1; private maxDpr = 2; private raf = 0; private last = 0; private slow = 0; private plans: { at: number; fn: () => void }[] = [];
  private wipe?: { t0: number; to: World; x: number; y: number; done: boolean }; private specks = 46; scale = 0.6;
  constructor(public canvas: HTMLCanvasElement, o: StageOptions) { this.p = new Pen(canvas.getContext('2d')!); this.calm = o.calm; }

  resize() {
    const r = this.canvas.getBoundingClientRect(), VW = Math.round(r.width), VH = Math.round(r.height); if (!VW || !VH) return;
    // the map's much bigger than the screen: about four rows of it fit at once
    const base = clamp(VH / 4.7, 84, 132), river = Math.round(base * 0.3), top = Math.round(clamp(VH * 0.3, 104, 190)), rows: Land['rows'] = []; let y = top;
    for (let i = 0; i < 6; i++) { if (i === 3) y += river; const h = Math.round(base * DEEP[i]); rows.push({ y0: y, y1: y + h }); y += h; }
    const H = y + 6, W = Math.ceil((VW * H) / VH), x0 = Math.round((W - VW) / 2), was = this.land.H ? this.cam / this.land.H : 1;
    this.land = { W, H, top, rows, mid: rows[3].y0, x0, w: VW, VW, VH }; this.scale = (base * 0.88) / 128;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr); this.canvas.width = Math.round(VW * this.dpr); this.canvas.height = Math.round(VH * this.dpr);
    for (const c of [this.sky, this.ground]) { c.width = Math.round(W * this.dpr); c.height = Math.round(H * this.dpr); }
    this.cam = this.to = clamp(was * H, 0, H - VH); this.paint(); this.place(true);
  }
  private paint() {
    for (const [cv, fn] of [[this.sky, (p: Pen) => this.world.sky(p, this.land)], [this.ground, (p: Pen) => { this.world.land(p, this.land, (i) => this.behind(p, i)); this.signs(p); }]] as const) {
      const c = cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round'; fn(new Pen(c));
    }
  }
  /** each layer stands in front of the last one, and throws a shadow on it */
  private behind(p: Pen, i: number) {
    const c = p.c, L = this.land, y = L.rows[i].y0; if (!i) return;
    if (i === 3) { // the front line: whatever runs through the middle of this war
      const y0 = L.rows[2].y1, [a, b] = this.world.river; c.fillStyle = a; c.fillRect(0, y0 - 4, L.W, y - y0 + 24); c.beginPath(); for (let x = 0; x <= L.W; x += 8) c.lineTo(x, y0 - 3 + Math.sin(x * 0.05) * 3); c.lineTo(L.W, y0 - 20); c.lineTo(0, y0 - 20); c.closePath(); c.fillStyle = 'rgba(0,0,0,.001)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= L.W; x += 8) c.lineTo(x, y0 - 3 + Math.sin(x * 0.05) * 3); c.stroke();
      c.strokeStyle = b; c.lineWidth = 3; for (let x = 10; x < L.W; x += 58) { c.beginPath(); c.moveTo(x, y0 + 9 + (x % 3) * 4); c.quadraticCurveTo(x + 9, y0 + 4 + (x % 3) * 4, x + 18, y0 + 9 + (x % 3) * 4); c.stroke(); }
    }
    const g = c.createLinearGradient(0, y - 26, 0, y + 12); g.addColorStop(0, 'rgba(30,14,48,0)'); g.addColorStop(1, 'rgba(30,14,48,.42)'); c.fillStyle = g; c.fillRect(0, y - 26, L.W, 40);
  }
  /** a coloured edge along each layer, and a sign at both ends */
  private signs(p: Pen) {
    const L = this.land, c = p.c;
    L.rows.forEach((r, i) => {
      const k = KIND[i], [a, b] = LAYER[k], h = r.y1 - r.y0, y = r.y1 - 9; c.globalAlpha = 0.92; c.fillStyle = a; c.fillRect(0, y - 5, L.W, 8); c.globalAlpha = 1; c.fillStyle = b; c.fillRect(0, y + 3, L.W, 3);
      this.plaque(p, i); for (let x = (L.W / 2) % 44; x < L.W; x += 44) p.e(x, y - 1, 2, 2, '#fffdf4');
      const m = L.x0; if (m > 40) for (const s of [-1, 1]) p.at(s < 0 ? m * 0.5 : L.W - m * 0.5, r.y0 + h * 0.86, s * -0.03, 1, 1, () => { p.l('M0 0V-30', 7); p.l('M0 0V-30', 3, '#b9834f'); const w = Math.min(m * 0.42, 46), z = Math.min(1.25, h / 90); p.s(`M${-w} ${-h * 0.62}H${w}L${w - 4} ${-h * 0.36}L${w} -22H${-w}L${-w + 4} ${-h * 0.36}Z`.replace(/(\d+\.\d)\d+/g, '$1'), a, 3); p.at(0, -h * 0.34 - 6, 0, z * 1.35, z * 1.35, () => icon(p, k)); });
    });
  }
  /** what the layers are called; they're written on the map, in the corner of each one */
  names: Partial<Record<(typeof KIND)[number], string>> = {};
  private plaque(p: Pen, i: number) {
    const L = this.land, c = p.c, k = KIND[i], [a, b] = LAYER[k], text = this.names[k]; if (!text) return; c.font = '700 15px Fredoka, system-ui, sans-serif'; const w = c.measureText(text).width + 34, x = L.x0 + 7, y = L.rows[i].y0 + 17;
    c.beginPath(); c.roundRect(x, y, w, 24, 8); c.fillStyle = i > 2 ? a : '#fffdf4'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); p.at(x + 15, y + 12, 0, 0.62, 0.62, () => icon(p, k)); c.fillStyle = i > 2 ? (k === 'court' ? INK : '#fff') : b; c.textAlign = 'left'; c.fillText(text, x + 27, y + 17.5);
  }
  private rh(row: number) { const r = this.land.rows[row]; return r ? r.y1 - r.y0 : 0; }
  rowY(row: number) { const r = this.land.rows[row]; return r ? r.y0 + this.rh(row) * 0.84 : 0; }
  /** how big somebody is, standing on their row */
  sc(a: Actor) { return this.scale * (DEEP[a.row] ?? 1); }

  // ---- the camera
  /** where the top of the screen is on the map, and where it's going; `fit` shows the whole map */
  private cam = 0; private to = 0; private fitK = 0; fit = false; private wide = -9;
  focus(row: number) { const r = this.land.rows[row]; if (r) this.to = clamp((r.y0 + r.y1) / 2 - this.land.VH * 0.55, 0, this.land.H - this.land.VH); }
  /** your own three rows, and their Mud */
  home() { this.to = this.land.H - this.land.VH; }
  pan(dy: number) { this.cam = this.to = clamp(this.cam - dy, 0, this.land.H - this.land.VH); }
  /** steps back for a moment, so that you see who got it */
  stepBack(sec: number) { this.wide = this.now + sec; }
  /** the row in the middle of the screen */
  get seen(): [number, number] { const L = this.land; if (this.fitK > 0.5) return [0, 5]; const l = L.rows.map((r, i) => [i, r] as const).filter(([, r]) => r.y1 - 20 > this.cam && r.y0 + 20 < this.cam + L.VH).map(([i]) => i); return [l[0] ?? 0, l.at(-1) ?? 5]; }
  toMap(x: number, y: number): [number, number] { const [z, vx, vy] = this.last3; return [(x - vx) / z, (y - vy) / z]; }
  private last3: [number, number, number] = [1, 0, 0];
  /** spreads everybody along their row */
  place(now = false) {
    for (let row = 0; row < 6; row++) {
      const list = this.actors.filter((a) => a.row === row && a.gone === undefined), left = this.land.x0 + 8, w = this.land.w - 26, z = this.scale * DEEP[row];
      const need = list.map((a) => CAST[a.id].wide * z + 10), sum = need.reduce((s, x) => s + x, 0), q = Math.min(1, w / (sum || 1)); let x = left + (w - sum * q) / 2;
      list.forEach((a, i) => { a.tx = x + (need[i] * q) / 2; a.ty = this.rowY(row); x += need[i] * q; if (now) { a.x = a.tx; a.y = a.ty; } });
    }
  }
  add(id: string, row: number, power: number, uid = id): Actor {
    const a: Actor = { uid, id, row, x: 0, y: 0, tx: 0, ty: 0, act: 'idle', t0: 0, dur: 1, power, base: power, was: power, bump: -9, seed: ([...uid + id].reduce((q, c) => q * 1.7 + c.charCodeAt(0) * 0.37, 0) % 9), born: this.now, size: 1 };
    this.actors.push(a); this.place(true); return a;
  }
  /** somebody jumps onto the table from outside it */
  enter(id: string, row: number, power: number, uid: string, fromTop: boolean): Actor {
    const a = this.add(id, row, power, uid); for (const o of this.actors) if (o !== a) { /* they shuffle up by themselves */ } this.place();
    a.x = a.tx; a.y = a.ty; if (!this.calm) a.jump = { x0: this.land.W / 2, y0: fromTop ? this.cam - 40 : this.cam + this.land.VH + 150, t0: this.now, dur: 0.62, h: fromTop ? 20 : 90 }; return a;
  }
  /** packs a small suitcase and goes home */
  goHome(a: Actor) { a.gone = this.now; a.act = 'idle'; const s = a.x < this.land.W / 2 ? -1 : 1; a.tx = this.land.W / 2 + s * (this.land.w / 2 + 90); a.ty = a.y; if (this.calm) this.actors = this.actors.filter((x) => x !== a); this.place(); }
  find(uid: string) { return this.actors.find((a) => a.uid === uid)!; }
  at(px: number, py: number): Actor | undefined { return [...this.actors].filter((a) => { const s = this.sc(a); return a.gone === undefined && (!this.picking || a.pick) && Math.abs(px - a.x) < (CAST[a.id].wide * s) / 2 + 6 && py < a.y + 10 && py > a.y - CAST[a.id].h * s - 6; }).sort((a, b) => Math.abs(px - a.x) - Math.abs(px - b.x))[0]; }
  act(a: Actor, act: Act, dur: number) { a.act = act; a.t0 = this.now; a.dur = dur; }
  /** the camera goes in on somebody, stays with them, and comes back */
  close(a: Actor, dur: number, z = 1.75, dy = 0) { if (!this.calm) this.look = { a, z, t0: this.now, dur, dy }; }
  private view(dt: number): [number, number, number] {
    const L = this.land, on = this.fit || this.now < this.wide ? 1 : 0; if (this.calm) { this.cam = this.to; this.fitK = on; } else { this.cam += (this.to - this.cam) * (1 - Math.exp(-dt * 5.5)); this.fitK += (on - this.fitK) * (1 - Math.exp(-dt * 7)); }
    const f = ease(this.fitK), l = this.look; let z = lerp(1, L.VH / L.H, f), cx = L.W / 2, cy = lerp(this.cam + L.VH / 2, L.H / 2, f);
    if (l) { const s = this.now - l.t0; if (s >= l.dur) this.look = undefined; else { const k = Math.min(back(clamp(s / 0.42)), 1.06) * (1 - ease((s - l.dur + 0.4) / 0.4)), q = clamp(k); z += (Math.max(1.05, l.z * 0.86) - z) * k; cx = lerp(cx, l.a.x, q); cy = lerp(cy, l.a.y - CAST[l.a.id].h * this.sc(l.a) * 0.55 + l.dy, q); } }
    return [z, clamp(L.VW / 2 - cx * z, L.VW - L.W * z, 0), clamp(L.VH / 2 - cy * z, L.VH - L.H * z, 0)];
  }
  plan(after: number, fn: () => void) { this.plans.push({ at: this.now + after, fn }); }
  clear() { this.plans = []; this.fx = []; for (const a of this.actors) { a.act = 'idle'; a.jump = undefined; } }
  setPower(a: Actor, v: number) { if (v === a.power) return; const d = v - a.power; a.was = a.power; a.power = v; a.bump = this.now; this.pop(a.x, a.y - CAST[a.id].h * this.sc(a) * 0.8, (d > 0 ? '+' : '−') + Math.abs(d), d > 0 ? '#3fae6a' : '#e2445c'); if (d < 0) sfx('minus'); }
  jumpInPlace(a: Actor, h: number) { a.jump = { x0: a.x, y0: a.y, t0: this.now, dur: 0.6, h }; }
  hopTo(a: Actor, row: number, dur = 0.8, h = 90) { const x0 = a.x, y0 = a.y; a.row = row; this.place(); a.jump = { x0, y0, t0: this.now, dur, h }; }

  // ---- the lights
  /** the lights go down, and one of them comes up on somebody */
  private lit?: { by: Actor; on: Actor[]; col: string; t0: number; dur: number }; private dark = 0;
  spot(by: Actor, on: Actor[], col: string, dur: number) { this.lit = { by, on, col, t0: this.now, dur }; }
  /** a bolt, or a ribbon if it means well */
  beam(x0: number, y0: number, x1: number, y1: number, col: string, kind: 'bolt' | 'ribbon', dur = 0.62) {
    if (this.calm) return; const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, seed = x1 * 0.37 + y1;
    this.add2(dur, (p, k, t) => {
      const c = p.c, a = 1 - ease((k - 0.55) / 0.45), head = ease(clamp(k / 0.3)), f = Math.floor(t * 22);
      if (kind === 'bolt') { for (let j = 0; j < 2; j++) p.neon(() => { c.moveTo(x0, y0); const n = 9; for (let i = 1; i <= n; i++) { const q = i / n; if (q > head + 0.01) break; const w = i === n ? 0 : Math.sin(f * 12.9 + i * 78.2 + j * 41 + seed) * (j ? 24 : 13); c.lineTo(lerp(x0, x1, q) + nx * w, lerp(y0, y1, q) + ny * w); } }, col, j ? 1.6 : 3.2, a * (j ? 0.7 : 1)); }
      else for (let j = -1; j < 2; j++) p.neon(() => { for (let i = 0; i <= 18; i++) { const q = (i / 18) * head, w = Math.sin(q * Math.PI) * (34 + j * 15) + Math.sin(q * 11 - t * 12 + j) * 5; c.lineTo(lerp(x0, x1, q) + nx * w, lerp(y0, y1, q) + ny * w); } }, col, j ? 1.4 : 3, a * (j ? 0.6 : 1));
      if (head >= 1) p.light(x1, y1, 46 * a + 10, col, a * 0.8);
    });
  }
  /** something went off here */
  burst(x: number, y: number, col: string, n = 12, r = 62) {
    if (this.calm) return; this.add2(0.6, (p, k) => { const c = p.c, a = 1 - ease(k); p.light(x, y, r * (0.7 + k), col, a * 0.7); p.neon(() => { for (let i = 0; i < n; i++) { const q = (i / n) * TAU + 0.2, r0 = r * ease(k) * (i % 2 ? 0.75 : 1), r1 = r0 + r * 0.36 * (1 - k); c.moveTo(x + Math.cos(q) * r0, y + Math.sin(q) * r0); c.lineTo(x + Math.cos(q) * r1, y + Math.sin(q) * r1); } }, col, 2.6, a); });
  }
  /** neon rings along the floor, in the colour of the layer */
  arrive(a: Actor) {
    if (this.calm) return; const [col] = LAYER[KIND[a.row]], big = a.power >= 8, x = a.x, y = a.y, s = this.sc(a);
    this.add2(big ? 0.9 : 0.6, (p, k) => { const c = p.c, q = 1 - ease(k); for (let j = 0; j < (big ? 3 : 2); j++) { const z = clamp(k * 1.5 - j * 0.16); if (z > 0) p.neon(() => c.ellipse(x, y, 20 + (big ? 130 : 78) * ease(z), 6 + (big ? 32 : 20) * ease(z), 0, 0, TAU), col, 2.6, 1 - z); } if (big) { c.save(); c.globalCompositeOperation = 'lighter'; const w = 46 * s * (1.3 - k), g = c.createLinearGradient(0, y - 260 * s, 0, y); g.addColorStop(0, col + '00'); g.addColorStop(1, col); c.fillStyle = g; c.globalAlpha = q * 0.75; c.fillRect(x - w, y - 260 * s, w * 2, 260 * s); c.restore(); } }, false);
    if (big) { this.shake = Math.max(this.shake, 6); this.burst(x, y - 40 * s, col, 14, 70); }
  }
  /** somebody's won something */
  fireworks(n = 9) { const cols = ['#ff4fa3', '#38e8ff', '#ffe14a', '#8dff6a', '#b18cff']; for (let i = 0; i < n; i++) this.plan(i * 0.2, () => { const [z, vx, vy] = this.last3, L = this.land, x = (L.VW * (0.15 + ((i * 0.37) % 0.7)) - vx) / z, y = (L.VH * (0.12 + ((i * 0.23) % 0.4)) - vy) / z; this.burst(x, y, cols[i % 5], 16, 74 / z); this.burst(x, y, cols[(i + 2) % 5], 9, 40 / z); }); }

  // ---- effects
  /** small things that fly from one to another in an arc */
  shoot(x0: number, y0: number, x1: number, y1: number, what: Thing, n = 6, spread = 16) {
    for (let i = 0; i < n; i++) this.plan(i * 0.05, () => this.add2(0.62, (p, k, t) => { const e = ease(k), x = lerp(x0, x1 + Math.sin(i * 2.4) * spread, e), y = lerp(y0, y1 + Math.cos(i * 1.9) * spread * 0.7, e) - Math.sin(e * Math.PI) * (46 + (i % 3) * 14); p.light(x, y, 22, ['#ff8fd0', '#8fe8ff', '#ffe58a'][i % 3], 0.75); p.at(x, y, t * 5 + i, 0.9, 0.9, () => THING[what](p, i)); }));
  }
  /** rain, damp and gas stay on a row until the round's over */
  weather: { kind: 'rain' | 'damp' | 'gas'; t0: number; out?: number }[] = []; picking = false; rate = 1; hot: number[] = [];
  /** rows that somebody's in, and what it says on the door */
  shut: number[] = []; sign = 'OCCUPIED';
  /** what you've left lying under one of their rows. Only you can see it */
  traps: number[] = [];
  private snare(row: number, t: number) {
    const L = this.land, r = L.rows[row], p = this.p, c = p.c; if (!r) return; const h = r.y1 - r.y0, z = Math.min(1.1, h / 96), x = L.x0 + 34 * z, y = r.y0 + h * 0.62;
    p.at(x, y, -0.1 + Math.sin(t * 2.2) * 0.02, z, z, () => { p.e(0, 25, 30, 7, 'rgba(29,16,48,.3)'); c.beginPath(); c.roundRect(-20, -27, 40, 52, 7); c.fillStyle = '#5b35b8'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.beginPath(); c.roundRect(-14.5, -21.5, 29, 41, 4); c.strokeStyle = '#c9adff'; c.lineWidth = 2; c.stroke(); p.eyes(Math.sin(t * 0.7) > 0.9 ? 'shut' : 'dot', 0, -4, 6, 2.6, Math.sin(t * 0.9) * 2); c.fillStyle = '#fffdf4'; p.mouth('side', 0, 7, 5); });
  }
  /** and there it is: two rows of teeth, and whoever was lying under them */
  spring(a: Actor, id: string, dur = 2.1) {
    const x = a.x, y = a.y, s = this.sc(a); this.add2(dur, (p, k) => {
      const shut = k < 0.1 ? 1 - ease(k / 0.1) : k > 0.86 ? ease((k - 0.86) / 0.14) : 0, up = during(k, 0.12, 0.24, 0.8, 0.92), c = p.c;
      if (up > 0.01) p.at(x + 58 * s, y + 6, 0.06, s * 0.92 * up, s * 0.92 * up, () => { p.w = 2.8; CAST[id].draw(p, { t: this.now, act: 'cheer', k: 0.5, seed: 1, calm: this.calm }); });
      c.globalAlpha = k > 0.86 ? 1 - ease((k - 0.86) / 0.14) : 1; for (const q of [-1, 1]) p.at(x, y + 4, q * (0.08 + shut * 1.25), s * 1.15 * q, s * 1.15, () => { p.s('M0 6Q34 8 42 -24L33 -18L31 -34L22 -22L17 -37L10 -22L4 -34L0 -20Z', '#b9c4d6', 3); }); p.at(x, y + 8, 0, s * 1.15, s * 1.15, () => p.s('M-14 -6H14V6H-14Z', '#8d9bb4', 3)); c.globalAlpha = 1;
    });
  }
  setWeather(k: ('rain' | 'damp' | 'gas')[]) { for (const w of this.weather) if (!k.includes(w.kind) && w.out === undefined) w.out = this.now; for (const x of k) if (!this.weather.some((w) => w.kind === x && w.out === undefined)) this.weather.push({ kind: x, t0: this.now }); }
  private sky2() {
    const p = this.p, c = p.c, L = this.land, t = this.calm ? 1 : this.now; this.weather = this.weather.filter((w) => w.out === undefined || this.now - w.out < 0.8);
    for (const w of this.weather) for (const row of w.kind === 'rain' ? [2, 3] : w.kind === 'damp' ? [1, 4] : [0, 5]) {
      const a = Math.min(1, (this.now - w.t0) / 0.8) * (w.out === undefined ? 1 : 1 - (this.now - w.out) / 0.8), r = L.rows[row], rh = r.y1 - r.y0, y0 = r.y0 + 4, y1 = r.y0 + rh; c.save();
      if (w.kind === 'rain') { c.globalAlpha = 0.2 * a; c.fillStyle = '#4a68c0'; c.fillRect(0, y0, L.W, y1 - y0); c.globalAlpha = a * 0.85; c.beginPath(); for (let i = 0; i < 40; i++) { const q = (t * 1.5 + i * 0.137) % 1, x = (i * 53.7 + row * 17) % L.W, y = lerp(y0 - 6, y1 - 4, q); c.moveTo(x, y); c.lineTo(x - 3, y + 11); } c.strokeStyle = '#2f55a8'; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#b5e6ff'; c.lineWidth = 2.2; c.stroke(); }
      else for (let i = 0; i < 9; i++) { const x = ((i * 71 + t * (w.kind === 'gas' ? 13 : 8) * (i % 2 ? 1 : -1)) % (L.W + 90) + L.W + 90) % (L.W + 90) - 45, y = y1 - 12 - (i % 3) * 9 + Math.sin(t * 1.3 + i) * 4; c.globalAlpha = (w.kind === 'gas' ? 0.55 : 0.5) * a; p.e(x, y, 30 + (i % 3) * 7, 12 + (i % 2) * 4, w.kind === 'gas' ? '#bfe377' : '#a9c4d4'); if (w.kind === 'gas' && i % 3 === 0) { c.globalAlpha = 0.8 * a; p.eyes('happy', x, y - 1, 7, 2.2); } }
      c.restore();
    }
  }
  add2(dur: number, draw: Fx['draw'], front = true) { this.fx.push({ t0: this.now, dur, front, draw }); }
  pop(x: number, y: number, text: string, col: string, size = 26) {
    this.add2(1.2, (p, k) => { const c = p.c, s = back(clamp(k * 5)); c.globalAlpha = 1 - ease((k - 0.7) / 0.3); p.at(x, y - 26 * ease(k), 0, s, s, () => { c.font = `600 ${size}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#fffdf4'; c.strokeText(text, 0, 0); c.lineWidth = 0; c.fillStyle = col; c.fillText(text, 0, 0); }); c.globalAlpha = 1; });
  }
  /** a big word, one letter at a time */
  word(x: number, y: number, text: string, fill: string, size = 44, tilt = -0.1) {
    this.add2(1.5, (p, k, t) => { const c = p.c; c.globalAlpha = 1 - ease((k - 0.75) / 0.25); c.font = `700 ${size}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; const ws = [...text].map((ch) => c.measureText(ch).width * 0.98), w = ws.reduce((a, b) => a + b, 0); const cx = clamp(x, this.land.x0 + w / 2 + 12, this.land.x0 + this.land.w - w / 2 - 12); let q = -w / 2; p.at(cx, y, tilt, 1, 1, () => { [...text].forEach((ch, i) => { const s = back(clamp(k * 7 - i * 0.22)), wob = Math.sin(t * 17 + i) * 0.09; if (s > 0) p.at(q + ws[i] / 2, Math.sin(t * 9 + i * 0.8) * 4, wob, s, s * (1 + i * 0.02), () => { c.lineJoin = 'round'; c.save(); c.globalCompositeOperation = 'lighter'; const on = Math.sin(t * 31 + i * 3) > -0.92 ? 1 : 0.25; for (const [w2, q2] of [[0.95, 0.1], [0.62, 0.2]] as const) { c.globalAlpha *= 1; c.strokeStyle = fill; c.lineWidth = size * w2; const g2 = c.globalAlpha; c.globalAlpha = g2 * q2 * on; c.strokeText(ch, 0, size * 0.34); c.globalAlpha = g2; } c.restore(); c.lineWidth = size * 0.24; c.strokeStyle = INK; c.strokeText(ch, 0, size * 0.34); c.fillStyle = fill; c.fillText(ch, 0, size * 0.34); }); q += ws[i]; }); }); c.globalAlpha = 1; });
  }
  puffs(x0: number, y0: number, x1: number, y1: number, n = 13) {
    for (let i = 0; i < n; i++) {
      const d = i * 0.045, s = 0.5 + ((i * 37) % 10) / 12, dx = Math.sin(i * 2.4) * 26, dy = Math.cos(i * 1.7) * 20, face = i % 4 === 0;
      this.plan(d, () => this.add2(1.7, (p, k, t) => {
        const e = ease(clamp(k * 1.5)), x = lerp(x0, x1 + dx, e), y = lerp(y0, y1 + dy, e) - Math.sin(e * Math.PI) * 34, z = s * key(k, [0, 0.2], [0.3, 1], [0.75, 1.25], [1, 0]) * this.scale * 1.7;
        p.at(x, y, Math.sin(t * 2 + i) * 0.2, z, z * (1 + Math.sin(t * 6 + i) * 0.06), () => { const w = p.w; p.w = 2.4; p.s('M-24 11Q-37 5 -29 -8Q-27 -22 -11 -19Q-2 -32 13 -22Q30 -24 29 -6Q38 6 22 13Q11 21 0 14Q-13 21 -24 11Z', ['#cfee8e', '#bfe377', '#dbf5a6'][i % 3], 2.4, '#5f8a3e'); if (face) { p.eyes('happy', 0, -4, 8, 2.6); p.mouth('smile', 0, 3, 5); } p.w = w; });
      }));
    }
  }
  stars(x: number, y: number, n = 9, col = '#ffd24a') { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, v = 40 + ((i * 29) % 40); this.add2(0.8, (p, k) => { const s = Math.sin(k * Math.PI) * 0.9; p.at(x + Math.cos(a) * v * ease(k), y + Math.sin(a) * v * 0.7 * ease(k) + k * k * 24, k * 6 + i, s, s, () => p.s('M0 -10l3 7l7 1l-5 5l1 7l-6 -4l-6 4l1 -7l-5 -5l7 -1Z', col, 2)); }); } }
  dust(x: number, y: number) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) this.add2(0.5 + i * 0.1, (p, k) => { p.c.globalAlpha = 1 - k; p.e(x + s * (10 + (14 + i * 9) * ease(k)), y - 4 - i * 3 * k, 4 + k * 6, 3 + k * 4, '#fffdf4', 1.6); p.c.globalAlpha = 1; }, false); }
  ring(x: number, y: number, col = '#fffdf4') { this.add2(0.7, (p, k) => { const c = p.c; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(x, y, 20 + 240 * ease(k), 6 + 60 * ease(k), 0, 0, TAU); c.strokeStyle = col; c.lineWidth = 9 * (1 - k) + 1; c.stroke(); c.globalAlpha = 1; }, false); }
  rain(rows: number[], dur: number, x0: number, y0: number) {
    this.add2(dur, (p, k, t) => { const c = p.c, a = during(k, 0, 0.12, 0.84, 1), y = this.land.rows[Math.min(...rows)].y0 - 18, y1 = this.land.rows[Math.max(...rows)].y1; c.save(); c.globalAlpha = 0.28 * a; c.fillStyle = '#5f7fd0'; c.fillRect(0, y, this.land.W, y1 - y); c.globalAlpha = a; for (let i = 0; i < 74; i++) { const q = (t * (1.5 + (i % 5) * 0.14) + i * 0.137) % 1, x = (i * 53.7) % this.land.W; const yy = lerp(y - 10, y1 - 6, q); c.beginPath(); c.moveTo(x, yy); c.lineTo(x - 4, yy + 15); c.strokeStyle = '#2f55a8'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#a9e2ff'; c.lineWidth = 2.6; c.stroke(); if (q > 0.93) { c.beginPath(); c.ellipse(x - 4, y1 - 8 - (i % 6) * 9, 9 * (q - 0.93) * 14, 3, 0, 0, TAU); c.strokeStyle = '#d9f2ff'; c.lineWidth = 1.6; c.stroke(); } } c.restore(); void x0; void y0; });
  }
  tears(a: Actor, dur: number) { this.add2(dur, (p, k, t) => { const s = this.sc(a), amt = during(k, 0.05, 0.15, 0.85, 1); for (let i = 0; i < 26; i++) { const q = (t * 1.6 + i / 26) % 1, side = i % 2 ? 1 : -1, x = a.x + side * (14 * s + q * (34 + (i % 5) * 13)), y = a.y - 78 * s - Math.sin(q * Math.PI) * (20 + (i % 4) * 8) + q * q * 80; p.at(x, y, side * (0.6 - q * 1.2), amt, amt, () => p.s('M0 -8Q7 2 0 6Q-7 2 0 -8Z', '#9fdcff', 1.8, '#2f55a8')); } }); }

  setWorld(w: World, x = this.land.VW / 2, y = this.land.VH / 2, now = false) { if (w === this.world) return; if (now || this.calm) { this.world = w; this.paint(); } else this.wipe = { t0: this.now, to: w, x, y, done: false }; }

  start() { const loop = (ms: number) => { this.raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - this.last) / 1000 || 0.016); if (this.last) this.watch(ms - this.last); this.last = ms; for (let i = 0; i < this.rate; i++) { this.now += dt; if (i < this.rate - 1) this.due(); } this.frame(dt * this.rate); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); this.last = 0; }
  /** a phone that can't keep up gets fewer pixels, not fewer jokes */
  private watch(ms: number) { this.slow = this.slow * 0.96 + (ms > 26 && ms < 200 ? 1 : 0) * 0.04; if (this.slow > 0.6 && this.maxDpr > 1.1) { this.maxDpr = Math.max(1, Math.min(this.dpr, this.maxDpr) - 0.5); this.specks = 24; this.slow = 0; this.resize(); } }

  private due() { const due = this.plans.filter((x) => x.at <= this.now); if (due.length) { this.plans = this.plans.filter((x) => x.at > this.now); due.sort((a, b) => a.at - b.at).forEach((x) => x.fn()); } }
  wait(sec: number) { return new Promise<void>((ok) => this.plan(this.calm ? sec * 0.55 : sec, ok)); }
  frame(dt: number) {
    this.due();
    const p = this.p, c = p.c, L = this.land, t = this.calm ? 0 : this.now; if (!L.W) return;
    this.shake = Math.max(0, this.shake - dt * 18); c.setTransform(1, 0, 0, 1, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round';
    const [z, vx, vy] = (this.last3 = this.view(dt)), d = this.dpr;
    const sx = this.calm ? 0 : Math.sin(this.now * 71) * this.shake, sy = this.calm ? 0 : Math.cos(this.now * 83) * this.shake;
    const img = () => c.setTransform(z, 0, 0, z, (vx + sx) * d, (vy + sy) * d), pen = () => c.setTransform(d * z, 0, 0, d * z, (vx + sx) * d, (vy + sy) * d);
    img(); c.drawImage(this.sky, 0, 0); pen(); this.world.live(p, L, t); img(); c.drawImage(this.ground, 0, 0); pen();
    for (const row of this.hot) { const r = L.rows[row]; if (r) { c.globalAlpha = 0.28 + (this.calm ? 0 : Math.sin(this.now * 5) * 0.12); c.fillStyle = '#fff3a8'; c.fillRect(0, r.y0 + 6, L.W, r.y1 - r.y0 - 2); c.globalAlpha = 1; } }
    for (const row of this.shut) this.rope(row); for (const row of this.traps) this.snare(row, t);
    this.fx = this.fx.filter((f) => this.now - f.t0 < f.dur); for (const f of this.fx) if (!f.front) f.draw(p, (this.now - f.t0) / f.dur, this.now);
    // strips of light that run along the edge of every layer
    if (!this.calm) L.rows.forEach((r, i) => { const [col] = LAYER[KIND[i]], y = r.y1 - 10, dir = i > 2 ? 1 : -1; for (let j = 0; j < 3; j++) { const x = (((t * 88 * dir + j * (L.W + 160) / 3 + i * 97) % (L.W + 160)) + L.W + 160) % (L.W + 160) - 80; p.neon(() => { c.moveTo(x - 34, y); c.lineTo(x + 34, y); }, col, 2.6, 0.85); } });
    const sp = this.lit && this.now - this.lit.t0 < this.lit.dur ? this.lit : (this.lit = undefined), want = sp ? 1 : 0; this.dark = this.calm ? 0 : this.dark + (want - this.dark) * (1 - Math.exp(-dt * 9)); const stars = new Set(sp ? [sp.by, ...sp.on] : []); let down = false;
    const lights = () => { down = true; if (this.dark < 0.02) return; c.fillStyle = `rgba(16,6,44,${(this.dark * 0.66).toFixed(3)})`; c.fillRect(-60, -60, L.W + 120, L.H + 120); if (!sp) return; const b = sp.by, bh = CAST[b.id].h * this.sc(b), y = b.y - bh * 0.5, k = this.dark; p.light(b.x, y, bh * 1.35, sp.col, 0.5 * k);
      p.neon(() => { for (let i = 0; i < 12; i++) { const q = (i * TAU) / 12 + this.now * 0.55, r0 = bh * (0.78 + Math.sin(this.now * 6 + i * 2) * 0.05), r1 = r0 + bh * (i % 2 ? 0.2 : 0.42); c.moveTo(b.x + Math.cos(q) * r0, y + Math.sin(q) * r0); c.lineTo(b.x + Math.cos(q) * r1, y + Math.sin(q) * r1); } }, sp.col, 2.2, 0.8 * k);
      p.neon(() => c.ellipse(b.x, b.y, CAST[b.id].wide * this.sc(b) * 0.62, 15 * this.sc(b) + 3, 0, 0, TAU), sp.col, 2.6, k); for (const h of sp.on) p.neon(() => c.ellipse(h.x, h.y, CAST[h.id].wide * this.sc(h) * 0.55, 12 * this.sc(h) + 3, 0, 0, TAU), sp.col, 1.8, k * (0.6 + Math.sin(this.now * 12) * 0.3)); };
    for (const a of [...this.actors].sort((m, n) => (stars.has(m) ? 1 : 0) - (stars.has(n) ? 1 : 0) || m.row - n.row || m.x - n.x)) {
      if (!down && stars.has(a)) lights();
      const s = this.sc(a); let lift = 0;
      if (a.jump) { const k = (this.now - a.jump.t0) / a.jump.dur; if (k >= 1) { a.jump = undefined; a.x = a.tx; a.y = a.ty; this.dust(a.x, a.y); this.arrive(a); sfx('plop'); } else { const e = ease(k); a.x = lerp(a.jump.x0, a.tx, e); a.y = lerp(a.jump.y0, a.ty, e); lift = Math.sin(k * Math.PI) * a.jump.h; } }
      else if (a.gone !== undefined) { const q = this.now - a.gone; if (q > 0.35) a.x += Math.sign(a.tx - a.x) * dt * 300; lift = q > 0.35 ? Math.abs(Math.sin(q * 13)) * 16 : 0; }
      else { const q = 1 - Math.exp(-dt * 9); a.x += (a.tx - a.x) * q; a.y += (a.ty - a.y) * q; }
      let k = (this.now - a.t0) / a.dur; if (a.act !== 'idle' && a.act !== 'sit' && k >= 1) { a.act = 'idle'; k = 0; }
      const dancing = a.dance && a.act === 'idle' && a.gone === undefined;
      if (a.gone === undefined && !a.jump) { const [ca, cb] = LAYER[KIND[a.row]], rw = CAST[a.id].wide * s * 0.46, ry = 7 * s + 3; p.e(a.x, a.y + 4, rw, ry, cb, 2.4); p.e(a.x, a.y, rw, ry, ca, 2.4); if (a.row < 3) { c.strokeStyle = '#fffdf4'; c.lineWidth = 1.8; c.setLineDash([5, 5]); c.beginPath(); c.ellipse(a.x, a.y, rw * 0.8, ry * 0.7, 0, 0, TAU); c.stroke(); c.setLineDash([]); } }
      c.globalAlpha = 0.22 * (1 - lift / 300); p.e(a.x, a.y + 1, CAST[a.id].wide * s * 0.42 * (1 - lift / 260), 5.5 * s + 1, '#1d1030'); c.globalAlpha = 1;
      p.at(a.x, a.y - lift, 0, s * a.size, s * a.size, () => { p.w = 2.8; CAST[a.id].draw(p, { t, act: dancing ? 'glad' : a.act, k: dancing ? 0.5 : k, seed: a.seed, calm: this.calm }); }); p.w = 3;
      if (a.gone !== undefined) p.at(a.x + (a.tx > a.x ? -1 : 1) * CAST[a.id].wide * s * 0.34, a.y - lift - 6, 0, s * 1.2, s * 1.2, () => { p.s('M-13 -12H13V10H-13Z', '#b9683f'); p.l('M-5 -12v-6h10v6', 2.6); p.s('M-13 -3H13V1H-13Z', '#e9a24b', 1.6); });
      if (a.pick) { const b = this.calm ? 0 : Math.sin(this.now * 7) * 4; p.at(a.x, a.y - CAST[a.id].h * s - 14 + b, 0, 1, 1, () => p.s('M0 9L-10 -5H-4V-16H4V-5H10Z', '#ffd24a', 2.6)); }
    }
    if (!down) lights(); this.sky2(); this.actors = this.actors.filter((a) => a.gone === undefined || this.now - a.gone < 1.5);
    for (const a of this.actors) if (a.gone === undefined) this.badge(a); for (const row of this.shut) this.hanger(row, t);
    for (const f of this.fx) if (f.front) f.draw(p, (this.now - f.t0) / f.dur, this.now);
    if (!this.calm) this.world.front(p, L, t, this.specks);
    c.setTransform(d, 0, 0, d, 0, 0); if (this.wipe) this.iris();
  }
  /** a rope across the row */
  private rope(row: number) {
    const L = this.land, r = L.rows[row], p = this.p, c = p.c; if (!r) return; const h = r.y1 - r.y0, y = r.y0 + h * 0.4, x0 = L.x0 + 4, x1 = L.x0 + L.w - 4, mx = (x0 + x1) / 2; c.fillStyle = 'rgba(38,14,52,.34)'; c.fillRect(0, r.y0 + 2, L.W, h - 14);
    for (const [w, col] of [[9, INK], [4.6, '#e2445c']] as const) { c.beginPath(); c.moveTo(x0, y - 12); c.quadraticCurveTo(mx, y + 24, x1, y - 12); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  }
  /** the sign hangs in the corner, in front of everybody */
  private hanger(row: number, t: number) {
    const L = this.land, r = L.rows[row], p = this.p, c = p.c; if (!r) return; const sw = Math.sin(t * 1.7) * 0.05;
    c.font = '700 16px Fredoka, system-ui, sans-serif'; const w = c.measureText(this.sign).width / 2 + 26; p.at(L.x0 + L.w - w - 12, r.y0 + 2, sw, 1, 1, () => { p.l(`M${-w * 0.6} 2v12M${w * 0.6} 2v12`, 2.4); c.beginPath(); c.roundRect(-w, 13, w * 2, 30, 9); c.fillStyle = '#fff5dc'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke(); for (const s of [-1, 1]) p.at(s * (w - 13), 28 + Math.sin(t * 5 + s) * 1.5, 0, 0.66, 0.66, () => THING.heart(p, 0)); c.fillStyle = '#c2374e'; c.textAlign = 'center'; c.fillText(this.sign, 0, 33.5); });
  }
  private badge(a: Actor) {
    const p = this.p, c = p.c, s = this.sc(a), b = this.now - a.bump, z = (1 + (b < 0.5 ? Math.sin((b / 0.5) * Math.PI) * 0.5 : 0)) * lerp(1.2, 1.55, this.fitK), x = a.x + CAST[a.id].wide * s * 0.4, y = a.y - 3;
    if (a.ward) { const h = CAST[a.id].h * s, w = CAST[a.id].wide * s * 0.56, q = this.calm ? 0.5 : 0.5 + Math.sin(this.now * 3 + a.seed) * 0.2; p.neon(() => c.ellipse(a.x, a.y - h * 0.5, w, h * 0.6, 0, 0, TAU), '#b18cff', 2.2, q); p.at(a.x - CAST[a.id].wide * s * 0.4, y, 0, z * 0.95, z * 0.95, () => { p.s('M-10 -11Q0 -15 10 -11V2Q8 11 0 15Q-8 11 -10 2Z', '#cdbcf7', 2.4); p.at(0, 0, 0, 0.62, 0.62, () => p.s('M0 -10l3 7l7 1l-5 5l1 7l-6 -4l-6 4l1 -7l-5 -5l7 -1Z', '#8a5cf0', 2)); }); }
    p.at(x, y, 0, z, z, () => { p.s('M-11 -10H11V3Q9 10 0 13Q-9 10 -11 3Z', a.power > a.base ? '#4fc07a' : a.power < a.base ? '#ee5a6d' : '#fffdf4', 2.4); c.font = '700 15px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = a.power === a.base ? INK : '#fff'; c.fillText(String(a.power), 0, 6); if (a.mute) p.at(-15, -12, 0, 0.8, 0.8, () => { p.l('M-4 -2v-5q0 -5 4 -5t4 5v5', 3); p.s('M-7 -3H7V8H-7Z', '#ffd24a', 2); }); });
  }
  /** what every row adds up to, from the top of the map to the bottom */
  sums(): number[] { return this.land.rows.map((_, i) => this.actors.reduce((q, a) => q + (a.row === i && a.gone === undefined ? a.power : 0), 0)); }
  private iris() {
    const w = this.wipe!, c = this.p.c, L = this.land, k = (this.now - w.t0) / 1.1, R = Math.hypot(L.VW, L.VH); if (k >= 0.5 && !w.done) { w.done = true; this.world = w.to; this.paint(); }
    if (k >= 1) { this.wipe = undefined; return; }
    const r = k < 0.5 ? R * (1 - ease(k * 2)) : R * ease(k * 2 - 1); c.save(); c.beginPath(); c.rect(-20, -20, L.VW + 40, L.VH + 40); c.arc(w.x, w.y, Math.max(0.1, r), 0, TAU, true); c.fillStyle = INK; c.fill(); c.restore();
  }
}
export type Thing = 'heart' | 'star' | 'coin' | 'note' | 'bolt' | 'flame' | 'drop' | 'crumb' | 'letter' | 'wool' | 'leaf' | 'shadow' | 'doner';
const THING: Record<Thing, (p: Pen, i: number) => void> = {
  heart: (p) => p.s('M0 8C-16 -2 -9 -12 0 -5C9 -12 16 -2 0 8Z', '#ff6f91', 2), star: (p) => p.s('M0 -10l3 7l7 1l-5 5l1 7l-6 -4l-6 4l1 -7l-5 -5l7 -1Z', '#ffd24a', 2),
  coin: (p) => { p.e(0, 0, 8, 8, '#f5bf4f', 2.2); p.l('M0 -3V3', 2); }, note: (p) => { p.e(-2, 6, 5, 4, INK); p.l('M2 6V-10Q10 -8 10 0', 2.8); }, bolt: (p) => p.s('M3 -13L-8 2H-1L-4 13L8 -3H1Z', '#8dff9f', 2),
  flame: (p, i) => p.s('M0 -12Q11 -1 5 8Q0 13 -5 8Q-11 0 0 -12Z', i % 2 ? '#ff7a45' : '#ffb02e', 2), drop: (p) => p.s('M0 -9Q8 2 0 7Q-8 2 0 -9Z', '#8fd8ff', 2), crumb: (p, i) => p.e(0, 0, 4 + (i % 3) * 1.5, 4, '#d9a566', 2),
  letter: (p) => { p.s('M-12 -8H12V8H-12Z', '#fff5dc', 2.2); p.l('M-12 -8L0 2L12 -8', 2); }, wool: (p) => { p.e(0, 0, 8, 8, '#ff8a5c', 2.2); p.l('M-6 -2q6 -4 12 1M-6 3q6 -3 12 1', 1.6); }, leaf: (p) => p.s('M-8 0Q0 -9 9 0Q0 8 -8 0Z', '#79c267', 2), doner: (p) => doner(p, 0.42), shadow: (p) => p.s('M-7 8Q-7 -6 0 -8Q7 -6 7 8Z', '#4a3a66', 2),
};
/** what sort of row it is */
export function icon(p: Pen, k: string) {
  if (k === 'mud') { p.s('M-12 6Q-16 -2 -6 -2Q-4 -12 0 -12T6 -2Q16 -2 12 6Q0 12 -12 6Z', '#a06a58', 2.2); }
  else if (k === 'tower') p.s('M-9 11V-4H-12V-12H-6V-8H-3V-12H3V-8H6V-12H12V-4H9V11Z', '#b9a6ee', 2.2);
  else p.s('M-12 8L-13 -7L-5 -1L0 -11L5 -1L13 -7L12 8Z', '#f7c74f', 2.2);
}
