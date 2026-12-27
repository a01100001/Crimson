// Turns what happened into something to look at. The rules don't know that
// this file exists.
import type { Ev, Side, Table, Unit } from './engine';
import { power, warded } from './engine';
import type { Row } from './cards';
import type { SkillId } from './skills';
import { CAST } from './stage/cast';
import { OLD } from './stage/cast-old';
import { DUOS } from './duos';
import { sfx, type Fx } from './stage/sound';
import type { Actor, Stage, Thing } from './stage/stage';

/** where a row is on the screen: you're always at the bottom */
export const rowAt = (row: Row, mine: boolean) => (mine ? { mud: 3, tower: 4, court: 5 } : { mud: 2, tower: 1, court: 0 })[row];
const look = (u: Unit) => u.shape ?? u.card;

/** how long the two of them have the whole screen */
export const DUO_TIME = 2.7;

interface Show { word?: string; col?: string; snd?: Fx[]; dur?: number; at?: number; shot?: Thing; react?: 'hit' | 'sick' | 'glad' | 'wet'; close?: number; shake?: number }
const SHOWS: Record<SkillId, Show> = {
  peeks: { word: 'OH, HELLO', col: '#ffc98a', snd: ['tap', 'chime'], dur: 2.4, at: 1 },
  bolts: { word: 'SORRY!', col: '#ff8d92', snd: ['eep', 'hop'], dur: 1.5, at: 0.5 }, bickers: { word: 'I’M PAYING!', col: '#8fe0b8', snd: ['chair'], dur: 3, at: 0.55, react: 'glad', shake: 7 },
  shield: { word: 'BEHIND ME!', col: '#c9adff', snd: ['clang', 'chime'], dur: 2.3, at: 0.9, shot: 'star', react: 'glad', shake: 6 }, occupied: { word: 'OCCUPIED!', col: '#ff8fb0', snd: ['door', 'eep'], dur: 2.9, at: 0.95, shake: 4 }, oncemore: { word: 'AGAIN!', col: '#c9adff', snd: ['chime', 'spell'], dur: 2, at: 0.85, shot: 'star', react: 'glad' },
  stubborn: { word: 'NO.', col: '#fff', snd: ['clang'], dur: 2.2, at: 1.3, shake: 10 },
  cheeks: { word: 'BOING!', col: '#ff9fb8', snd: ['boing', 'boing', 'boing'], shot: 'heart', react: 'hit', dur: 2.3, at: 1.1, shake: 6 }, drop: { word: 'DROP', col: '#8dff9f', snd: ['beat'], shot: 'note', react: 'glad', dur: 2.4, at: 1.1, shake: 9 },
  doner: { word: 'EAT, SON!', col: '#ffb45c', snd: ['chime'], shot: 'doner', react: 'glad', dur: 2.2, at: 1 }, osban: { word: 'OSBAN!', col: '#ffcf8a', snd: ['boilup', 'plop'], dur: 2.3, at: 1.1, shot: 'star', react: 'glad' }, brother: { word: 'HELLO?', col: '#8fd0f0', snd: ['chime'], dur: 1.9 }, listen: { word: 'LISTEN HERE,', col: '#ff8a45', snd: ['squawk'], dur: 3.5, at: 1.35, react: 'hit', shake: 8 },
  offyougo: { word: 'FUCK OFF.', col: '#ffc63d', snd: ['off'], dur: 5, at: 2.35, react: 'hit', shake: 9, close: 1.5 },
  cardigan: { word: 'IT’S COLD!', col: '#ff9ad5', snd: ['chime'], shot: 'heart', react: 'glad', dur: 2.2, at: 1 }, knows: { word: 'I KNOW A MAN', col: '#5fd8ff', snd: ['tink', 'card'], dur: 2.3, at: 1.1 },
  bracelets: { word: 'US!', col: '#ffd24a', snd: ['yay'], shot: 'heart', react: 'glad' }, guest: { word: 'BOOKED', col: '#8fd0f0', snd: ['chair', 'tink'], dur: 1.9 },
  habits: { word: 'SORRY!', col: '#ef6a7c', snd: ['swing'], shot: 'wool', react: 'hit', at: 0.8, shake: 5 }, tomorrow: { snd: ['tap'], dur: 0.8, at: 0.4, close: 1.35 },
  allofus: { word: 'HUP!', col: '#f56b8a', snd: ['hop'] }, eats: { word: 'BURP', col: '#cfee8e', snd: ['burp'], at: 1.2, dur: 2 }, hug: { word: 'HUG', col: '#ff8fb0', snd: ['boing'], shot: 'heart', react: 'hit', at: 1 },
  spoonful: { word: 'SOUP!', col: '#ffb45c', snd: ['spoons'], shot: 'star', react: 'glad' }, dayoff: { snd: [] }, charge: { word: 'NEIGH', col: '#ffd24a', snd: ['hop', 'hop'], shake: 3 },
  lostproperty: { word: 'YOURS?', col: '#9dc07a', snd: ['chime'], shot: 'star', react: 'glad' }, constantly: { word: 'PFFFFT', col: '#cfee8e', snd: ['fart'], dur: 2.5, at: 1.15, shake: 8, react: 'sick', close: 1.7 },
  crumbs: { word: 'VRRRM', col: '#8fd0f0', snd: ['vacuum'], shot: 'crumb', react: 'hit', dur: 2.1, at: 1.1, shake: 5 }, rain: { word: 'WAAAH', col: '#a9e2ff', snd: ['cry', 'rain'], dur: 2.4, at: 0.9, react: 'wet' },
  rentday: { snd: ['coin'], dur: 0.8, at: 0.4, close: 1.35 }, atchoo: { word: 'ATCHOO!', col: '#ffb02e', snd: ['sneeze'], dur: 2.3, at: 1.1, shot: 'flame', react: 'hit', shake: 12 },
  oneword: { word: 'CHAIR.', col: '#8dff9f', snd: ['spell'], dur: 2.2, at: 1.1, shot: 'bolt', react: 'hit', shake: 6 }, cup: { word: 'TEA!', col: '#8fd0c4', snd: ['boilup'], shot: 'heart', react: 'glad', at: 1 },
  otherhand: { word: 'BUT…', col: '#dde3f7', snd: ['owl'], shot: 'leaf', react: 'hit' }, countten: { word: 'SEVEN!', col: '#ff8a45', snd: ['boom'], shot: 'flame', react: 'hit', dur: 2.2, at: 1.15, shake: 11 },
  echo: { word: 'ECHO… ECHO…', col: '#dfe6ff', snd: ['echo'], dur: 2 }, anyminute: { snd: [] }, stillon: { word: 'STILL ON', col: '#ffe58a', snd: ['chime'], shot: 'star' },
  newhead: { word: 'MINE', col: '#8fd0a8', snd: ['boing'], react: 'hit', at: 1.1, shake: 4 }, overtime: { word: 'ONE MORE!', col: '#ffd24a', snd: ['yay'], shot: 'star', react: 'glad' }, dead: { word: 'STILL HERE', col: '#f1f4ff', snd: ['owl'] },
  clears: { word: 'SIR.', col: '#f0dfca', snd: ['tink'], react: 'hit', at: 1 }, decree: { word: 'KICK', col: '#f7c74f', snd: ['clang'], shot: 'star', react: 'glad' }, damp: { word: 'SQUELCH', col: '#bfe0e2', snd: ['plop', 'rain'], react: 'wet', dur: 2, at: 0.9 },
  exchange: { word: 'SWAP', col: '#8fd0c4', snd: ['card', 'card'], dur: 1.8 }, gas: { word: 'THAT DOG!', col: '#cfee8e', snd: ['fart'], dur: 2.4, at: 0.9, react: 'sick', shake: 7 }, himagain: { word: 'WOOF', col: '#fff', snd: ['boing'] },
  scissors: { word: 'SNIP', col: '#cdb4f0', snd: ['snip'], shot: 'shadow', react: 'hit' }, sulking: { word: 'I’M FINE', col: '#ef6a7c', snd: ['thunder'], shake: 7 }, myturn: { word: 'ME! ME!', col: '#dcb27a', snd: ['yay'] }, signed: { word: 'SIGN IT!', col: '#fff5dc', snd: ['card'] },
  taxes: { word: 'TAX', col: '#f5bf4f', snd: ['coin', 'coin'], shot: 'coin', react: 'hit', at: 0.9 }, onestar: { word: 'ONE STAR', col: '#ffd24a', snd: ['trombone'], dur: 2.4, at: 1.3, react: 'hit' }, nobodyleaves: { word: 'CLICK', col: '#f5bf4f', snd: ['lock'], dur: 1.9 },
  warmhands: { word: 'MMMH', col: '#ff9fb8', snd: ['chime'], shot: 'heart', react: 'glad' }, nogrownups: { word: 'PASSWORD?', col: '#8fb8f0', snd: ['boing'], dur: 1.8 }, rightthere: { word: 'CRACK', col: '#ffcfae', snd: ['crack'], shot: 'heart', react: 'glad' },
  readagain: { word: '♥', col: '#ff6f91', snd: ['chime'], shot: 'letter' }, twoseats: { word: 'ALL ABOARD', col: '#ffd163', snd: ['whistle2'], shot: 'star', react: 'glad' }, dontshake: { word: 'OOOH', col: '#b69cf0', snd: ['yay'], dur: 2 },
  fanfare: { word: 'TOOT TOOT', col: '#ef5d7b', snd: ['kazoo'], shot: 'note', dur: 2.2, at: 1 }, donotdisturb: { word: '♥♥♥', col: '#ff6f91', snd: ['door'], shot: 'heart', dur: 2.2, at: 1.1 },
};

export class Director {
  me: Side = 0;
  /** what somebody says to the bird just before, and what the two of them say about the bill */
  static PROD = ['GOT A MINUTE?', 'QUICK QUESTION…', 'CALM DOWN.', 'SMILE!']; static BILL: [0 | 1, string][] = [[1, 'SIT DOWN!'], [0, 'I ALREADY PAID!'], [1, 'WITH WHAT?']];
  /** which way "from their hand" is, and a place to tell the page that cards moved */
  constructor(public st: Stage, private onTable: (t: Table) => void, private say: (e: Ev) => void) {}
  private actor(uid: number): Actor | undefined { return this.st.actors.find((a) => a.uid === String(uid) && a.gone === undefined); }

  /** puts the table up as it is, with no fuss */
  reset(t: Table) { this.st.home(); this.st.clear(); this.st.actors = []; this.doors(t); for (const u of t.field) this.add(u, t); this.st.weather = []; this.st.setWeather(t.weather); this.st.place(true); this.onTable(t); }
  /** a row with somebody in it that nobody's supposed to know about */
  private doors(t: Table) { const mine = t.own?.traps[this.me]; this.st.traps = mine ? [rowAt(mine.row, false)] : []; this.st.shut = ([0, 1] as Side[]).flatMap((s) => (t.shut[s] ? [rowAt(t.shut[s]!, s === this.me)] : [])); }
  private add(u: Unit, t: Table) { const a = this.st.add(look(u), rowAt(u.row, u.side === this.me), power(t, u), String(u.uid)); this.dress(a, u, t); return a; }
  private dress(a: Actor, u: Unit, t: Table) { a.base = u.base; a.ward = warded(t, u); a.mute = u.mute && !u.shape; a.dance = u.dance; }
  /** numbers, places, chairs: whatever the table says now */
  private sync(t: Table, quiet = false) {
    const st = this.st; this.doors(t);
    for (const u of t.field) {
      let a = this.actor(u.uid); if (!a) { a = this.st.enter(look(u), rowAt(u.row, u.side === this.me), power(t, u), String(u.uid), u.side !== this.me); this.dress(a, u, t); continue; }
      const id = look(u); if (a.id !== id) { a.id = id; st.stars(a.x, a.y - 40 * st.scale, 9); st.place(); } const r = rowAt(u.row, u.side === this.me); if (a.row !== r) { st.hopTo(a, r, 0.6, 80); sfx('hop'); }
      a.base = u.base; const v = power(t, u); if (quiet) a.power = v; else st.setPower(a, v); this.dress(a, u, t);
    }
    st.setWeather(t.weather); this.onTable(t);
  }

  async run(events: Ev[]) { for (const e of events) await this.one(e); this.st.rate = 1; const t = events.at(-1)?.after; if (t && t.turn === this.me) this.st.home(); }

  private async one(e: Ev): Promise<void> {
    const st = this.st, s = st.scale; this.say(e);
    switch (e.e) {
      case 'deal': case 'swap': this.onTable(e.after); return;
      case 'turn': this.doors(e.after); this.onTable(e.after); return st.wait(0.25);
      case 'draw': sfx('card'); this.onTable(e.after); return st.wait(0.35);
      case 'play': {
        const u = e.after.field.find((x) => x.uid === e.uid)!, mine = e.side === this.me; sfx('card'); st.focus(rowAt(u.row, u.side === this.me));
        const a = st.enter(look(u), rowAt(u.row, u.side === this.me), power(e.after, u), String(u.uid), !mine); this.dress(a, u, e.after); st.plan(0.62, () => { st.shake = 3; st.act(a, 'cheer', 0.7); }); this.onTable(e.after);
        await st.wait(mine ? 0.85 : 1.25); this.sync(e.after); return;
      }
      case 'trap': { this.doors(e.after); this.onTable(e.after); if (e.side === this.me) { const r = st.traps[0]; if (r !== undefined) st.focus(r); sfx('lock'); } else { st.focus(3); sfx('eep'); st.word(st.land.x0 + st.land.w / 2, (st.land.rows[3].y0 + st.land.rows[4].y1) / 2, 'CLICK…', '#c9adff', 34); } return st.wait(1.1); }
      case 'sprung': {
        const a = this.actor(e.uid); if (!a) { this.sync(e.after); return; } st.focus(a.row); st.spring(a, e.card); sfx('snap'); st.shake = 15; if (!st.calm) st.close(a, 2, 1.5); st.act(a, 'hit', 0.9); st.word(a.x, a.y - CAST[a.id].h * st.sc(a) - 18, 'SURPRISE!', '#c9adff', 36);
        st.plan(0.5, () => { sfx('squawk'); st.burst(a.x, a.y - 30 * s, '#c9adff', 16, 80); }); await st.wait(1.1); this.sync(e.after); return st.wait(0.9);
      }
      case 'peek': this.onTable(e.after); return st.wait(0.4);
      case 'duo': { // the big one. The page puts the two of them on the whole screen, and then the table finds out
        const d = DUOS.find((x) => x.id === e.duo)!, two = e.uids.map((x) => this.actor(x)).filter(Boolean) as Actor[], hit = e.hits.map((x) => this.actor(x)).filter(Boolean) as Actor[]; sfx('duo'); await st.wait(DUO_TIME); st.stepBack(2.6);
        if (two[0]) st.spot(two[0], [...two.slice(1), ...hit], d.col[0], 2.3); st.shake = 18; sfx('thunder'); st.fireworks(12); st.word(st.land.W / 2, st.land.mid, d.word, d.col[1], d.word.length > 14 ? 34 : 46);
        for (const [i, a] of two.entries()) { st.act(a, 'skill', 2.2); st.ring(a.x, a.y, d.col[i]); st.burst(a.x, a.y - 50 * s, d.col[i], 20, 110); st.stars(a.x, a.y - 60 * s, 12, d.col[i]); } if (two[1]) st.beam(two[0].x, two[0].y - 60 * s, two[1].x, two[1].y - 60 * s, d.col[0], 'ribbon', 1.2);
        st.plan(0.45, () => { sfx('yay'); hit.forEach((h) => { const foe = h.row < 3 === (two[0]?.row ?? 3) > 2; two.forEach((a, i) => st.beam(a.x, a.y - 50 * s, h.x, h.y - 40 * s, d.col[i], foe ? 'bolt' : 'ribbon', 0.8)); st.burst(h.x, h.y - 40 * s, d.col[1], 12, 60); st.act(h, foe ? 'hit' : 'glad', 1); }); st.shake = 14; }); await st.wait(1.1); this.sync(e.after); return st.wait(1.2);
      }
      case 'attack': { // the lanes: one goes for the other, and the other one answers if it can
        const a = this.actor(e.uid), d = this.actor(e.target); if (!a || !d) { this.sync(e.after); return; }
        st.focus(a.row); st.stepBack(1.6); st.act(a, 'skill', 0.9); sfx('swing'); st.plan(0.15, () => st.beam(a.x, a.y - CAST[a.id].h * st.sc(a) * 0.55, d.x, d.y - CAST[d.id].h * st.sc(d) * 0.5, '#ff8a7a', 'bolt', 0.5));
        st.plan(0.4, () => { st.act(d, 'hit', 0.8); st.burst(d.x, d.y - 40 * s, '#ff8a7a', 12, 60); st.shake = 8; sfx('boom'); st.word(d.x, d.y - CAST[d.id].h * st.sc(d) - 18, `−${e.hurt[1]}`, '#ff8a7a', 34); });
        if (e.hurt[0]) st.plan(0.8, () => { st.act(a, 'hit', 0.7); st.beam(d.x, d.y - 40 * s, a.x, a.y - 40 * s, '#ffd24a', 'bolt', 0.4); st.word(a.x, a.y - CAST[a.id].h * st.sc(a) - 18, `−${e.hurt[0]}`, '#ffd24a', 30); sfx('clang'); });
        await st.wait(e.hurt[0] ? 1.3 : 1); this.sync(e.after); return st.wait(0.35);
      }
      case 'took': this.onTable(e.after); sfx('card'); return st.wait(0.6);
      case 'muted': { const a = this.actor(e.uid); if (a) { a.mute = true; sfx('lock'); st.word(a.x, a.y - 90 * s, 'SHH', '#ffd24a', 30); } return st.wait(0.8); }
      case 'skill': return this.skill(e);
      case 'back': { const a = this.actor(e.uid); if (a) { st.jumpInPlace(a, 60); st.word(a.x, a.y - 100 * s, 'STILL HERE', '#f1f4ff', 26); sfx('owl'); st.act(a, 'cheer', 0.9); } await st.wait(0.6); this.sync(e.after); return st.wait(0.4); }
      case 'home': { if (e.uids.length > 4) st.stepBack(1.6); const l = e.uids.map((x) => this.actor(x)).filter(Boolean) as Actor[]; l.forEach((a, i) => st.plan(Math.min(i, 8) * 0.05, () => { st.goHome(a); if (i < 3) sfx('hop'); })); this.onTable(e.after); await st.wait(l.length ? 0.9 : 0); this.sync(e.after); return; }
      case 'hatch': { const a = this.actor(e.uid); if (a) { st.focus(a.row); st.act(a, 'skill', 1.6); st.close(a, 1.9, 1.8); sfx('crack'); await st.wait(1.1); sfx('yay'); st.stars(a.x, a.y - 50 * s, 14); st.word(a.x, a.y - 120 * s, 'PEEP', '#ffd95a', 34); } this.sync(e.after); return st.wait(0.9); }
      case 'leave': this.onTable(e.after); sfx('door'); return st.wait(0.6);
      case 'round': { st.stepBack(3); this.onTable(e.after); const win = e.won === 'draw' ? undefined : e.won === this.me; for (const a of st.actors) if (a.gone === undefined) st.act(a, win === undefined || (a.row > 2) === win ? 'cheer' : 'wet', 2.2); if (win) st.fireworks(); sfx(win === false ? 'trombone' : 'yay'); return st.wait(2.6); }
      case 'over': this.onTable(e.after); if (e.won === this.me) st.fireworks(24); return st.wait(0.3);
    }
  }

  private async skill(e: Extract<Ev, { e: 'skill' }>) {
    const st = this.st, a = this.actor(e.uid), v = SHOWS[e.skill], s = a ? st.sc(a) : st.scale, u = e.after.field.find((x) => x.uid === e.uid); if (!a || !u) { this.sync(e.after); return; }
    st.focus(a.row); const dur = v.dur ?? 1.7, at = v.at ?? 0.75; if (!st.calm || dur > 1) st.act(a, 'skill', dur + 0.2); const told = e.skill === 'listen' ? this.actor(e.hits[0]) : undefined;
    if (told) { st.focus(told.row); st.close(told, at - 0.1, 1.5); st.plan(at - 0.05, () => { st.focus(a.row); st.close(a, dur - at, 1.5); }); } else if (!st.calm) st.close(a, Math.min(dur, at + 0.55), v.close ?? 1.6);
    const col = v.col && v.col !== '#fff' ? v.col : '#8fe8ff', all = e.hits.map((x) => this.actor(x)).filter((x) => x && x !== a) as Actor[]; st.spot(a, all, col, dur - 0.15);
    if (e.skill === 'constantly') sfx('inflate'); if (e.skill === 'rain') st.tears(a, dur);
    if (e.skill === 'offyougo') { sfx('oh'); st.plan((dur + 0.2) * OLD.slam, () => { sfx('slam'); st.shake = 6; }); }
    const him = e.skill === 'listen' || e.skill === 'bickers' ? all[0] : undefined, over = (x: Actor, w: string, c: string, up = 0) => st.word(x.x, x.y - CAST[x.id].h * st.sc(x) - 22 - up, w, c, w.length > 8 ? 26 : 34, 0.05);
    if (him && e.skill === 'listen') { st.plan(0.3, () => { over(him, Director.PROD[Math.floor(Math.random() * Director.PROD.length)], '#fff5dc'); st.act(him, 'cheer', 0.7); sfx('tap'); }); st.plan(at + 0.75, () => { st.word(a.x, a.y - CAST[a.id].h * s - 14, 'YOU LITTLE SHIT!', '#ff5d4a', 27, 0.04); st.shake = 12; sfx('squawk'); st.act(him, 'hit', 0.8); }); }
    if (him && e.skill === 'bickers') { st.act(him, 'skill', dur); Director.BILL.forEach(([who, w], i) => st.plan(at + 0.6 * (i + 1), () => { over(who ? him : a, w, who ? '#ffb45c' : '#8fe0b8', i > 1 ? 24 : 0); sfx(who ? 'tap' : 'chair'); st.shake = 5; })); }
    st.plan(at, () => {
      v.snd?.forEach((x, i) => st.plan(i * 0.22, () => sfx(x))); if (v.shake) st.shake = v.shake; const word = e.note ?? v.word; if (e.skill === 'occupied' && e.row) { const r = this.st.land.rows[rowAt(e.row, u.side !== this.me)]; st.stepBack(dur - at + 0.7); st.shoot(a.x, a.y - 60 * s, st.land.x0 + st.land.w / 2, (r.y0 + r.y1) / 2, 'heart', 8, 60); } if (word) st.word(a.x, a.y - CAST[a.id].h * s - (told ? 48 : 22), word, v.col ?? '#fff', word.length > 8 ? 26 : 34, (a.x > st.land.W / 2 ? 1 : -1) * 0.07);
      const hits = e.hits.map((x) => this.actor(x)).filter((x) => x && x !== a) as Actor[]; if (hits.some((h) => Math.abs(h.row - a.row) > 1)) st.stepBack(dur - at + 0.7);
      for (const h of hits.slice(0, 7)) {
        const y = h.y - CAST[h.id].h * s * 0.5, bad = h.row > 2 !== a.row > 2 || v.react === 'hit'; st.beam(a.x, a.y - CAST[a.id].h * s * 0.55, h.x, y, col, bad ? 'bolt' : 'ribbon'); st.plan(0.2, () => st.burst(h.x, y, col, 10, 48 * s + 12)); if (e.skill === 'constantly' || (e.skill === 'gas' && h === hits[0])) st.puffs(a.x - 20 * s, a.y - 34 * s, h.x, y, 9); else if (v.shot) st.shoot(a.x, a.y - CAST[a.id].h * s * 0.6, h.x, y, v.shot, hits.length > 3 ? 3 : 6);
        const good = h.row > 2 === a.row > 2 && v.react === 'hit' && e.skill !== 'crumbs' && e.skill !== 'atchoo' ? 'glad' : v.react; if (good) st.plan(0.55, () => st.act(h, good, good === 'hit' ? 0.7 : 1.5));
      }
      if (['stubborn', 'countten', 'atchoo', 'fanfare', 'shield'].includes(e.skill)) st.ring(a.x, a.y);
    });
    await st.wait(at + (e.hits.some((x) => x !== e.uid) ? 0.6 : 0.3)); this.sync(e.after); await st.wait(Math.max(0.35, dur - at - 0.45));
  }
}
