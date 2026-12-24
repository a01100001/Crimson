// Foküs as signed distance functions, in his rest pose. Used to build the mesh
// and to check that no movement pushes one part of him through another.

// ---------------------------------------------------------------- SDF kit
const len = (x, y, z) => Math.hypot(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (p, c, r) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const k0 = len(x / r[0], y / r[1], z / r[2]);
  const k1 = len(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
// round cone between two points (Quilez)
const cone = (p, a, b, r1, r2) => {
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const y = pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2], z = y - l2;
  const q = [pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y];
  const x2 = q[0] ** 2 + q[1] ** 2 + q[2] ** 2, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
};
const mir = (p) => [Math.abs(p[0]), p[1], p[2]];
const flip = (p) => [-p[0], p[1], p[2]];

// ---------------------------------------------------------------- shapes
const B = { hips: 0, chest: 1, head: 2, earL: 3, earR: 4, armU: 5, armL: 6, bioU: 7, bioL: 8, legL: 9, legR: 10, footL: 11, footR: 12, stub: 13 };

function head(p) {
  const m = mir(p);
  let d = ell(p, [0, 1.46, -0.02], [0.5, 0.41, 0.42]);
  d = smin(d, ell(m, [0.25, 1.29, 0.07], [0.27, 0.23, 0.28]), 0.14);
  // cheek ruffs: three soft points on each side, the fox silhouette
  d = smin(d, cone(m, [0.36, 1.33, 0.0], [0.665, 1.24, -0.08], 0.17, 0.03), 0.1);
  d = smin(d, cone(m, [0.33, 1.23, 0.02], [0.58, 1.07, -0.05], 0.15, 0.028), 0.07);
  d = smin(d, cone(m, [0.24, 1.17, 0.04], [0.4, 0.97, 0.0], 0.13, 0.028), 0.07);
  // muzzle
  d = smin(d, cone(p, [0, 1.295, 0.28], [0, 1.262, 0.655], 0.205, 0.092), 0.13);
  d = smin(d, ell(p, [0, 1.17, 0.4], [0.115, 0.075, 0.18]), 0.06); // chin
  // eye hollows
  d = smax(d, -ell(m, [0.205, 1.455, 0.475], [0.125, 0.12, 0.11]), 0.09);
  // scruffy tuft on top, leaning to one side
  d = smin(d, cone(p, [0.0, 1.82, 0.08], [-0.13, 2.02, 0.1], 0.085, 0.018), 0.06);
  d = smin(d, cone(p, [0.03, 1.83, 0.05], [0.035, 2.07, 0.02], 0.08, 0.016), 0.05);
  d = smin(d, cone(p, [-0.06, 1.81, 0.11], [-0.215, 1.92, 0.17], 0.07, 0.016), 0.05);
  return d;
}
function earAt(p) { // his left ear in +x space
  // local frame: u along the ear, squashed front to back
  const a = [0.3, 1.7, -0.05], b = [0.485, 2.37, -0.12];
  const q = [p[0], p[1], a[2] + (p[2] - a[2]) / 0.52];
  let d = cone(q, a, b, 0.192, 0.026) * 0.62;
  const c = cone([p[0], p[1], a[2] + 0.14 + (p[2] - a[2] - 0.14) / 0.62], [0.318, 1.77, a[2] + 0.14], [0.455, 2.22, a[2] + 0.11], 0.11, 0.016) * 0.7;
  d = smax(d, -c, 0.045);
  return d;
}
function body(p) {
  const m = mir(p);
  let d = ell(p, [0, 0.72, -0.01], [0.325, 0.4, 0.285]);
  d = smin(d, ell(p, [0, 0.46, 0.03], [0.385, 0.33, 0.35]), 0.16);
  d = smin(d, ell(p, [0, 1.03, 0], [0.235, 0.16, 0.21]), 0.1);
  d = smin(d, ell(m, [0.265, 0.925, 0.0], [0.13, 0.13, 0.125]), 0.07); // shoulders; the right one is all he has left there
  // bib of longer fur
  d = smin(d, ell(p, [0, 0.93, 0.17], [0.2, 0.17, 0.12]), 0.1);
  d = smin(d, cone(p, [0, 0.9, 0.2], [0, 0.72, 0.29], 0.13, 0.05), 0.11);
  return d;
}
const stub = (p) => {
  // what is left of the tail: a short stump, cut off flat and sewn shut
  let d = cone(p, [0, 0.42, -0.3], [0, 0.5, -0.53], 0.135, 0.125);
  const n = [0, 0.34, -0.94], o = (p[1] - 0.505) * n[1] + (p[2] + 0.55) * n[2];
  return smax(d, o, 0.05);
};
const ARM = { s: [0.29, 0.92, 0.02], e: [0.455, 0.715, 0.09], h: [0.525, 0.5, 0.2] };
function arm(p) { // in +x space, used mirrored for his remaining arm
  let d = cone(p, ARM.s, ARM.e, 0.118, 0.112);
  d = smin(d, cone(p, ARM.e, ARM.h, 0.112, 0.122), 0.05);
  d = smin(d, ell(p, [0.537, 0.465, 0.225], [0.135, 0.128, 0.145]), 0.05);
  d = smin(d, ell(p, [0.445, 0.5, 0.275], [0.052, 0.075, 0.055]), 0.04); // thumb
  return d;
}
function leg(p) {
  let d = cone(p, [0.2, 0.36, 0.03], [0.235, 0.15, 0.05], 0.185, 0.145);
  d = smin(d, ell(p, [0.245, 0.105, 0.135], [0.148, 0.105, 0.215]), 0.07);
  for (const x of [0.165, 0.245, 0.325]) d = smin(d, ell(p, [x, 0.1, 0.315], [0.05, 0.07, 0.055]), 0.03);
  return smax(d, -p[1], 0.03);
}

export { len, mix, clamp, smooth, smin, smax, ell, cone, mir, flip, B, head, earAt, body, stub, arm, leg };
