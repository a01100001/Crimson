'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CARD, FAVOURS, ROWS, wordsOf, type Row } from '../cards';
import { think } from '../bot';
import { apply, attacks, canTrap, power, deal, lanes, legal, MAX_PLAYS, needs, other, stuck, sum, SWAPS, swaps, type Ev, type Move, type Side, type Table, type War } from '../engine';
import { Director, DUO_TIME, rowAt } from '../director';
import { sfx, setSound, setTune } from '../stage/sound';
import { Stage } from '../stage/stage';
import { WORLDS } from '../stage/worlds';
import { FOX, say } from '../words';
import { isNight } from '../night';
import { BigCard, RowMark, SmallCard, uiWords, type Look } from './CardFace';
import { Deck } from './Deck';
import { DuoShow } from './DuoShow';
import { SkyMark } from './SkyMark';
import { Portrait } from './Portrait';

export interface Match { id: string; seed: number; first: Side; world: number; at: string; bot?: boolean; final?: boolean; /** which cards were in the box when it began */ ed?: number; /** what they both brought */ war?: War; moves: Move[] }
export interface BoardProps {
  match: Match; me: Side; names: [string, string]; look: Look;
  /** how many moves this phone has already shown */
  seen: number; onSeen?: (n: number) => void; onMove: (m: Move, n: number) => void; onBack: () => void; onAgain?: () => void;
  /** a match that ended while this phone was looking */
  onOver?: (won: Side) => void;
  /** two of them turned out to know each other */
  onDuo?: (id: string) => void;
  favours: string[]; sound: boolean; onSound: (v: boolean) => void;
}
const pickOne = (l: string[]) => l[Math.floor(Math.random() * l.length)];
const Candle = ({ on }: { on: boolean }) => <svg viewBox="0 0 16 28" className={`kg-candle${on ? ' kg-lit' : ''}`} aria-hidden="true">{on && <path className="kg-flame" d="M8 1Q13 7 8 11Q3 7 8 1Z" />}<path className="kg-wax" d="M4 13h8v13H4Z" /></svg>;

export function Board({ match, me, names, look: given, seen, onSeen, onMove, onBack, onAgain, onOver, onDuo, favours, sound, onSound }: BoardProps) {
  // a match from before the lanes shows its cards the way they were then
  const look: Look = useMemo(() => ({ ...given, rules: match.war?.rules === 2 ? 2 : 1 }), [given, match.war?.rules]);
  const s = uiWords(look.lang), them = other(me), foe = names[them];
  const cv = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), dir = useRef<Director | null>(null), done = useRef(0), table = useRef<Table>(deal(match.seed, match.first, match.ed ?? 1, match.war)), running = useRef(false), live = useRef(true);
  const [view, setView] = useState<Table>(table.current), [busy, setBusy] = useState(true), [sel, setSel] = useState<string | null>(null), [aim, setAim] = useState<{ card: string; row: Row; night?: true } | null>(null), [asking, setAsking] = useState(false);
  const [banner, setBanner] = useState<{ a: string; b?: string; k?: number } | null>(null), [bubble, setBubble] = useState(''), [info, setInfo] = useState<string | null>(null), [ended, setEnded] = useState(false), [swap, setSwap] = useState<number[]>([]), [again, setAgain] = useState(false), [hide, setHide] = useState<string | null>(null), [peek, setPeek] = useState<string[] | null>(null), [duo, setDuo] = useState<string | null>(null), [outside, setOutside] = useState(false), [fav, setFav] = useState<string | undefined>(), [recap, setRecap] = useState(false);
  /** with the lanes: who's about to go for somebody, and whose graveyard is open */
  const [striker, setStriker] = useState<number | null>(null), [choosing, setChoosing] = useState(false), [grave, setGrave] = useState<Side | null>(null);
  const [seenRows, setSeenRows] = useState<[number, number]>([2, 5]), [whole, setWhole] = useState(false), drag = useRef<{ y: number; x: number; far: boolean } | null>(null);
  const world = WORLDS[match.world % WORLDS.length], moves = match.moves;

  const chat = useCallback((k: keyof typeof FOX) => { if (!match.bot) return; const l = pickOne(FOX[k]); setBubble(l); setTimeout(() => live.current && setBubble((b) => (b === l ? '' : b)), 3600); }, [match.bot]);
  const onEvent = useRef<(e: Ev) => void>(() => undefined);
  onEvent.current = (e) => {
    if (e.e === 'turn' && e.side === me && !e.after.left[them]) { setBanner({ a: s.yourTurn }); setTimeout(() => live.current && setBanner((b) => (b?.a === s.yourTurn ? null : b)), 1100); }
    if (e.e === 'round') { const mine = e.won === me; setBanner({ a: say(e.won === 'draw' ? s.roundDraw : mine ? s.roundWon : s.roundLost, { n: e.after.rounds.length }), b: `${e.sums[me]} : ${e.sums[them]}` }); setTimeout(() => live.current && setBanner(null), 2500); if (e.after.over === undefined) chat('round'); }
    if (e.e === 'play' && e.side === them && Math.random() < 0.28) chat('play'); if (e.e === 'leave' && e.side === them) chat('leave');
    if (e.e === 'took' && e.side === them) { setBanner({ a: e.from === 'hand' ? s.tookHand : s.tookGrave }); setTimeout(() => live.current && setBanner(null), 2800); }
    if (e.e === 'peek') { if (e.side === me) setPeek(e.cards); else { setBanner({ a: s.peeked }); setTimeout(() => live.current && setBanner(null), 2600); } }
    if (e.e === 'duo') { setDuo(e.duo); onDuo?.(e.duo); setTimeout(() => live.current && setDuo(null), DUO_TIME * 1000); }
    if (e.e === 'over') { setEnded(true); if (e.won !== 'draw') { chat(e.won === me ? 'lost' : 'won'); onOver?.(e.won); } sfx(e.won === me ? 'yay' : 'trombone'); }
  };

  // the stage
  useEffect(() => {
    live.current = true; const el = cv.current; if (!el?.getContext?.('2d') || typeof Path2D === 'undefined') { return () => { live.current = false; }; }
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, st = new Stage(el, { calm }); st.world = world; st.names = s.layers; st.sign = s.busyRow.toUpperCase(); stage.current = st; dir.current = new Director(st, (t) => live.current && setView(t), (e) => live.current && onEvent.current(e)); dir.current.me = me;
    const ro = new ResizeObserver(() => st.resize()); ro.observe(el); st.resize(); st.start(); void document.fonts?.ready.then(() => live.current && st.resize()); setTune(world);
    const eye = setInterval(() => setSeenRows((o) => { const n = st.seen; return o[0] === n[0] && o[1] === n[1] ? o : n; }), 180);
    return () => { live.current = false; clearInterval(eye); ro.disconnect(); st.stop(); stage.current = null; dir.current = null; };
    // a match never changes its world or its sides
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.id]);
  useEffect(() => { setSound(sound); return () => setSound(false); }, [sound]);

  // moves come in from here, from the other phone and from the fox, all the same way
  const latest = useRef(moves); latest.current = moves;
  const pump = useCallback(async () => {
    if (running.current) return; running.current = true; setBusy(true);
    try {
      while (live.current && done.current < latest.current.length) {
        const old = done.current < seen, m = latest.current[done.current++], r = apply(table.current, m); table.current = r.table;
        if (old || !dir.current) { if (done.current >= Math.min(seen, latest.current.length)) { dir.current?.reset(r.table); setView(r.table); if (r.table.over !== undefined) setEnded(true); } }
        else { if (latest.current.length - seen > 1 && r.table.turn === me && !match.bot) setRecap(true); await dir.current.run(r.events); setView(r.table); }
        onSeen?.(done.current);
      }
      if (!latest.current.length) { dir.current?.reset(table.current); if (match.bot) chat('start'); }
    } finally { running.current = false; }
    setRecap(false); if (!live.current) return; setBusy(false);
    const t = table.current; if (match.bot && t.over === undefined && t.turn === them) { const m = think(t, { care: 0.8, rand: Math.random, night: isNight() }); setTimeout(() => live.current && onMove(m, done.current), t.ready[them] ? 650 : 200); }
  }, [chat, match.bot, me, onMove, onSeen, seen, them]);
  useEffect(() => { void pump(); }, [moves.length, pump]);

  const t = view, mine = t.turn === me && !busy && t.over === undefined, free = t.left[them], canPlay = mine && t.ready[me] && (t.plays < MAX_PLAYS || free), need = useMemo(() => (aim ? needs(t, me, aim.card, aim.night) : undefined), [aim, t, me]), openRows = (c: string) => (CARD[c].row === 'any' ? ROWS : [CARD[c].row as Row]).filter((r) => r !== t.shut[me]);
  const move = (m: Move) => { if (!legal(table.current, m, me)) return; setStriker(null); setChoosing(false); setSel(null); setAim(null); setInfo(null); setAsking(false); setHide(null); setAgain(false); setSwap([]); setBusy(true); onMove(m, done.current); };
  // the clock on the wall is read once, when the card's picked up, and then it's written down with the move
  const put = (card: string, row: Row) => { const dark = CARD[card].skill === 'oncemore' && isNight() ? { night: true as const } : {}; if (needs(t, me, card, !!dark.night)) { setAim({ card, row, ...dark }); setSel(null); } else move({ t: 'play', card, row, ...dark }); };

  // what can be picked, and which rows are lit
  useEffect(() => {
    const st = stage.current; if (!st) return; const hits = striker !== null ? hitsFrom(striker) : undefined, ready = !need && !sel && striker === null && canStrike ? new Set(strikes.map((x) => x.unit)) : undefined;
    st.picking = !!need?.units || !!hits; for (const a of st.actors) a.pick = !!need?.units?.includes(Number(a.uid)) || !!hits?.includes(Number(a.uid)) || !!ready?.has(Number(a.uid));
    const c = sel ? CARD[sel] : null; st.hot = need?.rows ? need.rows.map((r) => rowAt(r, false)) : c ? (c.row === 'any' ? ROWS : [c.row]).filter((r) => r !== t.shut[me]).map((r) => rowAt(r, (c.skill !== 'guest' || lanes(t)))) : [];
    st.fit = whole || !!need;
    if (c && !need) st.home();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, need, t, whole, me, striker, busy]);
  const tap = (ev: React.PointerEvent) => {
    const st = stage.current, r = cv.current!.getBoundingClientRect(); if (!st) return; if (busy) { st.rate = 3; return; }
    const [x, y] = st.toMap(ev.clientX - r.left, ev.clientY - r.top), a = st.at(x, y), row = st.land.rows.findIndex((q) => y >= q.y0 && y < q.y1);
    if (aim && need) { if (need.units && a?.pick) move({ t: 'play', ...aim, unit: Number(a.uid) }); else if (need.rows) { const k = need.rows.find((q) => rowAt(q, false) === row); if (k) move({ t: 'play', ...aim, on: k }); } return; }
    if (sel && canPlay) { const c = CARD[sel], k = openRows(sel).find((q) => rowAt(q, (c.skill !== 'guest' || lanes(t))) === row); if (k) return put(sel, k); }
    if (striker !== null) { if (a?.pick) move({ t: 'attack', unit: striker, target: Number(a.uid) }); else setStriker(null); return; }
    if (a && canStrike && !sel && strikes.some((x) => String(x.unit) === a.uid)) { sfx('tap'); setStriker(Number(a.uid)); stage.current?.home(); return; }
    if (a) { const u = t.field.find((q) => String(q.uid) === a.uid); if (u) setInfo(u.card); } else if (whole && row >= 0) { setWhole(false); st.focus(row); } else setSel(null);
  };
  // a finger that moves is looking round the map; one that doesn't is choosing something
  const down = (ev: React.PointerEvent) => { drag.current = { x: ev.clientX, y: ev.clientY, far: false }; ev.currentTarget.setPointerCapture?.(ev.pointerId); };
  const slide = (ev: React.PointerEvent) => { const d = drag.current; if (!d) return; if (!d.far && Math.abs(ev.clientY - d.y) < 7) return; d.far = true; stage.current?.pan(ev.clientY - d.y); d.y = ev.clientY; };
  const up = (ev: React.PointerEvent) => { const d = drag.current; drag.current = null; if (d && !d.far) tap(ev); };
  const strikes = mine ? attacks(t, me) : [], canStrike = strikes.length > 0, hitsFrom = (uid: number) => strikes.filter((x) => x.unit === uid).map((x) => x.target), strikeRow = striker !== null ? t.field.find((u) => u.uid === striker)?.row : undefined;
  const picks = lanes(t) && mine ? (striker !== null ? hitsFrom(striker) : need?.units ? need.units : choosing ? [...new Set(strikes.map((x) => x.unit))] : null) : null;
  const LAYERS: [Row, Side][] = [['court', them], ['tower', them], ['mud', them], ['mud', me], ['tower', me], ['court', me]];

  const bar = (side: Side) => (
    <div className={`kg-bar${side === me ? ' kg-mine' : ''}${t.turn === side && t.over === undefined ? ' kg-now' : ''}`}>
      <span className="kg-who" dir="auto">{side === me ? names[me] : foe}</span>
      <span className="kg-candles" aria-label={say(s.candles, { n: t.candles[side] })}><Candle on={t.candles[side] > 0} /><Candle on={t.candles[side] > 1} /></span>
      {side !== me && <span className="kg-count" aria-label={say(s.hand, { n: t.hands[side].length })}><i />{t.hands[side].length}</span>}
      {t.left[side] && <span className="kg-left">{s.left}</span>}
      {side === me && own?.traps[them] && <span className="kg-left kg-snared" title={s.trapTheirs}>{s.trapped}</span>}
      {side !== me && !!own?.seen[me].length && t.over === undefined && <button type="button" className="kg-left kg-peeped" aria-label={s.peekTitle} onClick={() => setPeek(own.seen[me])}><svg viewBox="0 0 24 24"><path d="M2 12Q12 2 22 12Q12 22 2 12Z" /><circle cx="12" cy="12" r="3.500" /></svg></button>}
      {own?.grave && <button type="button" className="kg-grave" aria-label={say(s.grave, { n: own.grave[side].length })} onClick={() => setGrave(side)}><svg viewBox="0 0 24 24"><path d="M5 21V10a7 7 0 0 1 14 0v11ZM3 21h18" /></svg>{own.grave[side].length}</button>}
      <span className="kg-sum" key={sum(t, side)} aria-label={`${sum(t, side)} ${s.points}`}>{sum(t, side)}</span>
    </div>
  );
  const toss = (n: number) => <div className="kg-grid">{hand.map((c, i) => <SmallCard key={`${c}${i}`} id={c} look={look} i={i} state={swap.includes(i) ? 'out' : undefined} onHold={() => setInfo(c)} onPick={() => { sfx('tap'); setSwap(swap.includes(i) ? swap.filter((x) => x !== i) : swap.length < n ? [...swap, i] : swap); }} />)}</div>;
  const own = t.own, hand = t.hands[me], toSwap = swaps(t, me), late = own && !lanes(t) ? Math.min(toSwap, own.piles[me].length) : 0, canHide = (c: string) => canPlay && ROWS.some((row) => legal(t, { t: 'trap', card: c, row }, me)), openFav = FAVOURS.filter((c) => favours.includes(c.id));
  const status = t.over !== undefined ? '' : busy ? (recap ? s.away : ' ') : t.turn !== me ? (match.bot ? say(s.theirTurn, { name: foe }) : say(s.waiting, { name: foe })) : strikeRow ? say(s.attackPick, { row: s.rows[strikeRow] }) : choosing ? s.attackWho : aim ? (need?.rows ? s.aimRow : CARD[aim.card].skill === 'otherhand' ? s.aimAny : need?.units?.every((x) => t.field.find((u) => u.uid === x)?.side === me) ? s.aimMine : need?.units?.some((x) => t.field.find((u) => u.uid === x)?.side === me) ? s.aimAny : s.aimTheirs) : free ? say(s.hintFree, { name: foe }) : stuck(t, me) ? s.busyAll : t.shut[me] ? say(s.busyNote, { row: s.rows[t.shut[me]!] }) : own?.traps[them] ? s.trapTheirs : own?.traps[me] ? say(s.trapMine, { row: s.rows[own.traps[me]!.row] }) : lanes(t) ? s.attackHint : s.hint;

  return (
    <div className="kg kg-play" style={{ '--kg-bg': world.ui.bg, '--kg-panel': world.ui.panel, '--kg-text': world.ui.text, '--kg-accent': world.ui.accent } as React.CSSProperties}>
      <header className="kg-top">
        <button type="button" className="kg-round" aria-label={s.back} onClick={onBack}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7l7 7" /></svg></button>
        {bar(them)}
        <button type="button" className="kg-round" aria-label={s.sound} aria-pressed={sound} onClick={() => onSound(!sound)}><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9Z" />{sound ? <path d="M16 9q3 3 0 6M18.500 6q6 6 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}</svg></button>
      </header>
      <div className="kg-field">
        <nav className="kg-rail" aria-label={s.map}>
          {LAYERS.map(([r, sd], i) => <button key={i} type="button" className={`kg-layer kg-l-${r}${i > 2 ? ' kg-my' : ''}${i >= seenRows[0] && i <= seenRows[1] ? ' kg-seen' : ''}`} aria-label={`${s.rows[r]}, ${sd === me ? names[me] : foe}: ${sum(t, sd, r)}`} onClick={() => { setWhole(false); stage.current?.focus(i); }}><RowMark row={r} /><b key={sum(t, sd, r)}>{sum(t, sd, r)}</b></button>)}
          <button type="button" className="kg-layer kg-eye" aria-pressed={whole} aria-label={s.map} onClick={() => setWhole(!whole)}><svg viewBox="0 0 24 24">{whole ? <path d="M9 3v6H3M15 21v-6h6M9 9L3 3M15 15l6 6" /> : <path d="M14 3h7v7M10 21H3v-7M21 3l-7 7M3 21l7-7" />}</svg></button>
        </nav>
        <div className="kg-view">
        <canvas ref={cv} onPointerDown={down} onPointerMove={slide} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} role="img" aria-label={`${names[me]} ${sum(t, me)}, ${foe} ${sum(t, them)}`} />
        {bubble && <div className="kg-bubble" role="status"><Portrait id="fokus" tint="tower" live className="kg-face" zoom={1.5} /><span>{bubble}</span></div>}
        {own?.sky && <button type="button" className="kg-out-there" aria-label={`${s.skyTitle}: ${s.sky[own.sky]}`} onClick={() => setOutside(true)}><SkyMark sky={own.sky} /></button>}
        {match.final && <span className="kg-final">{s.finalNow}</span>}
        {banner && <div className="kg-banner" role="status" key={banner.a}><b>{banner.a}</b>{banner.b && <span dir="ltr">{banner.b}</span>}</div>}
        </div>
      </div>
      <footer className="kg-bottom">
        {bar(me)}
        <div className="kg-line"><span aria-live="polite">{status}</span>
          {busy && t.over === undefined && t.field.length > 0 && <button type="button" className="kg-btn kg-thin" onClick={() => { if (stage.current) stage.current.rate = 3; }}>{s.skip}</button>}
          {aim && <button type="button" className="kg-btn kg-thin" onClick={() => setAim(null)}>{s.cancel}</button>}
          {choosing && striker === null && <button type="button" className="kg-btn kg-thin" onClick={() => setChoosing(false)}>{s.cancel}</button>}
          {striker !== null && <><button type="button" className="kg-btn kg-thin" onClick={() => setStriker(null)}>{s.cancel}</button><button type="button" className="kg-btn kg-thin" onClick={() => { const u = t.field.find((x) => x.uid === striker); setStriker(null); if (u) setInfo(u.card); }}>{s.lookAt}</button></>}
          {mine && t.ready[me] && !aim && striker === null && !choosing && (<>{canStrike && <button type="button" className="kg-btn kg-hot" onClick={() => { sfx('tap'); setSel(null); setChoosing(true); }}>{s.attack}</button>}{legal(t, { t: 'end' }, me) && <button type="button" className="kg-btn" onClick={() => move({ t: 'end' })}>{s.end}</button>}{late > 0 && t.plays === 0 && <button type="button" className="kg-btn kg-thin" onClick={() => { setSel(null); setSwap([]); setAgain(true); }}>{say(s.swapLater, { n: late })}</button>}<button type="button" className="kg-btn kg-thin" onClick={() => setAsking(true)}>{s.leave}</button></>)}
        </div>
        {/* the lanes: whoever can be picked, down here where a thumb can reach them, as well as up on the table */}
        {picks && <div className="kg-picks" role="group" aria-label={status}>{picks.map((x) => { const u = t.field.find((q) => q.uid === x); if (!u) return null; return <button key={x} type="button" className="kg-pickone" aria-label={`${wordsOf(u.card, look.names, look.words).name}, ${power(t, u)}`} onClick={() => { sfx('tap'); if (striker !== null) move({ t: 'attack', unit: striker, target: x }); else if (aim) move({ t: 'play', ...aim, unit: x }); else { setChoosing(false); setStriker(x); } }}><SmallCard id={u.card} look={look} still /><b>{power(t, u)}</b></button>; })}</div>}
        <div className={`kg-hand${canPlay ? '' : ' kg-off'}`} style={{ '--n': hand.length } as React.CSSProperties}>{t.ready[me] && !picks && hand.map((c, i) => <SmallCard key={`${c}${i}`} id={c} look={look} i={i} state={sel === c ? 'up' : undefined} onPick={() => { sfx('tap'); setAim(null); setSel(sel === c ? null : c); }} onHold={() => setInfo(c)} />)}</div>
      </footer>

      {sel && (
        <div className="kg-tray"><button type="button" className="kg-x" aria-label={s.close} onClick={() => setSel(null)}>×</button>
          <BigCard id={sel} look={look} onOpen={() => { setInfo(sel); setSel(null); }} note={lanes(t) ? undefined : CARD[sel].skill === 'guest' ? s.guestNote : !openRows(sel).length ? say(s.busyNote, { row: s.rows[t.shut[me]!] }) : CARD[sel].skill === 'oncemore' ? (isNight() ? s.awake : s.asleep) : undefined}>
            {canPlay && <div className="kg-btns">{openRows(sel).map((r) => <button key={r} type="button" className="kg-btn" onClick={() => put(sel, r)}>{say(s.put, { row: s.rows[r] })}</button>)}{canHide(sel) && <button type="button" className="kg-btn kg-thin" onClick={() => { setHide(sel); setSel(null); }}>{s.trap}</button>}</div>}
          </BigCard>
        </div>
      )}
      {info && <Deck ids={hand.includes(info) ? hand : t.field.some((u) => u.card === info) ? [...new Set(t.field.map((u) => u.card))] : [info]} at={info} look={look} onClose={() => setInfo(null)}>{(id) => canPlay && hand.includes(id) && <div className="kg-btns"><button type="button" className="kg-btn" onClick={() => { setInfo(null); setSel(id); }}>{s.play}</button></div>}</Deck>}
      {duo && <DuoShow id={duo} look={look} onSkip={() => { setDuo(null); if (stage.current) stage.current.rate = 3; }} />}
      {outside && own?.sky && <div className="kg-cover" onClick={() => setOutside(false)}><div className="kg-sheet kg-ask" role="dialog" aria-modal="true"><h2>{s.skyTitle}</h2><p>{s.sky[own.sky]}</p><p>{s.skyBoth}</p><button type="button" className="kg-btn kg-wide" onClick={() => setOutside(false)}>{s.close}</button></div></div>}
      {grave !== null && own?.grave && <div className="kg-cover" onClick={() => setGrave(null)}><div className="kg-sheet kg-swap" role="dialog" aria-modal="true" aria-label={grave === me ? s.graveMine : say(s.graveTheirs, { name: foe })} onClick={(e) => e.stopPropagation()}><h2>{grave === me ? s.graveMine : say(s.graveTheirs, { name: foe })}</h2><p>{own.grave[grave].length ? s.graveBody : s.graveEmpty}</p><div className="kg-grid">{own.grave[grave].map((c, i) => <SmallCard key={c + i} id={c} look={look} i={i} onPick={() => { setGrave(null); setInfo(c); }} onHold={() => { setGrave(null); setInfo(c); }} />)}</div><button type="button" className="kg-btn kg-wide" onClick={() => setGrave(null)}>{s.close}</button></div></div>}
      {peek && !busy && <div className="kg-cover"><div className="kg-sheet kg-swap" role="dialog" aria-modal="true" aria-label={s.peekTitle}><h2>{s.peekTitle}</h2><p>{s.peekBody}</p><div className="kg-grid">{peek.map((c, i) => <SmallCard key={c + i} id={c} look={look} i={i} onPick={() => setInfo(c)} onHold={() => setInfo(c)} />)}</div><button type="button" className="kg-btn kg-wide" onClick={() => setPeek(null)}>{s.close}</button></div></div>}
      {hide && mine && <div className="kg-cover" onClick={() => setHide(null)}><div className="kg-sheet kg-swap" role="dialog" aria-modal="true" aria-label={s.trapTitle} onClick={(e) => e.stopPropagation()}><h2>{s.trapTitle}</h2><p>{say(s.trapBody, { n: CARD[hide].power })}</p><div className="kg-btns kg-rowpick">{ROWS.map((r) => <button key={r} type="button" className="kg-btn" onClick={() => move({ t: 'trap', card: hide, row: r })}><RowMark row={r} />{s.rows[r]}</button>)}</div><button type="button" className="kg-link" onClick={() => setHide(null)}>{s.cancel}</button></div></div>}
      {again && mine && <div className="kg-cover"><div className="kg-sheet kg-swap" role="dialog" aria-modal="true" aria-label={s.swapLaterTitle}><h2>{s.swapLaterTitle}</h2><p>{say(s.swapLaterBody, { n: late })}</p>{toss(late)}<div className="kg-btns"><button type="button" className="kg-btn" disabled={!swap.length} onClick={() => move({ t: 'swap', cards: swap.map((i) => hand[i]) })}>{s.swapGo}</button><button type="button" className="kg-btn kg-thin" onClick={() => { setAgain(false); setSwap([]); }}>{s.swapNo}</button></div></div></div>}
      {asking && <div className="kg-cover" onClick={() => setAsking(false)}><div className="kg-sheet kg-ask" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}><p>{s.leaveSure}</p><div className="kg-btns"><button type="button" className="kg-btn" onClick={() => move({ t: 'leave' })}>{s.leaveYes}</button><button type="button" className="kg-btn kg-thin" onClick={() => setAsking(false)}>{s.stay}</button></div></div></div>}
      {mine && !t.ready[me] && (
        <div className="kg-cover"><div className="kg-sheet kg-swap" role="dialog" aria-modal="true" aria-label={s.swapTitle}>
          <h2>{s.swapTitle}</h2>{own?.sky && <p className="kg-sky"><SkyMark sky={own.sky} /><span>{s.sky[own.sky]}</span></p>}<p>{say(lanes(t) ? s.swapLanes : own ? s.swapOwn : s.swapBody, { n: toSwap })}{own && toSwap > SWAPS ? ` ${s.swapSorry}` : ''}</p>
          {toss(toSwap)}
          {openFav.length > 0 && <><h3>{s.favourTitle}</h3><p>{s.favourBody}</p><div className="kg-grid">{openFav.map((c, i) => <SmallCard key={c.id} id={c.id} look={look} i={i} state={fav === c.id ? 'up' : fav ? 'dim' : undefined} onHold={() => setInfo(c.id)} onPick={() => { sfx('tap'); setFav(fav === c.id ? undefined : c.id); }} />)}</div></>}
          <button type="button" className="kg-btn kg-wide" onClick={() => move({ t: 'ready', swap: swap.map((i) => hand[i]), favour: fav })}>{s.start}</button>
        </div></div>
      )}
      {ended && t.over !== undefined && (
        <div className="kg-cover"><div className="kg-sheet kg-over" role="dialog" aria-modal="true">
          <Portrait id={t.over === me ? 'squire' : t.over === 'draw' ? 'duke' : 'dog'} tint={t.over === me ? 'favour' : 'court'} live act={t.over === me ? 'cheer' : 'idle'} className="kg-hero" />
          <h2>{t.over === 'draw' ? s.drawn : t.over === me ? s.won : s.lost}</h2>
          <p className="kg-score" dir="ltr">{t.rounds.map((r, i) => <span key={i} className={r.won === me ? 'kg-w' : r.won === 'draw' ? '' : 'kg-l'}>{r.sums[me]} : {r.sums[them]}</span>)}</p>
          <div className="kg-btns">{onAgain && <button type="button" className="kg-btn" onClick={onAgain}>{s.again}</button>}<button type="button" className="kg-btn kg-thin" onClick={onBack}>{s.back}</button></div>
        </div></div>
      )}
    </div>
  );
}
