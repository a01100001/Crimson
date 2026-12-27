// How a trip outside ends. When he has done the thing he went out to do, the
// picture closes on him like an old film, the black comes down, and a card says
// what the garden wants her to know: that it is worth coming back. The words are
// his world's, so they stay in English like the rest of the garden.

export const CURTAIN = { title: 'Keep following Foküs.', sub: 'You might find a surprise.' };

/** one of these under it, a different one each time she gets to the end */
export const AFTERS = [
  'He doesn’t know you saw any of that.',
  'He will deny all of it.',
  'Nobody else follows him. He has checked.',
  'That was the short version.',
  'He bowed to the hen on the way out. She didn’t bow back.',
  'Somewhere, a goose is filling in a form about this.',
  'He is already telling it differently.',
  'Next time, bring snacks.',
];
/** on the eve of a tournament the card gives her the surprise straight away */
export const EVE = 'Something new is nailed to the fence. He hasn’t read it yet.';
export const AFTER_FEST = 'The flags come down tonight. The goose is keeping one.';

const KEY = 'fk-yard-ends';
export function nextAfter(fest?: 'eve' | 'day'): string {
  if (fest === 'eve') return EVE;
  if (fest === 'day') return AFTER_FEST;
  let n = 0;
  try { n = Number(localStorage.getItem(KEY)) || 0; localStorage.setItem(KEY, String(n + 1)); } catch { /* private mode: the first one, always */ }
  return AFTERS[n % AFTERS.length];
}

/** the poster on the fence */
export const POSTER = {
  head: 'Grand Tournament',
  eve: 'Tomorrow, from noon',
  day: 'Today, from noon',
  rows: ['The Joust: one stick each', 'Archery: cancelled (the goose)', 'No crying'],
  judge: 'Judge: The Bird Who’s Had Enough',
  small: 'The field, the tent and the goose belong to the tortoise.',
};
