// The second rules, "lanes". The Mud only fights the Mud, the Tower the Tower
// and the Court the Court, and the points still come from all three. A card
// that's beaten goes to its side's graveyard, for that match only. A third of
// a deck is footsoldiers, who have points and nothing else, and every other
// card has one of six kinds of skill, each with its own mark.
//
// A match keeps the rules that it began with (`War.rules`): one that began
// before this is told to the end the old way, and nothing here is looked at.
import { CARD } from './cards';

/** New matches are played by these. A match keeps the rules that it began with. */
export const RULES: 2 | undefined = 2;

export type Kind = 'strike' | 'rally' | 'guard' | 'revive' | 'steal' | 'spy';
export const KINDS: Kind[] = ['strike', 'rally', 'guard', 'revive', 'steal', 'spy'];
export interface Kit {
  /** what it counts for, under these rules */
  p: number;
  k?: Kind;
  /** strike: one | lane. rally: foot | lane | all. steal: hand | field | grave. spy: peek | draw */
  v?: 'one' | 'lane' | 'foot' | 'all' | 'hand' | 'field' | 'grave' | 'peek' | 'draw';
  n?: number;
}

/** How a fight between two cards goes. "first": whoever attacks hits first, and
 * the other one only hits back with what it's got left, if anything. */
export const CLASH: { mode: 'first' | 'trade' } = { mode: 'first' };

const S = (p: number, n: number, v: Kit['v'] = 'one'): Kit => ({ p, k: 'strike', v, n });
const R = (p: number, n: number, v: Kit['v'] = 'foot'): Kit => ({ p, k: 'rally', v, n });
const G = (p: number): Kit => ({ p, k: 'guard' });
const B = (p: number): Kit => ({ p, k: 'revive' });
const T = (p: number, v: Kit['v'], n?: number): Kit => ({ p, k: 'steal', v, n });
const Y = (p: number, v: Kit['v'], n: number): Kit => ({ p, k: 'spy', v, n });
const F = (p: number): Kit => ({ p });

export const KIT: Record<string, Kit> = {
  // the Mud
  fokus: G(8), knight: R(4, 3), dent: Y(2, 'draw', 1), beetroot: S(3, 4), unfinished: F(6), radishes: F(6), goat: F(5), bear: F(7),
  cactus: S(4, 3), sword: F(4), weekend: F(5), cavalry: F(6), troll: B(3), pfft: S(5, 1, 'lane'), vacuum: S(4, 2, 'lane'), cheeks: S(3, 3), brother: Y(2, 'draw', 1),
  starknight: G(6), sock: F(4),
  // the Tower
  mage: R(4, 3), cloud: S(4, 1, 'lane'), moon: F(7), dragon: S(2, 5), warlock: S(3, 4), kettle: R(4, 2, 'lane'), owls: F(5), volcano: S(3, 2, 'lane'), echo: F(4),
  egg: F(4), lamppost: F(6), hat: T(3, 'field', 4), sun: R(4, 1, 'all'), ghost: B(4), dj: Y(2, 'draw', 1), bird: S(4, 3), mum: R(4, 2, 'lane'), purplestar: B(3),
  // the Court
  butler: T(2, 'grave'), boot: R(4, 3), duchess: S(5, 1, 'lane'), ambassador: T(1, 'hand'), duke: F(6), dog: G(6), queen: T(3, 'field', 5), lord: F(6), squire: F(5),
  treaty: Y(2, 'draw', 1), heron: F(5), snail: S(3, 4), granny: F(6), tortoise: S(2, 6), father: R(4, 2, 'lane'), dad: Y(2, 'draw', 1), mother: R(4, 1, 'all'),
  uncle: F(7), lovers: F(6), neighbour: Y(5, 'peek', 2),
  // the favours
  chocolate: R(6, 2, 'lane'), fort: G(8), hands: R(6, 2, 'lane'), letter: Y(3, 'draw', 1), tickets: R(5, 1, 'all'), box: F(7), kazoo: S(4, 5), door: S(4, 2, 'lane'),
};
/** a card that nobody's thought about yet counts for its number, and does nothing */
export const kitOf = (id: string): Kit => KIT[id] ?? { p: CARD[id]?.power ?? 0 };
/** no skill: they're the ones that the others can rally */
export const plain = (id: string) => !kitOf(id).k;

/** in words: en, then ar. {n} is the number from the kit */
export const KIND_WORDS: Record<Kind, [string, string]> = { strike: ['Strike', 'ضربة'], rally: ['Rally', 'حماس'], guard: ['Guard', 'حارس'], revive: ['Back Again', 'يرجع'], steal: ['Steal', 'سرقة'], spy: ['Spy', 'جاسوس'] };
/** each mark in a few words, for the rules */
export const KIND_HOW: Record<Kind, [string, string]> = {
  strike: ['Hits theirs in the lane opposite, and doesn’t get hit back.', 'تضرب أوراقهم في الصف اللي قدامها، وما ياخذش ضربة.'],
  rally: ['Gives your footsoldiers, or the whole lane, a few more, for as long as it’s there.', 'تعطي جنودك، ولا الصف كله، شوية زيادة، طول ما هي غادي.'],
  guard: ['They have to get through it first, in its lane.', 'لازم يعدّوا عليها هي الأولى، في صفها.'],
  revive: ['Brings somebody back from your graveyard.', 'ترجّع حد من المقبرة متاعك.'],
  steal: ['Takes something of theirs: from their hand, their lane or their graveyard. Once a match.', 'تاخذ حاجة من عندهم: من يدهم، ولا صفهم، ولا المقبرة متاعهم. مرة في الماتش.'],
  spy: ['Looks at their hand, or finds you something better in yours.', 'تشوف يدهم، ولا تلقالك حاجة أحسن في يدك.'],
};
const TEXT: Record<string, [string, string]> = {
  'strike.one': ['Hits one of theirs in the lane opposite for {n}. It can’t hit back.', 'تضرب ورقة وحدة من أوراقهم في الصف اللي قدامها بـ {n}. وما تقدرش تردّ.'],
  'strike.lane': ['Hits every one of theirs in the lane opposite for {n}.', 'تضرب كل أوراقهم في الصف اللي قدامها بـ {n}.'],
  'rally.foot': ['While it’s here, your footsoldiers in this lane get +{n}.', 'طول ما هي غادي، الجنود متاعك في هذا الصف ياخذوا +{n}.'],
  'rally.lane': ['While it’s here, your other cards in this lane get +{n}.', 'طول ما هي غادي، أوراقك الثانية في هذا الصف ياخذوا +{n}.'],
  'rally.all': ['While it’s here, all of your footsoldiers get +{n}, in every lane.', 'طول ما هي غادي، كل الجنود متاعك ياخذوا +{n}، في كل الصفوف.'],
  guard: ['While it stands, they can only attack or strike this one, in its lane.', 'طول ما هي واقفة، ما يقدروش يهجموا ولا يضربوا في صفها إلا عليها هي.'],
  revive: ['Brings the strongest card from your graveyard back to its lane. It comes back without its skill.', 'ترجّع أقوى ورقة من المقبرة متاعك لصفها. ترجع بلا مهارتها.'],
  'steal.hand': ['Takes a card from their hand, at random, into yours. They draw one, to be fair. Once a match.', 'تاخذ ورقة من يدهم، على الحظ، ليدك. وهما يسحبوا وحدة، باش يكون عدل. مرة وحدة في الماتش.'], // ?
  'steal.field': ['Takes one of theirs of {n} or less from the lane opposite over to your side. Once a match.', 'تاخذ ورقة من أوراقهم قوتها {n} أو أقل من الصف اللي قدامها لجهتك. مرة وحدة في الماتش.'],
  'steal.grave': ['Takes the strongest card from their graveyard into your hand. Once a match.', 'تاخذ أقوى ورقة من المقبرة متاعهم ليدك. مرة وحدة في الماتش.'],
  'spy.peek': ['Look at the {n} strongest cards in their hand.', 'شوفي أقوى {n} أوراق في يدهم.'],
  'spy.draw': ['Draw {n}, then the weakest {n} in your hand go back under your deck.', 'اسحبي {n}، ومن بعد أضعف {n} في يدك يرجعوا تحت الدستة.'], // ?
  foot: ['A footsoldier. No skill, but the others can rally them.', 'جندي. ما عندهش مهارة، لكن الأوراق الثانية تقدر تحمّسه.'],
};
export function kitWords(id: string, lang: 'en' | 'ar'): { kind?: Kind; name: string; text: string } {
  const k = kitOf(id), i = lang === 'ar' ? 1 : 0;
  if (!k.k) return { name: lang === 'ar' ? 'جندي' : 'Footsoldier', text: TEXT.foot[i] };
  const t = (TEXT[`${k.k}.${k.v}`] ?? TEXT[k.k])[i].replaceAll('{n}', String(k.n ?? ''));
  return { kind: k.k, name: KIND_WORDS[k.k][i], text: t };
}

/** About how much a card helps in a deck, under these rules: what it counts for, and a little for what it does.
 * Only used to deal both first hands about as strong, and to pack the fox's deck. */
const EXTRA: Record<Kind, number> = { strike: 1.2, rally: 1.4, guard: 1.5, revive: 2, steal: 2.2, spy: 1.6 };
/** measured: 3, and a bit more or less for how often a deck with it in won, when the fox played himself a few thousand times */
const HELPS: Partial<Record<string, number>> = { lovers: 4.6, moon: 4.6, uncle: 4.2, warlock: 4.2, ghost: 4.2, granny: 3.8, fokus: 3.8, purplestar: 3.8, snail: 3.8, mum: 3.8, lord: 3.8, goat: 3.4, father: 3.4, troll: 3.4, bear: 3.4, tortoise: 3.4, cloud: 3.4, bird: 3.4, sun: 3.0, sword: 3.0, cavalry: 3.0, kettle: 3.0, butler: 3.0, starknight: 3.0, vacuum: 3.0, cactus: 3.0, duke: 3.0, lamppost: 3.0, ambassador: 3.0, boot: 3.0, dog: 3.0, pfft: 3.0, radishes: 3.0, dragon: 3.0, queen: 3.0, tache: 3.0, mother: 2.6, weekend: 2.6, mage: 2.6, dent: 2.6, owls: 2.6, dad: 2.6, heron: 2.6, knight: 2.6, volcano: 2.6, squire: 2.6, unfinished: 2.6, echo: 2.6, ringer: 2.6, turnip: 2.6, page: 2.6, beetroot: 2.6, duchess: 2.6, sock: 2.6, hat: 2.6, treaty: 2.2, archer: 2.2, dj: 2.2, egg: 2.2, cheeks: 2.2, pikeman: 2.2, neighbour: 2.2, brother: 1.8 };
export const weighLanes = (id: string) => HELPS[id] ?? (() => { const k = kitOf(id); return k.p / 2 + (k.k ? EXTRA[k.k] + (k.n ?? 0) * (k.v === 'lane' || k.v === 'all' ? 0.6 : 0.35) : 0); })();

/** What a new deck has in it if nobody's packed one: a third of it footsoldiers. */
export const READY_LANES = ['pikeman', 'turnip', 'archer', 'ringer', 'page', 'tache', 'bear', 'fokus', 'knight', 'cheeks', 'troll', 'mage', 'kettle', 'hat', 'bird', 'mum', 'queen', 'dog', 'tortoise', 'father'];
