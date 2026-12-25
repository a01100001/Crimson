// Wax, paper and a shovel, made on the spot. They obey the one sound switch.
import { withAudio } from '@/lib/sound';

export type LetterSound = 'crack' | 'break' | 'paper' | 'pour' | 'stamp' | 'lid' | 'dig' | 'thud' | 'glow' | 'slide';

/** `hard`, 0 to 1: how much of the wax gives way */
export const hear = (k: LetterSound, hard = 0.5) => withAudio((a, tone, noise) => {
  switch (k) {
    case 'crack':
      tone(a, { f: 190 - hard * 60, to: 90, t: 0.05, dur: 0.09, vol: 0.12 + hard * 0.16 }); // it holds
      noise(a, { dur: 0.04 + hard * 0.03, freq: 2900 - hard * 900, q: 2.4, vol: 0.18 + hard * 0.24 });
      for (let i = 0; i < Math.round(hard * 5); i++) noise(a, { dur: 0.025, freq: 1500 + ((i * 700) % 2100), q: 3.5, vol: 0.12 + hard * 0.1, at: 0.05 + i * 0.045 });
      break;
    case 'break':
      noise(a, { dur: 0.09, freq: 1900, q: 1.4, vol: 0.45 });
      [0.05, 0.1, 0.17].forEach((at, i) => noise(a, { dur: 0.03, freq: 3200 + i * 500, q: 4, vol: 0.18, at }));
      tone(a, { f: 150, to: 60, dur: 0.16, vol: 0.22 });
      break;
    case 'paper': // a sheet being unfolded: a few dry rustles
      [0, 0.09, 0.2, 0.34].forEach((at, i) => noise(a, { dur: 0.12, freq: 3800 + (i % 2) * 1400, q: 0.7, vol: 0.09, at }));
      break;
    case 'slide':
      noise(a, { dur: 0.4, freq: 2400, q: 0.6, vol: 0.09 });
      break;
    case 'pour':
      noise(a, { dur: 0.7, freq: 420, q: 1.2, vol: 0.14 });
      [0.1, 0.3, 0.5].forEach((at) => tone(a, { f: 210, to: 330, t: 0.06, dur: 0.12, vol: 0.07, at }));
      break;
    case 'stamp':
      tone(a, { f: 120, to: 48, t: 0.09, dur: 0.2, vol: 0.4 });
      noise(a, { dur: 0.06, freq: 700, q: 1, vol: 0.25 });
      break;
    case 'lid':
      [0, 0.16, 0.32].forEach((at) => noise(a, { dur: 0.09, freq: 1200, q: 5, vol: 0.2, at }));
      tone(a, { f: 330, dur: 0.5, type: 'triangle', vol: 0.09, at: 0.46 });
      tone(a, { f: 90, to: 50, dur: 0.2, vol: 0.3, at: 0.46 });
      break;
    case 'dig':
      noise(a, { dur: 0.22, freq: 620, q: 0.7, vol: 0.32 });
      noise(a, { dur: 0.18, freq: 380, q: 0.8, vol: 0.26, at: 0.24 });
      break;
    case 'thud':
      tone(a, { f: 105, to: 52, t: 0.08, dur: 0.15, vol: 0.32 });
      noise(a, { dur: 0.04, freq: 480, q: 1.6, vol: 0.2 });
      break;
    case 'glow': // a slow open chord, for the moment the light gets out
      [262, 392, 523, 659].forEach((f, i) => tone(a, { f, dur: 2.4 - i * 0.2, vol: 0.045, at: i * 0.12, atk: 0.35 }));
      break;
  }
});
