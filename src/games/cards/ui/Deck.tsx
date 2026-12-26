'use client';
import { useEffect, useRef, useState } from 'react';
import { CARD, wordsOf } from '../cards';
import { skillWords } from '../skills';
import { CAST } from '../stage/cast';
import { Pen, TAU } from '../stage/pen';
import { Portrait } from './Portrait';
import { sfx } from '../stage/sound';
import { lockedNote, RowMark, uiWords, type Look } from './CardFace';

export const NEON: Record<string, [string, string]> = { mud: ['#ff8a3c', '#ffd24a'], tower: ['#a06bff', '#38e8ff'], court: ['#ff3f8e', '#ffc63d'], any: ['#4dff9a', '#38e8ff'], favour: ['#ffd24a', '#ff4fa3'] };
export const neonOf = (id: string) => NEON[CARD[id].favour ? 'favour' : CARD[id].row];

/** somebody in the middle of a very bright night */
function Spotlight({ id, act }: { id: string; act: number }) {
  const back = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null), when = useRef(-9);
  useEffect(() => { when.current = performance.now() / 1000; }, [act, id]);
  useEffect(() => {
    const A = back.current, B = front.current, a = A?.getContext?.('2d'), b = B?.getContext?.('2d'); if (!A || !B || !a || !b || typeof Path2D === 'undefined') return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, pa = new Pen(a), pb = new Pen(b), f = CAST[id], [c1, c2] = neonOf(id); let raf = 0;
    const frame = (ms: number) => {
      const r = A.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), W = r.width || 360, H = r.height || 420; for (const cv of [A, B]) if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const now = ms / 1000, t = calm ? 1.1 : now, k = (now - when.current - 0.35) / 2.6, on = !calm && k > 0 && k < 1, hot = on ? Math.sin(k * Math.PI) : 0, floor = H * 0.86, cy = H * 0.5;
      a.setTransform(d, 0, 0, d, 0, 0); a.lineCap = 'round'; a.lineJoin = 'round'; a.fillStyle = '#12082b'; a.fillRect(0, 0, W, H); pa.light(W / 2, cy, H * 0.62, c1, 0.42 + hot * 0.3); pa.light(W / 2, floor, W * 0.6, c2, 0.3 + hot * 0.2);
      // rays, a floor that goes on for ever, and three rings
      a.save(); a.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const q = (i * TAU) / 14 + t * 0.12; a.globalAlpha = (i % 2 ? 0.07 : 0.13) + hot * 0.1; a.fillStyle = i % 2 ? c2 : c1; a.beginPath(); a.moveTo(W / 2, cy); a.lineTo(W / 2 + Math.cos(q) * H, cy + Math.sin(q) * H); a.lineTo(W / 2 + Math.cos(q + 0.17) * H, cy + Math.sin(q + 0.17) * H); a.fill(); } a.restore();
      const g = a.createLinearGradient(0, floor - 6, 0, H); g.addColorStop(0, '#1b0b3dee'); g.addColorStop(1, '#12082b'); a.fillStyle = g; a.fillRect(0, floor - 4, W, H - floor + 4);
      pa.neon(() => { for (let i = -7; i <= 7; i++) { a.moveTo(W / 2 + i * W * 0.05, floor - 4); a.lineTo(W / 2 + i * W * 0.22, H + 4); } for (let i = 0; i < 4; i++) { const q = ((i + (t * 0.5) % 1) / 4) ** 2; a.moveTo(0, floor - 4 + q * (H - floor)); a.lineTo(W, floor - 4 + q * (H - floor)); } }, c1, 1, 0.5); pa.neon(() => { a.moveTo(0, floor - 4); a.lineTo(W, floor - 4); }, c2, 2, 0.8);
      const R = Math.min(W * 0.4, H * 0.37); for (let i = 0; i < 3; i++) pa.neon(() => { const q = t * (i % 2 ? -0.7 : 0.5) + i * 2; a.arc(W / 2, cy, R + i * 11 + hot * 10, q, q + 1.5 + i * 0.5); a.moveTo(W / 2 + Math.cos(q + Math.PI) * (R + i * 11 + hot * 10), cy + Math.sin(q + Math.PI) * (R + i * 11 + hot * 10)); a.arc(W / 2, cy, R + i * 11 + hot * 10, q + Math.PI, q + Math.PI + 0.9); }, i % 2 ? c2 : c1, 2.4, 0.9);
      for (let i = 0; i < 18; i++) { const q = (t * (0.08 + (i % 5) * 0.03) + i * 0.137) % 1; pa.light(((i * 97.3) % W) + Math.sin(t + i) * 10, floor - q * floor, 7 + (i % 3) * 4, i % 2 ? c1 : c2, Math.sin(q * Math.PI)); }
      b.setTransform(d, 0, 0, d, 0, 0); b.clearRect(0, 0, W, H); b.lineCap = 'round'; b.lineJoin = 'round'; const s = Math.min((H * 0.6) / f.h, (W * 0.62) / f.wide), born = calm ? 1 : Math.min(1, (now - when.current) / 0.45), pop = born < 1 ? 1 + Math.sin(born * Math.PI) * 0.14 : 1;
      pb.at(W / 2, floor + 4, 0, s * pop, s * (2 - pop), () => { pb.w = 2.8; pb.e(0, 1, f.wide * 0.42, 6, 'rgba(8,2,24,.55)'); f.draw(pb, { t, act: on ? 'skill' : 'idle', k: on ? k : 0, seed: 1, calm }); });
      if (!calm) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, [id]);
  return <><canvas ref={back} aria-hidden="true" /><canvas ref={front} className="kg-figure" aria-hidden="true" /></>;
}

export interface DeckProps { ids: string[]; at: string; look: Look; favours?: string[]; met?: string[]; onClose: () => void; children?: (id: string) => React.ReactNode }

/** a pile of cards, held up one at a time. Each one takes the whole screen. */
export function Deck({ ids, at, look, favours, met, onClose, children }: DeckProps) {
  const s = uiWords(look.lang), [i, setI] = useState(Math.max(0, ids.indexOf(at))), [fly, setFly] = useState<{ id: string; dir: number } | null>(null), [act, setAct] = useState(0), [story, setStory] = useState(false), [dx, setDx] = useState(0), from = useRef<{ x: number; y: number } | null>(null), box = useRef<HTMLDivElement>(null);
  const id = ids[i], c = CARD[id], w = wordsOf(id, look.names, look.words), k = c.skill && skillWords(c.skill, look.lang), [c1, c2] = neonOf(id), many = ids.length > 1;
  const go = (dir: number) => { if (!many) return; setFly({ id, dir }); setI((i + dir + ids.length) % ids.length); setStory(false); setDx(0); setAct((n) => n + 1); sfx('card'); setTimeout(() => setFly(null), 380); };
  useEffect(() => { box.current?.focus(); }, []);
  const key = (e: React.KeyboardEvent) => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') go(look.lang === 'ar' ? -1 : 1); else if (e.key === 'ArrowLeft') go(look.lang === 'ar' ? 1 : -1); };
  const note = (favours && lockedNote(id, favours.includes(id), look.lang)) ?? (met && !CARD[id].favour && !met.includes(id) ? s.notMet : undefined);
  return (
    <div className="kg kg-deck" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={w.name} onKeyDown={key} style={{ '--n1': c1, '--n2': c2 } as React.CSSProperties}>
      {many && <><i className="kg-under kg-u2" /><i className="kg-under kg-u1" /></>}
      <article key={id} className="kg-full" style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 26}deg)` : undefined }}>
        <div className="kg-spot" onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); }} onPointerMove={(e) => { if (from.current && many) setDx(e.clientX - from.current.x); }} onPointerCancel={() => { from.current = null; setDx(0); }}
          onPointerUp={(e) => { const f = from.current; from.current = null; if (!f) return; const x = e.clientX - f.x; if (Math.abs(x) > 56) go(x < 0 ? 1 : -1); else { setDx(0); if (Math.abs(x) < 8) { setAct((n) => n + 1); sfx('tap'); } } }}>
          <Spotlight id={id} act={act} />
          <span className="kg-pow">{c.skill === 'dontshake' ? '?' : c.power}</span>
          <span className="kg-where"><RowMark row={c.row} />{c.row === 'any' ? s.anywhere : s.layers[c.row]}</span>
        </div>
        <div className="kg-words">
          <h2 dir="auto">{w.name}</h2>
          {story ? <p className="kg-story" dir="ltr">{w.story}</p> : <><p className="kg-skill">{k ? <><b>{k.name}.</b> {k.text}</> : <b>{s.noSkill}.</b>}</p><p className="kg-quote" dir="ltr">{w.quote}</p></>}
          {note && <p className="kg-note">{note}</p>}
          <button type="button" className="kg-link" onClick={() => setStory(!story)}>{story ? s.back : s.story}</button>
          {children?.(id)}
        </div>
      </article>
      {fly && <div className={`kg-fly${fly.dir > 0 ? '' : ' kg-back'}`} aria-hidden="true" style={{ '--n1': neonOf(fly.id)[0] } as React.CSSProperties}><Portrait id={fly.id} tint={CARD[fly.id].favour ? 'favour' : CARD[fly.id].row} className="kg-ghost" /></div>}
      <button type="button" className="kg-x" aria-label={s.close} onClick={onClose}>×</button>
      {many && <nav className="kg-flip"><button type="button" className="kg-round" aria-label={s.prev} onClick={() => go(-1)}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7l7 7" /></svg></button><span dir="ltr">{i + 1} / {ids.length}</span><button type="button" className="kg-round" aria-label={s.next} onClick={() => go(1)}><svg viewBox="0 0 24 24"><path d="M9 5l7 7l-7 7" /></svg></button></nav>}
    </div>
  );
}
