// What Foküs has to say about their evenings out (which are evenings in).
// Everything here is written by hand and picked by the evening's own number,
// so both phones show the same thing and nothing comes round again until
// everything has been used.
import { hash } from './life';

/** walks through a list in an order of its own; the nth evening gets the nth thing */
export const nth = <T>(list: readonly T[], n: number, salt: string): T => {
  const round = Math.floor(n / list.length);
  const order = list.map((_, i) => i).sort((a, b) => hash(`${salt}${round}:${a}`) - hash(`${salt}${round}:${b}`));
  return list[order[((n % list.length) + list.length) % list.length]];
};

// ---- under every page of the guest book
const NOTES = [
  'I was there. It was even better than that. At one point the candle applauded.',
  'For the record: they were eleven minutes late to a kitchen that they live in.',
  'I counted the laughs. I ran out of fingers, and then I ran out of arm.',
  'Somebody dropped a fork. Nobody has said who. I’ve written it down in the other book.',
  'He burnt the bread and called it “rustic”. She let him have that one. I’ve seen miracles with less evidence.',
  'The table next to them was very jealous. There wasn’t anybody at it. That’s how jealous.',
  'I offered to take a picture. I’ve got one thumb and it was in all of them.',
  'They argued about the salt for four minutes. It was the most romantic part.',
  'She stole his chair while he was up. He pretended not to notice. He’d warmed it for her.',
  'I asked if everything was all right. They both said “mm” without looking up from each other. Five stars.',
  'Somebody said “we should do this more often”. The door heard. It’s got a note of it.',
  'They did the washing-up together. By that I mean that he washed, and she told him how.',
  'It was a quiet evening. A chair fell over at nine, but it had been thinking about it for weeks.',
  'I had to ask them to leave. They live here. It was awkward for everybody.',
  'He told a story that she’s heard before. She laughed in the right place, slightly early.',
  'The kitchen looked like a battlefield. I’ve been on a battlefield. There was less flour.',
  'They held hands under the table. I was under the table.',
  'Nobody looked at a phone for an hour and ten minutes. I’ve told the newspapers.',
  'One of them danced while something was in the oven. I won’t say which. He knows.',
  'There’s a stain on the good tablecloth. I’ve framed it.',
  'They forgot to turn on the music, and danced anyway. I hummed. I’d like that remembered.',
  'He cut himself on an onion. Not on the knife. On the onion. He was very brave.',
  'She gave the kitchen advice from the doorway all evening. Quality control. The kitchen’s much better now, and it’s crying.',
  'I put out a third plate, for myself. We don’t need to talk about where the third plate went.',
  'At ten past nine they both went quiet and looked at the food. I’ve only seen that in churches.',
  'Somebody proposed a toast. Somebody else ate it.',
  'I’ve worked in this restaurant since it was imaginary. This was in the top one.',
  'The bill made them laugh. It wasn’t meant to.',
  'They left the light on for me. I didn’t say anything. I’m saying it here.',
  'It rained on the window all evening. It wanted to come in. We were full.',
  'If anybody finds a small wooden spoon, it’s mine, and I don’t want to discuss it.',
  '“You choose the music.” “No, you choose.” That went on for six minutes. In the end I sang. Somebody had to lead.',
];
const FOOD: [RegExp, string[]][] = [
  [/fish|salmon|tuna|prawn|shrimp|sea|sushi/i, [
    'We had fish. A gentleman at the door took off his hat.',
    'The fish was excellent. I’ve sent a card to his family.',
    'Nobody made eye contact with the main course. That’s the rule now.',
  ]],
  [/chicken|hen|wings/i, [
    'It was chicken. I told the hen that it was mushrooms. Please back me up.',
    'The chicken was very good. The egg came afterwards. So that’s that settled.',
  ]],
  [/salad|vegetable|greens/i, [
    'There was a salad. Everybody respected it, from a distance.',
    'I stood up when the salad came in. Old habits.',
  ]],
  [/meat|steak|beef|lamb|kebab|burger|meatball/i, [
    'He was asked how he wanted the meat. “Now,” he said.',
    'The meat was resting. So was I. We were both told to get up.',
  ]],
  [/soup|stew|broth/i, [
    'The soup was hot. I’ve sent word to a certain snail.',
    'One pinch of salt. I had to sign for it.',
  ]],
  [/noodle|ramen|pasta|spaghetti/i, [
    'I checked the noodles for a third end. I’m not at liberty to say.',
    'They shared one long noodle, like in the film. It ended in a negotiation.',
  ]],
  [/cookbook|recipe|farm/i, [
    'It came out of the farm book. Nobody had to be woken up at six to water it.',
    'The recipe said that it gives you energy and a bit of luck. I’ve checked them both. It does.',
  ]],
  [/cake|dessert|chocolate|ice cream|pudding|spoon|pancake|sweet|baklava/i, [
    'There was one dessert and two spoons. History will be kind to both of them.',
    'Dessert was gone in forty seconds. I’d gone to get a camera.',
  ]],
  [/rice|curry|dumpling|kimchi/i, [
    'There was one dumpling left. I looked at the ceiling until it was over.',
    'I was asked if it was too spicy. I said no. I couldn’t say anything else for an hour.',
  ]],
  [/burn|toast|pizza|takeaway|take-away|delivery/i, [
    'The smoke alarm joined in at half past eight. It’s got a lovely voice.',
    'They’d say that it came in a box. I’d say that it was presented.',
  ]],
];
/** Comments for every evening at once, oldest first, so that none is used twice until all have been. */
export function footnotes(evenings: { id: string; at: string; words: string }[]): Map<string, string> {
  const out = new Map<string, string>();
  const used = new Set<string>();
  let n = 0;
  for (const e of [...evenings].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) {
    const food = FOOD.filter(([r]) => r.test(e.words)).flatMap(([, l]) => l).filter((l) => !used.has(l));
    // Every second one is about the food, if there's something to say about it.
    const line = food.length && hash(e.id) % 2 ? food[hash(`${e.id}f`) % food.length] : nth(NOTES, n++, 'note');
    used.add(line);
    out.set(e.id, line);
  }
  return out;
}

// ---- the bill
const EXTRAS: [string, string][] = [
  ['Air, for two', 'free'], ['Looking at the candle', '2 kisses'], ['Laughing at nothing', '1 kiss each'], ['One chair, warmed by me', '3 kisses'],
  ['Stolen: one chair, still warm', '1 kiss'], ['“Just five more minutes”, seven times', '7 kisses'], ['Rent of one (1) moon', '4 kisses'], ['Not looking at a phone', 'minus 2 kisses'],
  ['Singing', 'refunded'], ['Damage to the good tablecloth', '1 long hug'], ['Opinion on the salt', '1 kiss'], ['Second opinion on the salt', '2 kisses'],
  ['Dancing without music', '5 kisses'], ['Waiter’s feelings', 'priceless'], ['Arriving on time', 'not yet tested'], ['Leaving happy', '1 kiss'],
  ['One long look', '2 kisses'], ['Fork, dropped', 'forgiven'], ['Keeping Sir Dent out', '6 kisses'], ['Door, for blinking politely', '1 kiss'],
  ['Who gets the good cushion', 'settled in court'], ['Being the best table in the house', 'free'], ['Being the only table in the house', 'free'], ['Smelling it before it was ready', '1 kiss'],
];
export const billLines = (n: number, dishes: string[]): [string, string][] => {
  const price = ['3 kisses', '4 kisses', '2 kisses and a hug', '5 kisses', '1 very good kiss', '6 kisses'];
  const out: [string, string][] = dishes.slice(0, 5).map((d, i) => [d, price[hash(`${n}${d}${i}`) % price.length]]);
  for (let i = 0; i < 4; i++) out.push(nth(EXTRAS, n * 4 + i, 'bill'));
  return out;
};
export const BILL_JOKES = [
  'Service is included. It was me.',
  'We don’t take cards. A card came in once. We were full.',
  'If you can’t pay, you can do the washing-up. If you can pay, you can also do the washing-up.',
  'Please check the bill carefully. I didn’t.',
  'Tips can be left on my nose.',
  'Prices may go up without warning if you laugh at them.',
];

// ---- Sir Dent, who would like a table
export interface Knock { pic: string; says: string; yes: string; no: string }
/** as himself, on ordinary days */
const PLAIN: Knock[] = [
  { pic: 'plain', says: '“I hear that there’s a dinner. I’m not asking. I’m just standing here, near the word dinner.”', yes: 'You said yes. I said no. I’ve got the key. He’s gone to tell his horse.', no: 'I told him. He said that he hadn’t wanted to come anyway, for forty minutes.' },
  { pic: 'plain', says: '“Can I come? I’ll sit under the table. I’ll be a dog. I’ve been practising.”', yes: 'That’s very kind of you. He’s not coming in. He did do the bark, and I’ll admit that it was good.', no: 'He barked once, sadly, and went home.' },
  { pic: 'plain', says: '“I’ve brought my own spoon.”', yes: 'You’re too good for this world. We’re full. He’s left the spoon, in case.', no: 'He’s asked me to give the spoon a tour. I’m considering it.' },
  { pic: 'plain', says: '“You won’t know that I’m there. I’m very quiet. Ask my armour.”', yes: 'I asked his armour. It fell down the stairs. We’re full.', no: 'I passed that on. He’s being quiet on the step. I can hear it from the kitchen.' },
  { pic: 'plain', says: '“What if I only come for the bread?”', yes: 'Nobody only comes for the bread. We’re full.', no: 'He nodded for a long time. Then he asked what sort of bread.' },
  { pic: 'plain', says: '“Would you ask your friend if there’s been a cancellation?”', yes: 'There’s been a cancellation. It was his. We’re full.', no: 'There hasn’t. There never has. He said that he’d ask again in an hour, and he has.' },
  { pic: 'plain', says: '“I’d stand. I love standing. Look at me.”', yes: 'He’s welcome to stand. He’s doing it outside. We’re full.', no: 'He’s still standing. I think that he’s making a point.' },
  { pic: 'plain', says: '“My mother says hello, and can I come?”', yes: 'I said hello to his mother. She’s lovely. HE’s not coming in.', no: 'His mother says that she understands. She sounded relieved.' },
  { pic: 'plain', says: '“I’ve written a review already. It’s five stars. I’d hate to have to change it.”', yes: 'We don’t give in to threats. We’re full. It’s a very nice review, though.', no: 'It’s four stars now. He cried while he did it.' },
  { pic: 'plain', says: '“Which of you two sits down more? I ask as a friend. I’d take the other seat.”', yes: 'Two chairs. Two people. I’ve explained it to him with chalk. We’re full.', no: 'He’s gone away to think of a third kind of chair.' },
  { pic: 'plain', says: '“I dreamed about your restaurant. In the dream I was in it.”', yes: 'In the dream, yes. We’re full there as well now. I’ve sorted it out.', no: 'He says that he’ll go back to sleep and try again.' },
  { pic: 'plain', says: '“I’ve stopped my war for tonight. For no reason. My evening’s wide open.”', yes: 'He stopped the war at lunchtime, for a nap. We’re full.', no: 'He’s started the war again. It’s only small. It’s mostly sighing.' },
];
/** in disguise, on the evening itself. They don't get better. */
const COSTUMES: Knock[] = [
  { pic: 'florist', says: '“Flowers for table one. I’ll need to come in and arrange them. It takes about three courses.”', yes: 'There’s a knife and fork in those flowers. We’re full. I kept the flowers.', no: 'He’s arranging them on the step. He’s rather good at it, which makes it worse.' },
  { pic: 'duke', says: '“I am the Duke of Somewhere Else. I’ve never met Sir Dent, but I hear that he’s marvellous.”', yes: 'His moustache fell in my hand. We’re full, Your Grace.', no: 'The Duke said that this wouldn’t be forgotten. He’d forgotten his hat within the minute.' },
  { pic: 'coat', says: '“We are two small children, and we have lost our menu.”', yes: 'It’s normally two children who pretend to be one man. We’re full, both of you.', no: 'The top child asked the bottom child what they should do now. Same voice.' },
  { pic: 'chair', says: 'A new chair has been delivered. Nobody ordered it. It’s breathing.', yes: 'You’d let ANYBODY sit with you. I’ve sent it back. It walked.', no: 'I’ve put it in the hall. Every time I look, it’s nearer to the kitchen.' },
  { pic: 'table', says: 'There’s a second table in the restaurant tonight. It says that it’s always been here.', yes: 'It asked if it could be laid. We’re full. We’re full of TABLE.', no: 'I’ve dusted it, to be polite. It said thank you.' },
  { pic: 'sign', says: 'There’s a knight at the door, with a sign that says that he isn’t Sir Dent.', yes: 'I asked the sign. The sign broke under questioning. We’re full.', no: 'He’s turned it round. On the back it says “PLEASE”.' },
  { pic: 'shut', says: 'Sir Dent’s in the middle of the room with his hands over his eyes. He thinks that we can’t see him.', yes: 'I’ve led him out by the elbow. He thinks that he did it himself. We’re full.', no: 'I’ve put a coat on him. He’s holding very still. He thinks that it’s going well.' },
  { pic: 'both', says: '“Good evening. We are the two people who have a table here.” He’s got half a beard and half a lot of curls.', yes: 'You’d give away your own TABLE? We’re full. And he’d got your eyes the wrong way round.', no: 'He had an argument with himself about who’d forgotten the key. It was uncanny.' },
];
/** `day`: any number that goes up by one a day; `dinner`: how many dinners came before this one */
export const knock = (days: number, day: number, dinner: number): Knock => (days <= 0 ? COSTUMES[dinner % COSTUMES.length] : PLAIN[((day % PLAIN.length) + PLAIN.length) % PLAIN.length]);
export const KNOCKS = [...PLAIN, ...COSTUMES];

// ---- the year in numbers, every one of them made up
export interface Stat { big: string; small: string }
const STATS: Stat[] = [
  { big: '14,206', small: 'times that somebody opened the fridge, looked in, and closed it again, to see if it had changed' },
  { big: '3', small: 'arguments won by the person who was wrong' },
  { big: '61%', small: 'of all blankets, held by one person, from Tuesday' },
  { big: '9', small: 'spoons lost. One came back, and it won’t talk about it' },
  { big: '412', small: 'laughs at nothing. Nothing has asked for a share of the money' },
  { big: '1', small: 'perfect pancake. There are no witnesses' },
  { big: '27', small: 'songs sung wrong, on purpose' },
  { big: '0', small: 'times that Sir Dent got a table' },
  { big: '365', small: 'times that Sir Dent asked for a table. He took no days off' },
  { big: '88 km', small: 'walked between the sofa and the kitchen, to get “one more thing”' },
  { big: '6', small: 'naps that were only going to be ten minutes' },
  { big: '2,340', small: 'kisses that I looked away from, politely' },
  { big: '19', small: 'plants that were spoken to. One spoke back. We’ve moved it' },
  { big: '4.5 tonnes', small: 'of cheese, if you count how it felt' },
  { big: '33', small: 'secrets told to me. I’ve sold none of them' },
  { big: '7', small: 'socks that were married in March and separated by June' },
  { big: '100%', small: 'of the last biscuits, eaten by “nobody”' },
  { big: '11', small: 'plans for a picnic, and one picnic, on the floor' },
  { big: '52', small: 'Sundays. We only used fifty-one. I’ve kept one for you' },
  { big: '8 out of 10', small: 'geese agree. The other two won’t give their names' },
  { big: '16', small: 'times that he said “I know the way”. One of them was true' },
  { big: '15', small: 'meetings that he said were “nearly finished”. They’re still going. I can hear them' },
  { big: '5', small: 'dragons that came to the house. Four were the postman' },
  { big: '740', small: 'photos of the same cat. It isn’t our cat' },
  { big: '1.2 seconds', small: 'fastest ever “I’m not cold”, followed by his jumper' },
  { big: '23', small: 'words that you two made up. One of them’s in my dictionary now. I’m the dictionary' },
  { big: '2', small: 'bracelets still staring at each other. Nil-nil' },
  { big: '48', small: 'episodes watched “together”, by one of you, asleep' },
];
const CHARTS: { title: string; bars: [string, number][] }[] = [
  { title: 'Who started it', bars: [['Her', 50], ['Him', 50], ['The goose', 96]] },
  { title: 'What the soup thought of you', bars: [['Lovely couple', 90], ['Bit loud', 35], ['Needs salt', 60]] },
  { title: 'Where the evening went', bars: [['Cooking', 30], ['Eating', 22], ['Deciding what to watch', 98]] },
  { title: 'Things that were “nearly ready”', bars: [['The dinner', 40], ['Him', 55], ['Her', 100]] },
  { title: 'My mood, by room', bars: [['Kitchen', 95], ['Window', 60], ['Anywhere with a vacuum cleaner', 4]] },
  { title: 'Size of the love, compared', bars: [['A whale', 30], ['The moon', 48], ['You two', 100]] },
];
export const yearReport = (year: number): { stats: Stat[]; chart: (typeof CHARTS)[number]; end: string } => {
  const n = year - 2026;
  return {
    stats: Array.from({ length: 6 }, (_, i) => nth(STATS, n * 6 + i, 'stat')),
    chart: nth(CHARTS, n, 'chart'),
    end: nth(ENDS, n, 'end'),
  };
};
const ENDS = [
  'In conclusion: a good year. I’d like another one, please. Same table.',
  'To sum up: you were both here, and so was I. I’ve checked the numbers twice, and that’s all of them that I need.',
  'My recommendation for next year is the same two people. I’ve looked at the alternatives. There was a goose.',
  'That’s the report. If you find a mistake in it, frame it.',
  'Overall: up. I don’t know what was up. But it was up all year.',
];
