// Works out what she is talking about. It is a very small search engine: every
// subject has a few examples of how she might say it, and her words are
// compared with all of them. Rare words count for more than common ones, and a
// word with a typo in it still counts. Everything stays on the phone.

export interface Doc { key: string; ex: string[] }
export interface Hit { key: string; score: number }

const SHORT: Record<string, string> = {
  u: 'you', ur: 'your', r: 'are', im: 'i am', ive: 'i have', id: 'i would', youre: 'you are', youve: 'you have', hes: 'he is', shes: 'she is', theyre: 'they are', its: 'it is',
  whats: 'what is', whos: 'who is', wheres: 'where is', hows: 'how is', thats: 'that is', theres: 'there is', dont: 'do not', doesnt: 'does not', didnt: 'did not', cant: 'can not', cannot: 'can not', wont: 'will not',
  isnt: 'is not', arent: 'are not', wasnt: 'was not', havent: 'have not', hasnt: 'has not', couldnt: 'could not', shouldnt: 'should not', wanna: 'want to', gonna: 'going to', gotta: 'have to', idk: 'i do not know', wyd: 'what are you doing',
  hbu: 'how about you', wbu: 'what about you', pls: 'please', plz: 'please', thx: 'thanks', ty: 'thanks', tysm: 'thanks', shukran: 'thanks', salam: 'hello', marhaba: 'hello', merhaba: 'hello', yalla: 'go on', abt: 'about', bc: 'because', cuz: 'because', cos: 'because', rn: 'now', tmrw: 'tomorrow', tmr: 'tomorrow', smth: 'something',
  ppl: 'people', ily: 'i love you', ilysm: 'i love you', luv: 'love', ngl: '', tbh: '', omg: '', gn: 'good night', goodnight: 'good night', gm: 'good morning', nm: 'nothing much', ik: 'i know', lmao: 'haha', lmfao: 'haha', lol: 'haha', hehe: 'haha', rofl: 'haha',
  mom: 'mum', mam: 'mum', mama: 'mum', mother: 'mum', mums: 'mum', father: 'dad', favorite: 'favourite', color: 'colour', neighbor: 'neighbour', neighbors: 'neighbour', gray: 'grey', bf: 'best friend', bff: 'best friend', hubby: 'husband', hubs: 'husband',
};
const PICTURES: [RegExp, string][] = [[/[😂🤣😆😹]/gu, ' haha '], [/[😢🥺😿☹🙁😞]/gu, ' sad '], [/[😡🤬😠]/gu, ' angry '], [/[❤🧡💛💚💙💜🩷😍🥰💕💖]/gu, ' love you '], [/[😘💋😚]/gu, ' kiss '], [/[🤗🫂]/gu, ' hug '], [/👍/gu, ' yes '], [/👎/gu, ' no '], [/[😴🥱]/gu, ' tired ']];

/** Her words, spelled out and in lower case, without anything else. */
export function plain(raw: string): string {
  let t = raw.toLowerCase();
  for (const [r, w] of PICTURES) t = t.replace(r, w);
  t = t.replace(/\bi['’]ll\b/g, 'i will').replace(/\bshe['’]ll\b/g, 'she will').replace(/\bwe['’]re\b/g, 'we are').replace(/\bi['’]d\b/g, 'i would').replace(/['’‘]/g, '').replace(/(.)\1{2,}/g, '$1');
  t = t.replace(/[^\p{L}\p{N}? ]/gu, ' ').replace(/\?+/g, ' ? ');
  return t.split(/\s+/).filter(Boolean).map((w) => (/^(ha|ah|he|eh){2,}h?a?$/.test(w) ? 'haha' : (SHORT[w] ?? w))).filter(Boolean).join(' ');
}

/** "arguing" and "argued" are the same word to him. */
export function stem(w: string): string {
  if (w.length < 4) return w;
  const s = w
    .replace(/(ss|sh|ch|x)es$/, '$1').replace(/ies$/, 'y').replace(/([^su])s$/, '$1')
    .replace(/([a-z]{3,})(ing|ed)$/, '$1').replace(/([bdglmnprt])\1$/, '$1');
  return s.length > 3 ? s.replace(/e$/, '') : s;
}
const stems = (t: string) => t.split(' ').filter((w) => w && w !== '?').map(stem);
/** The words, and each two that stand next to each other: "my back" and "I'm back" are not the same thing. */
const grams = (w: string[]) => [...new Set([...w, ...w.slice(1).map((x, i) => `${w[i]} ${x}`)])];

/** How many letters are wrong, up to a limit; two swapped letters are one mistake. */
export function typos(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2: number[] = [];
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1] === b[j - 1] ? 0 : 1;
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + x);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      low = Math.min(low, c[j]);
    }
    if (low > max) return max + 1;
    [p2, p] = [p, c];
  }
  return p[b.length];
}

/** Words that hold a sentence together. On their own they say nothing about the subject. */
const GLUE = new Set(stems('a an the i you he she it we they me him her us them my your his its our their this that these those is am are was were be been do does did have has had can could will would should may not no and or but so if of in on at to for with from up out about just very really too all any some go get got make one what how there now nice good thing something anything today time say said tell want'));

export class Ear {
  private docs: { key: string; words: string[]; size: number }[] = [];
  private weight = new Map<string, number>();
  private vocab: string[] = [];

  constructor(from: Doc[]) {
    const seen = new Map<string, Set<string>>();
    for (const d of from)
      for (const e of d.ex) {
        const words = grams(stems(plain(e)));
        if (!words.length) continue;
        this.docs.push({ key: d.key, words, size: 0 });
        for (const w of words) (seen.get(w) ?? seen.set(w, new Set()).get(w)!).add(d.key);
      }
    // a word that belongs to one subject says a lot; one that belongs to all of them, nothing
    const n = new Set(from.map((d) => d.key)).size;
    for (const [w, k] of seen) this.weight.set(w, Math.log(1 + n / k.size) * (w.includes(' ') ? 0.4 : GLUE.has(w) ? 0.45 : 1));
    for (const d of this.docs) d.size = Math.hypot(...d.words.map((w) => this.weight.get(w)!));
    this.vocab = [...seen.keys()].filter((w) => !w.includes(' '));
  }

  /** the word he knows that she probably meant, and how sure he is */
  private known(w: string): [string, number] | null {
    if (this.weight.has(w)) return [w, 1];
    if (w.length < 4) return null;
    const max = w.length > 7 ? 2 : 1;
    let best: [string, number] | null = null;
    for (const v of this.vocab) {
      if (v.length < 4 || v[0] !== w[0]) continue;
      const d = typos(w, v, max);
      if (d <= max && (!best || d < best[1])) best = [v, d];
    }
    return best && [best[0], best[1] === 1 ? 0.85 : 0.7];
  }

  /** Subjects that fit, the best one first; 1 is word for word. */
  hear(text: string): Hit[] {
    const hers = new Map<string, number>();
    let size = 0;
    const known = stems(plain(text)).map((w) => this.known(w));
    known.forEach((k, i) => {
      if (k) hers.set(k[0], Math.max(hers.get(k[0]) ?? 0, k[1]));
      // a word that he has never heard makes everything else a bit less certain
      size += (k ? this.weight.get(k[0])! : 2.2) ** 2;
      const two = k && known[i - 1] && `${known[i - 1]![0]} ${k[0]}`;
      if (two && this.weight.has(two)) {
        hers.set(two, Math.min(k[1], known[i - 1]![1]));
        size += this.weight.get(two)! ** 2;
      }
    });
    size = Math.sqrt(size);
    const best = new Map<string, number>();
    for (const d of this.docs) {
      let dot = 0;
      let sum = 0;
      for (const w of d.words) {
        const sure = hers.get(w);
        if (!sure) continue;
        const x = this.weight.get(w)!;
        dot += x * x * sure;
        sum += x * sure;
      }
      if (!dot) continue;
      // either the two are alike, or all of the example is somewhere in what she said
      const all = (dot / d.size ** 2) ** 2 * Math.min(1, sum / 4.2) * 0.82;
      const s = Math.max(dot / (d.size * size), all);
      if (s > (best.get(d.key) ?? 0)) best.set(d.key, s);
    }
    return [...best].map(([key, score]) => ({ key, score })).sort((a, b) => b.score - a.score);
  }
}

const GOOD = /\b(good|great|nice|lovely|amazing|awesome|happy|fun|funny|love|loved|best|better|beautiful|cute|finally|yay|won|perfect|excited|delicious|sweet|cool|proud|easy|works?|worked|free|glad|win)\b/;
const BAD = /\b(bad|awful|horrible|terrible|worst|worse|hate|hated|sad|angry|annoying|annoyed|ugly|broken|broke|boring|lost|hurts?|sick|late|rude|disgusting|cry|crying|failed|stupid|expensive|scared|scary|tired|smells?|cancelled|canceled|closed|dead|died|ruined|stole|stolen|wrong|problem)\b/;
/** Is it a good thing or a bad thing? 0 when he can't tell. */
export function mood(text: string): 1 | 0 | -1 {
  const t = plain(text);
  const no = /\b(not|never|no|hardly)\b( \w+){0,2} /;
  const g = GOOD.exec(t);
  const b = BAD.exec(t);
  const flip = (m: RegExpExecArray | null) => !!m && no.test(`${t.slice(0, m.index)}`.split(' ').slice(-4).join(' '));
  const n = (g ? (flip(g) ? -1 : 1) : 0) + (b ? (flip(b) ? 1 : -1) : 0);
  return n > 0 ? 1 : n < 0 ? -1 : 0;
}

const DULL = new Set(
  'a an the i you he she it we they me him her us them my your his its our their this that these those and or but so if because as at by for from in into of off on out over to up down with without about is am are was were be been being do does did done have has had having can could will would should may might must not no yes just really very too also still even only again now then today tonight tomorrow yesterday here there when where what who why how which some any all every much many more most lot lots one two three thing things something anything nothing everything someone anyone get got getting go going gone went come came coming make made making take took say said tell told see saw look looks looking know think thought feel feels want wants need like likes liked let put back day week month year time ago new old big small little good bad nice great well okay ok oh hey hi please thanks haha love sad angry kind sort bit actually maybe probably finally i\'m found find bought buy ones after before until while other another same first last next own such than through around between it’s been think guess keep keeps happy whole new old same own other next last red blue green black white yellow giant fat tiny huge'.split(' '),
);
/** The thing that he should ask about: the word after "the" or "my". Any other word is too likely to be the wrong one. */
export function keyword(text: string): string | undefined {
  const w = plain(text).split(' ').filter((x) => x !== '?');
  const ok = (x: string | undefined) => !!x && x.length > 2 && !DULL.has(x) && /^\p{L}+$/u.test(x) && !/(ed|ly)$/.test(x);
  for (let i = 0; i < w.length - 1; i++) if (/^(the|a|an|my|our|his|her|their|this|some)$/.test(w[i]) && ok(w[i + 1])) return w[i + 1];
  return undefined;
}
