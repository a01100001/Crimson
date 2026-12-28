import * as THREE from 'three';
import type { ThemeId } from '@/lib/types';
import { DAY, DUSK, NIGHT, type Look, type Stage } from './stage';
import { makeProp } from './world';
import { RBOX, many, patch } from './paint';
import type { Clip } from './anim';
import { PAPERS, type PaperId } from './papers';
import { SHADES, drawShades } from './shades';
import { THINGS, type Thing } from './poke';
import { Company, HIS } from './company';
import { Traces } from './traces';

// His home: one warm little room under the stairs of the app. Everything is
// simple shapes in code, coloured to match the theme she picked.

export type Spot = 'rug' | 'bed' | 'bowl' | 'bench' | 'window' | 'door' | 'out' | 'near' | 'doze';
export type FoodId = 'ramen' | 'sushi' | 'dumplings' | 'mochi' | 'date' | 'chocolate' | 'cheese' | 'cookie' | 'tea' | 'wrap' | 'berries' | 'cereal';

const SPOTS: Record<Spot, { at: [number, number]; face: number }> = {
  rug: { at: [0, 0.55], face: 0.08 },
  bed: { at: [-1.35, -0.42], face: 0.25 },
  bowl: { at: [0.72, 0.62], face: 0.25 },
  bench: { at: [1.2, -0.18], face: -0.55 },
  window: { at: [0.02, -0.72], face: 2.9 },
  door: { at: [1.62, -0.95], face: 0 },
  out: { at: [1.7, -2.4], face: 0 },
  near: { at: HIS, face: 0.34 },
  doze: { at: [0.12, 1.42], face: 0.02 }, // most of it on her side
};

const PALETTE: Record<ThemeId, { wall: string; wall2: string; floor: string; rug: string; rug2: string; wood: string; bed: string; pillow: string; accent: string }> = {
  ay: { wall: '#4a4170', wall2: '#3b3459', floor: '#6b4f52', rug: '#b96a78', rug2: '#e8c98a', wood: '#7d5744', bed: '#7a6bb0', pillow: '#f0dfe8', accent: '#f5d88a' },
  ada: { wall: '#a9bfa8', wall2: '#8ea78f', floor: '#b98d62', rug: '#b05a3f', rug2: '#f0e2c4', wood: '#8a5f3c', bed: '#3f6b55', pillow: '#f5f2ea', accent: '#c9a24e' },
  seker: { wall: '#ffc9b5', wall2: '#ffb29c', floor: '#d99a6c', rug: '#8fd5c8', rug2: '#fff1c9', wood: '#b0724a', bed: '#ff8f80', pillow: '#fff8f1', accent: '#ffc94d' },
};

/** the evening that the garden calls: one light on, and it isn't in here */
const DARK: Look = { key: '#8ea2e0', keyPower: 0.13, sky: '#4c5590', ground: '#2f2740', rim: '#ffc988', rimPower: 0.42, env: 0.07 };
const blend = (a: Look, b: Look, k: number): Look => {
  const c = (x: THREE.ColorRepresentation, y: THREE.ColorRepresentation) => new THREE.Color(x).lerp(new THREE.Color(y), k), n = (x: number, y: number) => x + (y - x) * k;
  return { key: c(a.key, b.key), keyPower: n(a.keyPower, b.keyPower), sky: c(a.sky, b.sky), ground: c(a.ground, b.ground), rim: c(a.rim, b.rim), rimPower: n(a.rimPower, b.rimPower), env: n(a.env, b.env) };
};
/** how long somebody takes to cross the window */
const PASS = 5.2;

/** as many stripes as fit between the foot of the bed and the pillow */
export const WOOL_MAX = 14;

const NEARER = new THREE.Vector3(), BESIDE = new THREE.Vector3(0.04, 1.36, 1.2);

export class Den {
  readonly group = new THREE.Group();
  spot: Spot = 'rug';
  /** what can be read in here */
  readonly papers: Partial<Record<PaperId, THREE.Mesh>> = {};
  private trash: { dispose(): void }[] = [];
  private lampLight = new THREE.PointLight('#ffc27a', 0, 7, 1.6);
  private lampMat!: THREE.MeshStandardMaterial;
  private sky!: THREE.MeshBasicMaterial;
  private stars!: THREE.Object3D;
  private orb!: THREE.Mesh;
  private rainG = new THREE.Group();
  private note!: THREE.Object3D;
  private leaf!: THREE.Object3D;
  private zzz: THREE.Sprite[] = [];
  private bowlFood = new THREE.Group();
  private walk: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; heading: number; then?: () => void } | null = null;
  private face = 0;
  private time = 0;
  private doorOpen = 0;
  private doorWant = 0;
  private raining = false;
  private steam: THREE.Mesh[] = [];
  private flames: THREE.Mesh[] = [];
  private stand!: THREE.Object3D;
  private trophies = new THREE.Group();
  private blanket = new THREE.Group();
  private hole!: THREE.Mesh;
  private beam = new THREE.Group();
  private dust: THREE.Mesh[] = [];
  private shades?: THREE.Texture;
  private shadeG!: THREE.Mesh;
  private calling = false;
  private dark = 0;
  private light: { look: Look; lamp: number; sky: THREE.Color; orb: boolean; stars: boolean } = { look: DAY, lamp: 0, sky: new THREE.Color('#9fd6f0'), orb: true, stars: false };
  private halo!: THREE.Mesh;
  private lit: Thing[] = [];

  private company?: Company;
  /** what the story has left in here */
  traces!: Traces;
  private wool: string[] = [];
  private close = 0;
  private closer = 0;

  constructor(private stage: Stage, private theme: ThemeId) {
    this.build(theme);
    stage.scene.add(this.group);
    this.place('rug');
    stage.rig.fur.uDensity.value = 74;
    stage.light(0, -0.3, 3.4);
  }

  private std(color: string, rough = 0.9, extra: THREE.MeshStandardMaterialParameters = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    // the finish says what it is made of
    if (!extra.transparent && !extra.emissive) patch(m, extra.metalness ? 'metal' : rough >= 0.98 ? 'cloth' : rough >= 0.93 ? 'earth' : rough >= 0.68 && rough <= 0.82 ? 'wood' : rough < 0.45 ? 'glaze' : 'skin', { grounded: false });
    this.trash.push(m);
    return m;
  }
  private add(g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], parent: THREE.Object3D = this.group, r?: [number, number, number]) {
    const o = new THREE.Mesh(g, m);
    o.position.set(...p);
    if (r) o.rotation.set(...r);
    const lit = m as THREE.MeshStandardMaterial;
    o.receiveShadow = !!lit.isMeshStandardMaterial;
    g.computeBoundingSphere();
    o.castShadow = o.receiveShadow && !lit.transparent && g.boundingSphere!.radius > 0.09;
    parent.add(o);
    this.trash.push(g);
    return o;
  }

  private build(theme: ThemeId) {
    const c = PALETTE[theme];
    const wood = this.std(c.wood, 0.75);
    const wood2 = this.std(new THREE.Color(c.wood).multiplyScalar(0.72).getStyle(), 0.8);
    const metal = this.std('#a9aeb8', 0.35, { metalness: 0.85 });
    // floor boards
    const board = this.std('#ffffff', 0.7);
    const tone = new THREE.Color();
    many(this.group, RBOX(1, 1, 1, 0.03), board, 108, (i, m, col) => {
      const r = i % 18;
      const k = Math.floor(i / 18);
      m.position.set((r - 8.5) * 0.5, -0.052, -1.2 + k * 1.9 + (r % 2) * 0.95);
      m.scale.set(0.486, 0.1, 1.87);
      col.copy(tone.set(c.floor)).multiplyScalar(0.84 + 0.3 * ((i * 0.618) % 1));
    }, true).castShadow = false;
    this.add(new THREE.BoxGeometry(9, 0.05, 12), wood2, [0, -0.09, 4.0]).castShadow = false;
    // walls with a wainscot
    this.add(new THREE.BoxGeometry(9, 7, 0.12), this.std(c.wall, 0.95), [0, 3.5, -1.6]);
    for (let i = 0; i < 16; i++) this.add(RBOX(0.54, 0.76, 0.06, 0.02).clone(), this.std(new THREE.Color(c.wall2).multiplyScalar(i % 2 ? 1 : 0.92).getStyle(), 0.8), [(i - 7.5) * 0.56, 0.37, -1.52]);
    this.add(new THREE.BoxGeometry(9, 0.07, 0.1), wood, [0, 0.77, -1.5]);

    // round window with a sky that keeps his time
    const win = new THREE.Group();
    win.position.set(-0.08, 2.0, -1.53);
    this.group.add(win);
    this.sky = new THREE.MeshBasicMaterial({ color: '#9fd3ee' });
    this.trash.push(this.sky);
    this.add(new THREE.CircleGeometry(0.62, 40), this.sky, [0, 0, 0.02], win);
    this.orb = this.add(new THREE.CircleGeometry(0.13, 24), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), [0.2, 0.18, 0.03], win);
    this.stars = new THREE.Group();
    const starM = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.trash.push(starM, this.orb.material as THREE.Material);
    [[-0.35, 0.25], [-0.1, 0.42], [-0.42, -0.05], [0.05, 0.1], [-0.2, -0.3], [0.4, -0.12], [0.28, -0.35]].forEach(([x, y], i) => this.add(new THREE.CircleGeometry(0.008 + (i % 3) * 0.004, 8), starM, [x, y, 0.03], this.stars));
    win.add(this.stars);
    const hill = new THREE.MeshBasicMaterial({ color: new THREE.Color(c.wall2).multiplyScalar(0.55) });
    this.trash.push(hill);
    const hills = new THREE.Shape();
    hills.absarc(0, 0, 0.62, Math.PI * 1.12, Math.PI * 1.88, false);
    hills.quadraticCurveTo(0.2, -0.02, -0.05, -0.2);
    hills.quadraticCurveTo(-0.35, -0.05, -0.57, -0.23);
    this.add(new THREE.ShapeGeometry(hills, 20), hill, [0, 0, 0.035], win);
    const drop = new THREE.MeshBasicMaterial({ color: '#dff1ff', transparent: true, opacity: 0.75 });
    this.trash.push(drop);
    for (let i = 0; i < 16; i++) {
      const d = this.add(new THREE.PlaneGeometry(0.007, 0.09), drop, [Math.sin(i * 7.3) * 0.5, 0, 0.045], this.rainG);
      d.userData.k = (i * 0.618) % 1;
    }
    this.rainG.visible = false;
    win.add(this.rainG);
    // whoever is out there
    const cv = this.canvas(256 * SHADES, 256);
    if (cv) {
      drawShades(cv);
      this.shades = new THREE.CanvasTexture(cv.canvas);
      this.shades.wrapS = THREE.RepeatWrapping;
      this.shades.repeat.x = 1 / SHADES;
      this.trash.push(this.shades);
    }
    const shade = new THREE.MeshBasicMaterial({ map: this.shades ?? null, transparent: true, depthWrite: false, opacity: 0 });
    this.trash.push(shade);
    this.shadeG = this.add(new THREE.CircleGeometry(0.62, 40), shade, [0, 0, 0.042], win);
    this.shadeG.visible = false;
    this.add(new THREE.TorusGeometry(0.64, 0.055, 12, 48), wood, [0, 0, 0.05], win);
    this.add(new THREE.BoxGeometry(1.24, 0.035, 0.05), wood, [0, 0, 0.05], win);
    this.add(new THREE.BoxGeometry(0.035, 1.24, 0.05), wood, [0, 0, 0.05], win);

    this.traces = new Traces(this.group, win, () => this.leaf, c.wood, new THREE.Color(c.wood).multiplyScalar(0.72).getStyle());

    // rug
    this.add(new THREE.CylinderGeometry(1.02, 1.02, 0.02, 48), this.std(c.rug, 1), [0, 0.008, 0.55]);
    this.add(new THREE.TorusGeometry(0.86, 0.028, 6, 48), this.std(c.rug2, 1), [0, 0.018, 0.55], this.group, [Math.PI / 2, 0, 0]).scale.z = 0.4;
    this.add(new THREE.TorusGeometry(0.6, 0.02, 6, 40), this.std(c.rug2, 1), [0, 0.018, 0.55], this.group, [Math.PI / 2, 0, 0]).scale.z = 0.4;

    // bed: a low crate, one cushion, one pillow and a blanket he denies owning
    const bed = new THREE.Group();
    bed.position.set(-1.62, 0, -0.62);
    this.group.add(bed);
    this.add(new THREE.BoxGeometry(2.05, 0.2, 1.18), wood, [0, 0.12, 0], bed);
    this.add(new THREE.BoxGeometry(0.1, 0.62, 1.24), wood2, [-1.0, 0.31, 0], bed);
    const soft = new THREE.SphereGeometry(1, 28, 18);
    const cushion = this.add(soft, this.std(c.bed, 1), [0.02, 0.24, 0], bed);
    cushion.scale.set(1.02, 0.16, 0.6);
    const pil = this.add(new THREE.SphereGeometry(1, 24, 16), this.std(c.pillow, 1), [-0.62, 0.4, 0], bed);
    pil.scale.set(0.34, 0.13, 0.46);

    // a knitted blanket, stripe by stripe, folded over the foot of the bed
    bed.add(this.blanket);
    this.setWool(Array.from({ length: 7 }, (_, i) => (i % 2 ? c.rug : c.rug2)));
    // yarn, with needles in it
    const yarn = new THREE.Group();
    yarn.position.set(-0.98, 0, 0.62);
    this.group.add(yarn);
    ([[0, 0.13, 0, 0.13, c.rug], [0.2, 0.1, 0.1, 0.1, c.accent], [0.05, 0.09, 0.22, 0.09, c.bed]] as [number, number, number, number, string][]).forEach(([x, y, z, r, col], i) => {
      const m = this.std(col, 1);
      this.add(new THREE.SphereGeometry(r, 18, 12), m, [x, y, z], yarn);
      for (let k = 0; k < 5; k++) this.add(new THREE.TorusGeometry(r * 0.985, r * 0.07, 6, 26), m, [x, y, z], yarn, [k * 0.7 + i, k * 1.1, 0]);
    });
    for (const a of [0.5, -0.35]) this.add(new THREE.CylinderGeometry(0.009, 0.009, 0.5, 8), metal, [0.02 + a * 0.12, 0.3, 0], yarn, [0.2, 0, a]);

    // shield and wooden sword, for guests of rank
    const arms = new THREE.Group();
    arms.position.set(-1.72, 2.42, -1.5);
    this.group.add(arms);
    const sh = new THREE.Shape();
    sh.moveTo(-0.24, 0.26); sh.lineTo(0.24, 0.26); sh.lineTo(0.24, 0); sh.quadraticCurveTo(0.22, -0.22, 0, -0.34); sh.quadraticCurveTo(-0.22, -0.22, -0.24, 0); sh.closePath();
    for (const s of [1, -1]) {
      const sw = new THREE.Group();
      sw.rotation.z = s * 0.85;
      this.add(new THREE.BoxGeometry(0.05, 0.95, 0.02), s > 0 ? metal : wood2, [0, 0.02, 0.015], sw);
      this.add(new THREE.BoxGeometry(0.2, 0.035, 0.035), this.std(c.accent, 0.4, { metalness: 0.5 }), [0, -0.36, 0.02], sw);
      arms.add(sw);
    }
    this.add(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), this.std(c.rug, 0.55), [0, 0, 0.03], arms);
    const cream = this.std(c.pillow, 0.7);
    this.add(new THREE.SphereGeometry(0.085, 16, 10), cream, [0, -0.05, 0.09], arms).scale.set(1.15, 0.9, 0.25);
    for (const [x, y] of [[-0.11, 0.05], [-0.04, 0.1], [0.04, 0.1], [0.11, 0.05]]) this.add(new THREE.SphereGeometry(0.036, 12, 8), cream, [x, y, 0.09], arms).scale.z = 0.3;

    // the pot that is never allowed to go cold
    const pot = new THREE.Group();
    pot.position.set(-0.62, 0, -1.18);
    pot.scale.setScalar(0.62);
    this.group.add(pot);
    const dark = this.std('#33313c', 0.5, { metalness: 0.5 });
    for (let k = 0; k < 3; k++) this.add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), dark, [Math.sin(k * 2.09) * 0.36, 0.68, Math.cos(k * 2.09) * 0.36], pot, [Math.cos(k * 2.09) * -0.27, 0, Math.sin(k * 2.09) * 0.27]);
    this.add(new THREE.SphereGeometry(0.34, 24, 14, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.62), dark, [0, 0.62, 0], pot).material = this.std('#33313c', 0.5, { metalness: 0.5, side: THREE.DoubleSide });
    this.add(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 24), this.std('#d99a4c', 0.3), [0, 0.68, 0], pot);
    for (let k = 0; k < 3; k++) this.steam.push(this.add(new THREE.SphereGeometry(0.09, 10, 8), this.std('#ffffff', 1, { transparent: true, opacity: 0.35, depthWrite: false }), [0, 1, 0], pot));
    for (let k = 0; k < 3; k++) {
      const fm = new THREE.MeshBasicMaterial({ color: ['#ff8f3c', '#ffc05a', '#ffe9a8'][k] });
      this.trash.push(fm);
      this.flames.push(this.add(new THREE.SphereGeometry(0.1 - k * 0.022, 12, 10), fm, [(k - 1) * 0.09, 0.14, k * 0.05], pot));
    }

    // his armour, on a stand made for a man
    const st = new THREE.Group();
    st.position.set(0.78, 0, -1.22);
    st.scale.setScalar(0.74);
    this.group.add(st);
    this.stand = st;
    const plate = this.std('#9aa0aa', 0.34, { metalness: 0.82, side: THREE.DoubleSide });
    const V2 = (a: number[][]) => a.map(([x, y]) => new THREE.Vector2(x, y));
    this.add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 10), wood, [0, 0.6, 0], st);
    this.add(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 20), wood2, [0, 0.03, 0], st);
    this.add(new THREE.LatheGeometry(V2([[0.36, 0.42], [0.31, 0.62], [0.29, 0.75], [0.31, 0.95], [0.26, 1.1], [0.16, 1.18]]), 28), plate, [0, 0, 0], st);
    this.add(new THREE.LatheGeometry(V2([[0.31, 1.22], [0.31, 1.32], [0.25, 1.46], [0.12, 1.55], [0, 1.57]]), 28), plate, [0, 0, 0], st, [0.05, 0, 0.12]);
    for (let k = 0; k < 4; k++) this.add(new THREE.SphereGeometry(0.05, 10, 8), this.std('#a8323c', 1), [-0.17 - k * 0.01, 1.62 + k * 0.055, -0.02 - k * 0.045], st).scale.set(0.7, 1.3, 0.9);

    // the lodger: a scorpion in a jar, rent unpaid
    const jar = new THREE.Group();
    jar.position.set(1.72, 0.66, 0.02);
    this.group.add(jar);
    this.add(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 20), this.std('#cfe6ea', 0.1, { transparent: true, opacity: 0.35 }), [0, 0.1, 0], jar);
    this.add(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 20), this.std('#e2c48c', 1), [0, 0.02, 0], jar);
    const sc = this.std('#3d2a22', 0.4);
    this.add(new THREE.SphereGeometry(0.03, 10, 8), sc, [0, 0.055, 0], jar).scale.set(0.9, 0.6, 1.5);
    for (let k = 0; k < 5; k++) this.add(new THREE.SphereGeometry(0.013, 8, 6), sc, [0, 0.06 + Math.sin(k * 0.6) * 0.05, -0.045 - Math.sin(k * 0.55) * 0.03 + k * 0.004], jar);
    for (const s of [1, -1]) this.add(new THREE.SphereGeometry(0.016, 8, 6), sc, [s * 0.038, 0.055, 0.055], jar);

    // bowl
    const bowl = this.add(new THREE.LatheGeometry([[0, 0.02], [0.13, 0.02], [0.2, 0.1], [0.215, 0.13], [0.19, 0.12], [0.12, 0.05], [0, 0.045]].map(([x, y]) => new THREE.Vector2(x, y)), 32), this.std(c.accent, 0.4), [1.18, 0, 0.98]);
    (bowl.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    this.bowlFood.position.set(1.18, 0.1, 0.98);
    this.group.add(this.bowlFood);

    // workbench for the arm
    const b = new THREE.Group();
    b.position.set(2.0, 0, 0.1);
    b.rotation.y = -0.5;
    this.group.add(b);
    this.add(new THREE.BoxGeometry(0.95, 0.07, 0.55), wood, [0, 0.62, 0], b);
    for (const [x, z] of [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]]) this.add(new THREE.BoxGeometry(0.06, 0.6, 0.06), wood2, [x, 0.3, z], b);
    this.add(new THREE.TorusGeometry(0.07, 0.022, 8, 20, 5), metal, [-0.24, 0.68, 0.05], b, [Math.PI / 2, 0, 0.6]);
    this.add(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 8), metal, [-0.12, 0.675, 0.14], b, [Math.PI / 2, 0, 0.9]);
    this.add(new THREE.CylinderGeometry(0.028, 0.034, 0.14, 10), this.std('#a8323c', 0.5), [0.02, 0.69, 0.02], b, [Math.PI / 2, 0, -0.7]);
    this.add(new THREE.CylinderGeometry(0.07, 0.07, 0.13, 20), this.std('#3b7f8a', 0.4), [0.28, 0.72, -0.08], b);
    for (let i = 0; i < 4; i++) this.add(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 6), i % 2 ? metal : this.std('#c89b4a', 0.3, { metalness: 0.9 }), [0.1 + (i % 2) * 0.07, 0.665, 0.14 + i * 0.024], b);

    // lamp
    const lamp = new THREE.Group();
    lamp.position.set(-2.2, 0, 0.55);
    this.group.add(lamp);
    this.add(new THREE.CylinderGeometry(0.14, 0.17, 0.05, 24), wood2, [0, 0.025, 0], lamp);
    this.add(new THREE.CylinderGeometry(0.02, 0.02, 1.35, 10), wood, [0, 0.7, 0], lamp);
    this.lampMat = this.std(c.accent, 0.9, { emissive: '#ffb45e', emissiveIntensity: 0, side: THREE.DoubleSide });
    this.add(new THREE.CylinderGeometry(0.15, 0.29, 0.34, 28, 1, true), this.lampMat, [0, 1.45, 0], lamp);
    this.lampLight.position.set(-2.0, 1.5, 0.75);
    this.group.add(this.lampLight);

    // shelf with jars, one of them labelled TAIL (empty)
    this.add(new THREE.BoxGeometry(1.15, 0.05, 0.26), wood, [-1.72, 1.72, -1.42]);
    const glass = this.std('#cfe6ea', 0.1, { transparent: true, opacity: 0.45 });
    [[-2.1, 0.2, '#c2563f'], [-1.78, 0.26, '#d9b84f'], [-1.42, 0.22, '#cfe6ea']].forEach(([x, h, col], i) => {
      this.add(new THREE.CylinderGeometry(0.095, 0.095, h as number, 20), glass, [x as number, 1.745 + (h as number) / 2, -1.42]);
      if (i < 2) this.add(new THREE.CylinderGeometry(0.08, 0.08, (h as number) * 0.6, 18), this.std(col as string, 0.8), [x as number, 1.75 + (h as number) * 0.3, -1.42]);
      this.add(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 20), wood2, [x as number, 1.76 + (h as number), -1.42]);
    });
    // window sill for souvenirs
    this.add(new THREE.BoxGeometry(1.0, 0.04, 0.24), wood, [-0.1, 1.345, -1.42]);
    // the label is bigger than the jar, so it hangs under it
    for (const x of [-0.2, 0.2]) this.add(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), wood2, [-1.44 + x, 1.65, -1.31]);
    const tag = this.paper('tail');
    tag.position.set(-1.44, 1.47, -1.3);
    this.group.add(tag);

    // door, with a flap for a fox and room for a note
    const door = new THREE.Group();
    door.position.set(1.7, 0, -1.52);
    this.group.add(door);
    const arch = new THREE.Shape();
    arch.moveTo(-0.62, 0); arch.lineTo(-0.62, 1.25); arch.absarc(0, 1.25, 0.62, Math.PI, 0, true); arch.lineTo(0.62, 0); arch.closePath();
    this.hole = this.add(new THREE.ShapeGeometry(arch, 24), this.std('#1b1524', 1), [0, 0, 0.02], door);
    this.invitation(arch, door);
    const leafG = new THREE.Group();
    leafG.position.set(-0.58, 0, 0.05);
    door.add(leafG);
    const inner = new THREE.Shape();
    inner.moveTo(-0.57, 0); inner.lineTo(-0.57, 1.24); inner.absarc(0, 1.24, 0.57, Math.PI, 0, true); inner.lineTo(0.57, 0); inner.closePath();
    const lg = new THREE.ExtrudeGeometry(inner, { depth: 0.05, bevelEnabled: false, curveSegments: 20 });
    this.add(lg, wood, [0.58, 0, 0], leafG);
    for (const x of [0.32, 0.84]) this.add(new THREE.BoxGeometry(0.014, 1.5, 0.004), wood2, [x, 0.75, 0.053], leafG);
    this.add(new THREE.SphereGeometry(0.045, 16, 12), this.std('#c89b4a', 0.3, { metalness: 0.9 }), [1.02, 0.85, 0.09], leafG);
    this.leaf = leafG;
    this.note = this.paper('note');
    this.note.position.set(0.5, 1.13, 0.065);
    this.note.rotation.z = -0.07;
    this.note.visible = false;
    leafG.add(this.note);
    const frame = new THREE.Shape();
    frame.moveTo(-0.7, 0); frame.lineTo(-0.7, 1.25); frame.absarc(0, 1.25, 0.7, Math.PI, 0, true); frame.lineTo(0.7, 0); frame.lineTo(0.6, 0); frame.lineTo(0.6, 1.25); frame.absarc(0, 1.25, 0.6, 0, Math.PI, false); frame.lineTo(-0.6, 0); frame.closePath();
    this.add(new THREE.ExtrudeGeometry(frame, { depth: 0.08, bevelEnabled: false, curveSegments: 20 }), wood2, [0, 0, 0.02], door);

    // a poster about the tail
    const poster = this.paper('poster');
    poster.position.set(1.06, 2.48, -1.525);
    poster.rotation.z = 0.04;
    this.group.add(poster);

    // hers: she wouldn't turn round. And what she left in the drawer
    const lost = this.paper('lost');
    lost.position.set(-1.0, 2.62, -1.525);
    lost.rotation.z = -0.05;
    const slip = this.paper('slip');
    slip.position.set(1.66, 0.9, 0.12);
    slip.rotation.set(-0.12, -0.5, 0.08);
    // ... until he finds the right word for it
    const found = this.paper('found');
    found.position.copy(lost.position);
    found.rotation.z = 0.02;
    lost.visible = slip.visible = found.visible = false;
    this.group.add(lost, slip, found);

    // sleepy letters
    for (let i = 0; i < 3; i++) {
      const s = this.glyph('z', c.pillow);
      s.visible = false;
      this.group.add(s);
      this.zzz.push(s);
    }
  }

  /** What comes in when the door is left ajar: a strip of evening, across the floor and up to her feet. */
  private invitation(arch: THREE.Shape, door: THREE.Object3D) {
    const soft = (pts: [number, number, number][], shade: number[], c: string) => {
      const g = new THREE.BufferGeometry(), k = new THREE.Color(c);
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(shade.flatMap((a) => [k.r * a, k.g * a, k.b * a]), 3));
      g.setIndex([0, 1, 2, 2, 1, 3]);
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      this.trash.push(m);
      return this.add(g, m, [0, 0, 0], this.beam);
    };
    // on the floor, on the rug, and what hangs in the air between
    soft([[1.98, 0.03, -1.44], [2.27, 0.03, -1.44], [-0.95, 0.034, 2.2], [0.95, 0.034, 2.9]], [1, 1, 0.03, 0.03], '#ffb55c');
    soft([[1.9, 0.026, -1.44], [2.32, 0.026, -1.44], [-1.7, 0.03, 1.9], [1.5, 0.03, 3.1]], [0.4, 0.4, 0, 0], '#ff9d4a');
    soft([[2.02, 0.035, -1.44], [2.23, 0.035, -1.44], [-0.45, 0.04, 2.3], [0.45, 0.04, 2.7]], [0.9, 0.9, 0, 0], '#ffd79a');
    soft([[2.12, 1.62, -1.44], [2.12, 0.03, -1.44], [0.1, 1.0, 2.5], [0, 0.04, 2.5]], [0.13, 0.5, 0, 0.1], '#ffb55c');
    soft([[2.25, 1.55, -1.44], [2.25, 0.03, -1.44], [1.0, 0.9, 2.6], [0.9, 0.04, 2.6]], [0.1, 0.36, 0, 0.06], '#ffcf8a');
    const m = new THREE.MeshBasicMaterial({ color: '#ffd79a', transparent: true, opacity: 0 });
    this.trash.push(m);
    const out = this.add(new THREE.ShapeGeometry(arch, 24), m, [0, 0, 0.022], door);
    out.name = 'evening';
    for (let i = 0; i < 14; i++) {
      const d = new THREE.MeshBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: 0, depthWrite: false });
      this.trash.push(d);
      this.dust.push(this.add(new THREE.SphereGeometry(0.011 + 0.006 * (i % 3), 6, 5), d, [0, 0, 0], this.beam));
    }
    this.beam.visible = false;
    this.group.add(this.beam);
    const h = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.trash.push(h);
    this.halo = this.add(new THREE.SphereGeometry(1, 24, 16), h, [0, 0, 0]);
    this.halo.visible = false;
  }
  /** The lights go out, the door stays ajar, and somebody walks past the window. */
  invite(on: boolean, now = false) {
    this.calling = on;
    if (now) this.dark = on ? 1 : 0;
    this.dim();
  }
  get dusky() { return this.dark; }
  /** Things that she hasn't found yet: every few seconds one of them can't help itself. */
  glow(list: Thing[]) { this.lit = list; }
  private dim() {
    const { light: l, dark: k } = this;
    this.stage.setLook(k ? blend(l.look, DARK, k) : l.look);
    this.lampLight.intensity = l.lamp * 7 * (1 - k);
    this.lampMat.emissiveIntensity = l.lamp * 1.1 * (1 - k);
    this.sky.color.copy(l.sky).lerp(new THREE.Color('#d9894a'), k);
    this.orb.visible = l.orb && k < 0.5;
    this.stars.visible = l.stars && k < 0.5;
    this.beam.visible = k > 0.01;
    this.shadeG.visible = k > 0.01 && !!this.shades;
    const ev = this.hole.parent!.getObjectByName('evening') as THREE.Mesh;
    ev.visible = k > 0.01;
    (ev.material as THREE.MeshBasicMaterial).opacity = k;
  }
  private call(dt: number) {
    const want = this.calling ? 1 : 0;
    if (this.dark !== want) {
      const step = dt / 2.6;
      this.dark = want > this.dark ? Math.min(1, this.dark + step) : Math.max(0, this.dark - step);
      this.dim();
    }
    const k = this.dark;
    if (!k && !this.leafNarrow) return;
    // a door that opens away from us only gets narrower
    this.leafNarrow = k * (0.3 + 0.025 * Math.sin(this.time * 0.9));
    this.leaf.scale.x = 1 - this.leafNarrow;
    if (!k) { this.leafNarrow = 0; return; }
    // they pass the window from the left, and then they stand in the light for a moment
    const p = (this.time / PASS) % 1, across = Math.exp(-(((p - 0.78) / 0.07) ** 2));
    if (this.shades) this.shades.offset.x = -(this.time / PASS) / SHADES;
    (this.shadeG.material as THREE.MeshBasicMaterial).opacity = 0.92 * k;
    const breathe = (0.86 + 0.07 * Math.sin(this.time * 1.3) + 0.05 * Math.sin(this.time * 3.1)) * (1 - 0.6 * across);
    this.beam.children.forEach((o) => { if (!this.dust.includes(o as THREE.Mesh)) ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = k * breathe * 0.85; });
    this.dust.forEach((d, i) => {
      const u = (i * 0.618 + this.time * 0.02) % 1;
      d.position.set(2.1 - 1.9 * u + 0.12 * Math.sin(this.time * 0.5 + i), 0.25 + 0.9 * ((i * 0.37) % 1) + 0.08 * Math.sin(this.time * 0.7 + i * 2), -1.3 + 3.4 * u);
      (d.material as THREE.MeshBasicMaterial).opacity = k * 0.8 * Math.sin(u * Math.PI) * breathe;
    });
  }
  private leafNarrow = 0;
  private hint() {
    const n = this.lit.length, m = this.halo.material as THREE.MeshBasicMaterial, p = (this.time % 7) / 1.8;
    this.halo.visible = n > 0 && p < 1 && !this.dark;
    if (!this.halo.visible) return;
    const z = THINGS[this.lit[Math.floor(this.time / 7) % n]];
    this.halo.position.set(...z.at);
    this.halo.scale.set(z.half[0] * 1.35, z.half[1] * 1.2, z.half[2] * 1.35);
    m.opacity = 0.3 * Math.sin(p * Math.PI);
  }
  /** which of them is at it right now, so that it can be made to wobble */
  restless(): Thing | null { const n = this.lit.length, p = this.time % 7; return n && p < 0.1 && !this.dark ? this.lit[Math.floor(this.time / 7) % n] : null; }

  private canvas(w: number, h: number): CanvasRenderingContext2D | null {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv.getContext('2d');
  }
  private paper(id: PaperId): THREE.Mesh {
    const { w, h, tall, draw } = PAPERS[id];
    const k = 3; // sharper than the screen, so that it stays sharp when it wobbles
    const g = this.canvas(w * k, h * k);
    let map: THREE.Texture | null = null;
    if (g) {
      g.scale(k, k);
      g.fillStyle = '#f6ecd6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = '#3a2b2f';
      g.textAlign = 'center';
      draw(g);
      map = new THREE.CanvasTexture(g.canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      this.trash.push(map);
    }
    const m = new THREE.MeshStandardMaterial({ map, roughness: 1 });
    const geo = new THREE.PlaneGeometry((w / h) * tall, tall);
    this.trash.push(m, geo);
    return (this.papers[id] = new THREE.Mesh(geo, m));
  }
  private glyph(ch: string, color: string): THREE.Sprite {
    const g = this.canvas(128, 128);
    let map: THREE.Texture | null = null;
    if (g) {
      g.font = '700 104px Georgia, serif';
      g.textAlign = 'center';
      g.fillStyle = color;
      g.fillText(ch, 64, 92);
      map = new THREE.CanvasTexture(g.canvas);
      this.trash.push(map);
    }
    const m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false });
    this.trash.push(m);
    return new THREE.Sprite(m);
  }

  /** hour 0..24, and what the weather is doing outside */
  setHour(h: number, rain = false) {
    const night = h < 6 || h >= 20.5;
    const dusk = !night && (h < 7.5 || h >= 18);
    const look: Look = night ? NIGHT : dusk ? DUSK : DAY;
    this.light = { look, lamp: night || dusk || rain ? 1 : 0, sky: new THREE.Color(rain ? (night ? '#232a44' : '#8295a5') : night ? '#1f2450' : dusk ? '#f2a77f' : '#9fd6f0'), orb: !rain, stars: night && !rain };
    (this.orb.material as THREE.MeshBasicMaterial).color.set(night ? '#f4efda' : dusk ? '#ffdf9a' : '#fff4b8');
    this.raining = rain;
    this.rainG.visible = rain;
    this.dim();
  }

  /** The evening that he sits with her: out come the cushions, and the room comes closer. */
  settle(on: boolean, things: string[] = [], now = false) {
    this.closer = on ? 1 : 0;
    if (now) this.close = this.closer;
    if (!on) return this.company?.set(false, now);
    if (!this.company) {
      const c = PALETTE[this.theme];
      this.company = new Company({ his: c.rug, hers: c.bed, cup: c.accent, wool: this.wool });
      this.group.add(this.company.group);
    }
    this.company.bring(things);
    this.company.set(true, now);
  }

  /** What a story has put in here (src/fokus/season.ts). */
  furnish(list: string[]) {
    this.traces.set(list);
    if (list.includes('away')) {
      // he hasn't gone out, so there's no note about it
      this.place('out');
      this.note.visible = false;
    }
    for (const p of ['lost', 'slip', 'found'] as const) this.papers[p]!.visible = list.includes(p);
  }

  /** Camera that keeps the whole room in view on any phone. */
  frame() {
    const cam = this.stage.camera;
    const need = 5.5; // from the head of the bed to the far end of the bench
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const d = Math.max(6.4, need / (2 * half * cam.aspect));
    const y = 2.05 + d * 0.08;
    cam.position.set(0.02, y, 0.2 + d);
    // The front of the rug stays near the bottom edge; what is left over goes to
    // the top, where his words are. A flat window (the chat) looks at his face.
    const down = Math.atan(y / (d - 1.5)) - Math.atan(0.8 * half);
    this.aim.set(0, Math.max(1.3, y - Math.tan(down) * (d + 0.4)), -0.2);
    const k = this.close * this.close * (3 - 2 * this.close);
    if (k) {
      cam.position.lerp(NEARER.set(0.06, 1.7, 1.2 + d * 0.72), k);
      this.aim.lerp(BESIDE, k);
    }
    cam.lookAt(this.aim);
  }
  /** what the camera looks at when nothing else is going on */
  readonly aim = new THREE.Vector3(0.02, 1.3, -0.2);

  place(s: Spot) {
    this.walk = null;
    this.spot = s;
    const p = SPOTS[s];
    this.face = p.face;
    this.stage.fox.position.set(p.at[0], s === 'bed' ? 0.26 : s === 'doze' ? 0.1 : 0, p.at[1]);
    this.stage.fox.rotation.y = p.face;
    this.stage.fox.visible = s !== 'out';
    this.note.visible = s === 'out';
  }

  /** Walk somewhere, then do something there. */
  goTo(s: Spot, then?: () => void, still = false) {
    if (still) {
      this.place(s);
      then?.();
      return;
    }
    const fox = this.stage.fox;
    if (s === this.spot && !this.walk) {
      then?.();
      return;
    }
    fox.visible = true;
    const to = new THREE.Vector3(SPOTS[s].at[0], s === 'bed' ? 0.26 : s === 'doze' ? 0.1 : 0, SPOTS[s].at[1]);
    const from = fox.position.clone();
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    this.doorWant = s === 'out' || this.spot === 'out' || s === 'door' ? 1 : 0;
    this.note.visible = false;
    this.spot = s;
    this.walk = { from, to, t: 0, dur: Math.max(0.6, d / 1.05), heading: Math.atan2(to.x - from.x, to.z - from.z), then };
    this.stage.anim.play('walk', 0.2);
  }

  /** Armour is either on him or on the stand. */
  setArmorOut(out: boolean) {
    this.stand.visible = !out;
  }

  /** The blanket on his bed: her latest days, a stripe each. It creeps up towards the pillow. */
  setWool(colors: string[]) {
    this.wool = colors;
    this.company?.wool(colors);
    this.blanket.clear();
    colors.slice(-WOOL_MAX).reverse().forEach((c, i) => this.add(new THREE.TorusGeometry(0.5, 0.045, 8, 28, Math.PI), this.std(c, 1), [0.87 - i * 0.075, 0.2, 0], this.blanket, [0, Math.PI / 2, 0]).scale.set(1.22, 0.42, 1));
  }

  /** Little souvenirs from his wars, along the skirting board and the sill. */
  setTrophies(names: string[]) {
    this.trophies.clear();
    this.group.add(this.trophies);
    const spots: [number, number, number][] = [[-0.36, 1.37, -1.42], [-0.12, 1.37, -1.42], [0.12, 1.37, -1.42], [-2.18, 2.08, -1.4], [-1.95, 2.08, -1.4], [-1.55, 2.08, -1.4]];
    names.slice(-spots.length).forEach((n, i) => {
      const p = makeProp(n);
      const b = new THREE.Box3().setFromObject(p);
      const z = b.getSize(new THREE.Vector3());
      p.scale.setScalar(0.2 / Math.max(z.x, z.y, z.z, 0.01));
      p.position.set(...spots[i]);
      this.trophies.add(p);
    });
  }

  update(dt: number, still = false) {
    this.time += dt;
    this.traces.update(dt, still);
    this.close += (this.closer - this.close) * (1 - Math.exp(-dt * 1.8));
    if (Math.abs(this.closer - this.close) < 0.001) this.close = this.closer;
    this.company?.update(dt);
    this.call(dt);
    this.hint();
    this.flames.forEach((f, i) => f.scale.set(1, 1.7 + 0.45 * Math.sin(this.time * 9 + i * 2), 1));
    this.steam.forEach((s, i) => {
      const k = (this.time * 0.25 + i / 3) % 1;
      s.position.set(0.06 * Math.sin(k * 7 + i), 0.75 + k * 0.7, 0);
      s.scale.setScalar(0.5 + k);
      (s.material as THREE.MeshStandardMaterial).opacity = 0.32 * Math.sin(k * Math.PI);
    });
    const fox = this.stage.fox;
    if (this.walk) {
      const w = this.walk;
      w.t = Math.min(1, w.t + dt / w.dur);
      fox.position.lerpVectors(w.from, w.to, w.t);
      this.face = w.heading;
      if (w.t >= 1) {
        this.walk = null;
        this.face = SPOTS[this.spot].face;
        this.doorWant = 0;
        if (this.spot === 'out') {
          fox.visible = false;
          this.note.visible = true;
        }
        w.then?.();
      }
    }
    let dy = this.face - fox.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    fox.rotation.y += dy * (1 - Math.exp(-dt * 8));
    this.doorOpen += (this.doorWant - this.doorOpen) * (1 - Math.exp(-dt * 7));
    this.leaf.rotation.y = this.doorOpen * 1.5;
    if (this.raining)
      this.rainG.children.forEach((d) => {
        const k = (d.userData.k + this.time * 1.4) % 1;
        d.position.y = 0.5 - k;
        d.visible = Math.hypot(d.position.x, d.position.y) < 0.55;
      });
    const asleep = this.stage.anim.clip === 'sleep';
    this.zzz.forEach((s, i) => {
      s.visible = asleep;
      const k = (this.time * 0.28 + i / 3) % 1;
      s.position.set(fox.position.x - 0.62 + k * 0.35 + 0.06 * Math.sin(k * 9), fox.position.y + 0.95 + k * 0.85, fox.position.z + 0.45);
      s.scale.setScalar(0.12 + k * 0.14);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.9;
    });
  }

  /** Food waiting in his bowl, or handed to him when he sits down to eat. */
  setFood(f: FoodId | null, held = false) {
    this.bowlFood.clear();
    if (!held) this.stage.anim.kit.setFood(null);
    if (!f) return;
    const m = this.food(f);
    if (!held) {
      this.bowlFood.add(m);
      return;
    }
    const style = f === 'tea' ? 'cup' : f === 'ramen' || f === 'cereal' ? 'bowl' : 'hand';
    if (style === 'bowl') { this.stage.anim.kit.setFood(null); return; } // his own bowl, with chopsticks
    const g = new THREE.Group();
    if (style === 'hand') { m.rotation.x = 1.15; m.scale.setScalar(1.25); }
    else m.scale.setScalar(1.5);
    g.add(m);
    this.stage.anim.kit.setFood(g, style);
  }

  private food(f: FoodId): THREE.Object3D {
    const g = new THREE.Group();
    const s = (color: string, r = 0.6) => this.std(color, r);
    const ball = (r: number) => new THREE.SphereGeometry(r, 16, 12);
    switch (f) {
      case 'date':
        for (let i = 0; i < 3; i++) this.add(ball(0.05), s('#5a2d1a', 0.35), [i * 0.06 - 0.06, 0.02 * (i % 2), i % 2 ? 0.05 : 0], g, [0, i, 0]).scale.set(1.5, 0.85, 0.85);
        break;
      case 'chocolate':
        for (let i = 0; i < 6; i++) this.add(new THREE.BoxGeometry(0.07, 0.035, 0.07), s('#4a2618', 0.4), [(i % 3) * 0.075 - 0.075, 0.02, i < 3 ? 0 : 0.075], g);
        break;
      case 'cheese': {
        const m = this.add(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 24, 1, false, 0, 0.9), s('#ffcf4a', 0.6), [-0.05, 0.05, -0.08], g);
        m.rotation.y = 0.2;
        break;
      }
      case 'ramen': {
        this.add(new THREE.CylinderGeometry(0.17, 0.1, 0.11, 28), s('#a8323c', 0.35), [0, 0.03, 0], g);
        this.add(new THREE.CylinderGeometry(0.155, 0.155, 0.01, 28), s('#c98a45', 0.3), [0, 0.086, 0], g);
        for (let i = 0; i < 5; i++) this.add(new THREE.TorusGeometry(0.035 + i * 0.018, 0.008, 6, 24, 4.6), s('#f3d58b', 0.6), [-0.03, 0.092, 0.01], g, [Math.PI / 2, 0, i]);
        this.add(ball(0.045), s('#fbf5e6', 0.5), [0.08, 0.095, 0.05], g).scale.y = 0.5;
        this.add(ball(0.024), s('#f2a531', 0.4), [0.08, 0.108, 0.05], g).scale.y = 0.6;
        this.add(new THREE.BoxGeometry(0.09, 0.1, 0.006), s('#1f3a2b', 0.8), [0.03, 0.13, -0.1], g);
        break;
      }
      case 'sushi':
        for (let i = 0; i < 3; i++) {
          const x = i * 0.1 - 0.1;
          this.add(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 18), s('#1c2a24', 0.8), [x, 0.035, i % 2 ? 0.05 : 0], g);
          this.add(new THREE.CylinderGeometry(0.039, 0.039, 0.074, 18), s('#fbfaf5', 0.8), [x, 0.036, i % 2 ? 0.05 : 0], g);
          this.add(new THREE.CylinderGeometry(0.018, 0.018, 0.078, 12), s('#ff8d6b', 0.5), [x, 0.037, i % 2 ? 0.05 : 0], g);
        }
        break;
      case 'dumplings':
        for (let i = 0; i < 4; i++) {
          this.add(ball(0.055), s('#f4e6cb', 0.6), [(i % 2) * 0.12 - 0.06, 0.03, i < 2 ? -0.045 : 0.045], g).scale.set(1.15, 0.7, 0.75);
          this.add(new THREE.TorusGeometry(0.045, 0.009, 6, 14, Math.PI), s('#e6cf9f', 0.7), [(i % 2) * 0.12 - 0.06, 0.05, i < 2 ? -0.045 : 0.045], g);
        }
        break;
      case 'mochi':
        [['#f7c9d4', -0.07], ['#dcebc3', 0.07], ['#fbf6ee', 0]].forEach(([col, x], i) => (this.add(ball(0.065), s(col as string, 0.9), [x as number, i === 2 ? 0.095 : 0.035, i === 2 ? 0 : 0.01], g).scale.y = 0.72));
        break;
      case 'cookie':
        this.add(new THREE.CylinderGeometry(0.11, 0.115, 0.035, 24), s('#d39a55', 0.9), [0, 0.03, 0], g);
        for (let i = 0; i < 6; i++) this.add(ball(0.016), s('#3c2015', 0.5), [Math.cos(i * 2.4) * 0.03 * Math.sqrt(i + 1), 0.05, Math.sin(i * 2.4) * 0.03 * Math.sqrt(i + 1)], g);
        break;
      case 'tea': {
        this.add(new THREE.CylinderGeometry(0.06, 0.045, 0.13, 20), s('#b4471f', 0.15), [0, 0.07, 0], g);
        this.add(new THREE.TorusGeometry(0.06, 0.006, 6, 24), s('#e8d9a0', 0.3), [0, 0.135, 0], g, [Math.PI / 2, 0, 0]);
        break;
      }
      case 'wrap':
        this.add(new THREE.CapsuleGeometry(0.055, 0.16, 6, 16), s('#ecd3a2', 0.9), [0, 0.06, 0], g, [0, 0, 1.2]);
        this.add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), s('#f4f4f4', 0.9), [-0.05, 0.045, 0], g, [0, 0, 1.2]);
        break;
      case 'berries':
        for (let i = 0; i < 7; i++) this.add(ball(0.034), s(i % 2 ? '#7a1f3d' : '#a52a4a', 0.3), [Math.cos(i * 2.4) * 0.028 * Math.sqrt(i), 0.02 + (i < 3 ? 0.045 : 0), Math.sin(i * 2.4) * 0.028 * Math.sqrt(i)], g);
        break;
      case 'cereal':
        for (let i = 0; i < 9; i++) this.add(new THREE.TorusGeometry(0.024, 0.011, 8, 14), s('#d9a85c', 0.9), [Math.cos(i * 2.4) * 0.03 * Math.sqrt(i), 0.02 + (i % 3) * 0.018, Math.sin(i * 2.4) * 0.03 * Math.sqrt(i)], g, [i, i * 2, 0]);
        break;
    }
    return g;
  }

  /** The place each clip belongs to. */
  static spotFor(c: Clip): Spot {
    return c === 'sleep' ? 'bed' : c === 'tinker' ? 'bench' : c === 'eat' ? 'bowl' : 'rug';
  }

  dispose() {
    this.stage.anim.kit.setFood(null);
    this.company?.dispose();
    this.traces.dispose();
    this.trash.forEach((t) => t.dispose());
  }
}
