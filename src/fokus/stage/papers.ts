// The things in his home that can be read. In the room a phone gives each of
// them about a fingertip, so there they carry only words that survive that size;
// a tap opens the whole paper on the screen (components/fokus/Paper.tsx).

export type PaperId = 'poster' | 'note' | 'tail' | 'lost' | 'slip' | 'found';
type G2 = CanvasRenderingContext2D;

/** the lost tail, in a box of 100 by 100, and the edge of its darker tip */
export const TAIL = 'M4 88L12 84L10 76L20 76C18 54 28 36 48 29L43 25C60 23 74 15 83 2C93 16 97 32 93 46L98 48C91 74 62 92 32 87L27 95L19 90L13 98Z';
export const TIP = 'M61 20L65 32L74 29L78 41L94 40';

/** a sock from behind, in a box of 100 by 100: the leg, the ribs and the heel */
export const BACK = { leg: 'M33 4Q50 -1 67 4L65 62Q68 80 61 91Q50 99 39 91Q32 80 35 62Z', ribs: 'M33 13Q50 8 67 13M34 22Q50 17 66 22', heel: 'M36 68Q50 60 64 68Q67 82 60 90Q50 97 40 90Q33 82 36 68Z', thread: 'M66 6Q78 8 74 22Q70 33 79 40' };

/** the word that was there, and the one that is there now */
export const drawFixed = (g: G2, w: number) => {
  const k = w / 160;
  g.save(); g.scale(k, k);
  g.save(); g.translate(41, 8); g.scale(0.78, 0.96); g.lineWidth = 4; g.lineJoin = g.lineCap = 'round';
  if (typeof Path2D !== 'undefined') { g.fillStyle = '#b3202f'; g.fill(new Path2D(BACK.leg)); g.fillStyle = '#fbf4ea'; g.fill(new Path2D(BACK.heel)); g.strokeStyle = '#3a2b2f'; g.stroke(new Path2D(BACK.leg)); g.stroke(new Path2D(BACK.ribs)); g.strokeStyle = '#b3202f'; g.stroke(new Path2D(BACK.thread)); }
  g.restore();
  g.textAlign = 'center';
  g.fillStyle = '#cdb9a4'; g.font = '700 25px Georgia, "Noto Serif", serif'; g.fillText('MISSING', 80, 130, 120);
  g.strokeStyle = '#b8323d'; g.lineWidth = 5; g.beginPath(); g.moveTo(16, 126); g.lineTo(146, 118); g.stroke();
  g.fillStyle = '#b8323d'; g.font = '700 58px Georgia, "Noto Serif", serif'; g.save(); g.translate(80, 190); g.rotate(-0.04); g.fillText('LOST', 0, 0, 148); g.restore();
  g.restore();
};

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
  lost: {
    w: 160, h: 210, tall: 0.62,
    draw(g) {
      g.save();
      g.translate(34, 10);
      g.scale(0.92, 1.24);
      g.lineWidth = 4;
      g.lineJoin = g.lineCap = 'round';
      if (typeof Path2D !== 'undefined') { g.fillStyle = '#b3202f'; g.fill(new Path2D(BACK.leg)); g.fillStyle = '#fbf4ea'; g.fill(new Path2D(BACK.heel)); g.strokeStyle = '#3a2b2f'; g.stroke(new Path2D(BACK.leg)); g.stroke(new Path2D(BACK.ribs)); g.strokeStyle = '#b3202f'; g.stroke(new Path2D(BACK.thread)); }
      g.restore();
      g.fillStyle = '#b8323d';
      g.fillRect(0, 144, 160, 66);
      g.fillStyle = '#fff6e2';
      g.font = '700 42px Georgia, "Noto Serif", serif';
      g.fillText('MISSING', 80, 192, 146);
    },
  },
  /** he's crossed something out */
  found: { w: 160, h: 210, tall: 0.62, draw: (g) => drawFixed(g, 160) },
  /** two lines, and a bracket round the second */
  slip: {
    w: 160, h: 112, tall: 0.3,
    draw(g) {
      g.strokeStyle = '#7d1f2b';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(26, 40); g.lineTo(134, 36); g.moveTo(46, 76); g.lineTo(114, 73);
      g.moveTo(36, 62); g.quadraticCurveTo(26, 76, 36, 90); g.moveTo(124, 59); g.quadraticCurveTo(134, 73, 124, 87); g.stroke();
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
