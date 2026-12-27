// The footsoldiers. They've all got the same body, more or less, because they
// all got it from the same man, who had one in a cupboard. What makes them
// different is a hat, a thing to hold, and what they think that they're doing.
import { arm, blush, boots, cream, fig, legs, mix, steel, steelD, wood, type Figure, type Mo, type Pen } from './rig';
const S = Math.sin;

interface Kit { tunic: string; skin?: string; /** what's on the head */ hat: (p: Pen, m: Mo) => void; /** what's in the hands; `go` is how far into a lunge */ hold: (p: Pen, m: Mo, go: number) => void; face?: (p: Pen, m: Mo) => void; h?: number; wide?: number; run?: boolean }

function soldier(k: Kit): Figure {
  return fig(k.h ?? 132, k.wide ?? 92, (p, m) => {
    const go = m.s, skin = k.skin ?? '#ffd9b8', run = k.run && !m.calm ? S(m.t * 11) : 0;
    p.at(go * 8, 0, go * 0.08, 1, 1, () => {
      if (k.run) { p.noodle(-8, -34, -16 + run * 10, -5, 3, mix(k.tunic, '#2f2140', 0.35), 8); p.noodle(8, -34, 16 - run * 10, -5, -3, mix(k.tunic, '#2f2140', 0.35), 8); } else legs(p, 9, -34, mix(k.tunic, '#2f2140', 0.35), 8, 14, 3);
      boots(p, 15, '#6b4a3a', 10);
      // the tunic, which was somebody else's first
      p.s('M-24 -36Q-27 -70 -16 -82H16Q27 -70 24 -36Q0 -28 -24 -36Z', m.c(k.tunic));
      p.l('M-23 -44Q0 -38 23 -44', 3, mix(k.tunic, '#2f2140', 0.4)); p.s('M-5 -45h10v7h-10Z', '#f5bf4f', 2);
      // the head
      p.e(0, -98, 19, 18, m.c(skin), p.w);
      if (k.face) k.face(p, m); else { p.eyes(m.eyes('dot', 'wide'), m.lx * 0.6, -100, 8, 3.2, m.lx, 0, m.t); p.mouth(m.mouth('smile', 'grit'), 0, -88, 6); blush(p, -92, 11, '#f59ab0', 0, 3.5); }
      k.hat(p, m); k.hold(p, m, go);
    });
  }, { bob: 0.014 });
}
const pot = (col = steel) => (p: Pen) => { p.s('M-22 -106Q-20 -128 0 -129Q20 -128 22 -106Z', col); p.s('M-27 -107H27V-102H-27Z', steelD, 2.4); };

/** He lent it. He's holding a stick instead, and he's holding it beautifully */
const pikeman = soldier({
  tunic: '#b06a45', hat: pot(),
  hold: (p, m, go) => { const y = -62 - go * 6; p.at(26 + go * 10, y, -0.25 - go * 0.6, 1, 1, () => { p.s('M-2.500 30V-58h5V30Z', wood, 2); p.l('M-1 -50v8', 1.6, '#e0b27a'); }); arm(p, -16, -70, 22 + go * 10, -58, 6, '#b06a45', cream, 7, 5.5); arm(p, 16, -70, 28 + go * 10, -72 - go * 6, -4, '#b06a45', cream, 7, 5.5); },
});

/** a turnip, mostly, with a helmet that came free with something */
const turnip = soldier({
  tunic: '#efe6f5', skin: '#f2e9f7', h: 136,
  face: (p, m) => { p.s('M-19 -100Q-8 -118 0 -118Q8 -118 19 -100Q12 -84 0 -82Q-12 -84 -19 -100Z', '#b46ad6', 2.4); p.eyes(m.eyes('dot', 'wide'), m.lx * 0.6, -100, 8, 3.4, m.lx, 0, m.t); p.mouth(m.mouth('open', 'grit'), 0, -89, 6); },
  hat: (p, m) => { for (const [x, r] of [[-8, -0.5], [0, 0], [8, 0.5]] as const) p.at(x, -118, r + m.w(2.2, x) * 0.08, 1, 1, () => p.s('M0 0Q-8 -14 0 -24Q8 -14 0 0Z', '#79c267', 2.2)); p.s('M-13 -113Q0 -123 13 -113V-109H-13Z', steel, 2.2); },
  hold: (p, m, go) => { p.at(24 + go * 12, -66, -0.4 - go * 0.5, 1, 1, () => { p.s('M-3 0V-34L0 -40L3 -34V0Z', '#d6b98a', 2); p.s('M-8 -2H8V3H-8Z', wood, 2); }); arm(p, -16, -70, -24, -48 + m.w(3) * 2, 6, '#efe6f5', '#f2e9f7', 7, 5); arm(p, 16, -70, 24 + go * 12, -64, -4, '#efe6f5', '#f2e9f7', 7, 5); },
});

/** two thousand arrows, two thousand clouds */
const archer = soldier({
  tunic: '#5f9b4f',
  hat: (p) => { p.s('M-22 -96Q-24 -124 0 -126Q24 -124 22 -96Q12 -112 0 -112Q-12 -112 -22 -96Z', '#3f7a35'); p.s('M14 -118Q30 -122 34 -136Q22 -128 12 -124Z', '#ef6a7c', 2.2); },
  hold: (p, m, go) => { const up = 0.5 + go * 0.3; p.at(26, -80, -up, 1, 1, () => { p.l('M0 -34Q14 0 0 34', 4.2, wood); p.l(`M0 -34L${-6 - go * 10} 0L0 34`, 1.4, '#fffdf4'); if (go < 0.7) p.l('M-6 0H34', 2.6, '#8a5a3c'); }); arm(p, -16, -72, 6 - go * 8, -80, 6, '#5f9b4f', cream, 7, 5.5); arm(p, 16, -72, 28, -84, -4, '#5f9b4f', cream, 7, 5.5); if (go > 0.7) p.l(`M30 ${-110 - go * 30}l12 -12`, 3, '#8a5a3c'); },
});

/** he rings it when he feels like it, which is often */
const ringer = soldier({
  tunic: '#8b6fbf', h: 128,
  hat: (p) => { p.s('M-20 -108Q-18 -120 0 -120Q18 -120 20 -108Q10 -114 0 -114Q-10 -114 -20 -108Z', '#6c55a0', 2.4); p.e(-19, -98, 5, 7, '#ffd9b8', 2.2); p.e(19, -98, 5, 7, '#ffd9b8', 2.2); },
  face: (p, m) => { p.eyes(m.eyes('happy', 'shut'), 0, -100, 8, 3.2, 0, 0, m.t); p.mouth(m.mouth('open', 'open'), 0, -88, m.sk ? 9 : 6); blush(p, -92, 11, '#f59ab0', 0, 3.5); },
  hold: (p, m, go) => { const sw = m.calm ? 0 : S(m.t * (m.sk ? 14 : 2.4)) * (m.sk ? 0.7 : 0.2); p.at(28, -82, sw, 1, 1, () => { p.l('M0 0V14', 2.4); p.s('M-12 34Q-12 14 0 13Q12 14 12 34Z', '#f5bf4f'); p.e(0, 36, 3.5, 3.5, '#8a5a3c', 2); }); arm(p, -16, -70, -22, -46, 6, '#8b6fbf', cream, 7, 5.5); arm(p, 16, -70, 28, -82 + go * 4, -4, '#8b6fbf', cream, 7, 5.5); if (go > 0.3) for (const s of [1, 2]) p.l(`M${36 + s * 8} ${-70 - s * 4}q6 -8 0 -16`, 2.4, '#fffdf4'); },
});

/** still running, in case he catches up with the words */
const page = soldier({
  tunic: '#4f8fd1', run: true, h: 126, wide: 96,
  hat: (p, m) => { p.s('M-20 -104Q-18 -122 2 -121Q20 -118 20 -104Z', '#ef5d7b'); p.at(16, -118, m.w(6) * 0.3, 1, 1, () => p.s('M0 0Q12 -10 22 -4Q12 2 0 0Z', '#fffdf4', 2)); },
  face: (p, m) => { p.eyes(m.eyes('wide', 'wide'), 4, -100, 8, 3.2, 2, 0, m.t); p.mouth(m.mouth('oh', 'open'), 4, -88, 5); for (let i = 0; i < 3; i++) p.l(`M${-30 - i * 6} ${-90 + i * 14}h-14`, 2.4, '#fffdf4'); },
  hold: (p, m, go) => { const sw = m.calm ? 0 : S(m.t * 11); arm(p, -16, -70, -26 - sw * 6, -52, 6, '#4f8fd1', cream, 7, 5); p.at(26 + go * 8, -62, 0.2, 1, 1, () => { p.s('M-8 -12H8V12H-8Z', '#fff5dc', 2); p.e(0, -12, 9, 3, '#e8d9b5', 2); p.e(0, 12, 9, 3, '#e8d9b5', 2); p.e(0, 4, 3, 3, '#ef5d7b', 1.6); }); arm(p, 16, -70, 22 + go * 8, -62, -4, '#4f8fd1', cream, 7, 5); },
});

/** it started small. It's eleven years old now, and birds live in it */
const tache = soldier({
  tunic: '#c94b52', h: 140,
  face: (p, m) => { const w = m.calm ? 0 : S(m.t * 2) * 1.5; p.s(`M0 -98Q-14 ${-110 + w} -34 -94Q-24 -84 0 -92Q24 -84 34 -94Q14 ${-110 - w} 0 -98Z`, '#5b3a2e', 2.4); p.mouth(m.mouth('flat', 'grit'), 0, -84, 5); if (m.tic(7, 1.2) > 0.3) p.e(-24, -104, 4, 4, '#ffd24a', 1.8); },
  hat: (p) => { p.s('M-21 -108Q-21 -136 0 -138Q21 -136 21 -108Z', '#2f2140'); p.s('M-22 -110H22V-104H-22Z', '#f5bf4f', 2); },
  hold: (p, m, go) => { p.at(30, -40 - go * 10, -go * 0.7, 1, 1, () => { p.s('M-2.500 36V-96h5V36Z', wood, 2); p.s('M2 -96Q16 -90 14 -76Q6 -80 2 -80Z', steel, 2); p.s('M-2 -96L0 -110L2 -96Z', steel, 2); }); arm(p, -16, -72, -22, -50, 6, '#c94b52', cream, 7, 5.5); arm(p, 16, -72, 30, -66 - go * 10, -4, '#c94b52', cream, 7, 5.5); },
});

export const FOOT: Record<string, Figure> = { pikeman, turnip, archer, ringer, page, tache };
