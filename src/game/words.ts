// What the castle game says. Buttons and rules in both languages; whatever
// Foküs says himself stays in English, as everywhere else in the app.
import type { RoomId, Tip } from './levels';
import type { Shout } from './board';

export interface Words {
  title: string; sub: string; back: string; map: string; sound: string; stars: string; level: string; of: string;
  moves: string; seconds: string; play: string; again: string; next: string; go: string; locked: string; done: string; goals: string; left: string; board: string;
  won: string; wonLast: string; lostMoves: string; lostTime: string; short: string; fresh: string; pause: string; resume: string;
  rooms: Record<RoomId, string>;
  things: Record<string, string>;
  tips: Record<Tip, string>;
  tipNew: string;
  chest: string; chestTap: [string, string, string]; chestIn: string; chestEmpty: string; chestLedger: string; chestAgain: string; chestHis: string;
  pack: string; packed: string; packTitle: string; packSub: string; packPh: string; packSave: string; packLate: string; pillText: string; pillGo: string;
}

export const WORDS: Record<'en' | 'ar', Words> = {
  en: {
    title: 'The castle next door', sub: 'A hundred small burglaries', back: 'Back', map: 'Map', sound: 'Sound', stars: 'stars', level: 'Level', of: 'of',
    moves: 'moves', seconds: 'seconds', play: 'Break in', again: 'Again', next: 'Next', go: 'Go', locked: 'Locked', done: 'Done', goals: 'To steal', left: 'left', board: 'The board. Arrow keys move, Enter picks up.',
    won: 'Got away with it', wonLast: 'That was the last room', lostMoves: 'Out of moves', lostTime: 'Out of time', short: 'Still missing', fresh: 'A new room is open', pause: 'Pause', resume: 'Carry on',
    rooms: { bridge: 'The drawbridge', cellar: 'The cellar', kitchen: 'The kitchen', hall: 'The great hall', armoury: 'The armoury', library: 'The library', yarn: 'The yarn room', bath: 'The bathhouse', mage: 'The mage’s tower', vault: 'The treasury' },
    things: { c1: 'drops', c2: 'moons', c3: 'leaves', c4: 'potions', c5: 'yarn', c6: 'skulls', web: 'cobwebs', crate: 'crates', ink: 'ink', relic: 'his things' },
    tips: {
      swap: 'Swap two neighbours. Three of a kind in a line and they’re yours.',
      lance: 'Four in a line make a sword. Tap it and it clears the whole line.',
      bat: 'Four in a square make a bat. It flies wherever you need it most.',
      keg: 'A corner or a T makes a powder keg. Stand back.',
      sun: 'Five in a line make a sun. Swap it with something, and every one of that kind is gone.',
      rush: 'This one runs on a clock. It stops while things fall, so make them fall.',
      combine: 'Swap two special ones with each other. It’s worse than you think.',
      web: 'Cobwebs go when you match something on top of them.',
      crate: 'Crates break when you match right next to them.',
      relic: 'That belongs to Foküs. Clear what’s under it until it reaches the floor.',
      lock: 'A chained tile can’t move. Match it to break the chain.',
      ink: 'Ink spreads whenever you leave it alone for a move. Match next to it.',
    },
    tipNew: 'New',
    chest: 'The chest', chestTap: ['It’s locked. Tap it.', 'Tap it harder.', 'One more. With feeling.'], chestIn: 'It was yours all along', chestEmpty: 'A note: “Still wrapping it. Shout at me.”', chestLedger: 'It’s written down in Us. He can’t get out of it.', chestAgain: 'Look in the chest', chestHis: 'You packed this one yourself. Act surprised.',
    pack: 'Fill the chest behind level 100', packed: 'Change what’s in the chest', packTitle: 'What’s in the chest?', packSub: 'She finds it after level 100, and it goes straight into what you owe her. Promise something you’ll really do.', packPh: 'One weekend away. She picks where, I carry everything.', packSave: 'Lock it in', packLate: 'She has already opened it, so this one is settled.', pillText: 'Pill time. The castle can wait.', pillGo: 'To my pill',
  },
  ar: {
    title: 'القلعة اللي جنبنا', sub: 'مية سرقة صغيرة', back: 'رجوع', map: 'الخريطة', sound: 'الصوت', stars: 'نجوم', level: 'مرحلة', of: 'من',
    moves: 'حركات', seconds: 'ثواني', play: 'خشّي', again: 'مرة ثانية', next: 'اللي بعدها', go: 'يلا', locked: 'مسكّرة', done: 'تمّت', goals: 'المطلوب', left: 'باقي', board: 'اللوحة. الأسهم تحرّك، و Enter تختار.',
    won: 'طلعتي منها سالمة', wonLast: 'هادي كانت آخر دار', lostMoves: 'كمّلت الحركات', lostTime: 'كمّل الوقت', short: 'مازال ناقص', fresh: 'انفتحت دار جديدة', pause: 'وقّفي', resume: 'كمّلي',
    rooms: { bridge: 'الجسر', cellar: 'القبو', kitchen: 'الكوجينة', hall: 'القاعة الكبيرة', armoury: 'دار السلاح', library: 'المكتبة', yarn: 'دار الصوف', bath: 'الحمّام', mage: 'برج الساحر', vault: 'الخزنة' },
    things: { c1: 'قطرات', c2: 'أهلّة', c3: 'أوراق', c4: 'جرعات', c5: 'صوف', c6: 'جماجم', web: 'شبك عنكبوت', crate: 'صناديق', ink: 'حبر', relic: 'حاجاته' },
    tips: {
      swap: 'بدّلي زوز جنب بعضهم. ثلاثة زي بعض في صف ويولّوا ليك.',
      lance: 'أربعة في صف يعطوك سيف. المسيه وينضّف الصف كله.',
      bat: 'أربعة في مربّع يعطوك خفّاش. يطير للمكان اللي تحتاجيه.',
      keg: 'زاوية ولا حرف T يعطوك برميل بارود. ابعدي شوية.',
      sun: 'خمسة في صف يعطوك شمس. بدّليها مع حاجة، ويمشي كل اللي من نوعها.',
      rush: 'هادي بالوقت. الساعة توقف والحاجات تطيح، فخلّيهم يطيحوا.',
      combine: 'بدّلي زوز مميّزين مع بعض. أسوأ من اللي في بالك.',
      web: 'شبك العنكبوت يمشي كي تطابقي حاجة فوقه.',
      crate: 'الصناديق تتكسّر كي تطابقي حاجة جنبها.',
      relic: 'هادي متاع فوكس. نضّفي اللي تحتها لين توصل للأرض.',
      lock: 'المربوطة بالسلسلة ما تتحرّكش. طابقيها باش تنكسر.',
      ink: 'الحبر يزيد كل ما تخلّيه حركة. طابقي جنبه.',
    },
    tipNew: 'جديد',
    chest: 'الصندوق', chestTap: ['مسكّر. المسيه.', 'المسيه أقوى.', 'مرة ثانية، ومن قلبك.'], chestIn: 'كان متاعك من الأول', chestEmpty: 'ورقة: «مازلت نلفّ فيها. عيّطي عليّ.»', chestLedger: 'مكتوبة في «احنا». ما عنداش وين يهرب.', chestAgain: 'شوفي الصندوق', chestHis: 'هادا انت اللي عبّيته. اعمل روحك متفاجئ.',
    pack: 'عبّي الصندوق اللي بعد المرحلة 100', packed: 'بدّل اللي في الصندوق', packTitle: 'شن في الصندوق؟', packSub: 'تلقاه بعد المرحلة 100، ويتسجّل طول في اللي عليك ليها. اوعدها بحاجة تديرها بالحق.', packPh: 'ويكاند برّا. هي تختار وين، وأنا نشيل كل شي.', packSave: 'سكّر عليه', packLate: 'فتحته خلاص، فهادي محسومة.', pillText: 'وقت الحبة. القلعة تستنّى.', pillGo: 'لحبّتي',
  },
};

export const SHOUTS: Record<Shout, string[]> = {
  chain3: ['Rude.', 'Unnecessary.', 'Oh no. Anyway.', 'That was someone’s.'],
  chain4: ['Call a lawyer.', 'They had families.', 'Do that again.', 'I saw nothing.'],
  chain5: ['Is this legal?', 'I’m a bit scared of you.', 'History will be unkind.', 'We should run.'],
  big: ['Goodbye, wall.', 'Subtle.', 'The neighbours heard that.', 'Nobody liked that room.'],
  shuffle: ['Nothing fits. I kicked it.'],
};
/** one for each number of stars, then a pool for losing */
export const WON: Record<1 | 2 | 3, string[]> = {
  1: ['A win’s a win. I’ve lived off less.', 'Nobody asks a burglar about style.', 'Barely. My favourite kind.', 'We’re out. Don’t look back, it looked close.', 'One star. The other two were on fire.'],
  2: ['Clean. Slightly bloody, but clean.', 'You’ve done this before. I’m not asking.', 'I’d follow you into any pantry in Europe.', 'Good hands. Terrible morals.', 'They’ll blame the goose.'],
  3: ['That wasn’t a burglary, that was an inheritance.', 'I took notes. I can’t read them, I was shaking.', 'Three stars. The castle has asked us to stop.', 'Sir Dent has just handed in his helmet.', 'If you ever turn on me, tell me first.', 'I’ve seen armies do that worse.'],
};
export const LOST: string[] = [
  'We were robbed. Well. We weren’t.', 'I blame the skulls. They never help.', 'They’ve seen us. Act like furniture.', 'I’d have done the same. That’s not a compliment.', 'Nobody died. I checked, I was hoping.', 'Again. I left a paw in there.', 'It’s fine. The castle isn’t going anywhere, it’s a castle.', 'The board cheated. I’ll have a word. With a sword.', 'You blinked. It blinked. We’re all human. I’m not.', 'So close I could smell the regret.', 'Let’s say it was a rehearsal.', 'I’ve lost to that one too. In front of people.',
];
