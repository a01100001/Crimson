'use client';
import type { Clip } from '@/fokus/stage/anim';
import type { FoodId, Spot } from '@/fokus/stage/den';
import type { PaperId } from '@/fokus/stage/papers';
import type { Thing } from '@/fokus/stage/poke';
import type { Trace } from '@/fokus/stage/traces';
import type { Cue } from '@/fokus/stage/rage';
import type { RageId } from '@/fokus/temper';
import type { ThemeId } from '@/lib/types';
import type { Body } from '@/fokus/growth';

/** the same wood as the rest of his furniture (den.ts) */
const WOOD: Record<ThemeId, string> = { ay: '#7d5744', ada: '#8a5f3c', seker: '#b0724a' };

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
  /** the shelf over the door: the records, which one is on, whether it turns, and whether an empty shelf hangs there */
  records(ids: string[], on: string | undefined, turning: boolean, empty: boolean): void;
  shelf(x: number, y: number): boolean;
  hit(x: number, y: number): 'head' | 'metal' | 'body' | null;
  spot(): Spot;
  /** one of his things, if she touched one; it wobbles */
  poke(x: number, y: number): Thing | null;
  /** something to read, if that is what she touched */
  paper(x: number, y: number): PaperId | null;
  /** he has had enough; the page draws whatever lands on the glass */
  rage(id: RageId, variant: number, cue: (c: Cue) => void): void;
  calm(): void;
  /** it goes dark in here, and a light comes in from the garden */
  invite(on: boolean, now?: boolean): void;
  /** what she hasn't touched yet, and would like to be */
  glow(list: Thing[]): void;
  /** what a story has left in his room */
  furnish(list: string[]): void;
  trace(x: number, y: number): Trace | null;
  /** the drawer opens an inch and shuts again */
  peep(): void;
  /** somebody goes past the window; `then` when they've gone */
  pass(then: () => void): void;
  /** he comes in and sits down next to her, with whatever he has brought; `here`: he has been sitting there all along */
  settle(on: boolean, clip: Clip, things?: string[], here?: boolean): void;
  pause(on: boolean): void;
  /** how he has grown, and what the rain and the comb have done to his coat */
  shape(b: Body, coat: { wet: number; frizz: number; shine: number }): void;
  /** a round in the square wheel, or a few deadlifts; then he comes back to the rug */
  train(kind: 'wheel' | 'lift', then?: () => void): void;
  /** she combs him; the mess goes as the comb does */
  comb(then?: () => void): void;
  /** back in from the rain: he shakes it off */
  shake(): void;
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
  const { RecordShelf } = await import('@/fokus/stage/records');
  const [{ Shape }, { Gym, LIFT_CYCLE, SHAKE_LENGTH }] = await Promise.all([import('@/fokus/stage/body'), import('@/fokus/stage/gym')]);
  const wobble = new Wobble();
  let shelf: InstanceType<typeof RecordShelf> | undefined;
  let songs: Parameters<Room['records']> | undefined;
  let tell: (c: Cue) => void = () => undefined;
  let rages: InstanceType<typeof import('@/fokus/stage/rage')['Rages']> | undefined;
  let gone = false;
  const st = new Stage({ canvas, model: buf, background: bg, reduced, shadows: true });
  let den = new Den(st, theme);
  const shape = new Shape(st);
  const gym = new Gym(st, WOOD[theme]);
  let looks: Parameters<Room['shape']> | undefined;
  let gymTimer = 0;
  const soon = (ms: number, fn: () => void) => { clearTimeout(gymTimer); gymTimer = window.setTimeout(() => { if (!gone) fn(); }, ms); };
  let worn: ThemeId = theme;
  let wool: string[] = [];
  const hang = (id: ThemeId) => {
    shelf?.dispose();
    st.scene.add((shelf = new RecordShelf(WOOD[id])).group);
    if (songs) shelf.set(...songs);
    else shelf.group.visible = false;
  };
  hang(theme);
  const { traceAt } = await import('@/fokus/stage/traces');
  let left: string[] = [];
  /** he isn't here; what he was going to do waits until he is */
  const absent = () => left.includes('away');
  let later: [Spot, Clip] | undefined;
  let lit: Thing[] = [];
  let calling = false;
  let sits: string[] | null = null;
  let moved = false; // she has seen him somewhere
  let laid = false; // the cushions are out
  /** wherever he was sent in between, they come out when he gets there */
  const lay = () => {
    if (!sits || laid) return;
    laid = true;
    den.settle(true, sits);
  };
  let plain = bg;
  const NIGHT = new THREE.Color('#0f0b18');
  const back = () => (st.scene.background as InstanceType<typeof THREE.Color>).set(plain).lerp(NIGHT, den.dusky);
  const spin = () => {
    if (!wool.length) return;
    den.setWool(wool);
    st.anim.kit.setWool(wool[wool.length - 1], wool[wool.length - 2] ?? wool[0]);
  };
  st.onFrame = (dt) => {
    den.update(dt);
    shelf?.update(dt, reduced);
    if (calling || den.dusky) back();
    const n = reduced ? null : den.restless();
    if (n) wobble.start(den.group, n);
    if (!reduced) wobble.update(dt);
    den.frame();
    rages?.frame(dt);
    shape.update(dt);
    gym.update(dt);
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
  const api: Room = {
    go(spot, clip, then) {
      if (absent()) { later = [spot, clip]; return then?.(); }
      moved = true;
      den.goTo(spot, () => {
        st.play(clip);
        if (spot === 'near' || spot === 'doze') lay();
        then?.();
        if (reduced) redraw();
      }, reduced);
      if (reduced) redraw();
    },
    play(clip) {
      if (absent()) return;
      st.play(clip);
      if (reduced) redraw();
    },
    feed(food) {
      if (absent()) return;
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
        hang(id);
        den.glow(lit);
        den.furnish(left);
        den.invite(calling, true);
        if (sits && laid) den.settle(true, sits, true);
      }
      plain = color;
      back();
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
    records(...a) {
      songs = a;
      shelf?.set(...a);
      if (reduced) shelf?.update(1, true);
      redraw();
    },
    shelf: (x, y) => !!shelf?.hit(ray(x, y)),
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
    invite(on, now) {
      calling = on;
      den.invite(on, now || reduced);
      back();
      if (reduced) { den.update(0.016); redraw(); }
    },
    glow(list) {
      lit = list;
      den.glow(list);
    },
    furnish(list) {
      const was = absent();
      if (!was && list.includes('away')) later = den.spot === 'out' ? ['rug', 'sit'] : [den.spot, st.anim.clip];
      left = list;
      den.furnish(list);
      if (was && !absent()) api.go(...(later ?? ['rug', 'sit']));
      if (reduced) { den.update(0.016, true); redraw(); }
    },
    trace: (x, y) => traceAt(ray(x, y), (t) => den.traces.has(t), (t) => den.traces.zones(t)),
    peep() {
      den.traces.peep();
      if (reduced) { den.update(0.016, true); redraw(); setTimeout(() => { if (gone) return; den.traces.update(3, true); redraw(); }, 1800); }
    },
    pass(then) {
      den.traces.pass(() => { if (gone) return; if (reduced) redraw(); then(); });
      if (reduced) { den.update(0.016, true); redraw(); }
    },
    settle(on, clip, things = [], here = false) {
      sits = on ? things : null;
      laid = here || reduced;
      if (!on) den.settle(false);
      else if (here || reduced) {
        den.settle(true, things, true);
        den.place(clip === 'sleep' ? 'doze' : 'near');
        st.anim.hold(clip, 1); // no falling asleep in front of her
        st.anim.base = clip;
      } else {
        // through the door, with his arms full, unless she can see him already
        if (!moved) den.place('door');
        den.goTo('near', () => {
          st.play(clip);
          lay();
        });
      }
      moved = true;
      if (reduced) redraw();
    },
    pause(on) {
      if (on) st.stop();
      else st.start();
    },
    shape(b, coat) {
      const first = !looks;
      looks = [b, coat];
      gym.strength = b.muscle;
      gym.wet = coat.wet;
      shape.set(b, coat, first || reduced);
      if (reduced) redraw();
    },
    train(kind, then) {
      if (reduced) return then?.();
      den.goTo('rug', () => {
        gym.mode = kind;
        soon(450, () => {
          st.play(kind === 'wheel' ? 'run' : 'lift');
          soon(kind === 'wheel' ? 9000 : LIFT_CYCLE * 2000 - 150, () => {
            gym.mode = 'none';
            st.play('idle');
            soon(600, () => {
              den.place('rug');
              then?.();
            });
          });
        });
      });
    },
    comb(then) {
      if (reduced) {
        if (looks) shape.brush(0, 1);
        redraw();
        return then?.();
      }
      den.goTo('rug', () => {
        gym.mode = 'comb';
        st.play('groom');
        const from = looks?.[0].mess ?? 0;
        let i = 0;
        const step = () => {
          i++;
          shape.brush(from * (1 - i / 40), i / 40);
          if (i < 40) soon(100, step);
          else {
            gym.mode = 'none';
            st.play('idle');
            then?.();
          }
        };
        soon(100, step);
      });
    },
    shake() {
      if (reduced) return;
      st.play('shakeoff');
      void SHAKE_LENGTH;
    },
    dispose() {
      gone = true;
      clearTimeout(gymTimer);
      gym.dispose();
      rages?.dispose();
      den.dispose();
      shelf?.dispose();
      st.dispose();
    },
  };
  return api;
}
