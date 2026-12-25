// The things in his home that can be read. In the room a phone gives each of
// them about a fingertip, so there they carry only words that survive that size;
// a tap opens the whole paper on the screen (components/fokus/Paper.tsx).

export type PaperId = 'poster' | 'note' | 'tail';
type G2 = CanvasRenderingContext2D;

/** the lost tail, in a box of 100 by 100, and the edge of its darker tip */
export const TAIL = 'M4 88L12 84L10 76L20 76C18 54 28 36 48 29L43 25C60 23 74 15 83 2C93 16 97 32 93 46L98 48C91 74 62 92 32 87L27 95L19 90L13 98Z';
export const TIP = 'M61 20L65 32L74 29L78 41L94 40';

/** width and height in drawing units, and how tall it hangs in the room */
export const PAPERS: Record<PaperId, { w: number; h: number; tall: number; draw: (g: G2) => void }> = {
  poster: {
    w: 200, h: 250, tall: 1.08,
    // the word is at the bottom: what he says covers the top of the wall
    draw(g) {
      g.save();
      g.translate(38, 14);
      g.scale(1.3, 1.5);
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.fillStyle = '#ffffff';
      if (typeof Path2D !== 'undefined') { g.fill(new Path2D(TAIL)); g.stroke(new Path2D(TAIL)); g.stroke(new Path2D(TIP)); }
      g.restore();
      g.fillStyle = '#b8323d';
      g.fillRect(0, 178, 200, 72);
      g.fillStyle = '#fff6e2';
      g.font = '700 50px Georgia, "Noto Serif", serif';
      g.fillText('MISSING', 100, 231, 184);
    },
  },
  note: {
    w: 240, h: 200, tall: 0.86,
    draw(g) {
      g.font = 'italic 700 66px Georgia, "Noto Serif", serif';
      g.fillText('Gone', 120, 84, 216);
      g.fillText('hunting.', 120, 152, 216);
    },
  },
  tail: {
    w: 200, h: 92, tall: 0.33,
    draw(g) {
      g.lineWidth = 7;
      g.strokeRect(6, 6, 188, 80);
      g.font = '700 66px Georgia, "Noto Serif", serif';
      g.fillText('TAIL', 100, 69, 172);
    },
  },
};
