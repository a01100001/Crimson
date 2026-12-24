// Simulated players. They see the same board as a person and play by the same
// rules; what differs is how much they notice.
import { Game, isColour, rng, type GoalKey, type Level, type Move } from './engine';

export type Kind = 'careless' | 'ordinary' | 'careful';
/** seconds a person needs to find a move when the clock is running */
export const THINK: Record<Kind, number> = { careless: 1.9, ordinary: 2.3, careful: 2.3 };

function worth(g: Game, m: Move, sharp: boolean): number {
  const p = g.peek(m);
  let v = 0;
  for (const k in g.goals) {
    const key = k as GoalKey;
    const gain = Math.max(0, g.goals[key]!) - Math.max(0, p.goals[key]!);
    v += gain * (key === 'web' || key === 'crate' || key === 'ink' ? 3.2 : 2);
  }
  if (g.goals.crate || g.goals.ink || g.goals.web || g.goals.relic) for (let i = 0; i < g.hp.length; i++) v += (g.hp[i] - p.hp[i]) * 1.6 + (g.web[i] - p.web[i]) * 0.8 + (g.lock[i] - p.lock[i]) * 1.4;
  v += (p.made - g.made) * (sharp ? 4 : 3);
  // using a special up is a cost unless it does something
  if (g.kind[m.a] > 6 && g.kind[m.a] < 12) v -= 3;
  if (g.kind[m.b] > 6 && g.kind[m.b] < 12 && m.a !== m.b) v -= 2;
  if (g.goals.relic) for (let x = 0; x < g.w; x++) for (let y = 0; y < g.h; y++) if (g.kind[y * g.w + x] === 12) for (let j = y + 1; j < g.h; j++) if (p.kind[j * g.w + x] === 0) v += 3.5;
  v += (((m.a / g.w) | 0) / g.h) * 0.6;
  return v;
}

export function choose(g: Game, kind: Kind, rand: () => number): Move | undefined {
  const all = g.moves();
  if (!all.length) return undefined;
  if (kind === 'careless') {
    // whatever is seen first, though a special is hard to miss
    const s = all.filter((m) => m.a === m.b);
    return s.length && rand() < 0.4 ? s[(rand() * s.length) | 0] : all[(rand() * all.length) | 0];
  }
  const seen = kind === 'careful' ? all : all.filter(() => rand() < 0.45);
  const from = seen.length ? seen : all;
  let best = from[0], top = -1e9;
  for (const m of from) {
    const v = worth(g, m, kind === 'careful') + rand() * (kind === 'careful' ? 0.5 : 4);
    if (v > top) { top = v; best = m; }
  }
  return best;
}

export interface Result { won: boolean; left: number; moves: number; stuck: boolean }
export function round(level: Level, kind: Kind, seed: number): Result {
  const rand = rng(seed);
  const g = new Game(level, rand);
  g.steps = null;
  let clock = level.seconds ?? 0, n = 0, stuck = false;
  while (!g.won) {
    if (level.moves ? g.left <= 0 : clock <= 0) break;
    const m = choose(g, kind, rand);
    if (!m || !g.play(m.a, m.b)) { stuck = true; break; }
    clock -= THINK[kind] * (0.6 + rand() * 0.8);
    n++;
  }
  return { won: g.won && (!level.seconds || clock > 0), left: level.moves ? g.left : Math.max(0, clock), moves: n, stuck };
}
export { isColour };
