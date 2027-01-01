'use client';
// The story that comes in chapters, at home with him: what stands in the room
// because of it, what happens when she touches that, the hints, and whoever
// passes the window. The rules are in src/fokus/season.ts.
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { fill } from '@/fokus/brain';
import { bookTale, SHELF } from '@/fokus/pace';
import { bridge, clueOf, morning, nudge, nudged, passed, pulled, season, sheetOf, solved, stories, tonight, touched, touchedSheet, traces, trail, type SeasonNow } from '@/fokus/season';
import type { Clue, Tale } from '@/fokus/stories';
import { haptic } from '@/lib/fx';
import { play } from '@/lib/sound';
import type { Room } from './room';
import { Choosing } from './Choosing';
import { Turning } from './Turning';
import type { useFokus } from './useFokus';

interface Said { who: string; say: string; then?: string; small?: boolean }
interface Opts {
  f: ReturnType<typeof useFokus>;
  room: RefObject<Room | null>;
  ready: boolean;
  /** nothing else is going on */
  free: boolean;
  /** One thing of his a visit, unless it can't wait: may this be it? */
  begin: (anyway?: boolean) => boolean;
  tell: (words: string) => void;
  start: (t: Tale) => void;
  /** a question with answers; one `then` for all of them, or one each */
  ask: (say: string, chips: string[], then: string | string[]) => void;
  busy: (ms: number) => void;
  /** he goes back to what he was doing */
  back: () => void;
}
/** a visitor stays this long; the drawer doesn't */
const STAY = 9000, SMALL = 2600;
/** between the last pull and what was at the other end */
const FOUND = 2400;

export function useSeason({ f, room, ready, free, begin, tell, ask, start, busy, back }: Opts) {
  const { tales, state, today, her, names, update, offer } = f;
  const now: SeasonNow = f.season;
  // on a hard day he's at home, wherever the story has got to
  const shelf = !!bookTale(tales, state);
  const list = useMemo(() => [...traces(tales, state, now).filter((x) => !(now.low && x === 'away')), ...(shelf ? ['shelf'] : [])].join(), [tales, state, now, shelf]);
  useEffect(() => { if (ready) room.current?.furnish(list ? list.split(',') : []); }, [ready, list, room]);

  // what she follows goes round behind him, so he gets up and sits somewhere else
  const behind = ready && free && list.split(',').includes('trail1');
  useEffect(() => { const r = room.current; if (behind && r && ['rug', 'window', 'bed'].includes(r.spot())) r.go('bowl', 'sit'); }, [behind, room]);

  const [guest, setGuest] = useState<Said | null>(null);
  const [paper, setPaper] = useState<{ id: string; lift?: string } | null>(null);
  const [over, setOver] = useState('');
  const [mine, setMine] = useState<Record<string, number>>({}); // his phone counts for itself, and forgets
  const words = useCallback((t: string) => fill(t, names.her, names.him), [names.her, names.him]);
  useEffect(() => {
    if (!guest) return;
    const id = setTimeout(() => setGuest(guest.then ? { who: guest.who, say: guest.then } : null), guest.small ? SMALL : guest.then ? 5200 : STAY);
    return () => clearTimeout(id);
  }, [guest]);

  /** She was quick? Then somebody has something to say about it. */
  const quick = (clue: Clue) => {
    const by = tales.find((t) => t.part?.clue?.id === clue.id && state.told[t.id]);
    if (!clue.quick || !by) return;
    const took = Math.round((Date.now() - Date.parse(state.told[by.id].at)) / 60_000);
    if (took < 60) setOver(`${clue.quick.who}: “${words(clue.quick.say).replace('{n}', String(Math.max(2, took)))}”`);
  };
  /** She pulls at it, and it goes on somewhere else. On his phone it only says what it says. */
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(later.current), []);
  const pull = (): boolean => {
    const x = stories(tales).map((s) => trail(s.flat(), state)).find(Boolean);
    if (!x) return false;
    const { clue, step } = x, last = step >= clue.trail!.length, open = () => { if (clue.sheet) { tell(''); setGuest(null); setPaper({ id: clue.sheet }); } };
    setOver('');
    if (last) { open(); return true; }
    tell(words(clue.trail![step].say));
    if (!her) return true;
    if (step === clue.trail!.length - 1) {
      quick(clue);
      haptic('pop');
      busy(FOUND + 1000);
      later.current = setTimeout(open, FOUND);
    }
    void update((st) => pulled(st, clue, step));
    return true;
  };

  /** She says the book is finished: it's kept, and he has something to say about the first page. */
  const finished = () => {
    const t = bookTale(tales, state);
    void update((x) => ({ ...x, book: x.book ?? today }));
    if (t) start(t);
  };
  /** "~" is the small voice from the drawer */
  const whisper = (say: string) => {
    if (say === '~book') return finished();
    room.current?.peep();
    play('sorry');
    setGuest({ who: '', say: words(say.slice(1)), small: true });
  };

  /** Did she touch something of the story? Then it's dealt with. */
  const touch = (x: number, y: number): boolean => {
    const r = room.current, read = r?.paper(x, y);
    if (read === 'lost' || read === 'slip' || read === 'found') {
      if (!sheetOf(tales, read)) return false;
      setGuest(null);
      setOver('');
      setPaper({ id: read });
      haptic('soft');
      return true;
    }
    const thing = r?.trace(x, y);
    if (!thing) return false;
    haptic('soft');
    // the shelf waits for her book, and only she can say that it's done
    if (thing === 'shelf') { if (her) ask(SHELF.ask, [SHELF.yes, SHELF.no], ['~book', SHELF.later]); else tell(SHELF.later); return true; }
    // it's the day, so this is how it starts
    if (offer?.part && [...offer.part.wait, ...offer.part.due].some((t) => !t.startsWith('-'))) { start(offer); return true; }
    if (thing === 'strand') return pull();
    if (sheetOf(tales, thing)) { setGuest(null); setOver(''); setPaper({ id: thing }); return true; }
    const say = touched(tales, state, thing);
    if (!say) return false;
    if (!say.startsWith('~')) { tell(words(say)); return true; }
    whisper(say);
    return true;
  };

  const sheet = paper && sheetOf(tales, paper.id);
  const turned = (n: number, isBack: boolean) => {
    if (!sheet) return;
    setMine((x) => ({ ...x, [sheet.id]: n }));
    const clue = clueOf(tales, sheet.id);
    if (!her) return;
    const fresh = !!clue && isBack && !state.season?.clues?.[clue.id]?.at;
    void update((x) => { const y = touchedSheet(x, sheet.id, n); return fresh ? solved(y, clue!.id) : y; });
    if (fresh) quick(clue!);
  };

  // ---- the window, tonight
  const scene = useCallback((id: string, then?: () => void) => {
    const r = room.current;
    if (!r) return then?.();
    busy(16_000);
    tell('');
    const go = () => r.pass(() => { back(); then?.(); });
    // out of the way, with his back to it
    if (r.spot() === 'near' || r.spot() === 'doze') go();
    else r.go('bowl', 'sit', go);
    void id;
  }, [room, busy, tell, back]);
  const night = her && ready && room.current ? tonight(tales, state, now.hour ?? 0) : undefined;
  const nightId = night?.id;
  useEffect(() => {
    if (!nightId || !free) return;
    const id = setTimeout(() => {
      if (!begin(true)) return;
      void update((x) => passed(x, nightId, today));
      scene(nightId);
    }, 4000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nightId, free]);

  // ---- a word to the wise
  const hint = her && ready && !now.low && !nightId ? nudge(tales, state, today) : undefined;
  const key = hint && `${hint.clue.id}${hint.nudge.day}`;
  useEffect(() => {
    if (!hint || !free) return;
    const id = setTimeout(() => {
      if (!begin()) return;
      const { nudge: x, clue, days } = hint, say = words(x.say).replace('{n}', String(days));
      if (x.lift && clue.sheet) setPaper({ id: clue.sheet, lift: `${x.who ? `${x.who}: ` : ''}“${say}”` });
      else if (x.who) { tell(''); setGuest({ who: x.who, say, then: x.then && words(x.then) }); busy(20_000); }
      else { tell(say); busy(60_000); }
      void update((st) => nudged(st, clue.id, today));
    }, 6000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, free]);

  // ---- a hard day: there would have been something, and it can wait
  const held = her && ready ? season(tales, state, now).held : undefined;
  const wait = held && stories(tales).find((s) => s.flat().includes(held))?.flat().find((t) => t.part.low)?.part.low;
  const waited = state.season?.low === today;
  useEffect(() => {
    if (!wait || waited || !free) return;
    const id = setTimeout(() => {
      if (!begin()) return;
      tell(words(wait));
      busy(60_000);
      void update((x) => ({ ...x, season: { ...x.season, low: today } }));
    }, 7000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wait, waited, free]);

  // ---- from the chapter to a day of theirs
  const lead = her && ready ? bridge(tales, state, offer, today) : undefined;
  useEffect(() => {
    if (!lead || !free) return;
    const id = setTimeout(() => { tell(words(lead)); busy(90_000); }, 1200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead, free]);

  // ---- the day after
  const asks = her && ready && !now.low ? morning(tales, state, now) : undefined;
  const asksId = asks?.id;
  useEffect(() => {
    if (!asks || !free) return;
    const id = setTimeout(() => {
      if (!begin(true)) return;
      ask(words(asks.say), asks.chips.map(words), asks.then);
      void update((x) => passed(x, asks.id, today));
    }, 3000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asksId, free]);

  const visitor = guest && (
    <button type="button" className={`fk-bubble fk-guest${guest.small ? ' fk-small' : ''}`} lang="en" dir="ltr" onClick={() => setGuest(guest.then ? { who: guest.who, say: guest.then } : null)}>
      {guest.who && <b>{guest.who}</b>}
      <span aria-live="polite">{guest.say}</span>
    </button>
  );
  const mark = sheet && clueOf(tales, sheet.id), close = () => { setPaper(null); setOver(''); };
  const reading = sheet?.picks ? <Choosing key={`${sheet.id}${paper!.lift ?? ''}`} sheet={sheet} found={!!mark && (her ? !!state.season?.clues?.[mark.id]?.at : !!mine[sheet.id])} lift={paper!.lift} over={over} onFound={() => turned(1, true)} onClose={close} /> : sheet && <Turning key={`${sheet.id}${paper!.lift ?? ''}`} sheet={sheet} touched={her ? state.season?.sheets?.[sheet.id] ?? 0 : mine[sheet.id] ?? 0} lift={paper!.lift} over={over} onTouch={turned} onClose={close} />;
  return { touch, whisper, visitor, reading, open: !!paper || !!guest, watch: { night: (id: string, then: () => void) => scene(id, then), sheet: (id: string) => setPaper({ id }) } };
}
