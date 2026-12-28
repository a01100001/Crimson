import * as THREE from 'three';
import { ANIMALS, type Beast } from './animals';
import { CAPS, DRAPE, HALF, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, group, paint, put, sph, type G, type V } from './paint';
import { DAY_STRAYS, dayGuests } from './guests-days';
import { slowGuests } from './guests-slow';
import { household } from './household';
import { laundryPeople, laundryStrays } from './laundry';
import { queue, waiting } from './queue';
import { SOCKS } from './left-sock';
import { LATE_STRAYS, witness } from './guests-late';
import { ledgerGuests } from './ledger';
import { hairCap, helmet, person, plates, type Face, type Figure, type Mood } from './people';

// People who turned up at the restaurant, and what Sir Dent wore to get in.

const steel = (p: Figure) => plates(p, '#b4bbc7', { cloth: '#3f6b9a', mark: 'chevron', ink: '#f3e8d2' });
const DENT = { trim: '#f3e8d2', legs: '#45506b', boots: '#8b93a2', sleeve: 'steel' as const, glove: '#a9b0bb', tall: 1.06, wide: 0.92, belt: null };
const bowler = (h: G, c: string, band: string, at: V, s = 1) => {
  const q = group(h, at, [-0.1, 0, 0.08], s);
  put(q, LATHE('bowler', [[0.36, 0.03], [0.37, 0.0], [0.27, 0.0], [0.25, 0.04], [0.245, 0.16], [0.2, 0.25], [0.1, 0.29], [0, 0.295]], 30), paint(c, 'fuzz', 0.7));
  put(q, TOR(0.12), paint(band, 'cloth'), [0, 0.05, 0], [0.25, 0.25, 0.28], [Math.PI / 2, 0, 0]);
  return q;
};
const topHat = (h: G, at: V) => {
  const q = group(h, at, [-0.12, 0, -0.1]);
  put(q, LATHE('tophat', [[0.42, 0.05], [0.44, 0.02], [0.3, 0.0], [0.27, 0.03], [0.25, 0.3], [0.29, 0.5], [0, 0.51]], 30), paint('#241f2a', 'fuzz', 0.55));
  put(q, TOR(0.14), paint('#a8323c', 'cloth'), [0, 0.09, 0], [0.265, 0.265, 0.3], [Math.PI / 2, 0, 0]);
};
/** eyes on short lids, for heads that aren't people */
const lidded = (h: G, at: V, r: number, skin: string, turn: number): Face => {
  const lids: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const e = group(h, [at[0] * s, at[1], at[2]], [0, turn * s, 0]);
    put(e, SPH(), paint('#fdfbf6', 'glaze', 0.12), [0, 0, 0], r);
    put(e, SPH(), paint('#16121a', 'glaze', 0.05), [0, 0, r * 0.5], [r * 0.56, r * 0.6, r * 0.58]);
    put(e, SPH(), paint('#ffffff', 'glaze', 0.05), [-r * 0.22, r * 0.28, r * 0.98], r * 0.12);
    const l = group(e);
    put(l, HALF(), paint(new THREE.Color(skin).multiplyScalar(0.86).getStyle(), 'glaze', 0.35), [0, 0, 0], r * 1.09);
    lids.push(l);
  }
  let base = 0.1;
  const M: Partial<Record<Mood, number>> = { sleep: 1, laugh: 0.75, happy: 0.35, smug: 0.42, cross: 0.4, scared: -0.1, cry: 0.6, sad: 0.45 };
  const f: Face = { set: (m) => { base = M[m] ?? 0.1; f.blink(0); }, blink: (k) => lids.forEach((l) => (l.rotation.x = -1.3 + Math.max(base, k) * 1.45)) };
  f.set('calm');
  return f;
};

export const GUESTS: Record<string, (i: number) => Figure> = {
  /** he has a booking */
  fishguest: () => {
    const p = person({ cloth: '#4b5a63', trim: '#c9b28a', legs: '#39434b', boots: '#241f2a', tall: 0.96, wide: 0.96, belly: 0.1, glove: '#8fb4c9', belt: null });
    const h = p.head;
    const c = '#8fb4c9';
    const m = paint(c, 'glaze', 0.28);
    put(h, SPH(), m, [0, 0.33, 0], [0.33, 0.43, 0.36]);
    put(h, SPH(), paint('#dfe9ea', 'glaze', 0.3), [0, 0.2, 0.07], [0.29, 0.29, 0.31]);
    for (let r = 0; r < 4; r++) for (let k = -3; k <= 3; k++) { // scales, going round the back
      const a = Math.PI + (k + (r % 2) * 0.5) * 0.36;
      put(h, SPH(), paint(r % 2 ? '#7da4ba' : '#9cc0d2', 'glaze', 0.25), [Math.sin(a) * 0.32, 0.18 + r * 0.12, Math.cos(a) * 0.34], [0.075, 0.07, 0.03], [0, a, 0]);
    }
    const lip = paint('#d98a92', 'glaze', 0.3);
    put(h, TOR(0.2), lip, [0, 0.13, 0.355], [0.115, 0.07, 0.12]);
    put(h, SPH(), paint('#5a2a36', 'plain'), [0, 0.13, 0.35], [0.085, 0.035, 0.03]);
    for (const s of [1, -1]) {
      for (let k = 0; k < 3; k++) put(h, TUBE('gill', [[0, 0.09, 0], [0.025, 0, 0.012], [0, -0.09, 0]], 0.009), paint('#5f8397', 'glaze'), [s * (0.3 - k * 0.012), 0.2, 0.13 - k * 0.055], [s, 1, 1], [0, s * 0.9, 0]);
      const fin = group(h, [s * 0.32, 0.3, -0.08], [0, s * -0.3, s * -0.5]);
      put(fin, geo('earfin', () => { const q = new THREE.Shape(); q.moveTo(0, -0.1); q.quadraticCurveTo(0.2, -0.16, 0.26, 0.02); q.quadraticCurveTo(0.24, 0.16, 0.18, 0.2); q.quadraticCurveTo(0.08, 0.12, 0, 0.1); return new THREE.ExtrudeGeometry(q, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }); }), paint('#6f97ad', 'glaze', 0.3), [0, 0, 0], [s, 1, 1]);
    }
    p.face = lidded(h, [0.24, 0.43, 0.2], 0.12, c, 0.75);
    bowler(h, '#2b2832', '#7d2f3f', [0, 0.69, -0.02], 0.92);
    // a proper collar and tie
    for (const s of [1, -1]) cone(p.top, '#fbf8f0', [s * 0.09, 1.25, 0.27], [0.09, 0.16, 0.04], [0, 0, s * 2.2], 'cloth');
    box(p.top, '#7d2f3f', [0, 1.02, 0.36], [0.085, 0.4, 0.03], [-0.12, 0, 0], 'cloth', 0.012);
    return p;
  },
  /** Sir Dent as a duke */
  dentduke: () => {
    const p = person({ cloth: '#5d2f58', ...DENT, trim: '#e0b24a' });
    steel(p);
    p.face = helmet(p.head, 0, '#b4bbc7', '#7fb2dd', true);
    topHat(p.head, [0, 0.72, 0]);
    p.h += 0.36;
    for (const s of [1, -1]) put(p.head, TUBE('duketash', [[0, 0, 0], [0.13, 0.035, -0.01], [0.24, -0.01, -0.05], [0.33, 0.09, -0.12]], 0.042), paint('#3a2620', 'fuzz'), [0, 0.2, 0.43], [s, 1, 1]);
    put(p.top, DRAPE('dukecape', [[0.29, 1.34], [0.45, 1.18], [0.5, 0.92], [0.56, 0.55], [0.62, 0.14]], 9, 0.08, Math.PI * 0.6, Math.PI * 0.8), paint('#5d2f58', 'cloth'), [0, 0, -0.02], [0.95, 1.06, 0.95]);
    return p;
  },
  /** Sir Dent as two children in a long coat, which is normally the other way round */
  dentcoat: () => {
    const p = person({ cloth: '#c9a36a', trim: '#a8824c', gown: true, tall: 1.2, wide: 0.92, boots: '#8b93a2', glove: '#a9b0bb', belt: '#8a6238' });
    p.face = helmet(p.head, 0, '#b4bbc7', '#7fb2dd', true);
    for (let k = 0; k < 6; k++) cyl(p.top, '#5d3b28', [0.04, 1.36 - k * 0.19, 0.31 + k * 0.028], [0.034, 0.02, 0.034], [Math.PI / 2, 0, 0], 'glaze');
    // a hat with a bobble
    put(p.head, HALF(), paint('#d2454c', 'cloth'), [0, 0.6, 0], [0.42, 0.34, 0.42]);
    for (let k = 0; k < 16; k++) sph(p.head, k % 2 ? '#fff1dc' : '#d2454c', [Math.sin(k * 0.3927) * 0.42, 0.6, Math.cos(k * 0.3927) * 0.42], [0.085, 0.065, 0.06], undefined, 'cloth');
    sph(p.head, '#fff1dc', [0, 0.97, 0], 0.11, undefined, 'fuzz');
    p.h += 0.2;
    // and a lollipop
    const st = new THREE.Group();
    cyl(st, '#fff6ea', [0, 0.1, 0], [0.014, 0.44, 0.014]);
    put(st, SPH(), paint('#e88aa2', 'glaze', 0.15), [0, 0.38, 0], [0.13, 0.13, 0.045]);
    put(st, TUBE('swirl', [[0, 0, 0], [0.04, 0.03, 0], [0.0, 0.07, 0], [-0.07, 0.01, 0], [0, -0.09, 0], [0.1, 0, 0]], 0.012, 40), paint('#fff6ea', 'glaze', 0.2), [0, 0.38, 0.044]);
    p.weapon = { o: st, kind: 'sword' };
    return p;
  },
  /** Sir Dent as somebody who's only here about the flowers */
  dentflorist: () => {
    const p = person({ cloth: '#3f6b9a', ...DENT });
    steel(p);
    p.face = helmet(p.head, 0, '#b4bbc7', '#7fb2dd', true);
    put(p.head, LATHE('sunhat', [[0.68, 0.58], [0.62, 0.62], [0.43, 0.64], [0.41, 0.74], [0.32, 0.9], [0, 0.94]], 32), paint('#e8cf8a', 'straw'));
    put(p.head, TOR(0.1), paint('#d98a92', 'cloth'), [0, 0.69, 0], [0.425, 0.425, 0.4], [Math.PI / 2, 0, 0]);
    put(p.top, DRAPE('dapron', [[0.43, 1.1], [0.47, 0.84], [0.5, 0.56], [0.53, 0.34]], 7, 0.05, -0.85, 1.7), paint('#6fa06a', 'cloth'), [0, 0, 0.02], [0.96, 1.05, 0.98]);
    const b = new THREE.Group();
    cone(b, '#fff1dc', [0, 0.02, 0.05], [0.17, 0.36, 0.17], [Math.PI, 0, 0], 'cloth');
    for (let k = 0; k < 13; k++) { const a = k * 2.4; const r = 0.055 * Math.sqrt(k); const at: V = [Math.sin(a) * r, 0.24 + 0.05 * Math.cos(k), 0.05 + Math.cos(a) * r]; for (let q = 0; q < 5; q++) sph(b, ['#d9404f', '#f7c9d4', '#f0cf6a'][k % 3], [at[0] + Math.sin(q * 1.257) * 0.045, at[1], at[2] + Math.cos(q * 1.257) * 0.045], 0.036, undefined, 'cloth'); sph(b, '#e8b23a', [at[0], at[1] + 0.025, at[2]], 0.026); }
    p.off = { o: b, kind: 'plate' };
    return p;
  },
  /** Sir Dent as both of the people who have the table */
  dentboth: () => {
    const p = person({ cloth: '#e9a524', ...DENT, trim: '#d18f17' });
    p.face = helmet(p.head, 0, '#b4bbc7', '#7fb2dd', true);
    // her half
    put(p.top, DRAPE('halfdress', [[0.372, 1.0], [0.425, 0.72], [0.465, 0.55], [0.5, 0.38], [0.503, 0.35]], 8, 0.06, 0, Math.PI), paint('#f7ecd8', 'cloth'), [0, 0, 0], [0.95, 1.06, 0.84]);
    for (let i = 0; i < 9; i++) sph(p.top, '#d9404f', [0.13 + 0.1 * (i % 3), 0.5 + 0.12 * Math.floor(i / 3) + 0.03 * (i % 2), 0.41 - 0.05 * (i % 3)], [0.03, 0.036, 0.014], [0, 0.4, 0], 'cloth');
    const m = paint('#33211b', 'fuzz', 0.6);
    for (let k = 0; k < 34; k++) put(p.head, SPH(), m, [0.3 + 0.13 * Math.sin(k * 2.1) * (k < 16 ? 1 : 0.6) + (k < 16 ? -0.1 : 0.14), 0.86 - k * 0.032, -0.02 + 0.2 * Math.cos(k * 2.1)], 0.085);
    for (const q of [1, -1]) put(p.head, SPH(), paint('#fff6ea', 'cloth'), [0.2 + q * 0.1, 0.94, 0.22], [0.12, 0.055, 0.05], [0, 0, q * 0.5]);
    // his half
    const b = paint('#4a3024', 'fuzz', 0.7);
    for (let i = 0; i < 44; i++) { const a = 0.06 + 1.45 * ((i * 0.618) % 1); put(p.head, SPH(), i % 3 ? b : paint('#5c3e2e', 'fuzz', 0.7), [-0.43 * Math.sin(a), 0.2 - 0.3 * ((i * 0.37) % 1), 0.43 * Math.cos(a)], [0.075, 0.07, 0.055]); }
    for (let i = 0; i < 18; i++) put(p.head, SPH(), b, [-0.05 - 0.3 * ((i * 0.618) % 1), 0.8 - 0.1 * ((i * 0.618) % 1), -0.1 + 0.4 * ((i * 0.37) % 1)], 0.085);
    return p;
  },
  /** somebody we're not allowed to show, played by a turnip */
  turnipman: () => {
    const p = person({ cloth: '#5f8a4e', trim: '#e8dcb0', legs: '#6b5a4a', skin: '#f1e6ef', glove: '#f1e6ef', wide: 0.98 });
    const h = p.head;
    put(h, SPH(), paint('#f1e6ef', 'skin'), [0, 0.32, 0], [0.38, 0.36, 0.37]);
    put(h, SPH(), paint('#b86b9a', 'skin'), [0, 0.44, 0], [0.37, 0.28, 0.36]);
    for (let k = 0; k < 6; k++) put(h, SPH(), paint(k % 2 ? '#6fa355' : '#86b968', 'leaf'), [Math.sin(k * 1.05) * 0.1, 0.92, Math.cos(k * 1.05) * 0.1], [0.075, 0.27, 0.04], [Math.cos(k * 1.05) * 0.5, 0, -Math.sin(k * 1.05) * 0.5]);
    p.h += 0.25;
    return p;
  },
  /** ... and the small girl who had a toy fox */
  smallgirl: () => {
    const p = person({ cloth: '#d9707a', trim: '#fff1dc', legs: '#fff1dc', boots: '#a8323c', wide: 0.8, tall: 0.62, skin: '#dfa982', belt: null, headScale: 0.94 });
    const f = lidlessFace(p);
    p.face = f;
    const m = paint('#33211b', 'fuzz', 0.6); const m2 = paint('#452d23', 'fuzz', 0.6);
    hairCap(p.head, '#33211b', [0.425, 0.44, 0.41]);
    for (let i = 0; i < 190; i++) { const k = i / 189; const a = i * 2.39996; const y = 0.86 - k * 0.72; const r = 0.4 + 0.24 * Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.6); const x = Math.cos(a) * r; const z = Math.sin(a) * r * 0.85 - 0.06; if (z > 0.1 && Math.abs(x) < 0.36 && y < 0.74) continue; put(p.head, SPH(), i % 3 ? m : m2, [x, y, z], 0.08 + 0.02 * Math.sin(i * 7)); }
    for (const q of [1, -1]) { put(p.head, SPH(), paint('#f0cf6a', 'cloth'), [q * 0.3 + 0.07, 0.86, 0.16], [0.075, 0.05, 0.04], [0, 0, 0.6]); put(p.head, SPH(), paint('#f0cf6a', 'cloth'), [q * 0.3 - 0.07, 0.86, 0.16], [0.075, 0.05, 0.04], [0, 0, -0.6]); }
    return p;
  },
};
const FACE: V = [0.135, 0.36, 0.3];
/** a small, round, serious face */
function lidlessFace(p: Figure): Face {
  const h = p.head; const skin = '#dfa982';
  put(h, SPH(), paint(skin, 'skin'), [0, 0.36, 0], [0.38, 0.38, 0.35]);
  const lids: THREE.Group[] = []; const brows: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    const e = group(h, [s * FACE[0], FACE[1], FACE[2]], [0, s * 0.3, 0]);
    put(e, SPH(), paint('#fdfbf6', 'glaze', 0.15), [0, 0, 0], [0.085, 0.1, 0.06]);
    put(e, SPH(), paint('#4a2a1c', 'glaze', 0.1), [0, 0, 0.032], [0.056, 0.068, 0.04]);
    put(e, SPH(), paint('#ffffff', 'glaze'), [-0.02, 0.028, 0.072], 0.014);
    const l = group(e); put(l, HALF(), paint('#c98f6c', 'skin'), [0, 0, 0], [0.09, 0.105, 0.075]); lids.push(l);
    brows.push(put(h, CAPS(0.016, 0.1), paint('#2b1a15', 'fuzz'), [s * 0.14, 0.52, 0.315], 1, [0, 0, Math.PI / 2 - s * 0.1]) as THREE.Mesh);
    sph(h, '#e07a70', [s * 0.23, 0.25, 0.25], [0.06, 0.045, 0.03], [0, s * 0.6, 0], 'skin');
  }
  sph(h, '#d3987a', [0, 0.28, 0.36], [0.04, 0.034, 0.035], undefined, 'skin');
  const smile = put(h, TUBE('gsmile', [[-0.07, 0.02, -0.015], [0, -0.012, 0], [0.07, 0.02, -0.015]], 0.011), paint('#8a3f3f'), [0, 0.18, 0.345]);
  let base = 0.15;
  const f: Face = {
    set: (m) => { base = m === 'sleep' ? 1.55 : m === 'cry' ? 0.6 : m === 'laugh' ? 0.7 : m === 'scared' ? 0 : 0.15; const sad = m === 'cry' || m === 'sad' || m === 'scared'; smile.scale.y = sad ? -1 : m === 'happy' || m === 'laugh' ? 1.8 : 0.7; brows.forEach((b, i) => { const s = i ? -1 : 1; b.rotation.z = Math.PI / 2 - s * (sad ? -0.35 : 0.1); }); f.blink(0); },
    blink: (k) => lids.forEach((l) => (l.rotation.x = -1.3 + Math.max(base, k) * 1.45)),
  };
  f.set('calm');
  return f;
}

export const STRAYS: Record<string, (i: number) => Beast> = {
  /** he gives out stars, and takes them back */
  critic: () => {
    const a = ANIMALS.snail(0);
    const h = a.head!;
    bowler(h, '#2b2832', '#7d2f3f', [0, 0.4, 0.09], 0.42);
    for (const s of [1, -1]) cone(h, '#a8323c', [s * 0.055, 0.135, 0.225], [0.05, 0.1, 0.03], [0, 0, s * Math.PI / 2], 'cloth');
    const n = group(a.body, [0.27, 0.2, 0.46], [-0.5, 0.35, 0]);
    box(n, '#7d2f3f', [0, 0, 0], [0.22, 0.28, 0.03], undefined, 'cloth', 0.01); box(n, '#fbf6e8', [0, 0, 0.018], [0.19, 0.25, 0.015], undefined, 'plain', 0.006);
    for (let k = 0; k < 4; k++) box(n, '#8a7a68', [-0.01, 0.08 - k * 0.045, 0.028], [0.13 - 0.02 * (k % 2), 0.008, 0.003], undefined, 'plain', 0.001);
    a.g.scale.setScalar(1.12);
    a.h = 0.95;
    return a;
  },
  /** a goose who's been given a part */
  goosewig: () => {
    const a = ANIMALS.goose(0);
    const h = a.head!;
    const c = paint('#4f86c9', 'fuzz');
    put(h, HALF(), c, [0, 0.03, -0.03], [0.21, 0.2, 0.21], [-0.35, 0, 0]);
    for (const s of [1, -1]) for (let k = 0; k < 6; k++) put(h, SPH(), k % 2 ? c : paint('#6a9cd8', 'fuzz'), [s * (0.18 + 0.02 * Math.sin(k)), 0.06 - k * 0.055, -0.06 + 0.03 * Math.cos(k)], [0.06, 0.055, 0.07]);
    put(a.body, DRAPE('goosefrock', [[0.3, 0.62], [0.4, 0.5], [0.47, 0.34], [0.5, 0.24]], 9, 0.08), paint('#d2454c', 'cloth'), [0, 0, 0], [0.92, 1, 1.12]);
    return a;
  },
};
Object.assign(GUESTS, dayGuests(lidded), slowGuests(lidded), household(lidded));
Object.assign(GUESTS, queue(lidded, () => GUESTS.robot(0)));
Object.assign(STRAYS, DAY_STRAYS, SOCKS, waiting(lidded));
Object.assign(GUESTS, ledgerGuests(lidded));
Object.assign(GUESTS, laundryPeople(() => GUESTS.fishguest(0), () => GUESTS.oldtortoise(0)));
Object.assign(STRAYS, laundryStrays(lidded, () => STRAYS.cardisock(0), () => STRAYS.goosewig(0)));
Object.assign(STRAYS, LATE_STRAYS);
GUESTS.witness = () => witness(GUESTS.smallgirl(0));
