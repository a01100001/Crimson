'use client';
// She walks through his garden herself, and later further than that. One finger
// anywhere is a stick, a tap is "go there", and one large button does whatever
// can be done where she stands.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '@/fokus/walk/walk.css';
import { haptic, reducedMotion } from '@/lib/fx';
import { NAV_ICONS } from '@/lib/content';
import { thing } from '@/fokus/yard/farm';
import { hear } from '@/fokus/yard/noises';
import type { Px } from '@/fokus/yard/px';
import { outdoors, sceneAt } from '@/fokus/yard/plan';
import { mini } from '@/fokus/walk/mini';
import type { Folk, Land, Say, Want } from '@/fokus/walk/place';
import { favour, finished, freshWalk, give, have, heard as listened, idles, known, meet, missing, newsOf, nights, over, pickUp, seeds, total, turn, unlock, wantOf, work, type WalkSave } from '@/fokus/walk/save';
import { Walk as Stroll, type Near } from '@/fokus/walk/walk';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { loadYard } from './Yard';

interface Props {
  lands: Land[];
  /** how she looks; the words for it are at the top of fokus/walk/people.ts */
  her: string;
  save?: WalkSave;
  onSave: (s: WalkSave) => void;
  /** today, as a date */
  day: string;
  rain?: boolean;
  onClose: () => void;
  /** for the preview: the light, and which of his activities */
  scene?: { season?: 'spring' | 'summer' | 'autumn' | 'winter'; hour?: number };
  only?: string;
}

const SEEN = 330, KEY = 'fk-walk-near';
const readNear = () => { try { const n = Number(localStorage.getItem(KEY)); return n >= 0.4 && n <= 4 ? n : 1; } catch { return 1; } };
const fill = (t: string, o: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(o[k] ?? ''));

/** one of the small pictures, enlarged by whole pixels */
export function Pic({ px, k = 2 }: { px: Px; k?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext?.('2d');
    if (!g || typeof ImageData === 'undefined') return;
    const d = new ImageData(px.w, px.h);
    d.data.set(new Uint8ClampedArray(px.d.buffer));
    g.putImageData(d, 0, 0);
  }, [px]);
  return <canvas ref={ref} width={px.w} height={px.h} aria-hidden="true" style={{ width: px.w * k, height: px.h * k, imageRendering: 'pixelated', flex: 'none' }} />;
}
const Item = ({ id, k }: { id: string; k?: number }) => <Pic px={thing(`item:${id}`, 'summer')} k={k} />;

/** a thing that he has something to say about */
const LOOK: Folk = { id: 'fox', name: 'Foküs', look: '', at: [0, 0], face: 'r', act: '', hello: [], hands: [], wants: [], later: [], news: [], idle: [], idleAt: {}, shy: [] };
interface Talk { f: Folk; say: Say[]; i: number; want?: Want; then?: () => void }

export function Walk({ lands, her, save: from, onSave, day, rain = false, onClose, scene, only }: Props) {
  const { s } = useApp(), w = s.fokus.walk;
  const [save, setSave] = useState<WalkSave>(() => turn(from ?? freshWalk(day), day));
  const now = useRef(save);
  const land = lands.find((l) => l.id === save.place) ?? lands[0];
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), walk = useRef<Stroll | null>(null);
  const [near, setNear] = useState<Near | null>(null), [talk, setTalk] = useState<Talk | null>(null), [sheet, setSheet] = useState<'' | 'bag' | 'map' | 'seeds'>('');
  const [heard, setHeard] = useState<{ t: string; who?: string } | null>(null), [got, setGot] = useState<{ t: string; item?: string } | null>(null);
  const [name, setName] = useState(land.name), [how, setHow] = useState(!Object.keys(from?.folk ?? {}).length), [stick, setStick] = useState<{ x: number; y: number; a: number; b: number } | null>(null);
  const [line, setLine] = useState<'' | 'wait' | 'pull'>(''), [sat, setSat] = useState(false), [ride, setRide] = useState('');
  const bed = useRef(0), fit = useRef<() => void>(() => undefined), idle = useRef<Record<string, number>>({});
  const busy = !!talk || !!sheet || !!ride, quiet = useRef(busy);
  quiet.current = busy;
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const soon = (k: string, ms: number, fn: () => void) => { clearTimeout(timers.current[k]); timers.current[k] = setTimeout(fn, ms); };
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const keep = useRef(onSave);
  keep.current = onSave;
  const put = useCallback((n: WalkSave) => { now.current = n; setSave(n); walk.current?.know(n); keep.current(n); }, []);
  const tell = useCallback((t: string, who?: string) => { setHeard({ t, who }); soon('hear', 2400 + t.length * 60, () => setHeard(null)); }, []);
  const gain = useCallback((t: string, item?: string) => { setGot({ t, item }); soon('got', 2300, () => setGot(null)); }, []);
  /** "two dates", in the words of the place that they come from */
  const words = useCallback((item: string, n = 1): string => { for (const l of [land, ...lands]) { const x = l.items[item]; if (x) return n === 1 ? x[0] : `${n} ${x[1]}`; } return item; }, [land, lands]);

  // ---- a new day while she is out
  useEffect(() => { if (now.current.day !== day) put(turn(now.current, day)); }, [day, put]);
  const opened = useRef<() => void>(() => undefined);
  // the bus may have got its breath back overnight
  useEffect(() => { soon('open', 3600, () => opened.current()); }, [day]);

  // ---- the picture
  const look = JSON.stringify(scene ?? {});
  useEffect(() => {
    const el = canvas.current, root = box.current;
    if (!el || !root) return;
    const reduced = reducedMotion(), g = el.getContext?.('2d') ?? null;
    let gone = false, raf = 0, last = 0, owed = 0, img: ImageData | undefined;
    const at = sceneAt(new Date()), light = { season: at.season, hour: at.hour, ...(JSON.parse(look) as object) };
    const span = [land.box.x1 - land.box.x0, land.box.y1 - land.box.y0];
    let near_ = readNear();
    const paint = () => { const y = walk.current; if (!y || !g || !img) return; img.data.set(new Uint8ClampedArray(y.draw().d.buffer)); g.putImageData(img, 0, 0); };
    const size = () => {
      const dpr = Math.min(4, window.devicePixelRatio || 1), W = root.clientWidth * dpr, H = root.clientHeight * dpr;
      const base = Math.max(1, Math.round(Math.sqrt(W * H) / SEEN)), low = Math.max(1, Math.ceil(W / span[0]), Math.ceil(H / span[1])), high = Math.max(low, base * 3);
      const k = Math.max(low, Math.min(high, Math.round(base * near_)));
      zoom.current = (by) => { const n = Math.max(low, Math.min(high, k + by)); if (n === k) return false; near_ = n / base; try { localStorage.setItem(KEY, String(near_)); } catch { /* private mode */ } size(); return true; };
      now_.current = k;
      const w_ = Math.max(60, Math.ceil(W / k)), h_ = Math.max(60, Math.ceil(H / k)), old = walk.current;
      if (old && old.w === w_ && old.h === h_) return;
      el.width = w_; el.height = h_; el.style.width = `${(w_ * k) / dpr}px`; el.style.height = `${(h_ * k) / dpr}px`;
      if (g && typeof ImageData !== 'undefined') img = new ImageData(w_, h_);
      if (old) { old.resize(w_, h_); paint(); return; }
      const y = new Stroll(w_, h_, { ...light, rain: rain && !land.season, reduced, place: land, her }, now.current);
      walk.current = y;
      y.onNear = (n) => { setNear(n); if (y.sitting === null) setSat(false); };
      y.onReach = (n) => act.current(n);
      y.onNote = (i) => { const n = land.notes[i], id = `${land.id}|${i}`; if (now.current.notes.includes(id)) return; const v = { ...now.current, notes: [...now.current.notes, id] }; put(v); tell(n.text, 'Foküs'); };
      y.onShy = (f) => { const n = idle.current[f.id] ?? 0; idle.current[f.id] = n + 1; if (!quiet.current && f.idle.length) tell(f.idle[n % f.idle.length], f.name); };
      paint();
    };
    size();
    // in the garden he has things to do, and she can watch
    if (land.id === 'garden') void loadYard().then((l) => {
      const y = walk.current;
      if (gone || !y) return;
      y.onSay = (t, who) => { if (!quiet.current && y.speaking) tell(t, who ?? 'Foküs'); };
      const t = sceneAt(new Date());
      y.start(l.find((a) => a.id === only) ?? outdoors(l, t.date, t.minutes), !reduced && !only);
    });
    const frame = (n: number) => {
      raf = 0;
      if (gone || document.hidden) return;
      owed += last ? Math.min(100, n - last) : 16;
      last = n;
      if (owed >= 31) { const y = walk.current; if (y) { if (quiet.current) y.stick = [0, 0]; y.update(Math.min(0.08, owed / 1000)); if (y.float) setLine(y.biting ? 'pull' : 'wait'); else setLine(''); } owed = 0; paint(); }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && !gone && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    wake();
    fit.current = size;
    const seen = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(size);
    seen?.observe(root);
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', wake);
    return () => { gone = true; cancelAnimationFrame(raf); seen?.disconnect(); window.removeEventListener('resize', size); document.removeEventListener('visibilitychange', wake); walk.current = null; };
  }, [land, her, rain, look, only, put, tell]);

  useEffect(() => { setName(land.name); soon('name', 3200, () => setName('')); }, [land]);
  useEffect(() => { if (how) soon('how', 9000, () => setHow(false)); }, [how]);

  // ---- things that she can do
  const open = useCallback(() => {
    const [n, l] = unlock(now.current, lands);
    if (!l) return;
    put(n);
    hear('tada'); haptic('success');
    gain(fill(w.opens, { where: l.name }));
  }, [lands, put, gain, w.opens]);
  opened.current = open;
  /** the story of this place is over */
  const close = useCallback(() => {
    if (now.current.been.includes(`end:${land.id}`)) return;
    put(over(now.current, land));
    hear('tada'); haptic('success');
    if (land.plot) gain(fill(w.theEnd, { title: land.plot }));
  }, [land, put, gain, w.theEnd]);
  const chat = useCallback((f: Folk) => {
    const st = now.current, k = known(st, land, f), want = wantOf(st, land, f);
    hear('peep');
    if (land.hush && f.id !== 'fox') { setTalk({ f, say: [{ text: '…' }, { who: 'fox', text: land.hush }], i: 0 }); return; }
    if (!k.met) {
      setTalk({ f, say: f.hello.length ? f.hello : [{ text: '…' }], i: 0, then: () => {
        put(meet(now.current, land, f));
        for (const [i, n] of f.hands) { walk.current?.pop(i); gain(fill(w.got, { what: words(i, n) }), i); }
        if (want) setTalk({ f, say: want.ask, i: 0, want });
      } });
      return;
    }
    const news = newsOf(st, land, f);
    if (news) { setTalk({ f, say: news.say, i: 0, then: () => { put(listened(now.current, land, f, news.since)); if (news.end) close(); } }); return; }
    if (want) { setTalk({ f, say: want.ask, i: 0, want }); return; }
    const n = idle.current[f.id] ?? (Number(st.day.slice(-2)) || 0);
    idle.current[f.id] = n + 1;
    const some = idles(st, land, f);
    if (some.length) setTalk({ f, say: [{ ...splitWho(some[n % some.length]) }], i: 0 });
  }, [land, put, gain, words, close, w.got]);
  const hand = useCallback((t: Talk) => {
    const n = favour(now.current, land, t.f);
    if (!n || !t.want) return;
    const want = t.want;
    put(n);
    hear('stamp'); haptic('success');
    walk.current?.hearts(t.f.id);
    setTalk({ f: t.f, say: want.thanks, i: 0, then: () => {
      for (const [i, c] of want.gets) { walk.current?.pop(i); gain(fill(w.got, { what: words(i, c) }), i); }
      if (finished(now.current, land) && !now.current.been.includes(`done:${land.id}`)) { put({ ...now.current, been: [...now.current.been, `done:${land.id}`] }); tell(w.done, 'Foküs'); }
      if (want.end) close();
      soon('open', want.end ? 2600 : want.gets.length ? 2300 : 200, open);
    } });
  }, [land, put, gain, tell, words, open, close, w.got, w.done]);
  const grow = useCallback((i: number, seed?: string) => {
    const before = now.current, y = walk.current, n = work(before, i, seed), p = before.plots[i];
    y?.doing(p && p.s < 3 ? 'water' : 'pick', p && p.s < 3 ? 1 : 0.6);
    hear(!p ? 'dig' : p.s >= 3 ? 'pop' : 'pour');
    if (p && p.s >= 3) { y?.pop(p.k); gain(fill(w.got, { what: words(p.k, 2) }), p.k); }
    else if (p) gain(w.tomorrow);
    put(n);
  }, [put, gain, words, w.got, w.tomorrow]);
  const act = useRef<(n: Near) => void>(() => undefined);
  act.current = (n) => {
    const y = walk.current;
    if (!y || quiet.current) return;
    haptic('soft');
    setHow(false);
    y.halt(); y.turnTo(n);
    if (n.k === 'folk') chat(n.f);
    else if (n.k === 'item') { y.doing('pick', 0.45); y.pop(n.item, n.at[0], n.at[1] + 20); gain(fill(w.got, { what: words(n.item) }), n.item); put(pickUp(now.current, land, n)); }
    else if (n.k === 'plot') { if (n.job === 'plant' && seeds(now.current).length > 1) { bed.current = n.i; setSheet('seeds'); } else if (n.job !== 'wait') grow(n.i); else gain(w.tomorrow); }
    else if (n.k === 'fish') y.cast(n.i);
    else if (n.k === 'seat') { y.sit(n.i); setSat(true); const by = y.folk.find((f) => Math.hypot(f.at[0] - y.me.x, f.at[1] - y.me.y) < 52 && f.id !== 'fox'); if (by) { hear('lullaby'); for (let i = 0; i < 4; i++) soon(`heart${i}`, 700 + i * 1500, () => walk.current?.sitting !== null && walk.current?.hearts(by.id)); } }
    else if (n.k === 'look') {
      const x = land.looks[n.i], id = `look|${land.id}|${x.at}|${x.when ?? ''}`, q = idle.current[id] ?? 0;
      idle.current[id] = q + 1;
      setTalk({ f: LOOK, say: x.say[q % x.say.length].map((y) => (y.who || y.pick ? y : { ...y, who: 'fox' })), i: 0, then: () => { if (!now.current.notes.includes(id)) put({ ...now.current, notes: [...now.current.notes, id] }); } });
    }
    else if (n.k === 'bus') setSheet('map');
    else onClose();
  };
  const pull = () => {
    const y = walk.current;
    if (!y?.float) return;
    const r = y.pull(), f = land.fish.find((q) => Math.hypot(q.at[0] - y.me.x, q.at[1] - y.me.y) < 26) ?? land.fish[0];
    setLine('');
    if (r !== 'got') return tell(r === 'early' ? w.early : w.late, 'Foküs');
    let x = Math.random() * f.bag.reduce((a, [, n]) => a + n, 0);
    const [item] = f.bag.find(([, n]) => (x -= n) < 0) ?? f.bag[0];
    haptic('success');
    y.pop(item); y.doing('hold', 0.9);
    gain(fill(w.got, { what: words(item) }), item);
    put(give(now.current, item, 1));
  };
  const travel = (l: Land) => {
    setSheet(''); setRide(l.name); setNear(null); hear('toot'); setHeard(null);
    const slow = !reducedMotion();
    soon('off', slow ? 650 : 100, () => put({ ...now.current, place: l.id, been: [...new Set([...now.current.been, l.id])] }));
    soon('ride', slow ? 1500 : 500, () => setRide(''));
  };
  const next = () => {
    if (!talk) return;
    if (talk.i + 1 < talk.say.length) return setTalk({ ...talk, i: talk.i + 1 });
    if (talk.want && talk.say === talk.want.ask) return;
    const t = talk.then; setTalk(null); t?.();
  };
  const choose = (reply: string) => { if (!talk) return; const say = [...talk.say]; say.splice(talk.i, 1, splitWho(reply)); setTalk({ ...talk, say }); };

  // ---- fingers
  const zoom = useRef<(by: number) => boolean>(() => false), now_ = useRef(1);
  const fingers = useRef(new Map<number, { x: number; y: number }>()), drag = useRef({ x: 0, y: 0, far: 0, apart: 0, two: false });
  const apart = () => { const [a, b] = [...fingers.current.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const push = (x: number, y: number) => { const d = Math.hypot(x, y), k = d > 48 ? 48 / d : 1; if (walk.current) walk.current.stick = [(x * k) / 48, (y * k) / 48]; return [x * k, y * k]; };
  const down = (e: React.PointerEvent) => {
    if (quiet.current) return;
    if (!fingers.current.size) drag.current = { x: e.clientX, y: e.clientY, far: 0, apart: 0, two: false };
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size === 2) { drag.current.two = true; drag.current.apart = apart(); push(0, 0); setStick(null); }
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const p = fingers.current.get(e.pointerId), d = drag.current;
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (d.two) { if (fingers.current.size < 2 || !d.apart) return; const a = apart(), q = a / d.apart, k = now_.current; if (q > (k + 0.6) / k) { if (zoom.current(1)) d.apart = a; } else if (q < (k - 0.6) / k && zoom.current(-1)) d.apart = a; return; }
    const x = e.clientX - d.x, y = e.clientY - d.y;
    d.far = Math.max(d.far, Math.hypot(x, y));
    if (d.far < 9) return;
    // the ring comes along when the thumb goes far
    const l = Math.hypot(x, y); if (l > 66) { d.x += (x / l) * (l - 66); d.y += (y / l) * (l - 66); }
    const [a, b] = push(e.clientX - d.x, e.clientY - d.y);
    setStick({ x: d.x, y: d.y, a, b }); if (how) setHow(false);
  };
  const up = (e: React.PointerEvent) => {
    const had = fingers.current.delete(e.pointerId), d = drag.current;
    if (!had || fingers.current.size) return;
    push(0, 0); setStick(null);
    const y = walk.current, r = canvas.current?.getBoundingClientRect();
    if (e.type !== 'pointerup' || d.two || d.far >= 9 || !y || !r || quiet.current) return;
    if (y.float) return pull();
    const k = r.width / y.w || 1;
    y.go((e.clientX - r.left) / k, (e.clientY - r.top) / k);
  };

  // ---- a keyboard walks as well
  const doIt = () => { if (talk) return next(); if (sheet) return; if (walk.current?.float) return pull(); if (sat) { walk.current?.rise(); return setSat(false); } if (near) act.current(near); };
  const keys = useRef({ doIt, esc: () => undefined as void });
  keys.current = { doIt, esc: () => (talk ? setTalk(null) : sheet ? setSheet('') : onClose()) };
  useEffect(() => {
    const held = new Set<string>(), dir: Record<string, [number, number]> = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
    const go = () => { const v = [...held].reduce((p, k) => [p[0] + dir[k][0], p[1] + dir[k][1]], [0, 0]); if (walk.current) walk.current.stick = [v[0], v[1]]; };
    const dn = (e: KeyboardEvent) => { if (e.key === 'Escape') keys.current.esc(); else if (dir[e.key]) { held.add(e.key); if (!quiet.current) { e.preventDefault(); go(); } } else if ((e.key === ' ' || e.key === 'Enter' || e.key === 'e') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); keys.current.doIt(); } else if (e.key === '+' || e.key === '=') zoom.current(1); else if (e.key === '-') zoom.current(-1); };
    const kup = (e: KeyboardEvent) => { if (dir[e.key]) { held.delete(e.key); go(); } };
    const root = box.current, o = document.body.style.overflow;
    // Safari on an iPhone: no swipe back to the page before, no magnifying glass
    const still = (e: TouchEvent) => { const t = e.touches[0]; if (e.target === canvas.current || (t && (t.clientX < 22 || t.clientX > innerWidth - 22) && !(e.target as Element).closest('button'))) e.preventDefault(); };
    root?.addEventListener('touchstart', still, { passive: false });
    document.addEventListener('keydown', dn); document.addEventListener('keyup', kup);
    document.body.style.overflow = 'hidden';
    root?.focus();
    return () => { root?.removeEventListener('touchstart', still); document.removeEventListener('keydown', dn); document.removeEventListener('keyup', kup); document.body.style.overflow = o; };
  }, []);

  const label = !near ? '' : near.k === 'folk' ? fill(w.talk, { who: near.f.name }) : near.k === 'item' ? fill(w.pick, { what: words(near.item) }) : near.k === 'plot' ? (near.job === 'plant' ? w.plant : near.job === 'reap' ? w.reap : w.water) : near.k === 'fish' ? w.fish : near.k === 'seat' ? w.sit  : near.k === 'look' ? fill(w.look, { what: land.looks[near.i].what }) : near.k === 'bus' ? w.bus : w.door;
  const cur = talk?.say[talk.i], ask = !!talk?.want && talk.say === talk.want.ask && talk.i === talk.say.length - 1;
  const goods = Object.entries(save.bag).filter(([, n]) => n > 0), at = lands.indexOf(land);
  const season = scene?.season ?? sceneAt(new Date()).season;

  return createPortal(
    <div ref={box} className="wk" role="dialog" aria-modal="true" aria-label={w.name} tabIndex={-1} onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} role="img" aria-label={land.name} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {stick && <div className="wk-stick" style={{ left: stick.x, top: stick.y }}><i style={{ transform: `translate(${stick.a}px,${stick.b}px)` }} /></div>}
      {name && !talk && <div key={name} className="wk-name" lang="en">{name}</div>}
      <div className="wk-top">
        <div className="wk-hear" lang="en" dir="ltr" aria-live="polite">
          {got && <p key={got.t} className="wk-got">{got.item && <Item id={got.item} />}{got.t}</p>}
          {heard && !talk && <p key={heard.t}>{heard.who && <b>{heard.who}</b>}{heard.t}</p>}
        </div>
        <div className="wk-col">
          <button type="button" className="wk-sq" onClick={onClose} aria-label={s.fokus.yardIn}><Icon d={NAV_ICONS.close} /></button>
          <button type="button" className="wk-sq" onClick={() => setSheet('bag')} disabled={busy} aria-label={w.bag}><Icon d="M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2" />{goods.length > 0 && <span className="wk-n">{goods.reduce((a, [, n]) => a + n, 0)}</span>}</button>
          <button type="button" className="wk-sq" onClick={() => setSheet('map')} disabled={busy} aria-label={w.map}><Icon d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" /></button>
        </div>
      </div>
      {how && !busy && !stick && <div className="wk-how">{w.how}</div>}
      {!busy && (line ? <button type="button" className={`wk-act${line === 'pull' ? ' wk-now' : ''}`} onClick={pull}>{line === 'pull' ? w.pull : w.wait}</button>
        : sat ? <button type="button" className="wk-act" onClick={() => { walk.current?.rise(); setSat(false); }}>{w.stand}</button>
          : near && <button key={label} type="button" className="wk-act" onClick={() => act.current(near)}>{near.k === 'item' && <Item id={near.item} />}{label}</button>)}
      {talk && cur && (cur.pick || ask ? <div className="wk-talk">{bubble()}</div> : <button type="button" className="wk-talk" onClick={next} aria-label={w.next}>{bubble()}</button>)}
      {sheet && (
        <div className="wk-sheet" onClick={(e) => { if (e.target === e.currentTarget) setSheet(''); }}>
          <section>
            <header><h2>{sheet === 'map' ? w.map : sheet === 'bag' ? w.bag : w.whichSeed}</h2><button type="button" className="wk-sq" onClick={() => setSheet('')} aria-label={w.close}><Icon d={NAV_ICONS.close} /></button></header>
            {sheet === 'bag' && (goods.length ? <ul className="wk-bag" lang="en">{goods.map(([i, n]) => <li key={i}><Item id={i} k={3} />{words(i, n)}</li>)}</ul> : <p>{w.bagEmpty}</p>)}
            {sheet === 'seeds' && <ul className="wk-bag" lang="en">{seeds(save).map((k) => <li key={k} style={{ padding: 0, border: 0 }}><button type="button" onClick={() => { setSheet(''); grow(bed.current, k); }}><Item id={k} k={3} />{words(`seed:${k}`, have(save, `seed:${k}`))}</button></li>)}</ul>}
            {sheet === 'map' && <>
              <ol className="wk-map">{lands.map((l, i) => {
                const on = save.open.includes(l.id), m = missing(save, lands, l), z = nights(save, lands, l), prev = lands[i - 1], all = total(l), n = Math.min(all, save.stamps[l.id] ?? 0);
                if (!on && !save.open.includes(prev.id)) return null;
                return (
                  <li key={l.id}>
                    <span className="wk-pic">{on ? <Pic px={mini(l, season)} k={1} /> : <span className="wk-fog" aria-hidden="true">?</span>}</span>
                    <div>
                      <h3 lang="en">{on ? l.name : '…'}</h3>
                      {on && l.plot && <p className="wk-plot" lang="en">{l.plot}{save.been.includes(`end:${l.id}`) && <b> {w.theEndShort}</b>}</p>}
                      {on ? <><div className="wk-stamps" role="img" aria-label={fill(w.stamps, { n, of: all })}>{Array.from({ length: all }, (_, q) => <i key={q} className={q < n ? 'on' : undefined} />)}</div>{l === land ? <p>{w.here}</p> : <button type="button" onClick={() => travel(l)}>{w.go}</button>}</> : <p>{m === 0 ? null : m === 1 ? fill(w.short1, { where: prev.name }) : fill(w.short, { n: m, where: prev.name })}{z > 0 && <><br />{z === 1 ? w.night1 : fill(w.nights, { n: z })}</>}</p>}
                    </div>
                  </li>
                );
              })}</ol>
              {at >= 0 && save.open.length === lands.length && <p>{w.more}</p>}
            </>}
          </section>
        </div>
      )}
      {ride && <div className="wk-iris" lang="en">{ride}</div>}
    </div>,
    document.body,
  );

  function bubble() {
    if (!talk || !cur) return null;
    const who = cur.who === 'fox' ? 'Foküs' : cur.who === 'all' ? '' : cur.who ?? talk.f.name, want = talk.want;
    return (
      <span className={`wk-box${cur.who === 'fox' || talk.f.id === 'fox' ? ' wk-fox' : ''}${cur.who === 'all' ? ' wk-all' : ''}`} key={`${talk.i}${cur.text}`} style={{ display: 'block' }} lang="en" dir="ltr">
        <b>{who}</b>
        <p aria-live="polite">{cur.text}</p>
        {cur.pick && <span className="wk-pick">{cur.pick.map((c) => <button key={c.label} type="button" onClick={() => choose(c.reply)}>{c.label}</button>)}</span>}
        {ask && want && <><span className="wk-want"><Item id={want.item} />{words(want.item, want.n)}<span style={{ marginInlineStart: 'auto' }}>{fill(w.has, { n: Math.min(want.n, have(save, want.item)), of: want.n })}</span></span>
          <span className="wk-two"><button type="button" onClick={() => setTalk(null)}>{w.later}</button><button type="button" className="wk-yes" disabled={have(save, want.item) < want.n} onClick={() => hand(talk)}>{fill(w.give, { what: words(want.item, want.n) })}</button></span></>}
        {!cur.pick && !ask && <span className="wk-more" aria-hidden="true">▼</span>}
      </span>
    );
  }
}
const splitWho = (t: string): Say => { const m = /^(fox|all): (.*)$/.exec(t) ?? /^\{([^}]+)\} (.*)$/.exec(t); return m ? { who: m[1], text: m[2] } : { text: t }; };
