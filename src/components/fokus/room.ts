'use client';
import type { Clip } from '@/fokus/stage/anim';
import type { FoodId, Spot } from '@/fokus/stage/den';
import type { PaperId } from '@/fokus/stage/papers';
import type { Thing } from '@/fokus/stage/poke';
import type { Cue } from '@/fokus/stage/rage';
import type { RageId } from '@/fokus/temper';
import type { ThemeId } from '@/lib/types';

// The 3D side of his home, kept away from React: one object that owns the
// canvas and takes simple orders.
let model: Promise<ArrayBuffer> | undefined;
export const loadModel = () =>
  (model ??= fetch('/fokus/fokus.bin').then((r) => {
    if (!r.ok) throw new Error('err.generic');
    return r.arrayBuffer();
  }).catch((e) => {
    model = undefined;
    throw e;
  }));

export interface Room {
  go(spot: Spot, clip: Clip, then?: () => void): void;
  play(clip: Clip): void;
  feed(food: FoodId): void;
  look(theme: ThemeId, bg: string, hour: number, rain: boolean, trophies: string[]): void;
  /** the colours of the blanket he's knitting, the latest one last */
  wool(colors: string[]): void;
  hit(x: number, y: number): 'head' | 'metal' | 'body' | null;
  spot(): Spot;
  /** one of his things, if she touched one; it wobbles */
  poke(x: number, y: number): Thing | null;
  /** something to read, if that is what she touched */
  paper(x: number, y: number): PaperId | null;
  /** he has had enough; the page draws whatever lands on the glass */
  rage(id: RageId, variant: number, cue: (c: Cue) => void): void;
  calm(): void;
  pause(on: boolean): void;
  dispose(): void;
}

export function webgl(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export async function openRoom(canvas: HTMLCanvasElement, theme: ThemeId, bg: string, reduced: boolean): Promise<Room> {
  const [{ Stage }, { Den }, THREE, buf] = await Promise.all([import('@/fokus/stage/stage'), import('@/fokus/stage/den'), import('three'), loadModel()]);
  const { paperAt, thingAt, Wobble } = await import('@/fokus/stage/poke');
  const wobble = new Wobble();
  let tell: (c: Cue) => void = () => undefined;
  let rages: InstanceType<typeof import('@/fokus/stage/rage')['Rages']> | undefined;
  let gone = false;
  const st = new Stage({ canvas, model: buf, background: bg, reduced, shadows: true });
  let den = new Den(st, theme);
  let worn: ThemeId = theme;
  let wool: string[] = [];
  const spin = () => {
    if (!wool.length) return;
    den.setWool(wool);
    st.anim.kit.setWool(wool[wool.length - 1], wool[wool.length - 2] ?? wool[0]);
  };
  st.onFrame = (dt) => {
    den.update(dt);
    if (!reduced) wobble.update(dt);
    den.frame();
    rages?.frame(dt);
  };
  st.start();
  const ray = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    const c = new THREE.Raycaster();
    c.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), st.camera);
    return c.ray;
  };
  const redraw = () => {
    den.frame();
    st.draw();
  };
  return {
    go(spot, clip, then) {
      den.goTo(spot, () => {
        st.play(clip);
        then?.();
        if (reduced) redraw();
      }, reduced);
      if (reduced) redraw();
    },
    play(clip) {
      st.play(clip);
      if (reduced) redraw();
    },
    feed(food) {
      den.goTo('bowl', () => {
        den.setFood(food, true);
        st.play('eat');
        if (reduced) redraw();
      }, reduced);
    },
    look(id, color, hour, rain, trophies) {
      if (id !== worn) {
        const spot = den.spot;
        const clip = st.anim.clip;
        rages?.stop();
        wobble.stop();
        st.scene.remove(den.group);
        den.dispose();
        den = new Den(st, id);
        den.place(spot);
        st.play(clip);
        worn = id;
        spin();
      }
      (st.scene.background as InstanceType<typeof THREE.Color>).set(color);
      den.setHour(hour, rain);
      den.setTrophies(trophies);
      redraw();
    },
    wool(colors) {
      if (colors.join() === wool.join()) return;
      wool = colors;
      spin();
      redraw();
    },
    hit: (x, y) => (den.spot === 'out' ? null : st.hit(x, y)),
    spot: () => den.spot,
    poke(x, y) {
      const n = thingAt(ray(x, y));
      if (n && !reduced) wobble.start(den.group, n);
      return n;
    },
    paper: (x, y) => paperAt(ray(x, y), den.papers),
    rage(id, variant, cue) {
      tell = cue;
      void import('@/fokus/stage/rage').then(({ Rages }) => {
        if (gone) return;
        (rages ??= new Rages(st, () => den, reduced, (c) => tell(c))).start(id, variant);
      }).catch(() => cue('end'));
    },
    calm: () => rages?.stop(),
    pause(on) {
      if (on) st.stop();
      else st.start();
    },
    dispose() {
      gone = true;
      rages?.dispose();
      den.dispose();
      st.dispose();
    },
  };
}
