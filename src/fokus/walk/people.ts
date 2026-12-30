import { C, Px, rnd, tone } from './../yard/px';

// Little people for the walk, about as tall as he is with his ears up. A look is
// a handful of words, so whoever comes along is written in a text file:
//   small hair:bun#b5643a skin:#f1cba8 top:stripes#fdfaff#3f8a86 legs:#5a7fb0 glasses
// hair: curls, long, short, bun, none   top: plain, flowers, stripes, robe, dress
// extras: cat (from the neck down) small beard phones glasses scarf:#… hat:straw|cap|chef  hold:<thing>

export interface Look {
  small?: boolean; cat?: boolean; hair: string; hairC: number; band?: number; skin: number; top: string; topC: number; topC2: number; legs: number;
  beard?: boolean; phones?: boolean; glasses?: boolean; scarf?: number; hat?: string; hold?: string;
}
export type View = 'f' | 's' | 'b';
export type Act = 'stand' | 'walk' | 'sit' | 'wave' | 'pick' | 'water' | 'fish' | 'hold' | 'throw' | 'write';

const INK = C('#3a2b40'), WHITE = C('#fdfaff'), CHEEK = C('#e99a92'), LIP = C('#c9606a'), STEEL = C('#7c8292'), STRAW = C('#e2b95c'), SHOE = C('#5a3b3a');
export const PLAIN = 'hair:short#8a5a3a skin:#f0c9a4 top:plain#7fae6a legs:#5a6f9f';

export function look(src: string): Look {
  const l: Look = { hair: 'short', hairC: C('#6b4632'), skin: C('#f0c9a4'), top: 'plain', topC: C('#7fae6a'), topC2: WHITE, legs: C('#5a6f9f') };
  for (const w of src.split(/\s+/)) {
    const [k, v = ''] = w.split(':'), [kind, ...cs] = v.split('#'), c = cs.filter((x) => /^[0-9a-f]{6}$/i.test(x)).map((x) => C(`#${x}`));
    if (k === 'small' || k === 'cat' || k === 'beard' || k === 'phones' || k === 'glasses') l[k] = true;
    else if (k === 'hair') { l.hair = kind || l.hair; l.hairC = c[0] ?? l.hairC; }
    else if (k === 'top') { l.top = kind || l.top; l.topC = c[0] ?? l.topC; l.topC2 = c[1] ?? l.topC2; }
    else if (k === 'skin') l.skin = c[0] ?? l.skin;
    else if (k === 'legs') l.legs = c[0] ?? l.legs;
    else if (k === 'band') l.band = c[0] ?? WHITE;
    else if (k === 'scarf') l.scarf = c[0] ?? C('#c23a44');
    else if (k === 'hat' || k === 'hold') l[k] = kind;
  }
  return l;
}

const { sin, abs, max, floor, PI } = Math;
/** t = seconds. Feet stand on (ox, oy). */
export function person(l: Look, v: View, act: Act, t: number, kit: (n: string) => Px | null = () => null): Px {
  const p = new Px(72, 76).at(36, 66), cx = 36, G = 66, side = v === 's', back = v === 'b';
  const a = t * 9, going = act === 'walk', sit = act === 'sit', bob = going ? abs(sin(a)) * 1.2 : floor(t * 1.3) % 2 ? 0 : 0.5;
  const leg = l.small ? 6 : 9, tall = l.small ? 10 : 13;
  const hip = G - (sit ? 3 : leg) - bob, neck = hip - tall, hy = l.cat ? G - 24 - (going ? bob * 0.6 : 0) : neck - 7, dk = tone(l.skin, 0.82), robe = l.top === 'robe' || l.top === 'dress';
  const lean = act === 'pick' ? 3 : 0, hx = cx + (side ? (l.cat ? 10 : 1) : 0) + lean;
  const hair = l.hairC, h2 = tone(hair, 0.72), h3 = tone(hair, 1.22);
  const curl = (x: number, y: number, r: number, k: number) => {
    p.oval(x, y, r, r, hair);
    for (let i = 0; i < 5; i++) { const q = i * 1.26 + k; p.over(x + Math.cos(q) * r * 0.6, y + sin(q) * r * 0.6, i % 2 ? h3 : h2); p.over(x + Math.cos(q) * r * 0.6 + 1, y + sin(q) * r * 0.6, i % 2 ? h3 : h2); }
  };
  const sway = going ? sin(a) * 0.9 : sin(t * 1.4) * 0.35;
  // what falls behind her back
  if (!back) {
    if (l.hair === 'curls') for (let j = 0; j < 5; j++) for (const s of side ? [-1] : [-1, 1]) curl(hx + s * (8.4 + (j % 2)) + (side ? -j * 0.4 - sway : sway * j * 0.3), hy - 3 + j * 4.6, 4.3 - j * 0.12, j + s);
    if (l.hair === 'long') for (const s of side ? [-1] : [-1, 1]) { p.oval(hx + s * 7.4, hy + 5, 4, 12, hair); p.line(hx + s * 7 + sway, hy - 2, hx + s * 7.6 + sway, hy + 14, h2); }
  }
  // legs
  if (l.cat) {
    // the rest of him is a cat. The coat is the colour of his jumper
    const f = l.topC, d = tone(f, 0.78), w = l.topC2, q = floor(t * 2) % 2, u = sin(a) * 3;
    p.line(cx - 10, G - 5, cx - 19, G - 13 - q * 2, f, 3.6); p.line(cx - 19, G - 13 - q * 2, cx - 17, G - 20 + q, f, 3.2); p.oval(cx - 17, G - 21 + q, 2, 2, w);
    if (side) { for (const [x, k] of [[-9, 1], [-5, -1], [5, 1], [9, -1]] as const) { p.line(cx + x, G - 8, cx + x + (going ? u * k : 0), G - 2, k > 0 ? f : d, 3.4); p.oval(cx + x + (going ? u * k : 0), G - 1, 2.2, 1.4, w); } p.oval(cx, G - 11, 13, 6.4, f); p.oval(cx + 6, G - 9, 5, 4, w); for (let i = 0; i < 4; i++) p.line(cx - 9 + i * 4, G - 17, cx - 8 + i * 4, G - 12, d); }
    else { p.oval(cx, G - 7, 9.4, 7.4, f); p.oval(cx, G - 11, 6.6, 7, f); p.oval(cx, G - 8, 4.4, 6, w); for (const s of [-1, 1]) { p.oval(cx + s * 7.4, G - 2.4, 3.6, 2.4, f); p.line(cx + s * 3, G - 8, cx + s * 3, G - 2, f, 3.4); p.oval(cx + s * 3, G - 1, 2.4, 1.6, w); for (let i = 0; i < 2; i++) p.line(cx + s * 8.4, G - 9 + i * 3, cx + s * 5.6, G - 8 + i * 3, d); } }
    if (l.scarf) p.oval(cx, G - 16, 5.4, 2.2, l.scarf);
  }
  const bare = l.cat ? p.d.slice() : null;
  const pants = robe ? l.topC : l.legs;
  const step = (s: number) => (going ? sin(a) * s : 0);
  if (sit) { for (const s of [-1, 1]) { const x = side ? cx + 5 + s : cx + s * 4; p.oval(x, G - 3, side ? 5 : 3.4, 3.2, pants); p.oval(x + (side ? 5 : 0), G - 1.4, 3, 1.8, SHOE); } }
  else for (const s of [-1, 1]) {
    const x = side ? cx + step(s) * 3.4 : cx + s * 3, y = G - (side ? max(0, s * Math.cos(a)) * (going ? 2 : 0) : max(0, step(s)) * 2.6);
    p.line(side ? cx + step(s) * 1 : x, hip, x, y - 2, s < 0 && side ? tone(pants, 0.8) : pants, 4.4);
    p.box(x - 2, y - 2, side ? 5 : 4, 2, SHOE);
  }
  // body
  const w = side ? 4.6 : 6.2;
  p.poly([[cx - w + 1.4 + lean, neck], [cx + w - 1.4 + lean, neck], [cx + w + 0.6, hip + 1], [cx - w - 0.6, hip + 1]], l.topC);
  if (robe && !sit) { p.poly([[cx - w - 0.4, hip - 3], [cx + w + 0.4, hip - 3], [cx + w + 2.4, G - (l.top === 'robe' ? 2 : 4)], [cx - w - 2.4, G - (l.top === 'robe' ? 2 : 4)]], l.topC); p.line(cx - w - 2, G - 5, cx + w + 2, G - 5, l.topC2); }
  if (l.top === 'stripes') for (let y = 2; y < tall; y += 3) for (let x = -7; x <= 7; x++) if (p.get(Math.round(cx + x), Math.round(neck + y)) === l.topC) p.dot(cx + x, neck + y, l.topC2);
  if (l.top === 'flowers') for (let i = 0; i < 9; i++) { const x = cx - 5 + rnd(i, 3) * 10, y = neck + 1 + ((i * 5) % tall); if (p.get(Math.round(x), Math.round(y)) === l.topC) { p.dot(x, y, l.topC2); if (i % 3 === 0) p.over(x + 1, y, l.topC2); else p.over(x, y + 1, tone(l.topC2, 1.4)); } }
  for (let y = neck + 2; y <= hip; y++) for (let x = 7; x > 3; x--) if (p.get(Math.round(cx + x + lean * 0.5), Math.round(y)) === l.topC) { p.dot(cx + x + lean * 0.5, y, tone(l.topC, 0.86)); break; }
  if (!robe) p.line(cx - w - 0.2, hip + 0.6, cx + w + 0.2, hip + 0.6, tone(l.topC, 0.78));
  // arms: the near one last
  const u = sin(t * 11), sleeve = (x0: number, x1: number, y1: number, c: number) => { const mx = (x0 + x1) / 2, my = (neck + 2 + y1) / 2; p.line(x0, neck + 2.4, mx, my, c, 3.8); p.line(mx, my, x1, y1, robe ? c : l.skin, 3); p.oval(x1, y1, 1.9, 1.9, l.skin); };
  const thing = (n: string, x: number, y: number, rot = 0) => { const k = kit(n); if (k) p.blit(k, x, y, { rot }); };
  const near = () => {
    const x0 = side ? cx + lean : cx + 5.4, c = tone(l.topC, 0.93);
    if (act === 'wave') sleeve(x0, cx + 11 + u * 1.4, neck - 7, c);
    else if (act === 'throw') { const k = (t * 1.2) % 1; const x = cx + (k < 0.6 ? 8 : 13), y = k < 0.6 ? neck - 8 : neck + 2; if (l.hold && k < 0.72) thing(l.hold, x, y, k * 5); sleeve(x0, x, y, c); }
    else if (act === 'pick') sleeve(x0, cx + 9, hip + 4, c);
    else if (act === 'water') { thing('can', cx + 12, neck + 5, 0.35 + u * 0.05); sleeve(x0, cx + 9, neck + 6, c); }
    else if (act === 'fish') { thing('rod', cx + 7, neck + 7); sleeve(x0, cx + 7, neck + 7, c); }
    else if (act === 'write') { const x = cx + 6 + u; p.box(cx - 2, neck + 7, 9, 6, WHITE); p.line(x, neck + 7, x + 3, neck + 2, INK); sleeve(x0, x, neck + 8, c); }
    else if (act === 'hold') sleeve(x0, cx + 5, hy - 12, c);
    else { const x = side ? cx + (going ? -sin(a) * 5 : 1) : cx + 7.4 + (going ? 0.6 : 0), y = hip - (sit ? 0 : 1) + (side ? 0 : sin(a) * (going ? 1.6 : 0)); if (l.hold && !going) thing(l.hold, x + 2, y); sleeve(x0, x, y, c); if (l.hold && going) thing(l.hold, x + 2, y); }
  };
  const far = () => {
    const c = tone(l.topC, 0.82), x0 = side ? cx - 1 + lean : cx - 5.4;
    if (act === 'hold') sleeve(x0, cx - 5, hy - 12, side ? c : l.topC);
    else if (act === 'pick') sleeve(x0, cx + 6, hip + 3, c);
    else { const x = side ? cx + (going ? sin(a) * 5 : 3) : cx - 7.4, y = hip - (sit ? 0 : 1) - (side ? 0 : sin(a) * (going ? 1.6 : 0)); if (side && act !== 'stand' && act !== 'walk' && act !== 'sit') return; sleeve(x0, x, y, side ? c : l.topC); }
  };
  if (side) { const keep = p.d.slice(); far(); for (let i = 0; i < keep.length; i++) if (keep[i]) p.d[i] = keep[i]; } else far();
  if (!side) near();
  if (l.scarf) { p.oval(cx + lean, neck + 1, w, 2.4, l.scarf); p.box(cx + (side ? -6 : 2), neck + 1, 3, 8, l.scarf); p.box(cx + (side ? -6 : 2), neck + 6, 3, 1, WHITE); }
  if (bare) p.d.set(bare); // no legs, no arms
  // head
  p.oval(hx, hy, side ? 7.6 : 8, 7.8, l.skin);
  if (!back) p.oval(hx + (side ? 1.5 : 0), hy + 3, side ? 5.4 : 6, 4.6, l.skin);
  const blink = t % 3.7 > 3.55;
  if (v === 'f') {
    for (const s of [-1, 1]) { const x = hx + s * 3 - (s > 0 ? 0 : 1); if (blink) p.box(x, hy + 2, 2, 1, INK); else { p.box(x, hy, 2, 3, INK); p.dot(x, hy, WHITE); } p.box(x + (s < 0 ? -1 : 0), hy - 3, 3, 1, h2); p.box(hx + s * 5 - (s > 0 ? 1 : 1), hy + 4, 2, 1, CHEEK); }
    p.dot(hx, hy + 3, dk);
    if (l.beard) { for (let x = -5; x <= 5; x++) for (let y = 4; y <= 8; y++) if (abs(x) + (8 - y) * 0.2 > 1.4 || y > 6) p.over(hx + x, hy + y, (x + y) % 3 ? hair : h2); p.box(hx - 1, hy + 5, 3, 1, act === 'throw' ? WHITE : LIP); }
    else p.box(hx - 1, hy + 5, 3, 1, LIP);
  } else if (side) {
    const x = hx + 4; if (blink) p.box(x, hy + 2, 2, 1, INK); else { p.box(x, hy, 2, 3, INK); p.dot(x, hy, WHITE); } p.box(x - 1, hy - 3, 3, 1, h2); p.box(hx + 2, hy + 4, 2, 1, CHEEK); p.dot(hx + 8, hy + 3, l.skin); p.box(hx + 5, hy + 5, 2, 1, LIP);
    if (l.beard) for (let i = 0; i <= 7; i++) for (let y = 4; y <= 8; y++) if (y > 6 || i < 4) p.over(hx + i, hy + y, (i + y) % 3 ? hair : h2);
  }
  // hair on the head
  if (l.hair !== 'none') {
    if (back) {
      p.oval(hx, hy - 0.6, 8.6, 8.4, hair);
      if (l.hair === 'curls') for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) curl(hx + i * 4.2 + ((j % 2) - 0.5) * 2 + sway * j * 0.3, hy + j * 4.8 - 1, 3.6, i + j);
      else if (l.hair === 'long') { p.poly([[hx - 8, hy], [hx + 8, hy], [hx + 9 + sway, hy + 17], [hx - 9 + sway, hy + 17]], hair); for (let i = -6; i <= 6; i += 3) p.line(hx + i, hy, hx + i + sway, hy + 16, h2); }
      else for (let i = 0; i < 9; i++) p.over(hx - 6 + rnd(i, 8) * 12, hy - 5 + rnd(i, 9) * 10, h3);
    } else {
      for (let y = -10; y <= (l.hair === 'short' ? 1 : 3); y++) for (let x = -10; x <= 10; x++) {
        const r = Math.hypot(x / (side ? 8.4 : 8.8), (y + 0.6) / 8.8); if (r > 1) continue;
        const face = side ? x > 1 - (y + 6) * 0.1 && y > -4.6 + (x < 4 ? 1 : 0) : y > -4.6 + abs(x) * 0.12 && abs(x) < 6.6;
        if (!face) p.dot(hx + x, hy + y, y < -6 && x < 2 ? h3 : (x * 3 + y * 5) % 7 === 0 ? h2 : hair);
      }
      if (l.hair === 'curls') { for (const [x, y, r] of [[-6.4, -5, 3.2], [-2, -8, 3], [3, -7.6, 3]] as const) if (!side || x < 3) curl(hx + x - (side ? 1 : 0), hy + y, r, x); if (side) curl(hx - 4, hy + 2, 3.6, 2); else curl(hx + 6.6, hy - 4.6, 3.2, 4); }
    }
    if (l.hair === 'bun') p.oval(hx - (side ? 5 : 0), hy - 9, 3.8, 3.4, hair);
  }
  if (l.band) { if (back) p.line(hx - 7, hy - 5, hx + 7, hy - 5, l.band, 2); else for (let i = 0; i <= 18; i++) { const q = side ? -2.75 + (i / 18) * 1.9 : -2.85 + (i / 18) * 2.56; const x = side ? hx - 1.5 + (i / 18) * 2.2 - (1 - i / 18) * 2 : hx + Math.cos(q) * 8.6, y = side ? hy + 1 - (i / 18) * 10 : hy + sin(q) * 7.4 - 1.2; p.oval(x, y, 1.3, 1.3, l.band); } }
  if (l.glasses && !back) { p.box(hx + (side ? 3 : -5), hy, side ? 5 : 11, 3, INK); if (!side) p.dot(hx, hy + 2, l.skin); p.dot(hx + (side ? 4 : -4), hy, STEEL); }
  if (l.hat === 'straw') { p.oval(hx, hy - 6, 13, 3.2, STRAW); p.oval(hx, hy - 9, 7, 5, STRAW); p.line(hx - 7, hy - 7, hx + 7, hy - 7, C('#c23a44'), 2); }
  if (l.hat === 'cap') { p.oval(hx, hy - 6, 8.6, 5, C('#c23a44')); p.box(hx + (side ? 5 : -5), hy - 5, side ? 7 : 11, 2, C('#8f2a3a')); }
  if (l.hat === 'chef') { p.box(hx - 6, hy - 11, 13, 6, WHITE); for (const x of [-5, 0, 5]) p.oval(hx + x, hy - 13, 4.4, 4, WHITE); }
  if (l.phones) { const q = [C('#2f3a5a'), C('#5be6d6')]; for (let i = 0; i <= 16; i++) { const g = -PI + (i / 16) * PI; p.oval(hx + Math.cos(g) * 9, hy + sin(g) * 9.4, 1.1, 1.1, q[0]); } for (const s of side ? [0] : [-1, 1]) { p.oval(hx + s * 8.8, hy + 1, 2.8, 3.8, q[0]); p.oval(hx + s * 8.8, hy + 1, 1.2, 2, q[1]); } }
  if (l.cat) for (const q of [-1, 1]) { const x = hx + q * (side ? 4.4 : 6); p.poly([[x - 3.4, hy - 6], [x + 3.4, hy - 6], [x + q * 1.4, hy - 14]], hair); if (!back) p.poly([[x - 1.4, hy - 7], [x + 1.6, hy - 7], [x + q * 0.8, hy - 11]], CHEEK); if (!back) for (const j of [0, 2]) p.line(hx + q * 9, hy + 4 + j, hx + q * 12, hy + 3 + j * 1.4, WHITE); }
  if (side && !l.cat) near();
  return p.outline(INK);
}
