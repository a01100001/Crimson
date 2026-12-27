import type { Body } from '../growth';
import type { Stage } from './stage';

// Puts what growth.ts worked out onto him, a little at a time, so a change
// never pops. Only his home uses it: the films, tales and memories draw him
// on a Stage of their own, as he came.
//
// In armour the plates were made for the fox he was, so while they are on
// his shape eases back to that (and comes back when they are off).

export interface CoatNow { wet: number; frizz: number; shine: number }

export class Shape {
  private want = { fat: 0, muscle: 0, bulk: 0, fur: 0, mess: 0, size: 1, wet: 0, frizz: 0, shine: 0 };
  private cur = { ...this.want };
  constructor(private stage: Stage) {}

  set(b: Body, coat: Partial<CoatNow> = {}, now = false) {
    Object.assign(this.want, { fat: b.fat, muscle: b.muscle, bulk: b.bulk, fur: b.fur, mess: b.mess, size: b.size, wet: coat.wet ?? 0, frizz: coat.frizz ?? 0, shine: coat.shine ?? 0 });
    if (now) Object.assign(this.cur, this.want);
    this.apply();
  }
  /** the comb going through: mess and shine follow her finger, not the day */
  brush(mess: number, shine: number) {
    this.want.mess = this.cur.mess = mess;
    this.want.shine = this.cur.shine = shine;
    this.apply();
  }

  update(dt: number) {
    const armoured = this.stage.anim.arms.armored;
    const k = 1 - Math.exp(-dt * 2.2);
    const c = this.cur, w = this.want;
    for (const n of Object.keys(w) as (keyof typeof w)[]) {
      let t = w[n];
      if (armoured && (n === 'fat' || n === 'muscle' || n === 'bulk')) t = 0;
      c[n] += (t - c[n]) * (n === 'wet' ? 1 - Math.exp(-dt * 6) : k);
    }
    this.apply();
  }

  private apply() {
    const c = this.cur;
    const f = this.stage.rig.fur;
    f.uShape.value.set(c.fat, c.muscle, c.bulk, 0);
    f.uCoat.value.set(c.mess, c.wet, c.frizz, c.shine);
    f.uLen.value = 1 + 0.85 * c.fur;
    this.stage.fox.scale.setScalar(c.size);
    // a round or a broad fox carries his arms and stands his feet a little further out
    const { bones, rest } = this.stage.rig;
    const arms = 0.1 * Math.max(0, c.fat) + 0.05 * c.muscle * (1 + c.bulk) + 0.02 * c.fur;
    const legs = 0.045 * Math.max(0, c.fat) + 0.02 * c.muscle;
    bones.armU.position.x = rest.armU.x - arms;
    bones.bioU.position.x = rest.bioU.x + arms;
    bones.legL.position.x = rest.legL.x + legs;
    bones.legR.position.x = rest.legR.x - legs;
  }

  /** back to how he came, for a still picture or a scene that needs it */
  reset() {
    this.set({ fat: 0, muscle: 0, bulk: 0, fur: 0, mess: 0, size: 1, stage: 3, age: 0 }, {}, true);
  }
}
