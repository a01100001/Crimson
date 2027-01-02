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
import { inBox, openMail, SEALED, sealed, type Mail } from '@/fokus/walk/post';
import { dark, favour, finished, freshWalk, give, have, heard as listened, idles, known, meet, missing, newsOf, nights, over, pickUp, seeds, total, turn, unlock, wantOf, work, yet, type WalkSave } from '@/fokus/walk/save';
import { asking, begin, caseSave, crewDue, crewId, didJob, feed, forward, found, going, hungry, lacks, jobOf, lit, mark, marked, mayAsk, nameOf, open, ready, refuse, type Case, type Step } from '@/fokus/walk/saga';
import { Walk as Stroll, type Near } from '@/fokus/walk/walk';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { Sealed } from './Sealed';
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
  /** the long stories, and the one she has just said yes to */
  cases?: Case[]; begin?: boolean;
  /** what may come into the letterbox, and the letter that lies there on her first day */
  post?: Mail[]; letter?: string;
  /** opens straight at her book */
  book?: boolean;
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
/** `when` in a line: only if she went that way */
interface Talk { f: Folk; say: (Say & { when?: string })[]; i: number; want?: Want; then?: () => void; /** what giving it does, if it isn't one of his own wishes */ give?: () => void; /** one of these has to be the right one */ guess?: Step; /** what choosing does besides the answer: the number of the choice */ chose?: (n: number) => void }
/** a flag in the words of a choice: "Yes {kind}" */
const plain = (label: string) => label.replace(/\s*\{\w+\}/, ''), flagIn = (label: string) => /\{(\w+)\}/.exec(label)?.[1];
const NOTES = ['one', 'two', 'three', 'four'];
/** somebody says something as she goes by; and how long until somebody else may */
const HEAR = 46_000, EARS = 118;

export function Walk({ lands, her, save: from, onSave, day, rain = false, onClose, scene, only, cases = NO_CASES, post = NO_POST, letter, begin: go_, book: atBook }: Props) {
  const { s } = useApp(), w = s.fokus.walk;
  const [save, setSave] = useState<WalkSave>(() => { const s0 = turn(from ?? freshWalk(day), day), r = go_ ? ready(s0, cases, lands, day) : undefined; return r ? begin(s0, r.c) : s0; });
  const now = useRef(save);
  const land = lands.find((l) => l.id === save.place) ?? lands[0];
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), walk = useRef<Stroll | null>(null);
  const [near, setNear] = useState<Near | null>(null), [talk, setTalk] = useState<Talk | null>(null), [sheet, setSheet] = useState<'' | 'bag' | 'map' | 'seeds' | 'case' | 'lamp'>(atBook ? 'case' : ''), [puzzle, setPuzzle] = useState<{ k: 'tune' | 'order'; f: Folk; st: Step; hit: number[]; play: number } | null>(null);
  const g = going(save, cases), tale = useRef(g), along = !!g, spot = useRef<{ land: string; at: [number, number] } | null>(null);
  tale.current = g;
  const [near2, setNear2] = useState<{ id: string; t: string; who: string } | null>(null), said = useRef<HTMLParagraphElement>(null), talking = useRef<string>('');
  const blown = useRef(0);
  const [heard, setHeard] = useState<{ t: string; who?: string } | null>(null), [got, setGot] = useState<{ t: string; item?: string } | null>(null);
  const [name, setName] = useState(land.name), [how, setHow] = useState(!Object.keys(from?.folk ?? {}).length), [stick, setStick] = useState<{ x: number; y: number; a: number; b: number } | null>(null);
  const [line, setLine] = useState<'' | 'wait' | 'pull'>(''), [sat, setSat] = useState(false), [ride, setRide] = useState('');
  const [env, setEnv] = useState<'' | 'new' | 'old'>(sealed(save, letter) ? 'new' : ''), [mail, setMail] = useState<Mail | null>(null), [crew, setCrew] = useState(false), [fed, setFed] = useState('');
  const bed = useRef(0), fit = useRef<() => void>(() => undefined), idle = useRef<Record<string, number>>({});
  const busy = !!talk || !!sheet || !!ride || !!puzzle || !!env || !!mail || crew, quiet = useRef(busy);
  quiet.current = busy;
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const soon = (k: string, ms: number, fn: () => void) => { clearTimeout(timers.current[k]); timers.current[k] = setTimeout(fn, ms); };
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const keep = useRef(onSave);
  keep.current = onSave;
  const put = useCallback((n: WalkSave) => { now.current = n; setSave(n); walk.current?.know(n, false, going(n, cases)); keep.current(n); }, [cases]);
  const tell = useCallback((t: string, who?: string) => { setHeard({ t, who }); soon('hear', 2400 + t.length * 60, () => setHeard(null)); }, []);
  // a seed stays up longer, with where it goes
  const gain = useCallback((t: string, item?: string) => { setGot({ t, item }); soon('got', item?.startsWith('seed:') ? 5200 : 2300, () => setGot(null)); }, []);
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
      const at0 = tale.current, y = new Stroll(w_, h_, { ...light, ...(at0 ? { hour: at0.ch.hour } : {}), rain: rain && !land.season && !at0, reduced, place: land, her, along, post: (s) => !!inBox(s, post) }, now.current, (s) => lit(s, cases, land.id), at0);
      walk.current = y;
      y.onNear = (n) => { setNear(n); if (y.sitting === null) setSat(false); };
      y.onReach = (n) => act.current(n);
      y.onNote = (i) => { const n = land.notes[i], id = `${land.id}|${i}`; if (now.current.notes.includes(id)) return; const v = { ...now.current, notes: [...now.current.notes, id] }; put(v); tell(n.text, 'Foküs'); };
      y.onBlown = () => { const st = tale.current?.st; if (st?.wrong.length) { const l = st.wrong[blown.current++ % st.wrong.length]; let ms = 0; l.forEach((x, i) => { soon(`wrong${i}`, ms, () => tell(x.text, x.who === 'fox' || !x.who ? 'Foküs' : x.who === 'all' ? '' : x.who)); ms += 1400 + x.text.length * 55; }); } };
      y.onFled = () => y.onBlown?.();
      y.onThere = () => there.current();
      y.onShy = (f) => { const n = idle.current[f.id] ?? 0; idle.current[f.id] = n + 1; if (!quiet.current && f.idle.length) tell(f.idle[n % f.idle.length], f.name); };
      if (spot.current?.land === land.id) y.place_(...spot.current.at);
      paint();
    };
    size();
    // in the garden he has things to do, and she can watch
    if (land.id === 'garden' && !along) void loadYard().then((l) => {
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
      if (owed >= 31) { const y = walk.current; if (y) { if (quiet.current) y.stick = [0, 0]; y.update(Math.min(0.08, owed / 1000)); spot.current = { land: land.id, at: [y.me.x, y.me.y] }; const b = said.current, p = b && y.over(talking.current); if (b && p) { const k = el.clientWidth / y.w || 1, dx = (root.clientWidth - el.clientWidth) / 2, dy = (root.clientHeight - el.clientHeight) / 2, half = b.offsetWidth / 2 + 10; b.style.transform = `translate(${Math.max(half, Math.min(root.clientWidth - half, p[0] * k + dx))}px,${Math.max(b.offsetHeight + 76, Math.min(root.clientHeight - 100, p[1] * k + dy))}px) translate(-50%,-100%)`; b.style.visibility = 'visible'; } if (y.float) setLine(y.biting ? 'pull' : 'wait'); else setLine(''); } owed = 0; paint(); }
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
  }, [land, her, rain, look, only, put, tell, along, cases, post]);

  useEffect(() => { setName(land.name); soon('name', 3200, () => setName('')); }, [land]);
  useEffect(() => { if (how) soon('how', 9000, () => setHow(false)); }, [how]);

  // ---- things that she can do
  const opens = useCallback(() => {
    const [n, l] = unlock(now.current, lands);
    if (!l) return;
    put(n);
    hear('tada'); haptic('success');
    gain(fill(w.opens, { where: l.name }));
  }, [lands, put, gain, w.opens]);
  opened.current = opens;
  /** the story of this place is over */
  const close = useCallback(() => {
    if (now.current.been.includes(`end:${land.id}`)) return;
    put(over(now.current, land));
    hear('tada'); haptic('success');
    if (land.plot) gain(fill(w.theEnd, { title: land.plot }));
  }, [land, put, gain, w.theEnd]);
  // ---- the long story
  const there = useRef<() => void>(() => undefined);
  /** a step is behind her: what comes of it, and the next one */
  const step = useCallback(() => {
    const at = tale.current;
    if (!at) return;
    const n = forward(now.current, at, day), v = caseSave(n, at.c);
    blown.current = 0;
    put(n);
    if (at.st.lamps.length) { hear('tada'); haptic('success'); gain(fill(w.lampLit, { n: v.lamps.length, of: at.c.lamps.length })); }
    else if (at.st.pages.length) { hear('pop'); gain(fill(w.pageGot, { n: v.pages.length, of: at.c.pages.length })); }
    else if (at.st.gets.length) for (const [i, c] of at.st.gets) { walk.current?.pop(i); gain(fill(w.got, { what: words(i, c) }), i); }
    if (v.at === undefined) soon('chapter', at.st.lamps.length ? 2600 : 500, () => { hear('tada'); setName(at.ch.title); soon('name', 3200, () => setName('')); gain(v.ch >= at.c.chapters.length ? fill(w.theEnd, { title: at.c.title }) : w.chapterEnd); });
  }, [day, put, gain, words, w.lampLit, w.pageGot, w.got, w.theEnd, w.chapterEnd]);
  const speak = useCallback((f: Folk, say: Talk['say'], then?: () => void) => { const v = tale.current?.v, first = say.findIndex((x) => !v || marked(v, x.when)); if (first < 0) return then?.(); hear('peep'); setTalk({ f, say, i: first, then }); }, []);
  there.current = () => { const at = tale.current; if (at) speak(at.st.who ? walk.current?.where.folk.find((q) => q.id === at.st.who) ?? { ...LOOK, id: at.st.who, name: nameOf(at, lands, at.st.who) } : LOOK, at.st.say.map(asFox(!at.st.who)), step); };
  const play = useCallback((f: Folk, spotAt?: [number, number]) => {
    const at = tale.current, y = walk.current;
    if (!at || !y) return;
    const { st } = at, say = st.say.map(asFox(!st.who));
    if (st.k === 'talk' || st.k === 'look' || st.k === 'chase') return speak(f, say, step);
    if (st.k === 'find' && spotAt) {
      const n = found(now.current, at, spotAt), done = !open(going(n, cases)!).length, x = st.each[(at.v.sub ?? []).length % Math.max(1, st.each.length)];
      hear('pop'); y.doing('pick', 0.4);
      return speak(f, [...(x ?? []).map(asFox(true)), ...(done ? say : [])], () => { put(n); if (done) step(); });
    }
    if (st.k === 'fill') { const l = hungry(now.current, at.c); return !l || !lacks(now.current, at.c, l).length ? speak(f, say, step) : (setFed(''), setSheet('lamp')); }
    if (st.k === 'carry') return speak(f, st.each.flat().map(asFox(true)), () => { y.carry(); hear('rise'); tell(w.gust, 'Foküs'); });
    if (st.k === 'lead') return y.led ? undefined : speak(f, st.each.flat(), () => { y.lead(); tell(w.slowly, 'Foküs'); });
    if (st.k === 'sit') {
      const v = at.v, l = say.filter((x) => marked(v, x.when)), ms = (st.n * 1000) / Math.max(1, l.length);
      y.rest(st.spots[0], st.n + 1); hear('lullaby');
      l.forEach((x, i) => soon(`sit${i}`, 900 + i * ms, () => { setHeard({ t: x.text, who: x.who === 'fox' ? 'Foküs' : x.who === 'all' ? undefined : x.who }); }));
      return soon('sat', 900 + l.length * ms + 600, () => { setHeard(null); step(); });
    }
    if (st.k === 'bring' && st.item) { const want: Want = { item: st.item, n: st.n, ask: say, thanks: [], gets: [] }; hear('peep'); return setTalk({ f, say, i: 0, want, give: () => { hear('stamp'); y.hearts(f.id); speak(f, st.each.flat(), step); } }); }
    if (st.k === 'guess') return speak(f, say, () => setTalk({ f, say: [{ who: 'fox', text: st.ask ?? '', pick: st.options }], i: 0, guess: st }));
    if (st.k === 'tune' || st.k === 'order') return speak(f, say, () => setPuzzle({ k: st.k as 'tune', f, st, hit: [], play: 0 }));
  }, [cases, put, speak, step, tell, w.gust, w.slowly]);
  const beside = `${g?.c.id}.${g?.ch.id}.${g?.v.at}.${g?.st.land === land.id}`;
  // what he says on the way there
  useEffect(() => {
    const at = tale.current;
    if (!at) return;
    const l = at.st.land === land.id ? at.st.before.filter((x) => marked(at.v, x.when)) : [];
    let i = 0;
    const on = () => { if (quiet.current) return soon('way', 900, on); const x = l[i++]; if (!x) return; tell(x.text, x.who && x.who !== 'fox' ? (x.who === 'all' ? undefined : x.who) : 'Foküs'); if (i < l.length) soon('way', 2600 + x.text.length * 60, on); };
    if (l.length) soon('way', 1200, on);
    return () => clearTimeout(timers.current.way);
  }, [beside, land.id, tell]);
  // the tune, played for her
  useEffect(() => {
    if (puzzle?.k !== 'tune') return;
    puzzle.st.notes.forEach((x, i) => soon(`note${i}`, 500 + i * 620, () => { hear(NOTES[x - 1]); setLitNote(x); soon('dark', 420, () => setLitNote(0)); }));
    return () => puzzle.st.notes.forEach((_, i) => clearTimeout(timers.current[`note${i}`]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle?.play, puzzle?.k]);
  const [litNote, setLitNote] = useState(0);
  const press = (x: number) => {
    if (!puzzle) return;
    const { st, k, f } = puzzle, want = k === 'tune' ? st.notes[puzzle.hit.length] : puzzle.hit.length;
    if (k === 'tune') { hear(NOTES[x - 1]); setLitNote(x); soon('dark', 260, () => setLitNote(0)); } else hear('pat');
    haptic('soft');
    if (x !== want) { const v = st.wrong.length ? st.wrong[blown.current++ % st.wrong.length].map((q) => q.text).join(' ') : w.again; tell(v, 'Foküs'); return setPuzzle({ ...puzzle, hit: [], play: puzzle.play + (k === 'tune' ? 1 : 0) }); }
    const hit = [...puzzle.hit, x];
    if (hit.length < (k === 'tune' ? st.notes.length : st.options.length)) return setPuzzle({ ...puzzle, hit });
    setPuzzle(null); hear('tada'); speak(f, st.each.flat(), step);
  };
  // ---- what the lamps burn
  const hers = g?.c ?? cases.find((c) => hungry(save, c)), lamp = hers && hungry(save, hers);
  const putIn = (item: string) => {
    if (!hers || !lamp) return;
    const n = feed(now.current, hers, lamp, item);
    if (n === now.current) return;
    hear('pop'); haptic('soft'); setFed(lamp.feed[item] ?? ''); put(n);
    if (lacks(n, hers, lamp).length) return;
    // it has everything: if he is waiting for it, the story goes on
    soon('fed', lamp.feed[item] ? 1200 + lamp.feed[item].length * 45 : 500, () => {
      setSheet(''); hear('tada'); haptic('success');
      const at = tale.current;
      if (at?.st.k === 'fill') speak(LOOK, at.st.say.map(asFox(true)), step); else tell(w.lampFull, 'Foküs');
    });
  };
  // A lamp is on again, and somebody has seen it from very far away.
  const due = crewDue(save, cases, land.id), dueId = due?.id;
  useEffect(() => {
    if (!due?.crew) return;
    const { crew: c } = due, bus = land.bus ?? land.start, next = lands.find((l) => l.lamp === due.id); // the road to the bus, a bit before one gets there: what they say covers the foot of the picture
    const on = () => {
      const y = walk.current;
      if (quiet.current || !y || y.flame) return soon('crew', 900, on);
      setCrew(true);
      y.shift(due.at, c.things[0]?.at ?? [bus[0] - 96, bus[1] - 138], () => speak({ ...LOOK, id: 'moth', name: '' }, c.say, () => {
        put({ ...now.current, notes: [...now.current.notes, crewId(due.id)] });
        walk.current?.offWork(); setCrew(false);
        soon('open', 1500, () => {
          opened.current();
          if (!next || now.current.open.includes(next.id)) return;
          const m = missing(now.current, lands, next), z = nights(now.current, lands, next), prev = lands[lands.indexOf(next) - 1].name;
          tell(m > 0 ? fill(m === 1 ? w.ready1 : w.readyN, { n: m, where: prev }) : z === 1 ? w.night1 : fill(w.nights, { n: z }), 'Foküs');
        });
      }));
    };
    soon('crew', 2300, on);
    return () => { clearTimeout(timers.current.crew); setCrew(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dueId, land, along]);
  const shut = () => { if (env === 'new') put({ ...now.current, notes: [...now.current.notes, SEALED] }); setEnv(''); };
  const read = () => {
    const m = mail;
    setMail(null);
    if (!m || now.current.post?.read.includes(m.id)) return;
    put(openMail(now.current, m));
    m.gets.forEach(([i, n], k) => soon(`gift${k}`, 200 + k * 2400, () => { walk.current?.pop(i); gain(fill(w.got, { what: words(i, n) }), i); }));
  };
  // She is here, the next chapter could begin, and he acts as if he had only just thought of it.
  useEffect(() => {
    if (g) return;
    const r = ready(now.current, cases, lands, day);
    if (!r || !mayAsk(now.current, r.c, day)) return;
    const q = asking(now.current, r.c, r.ch);
    if (!q?.pick) return;
    let tries = 0, no = false;
    const ask = () => { if (quiet.current && tries++ < 20) return soon('ask', 3000, ask); if (quiet.current) return; hear('peep'); setTalk({ f: LOOK, say: [{ ...q, who: 'fox' }], i: 0, chose: (n) => { no = n > 0; if (no) put(refuse(now.current, r.c, day)); }, then: () => { if (!no) put(begin(now.current, r.c)); } }); };
    soon('ask', 5200, ask);
    return () => clearTimeout(timers.current.ask);
  }, [g, cases, lands, day, put, save.open]);
  // what he says to her yes, when she has said it indoors
  useEffect(() => {
    const at = tale.current, v = at && from ? caseSave(from, at.c) : undefined;
    if (!go_ || !at || at.v.at !== 0) return;
    const l = at.ch.asks[Math.min(at.ch.asks.length - 1, v?.no ?? 0)]?.pick?.[0].reply;
    if (l) tell(l.split(' // ').join(' '), 'Foküs');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Two of them, talking to each other. She can listen, or walk on.
  useEffect(() => {
    let last = Date.now() - HEAR + 9000, on = false;
    const id = setInterval(() => {
      const y = walk.current;
      if (!y || quiet.current || on || land.hush || y.flame || y.float || Date.now() - last < HEAR) return;
      const by = (i: string) => { const p = y.folk.find((q) => q.id === i); return !!p && !!y.over(i) && Math.hypot(p.at[0] - y.me.x, p.at[1] - y.me.y) < EARS; };
      const i = land.hears.findIndex((h) => !now.current.notes.includes(hearId(land, h)) && yet(now.current, land, h.when) && h.who.every((q) => y.over(q)) && h.who.some(by));
      if (i < 0) return;
      const h = land.hears[i], key = hearId(land, h);
      on = true; last = Date.now();
      if (h.who.length > 1) y.face2(h.who[0], h.who[1]);
      let n = 0;
      const line = () => {
        const x = h.say[n], y2 = walk.current, who = x && (x.who === 'fox' ? 'fox' : h.who[n % h.who.length]);
        if (!x || !y2 || quiet.current || !h.who.some((q) => { const p = y2.folk.find((z) => z.id === q); return p && Math.hypot(p.at[0] - y2.me.x, p.at[1] - y2.me.y) < EARS * 1.7; })) { on = false; last = Date.now(); setNear2(null); if (n) put({ ...now.current, notes: [...now.current.notes, key] }); return; }
        const f = land.folk.find((q) => q.id === who);
        talking.current = who!; hear('peep'); setNear2({ id: who!, t: x.text, who: who === 'fox' ? 'Foküs' : f?.name ?? '' });
        n++; soon('hear2', 1500 + x.text.length * 58, line);
      };
      line();
    }, 1200);
    return () => { clearInterval(id); clearTimeout(timers.current.hear2); setNear2(null); };
  }, [land, put]);
  const chat = useCallback((f: Folk) => {
    const st = now.current, k = known(st, land, f), want = wantOf(st, land, f), at = tale.current;
    if (at && at.st.land === land.id && at.st.who === f.id) return play(f);
    const aside = at?.ch.idle[f.id]?.filter((x) => x.every((q) => marked(at.v, q.when)));
    if (at && (aside?.length || f.cameo)) { const n = idle.current[f.id] ?? 0; idle.current[f.id] = n + 1; hear('peep'); return setTalk({ f, say: aside?.length ? aside[n % aside.length] : [{ text: '…' }], i: 0 }); }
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
    const job = caseSave(st, cases[0] ?? NONE_CASE).ch > 0 ? jobOf(st, lands) : undefined;
    if (job && job.land === land.id && job.who === f.id) {
      const all = lands.flatMap((l) => l.jobs).length, w2: Want = { item: job.item, n: job.n, ask: job.ask, thanks: job.thanks, gets: [] };
      return setTalk({ f, say: job.ask, i: 0, want: w2, give: () => {
        const n = didJob(now.current, job, all);
        if (!n) return;
        put(n); hear('stamp'); haptic('success'); walk.current?.hearts(f.id);
        const p = lands.flatMap((l) => l.prizes).find((q) => q.n === n.jobs!.n);
        setTalk({ f, say: [...job.thanks, ...(p ? [{ who: 'fox', text: p.say }] : [])], i: 0 });
      } });
    }
    if (want) { setTalk({ f, say: want.ask, i: 0, want }); return; }
    const n = idle.current[f.id] ?? (Number(st.day.slice(-2)) || 0);
    idle.current[f.id] = n + 1;
    const some = idles(st, land, f);
    if (some.length) setTalk({ f, say: [{ ...splitWho(some[n % some.length]) }], i: 0 });
  }, [land, lands, cases, put, gain, words, close, play, w.got]);
  const hand = useCallback((t: Talk) => {
    if (t.give) return t.give();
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
      soon('open', want.end ? 2600 : want.gets.length ? 2300 : 200, opens);
    } });
  }, [land, put, gain, tell, words, opens, close, w.got, w.done]);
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
    else if (n.k === 'task') play(LOOK, n.at);
    else if (n.k === 'lamp') { setFed(''); setSheet('lamp'); }
    else if (n.k === 'mail') { const m = inBox(now.current, post); if (m) { hear('creak'); setMail(m); } }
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
    const v = tale.current && caseSave(now.current, tale.current.c), at = talk.say.findIndex((x, i) => i > talk.i && (!v || marked(v, x.when)));
    if (at > 0) return setTalk({ ...talk, i: at });
    if (talk.want && talk.say === talk.want.ask) return;
    const t = talk.then; setTalk(null); t?.();
  };
  const choose = (reply: string, label = '', n = 0) => {
    if (!talk) return;
    const flag = flagIn(label), at = tale.current, q = talk.guess;
    if (flag && at) put(mark(now.current, at.c, flag));
    talk.chose?.(n);
    if (q) { const right = q.options[n].right; return setTalk({ ...talk, say: [...reply.split(' // ').map(splitWho), ...(right ? q.each.flat() : [])], i: 0, guess: undefined, then: right ? step : () => setTalk(talk) }); }
    const say = [...talk.say]; say.splice(talk.i, 1, ...reply.split(' // ').map(splitWho)); setTalk({ ...talk, say });
  };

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
  const doIt = () => { if (env || mail) return; if (talk) return next(); if (sheet || crew) return; if (walk.current?.float) return pull(); if (sat) { walk.current?.rise(); return setSat(false); } if (near) act.current(near); };
  const keys = useRef({ doIt, esc: () => undefined as void });
  keys.current = { doIt, esc: () => (env ? shut() : mail ? read() : crew ? undefined : talk ? setTalk(null) : puzzle ? setPuzzle(null) : sheet ? setSheet('') : onClose()) };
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

  const label = !near ? '' : near.k === 'mail' ? w.post : near.k === 'lamp' ? w.feed : near.k === 'task' ? (g?.st.k === 'fill' ? w.feed : g?.st.k === 'carry' ? w.takeFlame : fill(w.look, { what: near.what })) : near.k === 'folk' ? fill(w.talk, { who: near.f.name }) : near.k === 'item' ? fill(w.pick, { what: words(near.item) }) : near.k === 'plot' ? (near.job === 'plant' ? w.plant : near.job === 'reap' ? w.reap : w.water) : near.k === 'fish' ? w.fish : near.k === 'seat' ? w.sit  : near.k === 'look' ? fill(w.look, { what: land.looks[near.i].what }) : near.k === 'bus' ? w.bus : w.door;
  const cur = talk?.say[talk.i], ask = !!talk?.want && talk.say === talk.want.ask && talk.i === talk.say.length - 1;
  const shelf = cases.find((c) => { const v = caseSave(save, c); return v.at !== undefined || v.ch > 0; }), job = shelf && caseSave(save, shelf).ch > 0 ? jobOf(save, lands) : undefined;
  const letters = post.filter((m) => save.post?.read.includes(m.id)), mine = !!letter && save.notes.includes(SEALED);
  const goods = Object.entries(save.bag).filter(([, n]) => n > 0), at = lands.indexOf(land);
  const season = scene?.season ?? sceneAt(new Date()).season;

  return createPortal(
    <div ref={box} className="wk" role="dialog" aria-modal="true" aria-label={w.name} tabIndex={-1} onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} role="img" aria-label={land.name} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {stick && <div className="wk-stick" style={{ left: stick.x, top: stick.y }}><i style={{ transform: `translate(${stick.a}px,${stick.b}px)` }} /></div>}
      {name && !talk && <div key={name} className="wk-name" lang="en">{name}</div>}
      <div className="wk-top">
        <div className="wk-hear" lang="en" dir="ltr" aria-live="polite">
          {got && <p key={got.t} className="wk-got">{got.item && <Item id={got.item} />}<span>{got.t}{got.item?.startsWith('seed:') && <small>{land.patch.length ? w.seedBed : w.seedAway}</small>}</span></p>}
          {g && !busy && !got && !heard && <p className="wk-todo"><i aria-hidden="true" />{g.st.land === land.id ? g.st.todo : fill(w.takeBus, { where: lands.find((l) => l.id === g.st.land)?.name ?? '' })}</p>}
          {heard && !talk && <p key={heard.t}>{heard.who && <b>{heard.who}</b>}{heard.t}</p>}
        </div>
        <div className="wk-col">
          <button type="button" className="wk-sq" onClick={onClose} aria-label={s.fokus.yardIn}><Icon d={NAV_ICONS.close} /></button>
          <button type="button" className="wk-sq" onClick={() => setSheet('bag')} disabled={busy} aria-label={w.bag}><Icon d="M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2" />{goods.length > 0 && <span className="wk-n">{goods.reduce((a, [, n]) => a + n, 0)}</span>}</button>
          <button type="button" className="wk-sq" onClick={() => setSheet('map')} disabled={busy} aria-label={w.map}><Icon d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" /></button>
          {(shelf || job || mine || letters.length > 0) && <button type="button" className={`wk-sq${g ? ' wk-on' : ''}`} onClick={() => setSheet('case')} disabled={busy} aria-label={w.book}><Icon d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Zm0 13a3 3 0 0 1 3-3h11M9 8h6" /></button>}
        </div>
      </div>
      {near2 && !busy && <p ref={said} key={near2.t} className="wk-said" lang="en" dir="ltr"><b>{near2.who}</b>{near2.t}</p>}
      {how && !busy && !stick && <div className="wk-how">{w.how}</div>}
      {!busy && (line ? <button type="button" className={`wk-act${line === 'pull' ? ' wk-now' : ''}`} onClick={pull}>{line === 'pull' ? w.pull : w.wait}</button>
        : sat ? <button type="button" className="wk-act" onClick={() => { walk.current?.rise(); setSat(false); }}>{w.stand}</button>
          : near && <button key={label} type="button" className="wk-act" onClick={() => act.current(near)}>{near.k === 'item' && <Item id={near.item} />}{label}</button>)}
      {talk && cur && (cur.pick || ask ? <div className="wk-talk">{bubble()}</div> : <button type="button" className="wk-talk" onClick={next} aria-label={w.next}>{bubble()}</button>)}
      {sheet && (
        <div className="wk-sheet" onClick={(e) => { if (e.target === e.currentTarget) setSheet(''); }}>
          <section>
            <header><h2>{sheet === 'map' ? w.map : sheet === 'bag' ? w.bag : sheet === 'case' ? w.book : sheet === 'lamp' ? <span lang="en">{lamp?.name}</span> : w.whichSeed}</h2><button type="button" className="wk-sq" onClick={() => setSheet('')} aria-label={w.close}><Icon d={NAV_ICONS.close} /></button></header>
            {sheet === 'bag' && (goods.length ? <ul className="wk-bag" lang="en">{goods.map(([i, n]) => <li key={i}><Item id={i} k={3} />{words(i, n)}</li>)}</ul> : <p>{w.bagEmpty}</p>)}
            {sheet === 'bag' && seeds(save).length > 0 && (land.patch.length
              ? <p className="wk-bedline">{w.seedBed}<button type="button" onClick={() => { setSheet(''); setHow(false); walk.current?.toBed(); }}>{w.toBed}</button></p>
              : <p className="wk-bedline">{w.bedHome}</p>)}
            {sheet === 'case' && book()}
            {sheet === 'lamp' && lamp && hers && <div className="wk-book" lang="en"><p className={fed ? 'wk-now2' : undefined} key={fed} aria-live="polite">{fed ? <><b>Foküs</b>{fed}</> : lamp.why}</p>{wants(true)}</div>}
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
                      {on ? <><div className="wk-stamps" role="img" aria-label={fill(w.stamps, { n, of: all })}>{Array.from({ length: all }, (_, q) => <i key={q} className={q < n ? 'on' : undefined} />)}</div>{l === land ? <p>{w.here}</p> : <button type="button" onClick={() => travel(l)}>{w.go}</button>}</> : <p>{m === 0 ? null : m === 1 ? fill(w.short1, { where: prev.name }) : fill(w.short, { n: m, where: prev.name })}{z > 0 && <><br />{z === 1 ? w.night1 : fill(w.nights, { n: z })}</>}{dark(save, l) && <><br />{fill(w.darkRoad, { lamp: cases.flatMap((c) => c.lamps).find((q) => q.id === l.lamp)?.name ?? '…' })}</>}</p>}
                    </div>
                  </li>
                );
              })}</ol>
              {at >= 0 && save.open.length === lands.length && <p>{w.more}</p>}
            </>}
          </section>
        </div>
      )}
      {puzzle && <div className="wk-talk wk-puzzle">{riddle()}</div>}
      {mail && (
        <div className="wk-post" role="dialog" aria-modal="true" aria-label={w.post}>
          <article className="wk-letter" lang="en" dir="ltr">
            {mail.text.map((p, i) => <p key={i}>{p.text}</p>)}
            <p className="wk-sign">{mail.from}</p>
            {mail.gets.length > 0 && <p className="wk-want">{mail.gets.map(([i, n]) => <span key={i}><Item id={i} />{words(i, n)}</span>)}</p>}
            <button type="button" autoFocus onClick={read}>{w.keepIt}</button>
          </article>
        </div>
      )}
      {env && letter && <Sealed text={letter} open={env === 'old'} onClose={shut} />}
      {ride && <div className="wk-iris" lang="en">{ride}</div>}
    </div>,
    document.body,
  );

  /** what the lamp still wants, and with a button for each of them once she stands next to it */
  function wants(here: boolean) {
    if (!lamp || !hers) return null;
    const left = new Map(lacks(save, hers, lamp));
    return (
      <ul className="wk-fuel">{lamp.fuel.map(([i, n]) => { const k = left.get(i) ?? 0, got = have(save, i); return (
        <li key={i} className={k ? undefined : 'on'}><Item id={i} /><span>{words(i, n)}<small>{k ? fill(w.has, { n: n - k, of: n }) : w.inIt}{!here && k > 0 && got > 0 && `, ${fill(w.inBag, { n: got })}`}</small></span>{here && k > 0 && <button type="button" disabled={!got} onClick={() => putIn(i)}>{got ? w.putIn : w.none}</button>}</li>
      ); })}</ul>
    );
  }
  /** what it is all about, and how far she has got */
  function book() {
    const c = shelf, v = c && caseSave(save, c), who = job && lands.find((l) => l.id === job.land)?.folk.find((f) => f.id === job.who);
    return (
      <div className="wk-book">
        {c && v && <section lang="en">
          <h3>{c.title}</h3>
          <p>{v.ch >= c.chapters.length && c.closed ? c.closed : c.goal}</p>
          <div className="wk-lamps" role="img" aria-label={fill(w.lamps, { n: v.lamps.length, of: c.lamps.length })}>{c.lamps.map((l) => <Pic key={l.id} px={thing(v.lamps.includes(l.id) ? 'beacon:lit' : lamp?.id === l.id && c.lamps.some((q) => q.until) ? 'beacon:low' : 'beacon', 'summer')} k={1} />)}</div>
          {g ? <p className="wk-now2"><b>{g.ch.title}</b>{g.st.land === land.id ? g.st.todo : fill(w.takeBus, { where: lands.find((l) => l.id === g.st.land)?.name ?? '' })}</p> : v.ch < c.chapters.length && <p className="small">{c.chapters[v.ch].steps.some((x) => !save.open.includes(x.land)) ? w.wait3 : w.wait2}</p>}
        </section>}
        {lamp && hers === c && lacks(save, hers!, lamp).length > 0 && <section lang="en"><h3>{w.burns}</h3><p>{lamp.name}, {lands.find((l) => l.id === lamp.land)?.name}</p>{wants(false)}</section>}
        {job && who && <section><h3>{w.job}</h3><p lang="en">{who.name}, {lands.find((l) => l.id === job.land)?.name}: {words(job.item, job.n)}</p></section>}
        {(save.jobs?.n ?? 0) > 0 && <p className="small">{fill(w.jobs, { n: save.jobs!.n })}</p>}
        {c && v && v.pages.length > 0 && <section lang="en"><h3>{w.pages}</h3>{c.pages.filter((p) => v.pages.includes(p.id)).map((p) => <blockquote key={p.id}>{p.text}</blockquote>)}</section>}
        {c && v && v.ch > 0 && <section lang="en"><h3>{w.sofar}</h3><ol>{c.chapters.slice(0, v.ch).map((x) => <li key={x.id}><b>{x.title}</b> {x.recap.filter((l) => marked(v, l.when)).map((l) => l.text).join(' ')}</li>)}</ol></section>}
        {(mine || letters.length > 0) && <section><h3>{w.letters}</h3>{mine && <button type="button" className="wk-again" onClick={() => { setSheet(''); setEnv('old'); }}>{w.sealed}</button>}{[...letters].reverse().map((m) => <details key={m.id} lang="en"><summary>{m.from}: {m.text[0].text.split(/(?<=[.!?])\s/)[0]}</summary>{m.text.map((p, i) => <p key={i}>{p.text}</p>)}</details>)}</section>}
      </div>
    );
  }
  function riddle() {
    if (!puzzle) return null;
    const { st, k, hit } = puzzle, mixed = st.options.map((o, i) => ({ o, i })).sort((a, b) => ((a.i * 7 + 3) % 5) - ((b.i * 7 + 3) % 5) || b.i - a.i);
    return (
      <span className="wk-box wk-fox" style={{ display: 'block' }} lang="en" dir="ltr">
        <b>{puzzle.f.id === 'fox' ? 'Foküs' : puzzle.f.name}</b>
        <p>{st.ask ?? (k === 'tune' ? w.tune : w.order)}</p>
        {k === 'tune' ? <><span className="wk-notes">{[1, 2, 3, 4].map((x) => <button key={x} type="button" className={`wk-note${x}${litNote === x ? ' on' : ''}`} aria-label={fill(w.note, { n: x })} onClick={() => press(x)}><i style={{ height: 12 + x * 9 }} /></button>)}</span>
          <span className="wk-dots" aria-hidden="true">{st.notes.map((_, i) => <i key={i} className={i < hit.length ? 'on' : undefined} />)}</span>
          <span className="wk-two"><button type="button" onClick={() => setPuzzle({ ...puzzle, hit: [], play: puzzle.play + 1 })}>{w.listen}</button></span></>
          : <span className="wk-pick">{mixed.map(({ o, i }) => <button key={i} type="button" disabled={hit.includes(i)} onClick={() => press(i)}>{hit.includes(i) ? `${hit.indexOf(i) + 1}. ` : ''}{o.label}</button>)}</span>}
      </span>
    );
  }
  function bubble() {
    if (!talk || !cur) return null;
    const who = cur.who === 'fox' ? 'Foküs' : cur.who === 'all' ? '' : cur.who ?? talk.f.name, want = talk.want;
    return (
      <span className={`wk-box${cur.who === 'fox' || talk.f.id === 'fox' ? ' wk-fox' : ''}${cur.who === 'all' ? ' wk-all' : ''}`} key={`${talk.i}${cur.text}`} style={{ display: 'block' }} lang="en" dir="ltr">
        <b>{who}</b>
        <p aria-live="polite">{cur.text}</p>
        {cur.pick && <span className="wk-pick">{cur.pick.map((c, n) => <button key={c.label} type="button" onClick={() => choose(c.reply, c.label, n)}>{plain(c.label)}</button>)}</span>}
        {ask && want && <><span className="wk-want"><Item id={want.item} />{words(want.item, want.n)}<span style={{ marginInlineStart: 'auto' }}>{fill(w.has, { n: Math.min(want.n, have(save, want.item)), of: want.n })}</span></span>
          <span className="wk-two"><button type="button" onClick={() => setTalk(null)}>{w.later}</button><button type="button" className="wk-yes" disabled={have(save, want.item) < want.n} onClick={() => hand(talk)}>{fill(w.give, { what: words(want.item, want.n) })}</button></span></>}
        {!cur.pick && !ask && <span className="wk-more" aria-hidden="true">▼</span>}
      </span>
    );
  }
}
const NO_POST: Mail[] = [], NO_CASES: Case[] = [], NONE_CASE: Case = { id: '-', title: '', goal: '', closed: '', lamps: [], pages: [], chapters: [] };
/** what nobody in particular says about a thing, he says */
const asFox = (on: boolean) => <T extends Say>(x: T): T => (on && !x.who && !x.pick ? { ...x, who: 'fox' } : x);
const hearId = (l: Land, h: Land['hears'][number]) => `hear|${l.id}|${h.who}|${h.say[0].text.length}|${h.say.length}`;
const splitWho = (t: string): Say => { const m = /^(fox|all): (.*)$/.exec(t) ?? /^\{([^}]+)\} (.*)$/.exec(t); return m ? { who: m[1], text: m[2] } : { text: t }; };
