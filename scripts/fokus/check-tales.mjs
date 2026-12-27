// Reads every tale and refuses anything the stage cannot show.
//   node scripts/fokus/check-tales.mjs [--shots]   (--shots prints every picture on a line)
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'tales-'));
await build({ stdin: { contents: "export * from './src/fokus/stories'; export { isCast, PROP_NAMES, isProp, SET_NAMES, ACTS } from './src/fokus/stage/world'; export { CLIP_NAMES } from './src/fokus/stage/anim'; export { CAMS } from './src/fokus/stage/shots';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', outfile: join(dir, 'm.mjs'), logLevel: 'error' });
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const M = await import(pathToFileURL(join(dir, 'm.mjs')));
const extra = process.argv.slice(2).filter((a) => !a.startsWith('--')); // files outside the repo, such as the family file's tales
const at = join(root, 'content/fokus/tales');
const tales = readdirSync(at).filter((f) => f.endsWith('.txt')).sort().map((f) => join(at, f)).concat(extra).flatMap((f) => M.parseTales(readFileSync(f, 'utf8')));
const errs = [];
const ids = new Set();
let pics = 0;
for (const t of tales) {
  const bad = (m) => errs.push(`${t.id}: ${m}`);
  if (ids.has(t.id)) bad('same id twice');
  ids.add(t.id);
  // one that goes on tomorrow has nothing to say about it yet
  for (const k of ['title', 'ask', 'lead']) if (!t[k]) bad(`no ${k}`);
  if (!t.moral && !t.from) bad('no moral');
  if (t.moral && !/^(And )?(so )?that('s| is) why|^And /i.test(t.moral)) bad('the ending should be something he has learnt');
  if (t.on && !M.OCCASIONS.includes(t.on)) bad(`kept for "${t.on}"`);
  if (!M.ZOOMS.includes(t.zoom)) bad(`zoom ${t.zoom}`);
  if (!['comic', 'slides', 'film'].includes(t.format)) bad(`format ${t.format}`);
  if ((t.choices.length !== 2 && (t.choices.length || !t.from)) || t.choices.some((c) => !c.shots.length || !c.later)) bad('needs two answers, each with a picture and a line for later');
  if (t.moral && !M.PROP_NAMES.includes(t.trophy.prop)) bad(`trophy ${t.trophy.prop}`);
  const all = [...t.shots, ...t.choices.flatMap((c) => c.shots), ...t.end];
  for (const s of [...(t.open ? [t.open] : []), ...all, ...all.flatMap((x) => (x.under ? [x.under] : []))]) {
    pics++;
    if (process.argv.includes('--shots')) console.log(t.id, '|', s.cap);
    if (!M.SET_NAMES.includes(s.set)) bad(`set ${s.set}`);
    if (!M.CAMS.includes(s.cam)) bad(`camera ${s.cam}`);
    if (s.cam2 && !M.CAMS.includes(s.cam2)) bad(`camera ${s.cam2}`);
    if (s.music && !['cello', 'chimes'].includes(s.music)) bad(`music ${s.music}`);
    if (s.fox && !M.CLIP_NAMES.includes(s.fox.clip)) bad(`movement ${s.fox.clip}`);
    for (const c of s.cast) { if (!M.isCast(c.kind)) bad(`nobody called ${c.kind}`); if (!M.ACTS.includes(c.act)) bad(`act ${c.act}`); if (!(c.n > 0)) bad(`${c.kind} x ${c.n}`); if (Math.abs(c.x ?? 0) > 6) bad(`${c.kind} is off stage`); }
    for (const p of s.props) { if (!M.isProp(p.name)) bad(`no prop ${p.name}`); if (Math.abs(p.x ?? 0) > 6) bad(`${p.name} is off stage`); }
    const w = Math.max(...[s.cap, s.wipe ?? '', s.again ?? ''].map((x) => x.split(/\s+/).length));
    if (w > 40) bad(`${w} words in one picture: "${s.cap.slice(0, 50)}…"`);
    if (/[{}]/.test(s.cap)) bad('unfilled name');
  }
}
console.log(errs.join('\n') || 'every tale can be shown', `\n${tales.length} tales, ${pics} pictures`);
process.exit(errs.length ? 1 : 0);
