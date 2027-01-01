import * as THREE from 'three';
import { letters } from './letters';
import { CAPS, FLAME, LATHE, SPH, TOR, TUBE, box, cone, cyl, glow, group, paint, put, rnd, sph, type G, type V } from './paint';
import { person, type Face, type Figure } from './people';

// The castle's big book, the old mole who reads every big book he finds, the
// club he left, and what a new scribe needs to make a book of her own.

type Lids = (h: G, at: V, r: number, skin: string, turn: number) => Face;
const VELVET = '#4a4047';
const PINK = '#ec8f9c';

/** a mole's head: velvet, a star on the end, and eyes he doesn't rely on */
function moleHead(h: G, lidded: Lids, o: { fur?: string; old?: boolean } = {}) {
  const fur = o.fur ?? VELVET;
  const m = paint(fur, 'fuzz');
  put(h, SPH(), m, [0, 0.33, 0], [0.35, 0.33, 0.36]);
  put(h, SPH(), m, [0, 0.27, 0.22], [0.2, 0.17, 0.26]);
  put(h, SPH(), paint(new THREE.Color(fur).multiplyScalar(1.15).getStyle(), 'fuzz'), [0, 0.23, 0.4], [0.11, 0.095, 0.13]);
  // twenty-two pink fingers round the end of his nose
  const star = group(h, [0, 0.235, 0.53]);
  sph(star, '#d9707f', [0, 0, 0], [0.05, 0.05, 0.03], undefined, 'skin');
  const t = paint(PINK, 'glaze', 0.3);
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2;
    const r = k % 2 ? 0.068 : 0.074;
    put(star, CAPS(0.0125, 0.05), t, [Math.cos(a) * r, Math.sin(a) * r, 0.004], 1, [0, 0, a - Math.PI / 2]);
  }
  const f = lidded(h, [0.115, 0.4, 0.315], 0.03, fur, 0.4);
  // big pink hands for digging, a tuft, and no ears to speak of
  if (o.old) {
    const w = paint('#efe9e0', 'fuzz');
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) put(h, SPH(), w, [s * (0.07 + k * 0.035), 0.465 + 0.022 * k - 0.012 * k * k, 0.3 - k * 0.02], [0.034, 0.024, 0.03], [0, 0, s * (0.2 + k * 0.25)]);
    for (let k = 0; k < 5; k++) sph(h, '#a49ca3', [-0.08 + k * 0.04, 0.66 + 0.02 * Math.sin(k * 2), -0.03 + 0.02 * (k % 2)], [0.05, 0.06, 0.05], undefined, 'fuzz');
    const wh = paint('#e8e2da', 'plain');
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) put(h, TUBE(`kwhisk${k}`, [[0, 0, 0], [0.12, 0.01 - 0.02 * k, -0.02], [0.24, -0.02 - 0.04 * k, -0.06]], 0.0045, 8), wh, [s * 0.09, 0.23 + 0.02 * k, 0.43], [s, 1, 1]);
  }
  return f;
}

function kreed(lidded: Lids, mop: boolean): Figure {
  const p = person({ cloth: '#5f6a3e', trim: '#4b5530', legs: '#4f4852', boots: '#3a2e2a', skin: VELVET, tall: 0.8, wide: 1.06, belly: 0.28, glove: '#e9a6ae', belt: null, sleeve: 'wide' });
  p.face = moleHead(p.head, lidded, { old: true });
  const t = p.top;
  // a steward's waistcoat from somebody much bigger, and nobody has asked whose
  // a steward's coat from somebody much bigger; the sleeves are wide because they were his
  put(t, SPH(), paint('#e3d8be', 'cloth'), [0, 1.0, 0.27], [0.17, 0.27, 0.12]);
  for (const s of [1, -1]) put(t, TUBE('klapel', [[0.09, 1.2, 0.27], [0.15, 1.02, 0.33], [0.16, 0.8, 0.37], [0.1, 0.62, 0.4]], 0.05, 14), paint('#4b5530', 'cloth'), [0, 0, 0], [s, 1, 1]);
  put(t, SPH(), paint('#7a2a30', 'cloth'), [0, 1.2, 0.3], [0.07, 0.05, 0.05]);
  for (const s of [1, -1]) put(t, SPH(), paint('#7a2a30', 'cloth'), [s * 0.06, 1.15, 0.32], [0.05, 0.08, 0.03], [0, 0, s * 0.5]);
  for (let k = 0; k < 4; k++) sph(t, '#c99a3a', [0.2, 0.84 - k * 0.12, 0.36], 0.026, undefined, 'metal');
  // keys to every door in the castle, and two that we haven't got
  const r = group(t, [0.43, 0.5, 0.18]);
  put(r, TOR(0.12), paint('#6b6670', 'metal'), [0, 0, 0], 0.08, [0, Math.PI / 2, 0]);
  for (let k = 0; k < 7; k++) {
    const a = -1.2 + k * 0.4;
    const q = group(r, [0, Math.sin(a) * 0.08 - 0.02, Math.cos(a) * 0.08], [a * 0.3, 0, 0]);
    cyl(q, k % 3 ? '#8a8490' : '#b8913f', [0, -0.07, 0], [0.012, 0.13, 0.012], undefined, 'metal');
    box(q, k % 3 ? '#8a8490' : '#b8913f', [0, -0.14, 0.015], [0.012, 0.03, 0.035], undefined, 'metal', 0.004);
  }
  // a pencil, in case something needs signing
  cyl(p.head, '#e0b24a', [0.27, 0.5, -0.08], [0.016, 0.3, 0.016], [0.4, 0, 1.2], 'wood');
  if (mop) {
    const g = new THREE.Group();
    cyl(g, '#9a7a52', [0, 0.38, 0], [0.024, 2.0, 0.024], undefined, 'wood');
    cyl(g, '#7a6a5a', [0, -0.6, 0], [0.05, 0.08, 0.05], undefined, 'metal');
    const s = paint('#cfc6b4', 'cloth');
    for (let k = 0; k < 16; k++) { const a = k * 0.39; put(g, TUBE(`mop${k % 4}`, [[0, 0, 0], [0.02, -0.12, 0.01], [0.05, -0.24, -0.01], [0.06, -0.33, 0.02]], 0.016, 8), s, [Math.cos(a) * 0.03, -0.6, Math.sin(a) * 0.03], 1, [0, -a, 0]); }
    p.weapon = { o: g, kind: 'spear' };
  }
  return p;
}

export const ledgerGuests = (lidded: Lids): Record<string, (i: number) => Figure> => ({
  /** he works here. Nobody hired him */
  kreed: () => kreed(lidded, true),
  /** ... with his hands free */
  kreedfree: () => kreed(lidded, false),
  /** the club that prayed to the moon from a hole, in their silver hats */
  moonmole: (i) => {
    const fur = ['#4f454c', '#5a4f53', '#463d45'][i % 3];
    const p = person({ cloth: '#6b6585', trim: '#c7c9d6', gown: true, sleeve: 'wide', skin: fur, tall: 0.78 + 0.04 * (i % 3), wide: 1.0, glove: '#e9a6ae', belt: '#c7c9d6' });
    p.face = moleHead(p.head, lidded, { fur });
    cone(p.head, '#d6dae4', [0, 0.84, -0.02], [0.2, 0.5, 0.2], [-0.08, 0, 0.05 * (i % 2 ? 1 : -1)], 'metal');
    put(p.head, TOR(0.2), paint('#b8bccb', 'metal'), [0, 0.6, -0.01], [0.21, 0.21, 0.18], [Math.PI / 2, 0, 0]);
    sph(p.head, '#fff4c8', [0, 1.1, 0.0], 0.04, undefined, 'glaze');
    return p;
  },
});

/** a page with lines of writing on it, and room for more or none */
function page(g: G, at: V, w: number, h: number, full: number, ink = '#5a4a3a', r: V = [-Math.PI / 2, 0, 0]) {
  const q = group(g, at, r);
  box(q, '#f4ead2', [0, 0, 0], [w, h, 0.01], undefined, 'plain', 0.004);
  const n = Math.floor((h - 0.06) / 0.035);
  for (let i = 0; i < Math.min(n, full); i++) box(q, ink, [-w * 0.04 + 0.02 * Math.sin(i * 3.1), h / 2 - 0.05 - i * 0.035, 0.007], [w * (0.72 - 0.16 * rnd(i, w * 10)), 0.008, 0.002], undefined, 'plain', 0.001);
  return q;
}
/** the Ledger, which is as big as a door */
function bigBook(g: G, at: V, s: number, o: { open?: boolean; full?: boolean; cover?: string } = {}) {
  const q = group(g, at, [0, 0, 0], s);
  const cover = o.cover ?? '#6d2a2e';
  if (!o.open) {
    box(q, cover, [0, 0.5, 0], [0.8, 1.0, 0.26], undefined, 'cloth', 0.03);
    box(q, '#efe3c5', [0.02, 0.5, 0], [0.76, 0.96, 0.22], undefined, 'plain', 0.01);
    for (const y of [0.2, 0.8]) box(q, '#c99a3a', [-0.4, y, 0], [0.04, 0.06, 0.27], undefined, 'metal', 0.01);
    box(q, '#c99a3a', [0, 0.5, 0.135], [0.34, 0.2, 0.01], undefined, 'metal', 0.01);
    return q;
  }
  for (const k of [1, -1]) {
    box(q, cover, [k * 0.42, 0.0, 0], [0.84, 0.04, 1.1], [0, 0, -k * 0.06], 'cloth', 0.02);
    for (let i = 0; i < 6; i++) box(q, '#ece0c0', [k * 0.41, 0.035 + i * 0.012, 0], [0.8, 0.012, 1.04], [0, 0, -k * (0.06 - i * 0.008)], 'plain', 0.003);
    page(q, [k * 0.41, 0.11, 0], 0.76, 1.0, o.full || k > 0 ? 40 : 18, '#5a4a3a', [-Math.PI / 2, 0, -k * 0.01]);
  }
  return q;
}

export const LEDGER_PROPS: Record<string, (g: G) => void> = {
  /** the Ledger on its stand, in the library */
  ledgerstand: (g) => {
    for (const s of [1, -1]) cyl(g, '#5d402f', [s * 0.35, 0.7, 0], [0.06, 1.4, 0.06], [0, 0, s * 0.08], 'wood');
    box(g, '#5d402f', [0, 1.35, 0.05], [1.3, 0.08, 0.9], [0.55, 0, 0], 'wood', 0.02);
    const b = group(g, [0, 1.42, 0.1], [0.55, 0, 0]);
    bigBook(b, [0, 0, 0], 1.3, { open: true });
  },
  /** ... on the kitchen table, with a candle */
  ledgertable: (g) => {
    box(g, '#a57b4b', [0, 0.82, 0], [2.0, 0.08, 1.0], undefined, 'wood', 0.02);
    for (const [x, z] of [[0.9, 0.42], [-0.9, 0.42], [0.9, -0.42], [-0.9, -0.42]]) cyl(g, '#8a6238', [x, 0.4, z], [0.05, 0.8, 0.05], undefined, 'wood');
    bigBook(g, [-0.15, 0.88, 0.05], 0.85, { open: true });
    put(g, LATHE('kcandle', [[0.06, 0], [0.06, 0.3], [0, 0.31]], 12), paint('#f3ead6', 'glaze'), [0.62, 0.86, -0.15]);
    put(g, FLAME(), glow('#ffd27a'), [0.62, 1.24, -0.15], [0.035, 0.07, 0.035]).name = 'flame';
    cyl(g, '#2a2228', [0.45, 0.9, 0.25], [0.06, 0.08, 0.06], undefined, 'glaze');
    put(g, TUBE('kquill', [[0, 0, 0], [0.05, 0.15, -0.02], [0.08, 0.32, -0.06]], 0.012, 8), paint('#f3efe6', 'fuzz'), [0.45, 0.94, 0.25]);
  },
  /** where it was this morning */
  emptytable: (g) => {
    box(g, '#a57b4b', [0, 0.82, 0], [2.0, 0.08, 1.0], undefined, 'wood', 0.02);
    for (const [x, z] of [[0.9, 0.42], [-0.9, 0.42], [0.9, -0.42], [-0.9, -0.42]]) cyl(g, '#8a6238', [x, 0.4, z], [0.05, 0.8, 0.05], undefined, 'wood');
    box(g, '#8f6b44', [-0.15, 0.865, 0.05], [1.05, 0.004, 0.68], undefined, 'plain', 0.001); // a clean square where it lay
    put(g, LATHE('kcandle', [[0.06, 0], [0.06, 0.08], [0, 0.09]], 12), paint('#f3ead6', 'glaze'), [0.62, 0.86, -0.15]);
  },
  /** everything he has ever been sent from the sea */
  postcard: (g) => {
    const q = group(g, [0, 0.5, 0], [0, 0, -0.08]);
    box(q, '#f7efdc', [0, 0, 0], [0.5, 0.34, 0.01], undefined, 'plain', 0.005);
    box(q, '#4d8fb0', [0.18, 0.1, 0.007], [0.07, 0.09, 0.003], undefined, 'plain', 0.002);
  },
  /** dinner for everybody who has ever lived here */
  plates: (g) => {
    for (let k = 0; k < 14; k++) cyl(g, k % 3 ? '#f1e4d2' : '#e6d6bf', [0.02 * Math.sin(k * 2.2), 0.03 + k * 0.045, 0.02 * Math.cos(k * 1.7)], [0.32, 0.03, 0.32], undefined, 'glaze');
    for (let k = 0; k < 9; k++) cyl(g, '#f1e4d2', [0.75 + 0.02 * Math.sin(k), 0.03 + k * 0.045, 0.1], [0.3, 0.03, 0.3], undefined, 'glaze');
    sph(g, '#c98a48', [0, 0.72, 0], [0.18, 0.08, 0.18], undefined, 'skin');
  },
  /** what the geese say we owe them */
  goosebill: (g) => {
    const q = group(g, [0, 0.55, 0], [0, 0, 0.06]);
    box(q, '#f4ead2', [0, 0, 0], [0.42, 0.62, 0.01], undefined, 'plain', 0.004);
    letters(q, 'OWED_999', [0, 0.12, 0.008], 0.014, '#3a2620');
    for (let i = 0; i < 5; i++) box(q, '#7a6a58', [0, -0.08 - i * 0.04, 0.007], [0.3, 0.008, 0.002], undefined, 'plain', 0.001);
  },
  /** he wrote it on there himself */
  notledger: (g) => {
    box(g, '#a88a5c', [0, 0.4, 0], [1.2, 0.8, 0.8], undefined, 'wood', 0.02);
    for (const y of [0.12, 0.68]) box(g, '#8a6e48', [0, y, 0.405], [1.22, 0.07, 0.02], undefined, 'wood', 0.01);
    letters(g, 'NOT THE_LEDGER', [0, 0.42, 0.42], 0.03, '#2a1c16');
  },
  /** ... open */
  notledgeropen: (g) => {
    box(g, '#a88a5c', [0, 0.3, 0], [1.2, 0.6, 0.8], undefined, 'wood', 0.02);
    box(g, '#3a2c22', [0, 0.6, 0], [1.08, 0.02, 0.68], undefined, 'plain', 0.01);
    box(g, '#a88a5c', [0, 0.72, -0.47], [1.2, 0.04, 0.8], [1.25, 0, 0], 'wood', 0.02);
    letters(g, 'NOT THE_LEDGER', [0, 0.32, 0.42], 0.03, '#2a1c16');
    bigBook(g, [0, 0.62, 0.05], 0.62, {});
  },
  /** the club's big book, where they keep the people who left */
  enemies: (g) => {
    const b = group(g, [0, 0.9, 0], [-0.25, 0, 0]);
    box(b, '#1e1a22', [0, 0, -0.04], [1.0, 1.2, 0.12], undefined, 'cloth', 0.03);
    box(b, '#f1e7cf', [0, 0, 0.03], [0.9, 1.1, 0.02], undefined, 'plain', 0.005);
    letters(b, 'ENEMIES', [0, 0.38, 0.045], 0.018, '#7a2a30');
    for (let i = 0; i < 4; i++) box(b, '#4a3e36', [0, 0.2 - i * 0.075, 0.042], [0.5 - 0.06 * (i % 2), 0.012, 0.002], undefined, 'plain', 0.001);
    letters(b, 'KREED', [0, -0.18, 0.045], 0.022, '#1e1a22');
    sph(b, '#e8eaf0', [0.36, 0.48, 0.05], [0.07, 0.07, 0.01], undefined, 'metal');
  },
  /** three hundred years of names */
  ledgerread: (g) => bigBook(g, [0, 0.02, 0], 1.0, { open: true, full: true }),
  /** the last line */
  lastline: (g) => {
    const q = page(g, [0, 0.95, 0], 1.0, 1.1, 22, '#5a4a3a', [-0.2, 0, 0]);
    letters(q, 'FOX LOST BOOK', [0.02, -0.36, 0.01], 0.0115, '#2a1c16');
  },
  /** his form, his handwriting, and official */
  sealform: (g) => {
    const q = group(g, [0, 0.62, 0], [0, 0, 0.04]);
    box(q, '#f4ead2', [0, 0, 0], [0.56, 0.76, 0.01], undefined, 'plain', 0.004);
    letters(q, 'SCRIBE', [0, 0.27, 0.008], 0.013, '#3a2620');
    for (let i = 0; i < 6; i++) box(q, '#7a6a58', [-0.02, 0.12 - i * 0.05, 0.007], [0.38 - 0.05 * (i % 3), 0.009, 0.002], undefined, 'plain', 0.001);
    sph(q, '#a8323c', [0.14, -0.29, 0.012], [0.075, 0.075, 0.02], undefined, 'glaze');
    for (const s of [1, -1]) box(q, '#a8323c', [0.14 + s * 0.03, -0.39, 0.01], [0.04, 0.12, 0.004], [0, 0, s * 0.3], 'cloth', 0.002);
  },
  /** everything that a book needs: leather, paper, thread and a needle */
  bookkit: (g) => {
    box(g, '#c9a878', [0, 0.06, 0], [1.4, 0.12, 0.95], undefined, 'plain', 0.02); // the box it came in
    for (let i = 0; i < 3; i++) box(g, ['#8a4a2c', '#6d3a26', '#a0623a'][i], [-0.32 + i * 0.03, 0.14 + i * 0.025, -0.05], [0.62, 0.02, 0.6], [0, 0.12 * i, 0], 'cloth', 0.01); // leather
    for (let i = 0; i < 6; i++) box(g, '#f4ecd8', [0.36, 0.13 + i * 0.012, -0.05], [0.46, 0.01, 0.6], [0, 0.04 * i, 0], 'plain', 0.002); // paper
    const sp = group(g, [0.12, 0.2, 0.35]); // thread
    cyl(sp, '#a57b4b', [0, 0, 0], [0.07, 0.03, 0.07], [Math.PI / 2, 0, 0], 'wood');
    cyl(sp, '#e8d9b0', [0, 0, 0], [0.055, 0.12, 0.055], [Math.PI / 2, 0, 0], 'cloth');
    cyl(sp, '#a57b4b', [0, 0, 0.07], [0.07, 0.02, 0.07], [Math.PI / 2, 0, 0], 'wood');
    cyl(g, '#d3d9e1', [0.42, 0.22, 0.36], [0.012, 0.34, 0.012], [0, 0, Math.PI / 2 - 0.3], 'metal'); // needle
    put(g, TOR(0.3), paint('#d3d9e1', 'metal'), [0.26, 0.26, 0.36], 0.014, [0, Math.PI / 2, 0.3]);
  },
  /** ... tied up, for Tata to carry */
  bookparcel: (g) => {
    box(g, '#c9a878', [0, 0.25, 0], [1.1, 0.5, 0.75], undefined, 'plain', 0.02);
    const s = paint('#8a6238', 'cloth');
    put(g, CAPS(0.01, 1.1), s, [0, 0.505, 0], 1, [0, 0, Math.PI / 2]);
    put(g, CAPS(0.01, 0.75), s, [0, 0.505, 0], 1, [Math.PI / 2, 0, 0]);
    for (const k of [1, -1]) put(g, TOR(0.12), s, [k * 0.07, 0.53, 0], 0.06, [0, 0, k * 0.5]);
    sph(g, '#a8323c', [0.32, 0.36, 0.38], [0.05, 0.05, 0.012], undefined, 'glaze');
  },
  /** where her book goes, when it's finished */
  shelfribbon: (g) => {
    box(g, '#a57b4b', [0, 1.1, 0], [1.2, 0.08, 0.34], undefined, 'wood', 0.02);
    for (const s of [1, -1]) box(g, '#8a6238', [s * 0.45, 0.95, -0.08], [0.07, 0.26, 0.2], [0, 0, 0], 'wood', 0.01);
    for (const s of [1, -1]) box(g, '#8a6238', [s * 0.5, 1.3, 0], [0.06, 0.32, 0.26], undefined, 'wood', 0.01); // bookends, and nothing between them yet
    const r = paint('#c2343e', 'cloth');
    put(g, TOR(0.22), r, [-0.08, 1.28, 0.06], 0.09, [0, 0, 0]);
    put(g, TOR(0.22), r, [0.08, 1.28, 0.06], 0.09, [0, 0, 0]);
    for (const s of [1, -1]) put(g, CAPS(0.025, 0.24), r, [s * 0.06, 1.12, 0.07], 1, [0, 0, s * 0.3]);
  },
  /** the one she made */
  newbook: (g) => {
    box(g, '#8a4a2c', [0, 0.04, 0], [0.38, 0.08, 0.52], undefined, 'cloth', 0.02);
    box(g, '#f4ecd8', [0.01, 0.04, 0], [0.35, 0.065, 0.5], undefined, 'plain', 0.005);
    for (let k = 0; k < 5; k++) sph(g, '#e8d9b0', [-0.19, 0.04, -0.2 + k * 0.1], [0.01, 0.02, 0.01], undefined, 'cloth');
    put(g, CAPS(0.006, 0.6), paint('#a8323c', 'cloth'), [0.06, 0.085, 0.06], 1, [Math.PI / 2, 0.4, 0]);
  },
  /** the line, on the wall of his hole */
  pinnedline: (g) => {
    const q = group(g, [0, 1.3, 0]);
    box(q, '#5d402f', [0, 0, -0.02], [0.62, 0.46, 0.03], undefined, 'wood', 0.01);
    box(q, '#f4ead2', [0, 0, 0], [0.52, 0.36, 0.01], undefined, 'plain', 0.003);
    letters(q, 'KREED DOES_NOT WORK_HERE', [0, 0.02, 0.008], 0.0075, '#2a1c16');
    sph(q, '#c99a3a', [0, 0.16, 0.012], 0.018, undefined, 'metal');
  },
  /** three spoons that nobody knew were missing */
  threespoons: (g) => {
    for (let k = 0; k < 3; k++) {
      const q = group(g, [0, 0.02, 0], [0, -0.45 + k * 0.45, 0]);
      cyl(q, '#c9ccd4', [0, 0, 0.17], [0.018, 0.32, 0.008], [Math.PI / 2, 0, 0], 'metal');
      sph(q, '#c9ccd4', [0, 0.01, -0.02], [0.06, 0.02, 0.085], undefined, 'metal');
    }
  },
  /** the good chair */
  goodchair: (g) => {
    box(g, '#7a3a42', [0, 0.45, 0], [0.62, 0.14, 0.6], undefined, 'cloth', 0.05);
    box(g, '#7a3a42', [0, 0.95, -0.27], [0.62, 0.9, 0.12], undefined, 'cloth', 0.05);
    for (const [x, z] of [[0.26, 0.24], [-0.26, 0.24], [0.26, -0.24], [-0.26, -0.24]]) cyl(g, '#5d3b28', [x, 0.2, z], [0.04, 0.4, 0.04], undefined, 'wood');
    for (const s of [1, -1]) sph(g, '#c99a3a', [s * 0.3, 1.38, -0.27], 0.04, undefined, 'metal');
  },
  /** what the moles thought the moon would look like */
  holemoon: (g) => {
    put(g, SPH(), glow('#fff4c8', 0.9), [0, 2.6, -0.6], [0.42, 0.42, 0.05]);
    put(g, SPH(), glow('#fff4c8', 0.12), [0, 2.6, -0.62], [0.9, 0.9, 0.05]);
  },
};
export const LEDGER_TALL: Record<string, number> = { ledgerstand: 1.9, enemies: 1.6, lastline: 1.4, shelfribbon: 1.4, pinnedline: 1.6, goodchair: 1.4, holemoon: 3.1 };
