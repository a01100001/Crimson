// Whoever walks past his window at night, cut out of black paper. Each has a
// square of its own on a long strip, and the strip goes by.

/** a drawing in a box of 100 by 100, feet at 92 */
export const PAPER: string[] = [
  // the scarecrow, out for a walk
  'M46 92L47 52L20 50L10 54L13 46L6 44L20 42L46 42L45 36Q36 34 37 25L24 25Q26 20 37 20L41 6L59 8L62 20Q74 20 76 25L63 25Q64 34 55 36L54 42L80 42L94 44L87 47L90 55L79 50L53 52L54 92Z',
  // a hen in a hurry
  'M20 58Q14 44 24 34Q30 44 40 46Q54 48 60 36Q61 26 70 25L71 19L75 24L79 20L80 27Q85 30 84 35L92 38L84 41Q86 62 68 72Q62 76 57 77L60 92L54 92L52 78L44 77L44 92L38 92L39 75Q24 70 20 58Z',
  // the snail, in the hat
  'M8 92Q20 84 30 84Q18 70 24 54Q32 38 50 42Q68 46 66 66Q64 78 56 84L68 84Q74 78 74 66L72 52L76 51L78 62L82 50L86 52L82 66Q86 82 78 90Q74 92 68 92ZM66 50L64 46L70 45L68 26L84 23L87 43L93 42L93 46Z',
  // a hare, on two legs, who doesn't want to talk about it
  'M42 92L44 70Q36 58 44 44Q46 40 50 38Q44 32 48 25Q40 8 47 5Q53 8 53 22Q56 6 62 7Q66 12 58 25Q64 32 58 38Q66 46 64 60L74 54L76 58L64 68Q64 72 62 74L70 88L76 92L62 92L54 78L50 92Z',
  // him. Obviously
  'M34 92L36 72Q28 70 30 60Q32 50 40 47Q28 42 30 32L18 27Q28 24 32 22L30 4Q40 8 45 18Q51 16 57 18Q62 8 72 5L68 23Q74 27 82 29Q74 36 68 37Q66 44 60 47Q68 52 68 62Q68 70 64 73L66 92L56 92L54 78L46 78L44 92Z',
];
export const SHADES = PAPER.length + 1; // and one gap, in which nobody comes

export function drawShades(g: CanvasRenderingContext2D) {
  if (typeof Path2D === 'undefined') return;
  g.fillStyle = '#130c18';
  PAPER.forEach((d, i) => {
    g.save();
    g.translate(i * 256 + 32, 34);
    g.scale(1.92, 1.92);
    g.fill(new Path2D(d));
    g.restore();
  });
}
