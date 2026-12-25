'use client';
// The important announcement. It is not a pill, not a call for help and not
// important. The page around the podium only listens for its beats.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Beat, Podium } from '@/fokus/stage/podium';
import type { Stage } from '@/fokus/stage/stage';
import { haptic, reducedMotion } from '@/lib/fx';
import { NAV_ICONS } from '@/lib/content';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { noise, wakeHall, type Noise } from './hall';
import { loadModel, webgl } from './room';

/** what breaks the silence, a different one each month */
const HUSH: { does: Noise; reads: string }[] = [{ does: 'cough', reads: '(Somebody coughs.)' }, { does: 'pen', reads: '(A pen rolls off a table.)' }, { does: 'clap', reads: '(One clap. Then regret.)' }];
/** the same evening without 3D: a picture, and the words when they are due */
const STILL: [number, Beat][] = [[600, 'paper'], [2200, 'breath'], [4000, 'fart'], [5200, 'hush'], [7000, 'noise'], [9400, 'say'], [11200, 'done']];

export function Announcement({ month, line, after, onClose }: { month: string; line: string; after: string; onClose: () => void }) {
  const { s } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState(false);
  const [words, setWords] = useState({ t: '(The room goes quiet.)', aside: true });
  /** phones let sound begin only after a tap, so she takes a seat first */
  const [seated, setSeated] = useState(false);
  const sit = useRef<() => void>(() => undefined);
  const [flash, setFlash] = useState(0);
  const [over, setOver] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;
  const hush = HUSH[Number(month.slice(5)) % HUSH.length];

  const beat = useRef<(b: Beat) => void>(() => undefined);
  beat.current = (b) => {
    switch (b) {
      case 'paper': noise('paper'); break;
      case 'tap': noise('tap'); setWords({ t: '(Tap, tap.)', aside: true }); noise('click'); setFlash((n) => n + 1); break;
      case 'breath': noise('breath'); setWords({ t: '(He breathes in.)', aside: true }); break;
      case 'fart': noise('fart'); haptic('heartbeat'); setWords({ t: '*fart*', aside: false }); break;
      case 'hush': setWords({ t: '', aside: true }); break;
      case 'noise': noise(hush.does); setWords({ t: hush.reads, aside: true }); break;
      case 'turn': noise('click'); setFlash((n) => n + 1); setWords({ t: '', aside: true }); break;
      case 'say': setWords({ t: `“${line}”`, aside: false }); break;
      case 'done': setWords({ t: after, aside: true }); setOver(true); break;
    }
  };

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, o = document.body.style.overflow;
    box.current?.focus();
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = o; before?.focus?.(); };
  }, []);

  useEffect(() => {
    let gone = false, down = false, raf = 0, last = 0, stage: Stage | undefined, podium: Podium | undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const play = () => STILL.forEach(([ms, b]) => timers.push(setTimeout(() => beat.current(b), ms)));
    let plain = false;
    const still = () => { if (gone) return; plain = true; setFlat(true); if (down) play(); };
    sit.current = () => { if (down) return; down = true; wakeHall(); setSeated(true); setWords({ t: '', aside: true }); if (plain) play(); };
    const size = () => {
      const v = view.current;
      if (!v || !stage) return;
      const r = Math.min(2, window.devicePixelRatio || 1), w = v.clientWidth || 360, h = v.clientHeight || 520;
      stage.renderer.setPixelRatio(r);
      stage.renderer.setSize(w, h, false);
      stage.camera.aspect = w / h;
      stage.camera.updateProjectionMatrix();
    };
    const calm = reducedMotion();
    const tick = (now: number) => {
      raf = 0;
      if (gone || !stage || !podium) return;
      if (!document.hidden) {
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        if (down) stage.anim.update(dt);
        if (down) podium.update(dt); else stage.anim.hold('announce', 0);
        stage.draw();
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    const go = async () => {
      if (!webgl() || !canvas.current) return still();
      const [S, P, model] = await Promise.all([import('@/fokus/stage/stage'), import('@/fokus/stage/podium'), loadModel()]);
      if (gone || !canvas.current) return;
      stage = new S.Stage({ canvas: canvas.current, model, background: '#1a1120', manual: true, shadows: true, shells: (navigator.hardwareConcurrency || 8) <= 4 ? 9 : 13, reduced: calm });
      stage.light(0, 0, 3.4);
      podium = new P.Podium(stage, { reduced: calm, on: (b) => beat.current(b) });
      size();
      window.addEventListener('resize', size);
      raf = requestAnimationFrame(tick);
    };
    void go().catch(still);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', size);
      podium?.dispose();
      stage?.dispose();
    };
  }, []);

  return createPortal(
    <div ref={box} tabIndex={-1} className="fk-doorstep fk-press" role="dialog" aria-modal="true" aria-label={s.fokus.title}>
      <div className="fk-door-root fk-door" lang="en" dir="ltr">
        <div ref={view} className="fk-door-view">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {flat ? <img src="/fokus/faces/stare.webp" alt="" /> : <canvas ref={canvas} role="img" aria-label="Foküs in a suit, at a lectern with five microphones" />}
          {flash > 0 && !reducedMotion() && <i key={flash} className="fk-flashbulb" aria-hidden="true" />}
        </div>
        <div className="fk-door-foot">
          <p className={`fk-door-says${words.aside ? ' fk-aside' : ''}`} aria-live="polite">{words.t}</p>
          {!seated && <div className="fk-row fk-door-row"><button type="button" className="fk-b fk-main" onClick={() => sit.current()}>Take a seat</button></div>}
          {over && <div className="fk-row fk-door-row"><button type="button" className="fk-b fk-main" onClick={onClose}>Thank you for your honesty</button></div>}
        </div>
      </div>
      <button type="button" className="icon-btn fk-door-x" onClick={onClose} aria-label={s.common.close}><Icon d={NAV_ICONS.close} /></button>
    </div>,
    document.body,
  );
}
