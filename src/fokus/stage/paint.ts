import * as THREE from 'three';

// Shared paints and shapes for everything that is not Foküs. Each paint is an
// ordinary lit material with a little procedural surface on top (wood grain,
// weave, stone, brushed steel, short fur), so plain shapes read as real stuff
// without a single image file.

export type Stuff = 'plain' | 'cloth' | 'wood' | 'stone' | 'metal' | 'fuzz' | 'skin' | 'leaf' | 'earth' | 'glaze' | 'straw';
const N: Record<Stuff, number> = { plain: 0, cloth: 1, wood: 2, stone: 3, metal: 4, fuzz: 5, skin: 6, leaf: 7, earth: 8, glaze: 9, straw: 10 };
const ROUGH: Record<Stuff, number> = { plain: 0.8, cloth: 0.92, wood: 0.72, stone: 0.92, metal: 0.34, fuzz: 0.95, skin: 0.62, leaf: 0.75, earth: 0.96, glaze: 0.18, straw: 0.9 };

const noise = /* glsl */ `
float pH(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float pN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(pH(i),pH(i+vec3(1,0,0)),f.x),mix(pH(i+vec3(0,1,0)),pH(i+vec3(1,1,0)),f.x),f.y),mix(mix(pH(i+vec3(0,0,1)),pH(i+vec3(1,0,1)),f.x),mix(pH(i+vec3(0,1,1)),pH(i+vec3(1,1,1)),f.x),f.y),f.z); }
const mat3 pRo = mat3(.80,.36,.48,-.48,.86,.16,-.36,-.36,.86);
float pF(vec3 p){ p = pRo * p; return pN(p)*.55 + pN(p*2.1+7.)*.28 + pN(p*4.3+3.)*.17; }
`;

export function patch(m: THREE.MeshStandardMaterial, stuff: Stuff, o: { grounded?: boolean; rim?: number } = {}) {
  const k = N[stuff];
  const rim = o.rim ?? 0.16;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPt;\nvarying vec3 vPw;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  mat4 pM = modelMatrix;
  #ifdef USE_INSTANCING
    pM = modelMatrix * instanceMatrix;
  #endif
  vPt = position * vec3(length(pM[0].xyz), length(pM[1].xyz), length(pM[2].xyz)) + pM[3].xyz * vec3(3.1, 0.0, 2.3);
  vPw = (pM * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPt;\nvarying vec3 vPw;\n${noise}\nfloat pTone = 1.0; float pHgt = 0.0; float pRgh = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec3 p = vPt; int K = ${k};
    float px = length(fwidth(vPt)); // too fine to see from here? then don't draw it
    #define FD(f) clamp(1.35 - px * (f) * 1.6, 0.0, 1.0)
    if (K == 1) { vec3 w = p * 46.0; float a = sin(w.x + w.z) * sin(w.y * 1.0) * FD(16.0); float f = pF(p * 5.0); pTone = 0.9 + 0.2 * f + 0.05 * a; pHgt = 0.004 * a + 0.03 * f; }
    else if (K == 2) { vec3 q = p * vec3(9.0, 1.1, 9.0); float g = pF(q + pN(p * 2.0) * 2.0); float r = sin((p.x + p.z) * 34.0 + g * 9.0) * FD(12.0); pTone = 0.8 + 0.28 * g + 0.06 * r; pHgt = 0.012 * r * g; pRgh = 0.12 * g; }
    else if (K == 3) { float f = pF(p * 4.0); float s = mix(0.5, pN(pRo * p * 26.0), FD(26.0)); float c = smoothstep(0.03, 0.0, abs(pN(p * 2.6 + 9.0) - 0.5) - 0.004); pTone = 0.78 + 0.34 * f + 0.1 * (s - 0.5) - 0.12 * c; pHgt = 0.05 * f + 0.012 * s - 0.02 * c; }
    else if (K == 4) { float f = pF(p * 3.4); float s = mix(0.5, pN(p * vec3(60.0, 6.0, 60.0)), FD(50.0)); float d = smoothstep(0.62, 0.8, pN(p * 7.0 + 4.0)); pTone = 0.82 + 0.26 * f + 0.07 * (s - 0.5) - 0.13 * d; pHgt = 0.03 * f; pRgh = 0.2 * f + 0.22 * d + 0.08 * s - 0.1; }
    else if (K == 5) { float f = pF(p * 6.0); float s = mix(0.5, pN(p * vec3(70.0, 22.0, 70.0)), FD(60.0)); pTone = 0.84 + 0.22 * f + 0.16 * (s - 0.5); pHgt = 0.012 * s; }
    else if (K == 6) { float f = pF(p * 5.0); pTone = 0.95 + 0.09 * f; pHgt = 0.004 * f; }
    else if (K == 7) { float f = pF(p * 5.0); float s = mix(0.5, pN(p * 18.0), FD(18.0)); pTone = 0.72 + 0.42 * f + 0.14 * (s - 0.5); pHgt = 0.03 * s; }
    else if (K == 8) { float f = pF(p * 1.6); float s = mix(0.5, pF(p * 14.0), FD(14.0)); pTone = 0.82 + 0.28 * f + 0.12 * (s - 0.5); pHgt = 0.012 * s; }
    else if (K == 9) { float f = pF(p * 3.0); pTone = 0.93 + 0.12 * f; }
    else if (K == 10) { float s = mix(0.5, pN(p * vec3(50.0, 8.0, 50.0)), FD(40.0)); pTone = 0.8 + 0.36 * s; pHgt = 0.02 * s; }
    else { float f = pF(p * 4.0); pTone = 0.92 + 0.14 * f; }
    ${o.grounded === false ? '' : 'pTone *= mix(0.74, 1.0, smoothstep(-0.05, 0.5, vPw.y));'}
    diffuseColor.rgb *= pTone;
  }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor + pRgh, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float dt = dot(sx, r1);
    vec3 gr = sign(dt) * (dFdx(pHgt) * r1 + dFdy(pHgt) * r2);
    normal = normalize(abs(dt) * normal - gr * 0.9 * clamp(1.6 - length(fwidth(vPt)) * 34.0, 0.0, 1.0));
  }`)
      .replace('#include <opaque_fragment>', `float pR = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  outgoingLight += diffuseColor.rgb * pR * ${rim.toFixed(2)};
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `paint${k}|${o.grounded === false ? 0 : 1}|${rim}`;
  return m;
}

const mats = new Map<string, THREE.MeshStandardMaterial>();
const basics = new Map<string, THREE.MeshBasicMaterial>();
export function paint(color: string, stuff: Stuff = 'plain', rough = ROUGH[stuff], metal = stuff === 'metal' ? 0.82 : 0): THREE.MeshStandardMaterial {
  const k = `${color}|${stuff}|${rough}|${metal}`;
  let m = mats.get(k);
  if (!m) mats.set(k, (m = patch(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: THREE.DoubleSide }), stuff)));
  return m;
}
export function glow(color: string, opacity = 1): THREE.MeshBasicMaterial {
  const k = `${color}|${opacity}`;
  let m = basics.get(k);
  if (!m) basics.set(k, (m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })));
  return m;
}
const geos = new Map<string, THREE.BufferGeometry>();
export function geo(k: string, f: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geos.get(k);
  if (!g) geos.set(k, (g = f()));
  return g;
}
export function disposePaint() {
  for (const m of [mats, basics, geos] as Map<string, { dispose(): void }>[]) {
    m.forEach((x) => x.dispose());
    m.clear();
  }
}

export type V = [number, number, number];
export type G = THREE.Object3D;
export const put = (p: G, g: THREE.BufferGeometry, m: THREE.Material, at: V = [0, 0, 0], s: V | number = 1, r: V = [0, 0, 0]) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(...at);
  if (typeof s === 'number') o.scale.setScalar(s);
  else o.scale.set(...s);
  o.rotation.set(...r);
  o.castShadow = o.receiveShadow = !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial;
  p.add(o);
  return o;
};
export const group = (p: G, at: V = [0, 0, 0], r: V = [0, 0, 0], s = 1) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...r);
  g.scale.setScalar(s);
  p.add(g);
  return g;
};
export const SPH = () => geo('sph', () => new THREE.SphereGeometry(1, 26, 18));
export const HALF = () => geo('half', () => new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2));
export const CYL = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 26));
export const CONE = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 26));
export const FLAME = () => geo('flame', () => new THREE.LatheGeometry([[0, -1], [0.5, -0.86], [0.88, -0.5], [0.96, -0.12], [0.72, 0.36], [0.36, 0.86], [0.1, 1.35], [0, 1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 18));
export const CONE4 = () => geo('cone4', () => new THREE.ConeGeometry(1, 1, 4));
export const TOR = (t: number, a = Math.PI * 2) => geo(`tor${t}|${a}`, () => new THREE.TorusGeometry(1, t, 10, 34, a));
export const CAPS = (r: number, l: number) => geo(`caps${r}|${l}`, () => new THREE.CapsuleGeometry(r, l, 6, 14));
/** box with softened edges */
export function RBOX(w: number, h: number, d: number, r = 0.03): THREE.BufferGeometry {
  return geo(`rb${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}|${r}`, () => {
    const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
    const p = g.attributes.position;
    const q = new THREE.Vector3();
    const c = new THREE.Vector3();
    const k = Math.min(r, w / 2, h / 2, d / 2);
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i);
      // inner grid lines go to where the rounding starts
      const f = (v: number, s: number) => (Math.abs(v) > s / 2 - 1e-4 ? v : Math.sign(v) * (s / 2 - k));
      q.set(f(q.x, w), f(q.y, h), f(q.z, d));
      c.set(THREE.MathUtils.clamp(q.x, -w / 2 + k, w / 2 - k), THREE.MathUtils.clamp(q.y, -h / 2 + k, h / 2 - k), THREE.MathUtils.clamp(q.z, -d / 2 + k, d / 2 - k));
      const n = q.clone().sub(c);
      if (n.lengthSq() > 0) q.copy(c).addScaledVector(n.normalize(), k);
      p.setXYZ(i, q.x, q.y, q.z);
    }
    g.computeVertexNormals();
    return g;
  });
}
export const LATHE = (k: string, pts: number[][], seg = 32, a0 = 0, a1 = Math.PI * 2) => geo(`lat${k}`, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, a0, a1));
/** cloth hanging in folds: profile from top to hem, the folds deepen on the way down */
export const DRAPE = (k: string, pts: number[][], folds = 9, deep = 0.1, a0 = 0, a1 = Math.PI * 2) =>
  geo(`drape${k}`, () => {
    const seg = folds * 8;
    const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, a0, a1);
    const p = g.attributes.position;
    const y0 = pts[0][1];
    const y1 = pts[pts.length - 1][1];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const u = THREE.MathUtils.clamp((y - y0) / (y1 - y0 || 1), 0, 1);
      const a = Math.atan2(x, z);
      const f = 1 + deep * u * (0.75 * Math.sin(a * folds) + 0.25 * Math.sin(a * (folds * 2 + 1) + 1.3));
      p.setXYZ(i, x * f, y, z * f);
    }
    g.computeVertexNormals();
    return g;
  });
export const TUBE = (k: string, pts: V[], r: number, seg = 20) => geo(`tube${k}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 8));

export const sph = (p: G, c: string, at: V, s: V | number, r?: V, st: Stuff = 'plain', rough?: number) => put(p, SPH(), paint(c, st, rough), at, s, r);
export const cyl = (p: G, c: string, at: V, s: V, r?: V, st: Stuff = 'plain', rough?: number) => put(p, CYL(), paint(c, st, rough), at, s, r);
export const cone = (p: G, c: string, at: V, s: V, r?: V, st: Stuff = 'plain') => put(p, CONE(), paint(c, st), at, s, r);
export const box = (p: G, c: string, at: V, s: V, r?: V, st: Stuff = 'plain', soft = 0.03) => put(p, RBOX(s[0], s[1], s[2], soft), paint(c, st), at, 1, r);

/** many copies of one thing in one go */
export function many(p: G, g: THREE.BufferGeometry, m: THREE.Material, n: number, f: (i: number, o: THREE.Object3D, c: THREE.Color) => void, tint = false) {
  const im = new THREE.InstancedMesh(g, m, n);
  const o = new THREE.Object3D();
  const c = new THREE.Color('#ffffff');
  for (let i = 0; i < n; i++) {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); c.set('#ffffff');
    f(i, o, c);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    if (tint) im.setColorAt(i, c);
  }
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  p.add(im);
  return im;
}
/** steady made-up numbers, the same every time */
export const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
