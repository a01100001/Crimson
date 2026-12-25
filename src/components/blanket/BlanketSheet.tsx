'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import './blanket.css';
import { fmt } from '@/i18n';
import { fill } from '@/fokus/brain';
import { nth } from '@/fokus/restaurant';
import type { FlashEngine } from '@/fokus/stage/flash';
import type { Film } from '@/fokus/stage/player';
import { BORDER, tally, YARNS, type Blanket, type Row } from '@/lib/blanket';
import { diffDays, toUTC } from '@/lib/dates';
import { burst, haptic, reducedMotion } from '@/lib/fx';
import { play } from '@/lib/sound';
import { loadModel, webgl } from '../fokus/room';
import { Sheet } from '../fokus/Sheet';
import { useFokus } from '../fokus/useFokus';
import { pictureFor } from '@/lib/stitch';
import { Back, stitches } from './Back';
import { Cloth, drawNeedle, drawWhole, sway } from './draw';
import { PatternView } from './Pattern';
import { markSeen, useBlankets } from './useBlankets';
import { BACK_DONE, BACK_DONE_BARE, BACK_DONE_HIM, DONE, FOR_HIM, MILESTONES, ON_BACK, ON_BACK_HIM, ON_ROW, WAITING, WORDS } from './words';

const WIDE = 32; // stitches across, close up
const CHUNK = 30; // rows on one canvas
const ratio = () => Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);

/** What he says about it today. The same on both phones, and never the same twice in a row. */
export function remark(b: Blanket, her: boolean, today: string): string {
  const n = b.rows.length, day = diffDays(b.from, today);
  if (!her && day % 2) return nth(FOR_HIM, day >> 1, 'him');
  if (b.done) return DONE;
  if (b.waiting) return nth(WAITING, day, 'wait');
  if (MILESTONES[n]) return MILESTONES[n];
  const y = b.rows[n - 1].yarn;
  return nth(ON_ROW[y], b.rows.filter((r) => r.yarn === y).length - 1, y);
}

/** And about the back of it. He holds out for as long as he can. */
export function onBack(b: Blanket, her: boolean, today: string, bare = false): string {
  if (b.done) return her ? BACK_DONE : bare ? BACK_DONE_BARE : BACK_DONE_HIM;
  const far = b.rows.length / b.days, part = (her ? ON_BACK : ON_BACK_HIM).find(([to]) => far <= to)!;
  // no word about colours to somebody who hasn't got them
  return nth(bare ? part[1].filter((t) => !/colour/i.test(t)) : part[1], diffDays(b.from, today), `back${part[0]}`);
}

/** He sits there and does it. On a phone without 3D it's a picture of him. */
function Knitting({ now, before }: { now: string; before: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState(false);
  const eng = useRef<FlashEngine | null>(null);
  const colors = useRef([now, before]);
  colors.current = [now, before];
  useEffect(() => void eng.current?.stage.anim.kit.setWool(now, before), [now, before]);
  useEffect(() => {
    if (!webgl()) return setFlat(true);
    let gone = false;
    let film: Film | undefined;
    void Promise.all([import('@/fokus/stage/flash'), import('@/fokus/stage/player'), import('@/fokus/stage/shots'), loadModel()]).then(([F, P, S, buf]) => {
      const c = cv.current;
      if (gone || !c) return;
      const e = (eng.current = new F.FlashEngine(buf, (navigator.hardwareConcurrency || 8) <= 4 ? 7 : 9));
      e.stage.anim.kit.setWool(colors.current[0], colors.current[1]);
      const shot = S.parseShot('den fox | :knit@0,0.35 | - | - |');
      const w = c.clientWidth || 360, h = c.clientHeight || 190;
      if (reducedMotion()) {
        c.width = w * ratio();
        c.height = h * ratio();
        e.size(c.width, c.height);
        e.load(shot);
        e.step(0.016, 1, 0.5);
        c.getContext('2d')?.drawImage(e.canvas, 0, 0);
        return;
      }
      film = new P.Film(e, c, [shot], { width: w, height: h, ratio: Math.min(1.5, ratio()), hold: true, clean: true });
      film.start();
    }).catch(() => !gone && setFlat(true));
    return () => {
      gone = true;
      film?.stop();
      eng.current?.dispose();
      eng.current = null;
    };
  }, []);
  return (
    <div className="bl-scene" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {flat ? <img src="/fokus/faces/think.webp" alt="" /> : <canvas ref={cv} />}
    </div>
  );
}

/** Thirty rows of it. Drawn when it's on the screen, and forgotten when it isn't. */
function Piece({ rows, first, u, width, cloth, picked }: { rows: Row[]; /** number of its oldest row */ first: number; u: number; width: number; cloth: Cloth; picked?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !cv.current) return;
    const io = new IntersectionObserver((e) => setNear(e[e.length - 1].isIntersecting), { rootMargin: '400px' });
    io.observe(cv.current);
    return () => io.disconnect();
  }, []);
  const h = rows.length * u + u * 0.5;
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    if (!near) {
      c.width = c.height = 1;
      return;
    }
    const r = ratio();
    c.width = Math.round(width * r);
    c.height = Math.round(h * r);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(r, 0, 0, r, 0, 0);
    const w = WIDE * u, x = (width - w) / 2;
    for (let i = rows.length - 1; i >= 0; i--) {
      const y = (rows.length - 1 - i) * u;
      cloth.ridge(g, rows[i].yarn, first + i, x + sway(first + i, u), y, w, u);
      if (picked === first + i) {
        g.strokeStyle = 'rgba(255,250,240,.95)';
        g.lineWidth = 2;
        g.strokeRect(x + sway(first + i, u) - 3, y + 1, w + 6, u);
      }
    }
  }, [near, rows, first, u, width, h, cloth, picked]);
  // it tucks under the piece above, so that the seam between two canvases doesn't show
  return <canvas ref={cv} className="bl-piece" style={{ height: h, marginBottom: -u * 0.5 }} data-first={first} data-n={rows.length} aria-hidden="true" />;
}

/** The top of it: the needles, and the newest row being made while she looks. */
function Edge({ b, u, width, cloth }: { b: Blanket; u: number; width: number; cloth: Cloth }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const n = b.rows.length;
  const top = u * 5;
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const r = ratio(), h = top + u * 1.5;
    c.width = Math.round(width * r);
    c.height = Math.round(h * r);
    const g = c.getContext('2d');
    if (!g) return;
    const last = b.rows[n - 1], prev = b.rows[n - 2]?.yarn ?? 'cream';
    const w = WIDE * u, x = (width - w) / 2;
    const draw = (k: number, t: number) => {
      g.setTransform(r, 0, 0, r, 0, 0);
      g.clearRect(0, 0, width, h);
      if (last) cloth.ridge(g, last.yarn, n - 1, x + sway(n - 1, u), top, w, u, k);
      if (b.done && k >= 1) return; // bound off: no needles any more
      drawNeedle(g, x, top - u * 0.35, w, u, WIDE, k < 1 ? prev : last?.yarn ?? 'cream', last?.yarn ?? 'cream', last ? k : 0, t);
    };
    if (!last || reducedMotion()) return draw(1, 0);
    let raf = 0, t0 = 0, ticks = 0;
    const step = (now: number) => {
      t0 ||= now;
      const t = (now - t0) / 1000, k = Math.min(1, Math.max(0, (t - 0.5) / 2.6));
      draw(k, t);
      if (Math.floor(k * 8) > ticks) { ticks = Math.floor(k * 8); play('tick'); }
      if (k < 1) raf = requestAnimationFrame(step);
      else haptic('soft');
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [b.rows, b.done, n, u, width, top, cloth]);
  return <canvas ref={cv} className="bl-piece" style={{ height: top + u * 1.5, marginBottom: -u * 0.5 }} aria-hidden="true" />;
}

function Whole({ b, width, label }: { b: Blanket; width: number; label: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const { theme } = useFokus();
  const total = b.days + 2 * BORDER;
  const w = Math.min(width, 300), h = Math.round((w * total) / 228);
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const r = ratio();
    c.width = Math.round(w * r);
    c.height = Math.round(h * r);
    const g = c.getContext('2d');
    if (!g) return;
    const cloth = new Cloth(76, 6);
    const draw = (upTo: number) => {
      g.setTransform(r, 0, 0, r, 0, 0);
      drawWhole(g, w, h, b.rows, b.days, { grid: theme.muted, border: BORDER, cloth, upTo });
    };
    if (reducedMotion()) return draw(b.rows.length);
    let raf = 0, t0 = 0;
    const secs = Math.min(2.4, 0.5 + b.rows.length / 90);
    const step = (now: number) => {
      t0 ||= now;
      const k = Math.min(1, (now - t0) / 1000 / secs);
      draw((1 - (1 - k) ** 2) * b.rows.length);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [b, w, h, theme.muted]);
  return <canvas ref={cv} className="bl-whole" style={{ width: w, height: h }} role="img" aria-label={label} />;
}

type View = 'close' | 'back' | 'whole' | 'pattern';
export function BlanketSheet({ onClose, first }: { onClose: () => void; first?: View }) {
  const { s, lang, her, names, today, go, vault, version, sees } = useFokus();
  const W = WORDS[lang];
  // he may have nothing but the back of it, and then it's all cream: see useBlankets
  const bare = sees === 'none';
  const all = useBlankets(true);
  const [no, setNo] = useState<number | null>(null);
  const b = all.find((x) => x.no === no) ?? all[all.length - 1];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const picture = useMemo(() => (b ? pictureFor(vault, b.no) : undefined), [vault, version, b?.no]);
  // on the evening that it's finished, it's lying there with the back up
  const [chosen, setView] = useState<View>(first ?? ((bare || b?.done) && picture ? 'back' : 'close'));
  const view = bare ? 'back' : chosen === 'back' && !picture ? 'close' : chosen;
  const [pick, setPick] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);
  useEffect(() => {
    const fit = () => box.current && setWidth(Math.max(240, Math.min(460, box.current.clientWidth || 340)));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  const u = Math.floor(((width - 40) / WIDE) * 2) / 2;
  const cloth = useMemo(() => new Cloth(WIDE, Math.round(u * ratio())), [u]);
  useEffect(() => { if (b) markSeen(b); }, [b]);
  useEffect(() => {
    if (!b?.done) return;
    const id = setTimeout(() => burst(box.current, 'confetti', 30), 3300);
    return () => clearTimeout(id);
  }, [b?.done]);

  if (!b || (bare && !picture))
    return (
      <Sheet title={W.title} onClose={onClose}>
        <div ref={box} className="stack">
          <Knitting now={YARNS.cream} before={YARNS.cream} />
          <b>{W.none}</b>
          <p className="sub">{fmt(W.noneSub, { her: names.her })}</p>
        </div>
      </Sheet>
    );

  const n = b.rows.length;
  const older = b.rows.slice(0, Math.max(0, n - 1)); // the newest one is on the needles
  const pieces: { first: number; rows: Row[] }[] = [];
  for (let to = older.length; to > 0; to -= CHUNK) pieces.push({ first: Math.max(0, to - CHUNK), rows: older.slice(Math.max(0, to - CHUNK), to) });
  const at = pick === null ? null : b.rows[pick];
  const moods = s.log.moods as Record<string, string>;
  const date = (d: string) => new Intl.DateTimeFormat(s.meta.locale, { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(toUTC(d));
  const num = (x: number) => new Intl.NumberFormat(s.meta.locale).format(x);
  const count = b.done ? fmt(W.finished, { all: b.days }) : fmt(W.count, { n, all: b.days });
  const tap = (e: React.MouseEvent) => {
    const c = (e.target as HTMLElement).closest('canvas');
    if (!c) return;
    haptic('soft');
    const first = c.dataset.first;
    if (first === undefined) return setPick(n - 1);
    const i = Math.floor((e.clientY - c.getBoundingClientRect().top) / u);
    setPick(Number(first) + Math.max(0, Number(c.dataset.n) - 1 - i));
  };

  // which day it is; the same bar under the front and the back
  const dayBar = n > 0 && (
    <div className="bl-day">
      <button type="button" className="icon-btn" aria-label={W.before} disabled={pick === 0} onClick={() => setPick(Math.max(0, (pick ?? n) - 1))}><span aria-hidden="true">‹</span></button>
      <div aria-live="polite">
        {at ? (
          <>
            <b>{!bare && <i className="bl-dot" style={{ background: YARNS[at.yarn] }} />}{date(at.date)}</b>
            {!bare && <span className="small">{W.yarns[at.yarn]}{sees === 'colours' ? '' : ` · ${at.moods.length ? at.moods.map((m) => moods[m] ?? m).join(', ') : W.plain}`}</span>}
            {her && !at.moods.length && <button type="button" className="link-btn small" onClick={() => go('log', { date: at.date })}>{W.fill}</button>}
          </>
        ) : <b>{count}</b>}
      </div>
      <button type="button" className="icon-btn" aria-label={W.after} disabled={pick === null || pick >= n - 1} onClick={() => setPick(Math.min(n - 1, (pick ?? n) + 1))}><span aria-hidden="true">›</span></button>
    </div>
  );

  return (
    <Sheet title={all.length > 1 ? fmt(W.no, { n: b.no }) : W.title} onClose={onClose} tall>
      <div ref={box} className="stack bl-box">
        {view !== 'pattern' && <Knitting now={YARNS[b.rows[n - 1]?.yarn ?? 'cream']} before={YARNS[b.rows[n - 2]?.yarn ?? 'cream']} />}
        {view !== 'pattern' && <p className="bl-says" lang="en" dir="ltr">{fill(view === 'back' ? onBack(b, her, today, bare) : remark(b, her, today), names.her, names.him)}</p>}
        {all.length > 1 && (
          <div className="wrap" role="group" aria-label={W.title}>
            {all.map((x) => <button key={x.no} type="button" className="chip" aria-pressed={x === b} onClick={() => { setNo(x.no); setPick(null); }}>{x.from.slice(0, 4)}</button>)}
          </div>
        )}
        {!bare && (
          <div className={`bl-tabs${picture ? ' four' : ''}`} role="group" aria-label={W.title}>
            {(['close', 'back', 'whole', 'pattern'] as const).filter((v) => v !== 'back' || picture).map((v) => <button key={v} type="button" className="chip" aria-pressed={view === v} onClick={() => setView(v)}>{W[v]}</button>)}
          </div>
        )}

        {view === 'close' && (
          <>
            <p className="sub">{count}. {fmt(her ? W.lead : sees === 'colours' ? W.leadColours : W.leadHim, { her: names.her })}</p>
            {b.waiting && her && (
              <div className="row between">
                <span className="sub">{W.waiting}</span>
                <button type="button" className="btn btn-small" onClick={() => go('log', { date: today })}>{W.today}</button>
              </div>
            )}
            {/* the buttons under it do the same for anybody who can't tap a row */}
            <div className="bl-fabric" role="img" aria-label={fmt(W.fabric, { n })} onClick={tap}>
              <Edge key={`${b.no}`} b={b} u={u} width={width} cloth={cloth} />
              {pieces.map((p) => <Piece key={p.first + p.rows.length} {...p} u={u} width={width} cloth={cloth} picked={pick !== null && pick >= p.first && pick < p.first + p.rows.length ? pick : undefined} />)}
            </div>
            {dayBar}
          </>
        )}

        {view === 'back' && picture && (
          <>
            {n / b.days <= 0.55 && <p className="sub">{fmt(her ? W.backLead : bare ? W.backLeadBare : W.backLeadHim, { her: names.her })}</p>}
            {b.waiting && her && (
              <div className="row between">
                <span className="sub">{W.waiting}</span>
                <button type="button" className="btn btn-small" onClick={() => go('log', { date: today })}>{W.today}</button>
              </div>
            )}
            <Back key={b.no} b={b} picture={picture} width={Math.min(width, 420)} picked={pick} onPick={(i) => { haptic('soft'); setPick(i); }} label={fmt(b.done ? W.backDone : W.backLabel, { n: num(stitches(picture, b)), all: num(picture.w * picture.h) })} />
            <p className="small bl-count">{fmt(W.stitches, { n: num(stitches(picture, b)), all: num(picture.w * picture.h) })}</p>
            {dayBar}
          </>
        )}

        {view === 'whole' && (
          <>
            <p className="sub">{count}</p>
            <Whole key={b.no} b={b} width={width} label={fmt(W.picture, { n, all: b.days })} />
            <h3 className="label">{W.key}</h3>
            <ul className="bl-key">
              {tally(b.rows).map(([y, k]) => (
                <li key={y}><i className="bl-dot" style={{ background: YARNS[y] }} /><b>{W.yarns[y]}</b><span className="small">{k === 1 ? W.rows.one : fmt(W.rows.many, { n: k })}</span></li>
              ))}
            </ul>
          </>
        )}

        {view === 'pattern' && <><PatternView b={b} width={width} />{picture && <p className="sub">{W.noBack}</p>}</>}
      </div>
    </Sheet>
  );
}
