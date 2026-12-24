// Everything on the board is drawn here, once per size and theme, and then
// only copied. Six things worth stealing, five that do damage, and what is in
// the way. Light always comes from the upper left.
import { BAT, CRATE, INK, KEG, LANCE_H, LANCE_V, SUN, RELIC } from './engine';
import type { ThemeId } from '@/lib/types';

type C = CanvasRenderingContext2D;
export interface Look {
  finish: 'enamel' | 'paper' | 'glaze';
  /** 1..6: base colour, its shade, its light */
  tile: [string, string, string][];
  ink: string;
  line: string;
  plate: string;
  plate2: string;
  web: string;
  webPlate: string;
  iron: [string, string, string];
  wood: [string, string, string];
  gold: [string, string, string];
}

export const LOOKS: Record<ThemeId, Look> = {
  ay: {
    finish: 'enamel',
    tile: [['#EE6F82', '#A93A58', '#FFC2C6'], ['#F3CE6B', '#B4832F', '#FFF1BE'], ['#5FC7AE', '#23796C', '#C4F5E6'], ['#A48BF2', '#5E45B0', '#E2D8FF'], ['#5E9DEB', '#2A5BA8', '#CBE3FF'], ['#F1E9DC', '#A99CB0', '#FFFFFF']],
    ink: '#0D0B16', line: '#14121F', plate: '#2E2A42', plate2: '#353050', web: '#CFC6EA', webPlate: '#4A4270',
    iron: ['#A9AEC6', '#5D6280', '#EEF1FF'], wood: ['#A8744E', '#6B4330', '#D9A578'], gold: ['#F3CE6B', '#B4832F', '#FFF1BE'],
  },
  ada: {
    finish: 'paper',
    tile: [['#BE5A41', '#8E3B27', '#DB8268'], ['#D5A742', '#A57A22', '#EBCB7F'], ['#4E8168', '#2F5A46', '#7CAA90'], ['#80608F', '#573D66', '#AA8CB7'], ['#4C7C9E', '#2F5673', '#7FA8C4'], ['#EFE3CB', '#B8A684', '#FFFAEE']],
    ink: '#26302A', line: '#26302A', plate: '#EAE5D8', plate2: '#E2DCCC', web: '#8B8674', webPlate: '#CDC7B4',
    iron: ['#8E979A', '#5B6466', '#C5CCCD'], wood: ['#A67B51', '#754F2E', '#C9A077'], gold: ['#D5A742', '#A57A22', '#EBCB7F'],
  },
  seker: {
    finish: 'glaze',
    tile: [['#FF5D63', '#D22F4C', '#FFC9C4'], ['#FFC22E', '#E8920F', '#FFF0B0'], ['#3FBF92', '#1C8C6C', '#BDF5DE'], ['#A27BF0', '#7346CC', '#E6D8FF'], ['#47A3F2', '#1F72C6', '#CFE9FF'], ['#FFF3DF', '#DDB99B', '#FFFFFF']],
    ink: '#3A2A2E', line: '#5A3A40', plate: '#FBE7DB', plate2: '#F8DCCD', web: '#B48E98', webPlate: '#E9C6CD',
    iron: ['#A8B4CC', '#6D7A98', '#F1F6FF'], wood: ['#C98A5B', '#8F5636', '#EFB98B'], gold: ['#FFC22E', '#E8920F', '#FFF0B0'],
  },
};

const P = (d: string) => new Path2D(d);
let shapes: Record<string, Path2D> | undefined;
const S = () => (shapes ??= {
  drop: P('M50 7C57 24 82 42 82 63a32 32 0 0 1-64 0C18 42 43 24 50 7z'),
  crescent: P('M62 10A41 41 0 1 0 90 66A34 34 0 0 1 62 10z'),
  leaf: P('M88 12C92 50 78 86 40 86C24 86 13 74 13 59C13 24 50 14 88 12z'),
  flask: P('M39 10h22a4 4 0 0 1 0 9h-2v18l24 37c6 9 0 17-9 17H26c-9 0-15-8-9-17l24-37V19h-2a4 4 0 0 1 0-9z'),
  juice: P('M33 55h34l12 19c4 6 0 11-6 11H27c-6 0-10-5-6-11z'),
  ball: P('M50 13a37 37 0 1 1 0 74a37 37 0 1 1 0-74z'),
  skull: P('M50 11c24 0 38 16 38 36c0 13-6 20-13 25v10a7 7 0 0 1-7 7H32a7 7 0 0 1-7-7V72c-7-5-13-12-13-25c0-20 14-36 38-36z'),
  sword: P('M4 50L18 41H66V34a4 4 0 0 1 8 0V42h15a8 8 0 0 1 0 16H74v8a4 4 0 0 1-8 0V59H18z'),
  keg: P('M26 24h48c9 16 9 44 0 62H26c-9-18-9-46 0-62z'),
  crate: P('M10 12h80v78H10z'),
  sock: P('M34 10h30v36c0 6 4 9 10 13c10 6 12 14 8 21c-5 9-18 9-28 4L40 77c-7-4-9-9-8-16z'),
  blob: P('M50 12c10-6 20 2 24 10c10 0 18 9 13 20c7 8 5 21-5 25c-1 13-14 18-24 12c-9 8-23 6-27-5C18 76 8 64 14 52C6 42 11 27 24 27c3-11 16-20 26-15z'),
});

function grad(c: C, l: string, b: string, d: string) {
  const g = c.createLinearGradient(20, 8, 78, 94);
  g.addColorStop(0, l); g.addColorStop(0.42, b); g.addColorStop(1, d);
  return g;
}
/** one form: its colour, a plane of shade, a light edge */
function form(c: C, look: Look, p: Path2D, [b, d, l]: [string, string, string], o: { shine?: [number, number, number, number]; outline?: number } = {}) {
  c.save();
  if (look.finish === 'paper') {
    c.fillStyle = b; c.fill(p);
    c.save(); c.clip(p);
    c.fillStyle = d; c.globalAlpha = 0.55;
    c.beginPath(); c.moveTo(100, 18); c.quadraticCurveTo(72, 66, 14, 92); c.lineTo(100, 100); c.closePath(); c.fill();
    c.globalAlpha = 0.8; c.strokeStyle = l; c.lineWidth = 5; c.translate(1.6, 1.8); c.stroke(p);
    c.restore();
  } else if (look.finish === 'enamel') {
    c.fillStyle = grad(c, b, b, d); c.fill(p);
    c.save(); c.clip(p);
    c.strokeStyle = l; c.globalAlpha = 0.75; c.lineWidth = 6; c.stroke(p);
    c.globalAlpha = 0.5; c.strokeStyle = d; c.lineWidth = 12; c.translate(-3, -4); c.stroke(p);
    c.restore();
    c.strokeStyle = look.line; c.lineWidth = 3; c.stroke(p);
  } else {
    c.strokeStyle = d; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke(p);
    c.fillStyle = grad(c, b, b, d); c.fill(p);
    c.save(); c.clip(p);
    c.globalAlpha = 0.55; c.strokeStyle = l; c.lineWidth = 9; c.translate(2, 3); c.stroke(p);
    c.restore();
  }
  if (o.shine && look.finish !== 'paper') {
    const [x, y, rx, ry] = o.shine;
    c.fillStyle = '#fff'; c.globalAlpha = look.finish === 'glaze' ? 0.85 : 0.5;
    c.beginPath(); c.ellipse(x, y, rx, ry, -0.7, 0, 7); c.fill();
  }
  c.restore();
}
const line = (c: C, col: string, w: number, d: string, a = 1) => { c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(P(d)); c.restore(); };
const dot = (c: C, col: string, x: number, y: number, r: number, a = 1) => { c.save(); c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); };

/** Draws one thing into a 100 by 100 box. `f` is 0..1 for the few that move. */
export function paint(c: C, look: Look, kind: number, f = 0, hp = 1, variant = 0) {
  const s = S();
  const t = look.tile[kind - 1];
  switch (kind) {
    case 1:
      form(c, look, s.drop, t, { shine: [37, 52, 5, 11] });
      line(c, t[2], 5, 'M63 82c6-3 10-9 11-16', 0.6);
      break;
    case 2:
      form(c, look, s.crescent, t, { shine: [28, 34, 4, 9] });
      dot(c, t[1], 30, 58, 6, 0.5); dot(c, t[1], 47, 78, 4.5, 0.5); dot(c, t[1], 40, 38, 3.5, 0.45);
      break;
    case 3:
      form(c, look, s.leaf, t, { shine: [32, 42, 4, 9] });
      line(c, t[1], 4.5, 'M10 92C34 70 58 44 76 25', 0.8);
      line(c, t[1], 3.5, 'M36 68C34 58 34 52 36 45 M37 67c10 2 17 2 25 0 M53 50c-1-8 0-14 3-20 M54 50c8 1 14 0 21-3', 0.65);
      break;
    case 4:
      form(c, look, s.flask, look.finish === 'paper' ? ['#EFE9F1', '#CFC3D6', '#FFFFFF'] : ['#F2ECFF', t[1], '#FFFFFF']);
      form(c, look, s.juice, t);
      line(c, t[1], 6, 'M37 14.5h26', 0.9);
      dot(c, t[2], 42, 70, 4.5); dot(c, t[2], 56, 76, 3.2); dot(c, t[2], 52, 63, 2.6);
      break;
    case 5:
      form(c, look, s.ball, t, { shine: [32, 32, 5, 10] });
      c.save(); c.clip(s.ball);
      line(c, t[1], 4, 'M8 62C30 34 62 24 96 34 M10 76C34 46 66 38 98 48 M18 90C42 62 70 54 98 62 M40 100C54 80 74 72 96 76', 0.75);
      line(c, t[2], 3.5, 'M30 8C52 26 66 56 64 94 M46 6C66 24 82 52 80 88 M14 24C36 36 50 60 48 92', 0.55);
      c.restore();
      line(c, t[1], 5, 'M76 78c8 8 14 8 18 3');
      break;
    case 6: {
      form(c, look, s.skull, t, { shine: [30, 29, 5, 9] });
      const e = look.line;
      c.save(); c.fillStyle = e;
      c.beginPath(); c.ellipse(35, 51, 9.5, 11.5, 0.1, 0, 7); c.ellipse(65, 51, 9.5, 11.5, -0.1, 0, 7); c.fill();
      c.beginPath(); c.moveTo(50, 60); c.lineTo(44.5, 69); c.lineTo(55.5, 69); c.fill(); c.restore();
      dot(c, '#fff', 38, 47, 3, 0.9); dot(c, '#fff', 68, 47, 3, 0.9);
      line(c, e, 3.5, 'M42 78v8 M50 78v8 M58 78v8', 0.7);
      break;
    }
    case LANCE_H: case LANCE_V: {
      c.save();
      if (kind === LANCE_V) { c.translate(50, 50); c.rotate(Math.PI / 2); c.translate(-50, -50); }
      const p = s.sword;
      form(c, look, p, look.iron);
      line(c, look.iron[1], 3, 'M20 50H64', 0.8);
      c.save(); c.clip(p); c.fillStyle = look.gold[0]; c.fillRect(65, 20, 40, 60);
      c.fillStyle = look.tile[0][1]; c.fillRect(75, 40, 12, 20); c.restore();
      line(c, look.gold[1], 2.5, 'M79 43v14 M83 43v14', 0.9);
      dot(c, look.tile[0][0], 90, 50, 6.5); dot(c, '#fff', 88, 48, 2, 0.9);
      dot(c, look.gold[2], 69, 36, 2.4, 0.9);
      c.restore();
      break;
    }
    case KEG: {
      form(c, look, s.keg, look.wood, { shine: [35, 42, 3.5, 11] });
      c.save(); c.clip(s.keg);
      line(c, look.wood[1], 2.5, 'M38 20v70 M50 20v70 M62 20v70', 0.6);
      line(c, look.iron[1], 8, 'M10 38h80 M10 71h80'); line(c, look.iron[0], 4, 'M10 37h80 M10 70h80');
      c.restore();
      c.save(); c.fillStyle = look.line; c.beginPath(); c.arc(50, 54.5, 8.5, 0, 7); c.fill(); c.restore();
      dot(c, look.tile[5][0], 50, 53.5, 5); dot(c, look.line, 48, 53, 1.3); dot(c, look.line, 52, 53, 1.3);
      line(c, look.line, 4.5, 'M50 24c0-8 6-7 10-12');
      const k = 5 + 2.5 * Math.sin(f * 12.56);
      dot(c, look.tile[0][0], 61, 11, k + 3, 0.55); dot(c, look.gold[0], 61, 11, k); dot(c, '#fff', 61, 11, k * 0.45);
      break;
    }
    case BAT: {
      const up = Math.sin(f * 6.283) * 12;
      const body = look.tile[3];
      const wing = (m: number) => { c.save(); if (m < 0) { c.translate(100, 0); c.scale(-1, 1); } form(c, look, P(`M46 46C36 ${30 - up} 20 ${24 - up} 3 ${34 - up}C9 ${42 - up / 2} 9 52 7 64C15 57 21 59 25 67C31 59 38 61 46 70z`), [body[1], look.line, body[0]]); c.restore(); };
      wing(1); wing(-1);
      form(c, look, P('M38 34L36 16L46 26H54L64 16L62 34C72 44 70 76 50 80C30 76 28 44 38 34z'), body, { shine: [41, 40, 3, 6] });
      dot(c, '#fff', 42, 47, 6.5); dot(c, '#fff', 58, 47, 6.5); dot(c, look.line, 43, 48, 3.4); dot(c, look.line, 57, 48, 3.4);
      c.save(); c.fillStyle = '#fff'; c.fill(P('M44 59h12l-2.5 7l-2-5h-3l-2 5z')); c.restore();
      break;
    }
    case SUN: {
      const g = look.gold;
      c.save(); c.translate(50, 50); c.rotate(f * 1.05);
      for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillStyle = look.tile[i % 6][0]; c.beginPath(); c.moveTo(-6, -36); c.lineTo(0, i % 2 ? -46 : -49); c.lineTo(6, -36); c.fill(); }
      c.restore();
      form(c, look, P('M50 14a36 36 0 1 1 0 72a36 36 0 1 1 0-72z'), g, { shine: [33, 31, 5, 9] });
      dot(c, g[1], 68, 34, 5, 0.45); dot(c, g[1], 73, 62, 3.6, 0.45); dot(c, g[1], 28, 62, 4.4, 0.45); dot(c, g[1], 40, 24, 2.6, 0.45);
      line(c, look.line, 4, 'M34 50q5-6 10 0 M56 50q5-6 10 0');
      line(c, look.line, 4, 'M41 64q9 8 18 0');
      break;
    }
    case RELIC: {
      if (variant % 3 === 1) { // a spoon of his own
        c.save(); c.translate(50, 50); c.rotate(0.7); c.translate(-50, -50);
        form(c, look, P('M50 6c13 0 20 11 20 22c0 12-8 18-14 21l3 40a9 9 0 0 1-18 0l3-40c-6-3-14-9-14-21c0-11 7-22 20-22z'), look.iron, { shine: [43, 22, 4, 8] });
        c.restore();
      } else if (variant % 3 === 2) { // a mug that says nothing nice
        form(c, look, P('M68 34h9c18 0 18 34-2 36h-8v-10h6c8 0 8-16 1-16h-6z'), look.tile[2]);
        form(c, look, P('M16 22h54v52c0 8-6 13-13 13H29c-7 0-13-5-13-13z'), look.tile[2], { shine: [26, 40, 3.5, 10] });
        line(c, look.tile[2][1], 5, 'M18 25h50', 0.7);
        dot(c, look.tile[5][0], 43, 54, 11); dot(c, look.line, 39, 52, 2.2); dot(c, look.line, 47, 52, 2.2); line(c, look.line, 2.6, 'M39 60q4-4 8 0');
      } else { // the left one
        form(c, look, s.sock, look.tile[5], { shine: [41, 40, 3, 9] });
        c.save(); c.clip(s.sock); line(c, look.tile[0][0], 8, 'M28 17h42 M28 32h42'); line(c, look.tile[0][0], 16, 'M80 88c-8 4-18 2-26-4', 0.9); c.restore();
        line(c, look.line, 2.5, 'M57 58l8 6m0-7l-7 8', 0.6);
      }
      break;
    }
    case INK: {
      const w = Math.sin(f * 6.283) * 1.6;
      c.save(); c.translate(50, 50); c.scale(1 + w / 60, 1 - w / 60); c.translate(-50, -50);
      const deep: [string, string, string] = look.finish === 'enamel' ? ['#0A0814', '#000', '#6B5FA0'] : [look.ink, '#120C10', look.finish === 'paper' ? '#5F6E65' : '#8C6A78'];
      form(c, look, s.blob, deep, { shine: [30, 38, 4, 8] });
      const shut = f > 0.93;
      if (shut) line(c, '#fff', 3.5, 'M36 50h10 M56 50h10');
      else { dot(c, '#fff', 41, 49, 8); dot(c, '#fff', 61, 49, 8); dot(c, look.line, 42 + w, 51, 4); dot(c, look.line, 60 + w, 51, 4); }
      line(c, '#fff', 3, 'M44 66q7-5 14 0', 0.9);
      c.restore();
      break;
    }
    case CRATE: {
      const w = look.wood;
      form(c, look, s.crate, w);
      c.save(); c.clip(s.crate);
      line(c, w[1], 3, 'M10 38h80 M10 64h80', 0.75);
      c.fillStyle = w[2]; c.globalAlpha = look.finish === 'paper' ? 0.7 : 0.55;
      c.fillRect(10, 12, 13, 78); c.fillRect(77, 12, 13, 78);
      c.globalAlpha = 1; line(c, w[1], 2.5, 'M23 12v78 M77 12v78', 0.8);
      if (hp > 1) { line(c, look.iron[1], 15, 'M10 51h80'); line(c, look.iron[0], 10, 'M10 50h80'); for (const x of [18, 38, 62, 82]) dot(c, look.iron[2], x, 50, 2.6); }
      else line(c, w[1], 3.5, 'M36 22l8 12-6 8 10 14-5 9 6 14', 0.9);
      c.restore();
      for (const [x, y] of [[16.5, 20], [83.5, 20], [16.5, 82], [83.5, 82]]) dot(c, look.iron[1], x, y, 2.8);
      break;
    }
  }
}

/** a chain across a tile */
export function paintLock(c: C, look: Look) {
  const i = look.iron;
  for (const flip of [0, 1]) {
    c.save(); c.translate(50, 50); c.rotate(flip ? -Math.PI / 4 : Math.PI / 4);
    for (let n = -3; n <= 3; n++) {
      const x = n * 18;
      if (n & 1) { c.fillStyle = i[1]; c.fillRect(x - 8, -3.2, 16, 6.4); c.fillStyle = i[2]; c.fillRect(x - 7, -2.4, 14, 1.8); }
      else { c.strokeStyle = look.line; c.lineWidth = 8.5; c.beginPath(); c.ellipse(x, 0, 9.5, 6, 0, 0, 7); c.stroke(); c.strokeStyle = i[0]; c.lineWidth = 5; c.stroke(); }
    }
    c.restore();
  }
  c.save(); c.strokeStyle = look.line; c.lineWidth = 9; c.beginPath(); c.arc(50, 46, 9, Math.PI, 0); c.stroke(); c.strokeStyle = i[0]; c.lineWidth = 5; c.stroke(); c.restore();
  form(c, look, P('M36 46h28a4 4 0 0 1 4 4v18a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6V50a4 4 0 0 1 4-4z'), look.gold);
  dot(c, look.line, 50, 57, 4); line(c, look.line, 4, 'M50 58v8');
}

/** a cobweb over a cell; two layers are denser */
export function paintWeb(c: C, look: Look, n: number) {
  c.save(); c.strokeStyle = look.web; c.lineCap = 'round';
  c.globalAlpha = n > 1 ? 1 : 0.85; c.lineWidth = n > 1 ? 3 : 2.4;
  const ray = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4 + 0.12);
  const reach = (a: number) => Math.min(62, 48 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
  c.beginPath();
  for (const a of ray) { c.moveTo(50, 50); c.lineTo(50 + Math.cos(a) * reach(a), 50 + Math.sin(a) * reach(a)); }
  for (const q of n > 1 ? [0.3, 0.5, 0.7, 0.92] : [0.45, 0.88]) for (let i = 0; i < 8; i++) {
    const a = ray[i], b = ray[(i + 1) % 8] + (i === 7 ? Math.PI * 2 : 0), m = (a + b) / 2;
    const ra = reach(a) * q, rb = reach(b) * q, rm = ((ra + rb) / 2) * 0.76;
    c.moveTo(50 + Math.cos(a) * ra, 50 + Math.sin(a) * ra);
    c.quadraticCurveTo(50 + Math.cos(m) * rm, 50 + Math.sin(m) * rm, 50 + Math.cos(b) * rb, 50 + Math.sin(b) * rb);
  }
  c.stroke(); c.restore();
}

/** Copies kept at the size in use. Moving ones get a few frames. */
export class Sprites {
  private kept = new Map<string, HTMLCanvasElement>();
  constructor(public look: Look, public px: number) {}
  private make(key: string, draw: (c: C) => void, pad = 0): HTMLCanvasElement {
    let k = this.kept.get(key);
    if (k) return k;
    k = document.createElement('canvas');
    k.width = k.height = Math.ceil(this.px * (1 + pad * 2));
    const c = k.getContext('2d')!;
    c.translate(this.px * pad, this.px * pad);
    c.scale(this.px / 100, this.px / 100);
    draw(c);
    this.kept.set(key, k);
    return k;
  }
  get(kind: number, f = 0, hp = 1, variant = 0) {
    const n = kind === BAT ? 8 : kind === KEG ? 6 : kind === INK ? 16 : kind === SUN ? 12 : 1;
    const q = Math.floor((((f % 1) + 1) % 1) * n);
    return this.make(`${kind}|${q}|${hp}|${variant % 3}`, (c) => {
      // tiles leave a little air around themselves
      const s = kind === CRATE ? 0.98 : kind === INK ? 1 : kind >= LANCE_H && kind <= SUN ? 0.94 : 0.84;
      c.translate(50, 50); c.scale(s, s); c.translate(-50, -50);
      paint(c, this.look, kind, (q + 0.5) / n, hp, variant);
    });
  }
  lock() { return this.make('lock', (c) => { c.translate(4, 4); c.scale(0.92, 0.92); paintLock(c, this.look); }); }
  web(n: number) { return this.make(`web${n}`, (c) => paintWeb(c, this.look, n)); }
}
