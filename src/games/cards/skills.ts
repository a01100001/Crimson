// What a card can do, in words. What it really does is in engine.ts, under the
// same name. {n} is the number from NUM, so the words can't drift from the rules.
export const NUM = {
  cardigan: 3, cheeks: 2, drop: 1, solo: 5, brother: 2, doner: 5, himself: 3, osban: 5, listen: 2, bracelets: 4, habits: 3, tomorrow: 1, allofus: 1, eats: 3, hug: 4, spoonful: 5, constantly: 1, crumbs: 2, rain: 2, damp: 2, gas: 2, rentday: 1, chair: 2, cup: 1, otherhand: 3, countten: 2, anyminute: 10, newhead: 3, overtime: 1, decree: 1, scissors: 3, sulking: 5, myturn: 7, taxes: 1, warmhands: 3, twoseats: 4, rightthere: 2, bolts: 2, scare: 6, bickers: 4, oncemore: 3, asleep: 6, peeks: 2,
} as const;

export type SkillId = keyof typeof SKILLS;
interface Words { name: string; text: string }
/** en, then ar */
export const SKILLS = {
  peeks: [{ name: 'Just Airing the Room', text: 'Look at the {n} strongest cards in their hand. You didn’t see anything.' }, { name: 'نهوّي في الدار بس', text: 'شوفي أقوى ورقتين في يدهم. إنتِ ما شفتي شي.' }],
  bolts: [{ name: 'Sorry, Bye', text: 'Whenever somebody of 6 or more arrives, on either side, she’s in another row before they’ve landed. She gets +{n} from the fright, and she looks for somewhere dry.' }, { name: 'سامحوني، باي', text: 'كل ما يوصل حد قوته 6 أو أكثر، من أي جهة، تلقيها في صف ثاني قبل ما يحط رجليه. تاخذ +{n} من الخوف، وتدوّر على مكان ناشف.' }],
  bickers: [{ name: 'I’m Paying', text: 'If the one with the döner is anywhere on the table, even on the other side, they fight over the bill. They both get +{n}, and nobody pays.' }, { name: 'الحساب عليّ', text: 'لو بتاع الدونر على الطاولة، حتى في الجهة الأخرى، يتعاركوا على الحساب. ياخذوا +{n} الاثنين، وما حد يدفع.' }],
  shield: [{ name: 'Behind Me', text: 'Pick one of yours. While she’s on the table, their skills and the weather can’t touch it. If nobody’s there, she keeps the shield for herself.' }, { name: 'وراي', text: 'اختاري ورقة من أوراقك. طول ما هي على الطاولة، لا مهاراتهم ولا الطقس يمسّوها. لو ما فيه حد، تخلي الدرع ليها.' }],
  occupied: [{ name: 'Occupied', text: 'Pick a row of theirs. That’s where they are. On their next turn, the other side can’t put anybody in it, and nobody wants to say why.' }, { name: 'مشغول', text: 'اختاري صف من صفوفهم. هما غادي. في الدور الجاي، الجهة الثانية ما تقدرش تحط فيه حد، وما حد يبي يقول علاش.' }],
  oncemore: [{ name: 'Again', text: 'From 8 in the evening until 6, the last card that you played does its skill once more. If it can’t, it gets +{n}. In the daytime the star’s asleep, and it counts for 6. Everybody’s heavier when they’re asleep.' }, { name: 'مرة ثانية', text: 'من 8 في الليل لين 6، آخر ورقة لعبتيها تعاود مهارتها. لو ما تقدرش، تاخذ +{n}. وفي النهار النجمة راقدة، وتتحسب 6. الكل يثقل وهو راقد.' }],
  stubborn: [{ name: 'Stubborn', text: 'Nothing can change him. Not rain, not magic, not you.' }, { name: 'راسه يابس', text: 'ما فيه شي يغيّره. لا المطر، ولا السحر، ولا إنتِ.' }],
  cardigan: [{ name: 'Take a Cardigan', text: 'While she’s at the table, no weather can touch your side. Your weakest card gets a cardigan, and +{n}.' }, { name: 'البسي حاجة', text: 'طول ما هي على الطاولة، ما فيه طقس يمسّ جهتك. وأضعف ورقة عندك تلبس قولف وتاخذ +{n}.' }],
  offyougo: [{ name: 'Fuck Off', text: 'Says it to their strongest card, and it goes back to its owner’s hand. He’s rich, so you draw a card as well.' }, { name: 'Fuck Off', text: 'يقولها لأقوى ورقة عندهم، وترجع ليد مولاها. وهو غني، تسحبي ورقة حتى إنتِ.' }],
  knows: [{ name: 'Knows a Man', text: 'Makes one phone call. The weakest card in your hand goes back, and the strongest of the next four in the deck comes instead.' }, { name: 'يعرف واحد', text: 'مكالمة وحدة. أضعف ورقة في يدك ترجع، وتجي في بلاصتها أقوى وحدة من الأربعة الجايين.' }],
  cheeks: [{ name: 'Cheeks', text: 'Bounces off three of their cards, one after the other. Each of them loses {n}, and can’t stop smiling.' }, { name: 'الخدود', text: 'تنطّ على ثلاثة من أوراقهم، وحدة ورا الثانية. كل وحدة تخسر {n}، وما تقدرش توقف ضحك.' }],
  drop: [{ name: 'Drops the Beat', text: 'Nobody knows what he’ll play. All of theirs −{n}, all of your others +{n}, he gets +5, or you draw a card.' }, { name: 'ينزّل البيت', text: 'ما حد يعرف شن بيلعب. كل أوراقهم −{n}، ولا كل أوراقك الثانية +{n}، ولا هو ياخذ +5، ولا تسحبي ورقة.' }],
  doner: [{ name: 'Half a Döner', text: 'While he’s at the table, his son-in-law gets +{n}: that’s the one with the shopping, and the one in the cape. If neither’s there, he eats it himself, for +3.' }, { name: 'نص دونر', text: 'طول ما هو على الطاولة، نسيبه ياخذ +{n}: هذاك بتاع الأكياس، وهذاك بتاع العباية. لو ما فيش حد منهم، ياكلها بروحه وياخذ +3.' }],
  osban: [{ name: 'Osban', text: 'Cooks an osban. It’s so good that it gets up and joins your side, as a card of {n}.' }, { name: 'عصبان', text: 'تطبخ عصبانة. من بنّتها توقف على رجليها وتقعد في جهتك، بقوة {n}.' }],
  brother: [{ name: 'Rings His Brother', text: 'If the one with the shopping or the one in the cape is still in the deck, he comes to your hand. If he doesn’t answer, +{n}. He’ll do it himself.' }, { name: 'يكلّم خوه', text: 'لو بتاع الأكياس ولا بتاع العباية مازال في الورق، يجي ليدك. لو ما ردّش، +{n}. يديرها بروحه.' }],
  listen: [{ name: 'Listen Here', text: 'Has a word with their strongest card. It loses {n}, and its skill.' }, { name: 'اسمع هنا', text: 'يهدرز مع أقوى ورقة عندهم. تخسر {n}، وتخسر مهارتها.' }],
  bracelets: [{ name: 'The Other Bracelet', text: 'If the one with the other bracelet is anywhere on the table, even on the other side, they both get +{n}.' }, { name: 'الأسورة الثانية', text: 'لو صاحب الأسورة الثانية على الطاولة، حتى في الجهة الأخرى، ياخذوا +{n} الاثنين.' }],
  guest: [{ name: 'Invites Himself', text: 'Sits down on the other side, and counts for them. You draw 2 cards.' }, { name: 'عزم روحه', text: 'يقعد في الجهة الأخرى ويتحسب معاهم. وإنتِ تسحبي ورقتين.' }],
  habits: [{ name: 'Old Habits', text: 'Takes {n} off one of their cards. If it goes home, he gets +{n} and feels terrible.' }, { name: 'عادة قديمة', text: 'ينقّص {n} من ورقة من أوراقهم. لو روّحت، ياخذ +{n} ويندم.' }],
  tomorrow: [{ name: 'Finish Tomorrow', text: 'Somebody draws a bit more of him at the start of each of your turns: +{n}.' }, { name: 'نكمّلوه غدوة', text: 'في بداية كل دور ليك، واحد يرسم فيه شوية: +{n}.' }],
  allofus: [{ name: 'All of Us', text: '+{n} for every other card on your side of the table.' }, { name: 'كلنا مع بعض', text: '+{n} على كل ورقة ثانية في جهتك.' }],
  eats: [{ name: 'Eats It', text: 'Eats all the weather on the table. +{n} for each one.' }, { name: 'ياكله', text: 'ياكل كل الطقس اللي على الطاولة. +{n} على كل واحد.' }],
  hug: [{ name: 'Hug', text: 'Hugs their strongest card. It loses {n}. He loses 1. It was worth it.' }, { name: 'حضن', text: 'يحضن أقوى ورقة عندهم. تخسر {n}، وهو يخسر 1. ومش ندمان.' }],
  spoonful: [{ name: 'A Spoonful', text: '+{n} to one of your other cards.' }, { name: 'ملعقة', text: '+{n} لورقة ثانية من أوراقك.' }],
  dayoff: [{ name: 'Day Off', text: 'Stays on the table for the next round as well. He hasn’t noticed.' }, { name: 'عطلة', text: 'يقعد على الطاولة للجولة الجاية حتى هي. ما انتبهش.' }],
  charge: [{ name: 'Charge', text: '+1 for every card on their side.' }, { name: 'هجوم', text: '+1 على كل ورقة في جهتهم.' }],
  lostproperty: [{ name: 'Lost Property', text: 'Brings back the strongest of your cards that went home. It’s too surprised to use its skill.' }, { name: 'المفقودات', text: 'يرجّع أقوى ورقة ليك روّحت. من الصدمة ما تستعملش مهارتها.' }],
  constantly: [{ name: 'Constantly', text: 'At the start of each of your turns, their weakest card loses {n}. He says that it’s the armour.' }, { name: 'على طول', text: 'في بداية كل دور ليك، أضعف ورقة عندهم تخسر {n}. يقول هذا صوت الدرع.' }],
  crumbs: [{ name: 'Crumbs', text: 'Every other card that counts for {n} or less goes home. On both sides.' }, { name: 'فتافيت', text: 'كل ورقة قوتها {n} أو أقل تروّح. من الجهتين.' }],
  rain: [{ name: 'Rain', text: 'Cries on the Mud, on both sides, until the round’s over. Every card there counts for {n} less, but never below 1.' }, { name: 'مطر', text: 'يبكي على الطين من الجهتين لين تكمل الجولة. كل ورقة غادي تنقص {n}، وما تنزلش تحت 1.' }],
  rentday: [{ name: 'Rent Day', text: 'Loses {n} at the start of each of your turns.' }, { name: 'يوم الكراء', text: 'تخسر {n} في بداية كل دور ليك.' }],
  atchoo: [{ name: 'Atchoo', text: 'Burns the strongest card on the table. If there’s a tie, they all go home. Even yours.' }, { name: 'عطسة', text: 'يحرق أقوى ورقة على الطاولة. لو فيه تعادل، يروّحوا الكل. حتى أوراقك.' }],
  oneword: [{ name: 'One Word', text: 'Turns their strongest card into a chair. A chair counts for {n}.' }, { name: 'كلمة وحدة', text: 'يقلب أقوى ورقة عندهم كرسي. الكرسي يتحسب {n}.' }],
  cup: [{ name: 'Everybody Gets a Cup', text: '+{n} to all of your other cards in the Tower, for as long as he’s there.' }, { name: 'طاسة شاهي للكل', text: '+{n} لكل أوراقك الثانية في البرج، طول ما هو غادي.' }],
  otherhand: [{ name: 'On the Other Hand', text: '+{n} to one of your cards, or −{n} to one of theirs. They can’t agree, so you choose.' }, { name: 'من جهة ثانية', text: '+{n} لورقة من أوراقك، أو −{n} لورقة من أوراقهم. ما اتفقوش، اختاري إنتِ.' }],
  countten: [{ name: 'Counts to Ten', text: 'Pick a row. Every card of theirs in it loses {n}. He got to seven.' }, { name: 'يعدّ لعشرة', text: 'اختاري صف. كل ورقة ليهم فيه تخسر {n}. وصل لسبعة.' }],
  echo: [{ name: 'Echo… Echo…', text: 'Becomes as strong as their strongest card.' }, { name: 'صدى… صدى…', text: 'يولّي في قوة أقوى ورقة عندهم.' }],
  anyminute: [{ name: 'Any Minute Now', text: 'Stays on the table. In the next round it hatches, and it counts for {n}.' }, { name: 'توّا توّا', text: 'تقعد على الطاولة. في الجولة الجاية تفقس، وتتحسب {n}.' }],
  stillon: [{ name: 'Still On', text: '+1 for every two of your cards that have already gone home.' }, { name: 'مازال شاعل', text: '+1 على كل ورقتين من أوراقك روّحوا قبل.' }],
  newhead: [{ name: 'New Head', text: 'Takes one of their cards that counts for {n} or less over to your side.' }, { name: 'راس جديد', text: 'ياخذ ورقة من أوراقهم قوتها {n} أو أقل لجهتك.' }],
  overtime: [{ name: 'Overtime', text: 'Stops all the weather, and gives +{n} to all of your other cards.' }, { name: 'ساعات إضافية', text: 'يوقّف الطقس كله، ويعطي +{n} لكل أوراقك الثانية.' }],
  dead: [{ name: 'Already Dead', text: 'If somebody sends him home, he comes straight back.' }, { name: 'ميّت من قبل', text: 'لو روّحه حد، يرجع طول.' }],
  clears: [{ name: 'Clears the Table', text: 'Takes one of the other cards on your side back into your hand. You can play it again.' }, { name: 'ينظّف الطاولة', text: 'يرجّع ورقة ثانية من جهتك ليدك. تقدري تلعبيها مرة ثانية.' }],
  decree: [{ name: 'Decree', text: '+{n} to all of your other cards in the Court, for as long as it’s there.' }, { name: 'مرسوم', text: '+{n} لكل أوراقك الثانية في القصر، طول ما هو غادي.' }],
  damp: [{ name: 'Damp', text: 'Gets into the Tower, on both sides, until the round’s over. Every card there counts for {n} less, but never below 1.' }, { name: 'رطوبة', text: 'تدخل للبرج من الجهتين لين تكمل الجولة. كل ورقة غادي تنقص {n}، وما تنزلش تحت 1.' }],
  exchange: [{ name: 'Exchange of Prisoners', text: 'Swaps the weakest card in your hand for a random one of theirs.' }, { name: 'تبادل أسرى', text: 'يبدّل أضعف ورقة في يدك بورقة من عندهم، على الحظ.' }],
  gas: [{ name: 'That Dog', text: 'Fills the Court, on both sides, until the round’s over. Every other card there counts for {n} less, but never below 1.' }, { name: 'هذا الكلب', text: 'يعبّي القصر من الجهتين لين تكمل الجولة. كل ورقة ثانية غادي تنقص {n}، وما تنزلش تحت 1.' }],
  himagain: [{ name: 'It Was Him', text: 'When a skill of theirs picks on one of your cards, it hits him instead.' }, { name: 'هو السبب', text: 'لما مهارة من عندهم تختار ورقة من أوراقك، تجي فيه هو.' }],
  scissors: [{ name: 'The Scissors', text: 'Cuts {n} off their strongest card, and keeps it.' }, { name: 'المقص', text: 'تقص {n} من أقوى ورقة عندهم، وتاخذها ليها.' }],
  sulking: [{ name: 'Not Sulking', text: '+{n} if your side’s losing when he arrives.' }, { name: 'مش زعلان', text: '+{n} لو جهتك خاسرة وقت يوصل.' }],
  myturn: [{ name: 'Is It My Turn?', text: '+{n} if he’s the last card in your hand.' }, { name: 'دوري توّا؟', text: '+{n} لو هو آخر ورقة في يدك.' }],
  signed: [{ name: 'Signed', text: 'You both draw a card.' }, { name: 'موقّعة', text: 'كل واحد فيكم يسحب ورقة.' }],
  taxes: [{ name: 'Taxes', text: 'Pick a row. He takes {n} from each of their cards in it, and keeps it.' }, { name: 'ضرايب', text: 'اختاري صف. ياخذ {n} من كل ورقة ليهم فيه، ويخليها عنده.' }],
  onestar: [{ name: 'One Star', text: 'Halves their strongest card. He’d expected more.' }, { name: 'نجمة وحدة', text: 'ينقّص أقوى ورقة عندهم للنص. كان متوقع أكثر.' }],
  nobodyleaves: [{ name: 'Nobody Leaves This Room', text: 'The next card that they play loses its skill.' }, { name: 'ما حد يطلع', text: 'الورقة الجاية اللي يلعبوها تخسر مهارتها.' }],
  warmhands: [{ name: 'Warm Hands', text: '+{n} to all of your other cards in the Tower, for as long as he’s there.' }, { name: 'يدين دافية', text: '+{n} لكل أوراقك الثانية في البرج، طول ما هو غادي.' }],
  nogrownups: [{ name: 'No Grown-Ups', text: 'While it stands, their skills and the weather can’t get into your Mud.' }, { name: 'ممنوع الكبار', text: 'طول ما هي واقفة، مهاراتهم والطقس ما يدخلوش لطينك.' }],
  rightthere: [{ name: 'Right There', text: 'All of your other cards get back what they’ve lost, and +{n}.' }, { name: 'هنا بالضبط', text: 'كل أوراقك الثانية ترجع لها اللي خسراته، و+{n}.' }],
  readagain: [{ name: 'Read It Again', text: 'Draw a card. It says something different every time.' }, { name: 'اقريها مرة ثانية', text: 'اسحبي ورقة. كل مرة تقول حاجة مختلفة.' }],
  twoseats: [{ name: 'Two Seats', text: 'Your two weakest cards get +{n} each. They’ve never been anywhere.' }, { name: 'كرسيين', text: 'أضعف ورقتين عندك ياخذوا +{n} كل وحدة. عمرهم ما سافروا.' }],
  dontshake: [{ name: 'Don’t Shake It', text: 'It could be a 10. It could be an 18. You’ll find out when you put it down.' }, { name: 'ما تهزّيهاش', text: 'تقدر تكون 10. تقدر تكون 18. تعرفي لما تحطيها.' }],
  fanfare: [{ name: 'Fanfare', text: 'Their strongest card has to dance, even a stubborn one. It counts for 1.' }, { name: 'زمّارة', text: 'أقوى ورقة عندهم لازم ترقص، حتى لو راسها يابس. تتحسب 1.' }],
  donotdisturb: [{ name: 'Do Not Disturb', text: 'Their strongest card and your weakest one go home together. Nobody asks.' }, { name: 'ممنوع الإزعاج', text: 'أقوى ورقة عندهم وأضعف ورقة عندك يروّحوا مع بعض. وما حد يسأل.' }],
} satisfies Record<string, [Words, Words]>;

export function skillWords(id: SkillId, lang: 'en' | 'ar' = 'en'): Words {
  const w = SKILLS[id][lang === 'ar' ? 1 : 0], n = (NUM as Record<string, number>)[id === 'oneword' ? 'chair' : id];
  return { name: w.name, text: w.text.replaceAll('{n}', String(n)) };
}
