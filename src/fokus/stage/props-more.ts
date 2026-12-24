import * as THREE from 'three';
import { CAPS, CONE4, CYL, FLAME, HALF, LATHE, RBOX, SPH, TOR, TUBE, box, cyl, geo, group, many, paint, put, rnd, sph, type G, type V } from './paint';

// Things for the later tales, and signs that can say something.

const FONT: Record<string, string> = { // five by five
  A: '0111010001111111000110001', B: '1111010001111101000111110', C: '0111110000100001000001111', D: '1111010001100011000111110', E: '1111110000111101000011111', F: '1111110000111101000010000', G: '0111110000100111000101111', H: '1000110001111111000110001', I: '1111100100001000010011111', J: '0011100010000101001001100', K: '1000110010111001001010001', L: '1000010000100001000011111', M: '1000111011101011000110001', N: '1000111001101011001110001', O: '0111010001100011000101110', P: '1111010001111101000010000', Q: '0111010001101011001001101', R: '1111010001111101001010001', S: '0111110000011100000111110', T: '1111100100001000010000100', U: '1000110001100011000101110', V: '1000110001100010101000100', W: '1000110001101011101110001', X: '1000101010001000101010001', Y: '1000101010001000010000100', Z: '1111100010001000100011111', '0': '0111010011101011100101110', '1': '0010001100001000010001110', '2': '1111000001011101000011111', '3': '1111000001011100000111110', '4': '1001010010111110001000010', '9': '0111010001011110000101110', '-': '0000000000111110000000000', '!': '0010000100001000000000100', '?': '1111000001001100000000100',
};
/** small wooden letters, x to the right, centred */
export function letters(g: G, text: string, at: V, size: number, c: string) {
  const rows = text.toUpperCase().split('_');
  const m = paint(c, 'plain');
  const q = group(g, at);
  rows.forEach((row, r) => {
    const w = row.length * 6 - 1;
    [...row].forEach((ch, i) => { const f = FONT[ch]; if (!f) return; for (let k = 0; k < 25; k++) if (f[k] === '1') put(q, RBOX(1, 1, 1, 0.12), m, [((i * 6 + (k % 5)) - (w - 1) / 2) * size, (((rows.length - 1) / 2 - r) * 7 + 2 - Math.floor(k / 5)) * size, 0], [size, size, 0.018]); });
  });
}
const paper = (g: G, w = 0.92, h = 1.2) => {
  cyl(g, '#7a5638', [0, 0.8, -0.05], [0.055, 1.6, 0.055], undefined, 'wood');
  const q = group(g, [0, 1.18, 0.02], [-0.04, 0, 0.03]);
  box(q, '#f6e9cb', [0, 0, 0], [w, h, 0.03], undefined, 'plain', 0.01);
  for (const s of [1, -1]) sph(q, '#a8323c', [s * (w / 2 - 0.07), h / 2 - 0.07, 0.025], 0.024, undefined, 'metal');
  return q;
};
const flat = (q: G, c: string, x: number, y: number, a: number, b: number, r = 0, z = 0.022) => put(q, SPH(), paint(c, 'plain'), [x, y, z], [a, b, 0.008], [0, 0, r]);
const cloth = (g: G) => put(g, geo('cloth2', () => new THREE.LatheGeometry([[0, 0.88], [0.78, 0.88], [0.84, 0.82], [0.88, 0.45], [0.93, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)), 30)), new THREE.MeshStandardMaterial({ color: '#fffaf1', side: THREE.DoubleSide, roughness: 0.9 }));
const dentHead = (g: G, at: V, s = 1) => { // the only helmet with that dent
  const h = group(g, at, [0, 0, 0], s);
  put(h, LATHE('bucket', [[0.4, 0.0], [0.41, 0.06], [0.405, 0.42], [0.385, 0.58], [0.3, 0.72], [0.14, 0.785], [0, 0.8]], 34), paint('#b4bbc7', 'metal', 0.3));
  box(h, '#0f0c12', [0, 0.41, 0.375], [0.52, 0.05, 0.06], undefined, 'plain', 0.02);
  for (const s2 of [1, -1]) sph(h, '#fdfbf6', [s2 * 0.12, 0.41, 0.4], [0.04, 0.03, 0.02], undefined, 'glaze');
  sph(h, '#8b93a2', [0.24, 0.6, 0.2], [0.13, 0.09, 0.08], [0.4, 0.6, 0], 'metal');
  return h;
};
const boots = (g: G, xs: number, z: number) => { for (const s of [1, -1]) { sph(g, '#8b93a2', [s * xs, 0.08, z], [0.12, 0.09, 0.2], undefined, 'metal'); cyl(g, '#8b93a2', [s * xs, 0.2, z - 0.06], [0.1, 0.22, 0.1], undefined, 'metal'); } };

export const MORE: Record<string, (g: G) => void> = {
  /** "Have you seen this girl?" It's mostly hair. */
  poster: (g) => {
    const q = paper(g);
    letters(q, 'LOST', [0, 0.45, 0.022], 0.031, '#a8323c');
    for (let k = 0; k < 40; k++) { const a = k * 2.4; const r = 0.047 * Math.sqrt(k); flat(q, k % 2 ? '#3a2620' : '#523428', Math.sin(a) * r, 0.08 + Math.cos(a) * r * 0.86, 0.066, 0.06, 0, 0.022); }
    flat(q, '#e8b592', 0, 0.02, 0.11, 0.12, 0, 0.034);
    for (const s of [1, -1]) flat(q, '#1d1720', s * 0.04, 0.045, 0.012, 0.016, 0, 0.044);
    put(q, TUBE('posmile', [[-0.04, 0, 0], [0, -0.018, 0], [0.04, 0, 0]], 0.006), paint('#8a3f3f'), [0, -0.02, 0.045]);
    box(q, '#3a2620', [0, -0.27, 0.022], [0.02, 0.12, 0.012]); for (const s of [1, -1]) box(q, '#3a2620', [s * 0.05, -0.38, 0.022], [0.016, 0.14, 0.012], [0, 0, s * 0.4]);
    for (let k = 0; k < 2; k++) box(q, '#8a7a68', [0, -0.49 - k * 0.055, 0.02], [0.6 - k * 0.2, 0.016, 0.008]);
  },
  /** somebody else's poster, much older, in crayon */
  foxposter: (g) => {
    const q = paper(g);
    letters(q, 'LOST', [0, 0.45, 0.022], 0.031, '#3f6b9a');
    const w = '#ffffff';
    box(q, '#cfe0ea', [0, 0.02, 0.012], [0.78, 0.68, 0.012]);
    flat(q, w, 0, -0.12, 0.15, 0.17, 0, 0.024); flat(q, w, 0, 0.12, 0.17, 0.13, 0, 0.03);
    for (const s of [1, -1]) { put(q, CONE4(), paint(w), [s * 0.11, 0.28, 0.024], [0.055, 0.16, 0.01], [0, 0, -s * 0.2]); flat(q, '#1d1720', s * 0.055, 0.14, 0.02, 0.025, 0, 0.042); flat(q, '#1d1720', s * 0.2, -0.08, 0.05, 0.04, s * 0.5, 0.034); flat(q, '#1d1720', s * 0.08, -0.29, 0.055, 0.035, 0, 0.034); }
    flat(q, '#1d1720', 0, 0.07, 0.024, 0.016, 0, 0.044);
    for (const [s, n] of [[1, 3], [-1, 1]]) for (let k = 0; k < n; k++) box(q, '#1d1720', [s * 0.17, 0.09 - k * 0.03, 0.038], [0.13, 0.007, 0.006], [0, 0, s * (0.14 - k * 0.14)]);
    flat(q, '#d9404f', 0.29, 0.26, 0.035, 0.035, 0, 0.024); flat(q, '#d9404f', 0.235, 0.26, 0.035, 0.035, 0, 0.024); put(q, CONE4(), paint('#d9404f'), [0.262, 0.215, 0.024], [0.066, 0.075, 0.01], [Math.PI, 0, 0]);
    for (let k = 0; k < 2; k++) box(q, '#8a7a68', [0, -0.45 - k * 0.055, 0.02], [0.6 - k * 0.2, 0.016, 0.008]);
  },
  broccoli: (g) => { cyl(g, '#a9c97a', [0, 0.22, 0], [0.13, 0.44, 0.13], undefined, 'leaf'); for (let k = 0; k < 4; k++) put(g, CAPS(0.07, 0.22), paint('#a9c97a', 'leaf'), [Math.sin(k * 1.57) * 0.16, 0.45, Math.cos(k * 1.57) * 0.16], 1, [Math.cos(k * 1.57) * 0.6, 0, -Math.sin(k * 1.57) * 0.6]); for (let k = 0; k < 60; k++) { const u = 1 - (k / 60) * 1.15; const a = k * 2.4; const r = Math.sqrt(Math.max(0, 1 - u * u)); sph(g, k % 3 ? '#4f8a48' : '#639c52', [Math.cos(a) * r * 0.38, 0.62 + u * 0.27, Math.sin(a) * r * 0.36], 0.1, undefined, 'leaf'); } },
  /** what was for dinner */
  fishdish: (g) => {
    cloth(g);
    put(g, LATHE('platter', [[0, 0.02], [0.6, 0.03], [0.7, 0.07], [0.72, 0.08], [0.69, 0.09], [0, 0.045]], 36), paint('#e8ecf2', 'metal', 0.16), [0, 0.89, 0.02], [1, 1, 0.56]);
    const q = group(g, [0, 1.04, 0.05], [0.12, 0, 0]);
    put(q, SPH(), paint('#c98a4c', 'glaze', 0.3), [0, 0, 0], [0.46, 0.13, 0.17]);
    put(q, SPH(), paint('#dba566', 'glaze', 0.3), [0.02, -0.02, 0.05], [0.4, 0.1, 0.14]);
    for (const s of [1, -1]) put(q, CONE4(), paint('#a86a36', 'glaze', 0.35), [-0.52, 0.06 * s, 0], [0.1, 0.26, 0.03], [0, 0, -1.57 + s * 0.45]);
    for (let k = 0; k < 4; k++) box(q, '#7a4a24', [-0.18 + k * 0.13, 0.03, 0.155], [0.018, 0.15, 0.02], [0, 0, 0.4]);
    sph(q, '#fdfbf6', [0.33, 0.045, 0.13], 0.032, undefined, 'glaze'); sph(q, '#1d1720', [0.335, 0.045, 0.155], 0.014, undefined, 'glaze');
    for (let k = 0; k < 5; k++) { const a = k * 1.3 + 0.4; const at: V = [Math.sin(a) * 0.55, 0.985, 0.06 + Math.cos(a) * 0.3]; put(g, CYL(), paint(k % 2 ? '#f0d34a' : '#7fae4f', 'glaze', 0.3), at, [0.075, 0.018, 0.075], [0.2, 0, 0.1]); }
    for (const s of [1, -1]) { cyl(g, '#fbf5e6', [s * 0.62, 1.06, -0.3], [0.035, 0.3, 0.035]); put(g, FLAME(), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), [s * 0.62, 1.27, -0.3], [0.035, 0.07, 0.035]).name = 'flame'; }
  },
  /** nobody's looking for its owner */
  fishhat: (g) => { cyl(g, '#8a6238', [0, 0.6, 0], [0.035, 1.2, 0.035], undefined, 'wood'); cyl(g, '#7a5638', [0, 0.03, 0], [0.24, 0.06, 0.24], undefined, 'wood'); const q = group(g, [0, 1.16, 0], [0.12, 0, 0.1], 0.95); put(q, LATHE('bowler', [[0.36, 0.03], [0.37, 0.0], [0.27, 0.0], [0.25, 0.04], [0.245, 0.16], [0.2, 0.25], [0.1, 0.29], [0, 0.295]], 30), paint('#2b2832', 'fuzz', 0.7)); put(q, TOR(0.12), paint('#7d2f3f', 'cloth'), [0, 0.05, 0], [0.25, 0.25, 0.28], [Math.PI / 2, 0, 0]); },
  /** the menu, held up so that you can read it */
  menucard: (g) => { const q = group(g, [0, 0.95, 0], [-0.1, 0, 0]); box(q, '#7d2f3f', [0, 0, -0.02], [1.12, 1.42, 0.03], undefined, 'cloth', 0.02); box(q, '#fffaf0', [0, 0, 0], [1.0, 1.3, 0.03], undefined, 'plain', 0.012); letters(q, 'MENU', [0, 0.47, 0.02], 0.033, '#7d2f3f'); ['FISH', 'CHICKEN', 'SALAD'].forEach((t, k) => letters(q, t, [0, 0.17 - k * 0.27, 0.02], k ? 0.02 : 0.026, k ? '#6b5a52' : '#241c26')); box(q, '#d9b04a', [0, 0.33, 0.018], [0.7, 0.012, 0.01], undefined, 'metal', 0.004); },
  /** a pinch, if you're a giant */
  saltheap: (g) => { box(g, '#a57b4b', [0, 0.5, 0], [1.15, 0.42, 0.9], undefined, 'wood', 0.03); for (const s of [1, -1]) { put(g, TOR(0.12), paint('#5d3b28', 'wood'), [s * 0.62, 0.26, 0], [0.24, 0.24, 0.3], [0, Math.PI / 2, 0]); cyl(g, '#7a5638', [s * 0.34, 0.6, -0.8], [0.03, 0.9, 0.03], [Math.PI / 2 - 0.12, 0, 0], 'wood'); } put(g, LATHE('salth', [[0.56, 0], [0.4, 0.2], [0.18, 0.46], [0.04, 0.6], [0, 0.61]], 26), paint('#ffffff', 'cloth'), [0, 0.68, 0], [1, 1, 0.78]); many(g, RBOX(1, 1, 1, 0.1), paint('#ffffff', 'glaze', 0.2), 70, (i, o) => { const a = i * 2.4; const r = 0.52 * Math.sqrt(rnd(i, 1)); o.position.set(Math.cos(a) * r, 0.7 + (0.56 - r) * 1.02, Math.sin(a) * r * 0.78); o.rotation.set(i, i * 2, 0); o.scale.setScalar(0.022 + 0.02 * rnd(i, 2)); }); },
  /** a pinch, if you're a mouse */
  saltgrain: (g) => { cyl(g, '#7a5638', [0, 0.32, 0], [0.4, 0.64, 0.4], undefined, 'wood'); put(g, RBOX(0.5, 0.08, 0.5, 0.035), paint('#a8323c', 'cloth'), [0, 0.68, 0]); put(g, RBOX(0.07, 0.07, 0.07, 0.01), paint('#ffffff', 'glaze', 0.1), [0, 0.76, 0], 1, [0.3, 0.6, 0.2]); put(g, HALF(), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', transparent: true, opacity: 0.22, roughness: 0.05 }), [0, 0.72, 0], [0.24, 0.36, 0.24]); },
  /** the official finger and thumb, in a glass box */
  goldpinch: (g) => {
    cyl(g, '#d8d2cc', [0, 0.36, 0], [0.42, 0.72, 0.42], undefined, 'stone'); put(g, RBOX(1.0, 0.1, 1.0, 0.03), paint('#c4bcb4', 'stone'), [0, 0.76, 0]);
    const m = paint('#e6b93f', 'metal', 0.22); const q = group(g, [0, 0.86, 0], [0, 0.25, 0]);
    cyl(q, '#8a6d2a', [0, 0.02, 0], [0.24, 0.05, 0.24], undefined, 'metal'); put(q, CAPS(0.13, 0.16), m, [0, 0.2, 0]);
    put(q, TUBE('gthumb', [[0.09, 0.2, 0], [0.2, 0.36, 0.02], [0.17, 0.52, 0.04], [0.045, 0.62, 0.05]], 0.066), m); sph(q, '#e6b93f', [0.045, 0.62, 0.05], 0.072, undefined, 'metal', 0.22);
    put(q, TUBE('gfinger', [[-0.08, 0.24, 0], [-0.19, 0.46, 0], [-0.16, 0.64, 0.03], [-0.03, 0.68, 0.05]], 0.06), m); sph(q, '#e6b93f', [-0.03, 0.675, 0.05], 0.064, undefined, 'metal', 0.22);
    for (let k = 0; k < 3; k++) put(q, TUBE(`gcurl${k}`, [[-0.06 + k * 0.05, 0.26, -0.03], [-0.04 + k * 0.05, 0.38, 0.04], [-0.03 + k * 0.05, 0.31, 0.12]], 0.05), m);
    put(g, RBOX(0.86, 0.95, 0.86, 0.02), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', transparent: true, opacity: 0.16, roughness: 0.04 }), [0, 1.29, 0]).renderOrder = 4;
    for (const x of [1, -1]) for (const z of [1, -1]) box(g, '#d9b04a', [x * 0.43, 1.29, z * 0.43], [0.03, 0.97, 0.03], undefined, 'metal', 0.008);
  },
  /** Sir Dent as a table. The legs give it away. */
  denttable: (g) => {
    boots(g, 0.24, 0.98);
    cloth(g);
    dentHead(g, [0, 0.89, -0.12], 0.82);
    for (const s of [1, -1]) { cyl(g, '#f1e4d2', [s * 0.5, 0.9, 0.28], [0.22, 0.025, 0.22], undefined, 'glaze'); cyl(g, '#d9b04a', [s * 0.56, 1.0, -0.2], [0.012, 0.18, 0.012], undefined, 'metal'); sph(g, '#a8323c', [s * 0.56, 1.14, -0.2], [0.07, 0.085, 0.07], undefined, 'glaze'); }
    cyl(g, '#fbf5e6', [0, 1.65, -0.12], [0.04, 0.24, 0.04]); put(g, FLAME(), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), [0, 1.83, -0.12], [0.04, 0.08, 0.04]).name = 'flame';
  },
  /** ... and as a chair */
  dentchair: (g) => { boots(g, 0.28, 0.3); for (const s of [1, -1]) cyl(g, '#a9b0bb', [s * 0.3, 0.3, -0.3], [0.07, 0.6, 0.07], undefined, 'metal'); put(g, RBOX(0.86, 0.14, 0.82, 0.05), paint('#a8323c', 'cloth'), [0, 0.62, 0]); box(g, '#8a6238', [0, 1.0, -0.36], [0.86, 0.75, 0.1], undefined, 'wood', 0.03); for (const s of [1, -1]) { put(g, CAPS(0.075, 0.4), paint('#a9b0bb', 'metal'), [s * 0.47, 0.88, -0.02], 1, [Math.PI / 2, 0, 0]); sph(g, '#a9b0bb', [s * 0.47, 0.88, 0.3], 0.09, undefined, 'metal'); } dentHead(g, [0, 1.34, -0.34], 0.74); },
  /** two bracelets, looking at each other */
  staredown: (g) => {
    cloth(g);
    for (const s of [1, -1]) {
      const rim = s < 0 ? '#cfd5dd' : '#e3b94a';
      const b = group(g, [s * 0.36, 0.9, 0.12], [0, -s * 0.78, 0]);
      put(b, TOR(0.09), paint(rim, 'metal', 0.25), [0, 0.3, -0.16], [0.28, 0.28, 0.26]);
      put(b, SPH(), paint(rim, 'metal', 0.25), [0, 0.2, 0.06], [0.2, 0.2, 0.09]);
      put(b, SPH(), paint('#fdfbf6', 'glaze', 0.12), [0, 0.2, 0.08], [0.165, 0.165, 0.1]);
      put(b, SPH(), paint(s < 0 ? '#7a4426' : '#7fb4d6', 'glaze', 0.12), [0, 0.2, 0.125], [0.1, 0.1, 0.06]);
      put(b, SPH(), paint('#120d12', 'glaze', 0.06), [0, 0.2, 0.15], [0.05, 0.05, 0.04]);
      put(b, SPH(), paint('#ffffff', 'glaze'), [-0.04, 0.25, 0.18], 0.017);
    }
  },
  /** what it cost, on a very long piece of paper */
  bill: (g) => { const p = paint('#fffaf0', 'plain'); const n = 26; for (let k = 0; k < n; k++) { const t = k / (n - 1); const y = 1.75 * (1 - t) ** 1.25 + 0.03; const z = 0.12 + 0.95 * t ** 1.6; put(g, RBOX(0.62, 0.11, 0.012, 0.004), p, [0.05 * Math.sin(k * 0.5), y, z], 1, [-0.15 - 1.35 * t, 0, 0]); if (k % 2 && k > 2) { box(g, '#8a7a68', [-0.08 + 0.05 * Math.sin(k * 0.5), y + 0.004, z + 0.012], [0.3 - 0.06 * (k % 3), 0.018, 0.012], [-0.15 - 1.35 * t, 0, 0], 'plain', 0.003); box(g, '#a8323c', [0.22 + 0.05 * Math.sin(k * 0.5), y + 0.004, z + 0.012], [0.08, 0.018, 0.012], [-0.15 - 1.35 * t, 0, 0], 'plain', 0.003); } } sph(g, '#d9404f', [-0.05, 1.77, 0.15], 0.05, undefined, 'plain'); sph(g, '#d9404f', [0.045, 1.77, 0.15], 0.05, undefined, 'plain'); },
};
/** how wide the new things are, for the camera */
export const HALF_WIDTH: Record<string, number> = { staredown: 0.95, denttable: 1.0, dentchair: 0.6, fishdish: 0.95, menucard: 0.65, saltheap: 0.75, poster: 0.6, foxposter: 0.6, bill: 0.45 };

/** "says=NIL_NIL" is a sign with that on it (an underscore starts a new line) */
export function saying(g: G, text: string) {
  const rows = text.split('_');
  const n = Math.max(...rows.map((r) => r.length));
  const size = Math.min(0.036, 1.5 / (n * 6));
  const w = Math.max(0.8, n * 6 * size + 0.16);
  const h = rows.length * 7 * size + 0.18;
  cyl(g, '#7a5638', [0, 0.65, -0.04], [0.05, 1.3, 0.05], undefined, 'wood');
  box(g, '#e3c08a', [0, 1.3, 0], [w, h, 0.06], undefined, 'wood', 0.03);
  letters(g, text, [0, 1.3, 0.036], size, '#3a2620');
}
