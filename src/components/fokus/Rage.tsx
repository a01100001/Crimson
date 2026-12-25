'use client';
// He puts up with being poked for a while, and then he doesn't. This keeps his
// temper, starts one of eleven scenes and draws what ends up on the glass.
import { useCallback, useEffect, useRef, useState } from 'react';
import '@/fokus/yard/yard.css';
import type { Thing } from '@/fokus/stage/poke';
import type { Cue } from '@/fokus/stage/rage';
import { loadTemper, saveTemper, type RageId, type Temper } from '@/fokus/temper';
import { hear } from '@/fokus/yard/noises';
import { burst, haptic } from '@/lib/fx';
import type { Strings } from '@/i18n/en';
import type { Room } from './room';

type Say = (keys: [string, number][]) => { text: string } | null;
const AFTER: Partial<Record<Cue, string>> = { flag: 'flag', sock: 'sock', soot: 'jam' };
/** what each thing costs, if you ask him */
const PRICE: Record<Thing, [string, string]> = {
  lamp: ['Lamp, startled', '4.00'], bed: ['Bed, dent disturbed', '11.50'], yarn: ['Yarn, tangled further', '7.20'], shield: ['Shield, breathed on', '9.99'], jars: ['Jar, picked up and judged', '3.40'], pot: ['Soup, fingered', '18.00'], stand: ['Armour, fingerprints', '26.00'],
  scorpion: ['Scorpion, woken', '80.00'], bench: ['Screw, missing', '0.02'], bowl: ['Bowl, stared into', '2.00'], sill: ['Trophy, demoted', '14.00'], poster: ['Poster, stroked', '5.00'], door: ['Door, implied', '6.00'], rug: ['Rug, lifted, admin seen', '45.00'],
};

const Eyes = () => (
  <svg className="rg-eyes" viewBox="0 0 124 44" aria-hidden="true">
    {[30, 94].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="24" rx="21" ry="17" fill="#fdfaff" /><circle cx={x} cy="25" r="12" fill="#a4552c" /><circle cx={x} cy="25" r="7" fill="#17131a" /><circle cx={x - 4} cy="21" r="2.6" fill="#fff" />
        <path d={`M${x - 23} 20 Q${x} ${x < 60 ? 14 : 10} ${x + 23} ${x < 60 ? 22 : 12} L${x + 23} 0 L${x - 23} 0Z`} fill="#d9d5e2" transform={x < 60 ? undefined : `matrix(-1 0 0 1 ${2 * x} 0)`} />
      </g>
    ))}
  </svg>
);
const Paw = ({ at }: { at: [number, number, number] }) => (
  <svg className="rg-paw" style={{ left: `${at[0]}%`, top: `${at[1]}%`, rotate: `${at[2]}deg` }} viewBox="0 0 74 74" aria-hidden="true">
    <g fill="#2a2430"><ellipse cx="37" cy="49" rx="18" ry="15" />{[[15, 30], [29, 17], [46, 17], [60, 30]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="7.4" ry="9.4" />)}</g>
  </svg>
);

export function useRage(o: { room: React.RefObject<Room | null>; say: Say; tell: (t: string) => void; busy: (ms: number) => void; back: () => void; gentle: () => boolean; s: Strings }) {
  const temper = useRef<Temper | null>(null);
  const last = useRef(o);
  last.current = o;
  const [id, setId] = useState<RageId | null>(null);
  const [on, setOn] = useState<ReadonlySet<string>>(new Set());
  const [tapes, setTapes] = useState<number[]>([]);
  const [paws, setPaws] = useState<[number, number, number][]>([]);
  const touched = useRef<Thing[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const live = useRef(true);
  const raging = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => { live.current = true; const t = timers.current; return () => { live.current = false; t.forEach(clearTimeout); }; }, []);
  const add = (k: string) => setOn((x) => new Set(x).add(k));
  const drop = (k: string) => setOn((x) => { const n = new Set(x); n.delete(k); return n; });
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(() => live.current && f(), ms));
  const jolt = (el: Element | null | undefined, c: string, ms: number) => { if (!el) return; el.classList.remove(c); void (el as HTMLElement).offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), ms); };

  const speak = (key: string) => { const l = last.current.say([[key, 1]]); if (l) last.current.tell(l.text); };
  const cue = useCallback((c: Cue, which: RageId) => {
    if (!live.current) return;
    const page = root.current?.parentElement;
    switch (c) {
      case 'servo': case 'charge': case 'click': case 'whoosh': case 'boom': hear(c); break;
      case 'flag': hear('toot'); later(500, () => speak('rage.cannon.flag')); break;
      case 'sock': hear('boom'); hear('splat'); haptic('pop'); add('sock'); later(3600, () => drop('sock')); later(700, () => speak('rage.cannon.sock')); break;
      case 'soot': hear('boom'); haptic('pop'); add('soot'); jolt(page, 'rg-shake', 700); later(4000, () => drop('soot')); break;
      case 'fog': add('fog'); hear('whoosh'); later(1100, () => hear('rub')); later(2100, () => hear('rub')); break;
      case 'shutter': add('shutter'); hear('shutter'); later(720, () => { haptic('pop'); jolt(page, 'rg-shake', 300); }); break;
      case 'dark': add('dark'); hear('click'); break;
      case 'clank': add('flash'); hear('clatter'); later(450, () => drop('flash')); break;
      case 'visor': hear('bonk'); break;
      case 'tape': hear('tape'); setTapes((x) => (x.length < 4 ? [...x, x.length] : x)); break;
      case 'bill': last.current.tell(''); add('bill'); hear('till'); break;
      case 'muffle': hear('muffled'); jolt(page, 'rg-shake', 1300); break;
      case 'thud': hear('thud'); haptic('pop'); jolt(page, 'rg-shake', 400); break;
      case 'after': speak('rage.pillow.after'); break;
      case 'tap': {
        hear('pop'); haptic('tap');
        setPaws((x) => [...x.slice(-6), [16 + Math.random() * 68, 24 + Math.random() * 56, Math.random() * 60 - 30]]);
        // now he knows what buttons are
        const all = [...document.querySelectorAll('.fk-actions .chip, .nav button, .topbar button, .topbar h1')];
        if (all.length) jolt(all[Math.floor(Math.random() * all.length)], 'rg-jolt', 520);
        break;
      }
      case 'say2': speak(which === 'cannon' ? 'rage.cannon.jam' : which === 'armour' ? 'rage.armour.visor' : 'rage.faint.up'); break;
      case 'end':
        raging.current = false;
        setId(null);
        setPaws([]);
        ['fog', 'dark', 'flash'].forEach(drop);
        setOn((x) => (x.has('shutter') ? new Set([...x, 'up']) : x));
        later(600, () => { drop('shutter'); drop('up'); });
        later(24_000, () => { drop('bill'); setTapes([]); });
        temper.current?.calm();
        // the bill is on top of whatever he says, so he waits to be paid
        if (which !== 'bill') speak('poke.calm');
        last.current.back();
        break;
    }
  }, []);
  // the flag and the sock have their own words, so "say2" only counts for the jam
  const start = useCallback((next: RageId, variant?: number) => {
    if (raging.current) return;
    raging.current = true;
    const t = (temper.current ??= loadTemper());
    const v = variant ?? saveTemper(t, next);
    setId(next);
    setTapes([]);
    drop('bill');
    speak(`rage.${next}`);
    haptic('heartbeat');
    last.current.busy(24_000);
    let told = false;
    last.current.room.current?.rage(next, v, (c) => { if (AFTER[c] && AFTER[c] !== 'jam') told = true; if (c === 'say2' && told) return; cue(c, next); });
  }, [cue]);

  /** She touched one of his things. */
  const touch = useCallback((n: Thing) => {
    if (raging.current) return;
    const t = (temper.current ??= loadTemper());
    const { busy, room, say, tell, gentle } = last.current;
    haptic('soft');
    drop('bill');
    touched.current = [n, ...touched.current.filter((x) => x !== n)].slice(0, 3);
    busy(20_000);
    if (gentle()) {
      t.calm();
      const l = say([['poke.soft', 1]]);
      if (l) tell(l.text);
      room.current?.play('hug');
      return;
    }
    const mood = t.touch(Date.now());
    if (mood === 'rage') return start(t.next());
    hear(mood === 'cross' ? 'bonk' : 'pat');
    const l = say(mood === 'cross' ? [['poke.cross', 1]] : [[`poke.${n}`, 2], ['poke.any', 1]]);
    if (l) tell(l.text);
    room.current?.play(mood === 'cross' ? 'shout' : (['shrug', 'point', 'startle', 'point'] as const)[Math.floor(Math.random() * 4)]);
  }, [start]);

  const s = o.s;
  const cut = () => o.room.current?.calm();
  const items = touched.current.length ? touched.current : (['lamp', 'rug'] as Thing[]);
  const glass = (
    <div ref={root} className="rg" lang="en" dir="ltr">
      {on.has('flash') && <div className="rg-flash" />}
      {on.has('sock') && (
        <svg className="rg-sock" viewBox="0 0 120 130" aria-hidden="true">
          <path d="M34 6h40v62c0 8 6 12 16 16 14 5 24 12 22 26-2 13-14 16-34 16H56c-14 0-22-10-22-24z" fill="#c23a44" stroke="#4a1a24" strokeWidth="5" strokeLinejoin="round" />
          <path d="M34 20h40M34 40h40M34 60h40" stroke="#fdfaff" strokeWidth="9" /><path d="M96 92c10 4 16 10 15 19-1 8-8 12-17 14-6-10-6-23 2-33z" fill="#fdfaff" stroke="#4a1a24" strokeWidth="4" /><circle cx="50" cy="104" r="8" fill="#8f2a3a" />
        </svg>
      )}
      {on.has('soot') && <div className="rg-soot">{[[18, 22, 26], [78, 18, 18], [30, 74, 20], [84, 66, 30], [60, 12, 12], [10, 52, 14]].map(([x, y, r]) => <i key={x} style={{ left: `${x}%`, top: `${y}%`, width: r, height: r }} />)}</div>}
      {on.has('fog') && (
        <>
          <div className="rg-fog"><svg viewBox="0 0 300 200" role="img" aria-label="NO."><path pathLength={1} d="M40 160V44L126 158V40" /><path pathLength={1} d="M208 44c-32 0-48 26-48 58s16 58 48 58 46-26 46-58-14-58-46-58" /><path pathLength={1} d="M282 158l1 1" /></svg></div>
          <button type="button" className="rg-btn" lang={undefined} onClick={() => { hear('rub'); drop('fog'); }}>{s.fokus.wipe}</button>
        </>
      )}
      {on.has('shutter') && (
        <div className={`rg-shut${on.has('up') ? ' rg-up' : ''}`}>
          <div className="rg-sign"><b>CLOSED</b><span>due to fingers. Back when you’ve got manners.</span></div>
          <div className="rg-slot"><Eyes /></div>
          <button type="button" className="rg-btn" style={{ position: 'absolute' }} onClick={() => { hear('pat'); cut(); }}>{s.fokus.shutterUp}</button>
        </div>
      )}
      {on.has('dark') && <div className="rg-dark"><Eyes /><button type="button" className="rg-btn" style={{ position: 'absolute' }} onClick={() => { hear('click'); drop('dark'); cut(); }}>{s.fokus.lightsOn}</button></div>}
      {tapes.map((i) => (
        <button key={i} type="button" className="rg-tape" aria-label={s.fokus.peel} style={{ top: ['16%', '64%', '40%', '80%'][i], rotate: ['-9deg', '7deg', '-3deg', '-12deg'][i] }} onClick={() => { hear('tape'); haptic('tap'); setTapes((x) => x.filter((k) => k !== i)); }}>
          {'DO NOT TOUCH  ●  THAT MEANS YOU  ●  '.repeat(4)}
        </button>
      ))}
      {paws.map((p, i) => <Paw key={`${i}${p[0]}`} at={p} />)}
      {on.has('bill') && (
        <div className="rg-bill" lang={undefined}>
          <h3>{s.fokus.billTitle}</h3>
          {items.map((n) => <div key={n} lang="en"><span>{PRICE[n][0]}</span><i /><span>{PRICE[n][1]}</span></div>)}
          <div lang="en"><span>Emotional damage</span><i /><span>912.00</span></div>
          <div lang="en"><span>Paper for this bill</span><i /><span>0.30</span></div>
          <p>{s.fokus.billTotal}</p>
          <button type="button" onClick={(e) => { burst(e.currentTarget, 'hearts', 12); drop('bill'); speak('poke.calm'); }}>{s.fokus.billPay}</button>
        </div>
      )}
    </div>
  );
  return { touch, start, glass, raging, id };
}
