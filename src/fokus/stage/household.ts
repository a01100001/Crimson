import * as THREE from 'three';
import { CAPS, DRAPE, HALF, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, rnd, sph, type G, type V } from './paint';
import { face, hairCap, person, type Face, type Figure, type Look } from './people';

// The people next door and upstairs: each of them is always holding the same
// thing. And two who would rather not have been seen.

type Lids = (h: G, at: V, r: number, skin: string, turn: number) => Face;
/** short hair that somebody has looked after */
const crop = (h: G, c: string, r = 0.36, n = 34, top = 0.82) => { hairCap(h, c, [0.4, 0.39, 0.39]); for (let i = 0; i < n; i++) { const k = i / (n - 1), a = i * 2.39996, q = r * Math.sqrt(k); put(h, SPH(), paint(c, 'fuzz', 0.7), [Math.cos(a) * q, top - q * q * 1.2, Math.sin(a) * q * 0.9 + 0.02], 0.075); } };
const held = (p: Figure, make: (g: G) => void) => { const o = new THREE.Group(); make(o); p.off = { o, kind: 'plate' }; };
const man = (o: Look, f: Parameters<typeof face>[1]) => { const p = person(o); p.face = face(p.head, f); return p; };
/** wool, with sleeves: hangs from its shoulders at the origin */
/** what? `on`: with them, or without */
function listener(on: boolean): Figure {
  const p = man({ cloth: '#2b2932', trim: '#1f1d26', legs: '#8b909c', boots: '#4a3a34', skin: '#e2b48f', tall: 1.06, wide: 1.0, belt: null }, { skin: '#e2b48f', brow: '#241a22', nose: 1.1, cheeks: '#d98a6e' });
  hairCap(p.head, '#241a22', [0.42, 0.42, 0.4]);
  for (let i = 0; i < 120; i++) { const k = i / 119, a = i * 2.39996, y = 0.92 - k * 0.85, r = 0.3 + 0.2 * Math.sin(Math.min(1, k * 1.4) * 1.7), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85 - 0.06; if (z > 0.08 && Math.abs(x) < 0.36 && y < 0.66) continue; put(p.head, SPH(), paint(i % 3 ? '#241a22' : '#382833', 'fuzz', 0.6), [x, y, z], 0.085 + 0.02 * Math.sin(i * 5)); }
  if (!on) { // so that's what they look like
    for (const s of [1, -1]) { const e = group(p.head, [s * 0.52, 0.33, 0.06], [0, s * 0.45, -s * 0.12], 1.35); put(e, SPH(), paint('#e8a98c', 'skin'), [s * 0.05, 0, 0], [0.13, 0.19, 0.06]); put(e, SPH(), paint('#d98a76', 'skin'), [s * 0.055, -0.005, 0.03], [0.08, 0.125, 0.045]); }
    return p;
  }
  put(p.head, TOR(0.05, Math.PI), paint('#d9dde4', 'metal', 0.25), [0, 0.42, 0.02], [0.56, 0.62, 0.8]);
  for (const s of [1, -1]) { put(p.head, CAPS(0.13, 0.05), paint('#e2574c', 'glaze', 0.2), [s * 0.53, 0.35, 0.03], [1, 1.25, 1.2], [0, 0, Math.PI / 2]); put(p.head, TOR(0.3), paint('#1f1d26', 'cloth'), [s * 0.46, 0.35, 0.03], [0.14, 0.17, 0.2], [0, Math.PI / 2, 0]); }
  for (let k = 0; k < 3; k++) { const q = group(p.head, [0.78 + k * 0.16, 0.62 + k * 0.2, 0.1], [0, 0, -0.15 + k * 0.1], 0.9 - k * 0.12); sph(q, '#ffd24a', [0, 0, 0], [0.055, 0.042, 0.03]); cyl(q, '#ffd24a', [0.045, 0.12, 0], [0.011, 0.24, 0.011]); box(q, '#ffd24a', [0.085, 0.22, 0], [0.09, 0.03, 0.015], [0, 0, -0.4]); }
  return p;
}

export const cardigan = (g: G, c: string, at: V, s = 1, r: V = [0, 0, 0]) => {
  const q = group(g, at, r, s), m = paint(c, 'cloth');
  put(q, DRAPE('cardi', [[0.15, 0], [0.19, -0.1], [0.2, -0.3], [0.21, -0.42]], 6, 0.05), m, [0, 0, 0], [1, 1, 0.5]);
  for (const x of [1, -1]) put(q, CAPS(0.05, 0.26), m, [x * 0.21, -0.17, 0], 1, [0, 0, x * 0.3]);
  for (let k = 0; k < 4; k++) sph(q, '#fff6ea', [0, -0.08 - k * 0.09, 0.105], 0.014, undefined, 'glaze');
};
const WOOLS = ['#ff9ad5', '#7fb0a4', '#e8b04a', '#8a78b8', '#d2604f'];
/** steam: where it starts, and how much of it */
const steam = (g: G, at: V, n = 7, s = 1) => { for (let k = 0; k < n; k++) put(g, SPH(), glow('#ffffff', 0.26 - k * 0.026), [at[0] + 0.05 * Math.sin(k * 1.9) * s, at[1] + k * 0.085 * s, at[2]], (0.045 + k * 0.018) * s); };

/** a kettle who teaches */
function professor(lidded: Lids): Figure {
  const c = '#6fc7d0', d = '#4a9aa8', p = person({ cloth: '#7a5b45', trim: '#5b4032', legs: '#4a3d3a', boots: '#3a2a24', tall: 0.98, wide: 0.96, glove: c, belt: null }), h = p.head;
  put(h, LATHE('profpot', [[0, 0], [0.36, 0], [0.42, 0.06], [0.43, 0.2], [0.36, 0.42], [0.24, 0.55], [0.2, 0.57]], 40), paint(c, 'glaze', 0.2), [0, 0.03, 0]);
  put(h, LATHE('proflid', [[0.21, 0], [0.22, 0.02], [0.15, 0.09], [0.04, 0.12], [0, 0.12]], 30), paint(d, 'glaze', 0.2), [0.02, 0.61, 0], 1, [0, 0, -0.12]);
  sph(h, '#5b3f56', [0.035, 0.76, 0], 0.045, undefined, 'glaze');
  put(h, TUBE('profspout', [[0.34, 0.16, 0], [0.52, 0.2, 0], [0.58, 0.36, 0], [0.7, 0.44, 0]], 0.062, 22), paint(c, 'glaze', 0.2));
  put(h, TUBE('profgrip', [[-0.34, 0.44, 0], [-0.56, 0.46, 0], [-0.6, 0.28, 0], [-0.4, 0.14, 0]], 0.04, 24), paint('#5b3f56', 'plain'));
  put(h, TOR(0.05), paint('#f3ecdf', 'glaze', 0.25), [0, 0.2, 0], [0.432, 0.432, 0.6], [Math.PI / 2, 0, 0]);
  p.face = lidded(h, [0.13, 0.33, 0.35], 0.085, c, 0.25);
  for (const s of [1, -1]) put(h, TOR(0.08), paint('#2b2832', 'glaze', 0.3), [s * 0.14, 0.33, 0.41], [0.105, 0.105, 0.12], [0, s * 0.25, 0]);
  box(h, '#2b2832', [0, 0.34, 0.44], [0.08, 0.018, 0.018], undefined, 'glaze', 0.006);
  for (const s of [1, -1]) put(h, TUBE('proftache', [[0, 0, 0], [0.07, 0.025, 0], [0.15, -0.02, -0.03]], 0.022), paint('#5b3f56', 'fuzz'), [0, 0.19, 0.43], [s, 1, 1]);
  steam(h, [0.74, 0.5, 0], 8, 1.2);
  // a tie, for the subject of steam
  box(p.top, '#a8323c', [0, 1.08, 0.33], [0.07, 0.32, 0.03], [-0.16, 0, 0], 'cloth', 0.012);
  p.h += 0.1;
  return p;
}
/** a duchess. It rains a little wherever she is */
function duchess(lidded: Lids): Figure {
  const p = person({ cloth: '#5d7f92', trim: '#cfe3e8', gown: true, wide: 0.94, sleeve: 'puff', belt: '#cfe3e8', skin: '#f3ecdf' }), h = p.head;
  put(h, SPH(), paint('#f3ecdf', 'skin'), [0, 0.34, 0], [0.31, 0.34, 0.3]);
  p.face = lidded(h, [0.12, 0.39, 0.22], 0.075, '#dcd3c6', 0.3);
  sph(h, '#e7dccb', [0, 0.31, 0.3], [0.04, 0.045, 0.05], undefined, 'skin');
  put(h, TUBE('dlip', [[-0.05, 0, 0], [0, 0.012, 0.01], [0.05, 0, 0]], 0.016), paint('#b5566a', 'plain'), [0, 0.2, 0.275]);
  for (const s of [1, -1]) { put(h, SPH(), paint('#8fa0a8', 'fuzz'), [s * 0.29, 0.32, -0.03], [0.09, 0.24, 0.16]); sph(h, '#cfe3e8', [s * 0.31, 0.12, 0.08], 0.03, undefined, 'glaze', 0.05); }
  // a hat with a pond on it
  put(h, LATHE('dhat', [[0.6, -0.12], [0.58, -0.08], [0.36, 0.02], [0.3, 0.14], [0.2, 0.21], [0, 0.23]], 36), paint('#7d9fae', 'cloth'), [0, 0.66, -0.02], 1, [-0.12, 0, 0]);
  for (let k = 0; k < 9; k++) sph(h, '#cfe3e8', [Math.sin(k * 0.7) * 0.36, 0.72 + 0.03 * (k % 2), Math.cos(k * 0.7) * 0.34], 0.045 + 0.012 * (k % 3), undefined, 'glaze', 0.05);
  for (let k = 0; k < 12; k++) put(h, SPH(), paint('#a9dcf2', 'glaze', 0.05), [Math.sin(k * 2.4) * (0.42 + 0.14 * rnd(k, 3)), 0.44 - 0.75 * rnd(k, 5), Math.cos(k * 2.4) * 0.42], [0.016, 0.034, 0.016]);
  p.h += 0.1;
  return p;
}
/** stuffed, tied at both ends, and very polite */
function osban(lidded: Lids): Figure {
  const c = '#c98a52', p = person({ cloth: c, trim: c, legs: c, boots: '#8a4a34', skin: c, glove: c, tall: 0.62, wide: 0.7, belt: null, headScale: 0.9 }), h = p.head;
  p.top.children.forEach((x) => { if (x !== h && !p.arms.some((a) => a.up === x)) x.visible = false; });
  put(p.top, SPH(), paint(c, 'skin'), [0, 0.62, 0], [0.34, 0.4, 0.3]);
  put(h, SPH(), paint(c, 'skin'), [0, 0.12, 0.0], [0.33, 0.42, 0.3]);
  put(p.top, TOR(0.07), paint('#8f5a34', 'cloth'), [0, 0.76, 0], [0.335, 0.3, 0.4], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 6; k++) cone(h, '#e0ab72', [Math.sin(k * 1.05) * 0.06, 0.58, Math.cos(k * 1.05) * 0.06], [0.05, 0.16, 0.05], [Math.cos(k * 1.05) * 0.5, 0, -Math.sin(k * 1.05) * 0.5], 'skin');
  for (let k = 0; k < 26; k++) { const a = k * 2.4, y = -0.24 + 0.72 * (k / 25), r = 1.02 * Math.sqrt(Math.max(0.02, 1 - ((y - 0.12) / 0.42) ** 2)); if (Math.cos(a) > 0.5 && y > 0 && y < 0.36) continue; sph(h, ['#79c267', '#fff0d2', '#e2574c'][k % 3], [Math.sin(a) * 0.33 * r, y, Math.cos(a) * 0.3 * r], [0.022, 0.016, 0.014]); }
  p.face = lidded(h, [0.11, 0.22, 0.24], 0.07, c, 0.25);
  put(h, TUBE('osmouth', [[-0.06, 0.01, 0], [0, -0.015, 0.01], [0.06, 0.01, 0]], 0.013), paint('#5a2a1e', 'plain'), [0, 0.06, 0.305]);
  steam(h, [0, 0.72, 0], 6);
  p.h = 1.5;
  return p;
}

export const household = (lidded: Lids): Record<string, (i: number) => Figure> => ({
  /** you're cold */
  cardigans: () => {
    const p = person({ cloth: '#2f2a3a', trim: '#f2a7a0', gown: true, wide: 0.92, skin: '#f6cdb0', belt: null });
    p.face = face(p.head, { skin: '#f6cdb0', brow: '#b59a7e', iris: '#5f7f8a', lash: true, cheeks: '#f59a94', nose: 0.95 });
    hairCap(p.head, '#efe3cb', [0.43, 0.43, 0.41]);
    put(p.head, SPH(), paint('#efe3cb', 'fuzz', 0.6), [0, 0.2, -0.2], [0.42, 0.36, 0.24]);
    for (const s of [1, -1]) { put(p.head, SPH(), paint('#efe3cb', 'fuzz', 0.6), [s * 0.37, 0.24, 0.0], [0.1, 0.3, 0.16], [0, 0, s * 0.1]); put(p.head, SPH(), paint('#fbf4e4', 'fuzz', 0.6), [s * 0.17, 0.69, 0.22], [0.22, 0.09, 0.12], [0.5, 0, -s * 0.45]); sph(p.head, '#fdf8f8', [s * 0.38, 0.17, 0.1], 0.026, undefined, 'glaze'); }
    // white flowers, all over
    for (let k = 0; k < 26; k++) { const a = (k * 2.4) % 6.28, y = 0.16 + 1.0 * ((k * 0.618) % 1), r = y < 0.8 ? 0.55 - 0.15 * (y / 0.8) : 0.39 - 0.05 * (y - 0.8); const q = group(p.top, [Math.sin(a) * r * 0.92, y, Math.cos(a) * r * 0.88], [0, a, 0]); for (let j = 0; j < 5; j++) sph(q, '#fdf8f8', [Math.cos(j * 1.257) * 0.032, Math.sin(j * 1.257) * 0.032, 0], [0.024, 0.024, 0.01]); }
    // her glasses, where she can't find them
    put(p.top, TUBE('gcord', [[-0.17, 1.32, 0.16], [-0.11, 1.12, 0.36], [0, 1.02, 0.39], [0.11, 1.12, 0.36], [0.17, 1.32, 0.16]], 0.009), paint('#f2a7a0', 'glaze'));
    for (const s of [1, -1]) put(p.top, TOR(0.12), paint('#f2a7a0', 'glaze'), [s * 0.062, 1.0, 0.4], [0.052, 0.044, 0.06]);
    held(p, (g) => WOOLS.forEach((c, k) => cardigan(g, c, [0.0, 0.02 + k * 0.035, 0.03 + k * 0.045], 0.95 + k * 0.03, [0.1, 0, 0.04 * (k - 2)])));
    return p;
  },
  /** he knows a man */
  teaman: () => {
    const p = man({ cloth: '#24407e', trim: '#1b3166', legs: '#efe6d6', boots: '#5d3b28', skin: '#efb898', tall: 1.04, wide: 1.12, belly: 0.12, belt: '#5d3b28' }, { skin: '#efb898', brow: '#4a3b3a', nose: 1.35, cheeks: '#e8846a' });
    sph(p.head, '#ffe3d2', [-0.1, 0.66, 0.21], [0.07, 0.035, 0.03], [0.6, 0, 0.3], 'glaze', 0.2);
    for (let i = 0; i < 90; i++) { const a = -1.15 + 2.3 * rnd(i, 2), y = 0.2 - 0.19 * rnd(i, 7); if (Math.abs(a) < 0.3 && y > 0.13) continue; sph(p.head, '#a99a96', [Math.sin(a) * 0.31, y, 0.045 + Math.cos(a) * 0.285], 0.0085); }
    held(p, (g) => { put(g, LATHE('saucer', [[0, 0], [0.1, 0], [0.17, 0.03]], 26), paint('#eef4fa', 'glaze', 0.15)); put(g, LATHE('teaglass', [[0, 0.02], [0.06, 0.02], [0.075, 0.07], [0.05, 0.13], [0.07, 0.21], [0.075, 0.24]], 26), paint('#c8452c', 'glaze', 0.08), [0, 0, 0], 1.15); put(g, TOR(0.1), paint('#eef4fa', 'glaze', 0.1), [0, 0.275, 0], [0.086, 0.086, 0.08], [Math.PI / 2, 0, 0]); steam(g, [0, 0.33, 0], 5, 0.8); });
    return p;
  },
  /** nobody has ever seen a crease on him */
  pressed: () => {
    const p = man({ cloth: '#fbf9f6', trim: '#ece6de', legs: '#34405e', boots: '#f7f4ee', skin: '#f2c4a4', tall: 1.05, wide: 0.92, belt: '#6b4632' }, { skin: '#f2c4a4', brow: '#2a2226', nose: 1.05, cheeks: '#e59a86' });
    crop(p.head, '#2a2226', 0.35, 44);
    for (let i = 0; i < 110; i++) { const a = -1.3 + 2.6 * rnd(i, 12), y = 0.2 - 0.2 * rnd(i, 17); if (Math.abs(a) < 0.3 && y > 0.12) continue; sph(p.head, '#7d6462', [Math.sin(a) * 0.312, y, 0.045 + Math.cos(a) * 0.285], 0.0075); }
    // the creases are where he put them
    for (const s of [1, -1]) { box(p.top, '#e2dad0', [s * 0.17, 1.0, 0.335], [0.012, 0.44, 0.012], [-0.09, 0, 0], 'cloth', 0.004); p.legs.forEach((l) => box(l, '#46547a', [0, -0.24, 0.112], [0.012, 0.36, 0.012], undefined, 'cloth', 0.004)); cone(p.top, '#ffffff', [s * 0.085, 1.4, 0.21], [0.075, 0.13, 0.035], [0, 0, s * 2.2], 'cloth'); }
    for (let k = 0; k < 4; k++) sph(p.top, '#b9743c', [0, 1.2 - k * 0.12, 0.31 + k * 0.012], 0.016, undefined, 'glaze');
    return p;
  },
  headphones: () => listener(true),
  bareears: () => listener(false),
  /** eat */
  griller: () => {
    const p = man({ cloth: '#d8283a', trim: '#27305e', legs: '#8b8d96', boots: '#23202c', skin: '#dba57f', tall: 1.0, wide: 1.1, belly: 0.16, belt: null }, { skin: '#dba57f', brow: '#b9b4c2', beard: '#f4f2f6', nose: 1.3, cheeks: '#d98068' });
    crop(p.head, '#eceaf0', 0.36, 44);
    for (const s of [1, -1]) { put(p.head, TOR(0.09), paint('#2b2832', 'glaze', 0.3), [s * 0.115, 0.3, 0.375], [0.092, 0.062, 0.08], [0.25, s * 0.25, 0]); box(p.head, '#2b2832', [s * 0.27, 0.34, 0.26], [0.02, 0.015, 0.24], [0, s * 0.4, 0], 'glaze', 0.005); }
    box(p.head, '#2b2832', [0, 0.31, 0.4], [0.06, 0.014, 0.014], undefined, 'glaze', 0.005);
    // an apron that has seen things
    box(p.top, '#fbf6ea', [0, 0.72, 0.42], [0.56, 0.66, 0.02], [-0.04, 0, 0], 'cloth', 0.01);
    for (const [x, y] of [[-0.12, 0.6], [0.15, 0.82], [0.05, 0.5]]) sph(p.top, '#b5693c', [x, y, 0.435], [0.045, 0.03, 0.006]);
    held(p, (g) => { const q = group(g, [0, 0.1, 0.06], [0, 0, 0.12]); put(q, CAPS(0.12, 0.26), paint('#f0c27c', 'skin'), [0, 0, 0], [1, 1, 0.85], [0, 0, Math.PI / 2]); for (let k = 0; k < 9; k++) sph(q, ['#79c267', '#b5693c', '#ef5a5a'][k % 3], [-0.2 + k * 0.05, 0.1 + 0.02 * (k % 2), 0.02], [0.05, 0.035, 0.07]); });
    return p;
  },
  /** in charge of the pot */
  stewer: () => {
    const p = person({ cloth: '#5c1f45', trim: '#cfd6e6', gown: true, sleeve: 'wide', wide: 0.94, skin: '#f0c3a2', belt: '#cfd6e6' });
    p.face = face(p.head, { skin: '#f0c3a2', brow: '#3b2019', lash: true, cheeks: '#e59078', nose: 0.95 });
    const m = paint('#4a271d', 'fuzz', 0.5);
    hairCap(p.head, '#4a271d', [0.425, 0.43, 0.41]);
    put(p.head, SPH(), m, [0, 0.0, -0.24], [0.44, 0.66, 0.2]);
    for (const s of [1, -1]) { put(p.head, SPH(), m, [s * 0.36, 0.06, 0.0], [0.11, 0.48, 0.16], [0, 0, s * 0.06]); put(p.head, SPH(), m, [s * 0.18, 0.68, 0.22], [0.21, 0.08, 0.11], [0.5, 0, -s * 0.5]); sph(p.head, '#eef2fa', [s * 0.38, 0.16, 0.12], [0.022, 0.05, 0.022], undefined, 'metal'); }
    for (let k = 0; k < 13; k++) sph(p.top, '#eef2fa', [Math.sin((k - 6) * 0.17) * 0.27, 1.3 - 0.18 * Math.cos((k - 6) * 0.24), 0.26 + 0.09 * Math.cos((k - 6) * 0.24)], 0.022, undefined, 'metal');
    for (let k = 0; k < 5; k++) sph(p.top, '#eef2fa', [0, 0.98 - k * 0.14, 0.37 + k * 0.02], 0.024, undefined, 'metal');
    held(p, (g) => { cyl(g, '#a5714e', [0, 0.12, 0.08], [0.018, 0.62, 0.018], [0.5, 0, 0], 'wood'); sph(g, '#a5714e', [0, 0.38, 0.23], [0.07, 0.09, 0.035], [0.5, 0, 0], 'wood'); });
    return p;
  },
  /** she's brought her own pen */
  notetaker: () => {
    const p = person({ cloth: '#dcb98c', trim: '#bd9766', legs: '#dcb98c', boots: '#f6efe4', skin: '#f7cfae', wide: 0.96, tall: 0.98, belt: '#8a5f3c' });
    p.face = face(p.head, { skin: '#f7cfae', brow: '#1f1720', lash: true, cheeks: '#ff8f97', nose: 0.85, shape: [0.4, 0.38, 0.35] });
    for (const s of [1, -1]) sph(p.head, '#f7cfae', [s * 0.21, 0.25, 0.19], [0.13, 0.12, 0.13], undefined, 'skin');
    const m = paint('#1f1720', 'fuzz', 0.5);
    hairCap(p.head, '#1f1720', [0.425, 0.42, 0.4]);
    sph(p.head, '#1f1720', [0, 0.93, -0.06], [0.17, 0.14, 0.16], undefined, 'fuzz');
    for (const s of [1, -1]) put(p.head, SPH(), m, [s * 0.37, 0.24, -0.02], [0.08, 0.28, 0.14], [0, 0, s * 0.05]);
    // a coat with a collar, because it's that sort of evening
    for (const s of [1, -1]) box(p.top, '#c9a272', [s * 0.12, 1.2, 0.31], [0.13, 0.3, 0.03], [-0.2, s * 0.35, -s * 0.3], 'cloth', 0.012);
    held(p, (g) => { const q = group(g, [0, 0.12, 0.05], [-0.5, 0, 0]); box(q, '#7d2f3f', [0, 0, -0.02], [0.34, 0.44, 0.03], undefined, 'cloth', 0.01); box(q, '#fbf6ea', [0, 0, 0.005], [0.3, 0.4, 0.03], undefined, 'plain', 0.006); for (let k = 0; k < 6; k++) box(q, '#8a7a88', [0, 0.14 - k * 0.055, 0.022], [0.22, 0.01, 0.004]); cyl(q, '#e2574c', [0.12, 0.06, 0.07], [0.014, 0.34, 0.014], [0.5, 0, -0.5]); });
    return p;
  },
  osban: () => osban(lidded),
  professor: () => professor(lidded),
  duchess: () => duchess(lidded),
});
void HALF; void geo;
