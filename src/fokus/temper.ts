// How much of this he will put up with. Every touch counts, quiet counts the
// other way, and when it is full something from the list happens. He goes
// through the whole list before anything comes round again.
export const RAGES = ['cannon', 'glass', 'shutter', 'lights', 'armour', 'sulk', 'tape', 'bill', 'pillow', 'touchback', 'faint'] as const;
export type RageId = (typeof RAGES)[number];
export type Mood = 'grumpy' | 'cross' | 'rage';

const FULL = 6;
const CROSS = 3;
/** seconds of peace that make him forget one touch */
const COOL = 9;

export class Temper {
  heat = 0;
  private last = 0;
  constructor(private bag: RageId[] = [], private rnd: () => number = Math.random) {}

  touch(now: number): Mood {
    this.heat = Math.max(0, this.heat - Math.max(0, now - this.last) / (COOL * 1000));
    this.last = now;
    this.heat += 1;
    // never at exactly the same number of touches
    if (this.heat >= FULL - 0.4 - this.rnd() * 1.2) {
      this.heat = 0;
      return 'rage';
    }
    return this.heat >= CROSS - 0.2 ? 'cross' : 'grumpy';
  }
  calm() { this.heat = 0; }
  /** the next scene; the one he is known for comes first */
  next(): RageId {
    if (!this.bag.length) {
      this.bag = [...RAGES];
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
    }
    return this.bag.shift()!;
  }
  get left(): RageId[] { return [...this.bag]; }
}

const KEY = 'fk-temper';
/** which scenes are still to come is remembered on this phone only */
export function loadTemper(): Temper {
  let bag: RageId[] | null = null;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { bag?: unknown } | null;
    if (Array.isArray(v?.bag)) bag = v.bag.filter((x): x is RageId => RAGES.includes(x as RageId));
  } catch { /* private mode */ }
  return new Temper(bag ?? ['cannon']);
}
/** how often this scene has played here: some of them end differently each time */
export function saveTemper(t: Temper, id: RageId): number {
  try {
    const v = (JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? {}) as { n?: Record<string, number> };
    const n = v.n ?? {};
    const k = n[id] ?? 0;
    n[id] = k + 1;
    localStorage.setItem(KEY, JSON.stringify({ bag: t.left, n }));
    return k;
  } catch {
    return 0;
  }
}
