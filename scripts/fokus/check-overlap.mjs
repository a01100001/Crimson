// Does any movement push one part of him through another? Every clip is played,
// with and without armour, and the arms, the sword, the shield and whatever he
// holds are measured against his own shape (distances in his own units; he is
// about 2.3 tall, his fur is 0.05 deep, a paw is 0.13 in radius).
//   node scripts/fokus/check-overlap.mjs [clip]
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as shape from './shape.mjs';

const dir = mkdtempSync(join(tmpdir(), 'fokus-'));
const root = new URL('../../', import.meta.url).pathname;
await build({ stdin: { contents: "export * from './src/fokus/stage/rig'; export * from './src/fokus/stage/anim'; export * from './src/fokus/stage/armor'; export { parseModel } from './src/fokus/stage/fur'; export * as THREE from 'three';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', outfile: join(dir, 'm.mjs'), logLevel: 'error' });
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const { buildRig, buildArmor, Animator, CLIP_NAMES, CLIP_LENGTH, parseModel, BONES, THREE } = await import(pathToFileURL(join(dir, 'm.mjs')));
const file = readFileSync(join(root, 'public/fokus/fokus.bin'));
const model = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const rig = buildRig(model, 1);
const armor = buildArmor(rig);
const anim = new Animator(rig);
anim.sword = armor.sword; anim.shield = armor.shield; anim.life = 0;
const iArmU = BONES.indexOf('armU'), iArmL = BONES.indexOf('armL');
const soft = [];
for (let i = 0; i < model.count; i += 3) {
  const b = [model.bones[i * 2], model.bones[i * 2 + 1]];
  if (!b.includes(iArmL)) continue;
  const p = [0, 1, 2].map((a) => model.position[i * 3 + a] / 10000);
  if (Math.hypot(p[0] + 0.3, p[1] - 0.92, p[2] - 0.02) < 0.24) continue; // the shoulder belongs inside
  soft.push({ p: new THREE.Vector3(...p), w: model.weight[i] / 255 });
}
rig.root.updateMatrixWorld(true);
const collect = (o, keep) => { const out = []; o.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += Math.max(1, Math.floor(a.count / 40))) { const v = new THREE.Vector3().fromBufferAttribute(a, i); if (!keep || keep(v.clone().applyMatrix4(m.matrixWorld))) out.push([m, v]); } }); return out; };
const metal = collect(rig.bones.bioL);
const A = anim.arms;
const v = new THREE.Vector3(), q = new THREE.Vector3();
/** how deep a point (in root space) is inside him */
const inside = (p) => {
  let worst = 0, where = '';
  const t = (bone, f, name) => { q.copy(p).applyMatrix4(inv[bone]); const d = -f([q.x, q.y, q.z]); if (d > worst) { worst = d; where = name; } };
  t('head', shape.head, 'head');
  q.copy(p).applyMatrix4(inv.chest); if (q.y > 0.62) t('chest', shape.body, 'chest');
  q.copy(p).applyMatrix4(inv.hips); if (q.y < 0.66) t('hips', shape.body, 'belly');
  t('legL', (x) => (x[0] > 0 ? shape.leg(x) : 1), 'left leg'); t('legR', (x) => (x[0] < 0 ? shape.leg([-x[0], x[1], x[2]]) : 1), 'right leg');
  return [worst, where];
};
const inv = {};
const only = process.argv[2];
let bad = 0;
const LIMIT = { arm: 0.045, metal: 0.045, held: 0.05 };
for (const mode of ['', 's', 'asd', 'as']) {
  for (const clip of CLIP_NAMES) {
    if (only && clip !== only) continue;
    if (mode && ['eat', 'tinker', 'knit', 'sleep', 'flower', 'read'].includes(clip)) continue;
    armor.show(mode.includes('a')); armor.sword.visible = mode.includes('s'); armor.shield.visible = mode.includes('d'); A.armored = mode.includes('a');
    const worst = {};
    const note = (k, d, where, t) => { if (!worst[k] || d > worst[k].d) worst[k] = { d, where, t }; };
    const len = clip === 'tinker' ? 15 : CLIP_LENGTH[clip] || 4;
    for (const style of clip === 'eat' ? ['bowl', 'hand', 'cup'] : ['bowl']) {
      anim.kit.style = style;
      for (let t = 0; t < len; t += len / (clip === 'tinker' || clip === 'eat' ? 90 : 26)) {
        anim.hold(clip, t); rig.root.position.set(0, 0, 0); rig.root.rotation.set(0, 0, 0); rig.root.scale.set(1, 1, 1); rig.root.updateMatrixWorld(true);
        for (const b of BONES) inv[b] = A.m[b].clone().invert();
        A.refresh(); for (const b of BONES) inv[b] = A.m[b].clone().invert();
        for (const s of soft) { v.copy(s.p).applyMatrix4(A.m.armU).lerp(q.copy(s.p).applyMatrix4(A.m.armL), s.w); const [d, w] = inside(v.clone()); note('arm', d, w, t); }
        for (const [m, p] of metal) { const [d, w] = inside(v.copy(p).applyMatrix4(m.matrixWorld).clone()); note('metal', d, w, t); }
        const held = [];
        if (armor.sword.visible) held.push(['sword', armor.sword]); if (armor.shield.visible) held.push(['shield', armor.shield]);
        for (const [n, it] of Object.entries(anim.kit.items)) if (it.g.visible && !['roll', 'steam', 'crumbs', 'noodles', 'sparks', 'drop'].includes(n)) held.push([n, it.g]);
        for (const [n, o] of held) for (const [m, p] of collect(o)) { const [d, w] = inside(v.copy(p).applyMatrix4(m.matrixWorld).clone()); note(n, d, w, t); }
      }
    }
    const over = Object.entries(worst).filter(([k, x]) => x.d > (LIMIT[k] ?? LIMIT.held));
    if (over.length) { bad++; console.log(`${clip}${mode ? ':' + mode : ''}`.padEnd(14), over.map(([k, x]) => `${k} ${x.d.toFixed(2)} in ${x.where} @${x.t.toFixed(1)}`).join(' · ')); }
  }
}
console.log(bad ? `${bad} movements overlap` : 'no overlaps');
