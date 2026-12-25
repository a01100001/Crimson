'use client';
import { useEffect, useRef, useState } from 'react';
import { dateShort, fmt } from '@/i18n';
import { diffDays, isValidDate, toUTC, type ISODate } from '@/lib/dates';
import { burst, haptic, reducedMotion } from '@/lib/fx';
import { capsulesFor, elapsed, isReady, markSeen, saveNote, setCapsule, suggestStart, takeNoteBack, wasOpened, yearAfter, type Capsule } from '@/lib/letters';
import type { Role } from '@/lib/types';
import { useApp } from '../AppContext';
import { Ground, type GroundPhase } from './art';
import { Paper } from './Paper';
import { ringOther } from './ring';
import { hear } from './sounds';
import { Stage } from './Stage';
import { DeskTop, Sheetful, useAutosave } from './Writer';
import { wordsOf } from './words';

const other = (r: Role): Role => (r === 'tracker' ? 'partner' : 'tracker');
const useNames = () => { const { prefs } = useApp(); return { tracker: prefs.herName || 'Rima', partner: prefs.hisName || 'Ata' }; };
const useLong = () => { const { s } = useApp(); return (d: ISODate) => new Intl.DateTimeFormat(s.meta.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toUTC(d)); };
const played = (id: string) => { try { return localStorage.getItem(`dg-capsule-shut-${id}`) === '1'; } catch { return true; } };
const setPlayed = (id: string) => { try { localStorage.setItem(`dg-capsule-shut-${id}`, '1'); } catch { /* it plays again next time */ } };

function SetDay({ c, onDone }: { c?: Capsule; onDone?: () => void }) {
  const { vault, meta, today, lang } = useApp(), w = wordsOf(lang), long = useLong();
  const us = vault.list('fokusPack')[0]?.data.days?.us;
  const [day, setDay] = useState<ISODate>(() => c?.starts ?? (capsulesFor(vault, meta.role, today).some((x) => isReady(x, today)) ? today : suggestStart(today, us)));
  const ok = isValidDate(day) && day >= today;
  return (
    <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (!ok) return; hear('dig'); haptic('pop'); await setCapsule(vault, meta.role, day, c?.id); onDone?.(); }}>
      <label className="field"><span className="label">{w.capDay}</span><input className="input" type="date" min={today} value={day} onChange={(e) => setDay(e.target.value)} /></label>
      {ok && <span className="small">{fmt(w.capOpens, { date: long(yearAfter(day)) })}</span>}
      <button type="submit" className="btn" disabled={!ok}>{w.capBury}</button>
    </form>
  );
}

function NoteWriter({ c, onClose, onIn }: { c: Capsule; onClose: () => void; onIn: () => void }) {
  const { vault, meta, lang } = useApp(), w = wordsOf(lang), long = useLong();
  const [text, setText] = useState(c.notes[meta.role]?.text ?? ''), [ph] = useState(() => w.capPh[Math.floor(Math.random() * w.capPh.length)]);
  const auto = useAutosave(text, (v) => saveNote(vault, c.id, meta.role, v));
  const title = fmt(w.capNote, { date: long(c.opens) });
  return (
    <Stage label={title} onClose={onClose} className="lt-desk">
      <DeskTop onClose={onClose} state={auto.state} />
      <div className="lt-scroll">
        <h2>{title}</h2>
        <Sheetful label={title} placeholder={ph} value={text} onChange={(v) => { setText(v); auto.touch(v); }} />
        <button type="button" className="btn" disabled={!text.trim()} onClick={async () => { auto.done(); await saveNote(vault, c.id, meta.role, text, true); onIn(); }}>{w.capSeal}</button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>{w.later}</button>
      </div>
    </Stage>
  );
}

/** Is my note on the server too? It has to last a year, so she can see that it is. */
function Kept({ c }: { c: Capsule }) {
  const { vault, meta, version, lang } = useApp(), w = wordsOf(lang), id = c.notes[meta.role]?.id;
  const [waiting, setWaiting] = useState<boolean | undefined>();
  useEffect(() => {
    let on = true;
    const look = () => { if (id) void vault.waiting(id).then((x) => { if (on) setWaiting(x); }); };
    look();
    const t = setInterval(look, 2500);
    return () => { on = false; clearInterval(t); };
  }, [vault, id, version]);
  if (!id || waiting === undefined) return null;
  return <span className="small">{!vault.online ? w.capLocal : waiting ? w.capUnsent : w.capSafe}</span>;
}

/** Both notes, side by side. It has already come up by the time anybody gets here. */
export function OpenCapsule({ c, first, onClose }: { c: Capsule; first: boolean; onClose: () => void }) {
  const { vault, meta, lang, today } = useApp(), w = wordsOf(lang), names = useNames(), live = first && !reducedMotion();
  useEffect(() => {
    if (!first) return;
    markSeen(vault, meta.role, today, c.id);
    hear('paper');
    haptic('soft');
    // once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // the other one's comes first: that's the one they have been waiting for
  const order: Role[] = [other(meta.role), meta.role];
  return (
    <Stage label={w.capsule} onClose={onClose} className="lt-reading">
      <div className="lt-read">
        <p className="lt-loud">{w.capLoud}</p>
        {order.map((r, i) => {
          const note = c.notes[r];
          return note?.sealed ? <Paper key={r} tone={i as 0 | 1} head={fmt(w.capFrom, { name: names[r] })} text={note.text} live={live} wait={i * 900} /> : <p key={r} className="sub" style={{ textAlign: 'center' }}>{fmt(w.capNone, { name: names[r] })}</p>;
        })}
        <div className="lt-actions"><button type="button" className="btn" onClick={onClose}>{w.putAway}</button></div>
      </div>
    </Stage>
  );
}

function CapsuleCard({ c, onNext }: { c: Capsule; onNext?: () => void }) {
  const { vault, meta, today, lang, toast, s } = useApp(), w = wordsOf(lang), names = useNames(), long = useLong(), me = meta.role, them = names[other(me)];
  const [write, setWrite] = useState(false), [open, setOpen] = useState<null | 'first' | 'again'>(null), [move, setMove] = useState(false), [knock, setKnock] = useState(0), [line, setLine] = useState(''), [closing, setClosing] = useState(false);
  const box = useRef<HTMLDivElement>(null), said = useRef<number[]>([]);
  const mine = c.notes[me]?.sealed, theirs = c.notes[other(me)]?.sealed, ready = isReady(c, today), n = Number(!!mine) + Number(!!theirs), left = diffDays(today, c.opens);
  const shut = c.closed && !ready;
  // It goes into the ground once on each phone, for the one who came first as well.
  useEffect(() => {
    if (!shut || played(c.id)) return;
    setPlayed(c.id);
    if (reducedMotion()) return;
    setClosing(true);
    const t = ([[900, () => hear('paper')], [1500, () => { hear('lid'); }], [2900, () => { hear('thud'); haptic('pop'); }], [3500, () => hear('dig')], [5400, () => { haptic('success'); hear('glow'); }], [6600, () => setClosing(false)]] as [number, () => void][]).map(([ms, fn]) => setTimeout(fn, ms));
    box.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    return () => t.forEach(clearTimeout);
  }, [shut, c.id]);
  // On its day nobody has to dig: it comes up by itself, once on each phone, as soon as it is looked at.
  const upKey = `${c.id}^`, due = ready && n > 0, [up, setUp] = useState(() => wasOpened(upKey) || wasOpened(c.id) || reducedMotion()), [rising, setRising] = useState(false);
  useEffect(() => {
    if (!due) return;
    const seen = () => markSeen(vault, me, today, upKey);
    if (up) return seen();
    const el = box.current, t: ReturnType<typeof setTimeout>[] = [];
    const go = () => {
      setRising(true);
      ([[250, () => { hear('dig'); haptic('pop'); }], [1000, () => { hear('dig'); haptic('pop'); }], [1900, () => hear('slide')], [3000, () => hear('lid')], [3650, () => { hear('glow'); haptic('success'); burst(null, 'confetti', 34); }], [5900, () => { seen(); setUp(true); setRising(false); }]] as [number, () => void][]).forEach(([ms, fn]) => t.push(setTimeout(fn, ms)));
    };
    // not behind her back: a letter may be breaking open on top of it, or it is still below the fold
    const look = setInterval(() => {
      const r = el?.getBoundingClientRect();
      if (!r || document.querySelector('.lt-stage') || r.top > window.innerHeight * 0.75 || r.bottom < 0) return;
      clearInterval(look);
      go();
    }, 400);
    return () => { clearInterval(look); t.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due, up]);
  const phase: GroundPhase = closing ? 'closing' : shut ? 'shut' : due && up ? 'up' : rising ? 'rising' : ready ? 'ready' : 'open';
  const rap = () => {
    // every answer once before one comes back
    if (said.current.length >= w.no.length) said.current = said.current.slice(-1);
    const pool = w.no.map((_, i) => i).filter((i) => !said.current.includes(i)), i = said.current.length ? pool[Math.floor(Math.random() * pool.length)] : 0;
    said.current.push(i);
    setLine(w.no[i]); setKnock((k) => k + 1); haptic('pop'); hear('thud');
  };
  return (
    <div ref={box} className="card lt-capsule">
      <div className="lt-ground"><Ground phase={phase} g={elapsed(c, today)} day={today} notes={n} knock={knock} />{line && <span key={knock} className="lt-line" role="status">{line}</span>}</div>
      {ready ? (
        wasOpened(c.id) ? (
          <><span className="card-title">{long(c.starts)} → {long(c.opens)}</span><button type="button" className="btn btn-ghost" onClick={() => setOpen('again')}>{w.capAgain}</button>{onNext && <button type="button" className="btn" onClick={onNext}>{w.capNext}</button>}</>
        ) : (
          <>
            <span className="card-title" aria-live="polite">{due && !up ? w.capRising : w.capToday}</span>
            <span className="card-body">{w.capTodaySub}</span>
            {!mine && <><span className="card-body">{w.capYoursMissing}</span><button type="button" className="btn btn-ghost" onClick={() => setWrite(true)}>{c.notes[me]?.text ? w.capCarryOn : w.capWrite}</button></>}
            <button type="button" className="btn" disabled={!due || !up} onClick={() => setOpen('first')}>{w.capOpen}</button>
          </>
        )
      ) : shut ? (
        <>
          <span className="card-title">{fmt(w.capShut, { date: long(c.opens) })}</span>
          <span className="card-body">{left === 1 ? w.capSleep : fmt(w.capSleeps, { n: left })}</span>
          <button type="button" className="btn btn-ghost" onClick={rap}>{w.capTap}</button>
          <Kept c={c} />
        </>
      ) : (
        <>
          <span className="card-body">{mine ? fmt(w.capMineIn, { name: them }) : theirs ? fmt(w.capRoom, { name: them }) : fmt(w.capRoomEmpty, { date: long(c.opens) })}</span>
          {!mine && <button type="button" className="btn" onClick={() => setWrite(true)}>{c.notes[me]?.text ? w.capCarryOn : w.capWrite}</button>}
          {mine && <><Kept c={c} /><button type="button" className="link-btn small" onClick={() => void takeNoteBack(vault, c.id, me, today)}>{w.capTake}</button></>}
          {me === 'partner' && today < c.starts && <span className="small">{fmt(w.capSecret, { name: them, date: dateShort(s, c.starts) })}</span>}
          {!n && (move ? <SetDay c={c} onDone={() => setMove(false)} /> : me === 'partner' && <button type="button" className="link-btn small" onClick={() => setMove(true)}>{w.capMove}</button>)}
        </>
      )}
      {write && <NoteWriter c={c} onClose={() => setWrite(false)} onIn={() => {
        setWrite(false);
        haptic('success'); hear('paper'); toast(w.capIn);
        if (me === 'tracker' || today >= c.starts) void ringOther(vault, me, 'capsule');
      }} />}
      {open && <OpenCapsule c={c} first={open === 'first'} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function CapsulePart() {
  const { vault, meta, today, lang } = useApp(), w = wordsOf(lang), list = capsulesFor(vault, meta.role, today);
  const [next, setNext] = useState(false), [old, setOld] = useState<Capsule | null>(null);
  const now = list.filter((c, i) => i === 0 || (isReady(c, today) && !wasOpened(c.id))).reverse(), past = list.filter((c) => !now.includes(c));
  if (!list.length && meta.role === 'tracker') return null;
  const form = !list.length || next;
  return (
    <section className="stack" aria-label={w.capsule} style={{ gap: 12 }}>
      <div className="stack" style={{ gap: 4 }}><h2>{w.capsule}</h2>{form && <p className="sub">{list.length ? w.capSetHer : w.capSet}</p>}</div>
      {now.map((c) => <CapsuleCard key={c.id} c={c} onNext={c === list[0] && !next ? () => setNext(true) : undefined} />)}
      {form && <div className="card lt-capsule">{!list.length && <div className="lt-ground"><Ground phase="open" g={0} day={today} notes={0} /></div>}<SetDay onDone={() => setNext(false)} /></div>}
      {past.map((c) => <button key={c.id} type="button" className="list-item lt-old" onClick={() => setOld(c)}>{fmt(w.capOld, { year: c.starts.slice(0, 4) })}</button>)}
      {old && <OpenCapsule c={old} first={false} onClose={() => setOld(null)} />}
    </section>
  );
}
