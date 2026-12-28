import * as THREE from 'three';
import type { Beast } from './animals';
import { letters } from './letters';
import { HALF, SPH, TOR, TUBE, box, cyl, geo, glow, group, paint, put, sph, type G, type V } from './paint';
import type { Face, Mood } from './people';

// She's small, she's red, and she has already left. With her: what she keeps
// her things in, and what she leaves behind.

export const RED = '#b3202f';
const DEEP = '#8f1626';
const HEEL = '#fbf4ea';

/** a tube that is as thick as it likes along the way, closed at the far end */
const sweep = (k: string, pts: V[], thick: [number, number][], n = 44, m = 22) => geo(k, () => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4);
  const at = (u: number) => { for (let i = 1; i < thick.length; i++) if (u <= thick[i][0]) { const [a, x] = thick[i - 1], [b, y] = thick[i], q = (u - a) / (b - a); return x + (y - x) * q * q * (3 - 2 * q); } return thick[thick.length - 1][1]; };
  const pos: number[] = [], idx: number[] = [], side = new THREE.Vector3(1, 0, 0), t = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = c.getPoint(u), r = at(u);
    up.crossVectors(side, c.getTangent(u, t)).normalize();
    for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2; pos.push(p.x + Math.cos(a) * r, p.y + up.y * Math.sin(a) * r, p.z + up.z * Math.sin(a) * r); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
});

/** Only the wool; the toe looks at you. */
function wool(g: G, c: string, dark: string, heel: string) {
  put(g, sweep('leftsock', [[0, 0.64, 0], [0, 0.45, 0], [0, 0.25, -0.01], [0, 0.135, 0.06], [0, 0.112, 0.2], [0, 0.108, 0.37]], [[0, 0.135], [0.12, 0.128], [0.45, 0.112], [0.62, 0.128], [0.86, 0.112], [0.95, 0.082], [1, 0.002]]), paint(c, 'cloth'), [0, 0, 0]);
  // ribs round the top, and a dark place to look into
  for (let k = 0; k < 4; k++) put(g, TOR(0.12), paint(k % 2 ? c : dark, 'cloth'), [0, 0.645 - k * 0.032, 0], [0.13, 0.13, 0.13], [Math.PI / 2, 0, 0]);
  cyl(g, '#2a0a10', [0, 0.628, 0], [0.122, 0.012, 0.122], undefined, 'cloth');
  put(g, SPH(), paint(heel, 'cloth'), [0, 0.128, -0.035], [0.119, 0.118, 0.105]);
  put(g, TOR(0.08), paint(dark, 'cloth'), [0, 0.11, 0.285], [0.107, 0.107, 0.1]);
}

/** eyes that would rather be somewhere else */
function shy(h: G): Face {
  const lids: THREE.Group[] = [], brows: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    const e = group(h, [s * 0.056, 0, 0], [0, s * 0.28, 0]);
    put(e, SPH(), paint('#fdfbf6', 'glaze', 0.12), [0, 0, 0], [0.056, 0.064, 0.042]);
    put(e, SPH(), paint('#17111a', 'glaze', 0.05), [0, -0.006, 0.027], [0.031, 0.037, 0.02]);
    put(e, SPH(), glow('#ffffff'), [-0.012, 0.014, 0.045], 0.009);
    const l = group(e);
    put(l, HALF(), paint(DEEP, 'cloth'), [0, 0, 0], [0.061, 0.069, 0.049]);
    lids.push(l);
    brows.push(put(h, TUBE('shybrow', [[-0.036, -0.006, 0], [0, 0.008, 0.006], [0.036, 0, 0]], 0.008), paint('#4a0d16', 'cloth'), [s * 0.058, 0.093, 0.02], 1) as THREE.Mesh);
  }
  let base = 0.12;
  const M: Partial<Record<Mood, [number, number]>> = { sleep: [1.8, 0], happy: [0.42, 0.1], laugh: [1.8, 0.36], cry: [0.7, 0.55], sad: [0.35, 0.5], scared: [-0.12, 0.6], tender: [0.4, 0.3], smug: [0.4, 0.1] };
  const f: Face = {
    set: (m) => { const [l, tilt] = M[m] ?? [0.14, 0.36]; base = l; brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * tilt; }); f.blink(0); },
    blink: (k) => lids.forEach((l) => (l.rotation.x = -1.35 + Math.max(base, k) * 1.5)),
  };
  f.set('calm');
  return f;
}

function sock(c: string, dark: string): Beast {
  const g = new THREE.Group(), body = group(g);
  wool(body, c, dark, HEEL);
  const head = group(body, [0, 0.46, 0.112]);
  const face = shy(head);
  // somebody ought to see to that
  put(body, TUBE('loose', [[0, 0, 0], [-0.03, 0.03, -0.05], [-0.09, -0.02, -0.07], [-0.1, -0.13, -0.05], [-0.07, -0.19, -0.08], [-0.12, -0.25, -0.1]], 0.0075), paint(c, 'cloth'), [-0.1, 0.63, -0.07]);
  return { g, body, head, legs: [], wings: [], face, h: 0.68 };
}
export const SOCKS: Record<string, (i: number) => Beast> = {
  leftsock: () => sock(RED, DEEP),
  /** as she was before the wash */
  whitesock: () => sock('#f6f1e8', '#ded6ca'),
};

const WOOD = '#8a5f3f', WOOD2 = '#6d4830';
/** one drawer, for one sock. `out`: how far it is open, 0 to 1 */
export function drawers(g: G, out = 0, wood = WOOD, wood2 = WOOD2) {
  const w = 0.74, h = 0.62, d = 0.5;
  box(g, wood, [0, h - 0.02, 0], [w + 0.08, 0.055, d + 0.06], undefined, 'wood', 0.02);
  for (const s of [1, -1]) box(g, wood2, [s * (w / 2 - 0.025), h / 2, 0], [0.05, h - 0.06, d], undefined, 'wood', 0.012);
  box(g, wood2, [0, h / 2, -d / 2 + 0.02], [w, h - 0.06, 0.03], undefined, 'wood', 0.01);
  box(g, wood2, [0, 0.27, 0], [w - 0.05, 0.035, d - 0.02], undefined, 'wood', 0.01);
  box(g, '#241820', [0, 0.42, -0.01], [w - 0.09, 0.26, d - 0.08], undefined, 'plain', 0.01);
  // the bottom half has a shelf with nothing on it
  box(g, wood2, [0, 0.09, 0], [w - 0.05, 0.035, d - 0.02], undefined, 'wood', 0.01);
  const q = group(g, [0, 0, 0]);
  q.name = 'drawer';
  const tray = group(q, [0, 0.43, 0.0]);
  box(tray, wood2, [0, -0.115, 0], [w - 0.13, 0.02, d - 0.06], undefined, 'wood', 0.006);
  for (const s of [1, -1]) box(tray, wood2, [s * (w / 2 - 0.08), -0.045, 0], [0.02, 0.15, d - 0.06], undefined, 'wood', 0.006);
  box(tray, wood2, [0, -0.045, -d / 2 + 0.05], [w - 0.14, 0.15, 0.02], undefined, 'wood', 0.006);
  box(tray, wood, [0, 0, d / 2 - 0.002], [w - 0.07, 0.27, 0.045], undefined, 'wood', 0.018);
  box(tray, '#f6ecd6', [0, 0.06, d / 2 + 0.024], [0.3, 0.085, 0.006], undefined, 'plain', 0.004);
  letters(tray, 'SOCK', [0, 0.06, d / 2 + 0.024], 0.0105, '#3a2620');
  sph(tray, '#d9b04a', [0, -0.045, d / 2 + 0.05], 0.034, undefined, 'metal', 0.3);
  cyl(tray, '#d9b04a', [0, -0.045, d / 2 + 0.025], [0.014, 0.03, 0.014], [Math.PI / 2, 0, 0], 'metal');
  q.position.z = out * 0.34;
  return q;
}
/** embroidered by somebody with paws */
export const pillow = (g: G, at: V, s = 1, r: V = [0, 0, 0]) => {
  const q = group(g, at, r, s);
  put(q, SPH(), paint('#f7efe2', 'cloth'), [0, 0.05, 0], [0.17, 0.055, 0.115]);
  for (const x of [1, -1]) for (const z of [1, -1]) put(q, SPH(), paint('#e9b7bd', 'cloth'), [x * 0.145, 0.05, z * 0.088], [0.034, 0.03, 0.034]);
  for (let k = 0; k < 5; k++) put(q, SPH(), paint(RED, 'cloth'), [-0.06 + k * 0.03, 0.102, 0.02 * Math.sin(k * 2)], [0.01, 0.005, 0.01]);
};
/** the same wool, folded by somebody who has practised */
const folded = (g: G, at: V, r: V = [0, 0, 0]) => {
  const q = group(g, at, r);
  for (let k = 0; k < 3; k++) box(q, k === 1 ? DEEP : RED, [0, 0.035 + k * 0.04, 0], [0.3 - k * 0.02, 0.045, 0.2], undefined, 'cloth', 0.021);
  put(q, SPH(), paint(HEEL, 'cloth'), [0.115, 0.07, 0.03], [0.06, 0.055, 0.08]);
  put(q, TUBE('foldthread', [[0, 0, 0], [0.05, 0.02, 0.04], [0.09, -0.04, 0.07], [0.08, -0.09, 0.12]], 0.007), paint(RED, 'cloth'), [-0.12, 0.12, 0.06]);
};
const inks = new Map<string, THREE.Texture | null>();
/** her handwriting: small, and it leans away from you */
export function ink(lines: string[], w: number, h: number): THREE.Texture | null {
  const k = lines.join('/');
  if (!inks.has(k)) {
    const g = typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
    if (g) {
      g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#7d1f2b'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const size = Math.min(h / (lines.length + 1.2), (w * 1.75) / Math.max(...lines.map((x) => x.length)));
      g.font = `italic 600 ${size}px Georgia, "Noto Serif", serif`;
      lines.forEach((x, i) => { g.save(); g.translate(w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.35); g.rotate(-0.03); g.fillText(x, 0, 0, w * 0.9); g.restore(); });
      const t = new THREE.CanvasTexture(g.canvas);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      inks.set(k, t);
    } else inks.set(k, null);
  }
  return inks.get(k) ?? null;
}
/** "slip=Back_soon./Mostly" is a note with that on it */
export const slip = (g: G, lines: string[]) => {
  const q = group(g, [0, 0.62, 0], [-0.1, 0, -0.05]);
  box(q, '#fbf3e0', [0, 0, 0], [1.1, 0.74, 0.014], undefined, 'plain', 0.004);
  put(q, geo('slipface', () => new THREE.PlaneGeometry(1.06, 0.7)), new THREE.MeshStandardMaterial({ map: ink(lines, 636, 420), roughness: 1 }), [0, 0, 0.009]).castShadow = false;
};

export const SOCK_PROPS: Record<string, (g: THREE.Group) => void> = {
  /** everything he owns */
  caseopen: (g) => {
    const b = '#8a5a3a', in_ = '#d9b7a6';
    // the half on the floor, and the lid leaning back
    box(g, b, [0, 0.12, 0], [1.3, 0.24, 0.86], undefined, 'cloth', 0.06);
    box(g, in_, [0, 0.215, 0], [1.16, 0.06, 0.72], undefined, 'cloth', 0.02);
    const l = group(g, [0, 0.24, -0.42], [-0.32, 0, 0]);
    box(l, b, [0, 0.43, 0], [1.3, 0.86, 0.2], undefined, 'cloth', 0.06);
    box(l, in_, [0, 0.43, 0.09], [1.16, 0.72, 0.04], undefined, 'cloth', 0.02);
    for (const s of [1, -1]) { box(l, '#c08d7a', [s * 0.3, 0.43, 0.115], [0.05, 0.7, 0.012], [0, 0, s * 0.5], 'cloth', 0.004); box(g, '#d9b04a', [s * 0.42, 0.19, 0.435], [0.14, 0.09, 0.02], undefined, 'metal', 0.01); }
    pillow(g, [-0.12, 0.24, 0.02], 1.5);
    folded(g, [-0.12, 0.36, 0.02], [0.06, 0.25, 0]);
  },
  drawers: (g) => { drawers(g); },
  drawersajar: (g) => { drawers(g, 0.32); },
  drawersopen: (g) => { drawers(g, 1); pillow(g, [0.02, 0.33, 0.34], 1.1, [0, 0.2, 0]); },
  tinypillow: (g) => { pillow(g, [0, 0, 0], 1.6); },
  /** from behind: it's the only picture there is */
  lostposter: (g) => {
    for (const x of [-0.42, 0.42]) cyl(g, WOOD2, [x, 0.75, -0.03], [0.035, 1.5, 0.035], undefined, 'wood');
    box(g, '#f6ecd6', [0, 1.05, 0], [1.02, 1.3, 0.03], undefined, 'plain', 0.008);
    box(g, '#b8323d', [0, 0.6, 0.018], [1.02, 0.34, 0.02], undefined, 'plain', 0.004);
    letters(g, 'MISSING', [0, 0.6, 0.03], 0.021, '#fff6e2');
    const q = group(g, [0.02, 0.86, 0.02], [0, Math.PI, 0], 1.12);
    q.scale.z = 0.12;
    wool(q, RED, DEEP, HEEL);
    for (const s of [1, -1]) box(g, '#d9b04a', [s * 0.43, 1.63, 0.02], [0.13, 0.06, 0.01], [0, 0, s * -0.6], 'plain', 0.004);
  },
  thread: (g) => { put(g, TUBE('ownthread', [[-0.5, 0.012, 0.1], [-0.2, 0.012, -0.05], [0.05, 0.012, 0.12], [0.3, 0.012, 0], [0.55, 0.012, 0.1]], 0.014, 40), paint(RED, 'cloth')); },
};
export const SOCK_WIDTH: Record<string, number> = { caseopen: 0.7, drawers: 0.45, drawersajar: 0.45, drawersopen: 0.45, tinypillow: 0.3, slip: 0.6, lostposter: 0.6, thread: 0.6 };
