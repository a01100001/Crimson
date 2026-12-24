// What the old tortoise says. He's rich, he's tired, and he answers almost
// everything with the same two words. He says them to her cramps and to him,
// never to her: for her there's the short list at the bottom, and it's kept rare.
// It isn't for the pill screens, the notifications or a sad day.
import { nth } from '@/fokus/restaurant';

/** what he says first, and then the end of it, which gets the big letters */
export interface Said { body: string; end: string }
const l = (body: string, end = 'Fuck off.'): Said => ({ body, end });

/** the very first time. She'll know. */
export const HELLO: Said[] = [l('I love you. But you are not serious cramps.'), l('I knew your father. He was a headache.')];

export const TO_CRAMPS: Said[] = [
  l('You’ve been here since Tuesday. You pay no rent.'),
  l('I’ve buried four kings and a bank. I’m not losing to a knot.'),
  l('You want a seat at this table? It’s her table.'),
  l('I don’t raise my voice. I raise the rent.'),
  l('I’ve read your proposal. It says “ow”.'),
  l('I slept through two wars and a revolution. And then YOU woke me up.'),
  l('I love a fighter. You’re not a fighter. You’re wind with a lawyer.'),
  l('My lawyers are on their way. They’re also tortoises. You’ve got until spring.'),
  l('One day, all of this will be somebody’s. Not yours.'),
  l('I built this from one lettuce. One. And you come in here, and you twist.'),
  l('Make me an offer. No. I don’t like it.'),
  l('Everybody wants something from her. Today, the answer’s no.'),
  l('I’m not angry. I’m a hundred and ninety. It’s the same face.'),
  l('You’re a small man in a big coat. I own the coat.'),
  l('Do you know who I am? Good. Then you know the way out.'),
  l('I thought about you for a week. This is what I’ve got.'),
  l('There’s a queen on that sofa. You’ll bow. And then you’ll', 'fuck off.'),
  l('History won’t remember you. I will. I write things down.'),
  l('I’ve had stones that worked harder. And they were kidney stones.'),
  l('You had a good run. No, you didn’t. I was being polite.'),
  l('I bought the building. I bought the street. I bought the weather. You’re trespassing.'),
];
/** when he can't be bothered with the first half */
export const SHORT: Said[] = [l('No.'), l('Still here?'), l('…'), l('Mm. Let me think about it.'), l('With respect. And there isn’t any.')];
/** now and then he means it */
export const HEAVY: Said[] = [
  l('In her whole body, you could’ve been anything. And you chose to be a cunt.'),
  l('Listen to me, you miserable, twisting little shit. You’ve got hours. I’ve got centuries.'),
  l('Every month. Every single motherfucking month. Get a hobby.'),
  l('I’ve met some pricks. I’ve been to dinner with them. You wouldn’t get a chair.'),
  l('You absolute arsehole. You’re not even in the right department.'),
];
/** {him} is standing right there, holding a cup */
export const TO_HIM: Said[] = [
  l('I love you, son. But you’re not a serious person. Bring her some tea. And then', 'fuck off.'),
  l('Nice lad. Carries the shopping.'),
  l('He’s got the beard of a man with a plan. {him}. What’s the plan? Exactly.'),
  l('Hot water bottle. Blanket. Tea. In that order. Why are you still here, {him}?'),
  l('One trip, was it? With all of the bags? …Respect.'),
  l('He looks at her like she hung the moon. I own the moon. Good lad.'),
  l('You may kiss her on the forehead. Once. And then', 'fuck off.'),
  l('She married you, {him}. I’ve looked at the paperwork. I’ve got questions.'),
  l('What are you standing there for, you beautiful, useless bastard? Rub her feet.'),
];
/** for her. He'd deny it. */
export const TO_HER: string[] = [
  'Not you. You sit down. Somebody bring her a blanket.',
  'You. You’re serious people.',
  'You did well today. I don’t say that. I said it in 1911, and I took it back.',
  'I’d carry you. We’d be there in June.',
  'Everybody else, out. She stays.',
  'You want the good chair? Have the good chair. I’ve never got up from it before.',
];
/** said once a day when it's as bad as it gets. This one isn't a joke. */
export const TO_HER_SEVERE = 'You, listen. If this is worse than your usual, ring a doctor. I mean it. I’ll hold the door.';

export interface Heard { cramps: number; him: number; soft: number; /** the last day that he sent her to a doctor */ doctor?: string }
export const NONE: Heard = { cramps: 0, him: 0, soft: 0 };

/** The next thing for them. Nothing comes round again until its list has been used up. */
export function nextFor(who: 'cramps' | 'him', h: Heard): Said {
  if (who === 'him') return h.him < 1 ? TO_HIM[0] : nth(TO_HIM.slice(1), h.him - 1, 'old.him');
  const n = h.cramps; if (n < HELLO.length) return HELLO[n];
  const i = n - HELLO.length, round = Math.floor(i / 8), at = i % 8; // in every eight: six ordinary, one short, one that he means
  if (at === 3) return nth(SHORT, round, 'old.short');
  if (at === 6) return nth(HEAVY, round, 'old.heavy');
  return nth(TO_CRAMPS, round * 6 + at - (at > 3 ? 1 : 0) - (at > 6 ? 1 : 0), 'old.cramps');
}
/** Now and then, once the door's shut, he opens it again. */
export function softFor(h: Heard, level: number, today: string): { text: string; doctor?: true } | undefined {
  if (level >= 4 && h.doctor !== today) return { text: TO_HER_SEVERE, doctor: true };
  return h.cramps % 5 === 1 ? { text: nth(TO_HER, h.soft, 'old.her') } : undefined;
}

const KEY = 'dongu.tortoise';
export function readHeard(): Heard { try { return { ...NONE, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Heard>) }; } catch { return { ...NONE }; } }
export function saveHeard(h: Heard) { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* he starts again */ } }
