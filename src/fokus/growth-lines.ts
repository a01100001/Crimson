// What he says about his own body. Every joke is about him: never about what
// she eats, what she weighs or whether she came to see him.
import type { GrowLine, Stage } from './growth';

export const GROW_LINES: Record<GrowLine, string[]> = {
  full: [
    'No. Four is a meal plan. Five is a personality.',
    'I couldn’t possibly. Put it somewhere I can see it, so I can suffer.',
    'My stomach says yes. My stomach also once ate a button. We don’t listen to my stomach.',
    'If I eat that I become a beanbag, and nobody respects a beanbag.',
    'I’m full. Not “polite” full. “Lie down on the floor and think about my choices” full.',
    'Tomorrow. Today I have reached the end of me.',
    'Absolutely not. I can’t see my own fucking feet as it is.',
    'Thank you. I will be keeping it under my pillow, where it can’t judge me.',
  ],
  eat: [
    'Mmh. That one went straight to my soul. Possibly also my hips.',
    'Delicious. I am going to need a slightly bigger door.',
    'I chewed that with my whole face.',
  ],
  done: [
    'That’s enough sport for one fox. I’ve sweated through my stuffing.',
    'No more. My legs have filed a complaint.',
    'Rest is part of training. I read that on a tea bag.',
  ],
  wheel: [
    'Clockwise. Always clockwise. I’m not an animal.',
    'Every corner is a small surprise. I hate every one of them.',
    'I’ve been running for ten minutes and I’m still in my living room.',
  ],
  lift: [
    'Lift with the legs. The metal arm does the rest and takes the credit.',
    'Don’t look at my face, look at my form.',
    'This is mostly breathing loudly. The lifting is a side effect.',
  ],
  comb: [
    'Oh. Oh, that’s the spot. Do the ear again.',
    'I am being groomed like a show fox. I’ve never felt so expensive.',
    'Gently. There’s a whole ecosystem in there.',
  ],
  messy: [
    'I’m not messy. I’m textured.',
    'I slept in a hedge, emotionally.',
    'The wind did this. The wind and three days.',
  ],
  wet: [
    'Don’t look at me. I’m mostly water and regret.',
    'It turns out I am forty percent fox and sixty percent sponge.',
    'I’m drying. Slowly. Like a sad towel.',
  ],
  stage: [],
};

/** one line for the shape he is in, said when he notices it himself */
export const STAGE_LINES: Record<Stage, string[]> = {
  1: ['I can see my ribs. Well, my seams.', 'I’m aerodynamic now. A strong wind and I’m in Bulgaria.'],
  2: ['Lean. Mean. Mostly lean.', 'I’ve got a waist. I keep touching it.'],
  3: ['Exactly the right amount of fox.', 'Factory settings.'],
  4: ['There’s a bit more of me to love. I’ve counted.', 'I’m not round. I’m generous.'],
  5: ['I sat down and the floor apologised.', 'I am a planet now. Small things orbit me.'],
};

/** a few words for him, under the stage number in the preview */
export const STAGE_NAMES: Record<Stage, string> = { 1: 'Twig', 2: 'Trim', 3: 'Factory settings', 4: 'Cushion', 5: 'Planet' };
