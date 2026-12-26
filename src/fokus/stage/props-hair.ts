import * as THREE from 'three';
import { SPH, CAPS, LATHE, RBOX, TOR, TUBE, box, cyl, geo, glow, group, paint, put, rnd, sph, type G, type V } from './paint';

// Very small things, taken very seriously.

const BROWN = ['#4a3024', '#5c3e2e', '#3a251b'];
const SKIN = '#dfa982';

/** one hair: thick at one end, a point at the other, and a bit of a curl */
const strand = () => geo('strand', () => {
  const c = new THREE.CatmullRomCurve3([[-0.5, -0.12, 0], [-0.22, 0.07, 0.03], [0.14, 0.12, 0], [0.42, 0.0, -0.03], [0.54, -0.14, 0]].map((v) => new THREE.Vector3(...(v as V))));
  const seg = 26;
  const g = new THREE.TubeGeometry(c, seg, 1, 7);
  const p = g.attributes.position;
  const at = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    c.getPointAt(i / seg, at);
    const r = 0.034 * Math.min(1, 0.55 + i / 5) * (1 - (i / seg) ** 2.2) + 0.002;
    for (let j = 0; j <= 7; j++) { const n = i * 8 + j; p.setXYZ(n, at.x + (p.getX(n) - at.x) * r, at.y + (p.getY(n) - at.y) * r, at.z + (p.getZ(n) - at.z) * r); }
  }
  g.computeVertexNormals();
  return g;
});
export const hair = (g: G, at: V = [0, 0, 0], s = 1, r: V = [0, 0, 0], k = 0) => put(g, strand(), paint(BROWN[k % 3], 'glaze', 0.45), at, s, r);
/** the light that falls on important things */
const glint = (g: G) => { for (const [x, y, r] of [[-0.27, 0.13, 0.05], [0.25, 0.15, 0.062], [0.02, 0.23, 0.036]] as const) for (const t of [0, Math.PI / 2]) put(g, SPH(), glow('#fff6d6'), [x, y, 0.02], [r, r * 0.14, 0.004], [0, 0, t]); };

/** an open hand, or one that is closing on something */
function handOf(g: G, bend: number) {
  const m = paint(SKIN, 'skin');
  const dark = paint('#c88f6b', 'skin');
  const h = group(g, [0.02, 0.5, 0], [-0.72, 0.1, 0.3]);
  put(h, CAPS(0.13, 0.5), m, [0, -0.5, -0.03], [1, 1, 0.8]);
  put(h, geo('cuff', () => new THREE.CylinderGeometry(0.21, 0.32, 0.9, 26)), paint('#f7ecd8', 'cloth'), [0, -1.02, -0.03]);
  put(h, TOR(0.16), paint('#e7c9b0', 'cloth'), [0, -0.57, -0.03], [0.2, 0.2, 0.22], [Math.PI / 2, 0, 0]);
  put(h, SPH(), m, [0, -0.06, -0.02], [0.255, 0.29, 0.095]);
  put(h, SPH(), m, [0, 0.08, -0.02], [0.27, 0.17, 0.085]);
  put(h, SPH(), m, [-0.15, -0.13, 0.035], [0.115, 0.19, 0.085], [0, 0, 0.35]); // the thumb's own cushion
  put(h, SPH(), m, [0.15, -0.12, 0.025], [0.09, 0.18, 0.07]);
  // the lines somebody could read, if there wasn't a hair in the way
  put(h, TUBE('life', [[-0.17, 0.08, 0.062], [-0.07, 0.03, 0.078], [-0.035, -0.1, 0.082], [-0.06, -0.23, 0.07]], 0.0055), dark);
  put(h, TUBE('heart', [[0.2, 0.05, 0.058], [0.07, 0.03, 0.076], [-0.06, 0.09, 0.07]], 0.0055), dark);
  ([[-0.19, 0.17, 0.1, 0.2], [-0.066, 0.21, 0.02, 0.23], [0.066, 0.2, -0.05, 0.21], [0.19, 0.15, -0.14, 0.16]] as const).forEach(([x, y, z, len], i) => {
    let q: G = group(h, [x, y, -0.01], [bend * 0.9 + 0.05 * i * bend, 0, z]);
    const r = i === 3 ? 0.052 : 0.062;
    [len, len * 0.72, len * 0.56].forEach((l, j) => {
      put(q, CAPS(r * (1 - j * 0.08), l), m, [0, l / 2, 0]);
      if (j === 2) put(q, SPH(), paint('#f0c3ac', 'glaze', 0.35), [0, l * 0.92, -r * 0.62], [r * 0.6, r * 0.75, r * 0.3]);
      q = group(q, [0, l, 0], [bend * (1.05 - 0.15 * j), 0, 0]);
    });
  });
  const t = group(h, [-0.21, -0.1, 0.03], [0.15 + bend * 0.45, bend * 0.6, 0.85 - bend * 0.35]);
  put(t, CAPS(0.07, 0.2), m, [0, 0.1, 0]);
  const t2 = group(t, [0, 0.2, 0], [bend * 0.3, 0, -0.3 - bend * 0.6]);
  put(t2, CAPS(0.062, 0.14), m, [0, 0.08, 0]);
  return h;
}

/** an eyebrow, without the rest of him */
function brow(g: G, up: boolean) {
  const n = 120;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const x = -0.25 + 0.5 * u;
    const arch = up ? 0.13 * Math.sin(Math.PI * Math.min(1, u * 1.18) ** 1.35) + 0.05 * u : 0.035 * Math.sin(Math.PI * u);
    const thick = 0.05 * (1 - 0.72 * u) * (0.6 + 0.4 * Math.min(1, u * 6));
    const y = arch + thick * (2 * rnd(i, 1) - 1);
    hair(g, [x, y, 0.03 * (rnd(i, 2) - 0.5)], 0.13 + 0.05 * rnd(i, 3), [0, 0.3 * (rnd(i, 4) - 0.5), 0.75 - 1.15 * u + 0.35 * (rnd(i, 5) - 0.5)], i);
  }
}
const glass = () => new THREE.MeshPhysicalMaterial({ color: '#e4f4fa', transparent: true, opacity: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
function jarOf(g: G, up: boolean) {
  const o = put(g, LATHE('browglass', [[0, 0.02], [0.3, 0.02], [0.36, 0.06], [0.375, 0.16], [0.375, 0.6], [0.35, 0.7], [0.29, 0.76], [0.29, 0.82]], 40), glass());
  o.renderOrder = 4;
  o.castShadow = false;
  put(g, LATHE('browfloor', [[0, 0.02], [0.3, 0.02], [0.36, 0.06], [0.33, 0.075], [0, 0.05]], 40), paint('#bfdbe4', 'glaze', 0.1));
  cyl(g, '#d9b04a', [0, 0.88, 0], [0.315, 0.13, 0.315], undefined, 'metal');
  cyl(g, '#e8c566', [0, 0.955, 0], [0.27, 0.025, 0.27], undefined, 'metal');
  for (const x of [-0.27, 0.24]) put(g, CAPS(0.012, 0.34), glow('#ffffff', 0.5), [x, 0.4, 0.27], 1, [0, 0, 0.02]).renderOrder = 5;
  // a label, so that nobody makes tea with it
  const l = group(g, [0, 0.17, 0.372]);
  put(l, RBOX(0.3, 0.14, 0.012, 0.005), paint('#fff6e0', 'plain'));
  put(l, SPH(), paint('#d9404f', 'plain'), [-0.02, 0.008, 0.008], [0.03, 0.026, 0.004]); put(l, SPH(), paint('#d9404f', 'plain'), [0.02, 0.008, 0.008], [0.03, 0.026, 0.004]);
  box(l, '#d9404f', [0, -0.012, 0.007], [0.035, 0.035, 0.005], [0, 0, 0.785], 'plain', 0.003);
  const at = group(g, [0, 0.42, 0.08], [0, 0, up ? 0.1 : 0], 1);
  brow(at, up);
  return at;
}
const cup = (g: G, at: V, c: string, turn: number) => {
  const q = group(g, at, [0, turn, 0]);
  put(q, LATHE('goodcup', [[0, 0], [0.1, 0], [0.11, 0.03], [0.16, 0.1], [0.185, 0.25], [0.17, 0.25], [0.145, 0.1], [0, 0.05]], 30), paint(c, 'glaze', 0.15));
  put(q, TOR(0.2), paint(c, 'glaze', 0.15), [0.2, 0.15, 0], [0.07, 0.075, 0.07]);
  put(q, TOR(0.07), paint('#d9b04a', 'metal', 0.25), [0, 0.25, 0], [0.178, 0.178, 0.12], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 9; k++) sph(q, k % 2 ? '#d9707a' : '#7fa86a', [Math.sin(k * 0.698) * 0.166, 0.15, Math.cos(k * 0.698) * 0.166], 0.02, undefined, 'glaze');
};

export const HAIR: Record<string, (g: G) => void> = {
  /** it was his, and now it's yours */
  hair: (g) => { glint(g); hair(g, [0, 0, 0], 0.42, [0, 0, 0.2]); },
  /** in her hand, and nobody is saying anything */
  palm: (g) => { const h = handOf(g, 0.16); hair(h, [0.02, -0.02, 0.105], 0.44, [0, 0, 0.35]); },
  /** ... and still in her hand */
  palmshut: (g) => { const h = handOf(g, 1.22); hair(h, [0.1, 0.0, 0.135], 0.74, [0.1, 0, 0.12]); },
  /** for later */
  hairnapkin: (g) => {
    const w = paint('#fffaf1', 'cloth');
    put(g, RBOX(0.62, 0.1, 0.5, 0.045), w, [0, 0.05, 0]);
    for (const [x, z, r] of [[-0.12, 0.05, 0.4], [0.13, 0.02, -0.5], [0, -0.08, 0]] as const) put(g, RBOX(0.36, 0.05, 0.34, 0.024), w, [x, 0.115, z], 1, [0.08, r, 0.06 * Math.sign(x)]);
    put(g, TOR(0.05), paint('#d9404f', 'cloth'), [0, 0.09, 0], [0.33, 0.075, 0.5], [0, Math.PI / 2, 0]);
    for (const s of [1, -1]) { put(g, TOR(0.18), paint('#d9404f', 'cloth'), [s * 0.075, 0.19, 0.04], [0.075, 0.05, 0.06], [-0.3, 0, s * 0.4]); }
    sph(g, '#d9404f', [0, 0.18, 0.05], 0.028, undefined, 'cloth');
    hair(g, [0.3, 0.17, 0.12], 0.36, [0, 0.2, 0.75]);
  },
  /** behind the good cups */
  browjar: (g) => {
    box(g, '#8a6238', [0, 0.78, 0], [1.75, 0.08, 0.72], undefined, 'wood', 0.02);
    for (const s of [1, -1]) box(g, '#7a5638', [s * 0.72, 0.39, 0], [0.09, 0.78, 0.6], undefined, 'wood', 0.02);
    box(g, '#7a5638', [0, 0.3, 0], [1.42, 0.05, 0.56], undefined, 'wood', 0.02);
    jarOf(group(g, [0, 0.82, -0.08], [0, 0, 0], 0.82), false);
    cup(g, [-0.55, 0.82, 0.12], '#fdf6ec', 2.6); cup(g, [0.55, 0.82, 0.12], '#fdf6ec', 0.4); cup(g, [-0.62, 0.325, 0.1], '#fdf6ec', 1); cup(g, [0.1, 0.325, 0.1], '#fdf6ec', 0.4);
  },
  /** it heard that */
  browjarup: (g) => {
    const lying = jarOf(g, false);
    lying.name = 'brow';
    const up = group(g, [0, 0.5, 0.08], [0, 0, 0.1]);
    brow(up, true);
    up.name = 'browup';
  },
};
export const HAIR_WIDTH: Record<string, number> = { hair: 0.3, palm: 0.6, palmshut: 0.6, hairnapkin: 0.4, browjar: 0.95, browjarup: 0.45 };
