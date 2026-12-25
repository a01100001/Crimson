// One conversation with him. chat.ts still goes first: her safety, her pill and
// the way around the app are answered there, before anything in here runs. What
// is new is that he remembers: what they are talking about, what he has just
// asked, which story he has offered and how far he has got with it. So "yes",
// "why?" and "and then?" mean something. Nothing in here is stored or sent.
import type { Tab } from '@/components/AppContext';
import type { Said } from './brain';
import type { Act, Answer } from './chat';
import type { Clip } from './stage/anim';
import { Ear, keyword, mood, plain, stem, type Doc } from './hear';
import { asksFor, wishText } from './wish';

export interface After { yes?: string; no?: string; any?: string; why?: string }
export interface Topic { key: string; ex: string[]; soft?: 1; chips?: string[]; yarn?: string; tale?: string }
export interface Yarn { id: string; title: string; words: string[]; in: string; parts: string[][]; why: string; after: string; /** the notification that starts it */ push?: string }
export interface TalkBook { lines: Record<string, string[]>; tree: Record<string, After>; topics: Topic[]; yarns: Yarn[] }
/** what the chat needs to know about one of the big stories */
export interface Told { id: string; title: string; ask: string; lead: string }

/** A button under an answer: it says something for her, or it does something. */
export interface Chip { label: string; act: Act & { say?: string; story?: string } }
export interface Reply {
  text: string[];
  chips: Chip[];
  serious?: boolean;
  clip?: Clip;
  /** the story that has to open now */
  story?: string;
  /** he hasn't understood, and he's only being polite about it */
  unsure?: boolean;
  /** she has said yes: these words go to Ata, and nothing else ever does */
  wish?: string;
}

type Open = { k: 'line'; raw: string } | { k: 'tale' | 'yarn'; id: string } | { k: 'like' } | { k: 'ended'; id: string } | { k: 'intro' } | { k: 'wish'; /** what he has read back to her; without it he is still listening */ text?: string };
type Care = 'life' | 'harm' | 'health';
export interface Talk {
  topic?: string;
  /** how long they have been on it */
  on: number;
  /** what he said last, before the names were filled in */
  last?: string;
  /** what he is waiting for */
  open?: Open;
  /** the short story he is in the middle of */
  yarn?: { id: string; at: number };
  /** the one of two things that he didn't choose for her */
  other?: string;
  care?: { k: Care; left: number };
  /** how often in a row he hasn't understood */
  lost: number;
  /** stories that he has named in this chat */
  named: string[];
  /** turns since he last brought up a story by himself */
  quiet: number;
}
export const freshTalk = (): Talk => ({ on: 0, lost: 0, named: [], quiet: 9 });

export interface Room {
  book: TalkBook;
  ear: Ear;
  her: boolean;
  names: { her: string; him: string };
  now: Date;
  /** what he is doing at the moment, as a key in his lines */
  doing: string;
  /** chat.ts, for whoever is holding the phone */
  first: (raw: string) => Answer;
  /** one line for a key, a new one if there is one; `ok` can turn lines down, and `fit` says how well one suits */
  say: (key: string, ok?: (raw: string) => boolean, fit?: (raw: string) => number) => (Said & { text: string }) | null;
  fill: (raw: string) => string;
  tales: Told[];
  /** big stories that she knows */
  told: (id: string) => boolean;
  /** the new one for today */
  offer?: string;
  /** one that she knows */
  old: (not: string[]) => string | undefined;
  /** short stories that she has heard, now or on another day */
  heard: (id: string) => boolean;
  hear: (id: string) => void;
  /** what the small model makes of this message, when there is one */
  near?: ReadonlyMap<string, number>;
  /** can he reach Ata from this phone? */
  reach?: boolean;
  /** and how close one of his lines is to it */
  fit?: (raw: string) => number;
  rnd?: () => number;
}

/** What Ear needs to know: his subjects, and the questions that the big stories start with. */
export function docs(book: TalkBook, tales: Told[]): Doc[] {
  return [...book.topics.filter((t) => t.ex.length).map((t) => ({ key: t.key, ex: t.ex })), ...tales.map((t) => ({ key: `tale:${t.id}`, ex: [t.ask] }))];
}

/** from here on he is sure of the subject, and from here on he dares to guess; below that he asks */
const LIMITS = { alone: { sure: 0.62, maybe: 0.5 }, model: { sure: 0.72, maybe: 0.5 } };
/** how much the search counts next to the model */
const SEARCH = 0.6;

const YES = /^(yes|yeah|yea|yep|yup|ya|y|ok|okay|okey|k|sure|fine|please|do it|alright|all right|definitely|of course|obviously|absolutely|why not|good idea|lets go|lets hear it|i do|i did|i am|it is|it does|go on then|go for it|tell me|hit me)( (please|then|sure|ok|okay|go on|go ahead|tell me|i do|i did|i am|it is|lets hear it|fine))*$/;
const NO = /^(no|nope|nah|na|n|not now|not really|not today|no thanks|no thank you|never|later|maybe later|i do not|i did not|i am not|it is not|not at all|no way)( (thanks|thank you|sorry|not now|not today|not really|maybe later|i do not|i did not))*$/;
const MORE = /^((ok|okay|haha|so|wow|yes|yeah|wait) )*(and|and then|then|then what|and then what|so then|what then|go on|go ahead|continue|carry on|more|keep going|next|so|what happened( then| next)?|and what happened( then| next)?|tell me more|what next|and after that|how did it end|finish it|finish the story)( please)?$/;
const WHY = /^(but |ok |okay |wait )*(why|how come|how so|why not|why is that|why though|for what|what for|why so|why would you do that|why did you do that|why did it|why did he|why did she|but why)( (then|though|lol|haha|not|exactly))?$/;
const REALLY = /^(oh |omg |wait |no )*(really|seriously|for real|is that true|did you|did he|did she|did it|was it|were you|you did not|honestly|what|wow|oh wow|oh no|oh|aw|aww|ouch|ha|haha|haha what|poor you|poor thing|stop|stop it|no way|never)$/;
const ANOTHER = /\b(another|different|other|new) (one|story|memory|tale)\b|^(another|again|one more|next one|something else|next|other)$|^(no )*not that\b|\bone more\b|^(ok|okay|yes|haha) (another|again|one more)$/;
const STORY = /\b(story|stories|memory|memories|tale|tales)\b|\bremember when\b|\bwhat happened to you\b|\btell me (something|about something)( (else|new|funny|interesting|about (you|yourself)))?$|^distract me|\btake my mind off\b|\bentertain me\b/;
const ABOUT = /\b(tell me|hear|story|what happened|what is with|remind me|explain|mean you|lost to|fell in|about (the|your|that))\b/;
const HEAVY = /\b(leave|leaving|divorce|break up|quit|resign|kill|marry|pregnant|baby|operation|surgery|doctor|medicine|kids?)\b/;
const OUT = /\b(whats? the time|what time is it|what is the time|what day is it)\b/;

const big = (x: string) => x[0].toUpperCase() + x.slice(1);
const words = (t: string) => t.split(' ').filter((w) => w && w !== '?').length;

/** Her words as he reads them, with {him} by his place in the family. */
export function spelled(raw: string, him: string, her: boolean): string {
  const name = him.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const t = plain(raw);
  return (name ? t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${name}s?(?![\\p{L}\\p{N}])`, 'gu'), her ? 'my husband' : 'me') : t).replace(/\bhusbands\b/g, 'husband');
}

/** She tapped a notification of his: the story that it names, or one that he picks if it names none. */
export const begin = (id: string, was: Talk, r: Room): [Talk, Reply] => talk('', was, r, id);

/** The first evening: he says what the box at the bottom is for. */
export function welcome(was: Talk, r: Room, ask?: Chip): [Talk, Reply] {
  const more = { label: 'Who’s the man?', act: { say: 'Who’s the man?' } };
  return [{ ...was, open: { k: 'intro' }, last: undefined, topic: undefined, lost: 0 }, { text: (r.book.lines['intro.first'] ?? []).map(r.fill), chips: ask ? [more, ask] : [more], clip: 'wave' }];
}

export function talk(raw: string, was: Talk, r: Room, tapped?: string): [Talk, Reply] {
  const t: Talk = { ...was, named: [...was.named], quiet: was.quiet + 1 };
  const { book } = r;
  const rnd = r.rnd ?? Math.random;
  const topicOf = (key?: string) => book.topics.find((x) => x.key === key);
  const yarnOf = (id?: string) => book.yarns.find((x) => x.id === id);
  const taleOf = (id?: string) => r.tales.find((x) => x.id === id);
  const care = was.care && was.care.left > 0 ? was.care.k : undefined;
  t.care = care ? { k: care, left: was.care!.left - 1 } : undefined;

  // somebody who has just said that she isn't safe at home doesn't get to hear how nice he is
  const kind = (x: string) => !(care === 'harm' && x.includes('{him}')) && !(!r.her && x.includes('{him}'));
  const say = (key: string) => {
    const x = r.say(key === 'chat.doing' ? r.doing : key, kind, r.fit);
    if (x) t.last = x.raw;
    return x?.text ?? '';
  };
  const chipsOf = (x?: Topic): Chip[] => (x?.chips ?? []).map((c) => {
    const [label, go] = c.split('>').map((y) => y.trim());
    return { label, act: go ? { go: go as Tab } : { say: label } };
  });
  const waiting = () => {
    const a = t.last ? book.tree[t.last] : undefined;
    t.open = a && (a.yes || a.no || a.any) ? { k: 'line', raw: t.last! } : undefined;
  };
  // after a night like that, the button that calls him home stays within reach
  const end = (x: Reply): [Talk, Reply] => [t, care === 'life' && r.her && !x.chips.some((c) => c.act.sos) ? { ...x, chips: [...x.chips, { label: `Call ${r.names.him} home`, act: { sos: true } }] } : x];

  // ---------------------------------------------------------------- what is not a game
  const a = r.first(raw);
  const read = spelled(raw, r.names.him, r.her).replace(/ ?\?/g, '').trim();
  const calm = r.her && !was.care?.left;
  const wish = calm ? asksFor(read) : undefined;
  // her request may have a word in it that the help also knows; her pill and her health still go first
  const help = !a.serious && !a.acts?.some((x) => x.act.go === 'pill' || x.act.go === 'today');
  const asking = calm && was.open?.k === 'wish' && !was.open.text;
  if (a.text && !a.acts?.some((x) => x.act.hum) && !(help && (wish || asking))) {
    const k: Care | undefined = !a.serious ? undefined : /ending your life/.test(a.text) ? 'life' : /isn't one for a toy/.test(a.text) ? 'harm' : 'health';
    if (k) t.care = { k, left: k === 'health' ? 1 : 6 };
    t.open = undefined;
    t.last = undefined;
    t.topic = undefined;
    t.lost = 0;
    return end({ text: [a.text], chips: (a.acts ?? []).map((x) => (x.act.tale ? { label: x.label, act: { say: x.label } } : x)), serious: a.serious, clip: a.serious ? 'listen' : 'tell' });
  }

  const text = spelled(raw, r.names.him, r.her);
  const asks = / \?/.test(` ${text}`) || /^(what|who|why|how|when|where|which|do you|did you|are you|can you|have you|is it|will|would|should)\b/.test(text);
  const bare = text.replace(/ ?\?/g, '').trim();
  const yes = YES.test(bare) && !/^i am (fine|ok|okay|alright)/.test(bare);
  const no = NO.test(bare);
  const wantsStory = STORY.test(bare);
  const { sure: SURE, maybe: MAYBE } = LIMITS[r.near ? 'model' : 'alone'];
  const hits = (r.near ? r.ear.hear(bare).map((h) => ({ key: h.key, score: h.score * SEARCH + (r.near!.get(h.key) ?? 0) })) : r.ear.hear(bare));
  if (r.near) for (const [key, score] of r.near) if (!hits.some((h) => h.key === key)) hits.push({ key, score });
  // a statement without "you" in it is hardly ever about him
  if (!asks && !/\b(you|your|yours|fox|fokus|foks)\b/.test(bare)) for (const h of hits) if (HIS.has(h.key)) h.score *= 0.6;
  hits.sort((x, y) => y.score - x.score);
  // "none" is what he has no subject for: a bench in the park, how planes stay up
  if (hits[0]?.key === 'none') hits.length = 0;

  // what she said a minute ago still counts, whatever comes next
  if (care === 'life') {
    const button: Chip[] = r.her ? [{ label: `Call ${r.names.him} home`, act: { sos: true } }] : [];
    const who = r.her ? r.names.him : r.names.her;
    if (yes || /\b(maybe|i think so|kind of|a bit|sometimes|not sure|i do not know|right now|tonight)\b/.test(bare))
      return end({ serious: true, clip: 'listen', chips: button, text: [`Thank you for telling me straight. Then please do this now: call 112, or the emergency number where you are, and say to them what you said to me.`, `${r.her ? `Don't stay on your own with it. Go to ${who}, or press the button and he'll come.` : `Don't stay on your own with it. Go to ${who}, or ring somebody you trust.`} If there's anything near you that you could hurt yourself with, move to another room. I'm staying right here.`] });
    if (no || hits[0]?.key === 'chat.good' || /\b(fine|joking|kidding|did not mean|do not mean|just tired|better)\b/.test(bare))
      return end({ serious: true, clip: 'hug', chips: button, text: [`All right. I'm still glad that you said it, and I'm not sorry that I asked.`, `Please tell ${who} as well, today, even if it's only "I had a thought, and it scared me". If it comes back, 112, at any hour.`] });
    if (!wantsStory && !/\bjoke\b/.test(bare)) return end({ serious: true, clip: 'listen', chips: button, text: [`I hear you, and I'm not going anywhere. But this is too big for a toy, and you deserve somebody who can hold you.`, `Say it to ${who}, or to a doctor. If it gets close, 112.`] });
  }
  if (care === 'harm' && !wantsStory)
    return end({ serious: true, clip: 'listen', chips: [], text: [`I believe you. You don't have to decide anything big right now.`, `Get to somebody you trust, and tell them exactly what you told me. If it isn't safe at this moment, ring 112 or your local emergency number.`] });
  if (care === 'health' && (yes || no || /^(thanks|thank you|i will|got it|right|done|good)\b/.test(bare))) {
    const y = yarnOf(t.yarn?.id);
    return end({ clip: 'listen', text: [`Good. That comes first.${y ? ` I'll keep our place in "${y.title}".` : " I'll be here."}`], chips: y ? [{ label: 'Go on with the story', act: { say: 'Go on with the story' } }] : [] });
  }

  // ---------------------------------------------------------------- stories
  const known = (id: string) => (taleOf(id) ? r.told(id) : r.heard(id));
  const announce = (id: string, key?: string): [Talk, Reply] => {
    const y = yarnOf(id);
    const title = y?.title ?? taleOf(id)?.title ?? '';
    t.named.push(id);
    t.open = { k: y ? 'yarn' : 'tale', id };
    t.lost = 0;
    t.topic = undefined;
    const line = y && !key && !r.heard(id) ? r.fill(y.in) : say(key ?? (y ? 'chat.offer.again' : r.told(id) || !r.her ? 'chat.offer.old' : 'chat.offer.new')).replaceAll('{title}', title);
    return end({ text: [line], chips: [{ label: 'Tell me', act: y ? { say: 'Tell me' } : { story: id } }, { label: 'Another one', act: { say: 'Another one' } }], clip: 'tell' });
  };
  /** the next one: the new big one first, then the short ones that she hasn't heard, then the rest */
  const pick = (not: string[]): string | undefined => {
    const free = (id: string) => !not.includes(id);
    if (r.offer && free(r.offer)) return r.offer;
    const fresh = book.yarns.filter((y) => free(y.id) && !r.heard(y.id));
    const old = r.old(not);
    if (fresh.length && !(old && rnd() < 0.25)) return fresh[Math.floor(rnd() * fresh.length)].id;
    return old ?? book.yarns.filter((y) => free(y.id))[Math.floor(rnd() * book.yarns.filter((y) => free(y.id)).length)]?.id;
  };
  const next = () => announce(pick(t.named) ?? pick(t.named.slice(-1)) ?? book.yarns[0].id);
  const part = (id: string, at: number, before: string[] = []): [Talk, Reply] => {
    const y = yarnOf(id)!;
    const last = at === y.parts.length - 1;
    t.open = last ? { k: 'ended', id } : undefined;
    t.yarn = last ? undefined : { id, at };
    t.topic = undefined;
    t.last = undefined;
    t.lost = 0;
    t.quiet = 0;
    if (last) r.hear(id);
    return end({ text: [...before, ...y.parts[at].map(r.fill)], chips: last ? [{ label: 'Why?', act: { say: 'Why?' } }, { label: 'Another one', act: { say: 'Another one' } }] : [{ label: 'And then?', act: { say: 'And then?' } }], clip: last ? 'laugh' : at ? 'tell' : 'think' });
  };
  const start = (id: string): [Talk, Reply] => {
    if (yarnOf(id)) return part(id, 0);
    t.open = { k: 'ended', id };
    t.topic = undefined;
    t.quiet = 0;
    return end({ text: [], chips: [], story: id, clip: 'tell' });
  };
  /** the story that she names, if she names one */
  const named = (): string | undefined => {
    const w = new Set(bare.split(' '));
    const near = [...w].filter((x) => x.length > 3);
    const y = book.yarns.find((q) => q.words.some((x) => ` ${bare} `.includes(` ${x} `)));
    if (y) return y.id;
    for (const q of r.tales) {
      const own = plain(`${q.title} ${q.id.replace(/-/g, ' ')}`).split(' ').filter((x) => x.length > 3 && !COMMON.has(x));
      if (own.some((x) => near.includes(x) || near.includes(`${x}s`))) return q.id;
    }
    return undefined;
  };

  /** she says the word and nothing else: "the door?" */
  const only = (id: string) => {
    const rest = bare.replace(/^(and |ok |so |what |which |wait )*(a |the |your |that |about )*/, '');
    return !!yarnOf(id)?.words.some((x) => x === rest || `${x} story` === rest);
  };
  /** does what she says have to do with the story that he's telling? */
  const inside = (y: Yarn) => {
    const all = new Set(plain([y.in, ...y.parts.flat()].join(' ')).split(' ').map(stem));
    return bare.split(' ').some((x) => x.length > 3 && !COMMON.has(x) && !/^(what|when|then|that|this|with|your|have|does|were|from|about|because|just|like|really|there)$/.test(x) && all.has(stem(x)));
  };

  if (tapped) {
    const y = yarnOf(tapped);
    if (!y) return next();
    t.named.push(y.id);
    return part(y.id, 0, [r.fill(y.in)]);
  }
  // ---------------------------------------------------------------- a request for Ata
  const back: Chip[] = was.yarn ? [{ label: 'Go on with the story', act: { say: 'Go on with the story' } }] : [];
  const wo = r.her && was.open?.k === 'wish' ? was.open : undefined;
  const listen = (key: string): [Talk, Reply] => {
    t.open = { k: 'wish' };
    t.topic = undefined;
    t.lost = 0;
    return end({ text: [say(key)], chips: [{ label: 'Like what?', act: { say: 'Like what?' } }, { label: 'Never mind', act: { say: 'Never mind' } }], clip: 'listen' });
  };
  const readBack = (): [Talk, Reply] => {
    if (r.reach === false) {
      t.open = undefined;
      return end({ text: [say('wish.stuck')], chips: [{ label: 'Open Settings', act: { go: 'settings' } }], clip: 'think' });
    }
    const mine = wishText(raw);
    t.open = { k: 'wish', text: mine };
    t.topic = undefined;
    t.lost = 0;
    return end({ text: [`“${mine}”`, say('wish.ask')], chips: [{ label: `Take it to ${r.names.him}`, act: { say: 'Yes, take it to him' } }, { label: 'Say it differently', act: { say: 'Let me say it differently' } }, { label: 'I was only joking', act: { say: 'I was only joking' } }], clip: 'think' });
  };
  const dropped = (): [Talk, Reply] => {
    t.open = undefined;
    return end({ text: [say('wish.no')], chips: back, clip: 'tell' });
  };
  const never = no || /^(never ?mind|forget it|nothing|cancel|stop|do not( send it)?|leave it|no do not.*|(i was |i am |it was )?(only |just )?(a )?(joking|kidding|talking|joke))$/.test(bare);
  if (wo?.text) {
    if (yes || /^(yes|yeah|ok|okay|sure|please|go on|do|just)?\s*(please )?(take|send|tell|pass|give|carry|bring) (it|that|him|them)( on| over)?( to (him|my husband))?( please)?$/.test(bare)) {
      t.open = undefined;
      return end({ text: [say('wish.yes')], chips: back, wish: wo.text, clip: 'brag' });
    }
    if (/\b(differently|another way|other words|rephrase|change it|let me say)\b/.test(bare) && words(bare) <= 7) return listen('wish.again');
    if (never) return dropped();
    if (wish?.k === 'wish') return readBack();
    // she has gone on to something else: he says once that nothing has left the room
    const [t2, x] = talk(raw, { ...was, open: undefined }, r);
    return [t2, x.serious ? x : { ...x, text: [say('wish.left'), ...x.text] }];
  }
  if (wo) {
    if (never) return dropped();
    if (/^(like what|what|such as|for example|examples?|what kind|what can i (change|ask for)|i do not know|idk|not sure|hm+|what do you mean|anything)$/.test(bare)) return listen('wish.like');
    if (wish?.k === 'door' || !bare) return listen('wish.listen');
    if (wish?.k !== 'carry' && !/^(tell me|another)\b/.test(bare)) return readBack();
  }
  if (r.her && was.open?.k === 'intro' && (yes || MORE.test(bare) || WHY.test(bare) || REALLY.test(bare) || /^(who|what man|which man|whos|you know a man|a man)\b/.test(bare))) {
    t.open = undefined;
    const say_ = (x: string): Chip => ({ label: x, act: { say: x } });
    return end({ text: (book.lines['intro.man'] ?? []).map(r.fill), chips: [say_(`I'd change something`), say_('Ramen or sushi?'), say_('What happened to your arm?')], clip: 'tell' });
  }
  if (wish?.k === 'door') return listen('wish.listen');
  if (wish?.k === 'wish') return readBack();
  if (wish?.k === 'carry') {
    t.topic = undefined;
    return end({ text: [say('wish.carry')], chips: [{ label: 'Open Us', act: { go: 'us' } }], clip: 'tell' });
  }

  if (OUT.test(bare)) return end({ text: [say('chat.time').replaceAll('{time}', `${String(r.now.getHours()).padStart(2, '0')}:${String(r.now.getMinutes()).padStart(2, '0')}`)], chips: [], clip: 'tell' });
  if (/^(what is|do you know|say) my name$|^who am i$|^do you know who i am$/.test(bare) && r.her) return end({ text: [say('chat.name')], chips: [], clip: 'hug' });
  if (bare && !/[\p{L}\p{N}]/u.test(bare.replace(/[^\u0000-\u024f]/g, '')) && /\p{L}/u.test(raw)) return end({ text: [say('chat.foreign')], chips: [], clip: 'think' });

  const o = was.open;
  const wanted = named();
  // he is in the middle of one
  const mid = was.yarn && yarnOf(was.yarn.id);
  const best = hits[0];
  const heavy = !!best && best.score >= SURE && !!topicOf(best.key)?.soft;
  if (mid && !heavy) {
    const back = wanted === mid.id || /\b(story|happened|ended?)\b/.test(bare);
    if (MORE.test(bare) || yes || WHY.test(bare) || REALLY.test(bare) || (back && !ANOTHER.test(bare)) || (best?.key === 'chat.laugh' && best.score >= SURE) || (words(bare) <= 9 && inside(mid) && !ANOTHER.test(bare))) return part(mid.id, was.yarn!.at + 1);
    if (no || /^(stop|enough|boring)\b/.test(bare)) {
      t.yarn = undefined;
      return end({ text: [say('chat.declined')], chips: [], clip: 'listen' });
    }
  }
  if (o?.k === 'tale' || o?.k === 'yarn') {
    if (ANOTHER.test(bare)) return next();
    if (yes || MORE.test(bare) || (REALLY.test(bare) && !/\bno\b|stop/.test(bare)) || WHY.test(bare) || wanted === o.id || /^(hm|hmm|what|which) ?(is it|story|one)?( about)?$/.test(bare)) return start(o.id);
    if (no) {
      t.open = undefined;
      return end({ text: [say('chat.declined')], chips: [], clip: 'listen' });
    }
  }
  // she changed her mind about the last one
  if (!o && t.named.length && t.lost === 0 && !was.topic && /^(actually|ok|okay|fine|wait|no wait|yes|go on)\b.*\b(tell|go on|yes|story)\b/.test(bare)) return start(t.named.at(-1)!);
  if (wanted && (ABOUT.test(bare) || wantsStory || only(wanted)) && !heavy) {
    const y = yarnOf(wanted);
    if (y) {
      t.named.push(y.id);
      return part(y.id, 0, [r.fill(y.in)]);
    }
    if (known(wanted) || wanted === r.offer || !r.her) return announce(wanted);
    if (wantsStory || /\b(tell|hear)\b/.test(bare)) {
      const line = say('chat.notyet').replaceAll('{title}', taleOf(wanted)!.title);
      const [, x] = announce(pick([...t.named, wanted]) ?? book.yarns[0].id);
      return end({ ...x, text: [line, ...x.text] });
    }
  }
  if (o?.k === 'ended') {
    const y = yarnOf(o.id);
    if (ANOTHER.test(bare)) return next();
    const why = WHY.test(bare) || (!!y && /^(but |ok |wait )*why\b/.test(bare) && words(bare) <= 9);
    if (why || (REALLY.test(bare) && !/^haha/.test(bare)) || MORE.test(bare) || (!!y && words(bare) <= 9 && !ABOUT.test(bare) && inside(y))) {
      const more = y && (why ? y.why : y.after);
      t.open = o;
      if (more && was.last !== more) t.last = more;
      if (more && was.last !== more) return end({ text: [r.fill(more)], chips: [{ label: 'Another one', act: { say: 'Another one' } }], clip: 'tell' });
      return end({ text: [say(why || y ? 'chat.aboutthat' : 'chat.doubt')], chips: [{ label: 'Another one', act: { say: 'Another one' } }], clip: 'tell' });
    }
    t.open = undefined;
  }
  if (wantsStory && !heavy) return next();

  // ---------------------------------------------------------------- what they were talking about
  const now = topicOf(was.topic);
  const line = (key: string, chips: Chip[] = [], clip?: Clip): [Talk, Reply] => {
    const x = say(key);
    waiting();
    t.lost = 0;
    return end({ text: [x], chips, clip: clip ?? CLIPS[key] ?? (topicOf(key)?.soft ? 'listen' : 'tell') });
  };
  /** what comes after a line of his: some of them lead into something else */
  const follow = (x: string): [Talk, Reply] => {
    if (x === '!story') return next();
    if (x === '!again') return line(was.topic ?? 'chat.joke', chipsOf(now));
    t.last = x;
    waiting();
    t.on++;
    t.lost = 0;
    return end({ text: [r.fill(x)], chips: now?.soft ? chipsOf(now) : [], clip: now?.soft ? 'listen' : 'tell' });
  };

  if (now?.key === 'chat.choose' && t.other && /^(another|another one|again|one more|the other one|the other|no|nope|hm|hmm)$/.test(bare)) {
    const it = t.other;
    t.other = undefined;
    return end({ text: [say('chat.choose.other').replaceAll('{it}', big(it))], chips: [], clip: 'laugh' });
  }
  if (now?.key !== 'chat.choose' && /^(another|another one|again|one more|and again|next)( please)?$/.test(bare)) return now && now.key !== 'chat.nothing' ? line((book.lines[now.key]?.length ?? 2) > 1 ? now.key : `${now.key}.on`, chipsOf(now)) : next();
  if (WHY.test(bare)) {
    const w = was.last ? book.tree[was.last]?.why : undefined;
    if (w && kind(w)) return follow(w);
    const key = was.topic ? `${was.topic}.why` : '';
    if (key && book.lines[key]) {
      t.open = undefined;
      return line(key, now?.soft ? chipsOf(now) : []);
    }
    return line(was.last || was.topic ? 'chat.aboutthat' : 'chat.whatfor');
  }
  const branch = o?.k === 'line' ? book.tree[o.raw] : undefined;
  if (branch) {
    if (yes && (branch.yes ?? branch.any)) return follow((branch.yes ?? branch.any)!);
    if (no && (branch.no ?? branch.any)) return follow((branch.no ?? branch.any)!);
  }
  if (o?.k === 'like') {
    const m = /\b(just saying|neither|both|neutral|just a fact|no reason)\b/.test(bare) ? 0 : yes ? 1 : no ? -1 : mood(bare);
    if (m || words(bare) <= 4) {
      t.topic = m > 0 ? 'chat.curious.good' : m < 0 ? 'chat.curious.bad' : 'chat.curious.meh';
      t.on = 1;
      return line(t.topic);
    }
  }

  // two things with an "or" in the middle
  const or = bare.replace(/^(ok|so|hey|foks|fokus|foküs|tell me|quick|help me choose|choose|pick one|pick)\s+/, '').match(/^(?:(?:should|shall|do|would|could|can|will) (?:i|we|you)(?: (?:wear|eat|get|buy|have|take|watch|go with|order|make|pick|choose|do|read|play|drink|cook|like|prefer|rather|want|go to))?|which (?:one|is better)|what is better|what do you prefer|is it|between)?\s*(.{2,40}?) or (.{2,40})$/);
  if (or && !HEAVY.test(bare) && !/\b(i|you|he|she|we|they|who|what|am|are|is)\b/.test(or[1]) && !/\b(not|what|something|whatever|anything|me|him|her|husband)$/.test(or[2]) && words(or[1]) <= 5 && words(or[2]) <= 5) {
    const [it, other] = (rnd() < 0.5 ? [or[1], or[2]] : [or[2], or[1]]).map((x) => x.trim());
    t.other = other;
    t.topic = 'chat.choose';
    t.on = 1;
    return end({ text: [line('chat.choose')[1].text[0].replaceAll('{it}', big(it))], chips: [{ label: 'Why?', act: { say: 'Why?' } }], clip: 'point' });
  }

  // ---------------------------------------------------------------- something new
  if (/\b(horny|turned on|sexy|naughty)\b|\bi am (so |very |really )?hot$|\bfeeling hot\b/.test(bare)) {
    t.topic = undefined;
    return end({ text: [say('mood.hot')], chips: r.her ? [{ label: 'I need a minute', act: { hot: true } }] : [], clip: 'laugh' });
  }
  if (a.acts?.some((x) => x.act.hum) && /\b(sing|hum)\b|\bmusic\b.*\b(play|put)\b|\bplay\b/.test(bare)) return end({ text: [a.text!], chips: a.acts as Chip[], clip: 'tell' });

  let topic = best && best.score >= MAYBE ? best : undefined;
  // "not happy" is not happy, and "not tired" is fine
  const not = /\b(?:not|never|no longer|do not feel|did not feel|not feeling|not really|not very|not so)(?: \w+)? (happy|good|great|ok|okay|fine|well|alright|excited|tired|sad|angry|mad|anxious|worried|scared|nervous|lonely|bored|stressed)\b/.exec(bare);
  if (not) topic = { key: /happy|good|great|ok|fine|well|alright|excited/.test(not[1]) ? 'chat.sad' : 'chat.good', score: 1 };
  else if (/\bnot (that |very |so |even )?funny\b/.test(bare)) topic = { key: 'chat.insult', score: 1 };
  else if (/\b(died|passed away|is dead)\b/.test(bare) && !/\b(phone|battery|laptop|car|charger|app|computer|tablet|plant|laughing)\b/.test(bare)) topic = { key: 'chat.loss', score: 1 };
  else if (/\byou are (so |really |actually |very |pretty |quite |surprisingly |such a |a )*(good|funny|sweet|cute|kind|wise|smart|clever|nice|lovely|adorable|great|amazing|brave|handsome|soft|hilarious|the best)\b/.test(bare)) topic = { key: 'chat.compliment', score: 1 };
  else if (/\b(sick|tired) of\b/.test(bare) && (!topic || ['chat.pain', 'chat.tired'].includes(topic.key))) topic = { key: 'chat.angry', score: 0.8 };
  // a question that one of the big stories answers: he tells it if he may
  if (topic?.key.startsWith('tale:')) {
    const id = topic.key.slice(5);
    if (topic.score > 0.72 * (r.near ? SEARCH : 1) && (known(id) || id === r.offer || !r.her) && !t.named.includes(id)) {
      const [, x] = announce(id);
      return end({ ...x, text: [r.fill(taleOf(id)!.lead)] });
    }
    topic = hits.find((h) => !h.key.startsWith('tale:') && h.key !== 'none' && h.score >= MAYBE);
  }

  // a short answer to what he has just asked beats a guess at a new subject
  const strong = topic && topic.score >= SURE;
  const heart = !!topic && (!!topicOf(topic.key)?.soft || ['chat.pain', 'chat.stop', 'chat.advice', 'chat.vent', 'chat.huh', 'chat.insult', 'chat.period'].includes(topic.key));
  const moved = !!topic && topic.key !== was.topic && !EMPTY.has(topic.key) && !CHAT.has(topic.key) && (strong ? words(bare) > 4 : words(bare) > 6);
  // "liar" is not an answer, it's a reaction
  const cry = strong && topic!.score >= 0.8 && words(bare) <= 4 && REACTIONS.has(topic!.key);
  if (branch?.any && !cry && !(asks && strong) && !(strong && heart) && !moved) return follow(branch.any);
  if (branch && !branch.any && !topic && words(bare) <= 3 && now) return on(now);

  if (!bare || /^(hm+|huh|eh|um+|uh+)$/.test(bare)) return now?.soft ? on(now) : line(bare === 'hm' || bare === 'hmm' ? 'chat.nothing' : 'chat.huh', bare ? chipsOf(topicOf('chat.nothing')) : []);
  if (/^(so |really |very |just |not )*(bad|awful|terrible|horrible|rubbish|not good|sad)$/.test(bare) && !now?.soft) {
    t.topic = 'chat.curious.bad';
    return line(t.topic);
  }
  if (/^(so |really |very |pretty )*(good|great|nice|cool|lovely|perfect|amazing|awesome)$/.test(bare)) return now?.soft ? on(now) : line('chat.allright');
  if (yes) return now?.soft ? on(now) : line('chat.allright');
  if (no) return now?.soft ? on(now) : line('chat.fairno');
  if (MORE.test(bare) || REALLY.test(bare)) return now ? (book.lines[`${now.key}.on`] && !now.soft ? line(`${now.key}.on`) : on(now)) : line(REALLY.test(bare) ? 'chat.doubt' : 'chat.nothing', chipsOf(topicOf('chat.nothing')));

  function on(x: Topic): [Talk, Reply] {
    t.on++;
    t.lost = 0;
    const key = `${x.key}.on`;
    const left = (book.lines[key] ?? []).length >= t.on;
    // after a while the story that belongs to the subject comes up by itself
    const story = x.yarn && !x.soft && t.on > 2 && t.quiet > 5 && !t.named.includes(x.yarn) ? x.yarn : undefined;
    if (story) return remind(story);
    return line(left ? key : x.soft ? 'chat.nod.soft' : 'chat.nod', x.soft ? chipsOf(x) : []);
  }
  function remind(id: string): [Talk, Reply] {
    const [, x] = announce(id, 'chat.reminds');
    t.quiet = 0;
    return end({ ...x, chips: [x.chips[0], { label: 'Not now', act: { say: 'Not now' } }] });
  }

  // she is still on the same thing
  const points = /\b(he|she|they|it|that|this|him|them|and|but|because|so|then|also|even)\b/.test(bare);
  // in the middle of a subject it takes a bit more to move him to another one
  const settled = !!topic && !!now && !CHAT.has(now.key) && !heart && words(bare) <= 5 && topic.score < SURE + 0.2;
  if (now && !asks && (!topic || topic.key === now.key || (!strong && points) || settled)) {
    if (t.on < 6 || now.soft) return on(now);
  }
  // "should I text him?" is about him, whatever else it sounds like
  if (now && asks && !strong && t.on < 6 && (now.soft || /^(should|shall|do|can|could) i\b/.test(bare))) return now.soft ? on(now) : line(now.key);
  if (topic) {
    const x = topicOf(topic.key)!;
    // he worries for longer than one line; a joke in the next one would undo it
    if (now?.soft && (!strong || EMPTY.has(x.key)) && (!asks || x.key === 'chat.advice')) return on(now);
    // "I didn't say anything" is still about the boss
    if (now && !asks && t.on < 6 && ['chat.nothing', 'chat.agree'].includes(x.key) && !CHAT.has(now.key)) return on(now);
    t.topic = x.key;
    t.on = topic.key === was.topic ? t.on + 1 : 1;
    if (!r.her && x.key === 'chat.ata') return line('partner.any');
    return line(x.key, chipsOf(x));
  }

  // ---------------------------------------------------------------- he hasn't understood
  t.lost++;
  t.topic = undefined;
  if (!r.her && /\b(my )?wife\b/.test(bare)) return line('partner.any');
  const lost = t.lost;
  if (lost > 1) {
    const x = line('chat.adrift', chipsOf(topicOf('chat.adrift')));
    t.lost = 0;
    x[1].unsure = true;
    return x;
  }
  if (asks) {
    const x = line('chat.question', []);
    t.lost = lost;
    x[1].unsure = true;
    return x;
  }
  const it = keyword(bare);
  const m = mood(bare);
  if (m) {
    t.topic = m > 0 ? 'chat.curious.good' : 'chat.curious.bad';
    t.on = 1;
    return line(t.topic);
  }
  if (words(bare) > 2) {
    const x = line(it ? 'chat.curious' : 'chat.curious.plain', chipsOf(topicOf('chat.curious')));
    x[1].text = x[1].text.map((y) => y.replaceAll('{it}', it ?? ''));
    t.open = { k: 'like' };
    return x;
  }
  const x = line('chat.unknown', chipsOf(topicOf('chat.adrift')));
  t.lost = lost;
  x[1].unsure = true;
  return x;
}

/** subjects that are about him, and only about him */
const HIS = new Set(['doing', 'day', 'favourite', 'favfood', 'dreams', 'friends', 'lovelife', 'kin', 'fear', 'skills', 'job', 'home', 'size', 'look', 'who', 'alive', 'ai', 'arm', 'tail', 'whiskers', 'birthday', 'compliment', 'insult', 'likeme', 'how', 'lost'].map((x) => `chat.${x}`));
/** answers that say nothing about where she wants to go */
const EMPTY = new Set(['nothing', 'agree', 'doubt', 'advice', 'huh', 'swear'].map((x) => `chat.${x}`));
const REACTIONS = new Set(['doubt', 'insult', 'laugh', 'swear', 'thanks', 'sorry', 'bye', 'hug', 'love', 'compliment', 'sleep', 'stop', 'breathe'].map((x) => `chat.${x}`));
/** what they say to each other when they aren't talking about anything */
const CHAT = new Set(['hello', 'nothing', 'good', 'agree', 'laugh', 'how', 'thanks', 'bye', 'sorry', 'love', 'joke', 'choose', 'ask-me'].map((x) => `chat.${x}`));
const COMMON = new Set(['story', 'night', 'every', 'evening', 'about', 'with', 'song', 'years', 'good', 'dinner', 'what', 'want', 'morning', 'room', 'this', 'last', 'best', 'half', 'better', 'never', 'monthly', 'meeting', 'world', 'star', 'nobody', 'leaves', 'missing', 'seconds', 'nine', 'please', 'table', 'customer', 'pinch', 'health', 'safety', 'secret', 'perfect', 'mission', 'chosen', 'keep', 'queen', 'cant', 'who', 'for', 'red', 'when', 'where', 'noodle', 'brown', 'third']);

const CLIPS: Partial<Record<string, Clip>> = {
  'chat.hug': 'hug', 'chat.sad': 'hug', 'chat.low': 'hug', 'chat.sit': 'sit', 'chat.love': 'hug', 'chat.miss': 'hug', 'chat.joke': 'laugh', 'chat.happy': 'laugh', 'chat.laugh': 'laugh', 'chat.proud': 'brag', 'chat.compliment': 'brag', 'chat.question': 'think', 'chat.curious': 'think', 'chat.unknown': 'think', 'chat.adrift': 'think', 'chat.arm': 'shake', 'chat.hello': 'wave', 'chat.bye': 'wave',
};
