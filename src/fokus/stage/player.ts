import { memoryGrade, soundWord, type FlashEngine } from './flash';
import type { Shot } from './shots';

export type Format = 'comic' | 'slides' | 'film';
const STYLE = { comic: 'comic', slides: 'slide', film: 'film' } as const;

/** somebody has blown the candles out */
const night = (g: CanvasRenderingContext2D, W: number, H: number, k: number) => { g.fillStyle = `rgba(8,6,16,${0.8 * k})`; g.fillRect(0, 0, W, H); };
/** The way that sad films look. The page's own warm light goes on top of it. */
function colourless(g: CanvasRenderingContext2D, W: number, H: number) {
  g.save();
  g.globalCompositeOperation = 'saturation';
  g.fillStyle = '#808080';
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'overlay';
  g.fillStyle = 'rgba(120,120,120,.35)';
  g.fillRect(0, 0, W, H);
  g.restore();
}

/** One finished picture, straight onto a canvas. */
export function paintStill(e: FlashEngine, c: HTMLCanvasElement, shot: Shot, format: Format, w: number, h: number, ratio = 1, grey = false, over?: Shot) {
  const W = Math.round(w * ratio);
  const H = Math.round(h * ratio);
  if (c.width !== W) c.width = W;
  if (c.height !== H) c.height = H;
  const g = c.getContext('2d');
  if (!g) return;
  e.size(W, H);
  e.load(shot);
  if (over) e.load(over, true); // the same spot, with something else in it
  e.still();
  g.drawImage(e.canvas, 0, 0, W, H);
  if (e.dark) night(g, W, H, e.dark);
  if (grey) colourless(g, W, H);
  if (!shot.now) memoryGrade(g, 0, 0, W, H, STYLE[format]);
  if (shot.sfx) soundWord(g, shot.sfx, W * 0.68, H * 0.2, Math.min(W * 0.13, (W * 0.95) / Math.max(4, shot.sfx.length)), -0.1);
}

/** A few seconds of moving memory per shot, with a blink of white in between. */
export class Film {
  index = -1;
  private raf = 0;
  private last = 0;
  private t = 0;
  private total = 0;
  paused = false;
  constructor(
    private e: FlashEngine,
    private c: HTMLCanvasElement,
    private shots: Shot[],
    private o: {
      width: number; height: number; ratio?: number; onShot?: (i: number) => void; onEnd?: () => void;
      /** stay on the last picture and keep it breathing */
      hold?: boolean;
      /** no projector look */
      clean?: boolean;
      /** no colours */
      grey?: boolean;
      /** the picture stays (and stays alive) for as long as this says so */
      wait?: (i: number) => boolean;
      /** it has shown everything, and it's waiting */
      onWait?: (i: number) => void;
    },
  ) {}
  /** seconds into the picture it is on */
  get time() {
    return this.t;
  }
  private ended = false;
  private waited = -1;
  private secs(s: Shot) {
    if (s.secs) return s.secs;
    if (s.cam === 'eyes') return 7;
    return Math.min(9.5, Math.max(3, 1.5 + s.cap.split(/\s+/).length * 0.3));
  }
  start(i = 0) {
    this.stop();
    this.paused = false;
    this.ended = false;
    this.go(i);
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  go(i: number) {
    this.index = i;
    this.t = 0;
    this.waited = -1;
    const r = this.o.ratio ?? 1;
    this.c.width = Math.round(this.o.width * r);
    this.c.height = Math.round(this.o.height * r);
    this.e.size(this.c.width, this.c.height);
    this.e.load(this.shots[i]);
    this.o.onShot?.(i);
  }
  private tick = (now: number) => {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
    this.last = now;
    if (!this.paused) {
      this.t += dt;
      this.total += dt;
      const s = this.shots[this.index];
      const len = this.secs(s);
      if (this.t >= len && this.o.wait?.(this.index)) {
        if (this.waited !== this.index) {
          this.waited = this.index;
          this.o.onWait?.(this.index);
        }
      } else if (this.t >= len) {
        if (this.index + 1 >= this.shots.length) {
          if (!this.ended) {
            this.ended = true;
            this.o.onEnd?.();
          }
          if (!this.o.hold) {
            this.raf = 0;
            return;
          }
        } else this.go(this.index + 1);
      }
      this.draw(Math.min(1, this.t / this.secs(this.shots[this.index])), dt);
    }
    this.raf = requestAnimationFrame(this.tick);
  };
  private draw(k: number, dt: number) {
    const g = this.c.getContext('2d');
    if (!g) return;
    const { width: W, height: H } = this.c;
    const v = this.shots[this.index].speed ?? 1;
    this.e.step(dt * v, 0.6 + this.t * v, k);
    g.drawImage(this.e.canvas, 0, 0, W, H);
    if (this.o.clean || this.shots[this.index].now) return this.sound(g, W, H);
    if (this.e.dark) night(g, W, H, this.e.dark);
    if (this.o.grey) colourless(g, W, H);
    memoryGrade(g, 0, 0, W, H, 'film', Math.sin(this.total * 23));
    // dust and a scratch
    g.fillStyle = 'rgba(255,244,220,.5)';
    for (let i = 0; i < 3; i++) if (Math.sin(this.total * 17 + i * 40) > 0.86) g.fillRect(((Math.sin(this.total * 91 + i) + 1) / 2) * W, ((Math.cos(this.total * 57 + i * 3) + 1) / 2) * H, 2, 2 + i * 3);
    this.sound(g, W, H);
    const flash = this.t < 0.28 ? 1 - this.t / 0.28 : 0;
    if (flash) {
      g.fillStyle = `rgba(255,240,214,${flash * 0.95})`;
      g.fillRect(0, 0, W, H);
    }
  }
  private sound(g: CanvasRenderingContext2D, W: number, H: number) {
    const s = this.shots[this.index];
    if (s.sfx && this.t > 0.35 && this.t < 1.7) {
      const pop = Math.min(1, (this.t - 0.35) / 0.12);
      soundWord(g, s.sfx, W * 0.68, H * 0.24, Math.min(W * 0.12, (W * 0.9) / Math.max(4, s.sfx.length)) * (1.35 - 0.35 * pop), -0.1);
    }
  }
}
