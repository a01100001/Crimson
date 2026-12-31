import { begin, crewId, feed, forward, found, going, hungry, lacks, lit, mark, ready, type Case } from '@/fokus/walk/saga';
import { have, heard, known, newsOf, over, lying, meet, favour, pickUp, turn, unlock, wantOf, work, job, give, freshWalk, seeds, type WalkSave } from '@/fokus/walk/save';
import type { Land } from '@/fokus/walk/place';
import { Walk } from '@/fokus/walk/walk';

/** Everything in these places that she could not walk to. The family file is checked with this as well. */
export function unreachable(lands: Land[]): string[] {
  const out: string[] = [];
  for (const l of lands) for (const moved of [false, true]) {
    let s = freshWalk('2031-01-01');
    if (moved) s = { ...s, folk: Object.fromEntries(l.folk.map((f) => [`${l.id}.${f.id}`, { met: true, done: f.wants.length, had: f.later.map((q) => q.since!) }])) };
    const w = new Walk(200, 200, { season: 'winter', hour: 12, rain: false, place: l, her: '' }, s);
    const near = (n: string, at: [number, number], r: number) => { const way = w.route(...at), [x, y] = way[way.length - 1] ?? [w.me.x, w.me.y]; if (Math.hypot(x - at[0], (y - at[1]) * 1.15) > r) out.push(`${l.id}: ${n} at ${at}${moved ? ', later' : ''}`); };
    const shutIn = !moved && l.folk.some((f) => f.wants.some((q) => q.goes));
    if (!w.can(...l.start)) out.push(`${l.id}: the start`);
    for (const f of w.folk) if (f.id !== 'fox' && !shutIn && !l.folk.find((q) => q.id === f.id)!.shy.length) near(f.id, f.at, f.id === 'camel' || f.id === 'goat' ? 46 : 28);
    if (shutIn) continue; // somebody is still in the way; what lies behind him comes later
    for (const p of l.picks) for (const at of p.spots) near(p.item, at, 14);
    l.fish.forEach((f) => near('fish', f.at, 20)); l.seats.forEach((f) => near('seat', f.at, 20)); l.looks.forEach((f) => near(f.what, f.at, 27)); l.patch.forEach((at) => near('bed', at, 18));
    if (l.bus) near('bus', [l.bus[0], l.bus[1] + 6], 22);
  }
  return out;
}

/** Plays all of it, a day at a time, as somebody would who does what she can. */
export function playThrough(lands: Land[], day: (n: number) => string, days = 60) {
  // the roads are lit already: that is walkCase's business
  let s: WalkSave = { ...freshWalk(day(0)), notes: lands.flatMap((l) => (l.lamp ? [crewId(l.lamp)] : [])) };
  const opened: Record<string, number> = {};
  for (let d = 0; d < days; d++) {
    s = turn(s, day(d));
    for (const l of lands.filter((x) => s.open.includes(x.id))) {
      for (const f of l.folk) { if (!known(s, l, f).met) s = meet(s, l, f); for (let n = newsOf(s, l, f); n; n = newsOf(s, l, f)) { s = heard(s, l, f, n.since); if (n.end) s = over(s, l); } }
      for (const x of lying(l, s)) s = pickUp(s, l, x);
      if (l.fish.length) for (const [i] of l.fish[0].bag) s = give(s, i, 1);
    }
    s.plots.forEach((_, i) => { if (job(s, i) === 'reap') s = work(s, i); if (job(s, i) === 'plant') { const need = seeds(s).sort((a, b) => have(s, a) - have(s, b))[0]; s = work(s, i, need); } if (job(s, i) === 'water') s = work(s, i); });
    for (let again = true; again; ) { again = false; for (const l of lands) if (s.open.includes(l.id)) for (const f of l.folk) { const w = wantOf(s, l, f), n = favour(s, l, f); if (n) { s = w?.end ? over(n, l) : n; again = true; } } const [n, l] = unlock(s, lands); if (l) { s = n; opened[l.id] = d; again = true; for (const f of l.folk) s = meet(s, l, f); for (const x of lying(l, s)) s = pickUp(s, l, x); } }
  }
  const left = lands.flatMap((l) => l.folk.flatMap((f) => (wantOf(turn(s, day(days)), l, f) ? [`${l.id}.${f.id} still wants ${wantOf(turn(s, day(days)), l, f)!.item}`] : [])));
  return { opened, left, save: s };
}

/** Plays a long story from its first step to its last, both ways at every choice, and says where she couldn't get to. */
export function walkCase(lands: Land[], c: Case, day: (n: number) => string): { trouble: string[]; save: WalkSave } {
  const trouble: string[] = [];
  let s: WalkSave = { ...freshWalk(day(0)), open: lands.map((l) => l.id), since: {} }, d = 0;
  for (const ch of c.chapters) {
    for (; !ready(s, [c], lands, day(d)); d++) if (d > 900) return { trouble: [...trouble, `${ch.id}: never begins`], save: s };
    s = begin(s, c);
    for (let g = going(s, [c]); g; g = going(s, [c])) {
      const l = lands.find((x) => x.id === g!.st.land)!, at = `${ch.id}: ${g.st.todo}`;
      const w = new Walk(200, 200, { season: 'winter', hour: 12, rain: false, place: l, her: '', along: true }, s, (x) => lit(x, [c], l.id), g);
      const to = (p: [number, number] | undefined, r: number, what: string) => { if (!p) return void trouble.push(`${at}: nobody there`); const way = w.route(...p), e = way[way.length - 1] ?? [w.me.x, w.me.y]; if (Math.hypot(e[0] - p[0], (e[1] - p[1]) * 1.15) > r) trouble.push(`${at}: can't get to ${what} at ${p}`); w.me.x = e[0]; w.me.y = e[1]; };
      if (g.st.who) to(w.aim, 28, g.st.who);
      g.st.spots.forEach((p, i) => to(p, g!.st.k === 'chase' && i < g!.st.spots.length - 1 ? 44 : 27, `spot ${i + 1}`));
      for (const x of g.st.options) if (!x.reply && g.st.k === 'guess') trouble.push(`${at}: no answer to ${x.label}`);
      if (g.st.k === 'guess' && g.st.options.filter((x) => x.right).length !== 1) trouble.push(`${at}: not one right answer`);
      if (g.st.k === 'fill') { const p = hungry(s, c)!; for (const [i, n] of lacks(s, c, p)) s = feed(give(s, i, n), c, p, i); if (lacks(s, c, p).length) trouble.push(`${at}: it's never full`); }
      if (g.st.k === 'bring') s = give(s, g.st.item!, g.st.n);
      for (const p of g.st.k === 'find' ? g.st.spots : []) s = found(s, going(s, [c])!, p);
      for (const q of [...g.st.say, ...g.st.each.flat()]) for (const o of q.pick ?? []) { const f = /\{(\w+)\}/.exec(o.label); if (f) s = mark(s, c, f[1]); }
      s = forward(s, going(s, [c])!, day(d));
      // whoever comes about a lamp puts something up, and that mustn't stand in the way later
      s = { ...s, notes: s.cases![c.id].lamps.map(crewId) };
    }
  }
  return { trouble, save: s };
}
