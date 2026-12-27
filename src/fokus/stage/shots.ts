// The little language his memories are written in. One line is one picture:
//
//   gate low | asd:guard | knight*3:run goose:idle@-3 | banner@3 | What he says. [CLANG!]
//
// set, camera (low/4 lasts four seconds, low/4*0.3 in slow motion, wide>fox goes from one to the other) | him (a armour, s sword, d shield, v visor down, u unwashed, c a cardigan, h his hat, b a bow tie, t his tail, w every whisker, o one eye open, z neither) : what he does | who else | things | words [sound]

// Somebody at 0,0,1>1.5,0.4,0 goes from here to there while it lasts, and %0.2>1 grows on the way.
// Words ~~ after ~~ again: dust that she wipes off, and what he says when it has come back.

import type { Clip } from './anim';
import type { Act } from './world';

export type Cam = 'wide' | 'mid' | 'fox' | 'foe' | 'low' | 'high' | 'over' | 'tilt' | 'eyes';
export interface Placed {
  x?: number;
  z?: number;
  y?: number;
  face?: 'l' | 'r' | 'f' | 'b';
  s?: number;
  /** where he ends up, and how big */
  to?: { x?: number; z?: number; y?: number; s?: number };
}
export interface Shot {
  set: string;
  cam: Cam;
  /** where the camera ends up */
  cam2?: Cam;
  fox: ({ armor: boolean; sword: boolean; shield: boolean; visor: boolean; dusty?: boolean; hat?: boolean; knit?: boolean; tie?: boolean; tail?: boolean; whole?: boolean; shut?: 0 | 1 | 2; clip: Clip } & Placed) | null;
  cast: ({ kind: string; n: number; act: Act } & Placed)[];
  props: ({ name: string } & Placed)[];
  cap: string;
  zoom?: string;
  /** how long it stays, in a film; anything under two is a quick one */
  secs?: number;
  /** 1 is life, less is a memory of it */
  speed?: number;
  sfx?: string;
  /** what he says once she has wiped the dust off it (slides) */
  wipe?: string;
  /** ... and once it has settled again */
  again?: string;
  /** what lies on top of it until then */
  under?: Shot;
  /** it waits here for her to press this */
  press?: string;
  /** what starts playing here */
  music?: 'cello' | 'chimes';
  /** it's happening in front of her, so it doesn't look like a memory */
  now?: boolean;
}
export const CAMS: Cam[] = ['wide', 'mid', 'fox', 'foe', 'low', 'high', 'over', 'tilt', 'eyes'];

function place(s: string): { head: string } & Placed {
  // name@x,z,y  then optional !face  %scale; the place and the scale can both have a >to
  const N = '(-?[\\d.]+)';
  const at = `${N}(?:,${N})?(?:,${N})?`;
  const m = s.match(new RegExp(`^([^@!%]+)(?:@${at}(?:>${at})?)?(?:!([lrfb]))?(?:%${N}(?:>${N})?)?$`));
  if (!m) throw new Error(`bad placement "${s}"`);
  const n = (v?: string) => (v === undefined ? undefined : Number(v));
  const out: { head: string } & Placed = { head: m[1], x: n(m[2]), z: n(m[3]), y: n(m[4]), face: m[8] as Placed['face'], s: n(m[9]) };
  if (m[5] !== undefined || m[10] !== undefined) out.to = { x: n(m[5]), z: n(m[6]), y: n(m[7]), s: n(m[10]) };
  return out;
}

export function parseShot(line: string): Shot {
  const [where, who, cast, props, ...rest] = line.split('|').map((x) => x.trim());
  const [set, lens = 'wide'] = where.split(/\s+/);
  const [cams, pace] = lens.split('/');
  const [cam, cam2] = cams.split('>');
  const [secs, speed] = (pace ?? '').split('*').map(Number);
  let fox: Shot['fox'] = null;
  if (who && who !== '-') {
    const p = place(who);
    const [flags, clip] = p.head.includes(':') ? p.head.split(':') : ['', p.head];
    const { head: _h, ...at } = p;
    void _h;
    fox = { armor: flags.includes('a'), sword: flags.includes('s'), shield: flags.includes('d'), visor: flags.includes('v'), dusty: flags.includes('u'), hat: flags.includes('h'), knit: flags.includes('c'), tie: flags.includes('b'), tail: flags.includes('t'), whole: flags.includes('w'), shut: flags.includes('z') ? 2 : flags.includes('o') ? 1 : 0, clip: clip as Clip, ...at };
  }
  const list = (s?: string) => (s && s !== '-' ? s.split(/\s+/) : []);
  const [words, wipe, again] = rest.join('|').split('~~').map((x) => x.trim());
  const sfx = words.match(/\[([^\]]+)\]\s*$/);
  return {
    set,
    cam: cam as Cam,
    ...(cam2 ? { cam2: cam2 as Cam } : {}),
    fox,
    cast: list(cast).map((c) => {
      const { head, ...at } = place(c);
      const [k, act = 'idle'] = head.split(':');
      const [kind, n = '1'] = k.split('*');
      return { kind, n: Number(n), act: act as Act, ...at };
    }),
    props: list(props).map((c) => {
      const { head, ...at } = place(c);
      return { name: head, ...at };
    }),
    cap: (sfx ? words.slice(0, sfx.index) : words).trim(),
    sfx: sfx?.[1],
    ...(wipe ? { wipe } : {}),
    ...(again ? { again } : {}),
    ...(secs ? { secs } : {}),
    ...(speed ? { speed } : {}),
  };
}
