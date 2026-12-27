'use client';
import { useEffect, useRef, useState } from 'react';
import type { FlashEngine } from '@/fokus/stage/flash';
import type { Teller } from '@/fokus/teller';
import type { Tale } from '@/fokus/stories';
import { reducedMotion } from '@/lib/fx';
import { useApp } from '../AppContext';
import { loadModel, webgl } from './room';
import { Sheet } from './Sheet';

/** One tale, told from start to finish. Without 3D it falls back to the words. */
export function TaleSheet({ tale, onClose, onDone }: { tale: Tale; onClose: () => void; onDone: (choice: number) => void }) {
  const { s } = useApp();
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  const close = useRef(onClose);
  done.current = onDone;
  close.current = onClose;
  const [plain, setPlain] = useState(false);
  // a tale without a question has only one way to go
  const [pick, setPick] = useState<number | null>(tale.question ? null : 0);

  useEffect(() => {
    if (!webgl()) {
      setPlain(true);
      return;
    }
    let gone = false;
    let eng: FlashEngine | undefined;
    let teller: Teller | undefined;
    void Promise.all([import('@/fokus/teller'), import('@/fokus/stage/flash'), loadModel()])
      .then(([T, F, buf]) => {
        if (gone || !root.current) return;
        const small = (navigator.hardwareConcurrency || 8) <= 4;
        teller = new T.Teller(root.current, tale, {
          engine: () => (eng ??= new F.FlashEngine(buf, small ? 7 : 9)),
          reduced: reducedMotion(),
          onDone: (_t, i) => done.current(i),
          onClose: () => close.current(),
        });
      })
      .catch(() => !gone && setPlain(true));
    return () => {
      gone = true;
      teller?.dispose();
      eng?.dispose();
    };
  }, [tale]);

  return (
    <Sheet title={s.fokus.title} onClose={onClose} tall>
      {/* the teller owns everything inside this element */}
      {!plain && <div ref={root} lang="en" dir="ltr" />}
      {plain && (
        <div className="stack" lang="en" dir="ltr">
          <p className="fk-her">{tale.ask}</p>
          <p className="card-body">{tale.lead}</p>
          {[...tale.shots, ...(tale.choices.length ? [] : tale.end)].map((x, i) => <p key={i} className="card-body">{x.cap} {x.wipe} {x.again}</p>)}
          {!tale.choices.length ? (
            <>
              {tale.moral && <p className="note-text">{tale.moral}</p>}
              <button type="button" className="btn btn-small" onClick={() => { done.current(0); close.current(); }}>{s.common.close}</button>
            </>
          ) : pick === null ? (
            <>
              <p className="card-title">{tale.question}</p>
              <div className="wrap">
                {tale.choices.map((c, i) => (
                  <button key={i} type="button" className="btn btn-small" onClick={() => { setPick(i); done.current(i); }}>
                    {c.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              {[...(tale.choices[pick]?.shots ?? []), ...tale.end].map((x, i) => <p key={i} className="card-body">{x.cap} {x.wipe} {x.again}</p>)}
              <p className="note-text">{tale.moral}</p>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
