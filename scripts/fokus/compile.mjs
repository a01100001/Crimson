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
// talk: what he understands in a chat, how each subject goes on, and his short
// stories. The format is described at the top of content/fokus/talk/*.txt.
const talk = { lines: {}, tree: {}, topics: [], yarns: [] };
const later = [];
for (const f of files('talk')) {
  let topic, yarn, node;
  for (const raw of f.split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    const m = l.match(/^(in|why|after|push|on|yes|no|any|chips|yarn|tale):\s*(.+)$/);
    const add = (k, t) => { (talk.lines[k] ??= []).push(t); node = talk.tree[t] ??= {}; };
    if (l.startsWith('=== ')) {
      const [id, title, words] = l.slice(4).split('|').map((x) => x.trim());
      talk.yarns.push((yarn = { id, title, words: words.split(',').map((x) => x.trim()), in: '', parts: [[]], why: '', after: '' }));
      topic = undefined;
    } else if (l.startsWith('== ')) {
      const [key, flag] = l.slice(3).split('|').map((x) => x.trim());
      topic = talk.topics.find((x) => x.key === key);
      if (!topic) talk.topics.push((topic = { key, ex: [], ...(flag === 'soft' ? { soft: 1 } : {}) }));
      yarn = node = undefined;
    } else if (yarn) {
      if (l === '/') yarn.parts.push([]);
      else if (l.startsWith('- ')) yarn.parts.at(-1).push(l.slice(2));
      else if (m?.[1] === 'push') {
        if (![...lines['push.hello'], ...lines['push.story']].includes(m[2])) errs.push(`no such notification: ${m[2]}`);
        yarn.push = m[2];
      } else if (m && ['in', 'why', 'after'].includes(m[1])) yarn[m[1]] = m[2];
      else errs.push(`what is this? ${l}`);
    } else if (!topic) errs.push(`what is this? ${l}`);
    else if (l.startsWith('~ ')) topic.ex.push(...l.slice(2).split(';').map((x) => x.trim()).filter(Boolean));
    else if (l.startsWith('- ')) add(topic.key, l.slice(2));
    else if (l.startsWith('@ ')) later.push([topic.key, l.slice(2), (node = {})]);
    else if (m && /^\s/.test(raw) && node) node[m[1]] = m[2];
    else if (m?.[1] === 'why' || m?.[1] === 'on') add(`${topic.key}.${m[1]}`, m[2]);
    else if (m?.[1] === 'chips') topic.chips = m[2].split('|').map((x) => x.trim());
    else if (m?.[1] === 'yarn' || m?.[1] === 'tale') topic[m[1]] = m[2];
    else errs.push(`what is this? ${l}`);
  }
}
for (const [key, start, node] of later) {
  const t = (lines[key] ?? []).find((x) => x.startsWith(start));
  if (t) talk.tree[t] = node;
  else errs.push(`no line under ${key} starts with: ${start}`);
}
for (const x of talk.topics) x.ex = [...new Set(x.ex)];
for (const [t, n] of Object.entries(talk.tree)) if (!Object.keys(n).length) delete talk.tree[t];
const list = (f) => (existsSync(src + f) ? readFileSync(src + f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : []);
const hot = list('hot.txt');
// facts: topic | tags | text | where it was checked
const facts = list('facts.txt').map((l) => { const [topic, flags, text, source] = l.split(' | ').map((x) => x.trim()); if (!source?.startsWith('https://')) errs.push(`no source: ${l.slice(0, 60)}`); return { topic, ...(flags.includes('spoiler') ? { spoiler: true } : {}), text }; });

// the garden: his words are checked with the rest, the beats by tests/yard.test.ts
const yard = files('yard').join('\n').split('\n').filter((l) => !/^#/.test(l));
const garden = yard.filter((l) => /^([>!] |[>?]\w)/.test(l)).map((l) => l.replace(/^([>!]|[>?]\w+) /, ''));

// the same garden, on foot: what people say to her there. tests/walk.test.ts checks that every wish can be met
const walk = files('walk').join('\n').split('\n').filter((l) => !/^#/.test(l));
const onFoot = walk.flatMap((l) => { const m = /^(?:[>~]|thanks|want [^|]+\||note [^|]+\|) (.+)$/.exec(l); return m ? m[1].split(/ \/\/ | \| /) : []; }).map((t) => t.replace(/^(fox|all): /, ''));

// the evenings on which he sits with her; the format is at the top of the file
const evenings = { all: [], low: [] };
let scene;
for (const l of list('evenings.txt').filter((x) => !x.startsWith('#'))) {
  const chip = l.match(/^> (.+?) \| (.+)$/);
  if (l.startsWith('=== ')) {
    const [id, clip, things] = l.slice(4).split('|').map((x) => x.trim());
    evenings.all.push((scene = { id, clip, things: things.split(' '), say: '', chips: [], later: '' }));
  } else if (l === '== low') evenings.low.push((scene = { id: `low${evenings.low.length}`, clip: 'sit', things: ['cups'], say: '', chips: [], later: '' }));
  else if (chip) scene.chips.push({ t: chip[1], then: chip[2] });
  else if (l.startsWith('later: ')) scene.later = l.slice(7);
  else if (!scene.say) scene.say = l;
  else errs.push(`what is this? ${l}`);
}
const nights = [...evenings.all, ...evenings.low].flatMap((x) => { if (!x.say || x.chips.length !== 2) errs.push(`an evening is missing something: ${x.id}`); return [x.say, ...x.chips.map((c) => c.then), ...(x.later ? [x.later] : [])]; });

// near-duplicates: two lines that share most of their words
const STOP = new Set('a an the i you it is are was to of and in on for me my your that this at with be have has do not no so but if or as its'.split(' '));
const words = (s) => new Set(s.toLowerCase().replace(/\{\w+\}/g, '').replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)));
const spoken = [...Object.entries(talk.lines).flatMap(([k, v]) => v.map((t) => [k, t])), ...Object.values(talk.tree).flatMap((n) => Object.values(n).map((t) => ['after', t])), ...talk.yarns.flatMap((y) => [y.in, ...y.parts.flat(), y.why, y.after].map((t) => [`yarn ${y.id}`, t]))].filter(([, t]) => !t.startsWith('!'));
const all = [...Object.entries(lines).flatMap(([k, v]) => v.map((t) => [k, t])), ...spoken, ...hot.map((t) => ['hot', t]), ...garden.map((t) => ['yard', t]), ...onFoot.map((t) => ['walk', t]), ...nights.map((t) => ['evening', t]), ...facts.map((f) => ['fact', f.text])].map(([k, t]) => ({ k, t, w: words(t) }));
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
writeFileSync(`${out}talk.json`, JSON.stringify(talk));
writeFileSync(`${out}hot.json`, JSON.stringify(hot));
writeFileSync(`${out}facts.json`, JSON.stringify(facts));
writeFileSync(`${out}tales.json`, JSON.stringify({ src: files('tales').join('\n').split('\n').filter((l) => !/^#/.test(l)).join('\n') }));
writeFileSync(`${out}yard.json`, JSON.stringify({ src: yard.join('\n') }));
writeFileSync(`${out}walk.json`, JSON.stringify({ src: walk.join('\n') }));
writeFileSync(`${out}evenings.json`, JSON.stringify(evenings));
console.log(`${Object.values(lines).flat().length} lines under ${Object.keys(lines).length} keys, ${hot.length} hot, ${facts.length} facts, ${spoken.length} for the chat in ${talk.topics.length} subjects and ${talk.yarns.length} short stories, ${yard.filter((l) => l.startsWith('== ')).length} things to do in the garden, ${evenings.all.length} evenings`);
