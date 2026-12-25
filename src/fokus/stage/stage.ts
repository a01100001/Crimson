import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Animator, type Clip } from './anim';
import { parseModel, setShells } from './fur';
import { buildRig, type Rig } from './rig';

// One canvas, one renderer. Used by his home, by the little window he peeks
// through, and by the preview page. Import it only with a dynamic import().

export interface Look {
  key: THREE.ColorRepresentation;
  keyPower: number;
  sky: THREE.ColorRepresentation;
  ground: THREE.ColorRepresentation;
  rim: THREE.ColorRepresentation;
  rimPower: number;
  env: number;
}
export const DAY: Look = { key: '#fff6ea', keyPower: 0.74, sky: '#c8cfe8', ground: '#c0a8ac', rim: '#ffffff', rimPower: 0.28, env: 0.55 };
export const DUSK: Look = { key: '#ffeeda', keyPower: 0.72, sky: '#c6c2dc', ground: '#bda59f', rim: '#ffdcb8', rimPower: 0.36, env: 0.5 };
export const NIGHT: Look = { key: '#ffecd2', keyPower: 0.62, sky: '#aab2de', ground: '#a08c98', rim: '#b9c6ff', rimPower: 0.45, env: 0.38 };

export interface StageOptions {
  canvas: HTMLCanvasElement;
  model: ArrayBuffer;
  reduced?: boolean;
  /** 0 = draw behind nothing (transparent) */
  background?: THREE.ColorRepresentation | null;
  maxRatio?: number;
  shells?: number;
  /** the owner sizes and draws it (memories) */
  manual?: boolean;
  /** real shadows (memories, his room) */
  shadows?: boolean;
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  readonly rig: Rig;
  readonly anim: Animator;
  readonly fox = new THREE.Group();
  /** extra per-frame work (the den, cameras) */
  onFrame?: (dt: number, time: number) => void;
  private key: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private raf = 0;
  private last = 0;
  private slow = 0;
  private level = 0;
  private ratio: number;
  private shells: number;
  private ro?: ResizeObserver;
  private env: THREE.Texture;
  private shadow: THREE.Mesh;
  private dead = false;
  private visible = true;
  private held = false;
  private io?: IntersectionObserver;

  constructor(private o: StageOptions) {
    const small = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 8) <= 4;
    this.ratio = Math.min(o.maxRatio ?? 2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
    this.shells = o.shells ?? (small ? 11 : 15);
    this.renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: o.background == null, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(this.ratio);
    if (o.background != null) this.scene.background = new THREE.Color(o.background);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.environment = this.env;
    this.key = new THREE.DirectionalLight('#fff', 1.8);
    this.key.position.set(0.45, 0.8, 0.65);
    this.hemi = new THREE.HemisphereLight('#cfd4ea', '#8d7676', 0.9);
    this.scene.add(this.key, this.hemi, this.fox);
    if (o.shadows) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.key.castShadow = true;
      this.key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
      this.key.shadow.bias = -0.0006;
      this.key.shadow.normalBias = 0.03;
      this.key.shadow.radius = 4;
      this.light(0, 0, 6);
      this.scene.add(this.key.target);
    }

    this.rig = buildRig(parseModel(o.model), this.shells);
    this.anim = new Animator(this.rig);
    this.anim.life = o.reduced ? 0 : 1;
    this.fox.add(this.rig.root);
    this.shadow = blobShadow();
    this.fox.add(this.shadow);
    if (o.shadows) {
      this.rig.root.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true; });
      this.rig.body.receiveShadow = false;
      // one coat is enough for a shadow
      const g = this.rig.body.geometry as THREE.InstancedBufferGeometry;
      let coats = g.instanceCount;
      this.rig.body.onBeforeShadow = () => { coats = g.instanceCount; g.instanceCount = 1; };
      this.rig.body.onAfterShadow = () => { g.instanceCount = coats; };
      this.rig.body.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    }
    this.setLook(DAY);

    if (o.manual) {
      this.visible = false;
      return;
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(o.canvas.parentElement ?? o.canvas);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((e) => {
        this.visible = e[e.length - 1].isIntersecting;
        if (this.visible) this.kick();
      });
      this.io.observe(o.canvas);
    }
    document.addEventListener('visibilitychange', this.kick);
    this.resize();
    if (o.reduced) this.anim.hold('idle', 0.4);
  }

  setLook(l: Look) {
    const u = this.rig.fur;
    u.uKeyCol.value.set(l.key).multiplyScalar(l.keyPower);
    u.uSky.value.set(l.sky).multiplyScalar(0.72);
    u.uGround.value.set(l.ground).multiplyScalar(0.6);
    u.uRim.value.set(l.rim).multiplyScalar(l.rimPower);
    this.key.color.set(l.key);
    this.key.intensity = 2.4 * l.keyPower;
    this.hemi.color.set(l.sky);
    this.hemi.groundColor.set(l.ground);
    this.scene.environmentIntensity = l.env;
  }

  /** Point the sun (and its shadows) at a part of the scene. */
  light(x: number, z: number, r: number) {
    const c = this.key.shadow.camera;
    c.left = -r; c.right = r; c.top = r; c.bottom = -r;
    c.near = 0.5; c.far = 30;
    c.updateProjectionMatrix();
    this.key.target.position.set(x, 0.6, z);
    this.key.position.set(x + 4.5 * 1.3, 8 * 1.3, z + 6.5 * 1.3);
    this.key.target.updateMatrixWorld();
  }

  /** Play a movement. With reduced motion he simply changes position. */
  play(c: Clip) {
    if (this.o.reduced) {
      this.anim.hold(c, 1);
      this.draw();
    } else this.anim.play(c);
  }

  resize() {
    const p = this.o.canvas.parentElement ?? this.o.canvas;
    const w = Math.max(1, p.clientWidth);
    const h = Math.max(1, p.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  start() {
    this.held = false;
    this.kick();
  }

  /** Sit still while something covers him. */
  stop() {
    this.held = true;
  }

  private kick = () => {
    if (this.dead || this.held || this.raf || document.hidden || !this.visible) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  };

  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead || this.held || document.hidden || !this.visible) return;
    const raw = this.last ? now - this.last : 16;
    this.last = now;
    const dt = Math.min(0.05, raw / 1000);
    if (!this.o.reduced) this.anim.update(dt);
    this.onFrame?.(dt, this.anim.time);
    this.draw();
    // too slow for a while: fewer pixels first, then fewer layers of fur
    this.slow = raw > 27 && raw < 300 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 45 && this.level < 3) {
      this.level++;
      this.slow = 0;
      if (this.level === 1) this.renderer.setPixelRatio(Math.min(this.ratio, 1.5));
      if (this.level === 2) setShells(this.rig.body.geometry as THREE.InstancedBufferGeometry, 9);
      if (this.level === 3) {
        this.renderer.setPixelRatio(Math.min(this.ratio, 1.25)); // below this the room turns to mush
        setShells(this.rig.body.geometry as THREE.InstancedBufferGeometry, 7);
      }
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  draw() {
    if (this.dead) return;
    const lift = Math.max(0, this.rig.root.position.y);
    // lying down stretches the shadow along him
    const lying = Math.min(1, Math.abs(this.rig.root.rotation.z) / 1.4);
    const k = 1 - Math.min(0.4, lift * 0.5) * (1 - lying);
    this.shadow.scale.set(k * (1 + 0.55 * lying), k, 1);
    this.shadow.position.x = this.rig.root.position.x - lying * 1.0;
    this.shadow.position.z = this.rig.root.position.z;
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.42 * (1 - Math.min(0.6, lift) * (1 - lying));
    this.renderer.render(this.scene, this.camera);
  }

  /** Did a tap at this spot land on him? Returns the part. */
  hit(clientX: number, clientY: number): 'head' | 'metal' | 'body' | null {
    const r = this.o.canvas.getBoundingClientRect();
    const p = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(p, this.camera);
    const at = (b: 'head' | 'bioL' | 'hips' | 'chest', up = 0) => this.rig.bones[b].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, up, 0));
    if (ray.ray.distanceToPoint(at('bioL')) < 0.17) return 'metal';
    if (ray.ray.distanceToPoint(at('head', 0.38)) < 0.55) return 'head';
    if (ray.ray.distanceToPoint(at('chest')) < 0.42 || ray.ray.distanceToPoint(at('hips')) < 0.45) return 'body';
    return null;
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.kick);
    this.ro?.disconnect();
    this.io?.disconnect();
    this.rig.dispose();
    this.shadow.geometry.dispose();
    (this.shadow.material as THREE.MeshBasicMaterial).map?.dispose();
    (this.shadow.material as THREE.Material).dispose();
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

function blobShadow(): THREE.Mesh {
  const n = 64;
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      const a = Math.max(0, 1 - r);
      d.set([18, 10, 26, Math.round(255 * a * a * (3 - 2 * a))], (y * n + x) * 4);
    }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.45), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.42 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  m.renderOrder = -1;
  return m;
}
