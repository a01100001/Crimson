// The film of the year, painted frame by frame. It knows nothing about the app:
// it gets the year, the names and the pictures, and paints on whatever canvas
// it's given. Every scene is a function of time, so a still is just the end of it.
import { hash } from '@/fokus/life';
import { BORDER, tally } from '@/lib/blanket';
import { toUTC } from '@/lib/dates';
import type { YearData } from '@/lib/yearfilm';
import { Cloth, drawWhole } from './draw';
import { WORDS } from './words';

type G = CanvasRenderingContext2D;
export type Pic = CanvasImageSource & { width: number; height: number };
export interface Cast { her: string; him: string; faces: Partial<Record<'brag' | 'laugh', Pic>>; photos: Record<string, Pic>; font: string }
export interface Scene {
  id: string;
  secs: number;
  /** what somebody who can't see it hears */
  cap: string;
  /** t: seconds into the scene */
  draw(g: G, w: number, h: number, t: number): void;
}

const CREAM = '#f7ead2', GOLD = '#e3ae45', INK = '#33231f', NIGHT = '#2a1735';
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const back = (k: number) => { const x = Math.min(1, Math.max(0, k)) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const rnd = (i: number, s = 0) => (hash(`${s}:${i}`) % 10000) / 10000;
const date = (d: string, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(toUTC(d));

function backdrop(g: G, w: number, h: number, top: string, low: string) {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, top);
  s.addColorStop(1, low);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
}

/** Lines of text that fit, smaller if they have to be. Answers how tall it came out. */
export function words(g: G, text: string, x: number, y: number, max: number, size: number, o: { font: string; color?: string; align?: 'center' | 'left'; weight?: number; lines?: number; lead?: number; show?: number; italic?: boolean } ): number {
  const lead = o.lead ?? 1.3;
  let s = size, rows: string[] = [];
  for (; ; s *= 0.93) {
    g.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 600} ${s}px ${o.font}`;
    rows = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && g.measureText(next).width > max) { rows.push(line); line = word; } else line = next;
    }
    rows.push(line);
    if ((rows.length <= (o.lines ?? 5) && rows.every((r) => g.measureText(r).width <= max + 1)) || s < 10) break;
  }
  g.fillStyle = o.color ?? CREAM;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = 'alphabetic';
  let left = o.show === undefined ? Infinity : Math.floor(text.length * o.show);
  rows.forEach((r, i) => {
    if (left <= 0) return;
    // a line that's being written stays where its beginning was
    const part = r.slice(0, left), full = g.measureText(r).width;
    if (part.length < r.length && g.textAlign === 'center') { g.textAlign = 'left'; g.fillText(part, x - full / 2, y + i * s * lead); g.textAlign = 'center'; } else g.fillText(part, x, y + i * s * lead);
    left -= r.length + 1;
  });
  return rows.length * s * lead;
}

function lips(g: G, x: number, y: number, s: number, turn: number, color: string) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(s, s);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-1, 0);
  g.bezierCurveTo(-0.6, -0.35, -0.38, -0.62, -0.16, -0.55);
  g.quadraticCurveTo(0, -0.5, 0, -0.4);
  g.quadraticCurveTo(0, -0.5, 0.16, -0.55);
  g.bezierCurveTo(0.38, -0.62, 0.6, -0.35, 1, 0);
  g.bezierCurveTo(0.55, 0.62, -0.55, 0.62, -1, 0);
  g.fill();
  g.fillStyle = 'rgba(42,16,40,.55)';
  g.beginPath();
  g.moveTo(-0.82, -0.02);
  g.quadraticCurveTo(-0.3, -0.16, 0, -0.06);
  g.quadraticCurveTo(0.3, -0.16, 0.82, -0.02);
  g.quadraticCurveTo(0, 0.2, -0.82, -0.02);
  g.fill();
  g.strokeStyle = 'rgba(255,235,230,.5)';
  g.lineWidth = 0.09;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(-0.3, 0.32); g.quadraticCurveTo(0, 0.4, 0.26, 0.32); g.stroke();
  g.restore();
}
const inHeart = (x: number, y: number) => { const a = x * x + y * y - 0.62; return a * a * a - x * x * y * y * y < 0; };

function curtain(g: G, w: number, h: number, open: number, t: number) {
  if (open >= 1) return;
  for (const side of [-1, 1]) {
    const folds = 7, half = w / 2 + 6, now = half * (1 - open) + w * 0.02;
    g.save();
    if (side > 0) { g.translate(w, 0); g.scale(-1, 1); }
    for (let i = 0; i < folds; i++) {
      const x0 = (i / folds) * now, x1 = ((i + 1) / folds) * now + 1, sway = Math.sin(t * 1.6 + i) * 3 * (0.3 + open);
      const s = g.createLinearGradient(x0, 0, x1, 0);
      s.addColorStop(0, '#5d1024');
      s.addColorStop(0.45, '#b02a43');
      s.addColorStop(1, '#6c142b');
      g.fillStyle = s;
      g.beginPath();
      g.moveTo(x0, 0); g.lineTo(x1, 0);
      g.quadraticCurveTo(x1 + sway, h * 0.6, x1 + sway * 1.6, h + 4);
      g.lineTo(x0 + sway * 1.6, h + 4);
      g.quadraticCurveTo(x0 + sway, h * 0.6, x0, 0);
      g.fill();
    }
    g.fillStyle = GOLD;
    g.fillRect(0, h - 14, now, 5);
    g.restore();
  }
  const p = g.createLinearGradient(0, 0, 0, 46);
  p.addColorStop(0, '#7b1830');
  p.addColorStop(1, '#4d0c1d');
  g.fillStyle = p;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((i + 0.5) * (w / 9), 0, w / 17, 44, 0, 0, 7); g.fill(); }
}

function picture(g: G, p: Pic | undefined, x: number, y: number, w: number, h: number, zoom = 1) {
  if (!p?.width) return;
  const k = Math.max(w / p.width, h / p.height) * zoom, sw = w / k, sh = h / k;
  g.drawImage(p, (p.width - sw) / 2, (p.height - sh) / 2, sw, sh, x, y, w, h);
}
const soft = new WeakMap<object, HTMLCanvasElement>();
/** His pictures were cut close to the ears, so the tips go softly into the dark. */
function fox(g: G, p: Pic | undefined, x: number, bottom: number, height: number) {
  if (!p?.width) return;
  let c = soft.get(p);
  if (!c) {
    c = document.createElement('canvas');
    c.width = p.width;
    c.height = p.height;
    const q = c.getContext('2d');
    if (q) {
      q.drawImage(p, 0, 0);
      const s = q.createLinearGradient(0, 0, 0, p.height * 0.1);
      s.addColorStop(0, '#000');
      s.addColorStop(1, 'rgba(0,0,0,0)');
      q.globalCompositeOperation = 'destination-out';
      q.fillStyle = s;
      q.fillRect(0, 0, p.width, p.height * 0.1);
    }
    soft.set(p, c);
  }
  const w = (height * p.width) / p.height;
  if (c.width) g.drawImage(c, x - w / 2, bottom - height, w, height);
}

export function makeFilm(d: YearData, c: Cast): Scene[] {
  const F = c.font, out: Scene[] = [];
  const name = (r: 'tracker' | 'partner') => (r === 'tracker' ? c.her : c.him);
  const add = (id: string, secs: number, cap: string, draw: Scene['draw']) => out.push({ id, secs, cap, draw });
  const caption = (g: G, w: number, h: number, t: number, text: string, from = 1.2, o: { color?: string; y?: number } = {}) => {
    g.save();
    g.globalAlpha = span(t, from, from + 0.7);
    words(g, text, w / 2, h * (o.y ?? 0.8) + 10 * (1 - span(t, from, from + 0.7)), w * 0.82, w * 0.052, { font: F, color: o.color, lines: 4 });
    g.restore();
  };

  // ---- 1. the curtain
  add('title', 5.5, `The film of ${d.premiere.year}. Starring ${c.her} and ${c.him}. Directed by Foküs. Nobody asked.`, (g, w, h, t) => {
    backdrop(g, w, h, '#4b2a57', NIGHT);
    const glow = g.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.42, w * 0.75);
    glow.addColorStop(0, 'rgba(255,220,150,.42)');
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.save();
    g.globalAlpha = span(t, 1.3, 2);
    words(g, String(d.premiere.year), w / 2, h * 0.31, w * 0.9, w * 0.3, { font: F, color: GOLD, lines: 1 });
    words(g, `starring ${c.her} and ${c.him}`, w / 2, h * 0.375, w * 0.84, w * 0.062, { font: F, lines: 2 });
    g.restore();
    const up = back((t - 2) / 0.6);
    if (t > 2) fox(g, c.faces.brag, w / 2, h * 0.79 + h * 0.4 * (1 - up), h * 0.33);
    g.fillStyle = '#3a1c2b';
    g.fillRect(0, h * 0.785, w, h * 0.215);
    g.fillStyle = '#5b3140';
    g.fillRect(0, h * 0.785, w, 5);
    caption(g, w, h, t, 'A film by Foküs. Nobody asked.', 2.9, { y: 0.88 });
    curtain(g, w, h, span(t, 0.5, 2.2), t);
  });

  // ---- 2. kisses, until there's a heart full of them
  if (d.kisses) {
    const n = Math.min(150, d.kisses);
    const spots: [number, number][] = [];
    for (let i = 0; spots.length < n && i < 6000; i++) { const x = rnd(i, 1) * 2.4 - 1.2, y = rnd(i, 2) * 2.4 - 1.2; if (inHeart(x, y) && !spots.some(([a, b]) => Math.hypot(a - x, b - y) < 1.2 / Math.sqrt(n))) spots.push([x, y]); }
    for (let i = 0; spots.length < n; i++) { const x = rnd(i, 3) * 1.6 - 0.8, y = rnd(i, 4) * 1.6 - 0.8; if (inHeart(x, y)) spots.push([x, y]); }
    // from the bottom, like anything that piles up
    spots.sort((a, b) => a[1] - b[1]);
    const size = Math.max(0.055, 0.46 / Math.sqrt(n));
    const cap = `${d.kisses === 1 ? 'One kiss. It was a good one' : `${d.kisses} kisses`}.${d.best && d.best.n > 2 ? ` ${d.best.n} of them on ${date(d.best.date)}. Nobody got a thing done that day.` : d.kisses > 1 ? ' He kept them all. I kept the list.' : ''}`;
    add('kisses', 9, cap, (g, w, h, t) => {
      backdrop(g, w, h, '#f5b9b4', '#c65d68');
      const R = w * 0.4, cx = w / 2, cy = h * 0.47, beat = 1 + 0.02 * Math.sin(t * 5.2) * span(t, 5.4, 6);
      const k = span(t, 0.4, 5.4);
      spots.forEach(([x, y], i) => {
        const a = t - 0.4 - (i / n) * 4.4;
        if (a < 0) return;
        const land = Math.min(1, a / 0.7), fall = (1 - land) ** 2;
        lips(g, cx + x * R * beat + Math.sin(i) * 26 * fall, cy - y * R * beat - h * 0.6 * fall, w * size * (0.85 + 0.3 * rnd(i, 5)), (rnd(i, 6) - 0.5) * 1.1 + fall * 3, ['#a5243d', '#c4304a', '#8d1a35', '#d9485a'][i % 4]);
      });
      words(g, String(Math.round(d.kisses * k)), w / 2, h * 0.2, w * 0.8, w * 0.2, { font: F, color: '#5a1024', lines: 1 });
      caption(g, w, h, t, cap, 4.2, { color: '#4a0d1e', y: 0.8 });
    });
  }

  // ---- 3. the garden: a flower for every month
  if (d.months.some((m) => m.n)) {
    const top = Math.max(...d.months.map((m) => m.n)), best = d.months.find((m) => m.n === top)!;
    const month = (k: string) => date(`${k}-01`, { month: 'long' });
    const cap = `I planted every kiss and every note, month by month. ${month(best.key)} needed a stick.`;
    const petals = ['#e79fa6', '#e3ae45', '#c9623a', '#7a5488', '#5f8bad', '#a5243d'];
    add('garden', 9, cap, (g, w, h, t) => {
      backdrop(g, w, h, '#a9cfd6', '#f3e2b8');
      g.fillStyle = 'rgba(255,248,225,.85)';
      g.beginPath(); g.arc(w * 0.78, h * 0.19, w * 0.09, 0, 7); g.fill();
      const ground = h * 0.68;
      g.fillStyle = '#8fae7a';
      g.beginPath(); g.moveTo(0, ground - 26); g.quadraticCurveTo(w * 0.3, ground - 62, w * 0.62, ground - 24); g.quadraticCurveTo(w * 0.85, ground - 2, w, ground - 30); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.fillStyle = '#6b4a3a';
      g.beginPath(); g.moveTo(0, ground); g.quadraticCurveTo(w / 2, ground - 14, w, ground); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      const M = d.months.length, step = (w * 0.9) / M;
      d.months.forEach((m, i) => {
        const x = w * 0.05 + step * (i + 0.5), k = back((t - 0.5 - i * 0.28) / 1.1);
        if (t > 0.5 + i * 0.28) {
          const tall = (h * 0.07 + h * 0.34 * (m.n / top)) * k, lean = Math.sin(t * 1.5 + i * 1.3) * 5 * (tall / (h * 0.4));
          const y = ground - tall, hx = x + lean, r = w * (0.02 + 0.03 * (m.n / top)) * k;
          if (m === best && k > 0.6) { g.strokeStyle = '#a87b4b'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 7, ground); g.lineTo(x + 7, y + r * 1.7); g.stroke(); }
          g.strokeStyle = '#4c7a49';
          g.lineWidth = 3.4;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, ground); g.quadraticCurveTo(x - 6 + lean * 0.2, ground - tall * 0.5, hx, y); g.stroke();
          g.fillStyle = '#5c8f55';
          for (const q of [0.35, 0.6]) if (tall > 60) { g.beginPath(); g.ellipse(x + (q > 0.5 ? 7 : -9), ground - tall * q, 9, 4, q > 0.5 ? -0.6 : 0.6, 0, 7); g.fill(); }
          if (m.n) {
            g.fillStyle = petals[i % 6];
            for (let p = 0; p < 7; p++) { const a = (p / 7) * Math.PI * 2 + i; g.beginPath(); g.ellipse(hx + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, r * 0.42, a, 0, 7); g.fill(); }
            g.fillStyle = i % 6 === 1 ? '#8a4a20' : '#f6cf5e';
            g.beginPath(); g.arc(hx, y, r * 0.55, 0, 7); g.fill();
          } else { g.fillStyle = '#7fa06b'; g.beginPath(); g.ellipse(hx, y, 4, 7, 0, 0, 7); g.fill(); }
        }
        words(g, date(`${m.key}-01`, { month: 'short' }).slice(0, 1), x, ground + 24, step, 14, { font: F, color: '#f3dfc0', lines: 1 });
      });
      caption(g, w, h, t, cap, 4, { y: 0.8 });
    });
  }

  // ---- 4. what they wrote
  d.notes.forEach((n, i) => {
    const secs = Math.min(9, 4.2 + n.text.length * 0.035), short = n.text.length > 220 ? `${n.text.slice(0, 217).replace(/\s+\S*$/, '')}…` : n.text;
    add(`note${i}`, secs, `${name(n.from)}, ${date(n.date)}: ${short}`, (g, w, h, t) => {
      const mine = n.from === 'tracker';
      backdrop(g, w, h, mine ? '#5b3a78' : '#2f5166', mine ? NIGHT : '#14283a');
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,240,210,${0.15 + 0.35 * Math.abs(Math.sin(t * 1.3 + k))})`; g.beginPath(); g.arc(rnd(k, 11) * w, rnd(k, 12) * h, 0.8 + rnd(k, 13) * 1.4, 0, 7); g.fill(); }
      const inn = back(t / 0.8), pw = w * 0.8, ph = h * 0.46;
      g.save();
      g.translate(w / 2, h * 0.45 + h * 0.7 * (1 - inn));
      g.rotate((i % 2 ? 0.035 : -0.035) + 0.3 * (1 - inn));
      g.fillStyle = 'rgba(12,4,18,.35)';
      g.fillRect(-pw / 2 + 8, -ph / 2 + 12, pw, ph);
      g.fillStyle = '#fbf2de';
      g.fillRect(-pw / 2, -ph / 2, pw, ph);
      g.strokeStyle = 'rgba(95,139,173,.28)';
      g.lineWidth = 1;
      for (let y = -ph / 2 + 54; y < ph / 2 - 16; y += 30) { g.beginPath(); g.moveTo(-pw / 2, y); g.lineTo(pw / 2, y); g.stroke(); }
      g.fillStyle = 'rgba(227,174,69,.7)';
      g.save(); g.translate(0, -ph / 2); g.rotate(-0.04); g.fillRect(-46, -13, 92, 26); g.restore();
      words(g, date(n.date), 0, -ph / 2 + 44, pw * 0.82, 15, { font: F, color: '#8a6a58', lines: 1 });
      words(g, short, 0, -ph * 0.2, pw * 0.82, w * 0.062, { font: F, color: INK, lines: 7, show: Math.min(1, Math.max(0, (t - 0.9) / Math.max(0.8, n.text.length * 0.028))) });
      g.globalAlpha = span(t, secs - 2.4, secs - 1.8);
      words(g, name(n.from), 0, ph / 2 - 26, pw * 0.8, w * 0.052, { font: F, color: mine ? '#a5243d' : '#2f5166', lines: 1 });
      g.restore();
      if (i === d.notes.length - 1 && d.noteCount > d.notes.length) caption(g, w, h, t, `There were ${d.noteCount} notes. I’ve got the rest under my pillow.`, 2.4, { y: 0.84 });
    });
  });

  // ---- 5. the evenings
  d.evenings.forEach((e, i) => {
    const line = [...e.lines].sort((a, b) => a.text.length - b.text.length)[0];
    const last = i === d.evenings.length - 1;
    const cap = [date(e.date), line && `${name(line.from)}: ${line.text}`, last && d.eveningCount > d.evenings.length ? `${d.eveningCount} evenings at the best table in town. It’s your kitchen.` : ''].filter(Boolean).join('. ');
    add(`evening${i}`, 6.5, cap, (g, w, h, t) => {
      backdrop(g, w, h, '#6d2f2b', '#26100f');
      const flick = 0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 5.3);
      const glow = g.createRadialGradient(w / 2, h * 0.36, 10, w / 2, h * 0.36, w * 0.9 * flick);
      glow.addColorStop(0, 'rgba(255,190,96,.55)');
      glow.addColorStop(1, 'rgba(255,190,96,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
      const k = back(t / 0.7), side = w * 0.7;
      g.save();
      g.translate(w / 2, h * 0.38 - h * 0.6 * (1 - k));
      g.rotate((i % 2 ? -0.05 : 0.045) + 0.02 * Math.sin(t * 0.8));
      const photo = e.photo ? c.photos[e.photo] : undefined;
      g.fillStyle = 'rgba(12,4,8,.45)';
      g.fillRect(-side / 2 - 6, -side / 2 - 2, side + 30, side + 78);
      g.fillStyle = '#fdf8ec';
      g.fillRect(-side / 2 - 14, -side / 2 - 14, side + 28, side + 80);
      if (photo) picture(g, photo, -side / 2, -side / 2, side, side, 1 + 0.02 * t);
      else {
        // nobody took a picture: the table, the way he remembers it
        backdropBox(g, side);
        g.fillStyle = '#f7ead2';
        g.beginPath(); g.ellipse(0, side * 0.3, side * 0.42, side * 0.13, 0, 0, 7); g.fill();
        for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * side * 0.2, side * 0.29, side * 0.11, side * 0.036, 0, 0, 7); g.fill(); g.strokeStyle = '#c9b48a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(s * side * 0.2, side * 0.29, side * 0.07, side * 0.022, 0, 0, 7); g.stroke(); }
        const candle = (x: number, tall: number) => {
          g.fillStyle = '#fbf2de';
          g.fillRect(x - side * 0.02, side * 0.27 - tall, side * 0.04, tall);
          g.fillStyle = '#ffd27a';
          g.beginPath(); g.ellipse(x, side * 0.215 - tall, side * 0.02, side * 0.05 * flick, 0, 0, 7); g.fill();
        };
        const glass = (x: number) => {
          g.strokeStyle = 'rgba(255,245,225,.9)';
          g.lineWidth = 2;
          g.fillStyle = '#a5243d';
          g.beginPath(); g.moveTo(x - side * 0.045, side * 0.1); g.quadraticCurveTo(x - side * 0.04, side * 0.17, x, side * 0.17); g.quadraticCurveTo(x + side * 0.04, side * 0.17, x + side * 0.045, side * 0.1); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(x - side * 0.05, side * 0.04); g.quadraticCurveTo(x - side * 0.05, side * 0.17, x, side * 0.17); g.quadraticCurveTo(x + side * 0.05, side * 0.17, x + side * 0.05, side * 0.04); g.moveTo(x, side * 0.17); g.lineTo(x, side * 0.26); g.moveTo(x - side * 0.035, side * 0.265); g.lineTo(x + side * 0.035, side * 0.265); g.stroke();
        };
        if (i % 3 === 0) candle(0, side * 0.25);
        else if (i % 3 === 1) { glass(-side * 0.09); glass(side * 0.09); candle(0, side * 0.12); } else {
          g.fillStyle = '#5f8bad';
          g.beginPath(); g.moveTo(-side * 0.04, side * 0.08); g.quadraticCurveTo(-side * 0.1, side * 0.26, 0, side * 0.27); g.quadraticCurveTo(side * 0.1, side * 0.26, side * 0.04, side * 0.08); g.fill();
          for (let q = 0; q < 5; q++) { const fx = (q - 2) * side * 0.075, fy = -side * (0.1 + 0.05 * (2 - Math.abs(q - 2))); g.strokeStyle = '#6f9a5e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, side * 0.09); g.quadraticCurveTo(fx * 0.4, 0, fx, fy); g.stroke(); g.fillStyle = ['#e79fa6', '#e3ae45', '#a5243d', '#f7ead2', '#c9623a'][q]; for (let v = 0; v < 6; v++) { g.beginPath(); g.arc(fx + Math.cos(v * 1.05) * side * 0.024, fy + Math.sin(v * 1.05) * side * 0.024, side * 0.019, 0, 7); g.fill(); } g.fillStyle = '#5b3140'; g.beginPath(); g.arc(fx, fy, side * 0.014, 0, 7); g.fill(); }
        }
      }
      words(g, date(e.date, { day: 'numeric', month: 'long' }), 0, side / 2 + 40, side, w * 0.055, { font: F, color: INK, lines: 1 });
      g.restore();
      if (line) caption(g, w, h, t, `“${line.text.length > 150 ? `${line.text.slice(0, 147)}…` : line.text}”  ${name(line.from)}`, 0.9, { y: 0.72 });
      if (last && d.eveningCount > d.evenings.length) caption(g, w, h, t, `${d.eveningCount} evenings at the best table in town. It’s your kitchen.`, 3, { y: 0.9, color: GOLD });
    });
  });

  // ---- 6. the blanket, all of it at once
  const colours = tally(d.rows).filter(([y]) => y !== 'cream');
  if (colours.length) {
    const cloth = new Cloth(76, 6), most = WORDS.en.yarns[colours[0][0]];
    let done: HTMLCanvasElement | null = null;
    const cap = `And this was you. ${d.rows.length} days, and mostly ${most.toLowerCase()}. I wouldn’t unpick a single one.`;
    add('blanket', 11, cap, (g, w, h, t) => {
      backdrop(g, w, h, '#efe0c4', '#d9b98f');
      const bh = h * 0.64, bw = (bh * 228) / (d.rows.length + 2 * BORDER), x = (w - bw) / 2, y = h * 0.09;
      const k = span(t, 0.4, 6);
      g.fillStyle = '#8d5f35';
      g.fillRect(x - 22, y - 9, bw + 44, 7);
      g.fillStyle = '#b3403c';
      for (const s of [x - 24, x + bw + 24]) { g.beginPath(); g.arc(s, y - 5.5, 8, 0, 7); g.fill(); }
      const paint = (upTo: number) => {
        const cv = document.createElement('canvas');
        cv.width = Math.round(bw * 2);
        cv.height = Math.round(bh * 2);
        const q = cv.getContext('2d');
        if (q) drawWhole(q, cv.width, cv.height, d.rows, d.rows.length, { grid: '', over: true, border: BORDER, cloth, upTo });
        return cv;
      };
      if (k < 1) {
        g.save();
        g.translate(x, y);
        // it's knitted from the needle down here, because that's how it hangs
        g.translate(0, bh);
        g.scale(1, -1);
        drawWhole(g, bw, bh, d.rows, d.rows.length, { grid: '', over: true, border: BORDER, cloth, upTo: k * d.rows.length });
        g.restore();
      } else {
        done ??= paint(d.rows.length);
        if (done.width) {
          const slices = 90, sh = done.height / slices;
          for (let i = 0; i < slices; i++) {
            const q = i / slices, sw = Math.sin(t * 1.9 - q * 7) * 5 * q;
            // flipped, like the one that was growing a moment ago
            g.drawImage(done, 0, done.height - (i + 1) * sh, done.width, sh, x + sw, y + q * bh, bw, bh / slices + 0.8);
          }
        }
      }
      words(g, `${Math.round(k * d.rows.length)} days`, w / 2, h * 0.045, w * 0.8, w * 0.05, { font: F, color: '#5b3a2a', lines: 1 });
      caption(g, w, h, t, cap, 5.6, { color: '#3b2318', y: 0.79 });
    });
  }

  // ---- 7. the books
  if (d.paid || d.owed) {
    const cap = `${d.paid === 1 ? `${c.him} paid one of his debts` : `${c.him} paid ${d.paid} of his debts`}.${d.owed ? ` He still owes you ${d.owed}. I know where he lives.` : ' He owes you nothing. I’ve checked twice. I didn’t believe it either.'}`;
    add('debts', 7, cap, (g, w, h, t) => {
      backdrop(g, w, h, '#33483f', '#1c2a24');
      g.strokeStyle = '#8d5f35';
      g.lineWidth = 14;
      g.strokeRect(w * 0.06, h * 0.1, w * 0.88, h * 0.62);
      const row = (label: string, n: number, y: number, from: number, color: string) => {
        words(g, label, w * 0.14, y, w * 0.5, w * 0.075, { font: F, align: 'left', lines: 1 });
        const shown = Math.min(n, 40), k = Math.max(0, (t - from) / 1.6);
        g.strokeStyle = color;
        g.lineWidth = 4;
        g.lineCap = 'round';
        for (let i = 0; i < shown; i++) {
          const a = Math.min(1, Math.max(0, k * shown - i));
          if (!a) continue;
          const five = i % 5 === 4, gx = w * 0.15 + (Math.floor(i / 5) % 5) * w * 0.145, gy = y + 26 + Math.floor(i / 25) * 52, x0 = five ? gx - 5 : gx + (i % 5) * 10, y0 = five ? gy + 30 : gy + rnd(i, 21) * 4;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (five ? 44 * a : (rnd(i, 22) - 0.5) * 5), five ? y0 - 26 * a : y0 + 34 * a); g.stroke();
        }
        g.globalAlpha = span(t, from + 1.2, from + 1.8);
        words(g, String(n), w * 0.8, y, w * 0.2, w * 0.1, { font: F, color, lines: 1 });
        g.globalAlpha = 1;
      };
      row('Paid', d.paid, h * 0.21, 0.5, '#f7ead2');
      row('Owed', d.owed, h * 0.46, 1.8, '#f0b3a6');
      caption(g, w, h, t, cap, 3.2, { y: 0.8 });
    });
  }

  // ---- 8. the end, which it isn't
  const credits = [`The curls: ${c.her}`, `The beard: ${c.him}`, 'Director, wool, lighting, tears: Foküs', 'One goose was told to fuck off during filming'];
  add('end', 10, `The end. Not really. Same two people next year. Credits: ${credits.join('. ')}.`, (g, w, h, t) => {
    backdrop(g, w, h, '#33204a', '#150b20');
    for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(255,240,210,${0.25 + 0.55 * Math.abs(Math.sin(t * 0.9 + k * 1.7))})`; g.beginPath(); g.arc(rnd(k, 31) * w, rnd(k, 32) * h * 0.7, 0.8 + rnd(k, 33) * 1.6, 0, 7); g.fill(); }
    g.save();
    g.globalAlpha = span(t, 0.3, 1);
    words(g, 'The end', w / 2, h * 0.17, w * 0.84, w * 0.17, { font: F, lines: 1 });
    g.restore();
    const cross = span(t, 1.9, 2.3);
    if (cross) { g.strokeStyle = '#d9485a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.2, h * 0.15); g.lineTo(w * (0.2 + 0.6 * cross), h * (0.15 - 0.022 * cross)); g.stroke(); }
    g.save();
    g.globalAlpha = span(t, 2.6, 3.2);
    words(g, 'Same two people next year', w / 2, h * 0.235, w * 0.84, w * 0.064, { font: F, color: GOLD, lines: 2 });
    g.restore();
    credits.forEach((x, i) => { g.save(); g.globalAlpha = span(t, 3.6 + i * 0.8, 4.2 + i * 0.8); words(g, x, w / 2, h * (0.31 + i * 0.045), w * 0.86, w * 0.043, { font: F, color: 'rgba(247,234,210,.86)', lines: 1 }); g.restore(); });
    fox(g, c.faces.laugh, w / 2, h * 0.86 + h * 0.4 * (1 - back((t - 1) / 0.8)), h * 0.34);
    g.fillStyle = '#150b20';
    g.fillRect(0, h * 0.855, w, h * 0.15);
  });
  return out;
}

function backdropBox(g: G, side: number) {
  const s = g.createLinearGradient(0, -side / 2, 0, side / 2);
  s.addColorStop(0, '#4a2230');
  s.addColorStop(1, '#7c3b34');
  g.fillStyle = s;
  g.fillRect(-side / 2, -side / 2, side, side);
}

/** Old film: a little grain, dark corners, and a jump now and then. */
export function projector(g: G, w: number, h: number, t: number, grain: HTMLCanvasElement | null) {
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, h * 0.72);
  v.addColorStop(0, 'rgba(20,8,26,0)');
  v.addColorStop(1, 'rgba(20,8,26,.42)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  if (grain?.width) {
    const f = Math.floor(t * 12);
    g.save();
    g.globalAlpha = 0.09;
    const ox = -rnd(f, 41) * 128, oy = -rnd(f, 42) * 128;
    for (let x = ox; x < w; x += 128) for (let y = oy; y < h; y += 128) g.drawImage(grain, x, y);
    g.restore();
  }
}
export function makeGrain(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (g) for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(Math.floor(rnd(i, 51) * 128), Math.floor(rnd(i, 52) * 128), 1, 1); }
  return c;
}
