// A hundred levels, ten to a room. Shapes and patterns are put together here;
// how many moves (or seconds) each level gives comes from tuned.json, which
// scripts/game/tune.mjs writes after thousands of simulated rounds.
import type { GoalKey, Goals, Level } from './engine';
import tuned from './tuned.json';

export type RoomId = 'bridge' | 'cellar' | 'kitchen' | 'hall' | 'armoury' | 'library' | 'yarn' | 'bath' | 'mage' | 'vault';
export const ROOMS: RoomId[] = ['bridge', 'cellar', 'kitchen', 'hall', 'armoury', 'library', 'yarn', 'bath', 'mage', 'vault'];
export const LAST = 100;

/** Shapes of the board. # is a hole. */
const SHAPES = {
  small: ['.......', '.......', '.......', '.......', '.......', '.......', '.......'],
  full: ['.......', '.......', '.......', '.......', '.......', '.......', '.......', '.......'],
  round: ['##...##', '#.....#', '.......', '.......', '.......', '.......', '#.....#', '##...##'],
  soft: ['#.....#', '.......', '.......', '.......', '.......', '.......', '.......', '#.....#'],
  heart: ['#..#..#', '.......', '.......', '.......', '.......', '#.....#', '##...##', '###.###'],
  hourglass: ['.......', '.......', '#.....#', '##...##', '##...##', '#.....#', '.......', '.......'],
  ring: ['.......', '.......', '.......', '..###..', '..###..', '.......', '.......', '.......'],
  gate: ['.......', '.......', '.......', '.......', '.......', '..###..', '..###..', '..###..'],
  pillars: ['.......', '.......', '.#...#.', '.#...#.', '.......', '.#...#.', '.#...#.', '.......'],
  fox: ['.#...#.', '..#.#..', '.......', '.......', '.......', '.......', '#.....#', '##...##'],
  shield: ['.......', '.......', '.......', '.......', '.......', '#.....#', '##...##', '###.###'],
  steps: ['....###', '....###', '.....##', '......#', '.......', '.......', '.......', '.......'],
  spets: ['###....', '###....', '##.....', '#......', '.......', '.......', '.......', '.......'],
  crown: ['.##.##.', '.......', '.......', '.......', '.......', '.......', '.......', '#.....#'],
  keyhole: ['.......', '.......', '...#...', '..###..', '...#...', '...#...', '.......', '.......'],
  cups: ['.......', '.......', '...#...', '...#...', '...#...', '...#...', '...#...', '.......'],
  plus: ['##...##', '##...##', '.......', '.......', '.......', '.......', '##...##', '##...##'],
  bat: ['..###..', '.......', '.......', '.......', '#.....#', '#.....#', '##...##', '##...##'],
  bottle: ['##...##', '##...##', '##...##', '.......', '.......', '.......', '.......', '.......'],
  eyes: ['.......', '.......', '.##.##.', '.......', '.......', '.......', '.#####.', '.......'],
  tower: ['#.#.#.#', '#.....#', '#.....#', '#.....#', '.......', '.......', '.......', '.......'],
  zig: ['.....##', '.....##', '.......', '.......', '.......', '.......', '##.....', '##.....'],
  wide: ['........', '........', '........', '........', '........', '........', '........', '........'],
  wideRound: ['##....##', '#......#', '........', '........', '........', '........', '#......#', '##....##'],
  wideEyes: ['........', '........', '..#..#..', '..#..#..', '........', '........', '#......#', '##....##'],
} satisfies Record<string, string[]>;
type Shape = keyof typeof SHAPES;

type Where = (x: number, y: number, w: number, h: number) => boolean;
const at = {
  rows: (...r: number[]): Where => (_x, y) => r.includes(y),
  up: (n: number): Where => (_x, y, _w, h) => y >= h - n, // the lowest n rows
  cols: (...c: number[]): Where => (x) => c.includes(x),
  sides: (x: number, _y: number, w: number) => x === 0 || x === w - 1,
  edge: (x: number, y: number, w: number, h: number) => x === 0 || y === 0 || x === w - 1 || y === h - 1,
  mid: (r: number): Where => (x, y, w, h) => Math.abs(x - (w - 1) / 2) <= r && Math.abs(y - (h - 1) / 2) <= r,
  chess: (x: number, y: number) => (x + y) % 2 === 0,
  chess2: (x: number, y: number) => (x + y) % 2 === 1,
  dots: (x: number, y: number) => x % 2 === 1 && y % 2 === 1,
  cross: (x: number, y: number, w: number, h: number) => Math.abs(x - (w - 1) / 2) < 1 || Math.abs(y - (h - 1) / 2) < 1,
  ex: (x: number, y: number, w: number, h: number) => x === y || x === h - 1 - y || (w === 8 && x === w - 1 - y),
  corners: (x: number, y: number, w: number, h: number) => (x < 2 || x > w - 3) && (y < 2 || y > h - 3),
  cells: (...c: string[]): Where => (x, y) => c.includes(`${x}${y}`),
};
const both = (a: Where, b: Where): Where => (x, y, w, h) => a(x, y, w, h) && b(x, y, w, h);
const not = (a: Where): Where => (x, y, w, h) => !a(x, y, w, h);
const any: Where = () => true;

interface Put { web?: Where; web2?: Where; lock?: Where; crate?: Where; crate2?: Where; ink?: Where; relic?: Where }
interface Plan { name: string; shape: Shape; tiles: string; want: string; put: Put; rush: boolean }

/** `want`: "3:20 5:18 web crate ink relic:2" */
const plan = (name: string, shape: Shape, tiles: string, want: string, put: Put = {}, rush = false): Plan => ({ name, shape, tiles, want, put, rush });
const R = true;

const PLANS: Plan[] = [
  // ---- 1-10 the drawbridge: swapping, and what four or five in a row make
  plan('Knock first', 'small', '1234', '1:15'),
  plan('Nobody is home', 'small', '1235', '2:16 3:16'),
  plan('Somebody is home', 'full', '1246', '1:18 6:18'),
  plan('A small bribe', 'soft', '2345', '2:22 4:18'),
  plan('The moat is mostly tears', 'round', '1345', '5:28'),
  plan('Ring the bell, then run', 'full', '1236', '1:34 3:34', {}, R),
  plan('Wipe your paws', 'gate', '1456', '4:20 6:20'),
  plan('The guard blinked', 'crown', '12345', '1:16 5:16'),
  plan('Both guards blinked', 'eyes', '1236', '2:20 3:20 6:16'),
  plan('The door was open the whole time', 'gate', '12345', '1:18 2:18 3:18'),
  // ---- 11-20 the cellar: cobwebs
  plan('Mind your head', 'full', '1246', 'web', { web: at.mid(1.5) }),
  plan('Spiders with a mortgage', 'soft', '2456', 'web', { web: at.corners }),
  plan('It smells of history', 'round', '1345', 'web 5:18', { web: at.cross }),
  plan('The good bottle', 'bottle', '1234', 'web', { web: at.up(3) }),
  plan('The other good bottle', 'bottle', '12456', 'web 4:16', { web: at.rows(0, 1, 2, 7) }),
  plan('Do not count the coffins', 'pillars', '1236', 'web', { web: at.cells('00', '60', '01', '61', '06', '66', '07', '67', '04', '64') }),
  plan('Thirteen coffins', 'full', '1346', '6:44 1:36', {}, R),
  plan('One of them sneezed', 'cups', '1235', 'web', { web: at.rows(1, 4) }),
  plan('Bless you', 'heart', '1245', 'web', { web: any }),
  plan('Up the stairs, quickly', 'steps', '13456', 'web 3:18', { web2: at.cells('00', '10', '01', '11'), web: at.up(2) }),
  // ---- 21-30 the kitchen: crates
  plan('The soup is watching', 'full', '1235', 'crate', { crate: at.rows(5) }),
  plan('Knives, alphabetically', 'soft', '1346', 'crate 6:18', { crate: at.cols(1, 5) }),
  plan('A pie with a secret', 'round', '2345', 'crate', { crate2: at.mid(1) }),
  plan('The secret was a thumb', 'full', '1246', '1:42 4:42', {}, R),
  plan('The cook has noticed', 'gate', '1256', 'crate 5:16', { crate: at.up(2) }),
  plan('The cook has a ladle', 'plus', '1234', 'crate web', { crate: at.cells('03', '13', '53', '63'), web: at.cells('04', '14', '54', '64', '05', '65') }),
  plan('Never fight a ladle', 'hourglass', '1456', 'crate', { crate2: at.rows(3, 4) }),
  plan('Salt over the shoulder', 'zig', '12346', 'crate 6:20', { crate: at.cells('02', '12', '22', '45', '55', '65') }),
  plan('The goose is innocent', 'ring', '1235', 'crate web', { crate: at.rows(2), web: at.up(2) }),
  plan('The goose was not innocent', 'full', '1235', 'crate 1:18', { crate: both(at.chess, at.rows(2, 3, 4, 5, 6)), crate2: at.cells('33', '34') }),
  // ---- 31-40 the great hall: his things have to come down
  plan('The King’s chair squeaks', 'full', '1246', 'relic:1', { relic: at.cells('30') }),
  plan('Portrait of a man chewing', 'crown', '1345', 'relic:2', { relic: at.cells('01', '61') }),
  plan('My left sock', 'soft', '2356', 'relic:2 5:18', { relic: at.cells('21') }),
  plan('My other left sock', 'full', '1234', 'relic:2', { relic: at.cells('10', '50'), crate: at.rows(6) }),
  plan('The chandelier incident', 'wide', '12456', '2:30 5:30', {}, R),
  plan('There was no incident', 'wideRound', '12346', 'web 2:18', { web: both(at.chess, at.mid(2.5)) }),
  plan('Dance with a suit of armour', 'cups', '1356', 'relic:2', { relic: at.cells('10', '50'), web: at.up(1) }),
  plan('It led', 'keyhole', '1235', 'relic:2 crate', { relic: at.cells('20', '40'), crate: at.cells('05', '15', '55', '65') }),
  plan('Somebody clapped', 'pillars', '1246', 'relic:3', { relic: at.cells('20', '40') }),
  plan('Who clapped?', 'shield', '13456', 'relic:2 web', { relic: at.cells('10', '50'), web: at.edge }),
  // ---- 41-50 the armoury: chains
  plan('Sir Dent irons his shield', 'shield', '1235', '1:18 5:18', { lock: at.rows(4) }),
  plan('Forty-one helmets', 'full', '2346', 'web', { web: at.mid(1), lock: at.mid(1) }),
  plan('One head', 'round', '1456', 'relic:1 4:16', { relic: at.cells('30'), lock: at.rows(3) }),
  plan('The axe has a name', 'full', '1236', '3:44 6:44', { lock: at.corners }, R),
  plan('Hello, Barbara', 'hourglass', '12345', 'web', { web: at.mid(1.5), lock: at.rows(2, 5) }),
  plan('Everything is chained down', 'full', '1246', '2:22 1:22', { lock: both(at.chess2, at.rows(2, 3, 4, 5)) }),
  plan('Even the chains', 'gate', '1346', 'web', { web: at.up(3), lock: at.cells('05', '15', '55', '65') }),
  plan('A sword for shy people', 'zig', '1235', 'relic:2', { relic: at.cells('10', '30'), lock: at.cells('26', '36', '46', '56', '66') }),
  plan('Dent left a note', 'wide', '12346', 'web crate', { web: at.mid(1), crate: both(at.mid(2), not(at.mid(1))) }),
  plan('The note says please don’t', 'eyes', '1246', 'web 6:18', { web: at.rows(3, 4, 5), lock: at.rows(4) }),
  // ---- 51-60 the library: ink that spreads
  plan('Shhh', 'full', '1345', 'ink', { ink: at.cells('37', '27', '47', '36') }),
  plan('Overdue since the plague', 'soft', '1246', 'ink 1:16', { ink: at.cells('06', '66') }),
  plan('The ink has opinions', 'round', '2356', 'ink', { ink: at.cells('23', '43', '34', '25', '45', '15', '55', '36') }),
  plan('It is spreading rumours', 'full', '1235', '2:42 5:42', { ink: at.cells('07', '67') }, R),
  plan('A book about doors', 'gate', '1346', 'ink web', { ink: at.cells('05', '65'), web: at.cells('04', '14', '24', '34', '44', '54', '64') }),
  plan('A door about books', 'cups', '1246', 'relic:2', { relic: at.cells('10', '50'), ink: at.cells('27', '47') }),
  plan('Chapter six bites', 'wideEyes', '12345', 'ink 3:18', { ink: at.cells('24', '54', '35', '45') }),
  plan('Do not read it aloud', 'pillars', '1356', 'ink crate', { ink: at.cells('34'), crate: at.cells('04', '14', '54', '64') }),
  plan('You read it aloud', 'full', '1246', 'ink', { ink: at.up(2) }),
  plan('The librarian was a ghost', 'keyhole', '1236', 'ink web', { ink: at.cells('17', '57'), web: at.rows(1, 6) }),
  // ---- 61-70 the yarn room: webs under chains
  plan('Knit one', 'soft', '2345', '5:30', { lock: at.dots }),
  plan('Purl two', 'full', '1356', 'web 5:18', { web: at.dots, lock: at.dots }),
  plan('Stab three', 'round', '1245', '1:34 2:34 5:34', {}, R),
  plan('The queen knits alone', 'crown', '12456', 'web', { web: at.ex }),
  plan('A scarf with no end', 'zig', '1346', 'web', { web: any }),
  plan('A cardigan for the moat monster', 'wide', '12356', 'relic:2 5:16', { relic: at.cells('20', '50'), lock: at.rows(5) }),
  plan('Nobody drops a stitch here', 'hourglass', '1245', 'web crate', { web2: at.mid(1.5), crate: at.cells('06', '66', '07', '67') }),
  plan('Somebody dropped a stitch', 'full', '1235', 'relic:2 crate', { relic: at.cells('00', '60'), crate: at.rows(3), crate2: at.cells('33') }),
  plan('The funeral was lovely', 'heart', '13456', 'web', { web: any, lock: at.cells('31', '22', '42', '33') }),
  plan('It had sleeves', 'plus', '1256', 'web crate', { web2: at.cells('02', '12', '52', '62', '05', '15', '55', '65'), crate2: at.cells('33', '34') }),
  // ---- 71-80 the bathhouse: a bit of everything, wet
  plan('The towels are monogrammed', 'full', '12345', '2:20 4:20', { crate: at.cells('03', '63', '04', '64') }),
  plan('So are the rats', 'eyes', '1246', 'ink 4:16', { ink: at.cells('23', '43') }),
  plan('A very long bath', 'wide', '12356', 'web', { web: at.rows(5, 6), crate: at.cells('14', '34', '44', '64') }),
  plan('The King sings in here', 'bottle', '1345', '3:32 5:32', { lock: at.rows(3) }, R),
  plan('The King is still in here', 'round', '12456', 'relic:2 web', { relic: at.cells('30'), web: at.mid(1.5) }),
  plan('Look at the ceiling', 'spets', '1236', 'crate web', { crate2: at.cells('30', '40', '50', '60'), web: at.up(1) }),
  plan('Soap is a weapon', 'pillars', '12345', '1:18 5:18 4:14', { lock: at.rows(1, 7) }),
  plan('Steam hides many things', 'full', '1356', 'web', { web: at.chess, crate: at.cells('11', '51', '16', '56') }),
  plan('Not that, unfortunately', 'cups', '1246', 'ink relic:2', { ink: at.cells('07', '67'), relic: at.cells('10', '50') }),
  plan('Leave the duck', 'wideRound', '12345', 'relic:3 web', { relic: at.cells('30', '40'), web: at.cross }),
  // ---- 81-90 the mage's tower: the hard way up
  plan('Three hundred steps', 'steps', '12456', 'web 2:18', { web: at.cols(0, 1, 2) }),
  plan('The mage is out', 'tower', '1235', 'crate relic:1', { relic: at.cells('30'), crate: at.rows(4) }),
  plan('The mage is in, but as a lamp', 'keyhole', '1346', 'web', { web2: at.cells('23', '14', '24', '44', '54', '34'), web: at.rows(6) }),
  plan('A potion for patience', 'bottle', '1246', '1:34 6:34', { crate: at.rows(4) }, R),
  plan('It takes a while', 'bottle', '12356', 'ink crate', { ink: at.cells('07', '67'), crate2: at.rows(3) }),
  plan('Do not drink the blue one', 'full', '1235', '5:34', { ink: at.cells('37') }),
  plan('The blue one drank you', 'wideEyes', '12456', 'web ink', { ink: at.cells('35', '45'), web: at.rows(0, 7, 6) }),
  plan('Stars, second-hand', 'ring', '12346', 'crate 2:20', { crate: at.ex, crate2: at.cells('22', '42', '25', '45') }),
  plan('He knew you were coming', 'shield', '1356', 'relic:3', { relic: at.cells('10', '50'), lock: at.rows(3), crate: at.cells('24', '34', '44') }),
  plan('He left the window open', 'bat', '12345', 'web crate', { web: at.rows(1, 2, 3), crate2: at.cells('34', '35', '24', '44') }),
  // ---- 91-100 the treasury
  plan('So this is where the taxes went', 'full', '12456', '2:30 6:22', { crate: at.up(1) }),
  plan('Gold is heavy', 'pillars', '1246', 'relic:3 2:18', { relic: at.cells('20', '40'), crate: at.cells('27', '37', '47') }),
  plan('Morals are light', 'wide', '12356', 'web', { web2: at.mid(1), web: at.corners }),
  plan('The dragon is a rumour', 'fox', '1345', '1:36 3:36 5:30', {}, R),
  plan('The rumour is breathing', 'crown', '12346', 'ink web', { ink: at.cells('36', '26', '46'), web: at.rows(3, 4) }),
  plan('Tiptoe', 'zig', '1256', 'crate web', { crate2: at.cells('33', '43', '24', '34'), web: at.sides, lock: at.sides }),
  plan('Not like that', 'eyes', '1235', 'relic:2 crate', { relic: at.cells('00', '60'), crate: at.rows(4) }),
  plan('The King has woken up', 'keyhole', '1246', 'ink crate 4:14', { ink: at.cells('07', '67'), crate: at.cells('02', '12', '52', '62') }),
  plan('He wants to know about the goose', 'tower', '12356', 'web relic:2', { web: at.up(3), relic: at.cells('10', '50'), lock: at.rows(4) }),
  plan('The chest', 'heart', '12345', 'web crate', { web2: at.cells('32', '33', '34', '23', '43'), web: any, crate2: at.cells('12', '52', '24', '44') }),
];

function build(p: Plan, n: number): Level {
  const s = SHAPES[p.shape];
  const h = s.length, w = s[0].length;
  const goals: Goals = {};
  const count = { web: 0, crate: 0, ink: 0 };
  const hit = (f: Where | undefined, x: number, y: number) => !!f?.(x, y, w, h);
  const map = s.map((row, y) => [...row].map((c, x) => {
    if (c === '#') return c;
    if (hit(p.put.relic, x, y)) return 'r';
    if (hit(p.put.ink, x, y)) { count.ink++; return 'i'; }
    if (hit(p.put.crate2, x, y)) { count.crate++; return 'C'; }
    if (hit(p.put.crate, x, y)) { count.crate++; return 'c'; }
    const web2 = hit(p.put.web2, x, y), web = web2 || hit(p.put.web, x, y), lock = hit(p.put.lock, x, y);
    if (web) count.web++;
    return lock ? (web ? 'L' : 'l') : web2 ? 'W' : web ? 'w' : '.';
  }).join(''));
  for (const g of p.want.split(' ')) {
    const [k, v] = g.split(':');
    if (k === 'web' || k === 'crate' || k === 'ink') goals[k] = count[k];
    else if (k === 'relic') goals.relic = Number(v);
    else goals[`c${k}` as GoalKey] = Number(v);
  }
  const t = (tuned as number[])[n - 1];
  return { n, map, tiles: [...p.tiles].map(Number), goals, ...(p.rush ? { seconds: t || 45 } : { moves: t || 14 }) };
}

export const LEVELS: Level[] = PLANS.map((p, i) => build(p, i + 1));
/** Foküs names them, so they stay in English like everything he says. */
export const NAMES: string[] = PLANS.map((p) => p.name);
export const roomOf = (n: number): RoomId => ROOMS[Math.floor((n - 1) / 10)];

/** What is new in this level and needs a word of explanation. */
export type Tip = 'swap' | 'lance' | 'bat' | 'keg' | 'sun' | 'rush' | 'web' | 'crate' | 'relic' | 'lock' | 'ink' | 'combine';
export const TIPS: Partial<Record<number, Tip>> = { 1: 'swap', 2: 'lance', 3: 'bat', 4: 'keg', 5: 'sun', 6: 'rush', 8: 'combine', 11: 'web', 21: 'crate', 31: 'relic', 41: 'lock', 51: 'ink' };

/** Stars for what was left over: a win is one, and the rest is showing off. */
export function starsFor(level: Level, left: number): 1 | 2 | 3 {
  const part = left / (level.moves ?? level.seconds ?? 1);
  return part >= 0.35 ? 3 : part >= 0.15 ? 2 : 1;
}
