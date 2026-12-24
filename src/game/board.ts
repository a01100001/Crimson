// Draws a round and takes the fingers' orders. The rules have already decided
// what happens (engine.ts); this plays it back, fast.
import { BAT, CRATE, EMPTY, INK, KEG, LANCE_H, LANCE_V, RELIC, SUN, VOID, type Fx, type Game, type Goals, type Snap, type Step } from './engine';
import { LOOKS, Sprites, type Look } from './art';
import { choose } from './players';
import { noise } from './sfx';
import { haptic } from '@/lib/fx';
import type { ThemeId } from '@/lib/types';

interface Tile { id: number; kind: number; x: number; y: number; s: number; sx: number; sy: number; a: number; rot: number; lock: number; hp: number; v: number; top?: boolean }
interface Bit { x: number; y: number; vx: number; vy: number; r: number; g: number; t0: number; life: number; col: string; shape: 0 | 1 | 2; spin: number }
interface Beam { t0: number; dur: number; draw: (c: CanvasRenderingContext2D, p: number, px: number) => void }
interface Tween { t0: number; dur: number; run: (p: number) => void; done?: () => void }
export type Shout = 'chain3' | 'chain4' | 'chain5' | 'big' | 'shuffle';
export interface BoardEvents {
  goals(g: Goals): void;
  moved(): void;
  idle(): void;
  shout(s: Shout): void;
  relic(): void;
}
const out = (p: number) => 1 - (1 - p) ** 3;
const back = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
const FALL = (tick: number) => 88 * tick ** 0.74;

export class Board {
  busy = false;
  locked = false; // nothing may be touched: before the start, after the end, under a sheet
  cell = 48;
  private c: CanvasRenderingContext2D | null;
  private sprites!: Sprites;
  private look: Look;
  private dpr = 1;
  private pad = 6;
  private tiles = new Map<number, Tile>();
  private web: number[] = [];
  private tweens = new Set<Tween>();
  private bits: Bit[] = [];
  private beams: Beam[] = [];
  private shake = 0;
  private tray = '#0003';
  private raf = 0;
  private last = 0;
  private gone = false;
  private from = -1; // chosen tile
  private cursor = -1; // for the keyboard
  private drag: { i: number; x: number; y: number; id: number } | null = null;
  private wish: [number, number] | null = null;
  private quiet = 0;
  private hint: { a: number; b: number; t0: number } | null = null;

  constructor(private el: HTMLCanvasElement, private game: Game, theme: ThemeId, private reduced: boolean, private on: BoardEvents) {
    let c: CanvasRenderingContext2D | null = null;
    try { c = el.getContext('2d'); } catch { /* no pictures here; the rules still work */ }
    this.c = c;
    this.look = LOOKS[theme];
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.moveTo);
    el.addEventListener('pointerup', this.up);
    el.addEventListener('pointercancel', this.cancel);
    el.addEventListener('keydown', this.key);
    this.sync(game.snap());
    this.quiet = performance.now();
    this.loop(performance.now());
  }
  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.el.removeEventListener('pointerdown', this.down);
    this.el.removeEventListener('pointermove', this.moveTo);
    this.el.removeEventListener('pointerup', this.up);
    this.el.removeEventListener('pointercancel', this.cancel);
    this.el.removeEventListener('keydown', this.key);
  }
  theme(t: ThemeId) {
    this.look = LOOKS[t];
    if (this.sprites) this.sprites = new Sprites(this.look, this.sprites.px);
    this.tray = getComputedStyle(this.el).color;
  }
  size(w: number, h: number) {
    const g = this.game;
    this.cell = Math.max(26, Math.min(58, Math.floor(Math.min((w - this.pad * 2) / g.w, (h - this.pad * 2) / g.h))));
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const W = this.cell * g.w + this.pad * 2, H = this.cell * g.h + this.pad * 2;
    this.el.style.width = `${W}px`;
    this.el.style.height = `${H}px`;
    this.el.width = Math.round(W * this.dpr);
    this.el.height = Math.round(H * this.dpr);
    this.sprites = new Sprites(this.look, Math.round(this.cell * this.dpr));
    this.tray = getComputedStyle(this.el).color;
  }
  /** where a cell is on the page, for whoever wants to point at it */
  spot(i: number) {
    const r = this.el.getBoundingClientRect();
    return { x: r.left + this.pad + (this.X(i) + 0.5) * this.cell, y: r.top + this.pad + (this.Y(i) + 0.5) * this.cell };
  }
  private X = (i: number) => i % this.game.w;
  private Y = (i: number) => (i / this.game.w) | 0;

  private sync(s: Snap) {
    const seen = new Set<number>();
    for (let i = 0; i < s.kind.length; i++) {
      if (s.kind[i] === VOID || s.kind[i] === EMPTY) continue;
      seen.add(s.id[i]);
      const t = this.tiles.get(s.id[i]);
      if (t) { t.x = this.X(i); t.y = this.Y(i); t.kind = s.kind[i]; t.lock = s.lock[i]; t.hp = s.hp[i]; t.s = 1; t.a = 1; t.sx = t.sy = 1; t.rot = 0; t.top = false; }
      else this.tiles.set(s.id[i], { id: s.id[i], kind: s.kind[i], x: this.X(i), y: this.Y(i), s: 1, sx: 1, sy: 1, a: 1, rot: 0, lock: s.lock[i], hp: s.hp[i], v: s.id[i] });
    }
    for (const id of this.tiles.keys()) if (!seen.has(id)) this.tiles.delete(id);
    this.web = [...s.web];
  }

  // ---- playing a move back
  private tween(dur: number, run: (p: number) => void, delay = 0): Promise<void> {
    if (dur <= 0) { run(1); return Promise.resolve(); }
    return new Promise((ok) => { this.tweens.add({ t0: performance.now() + delay, dur, run, done: ok }); });
  }
  private wait = (ms: number) => this.tween(ms, () => undefined);

  async play(a: number, b: number): Promise<void> {
    const g = this.game;
    g.steps = [];
    const ok = g.play(a, b);
    this.from = -1;
    this.hint = null;
    const steps = g.steps;
    this.busy = true;
    if (ok) this.on.moved();
    await this.run(steps);
    this.busy = false;
    this.quiet = performance.now();
    if (this.gone) return;
    if (ok) this.on.idle();
    const w = this.wish;
    this.wish = null;
    if (w && !this.locked && !this.busy && (g.legal(w[0], w[1]))) void this.play(w[0], w[1]);
  }
  /** leftover moves go off one after another */
  async fireworks(n: number): Promise<void> {
    this.game.steps = [];
    this.game.bonus(n);
    this.busy = true;
    await this.run(this.game.steps);
    this.busy = false;
  }
  private async run(steps: Step[]) {
    for (const s of steps) {
      if (this.gone) return;
      if (s.t === 'swap') await this.swap(s);
      else if (s.t === 'clear') await this.clear(s);
      else if (s.t === 'fall') await this.fall(s);
      else if (s.t === 'relic') await this.relic(s);
      else if (s.t === 'ink') await this.ink(s);
      else if (s.t === 'shuffle') await this.shuffle(s);
      else await this.bonus(s);
      if (this.gone) return;
      this.sync(s.snap);
      if ('goals' in s) this.on.goals(s.goals);
    }
  }
  private at(i: number): Tile | undefined {
    for (const t of this.tiles.values()) if (Math.round(t.x) === this.X(i) && Math.round(t.y) === this.Y(i)) return t;
    return undefined;
  }
  private async swap(s: Step & { t: 'swap' }) {
    const A = this.at(s.a), B = this.at(s.b);
    if (!A || !B) return;
    const [ax, ay, bx, by] = [A.x, A.y, B.x, B.y];
    noise('swap');
    const go = (p: number) => { A.x = ax + (bx - ax) * p; A.y = ay + (by - ay) * p; B.x = bx + (ax - bx) * p; B.y = by + (ay - by) * p; };
    A.top = true;
    await this.tween(this.reduced ? 90 : 120, (p) => go(out(p)));
    if (s.back) {
      noise('no');
      haptic('soft');
      await this.tween(140, (p) => go(1 - out(p)));
    }
  }
  private async clear(s: Step & { t: 'clear' }) {
    const jobs: Promise<void>[] = [];
    const quick = this.reduced;
    // things that turned into something else under the sun
    if (s.turned.length) {
      for (const g of s.gone) if (s.turned.includes(g.at)) { const t = this.tiles.get(g.id); if (t) { t.kind = g.kind; void this.tween(160, (p) => { t.s = 1 + 0.25 * Math.sin(p * 3.14); }); } }
      noise('sun');
      await this.wait(quick ? 60 : 300);
    }
    const starts = this.effects(s.fx);
    if (!s.fx.length || s.gone.some((g) => g.fx < 0 && g.kind <= 6)) noise('match', s.chain - 1 + (s.gone.length > 5 ? 1 : 0));
    if (s.fx.length || s.gone.length > 5) haptic('pop'); else haptic('soft');
    const into = new Map<number, number>();
    for (const m of s.made) for (const f of m.from) into.set(f, m.at);
    let heard = false;
    for (const g of s.gone) {
      const t = this.tiles.get(g.id);
      if (!t) continue;
      const delay = this.delay(g.at, s.fx, starts, g.fx);
      if (g.kind === CRATE && !heard) { heard = true; setTimeout(() => noise('crate'), delay); }
      const to = g.fx < 0 ? into.get(g.at) : undefined;
      if (to !== undefined && !quick) {
        const [x, y] = [t.x, t.y];
        jobs.push(this.tween(130, (p) => { t.x = x + (this.X(to) - x) * p; t.y = y + (this.Y(to) - y) * p; t.a = 1 - p * 0.5; t.s = 1 - p * 0.3; }));
      } else jobs.push(this.tween(quick ? 110 : 150, (p) => { t.s = p < 0.3 ? 1 + p * 0.6 : 1.18 * (1 - (p - 0.3) / 0.7); t.a = 1 - p * p; }, delay));
      if (to === undefined) this.burst(g.at, g.kind, delay);
    }
    for (const i of s.crates) { const t = this.at(i); if (t && !s.gone.some((g) => g.at === i)) { const d = this.delay(i, s.fx, starts, -2); if (!heard) { heard = true; setTimeout(() => noise('crate'), d); } jobs.push(this.tween(160, (p) => { t.rot = Math.sin(p * 18) * 0.08 * (1 - p); if (p > 0.2) t.hp = 1; }, d)); } }
    for (const i of s.locks) { const t = this.at(i); if (t) { const d = this.delay(i, s.fx, starts, -2); jobs.push(this.tween(120, (p) => { if (p > 0.1) t.lock = 0; t.s = 1 + 0.16 * Math.sin(p * 3.14); }, d)); this.burst(i, -2, d); } }
    if (s.locks.length) noise('chain');
    for (const i of s.webs) { const d = this.delay(i, s.fx, starts, -2); jobs.push(this.tween(120, (p) => { if (p > 0.5) this.web[i] = s.snap.web[i]; }, d)); if (!quick) this.burst(i, -3, d); }
    if (s.chain >= 3) this.on.shout(s.chain >= 5 ? 'chain5' : s.chain === 4 ? 'chain4' : 'chain3');
    else if (s.gone.length >= 18) this.on.shout('big');
    await Promise.all(jobs);
    for (const g of s.gone) this.tiles.delete(g.id);
    if (s.made.length) {
      noise('made');
      for (const m of s.made) {
        const t: Tile = { id: m.id, kind: m.kind, x: this.X(m.at), y: this.Y(m.at), s: 0.2, sx: 1, sy: 1, a: 1, rot: 0, lock: 0, hp: 0, v: m.id, top: true };
        this.tiles.set(m.id, t);
        this.burst(m.at, -4, 0);
        void this.tween(quick ? 80 : 220, (p) => { t.s = quick ? p : back(p); });
      }
      await this.wait(quick ? 40 : 70);
    }
  }
  private delay(at: number, fx: Fx[], starts: number[], n: number): number {
    if (this.reduced || !fx.length || n === -1) return 0;
    const one = (f: Fx, t0: number): number => {
      const dx = Math.abs(this.X(at) - this.X(f.at)), dy = Math.abs(this.Y(at) - this.Y(f.at));
      if (f.k === 'row') return dy <= f.wide ? t0 + dx * 26 : 1e4;
      if (f.k === 'col') return dx <= f.wide ? t0 + dy * 26 : 1e4;
      if (f.k === 'keg') return Math.max(dx, dy) <= f.r ? t0 + Math.hypot(dx, dy) * 26 : 1e4;
      if (f.k === 'bat') return at === f.to ? t0 + 330 : 1e4;
      if (f.k === 'sun') { const k = f.cells.indexOf(at); return k >= 0 ? t0 + 140 + k * 22 : 1e4; }
      return t0 + Math.hypot(dx, dy) * 34;
    };
    if (n >= 0) { const d = one(fx[n], starts[n]); return d < 1e4 ? d : starts[n]; }
    const d = Math.min(...fx.map((f, i) => one(f, starts[i])));
    return d < 1e4 ? d : 0;
  }
  /** draws lances, kegs, bats; returns when each of them starts */
  private effects(fx: Fx[]): number[] {
    const starts: number[] = [];
    fx.forEach((f, i) => {
      // one that was set off by another waits until it has been reached
      let t0 = 0;
      for (let j = 0; j < i; j++) { const d = this.delay(f.at, [fx[j]], [starts[j]], -2); if (d > 0) t0 = Math.max(t0, d); }
      starts.push(t0);
      const x = this.X(f.at) + 0.5, y = this.Y(f.at) + 0.5, g = this.game;
      const say = (n: 'lance' | 'keg' | 'bat' | 'sun') => setTimeout(() => !this.gone && noise(n), t0);
      if (f.k === 'row' || f.k === 'col') {
        say('lance');
        if (this.reduced) return;
        const across = f.k === 'row';
        const long = across ? g.w : g.h;
        this.beam(t0, 90 + long * 30, (c, p, px) => {
          c.save(); c.translate(x * px, y * px); if (!across) c.rotate(Math.PI / 2);
          const reach = out(p) * long * px, w = (f.wide * 2 + 0.5) * px * (1 - p * 0.8);
          const gr = c.createLinearGradient(-reach, 0, reach, 0);
          gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, this.look.gold[2] + '00'); gr.addColorStop(1, '#ffffff');
          c.globalAlpha = 1 - p * p; c.fillStyle = gr; c.fillRect(-reach, -w / 2, reach * 2, w);
          for (const d of [-1, 1]) for (let r = -f.wide; r <= f.wide; r++) { c.save(); c.translate(d * reach, r * px); c.scale(-d, 1); c.globalAlpha = 1 - p ** 4; const s = this.sprites.get(LANCE_H); c.drawImage(s, -px / 2, -px / 2, px, px); c.restore(); }
          c.restore();
        });
      } else if (f.k === 'keg') {
        say('keg');
        if (this.reduced) return;
        void this.wait(t0).then(() => { this.shake = Math.max(this.shake, 3 + f.r * 2.4); haptic('pop'); });
        this.beam(t0, 260 + f.r * 50, (c, p, px) => {
          const R = (f.r + 0.75) * px * out(p);
          c.save(); c.translate(x * px, y * px);
          c.globalAlpha = (1 - p) * 0.75; c.fillStyle = this.look.gold[2]; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
          c.globalAlpha = 1 - p; c.strokeStyle = this.look.tile[0][0]; c.lineWidth = px * 0.24 * (1 - p); c.beginPath(); c.arc(0, 0, R * 1.05, 0, 7); c.stroke();
          c.restore();
        });
      } else if (f.k === 'bat') {
        say('bat');
        if (this.reduced) return;
        const tx = this.X(f.to) + 0.5, ty = this.Y(f.to) + 0.5;
        const side = (i & 1 ? 1 : -1) * (1.1 + 0.3 * i);
        this.beam(t0, 330, (c, p, px) => {
          const e = p * p * (3 - 2 * p), mx = (x + tx) / 2 + side, my = Math.min(y, ty) - 1.3;
          const X = (1 - e) ** 2 * x + 2 * e * (1 - e) * mx + e * e * tx, Y = (1 - e) ** 2 * y + 2 * e * (1 - e) * my + e * e * ty;
          const z = 1.1 + 0.55 * Math.sin(p * 3.14);
          c.drawImage(this.sprites.get(BAT, p * 5), (X - z / 2) * px, (Y - z / 2) * px, z * px, z * px);
          if (f.carries) c.drawImage(this.sprites.get(f.carries), (X - 0.4) * px, (Y + 0.25) * px, px * 0.8, px * 0.8);
        });
      } else if (f.k === 'sun') {
        say('sun');
        if (this.reduced) return;
        this.beam(t0, 260 + f.cells.length * 22, (c, p, px) => {
          c.save(); c.lineCap = 'round'; c.strokeStyle = this.look.gold[2];
          f.cells.forEach((j, n) => {
            const q = Math.min(1, Math.max(0, (p * (260 + f.cells.length * 22) - n * 22) / 140));
            if (!q) return;
            c.globalAlpha = (1 - p) * 0.95; c.lineWidth = px * 0.09;
            c.beginPath(); c.moveTo(x * px, y * px); c.lineTo((x + (this.X(j) + 0.5 - x) * q) * px, (y + (this.Y(j) + 0.5 - y) * q) * px); c.stroke();
          });
          const z = 1.2 + 0.5 * Math.sin(p * 3.14);
          c.globalAlpha = 1 - p ** 3;
          c.drawImage(this.sprites.get(SUN, p * 2), (x - z / 2) * px, (y - z / 2) * px, z * px, z * px);
          c.restore();
        });
      } else {
        say('sun'); say('keg');
        if (this.reduced) return;
        this.shake = 9;
        this.beam(t0, 620, (c, p, px) => { c.save(); c.globalAlpha = (1 - p) * 0.9; c.fillStyle = this.look.gold[2]; c.beginPath(); c.arc(x * px, y * px, out(p) * 9 * px, 0, 7); c.fill(); c.restore(); });
      }
    });
    return starts;
  }
  private beam(delay: number, dur: number, draw: Beam['draw']) {
    this.beams.push({ t0: performance.now() + delay, dur, draw });
  }
  private async fall(s: Step & { t: 'fall' }) {
    let end = 0;
    const land: number[] = [];
    for (const p of s.paths) {
      let t = this.tiles.get(p.id);
      const first = p.to[0];
      const x0 = p.from < 0 ? this.X(first.at) : this.X(p.from), y0 = p.from < 0 ? this.Y(first.at) - 1 : this.Y(p.from);
      if (!t) { t = { id: p.id, kind: p.kind, x: x0, y: y0, s: 1, sx: 1, sy: 1, a: 0, rot: 0, lock: 0, hp: 0, v: p.id }; this.tiles.set(p.id, t); }
      const tile = t;
      const start = this.reduced ? 0 : FALL(first.tick), stop = this.reduced ? 110 : FALL(p.to[p.to.length - 1].tick + 1);
      end = Math.max(end, stop);
      const pts = [{ x: x0, y: y0, m: start }, ...p.to.map((q) => ({ x: this.X(q.at), y: this.Y(q.at), m: FALL(q.tick + 1) }))];
      const lastP = pts[pts.length - 1];
      void this.tween(stop - start, (q) => {
        if (this.reduced) { tile.x = lastP.x; tile.y = lastP.y; tile.a = q; return; }
        const m = start + q * (stop - start);
        let k = 1;
        while (k < pts.length - 1 && pts[k].m < m) k++;
        const a = pts[k - 1], b = pts[k], f = Math.min(1, Math.max(0, (m - a.m) / Math.max(1, b.m - a.m)));
        tile.x = a.x + (b.x - a.x) * f; tile.y = a.y + (b.y - a.y) * f;
        tile.a = p.from < 0 ? Math.min(1, (tile.y - y0) * 1.6) : 1;
        tile.sy = 1.05; tile.sx = 0.96;
      }, start).then(() => { if (!this.reduced && this.tiles.get(tile.id) === tile) void this.tween(130, (q) => { const e = Math.sin(q * 3.14) * (1 - q); tile.sy = 1 - 0.2 * e; tile.sx = 1 + 0.14 * e; }); });
      land.push(stop);
    }
    void this.wait(Math.min(...land)).then(() => noise('land'));
    await this.wait(end + (this.reduced ? 0 : 25));
  }
  private async relic(s: Step & { t: 'relic' }) {
    noise('relic');
    haptic('success');
    this.on.relic();
    await Promise.all(s.gone.map((g) => {
      const t = this.tiles.get(g.id);
      if (!t) return Promise.resolve();
      t.top = true;
      this.burst(g.at, -4, 0);
      const y = t.y;
      return this.tween(this.reduced ? 150 : 380, (p) => { t.s = 1 + 0.5 * Math.sin(p * 2.2); t.y = y - p * 0.5; t.a = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35; });
    }));
    for (const g of s.gone) this.tiles.delete(g.id);
  }
  private async ink(s: Step & { t: 'ink' }) {
    noise('ink');
    const old = this.at(s.to);
    const t: Tile = { id: s.snap.id[s.to], kind: INK, x: this.X(s.from), y: this.Y(s.from), s: 0.4, sx: 1, sy: 1, a: 1, rot: 0, lock: 0, hp: 0, v: 0, top: true };
    this.tiles.set(t.id, t);
    await this.tween(this.reduced ? 100 : 230, (p) => { const e = out(p); t.x = this.X(s.from) + (this.X(s.to) - this.X(s.from)) * e; t.y = this.Y(s.from) + (this.Y(s.to) - this.Y(s.from)) * e; t.s = 0.4 + 0.6 * back(p); if (old) old.a = 1 - p; });
    if (old) this.tiles.delete(old.id);
  }
  private async shuffle(s: Step & { t: 'shuffle' }) {
    this.on.shout('shuffle');
    noise('shuffle');
    await this.tween(180, (p) => { for (const t of this.tiles.values()) if (t.kind < CRATE && t.kind !== RELIC && t.kind !== INK && !t.lock) t.s = 1 - p; });
    this.sync(s.snap);
    await this.tween(260, (p) => { for (const t of this.tiles.values()) if (t.kind < CRATE && t.kind !== RELIC && t.kind !== INK && !t.lock) t.s = this.reduced ? p : back(p); });
  }
  private async bonus(s: Step & { t: 'bonus' }) {
    for (const i of s.cells) {
      if (this.gone) return;
      const t = this.at(i);
      if (!t) continue;
      t.kind = s.snap.kind[i];
      noise('step', s.cells.indexOf(i));
      this.burst(i, -4, 0);
      void this.tween(140, (p) => { t.s = 1 + 0.3 * Math.sin(p * 3.14); });
      await this.wait(this.reduced ? 30 : 75);
    }
    this.sync(s.snap);
    await this.wait(90);
  }
  /** kind > 0: that thing breaking; -2 links, -3 web, -4 sparks */
  private burst(i: number, kind: number, delay: number) {
    if (this.reduced || this.bits.length > 260) return;
    const t0 = performance.now() + delay, L = this.look;
    const col = kind === CRATE ? L.wood : kind === INK ? [L.ink, L.ink, L.tile[3][0]] : kind >= 1 && kind <= 6 ? L.tile[kind - 1] : kind === -2 ? L.iron : kind === -3 ? [L.web, L.web, L.webPlate] : L.gold;
    const n = kind === CRATE ? 9 : kind === -3 ? 5 : kind === -4 ? 8 : kind === 1 ? 8 : 6;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, v = 1.6 + Math.random() * (kind === CRATE ? 4.6 : 3.4);
      this.bits.push({ x: this.X(i) + 0.5, y: this.Y(i) + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === -3 ? 0 : 1.5), r: 0.05 + Math.random() * (kind === CRATE ? 0.11 : 0.075), g: kind === -4 ? 2 : 11, t0, life: 340 + Math.random() * 260, col: col[k % 3], shape: kind === CRATE || kind === -2 ? 1 : kind === -4 ? 2 : 0, spin: Math.random() * 9 });
    }
  }

  // ---- drawing
  private loop = (now: number) => {
    if (this.gone) return;
    this.raf = requestAnimationFrame(this.loop);
    for (const t of [...this.tweens]) {
      if (now < t.t0) continue;
      const p = Math.min(1, (now - t.t0) / t.dur);
      t.run(p);
      if (p >= 1) { this.tweens.delete(t); t.done?.(); }
    }
    const lively = this.tweens.size || this.bits.length || this.beams.length || this.shake > 0.1;
    if (!lively && now - this.last < (this.reduced ? 250 : 33)) return; // resting: half speed is plenty
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.busy && !this.locked && !this.hint && now - this.quiet > 6500 && !this.drag) {
      const m = choose(this.game, 'careful', Math.random);
      if (m) this.hint = { ...m, t0: now };
    }
    this.draw(now, dt);
  };
  private draw(now: number, dt: number) {
    const c = this.c;
    if (!c || !this.sprites) return;
    const g = this.game, px = this.cell, L = this.look;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.el.width, this.el.height);
    c.translate(this.pad, this.pad);
    if (this.shake > 0.1) { c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake); this.shake *= 0.86; }
    // the floor
    const r = L.finish === 'paper' ? px * 0.1 : px * 0.22;
    c.fillStyle = this.tray;
    c.beginPath();
    for (let i = 0; i < g.kind.length; i++) if (g.kind[i] !== VOID) c.roundRect(this.X(i) * px - 5, this.Y(i) * px - 5, px + 10, px + 10, r + 5);
    c.fill();
    for (let i = 0; i < g.kind.length; i++) {
      if (g.kind[i] === VOID) continue;
      const x = this.X(i) * px, y = this.Y(i) * px;
      c.fillStyle = this.web[i] ? L.webPlate : (this.X(i) + this.Y(i)) & 1 ? L.plate : L.plate2;
      c.beginPath(); c.roundRect(x + 1, y + 1, px - 2, px - 2, r); c.fill();
      if (this.web[i]) c.drawImage(this.sprites.web(this.web[i]), x, y, px, px);
    }
    const sorted = [...this.tiles.values()].sort((a, b) => Number(!!a.top) - Number(!!b.top));
    const sway = this.reduced ? 0 : now / 1000;
    const hinted = this.hint && !this.busy ? (this.reduced ? 0.5 : (Math.sin(((now - this.hint.t0) / 1000) * 5) + 1) / 2) : 0;
    for (const t of sorted) {
      if (t.a <= 0 || t.s <= 0) continue;
      let { s, rot } = t;
      let x = t.x, y = t.y;
      const special = t.kind >= LANCE_H && t.kind <= SUN;
      if (special && !this.busy) { s *= 1 + 0.035 * Math.sin(sway * 3 + t.v); if (t.kind === BAT) y += 0.03 * Math.sin(sway * 5 + t.v); }
      if (this.hint && hinted) {
        const here = Math.round(t.y) * g.w + Math.round(t.x);
        const { a, b } = this.hint;
        if (here === a || here === b) {
          s *= 1 + 0.09 * hinted;
          if (a !== b) { const o = here === a ? b : a; x += (this.X(o) - this.X(here)) * 0.12 * hinted; y += (this.Y(o) - this.Y(here)) * 0.12 * hinted; }
        }
      }
      if (this.from >= 0 && t.x === this.X(this.from) && t.y === this.Y(this.from)) { s *= 1.12; if (!this.reduced) rot += 0.06 * Math.sin(sway * 9); }
      const f = this.reduced ? 0.2 : t.kind === BAT ? sway * 1.6 + t.v * 0.37 : t.kind === INK ? sway * 0.35 + t.v * 0.13 : t.kind === SUN ? sway * 0.5 : t.kind === KEG ? sway * 1.3 + t.v : 0;
      c.save();
      c.globalAlpha = Math.min(1, t.a);
      c.translate((x + 0.5) * px, (y + 0.5 + (t.sy < 1 ? (1 - t.sy) / 2 : 0)) * px);
      if (rot) c.rotate(rot);
      c.scale(s * t.sx, s * t.sy);
      c.drawImage(this.sprites.get(t.kind, f, t.kind === CRATE ? Math.max(1, t.hp) : 1, t.kind === RELIC ? t.v : 0), -px / 2, -px / 2, px, px);
      if (t.lock) c.drawImage(this.sprites.lock(), -px / 2, -px / 2, px, px);
      c.restore();
    }
    for (const at of [this.from, document.activeElement === this.el ? this.cursor : -1]) if (at >= 0) {
      c.strokeStyle = at === this.from ? L.gold[0] : L.ink; c.lineWidth = 3;
      c.beginPath(); c.roundRect(this.X(at) * px + 2, this.Y(at) * px + 2, px - 4, px - 4, r); c.stroke();
    }
    this.beams = this.beams.filter((b) => now < b.t0 + b.dur);
    for (const b of this.beams) if (now >= b.t0) b.draw(c, (now - b.t0) / b.dur, px);
    this.bits = this.bits.filter((b) => now < b.t0 + b.life);
    for (const b of this.bits) {
      if (now < b.t0) continue;
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const p = (now - b.t0) / b.life, z = b.r * px * (1 - p * 0.5);
      c.globalAlpha = 1 - p * p; c.fillStyle = b.col;
      if (b.shape === 0) { c.beginPath(); c.arc(b.x * px, b.y * px, z, 0, 7); c.fill(); }
      else { c.save(); c.translate(b.x * px, b.y * px); c.rotate(b.spin + p * 6); if (b.shape === 1) c.fillRect(-z, -z / 2, z * 2, z); else { c.beginPath(); for (let k = 0; k < 8; k++) { const q = k & 1 ? z * 0.45 : z * 1.5; c.lineTo(Math.cos(k * 0.785) * q, Math.sin(k * 0.785) * q); } c.fill(); } c.restore(); }
    }
    c.globalAlpha = 1;
  }

  // ---- fingers and keys
  private cellAt(e: PointerEvent): number {
    const r = this.el.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left - this.pad) / this.cell), y = Math.floor((e.clientY - r.top - this.pad) / this.cell);
    if (x < 0 || y < 0 || x >= this.game.w || y >= this.game.h) return -1;
    const i = y * this.game.w + x;
    return this.game.kind[i] === VOID ? -1 : i;
  }
  private ask(a: number, b: number) {
    if (this.locked) return;
    if (this.busy) { this.wish = [a, b]; return; }
    void this.play(a, b);
  }
  private down = (e: PointerEvent) => {
    if (this.locked) return;
    const i = this.cellAt(e);
    if (i < 0) return;
    e.preventDefault();
    this.quiet = performance.now();
    this.hint = null;
    this.drag = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
    try { this.el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    if (!this.busy) noise('pick');
  };
  private moveTo = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < this.cell * 0.32) return;
    this.drag = null;
    this.from = -1;
    const x = this.X(d.i) + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0), y = this.Y(d.i) + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy));
    if (x < 0 || y < 0 || x >= this.game.w || y >= this.game.h) return;
    this.ask(d.i, y * this.game.w + x);
  };
  private up = (e: PointerEvent) => {
    const d = this.drag;
    this.drag = null;
    if (!d || d.id !== e.pointerId) return;
    this.tap(d.i);
  };
  private cancel = () => { this.drag = null; };
  private tap(i: number) {
    const g = this.game;
    if (this.from >= 0 && this.from !== i && Math.abs(this.X(i) - this.X(this.from)) + Math.abs(this.Y(i) - this.Y(this.from)) === 1) return this.ask(this.from, i);
    if (!this.busy && !g.loose(i)) { this.from = -1; return; }
    if (g.kind[i] >= LANCE_H && g.kind[i] <= SUN) return this.ask(i, i);
    if (this.busy) return;
    this.from = this.from === i ? -1 : i;
    haptic('soft');
  }
  private key = (e: KeyboardEvent) => {
    if (this.locked) return;
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const g = this.game;
    if (this.cursor < 0) this.cursor = g.kind.findIndex((k) => k !== VOID);
    const s = step[e.key];
    if (s) {
      e.preventDefault();
      const x = this.X(this.cursor) + s[0], y = this.Y(this.cursor) + s[1];
      if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
      const to = y * g.w + x;
      if (this.from >= 0) { const f = this.from; this.cursor = to; this.ask(f, to); } else this.cursor = to;
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.tap(this.cursor); }
    this.quiet = performance.now();
    this.hint = null;
  };
}
export { LANCE_H, LANCE_V };
