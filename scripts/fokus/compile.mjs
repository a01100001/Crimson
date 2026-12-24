// Turns content/fokus into the files the app loads, and refuses copy that
// repeats itself.
//   node scripts/fokus/compile.mjs
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
const src = `${root}content/fokus/`;
const out = `${root}src/fokus/data/`;
mkdirSync(out, { recursive: true });
const errs = [];
const files = (d) => (existsSync(src + d) ? readdirSync(src + d).filter((f) => f.endsWith('.txt')).sort().map((f) => readFileSync(`${src}${d}/${f}`, 'utf8')) : []);

// lines
const lines = {};
for (const f of files('lines')) {
  let key = '';
  for (const raw of f.split('\n')) {
    const l = raw.trim();
    if (l.startsWith('## ')) lines[(key = l.slice(3).trim())] ??= [];
    else if (l && !l.startsWith('#')) lines[key].push(l);
  }
}
const list = (f) => (existsSync(src + f) ? readFileSync(src + f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : []);
const hot = list('hot.txt');
// facts: topic | tags | text | where it was checked
const facts = list('facts.txt').map((l) => { const [topic, flags, text, source] = l.split(' | ').map((x) => x.trim()); if (!source?.startsWith('https://')) errs.push(`no source: ${l.slice(0, 60)}`); return { topic, ...(flags.includes('spoiler') ? { spoiler: true } : {}), text }; });

// near-duplicates: two lines that share most of their words
const STOP = new Set('a an the i you it is are was to of and in on for me my your that this at with be have has do not no so but if or as its'.split(' '));
const words = (s) => new Set(s.toLowerCase().replace(/\{\w+\}/g, '').replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)));
const all = [...Object.entries(lines).flatMap(([k, v]) => v.map((t) => [k, t])), ...hot.map((t) => ['hot', t]), ...facts.map((f) => ['fact', f.text])].map(([k, t]) => ({ k, t, w: words(t) }));
for (let i = 0; i < all.length; i++)
  for (let j = i + 1; j < all.length; j++) {
    const [a, b] = [all[i], all[j]];
    if (a.t === b.t) { errs.push(`same line twice: ${a.t}`); continue; }
    if (Math.min(a.w.size, b.w.size) < 3) continue;
    let n = 0;
    for (const w of a.w) if (b.w.has(w)) n++;
    if (n / (a.w.size + b.w.size - n) > 0.62) errs.push(`too alike:\n  [${a.k}] ${a.t}\n  [${b.k}] ${b.t}`);
  }
for (const k of ['pill.push', 'pill.nudge']) for (const t of lines[k] ?? []) if (!/pill/i.test(t)) errs.push(`a pill reminder has to say pill: ${t}`);
for (const k of Object.keys(lines).filter((x) => x.startsWith('push.'))) for (const t of lines[k]) if (/pill|period|cramp|bleed|hormone|pms|mood|sad/i.test(t)) errs.push(`not for a lock screen: ${t}`);
if (errs.length) {
  console.error(errs.join('\n'));
  process.exit(1);
}
writeFileSync(`${out}lines.json`, JSON.stringify(lines));
writeFileSync(`${out}hot.json`, JSON.stringify(hot));
writeFileSync(`${out}facts.json`, JSON.stringify(facts));
writeFileSync(`${out}tales.json`, JSON.stringify({ src: files('tales').join('\n').split('\n').filter((l) => !/^#/.test(l)).join('\n') }));
console.log(`${Object.values(lines).flat().length} lines under ${Object.keys(lines).length} keys, ${hot.length} hot, ${facts.length} facts`);
