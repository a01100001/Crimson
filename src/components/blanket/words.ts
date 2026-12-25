// Everything the blanket says. The labels are in both languages; what Foküs
// says about it is his own, and he only speaks English.
import type { Lang } from '@/i18n';
import type { Yarn } from '@/lib/blanket';

const en = {
  open: 'The blanket',
  news: 'There’s a new row',
  title: 'The blanket',
  lead: 'He knits one row a day, in the colour of your mood. It takes a year. He’s got the time.',
  leadHim: 'He knits one row a day, in the colour of {her}’s mood. You see the moods that the calendar shows you.',
  leadColours: 'He knits one row a day, and {her} picks the colour. The colour is all you get. It’s still a very good blanket.',
  none: 'Nothing on the needles yet',
  noneSub: 'He casts on the day {her} moves in. Until then he’s winding wool, and it’s going everywhere.',
  close: 'Close up',
  whole: 'All of it',
  pattern: 'The pattern',
  back: 'The back',
  backLead: 'Every row has a back. He puts forty stitches a day there, in the same colour, and he won’t say what it’s going to be.',
  backLeadHim: 'Every row has a back. He puts forty stitches a day there, in the same colour. {her} doesn’t know what it’s going to be.',
  backLeadBare: 'He puts forty stitches a day on this one. {her} doesn’t know what it’s going to be.',
  stitches: '{n} of {all} stitches',
  backLabel: 'The back of the blanket. {n} stitches out of {all}.',
  backDone: 'The back of the blanket: a picture of the two of you, in {all} stitches.',
  noBack: 'The back isn’t in here. It takes 144 shades of wool, and a fox.',
  no: 'Blanket {n}',
  count: 'Row {n} of {all}',
  finished: 'Finished. {all} rows.',
  fabric: 'The blanket, close up. {n} rows, the newest at the top.',
  picture: 'The whole blanket. {n} rows out of {all}.',
  before: 'The day before',
  after: 'The day after',
  plain: 'no mood logged',
  fill: 'Give this day a colour',
  today: 'Log today',
  waiting: 'Today’s row is waiting for its colour',
  key: 'The colours',
  rows: { one: '1 row', many: '{n} rows' },
  yarns: { moss: 'Moss', gold: 'Gold', rose: 'Rose', crimson: 'Crimson', sea: 'Sea', rust: 'Rust', plum: 'Plum', fog: 'Fog', cream: 'Cream' } as Record<Yarn, string>,
  hint: 'Foküs is knitting this day in {yarn}.',
  hintNone: 'The first mood you tap is the colour of today’s row in your blanket.',
  print: 'Print it, or save it as a PDF',
  // the film
  film: 'The film of your year is ready',
  filmSub: 'He made it himself. It’s got you two in it.',
  filmPlay: 'Play the film',
  filmOf: 'The film of {year}',
  pause: 'Pause',
  go: 'Carry on',
  again: 'From the top',
  next: 'Next',
  prev: 'Back',
};
export type Words = typeof en;
const ar: Words = {
  open: 'البطّانية',
  news: 'فيه سطر جديد',
  title: 'البطّانية',
  lead: 'كل يوم يحيك سطر واحد بلون مزاجك. تبّي عام كامل. هو عنده الوقت.',
  leadHim: 'كل يوم يحيك سطر واحد بلون مزاج {her}. تشوف غير المزاج اللي يورّيهولك التقويم.',
  leadColours: 'كل يوم يحيك سطر واحد، و{her} تختار اللون. اللون بس هو اللي يوصلك. ومع هذا بطّانية باهية هلبا.', // ?
  none: 'مازال ما بداش',
  noneSub: 'يبدا نهار تجي {her}. لين هداكا الوقت قاعد يلفّ في الصوف، والصوف في كل مكان.',
  close: 'من قريب',
  whole: 'كلها',
  pattern: 'الباترون',
  back: 'من ورا',
  backLead: 'كل سطر عنده وجه ثاني. كل يوم يدير فيه أربعين غرزة بنفس اللون، وما يبّيش يقول شنو حتطلع.',
  backLeadHim: 'كل سطر عنده وجه ثاني. كل يوم يدير فيه أربعين غرزة بنفس اللون. {her} ما تعرفش شنو حتطلع.',
  backLeadBare: 'كل يوم يدير فيه أربعين غرزة. {her} ما تعرفش شنو حتطلع.',
  stitches: '{n} غرزة من {all}',
  backLabel: 'البطّانية من ورا. {n} غرزة من {all}.',
  backDone: 'البطّانية من ورا: صورتكم انتوا الزوز في {all} غرزة.',
  noBack: 'اللي من ورا مش موجود هني. يبّي 144 لون صوف، وثعلب.',
  no: 'البطّانية {n}',
  count: 'السطر {n} من {all}',
  finished: 'كملت. {all} سطر.',
  fabric: 'البطّانية من قريب. {n} سطر، والجديد فوق.',
  picture: 'البطّانية كلها. {n} سطر من {all}.',
  before: 'اليوم اللي قبله',
  after: 'اليوم اللي بعده',
  plain: 'من غير مزاج',
  fill: 'عطي لون لهاليوم',
  today: 'سجّلي اليوم',
  waiting: 'سطر اليوم يراجي في لونه',
  key: 'الألوان',
  rows: { one: 'سطر واحد', many: '{n} سطر' },
  yarns: { moss: 'أخضر', gold: 'ذهبي', rose: 'وردي', crimson: 'أحمر غامق', sea: 'أزرق', rust: 'طوبي', plum: 'بنفسجي', fog: 'رمادي', cream: 'كريمي' },
  hint: 'فوكس يحيك في هاليوم بالـ{yarn}.',
  hintNone: 'أول مزاج تضغطي عليه هو لون سطر اليوم في بطّانيتك.',
  print: 'اطبعيه، ولا خزّنيه PDF',
  film: 'فيلم عامكم واتي',
  filmSub: 'دارّه بروحه. وانتوا الزوز فيه.',
  filmPlay: 'شغّلي الفيلم',
  filmOf: 'فيلم {year}',
  pause: 'وقّف',
  go: 'كمّل',
  again: 'من الأول',
  next: 'اللي بعده',
  prev: 'اللي قبله',
};
export const WORDS: Record<Lang, Words> = { en, ar };

/** what he says about a row; a hard day gets the soft ones */
export const ON_ROW: Record<Yarn, string[]> = {
  moss: ['Calm. I used the good needles. I didn’t want to wake it.', 'A calm day. I’ve knitted it slowly, out of respect.', 'Green. Nothing happened, and it was magnificent.', 'This one knitted itself. I just stood near it.'],
  gold: ['Gold. You were in a good mood. I’ve put it in writing. In wool.', 'This one’s so bright that I knitted it with one eye shut.', 'A gold row. I’d like to thank whoever’s responsible. It was probably you.', 'Gold again. The other rows have started to talk.'],
  rose: ['Rose. Somebody was soft today. I won’t say who. It’s your blanket.', 'A pink row. It kept trying to hold my paw.', 'I knitted this one next to a picture of {him}. It’s come out slightly crooked. So did he.', 'Pink. I had to stop twice. I’d got something in my eye. It was wool.'],
  crimson: ['Crimson. I knitted it facing the wall.', 'This row was warm before I’d finished it.', 'I’ve asked no questions. I’ve used the red.', 'Red. I’ve put a cloth over it, for when we’ve got guests.'],
  sea: ['Blue. The tender ones are the softest. I’ve checked with my cheek.', 'A blue row. It’s holding up the one above it. That’s what they do.', 'I did this one with both paws. Carefully.', 'I’ve sat with this one a bit longer. It didn’t mind, and nor did I.'],
  rust: ['Rust. I’ve bent a needle. Worth it.', 'This row swore at me while I was knitting it. I swore back. We’re fine now.', 'Angry rows are very strong. You could tow a fucking car with this one.', 'I didn’t say a word. I just knitted. Quickly. By the door.'],
  plum: ['Plum. That wool came in a knot. I sat with it until it wasn’t one.', 'A heavy day weighs exactly as much as a light one. I’ve put them both on the scales.', 'You got to the end of that one. Look. It’s only this high.', 'It was a lot. It’s one row now. I’ve got hold of it.'],
  fog: ['Grey. I lost count four times. It felt right.', 'Fog. I knitted it while I looked out of the window. So did you, I think.', 'What was I doing? Yes. Grey.', 'A foggy row. I found the end of it by feel.'],
  cream: ['No mood that day, so it’s cream. The cream ones make all the others look good.', 'Cream. A day doesn’t have to tell me anything.', 'I left this one plain. It’s having a rest. Nobody’s to wake it.', 'Cream. Every good blanket needs somewhere to sit down.'],
};
export const WAITING = ['Today hasn’t told me its colour yet. There’s no hurry. I’m counting my needles. There are two.', 'I’ve got today’s wool out. All of it. I’m sitting on it.', 'Whatever today turns out to be, I’ve got it in stock.', 'If today would rather be cream, that’s fine as well. It’s a lovely cream.'];
/** by the number of rows */
export const MILESTONES: Record<number, string> = {
  1: 'One row. That’s how all the big ones start. So do the abandoned ones, but this isn’t one of those.',
  7: 'A week. As it stands, it’s a very good headband.',
  30: 'Thirty rows. It’s a scarf now, for somebody with no ambition.',
  100: 'A hundred. It doesn’t fit on the chair any more. The chair’s written to me.',
  183: 'Halfway. I used to have a floor.',
  300: 'Three hundred. A bear asked if it was for sale. I told him to fuck off. Nicely. He’s a bear.',
};
export const DONE = 'That’s it. Bound off. A whole year, and you’re in every row of it. I’ve sewn the end in with my teeth.';
export const FOR_HIM = ['It’s hers. You can look. Don’t lean on it.', 'She does the colours, and I do what I’m told. You know how that is.', 'You’re in here somewhere. I’d start with the pink ones.', 'If you’re wondering what to say about it: “It’s beautiful.” Then stop talking.'];

/** What he says about the back: how far he is, and who's asking. [up to this part of the year, his lines] */
export const ON_BACK: [number, string[]][] = [
  [0.3, ['I can’t tell you what it is. I can tell you what it isn’t. It isn’t a potato.', 'It’s going to be something. That’s all you’re getting, and it’s already too much.', 'Take a step back. And another. That’s the kitchen. Too far.', 'I’m doing this one from memory. Not from a photograph. Forget that I said photograph.']],
  [0.55, ['You think you know what it is. Interesting. I’m not going to blink.', 'A mouse asked me what it was. I told him to fuck off. Now he knows that it’s something.', 'It’s further along than it looks. So am I.', 'I turn it over when we’ve got guests. They think I’m shy.']],
  [1, ['There are faces in it now. I was going to deny it, but they’re looking at me.', 'I did a nose today. Most of one. Noses are a fucking nightmare.', 'They look happy. I’d like it known that I didn’t make that up. It was in the photograph.', 'Yes. It’s you two. I kept that in for months. I told one snail.']],
];
export const ON_BACK_HIM: [number, string[]][] = [
  [0.55, ['You know what it is, and {her} doesn’t. Do something about your face.', 'If she asks, it’s a map of Belgium.', 'She does the colours. You did the photograph. I did all the bloody work.', 'Don’t point at it. That’s how people find out.']],
  [1, ['Your beard’s taken me a fortnight. I hope you’re very happy together.', 'That’s you, that is. I’ve been kind.', 'She’s started to suspect. I blame your half. It’s got your expression on it.', 'If you want to look thoughtful in front of it, now’s the time. The light’s good.']],
];
export const BACK_DONE = 'It’s you two. Forty stitches for every day, and the awful ones are in there as well. Stand back, and you can’t tell which ones they were.';
export const BACK_DONE_HIM = 'That’s the pair of you. She did the colours, and you stood still for a photograph. You did it very well.';
export const BACK_DONE_BARE = 'That’s the pair of you. You stood still for a photograph, and you did it very well.';
