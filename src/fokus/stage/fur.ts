import * as THREE from 'three';

// Plush pile drawn as shells: the same skinned mesh repeated a few times,
// each copy pushed a little further out and thinned to strands by a cell
// hash on the rest pose, so the strands stay put when he moves.

export interface FurUniforms {
  uKey: { value: THREE.Vector3 };
  uKeyCol: { value: THREE.Color };
  uSky: { value: THREE.Color };
  uGround: { value: THREE.Color };
  uRim: { value: THREE.Color };
  uWhite: { value: THREE.Color };
  uBlack: { value: THREE.Color };
  uInner: { value: THREE.Color };
  uDensity: { value: number };
  uLen: { value: number };
  uSway: { value: THREE.Vector3 };
  uCheek: { value: THREE.Vector2 };
  /** 0 clean .. 1 just back from a very long walk */
  uDust: { value: number };
}

export function furUniforms(): FurUniforms {
  return {
    uKey: { value: new THREE.Vector3(0.45, 0.8, 0.65).normalize() },
    uKeyCol: { value: new THREE.Color(1.0, 0.97, 0.92).multiplyScalar(0.8) },
    uSky: { value: new THREE.Color(0.56, 0.6, 0.78).multiplyScalar(0.5) },
    uGround: { value: new THREE.Color(0.52, 0.42, 0.46).multiplyScalar(0.36) },
    uRim: { value: new THREE.Color(1, 1, 1).multiplyScalar(0.28) },
    uWhite: { value: new THREE.Color('#fbfaff') },
    uBlack: { value: new THREE.Color('#1d1a22') },
    uInner: { value: new THREE.Color('#dcd3da') },
    uDensity: { value: 96 },
    uLen: { value: 1 },
    uSway: { value: new THREE.Vector3() },
    uCheek: { value: new THREE.Vector2() },
    uDust: { value: 0 },
  };
}

const vert = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 comb;
attribute vec4 tone; // black, light, length, inner ear
attribute float shell;
uniform float uLen;
uniform vec3 uSway;
uniform vec2 uCheek; // how stuffed each cheek is
varying vec3 vRest;
varying vec3 vN;
varying vec3 vV;
varying vec4 vTone;
varying float vH;
void main() {
  vH = shell;
  vTone = tone;
  vRest = position;
  float L = tone.z * 0.1 * uLen;
  vec3 lean = comb * 0.85;
  vec3 off = normalize(normal + lean * shell * 0.9) * L * shell;
  vec3 transformed = position + off;
  float side = position.x > 0.0 ? uCheek.x : uCheek.y;
  float puff = exp(-dot((position - vec3(sign(position.x) * 0.25, 1.23, 0.3)) / vec3(0.15, 0.12, 0.16), (position - vec3(sign(position.x) * 0.25, 1.23, 0.3)) / vec3(0.15, 0.12, 0.16)));
  transformed += normalize(vec3(sign(position.x) * 0.9, 0.05, 0.35)) * 0.075 * side * puff;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  wp.xyz += uSway * L * shell * shell;
  vN = normalize(mat3(modelMatrix) * objectNormal);
  vV = cameraPosition - wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const frag = /* glsl */ `
precision highp float;
uniform vec3 uKey, uKeyCol, uSky, uGround, uRim, uWhite, uBlack, uInner;
uniform float uDensity, uDust;
varying vec3 vRest;
varying vec3 vN;
varying vec3 vV;
varying vec4 vTone;
varying float vH;
vec4 hash4(vec3 p) {
  vec4 q = fract(vec4(p.xyzx) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
void main() {
  // turned and gently warped, so no part of him lines up with the grid
  vec3 q = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * vRest;
  q += 0.012 * sin(q.yzx * 21.0 + sin(q.zxy * 13.0) * 1.5);
  vec3 g = q * uDensity;
  vec3 c = floor(g);
  vec4 r = hash4(c + 71.0);
  // soft clumps, so the pile looks brushed by a child and not by a machine
  float clump = 0.5 + 0.5 * sin(vRest.x * 23.0 + sin(vRest.y * 19.0) * 1.7) * sin(vRest.y * 27.0 + sin(vRest.z * 17.0) * 2.1);
  float tall = 0.45 + 0.4 * r.w + 0.25 * clump;
  if (vH > 0.0) {
    float d = length(fract(g) - 0.5 - (r.xyz - 0.5) * 0.6);
    float h = vH / tall;
    if (h > 1.0 || d > 0.7 * (1.0 - h * 0.9)) discard;
  }
  vec3 N = normalize(vN);
  vec3 V = normalize(vV);
  float black = clamp(vTone.x + (r.w - 0.5) * 0.35 * step(0.02, vTone.x) * step(vTone.x, 0.98), 0.0, 1.0);
  vec3 base = mix(uWhite, uInner, vTone.w * 0.8);
  base = mix(base, uBlack, smoothstep(0.35, 0.65, black));
  float smudge = 0.5 + 0.5 * sin(vRest.x * 9.0 + sin(vRest.y * 7.0) * 2.0) * sin(vRest.y * 11.0 + sin(vRest.z * 8.0 + vRest.x * 5.0) * 1.8);
  base = mix(base, vec3(0.42, 0.31, 0.21), uDust * (1.0 - 0.6 * black) * clamp(0.12 + 0.85 * smoothstep(0.5, 0.95, smudge) + 0.3 * (0.7 - vRest.y), 0.06, 0.78));
  base *= 0.94 + 0.1 * r.w;
  float ao = mix(0.3, 1.0, vTone.y);
  float depth = mix(0.66, 1.05, smoothstep(0.0, 0.75, vH));
  float nl = dot(N, uKey);
  float wrap = clamp((nl + 0.45) / 1.45, 0.0, 1.0);
  wrap = wrap * wrap * (3.0 - 2.0 * wrap);
  vec3 amb = mix(uGround, uSky, N.y * 0.5 + 0.5);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  vec3 col = base * (uKeyCol * wrap * mix(ao, 1.0, 0.45) + amb * ao) * depth * 1.24;
  col += uRim * fres * (0.35 + 0.65 * vH) * mix(1.0, 0.22, step(0.5, black)) * ao;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function furMaterial(u: FurUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, vertexShader: vert, fragmentShader: frag });
}

export interface ModelData {
  position: Int16Array;
  bones: Uint8Array; // 2 per vertex
  normal: Int8Array;
  weight: Uint8Array;
  comb: Int8Array;
  tone: Uint8Array;
  index: Uint16Array;
  count: number;
}

export function parseModel(buf: ArrayBuffer): ModelData {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x464f4b31) throw new Error('not a fokus model');
  const n = dv.getUint32(4, true);
  const ni = dv.getUint32(8, true);
  const position = new Int16Array(n * 3);
  const bones = new Uint8Array(n * 2);
  const normal = new Int8Array(n * 3);
  const weight = new Uint8Array(n);
  const comb = new Int8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const o = 16 + i * 8;
    const o2 = 16 + n * 8 + i * 4;
    const o3 = 16 + n * 12 + i * 4;
    for (let a = 0; a < 3; a++) {
      position[i * 3 + a] = dv.getInt16(o + a * 2, true);
      normal[i * 3 + a] = dv.getInt8(o2 + a);
      comb[i * 3 + a] = dv.getInt8(o3 + a);
    }
    bones[i * 2] = dv.getUint8(o + 6);
    bones[i * 2 + 1] = dv.getUint8(o + 7);
    weight[i] = dv.getUint8(o2 + 3);
  }
  const tone = new Uint8Array(buf.slice(16 + n * 16, 16 + n * 20));
  const index = new Uint16Array(buf.slice(16 + n * 20, 16 + n * 20 + ni * 2));
  return { position, bones, normal, weight, comb, tone, index, count: n };
}

export function furGeometry(m: ModelData, shells: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const pos = new Float32Array(m.count * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = m.position[i] / 10000;
  const si = new Uint8Array(m.count * 4);
  const sw = new Float32Array(m.count * 4);
  for (let i = 0; i < m.count; i++) {
    si[i * 4] = m.bones[i * 2];
    si[i * 4 + 1] = m.bones[i * 2 + 1];
    const w = m.weight[i] / 255;
    sw[i * 4] = 1 - w;
    sw[i * 4 + 1] = w;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3, true));
  g.setAttribute('comb', new THREE.BufferAttribute(m.comb, 3, true));
  g.setAttribute('tone', new THREE.BufferAttribute(m.tone, 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(new THREE.BufferAttribute(m.index, 1));
  g.setAttribute('shell', new THREE.InstancedBufferAttribute(new Float32Array(shells), 1));
  setShells(g, shells);
  return g;
}

/** Fewer layers for slower phones. Outermost first, so hidden ones are skipped early. */
export function setShells(g: THREE.InstancedBufferGeometry, n: number) {
  const a = g.getAttribute('shell') as THREE.InstancedBufferAttribute;
  const k = Math.min(n, a.count);
  for (let i = 0; i < k; i++) a.setX(k - 1 - i, (i / Math.max(1, k - 1)) * 0.97);
  a.needsUpdate = true;
  g.instanceCount = k;
}
