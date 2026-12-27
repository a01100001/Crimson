// The little language his memories are written in. One line is one picture:
//
//   gate low | asd:guard | knight*3:run goose:idle@-3 | banner@3 | What he says. [CLANG!]
//
// set, camera | him (a armour, s sword, d shield, v visor down, u unwashed, h his hat) : what he does | who else | things | words [sound]

import type { Clip } from './anim';
import type { Act } from './world';

export type Cam = 'wide' | 'mid' | 'fox' | 'foe' | 'low' | 'high' | 'over' | 'tilt' | 'eyes';
export interface Placed {
  x?: number;
  z?: number;
  y?: number;
  face?: 'l' | 'r' | 'f' | 'b';
  s?: number;
}
export interface Shot {
  set: string;
  cam: Cam;
  fox: ({ armor: boolean; sword: boolean; shield: boolean; visor: boolean; dusty?: boolean; hat?: boolean; clip: Clip } & Placed) | null;
  cast: ({ kind: string; n: number; act: Act } & Placed)[];
  props: ({ name: string } & Placed)[];
  cap: string;
  zoom?: string;
  sfx?: string;
  /** it's happening in front of her, so it doesn't look like a memory */
  now?: boolean;
}
export const CAMS: Cam[] = ['wide', 'mid', 'fox', 'foe', 'low', 'high', 'over', 'tilt', 'eyes'];

function place(s: string): { head: string } & Placed {
  // name@x,z,y  then optional !face  %scale
  const m = s.match(/^([^@!%]+)(?:@(-?[\d.]+)(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?)?(?:!([lrfb]))?(?:%([\d.]+))?$/);
  if (!m) throw new Error(`bad placement "${s}"`);
  const n = (v?: string) => (v === undefined ? undefined : Number(v));
  return { head: m[1], x: n(m[2]), z: n(m[3]), y: n(m[4]), face: m[5] as Placed['face'], s: n(m[6]) };
}

export function parseShot(line: string): Shot {
  const [where, who, cast, props, ...rest] = line.split('|').map((x) => x.trim());
  const [set, cam = 'wide'] = where.split(/\s+/);
  let fox: Shot['fox'] = null;
  if (who && who !== '-') {
    const p = place(who);
    const [flags, clip] = p.head.includes(':') ? p.head.split(':') : ['', p.head];
    const { head: _h, ...at } = p;
    void _h;
    fox = { armor: flags.includes('a'), sword: flags.includes('s'), shield: flags.includes('d'), visor: flags.includes('v'), dusty: flags.includes('u'), hat: flags.includes('h'), clip: clip as Clip, ...at };
  }
  const list = (s?: string) => (s && s !== '-' ? s.split(/\s+/) : []);
  const words = rest.join('|');
  const sfx = words.match(/\[([^\]]+)\]\s*$/);
  return {
    set,
    cam: cam as Cam,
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
  };
}
