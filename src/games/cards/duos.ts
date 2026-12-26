// Some of them know each other. When both of a pair are on the same side of
// the table, they do something together, once in a match, and it's loud. The
// screens never say that there are any: you find them, or you don't.
export interface Duo { id: string; a: string; b: string; word: string; col: [string, string]; name: [string, string]; text: [string, string] }
/** name and text: en, then ar. What it really does is in engine.ts, under the same id */
export const DUOS: Duo[] = [
  { id: 'dinner', a: 'father', b: 'mother', word: 'DINNER!!!', col: ['#ff8a3c', '#ffd24a'], name: ['Dinner Is Not a Question', 'العشا مش سؤال'], text: ['All of your others get +2, and a box to take home.', 'كل أوراقك الثانية تاخذ +2، وعلبة يروّحوا بيها.'] },
  { id: 'coats', a: 'mum', b: 'dad', word: 'TAKE A COAT!', col: ['#ff9ad5', '#5fd8ff'], name: ['She’s Got Coats, He’s Got a Man', 'هي عندها جاكيتات، وهو يعرف واحد'], text: ['The weather goes home, and all of your cards get +1. Don’t ask where the coats came from.', 'الطقس يروّح، وكل أوراقك تاخذ +1. ما تسأليش الجاكيتات من وين.'] },
  { id: 'loud', a: 'cheeks', b: 'dj', word: 'BOING! BASS!', col: ['#ff4fa3', '#8dff6a'], name: ['The Upstairs Neighbours’ Nightmare', 'كابوس الجيران'], text: ['Their three strongest lose 3 each. So does the ceiling.', 'أقوى ثلاثة عندهم يخسروا 3 كل واحد. والسقف زادة.'] },
  { id: 'eclipse', a: 'sun', b: 'moon', word: 'ECLIPSE!', col: ['#ffd24a', '#b18cff'], name: ['One Evening Off', 'ليلة إجازة وحدة'], text: ['They haven’t had an evening together since April. The weather clears, and they both get +7.', 'من شهر أبريل ما سهروا مع بعض. الطقس يصفى، والاثنين ياخذوا +7.'] },
  { id: 'confession', a: 'duke', b: 'dog', word: 'IT WAS ME!', col: ['#cfee8e', '#ffb45c'], name: ['The Confession', 'الاعتراف'], text: ['The Duke admits it. The dog gets +8, and all of theirs lose 1 and need some air.', 'الدوق يعترف. الكلب ياخذ +8، وكل اللي عندهم يخسروا 1 ويبوا هوا.'] },
  { id: 'therapy', a: 'dragon', b: 'volcano', word: 'AND BREATHE OUT!', col: ['#ff5d4a', '#ffb02e'], name: ['Group Therapy', 'علاج جماعي'], text: ['They breathe out together. Their strongest one goes home without eyebrows.', 'ينفخوا مع بعض. أقوى واحد عندهم يروّح بلا حواجب.'] },
  { id: 'spoons', a: 'bear', b: 'sword', word: 'TWELVE SPOONS!', col: ['#8fd0f0', '#ffe14a'], name: ['The Twelfth Spoon', 'الملعقة الاثناش'], text: ['He looks at the sword, and he says its name. They both get +7.', 'يبصّ للسيف، ويقول اسمه. الاثنين ياخذوا +7.'] },
  { id: 'shift', a: 'butler', b: 'warlock', word: 'GOOD EVENING, ME.', col: ['#8dff9f', '#b18cff'], name: ['They’ve Never Been Seen Together', 'عمرهم ما انشافوا مع بعض'], text: ['Two of him. Their two weakest take one look, and they go home.', 'اثنين منّه. أضعف اثنين عندهم يبصّوا مرة وحدة، ويروّحوا.'] },
  { id: 'throne', a: 'queen', b: 'lord', word: 'OURS.', col: ['#b18cff', '#ff4fa3'], name: ['The Good Chair Seats Two', 'الكرسي المليح يرفع اثنين'], text: ['They both get +4, and the next card that the others play loses its skill. Nobody argues.', 'الاثنين ياخذوا +4، والورقة الجاية اللي يلعبوها تخسر مهارتها. وما حد يناقش.'] },
];
export const duoOf = (card: string) => DUOS.filter((d) => d.a === card || d.b === card);
