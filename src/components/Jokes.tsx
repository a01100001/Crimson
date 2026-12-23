'use client';
import { useEffect, useRef } from 'react';
import { fmt } from '@/i18n';
import { JOKE_COUNT, LOW_AT, jokeText, pickJoke, poolFor } from '@/lib/jokes';
import type { JokeState } from '@/lib/jokes';
import { useApp } from './AppContext';

const STATE_KEY = 'state';

/**
 * Her daily joke from the 678-joke cycle. The first time a day is opened, the
 * pick is saved; when a round runs out, it starts over and he gets a push and
 * a card asking for new jokes.
 */
export function DailyJoke({ phase }: { phase: string }) {
  const { vault, today, lang, prefs, meta, s } = useApp();
  const idRef = useRef<string | null>(null);
  const items = vault.list('jokeState');
  const prev = items[0]?.data as JokeState | undefined;
  const p = pickJoke(prev, phase, today);
  const busy = useRef(false);

  useEffect(() => {
    if (!p.changed || busy.current || meta.role !== 'tracker') return;
    busy.current = true;
    void (async () => {
      try {
        const id = idRef.current ?? (idRef.current = await vault.idFor('jokeState', STATE_KEY));
        // Re-read right before writing: another tab may have picked already.
        const latest = vault.get('jokeState', id);
        const again = pickJoke(latest, phase, today);
        if (!again.changed) return;
        await vault.put('jokeState', again.state, { id });
        const low = again.left <= LOW_AT && again.state.lowRound !== again.state.round;
        if (low && !again.wrapped) await vault.put('jokeState', { ...again.state, lowRound: again.state.round }, { id });
        if (again.wrapped || low) {
          // A signal record carries the push; its text is neutral on the lock screen.
          const sig = await vault.put('signal', { code: again.wrapped ? 'jokes' : 'jokesLow', at: new Date().toISOString(), from: 'tracker' });
          if (vault.online) await vault.notifyPartner(sig, 'jokes').catch(() => undefined);
        }
      } finally {
        busy.current = false;
      }
    })();
  }, [p.changed, phase, today, vault, meta.role]);

  void s;
  return <p className="sub">{jokeText(p.joke, lang, prefs.hisName || 'him')}</p>;
}

/** His side: a heads-up when her jokes are running low or have started over. */
export function JokesCard({ phase }: { phase: string }) {
  const { vault, s, prefs } = useApp();
  const st = vault.list('jokeState')[0]?.data as JokeState | undefined;
  const ackItem = vault.list('jokeAck')[0];
  const ack = ackItem?.data ?? { round: 1 };
  if (!st) return null;
  const left = poolFor(phase).filter((j) => !st.seen.includes(j.id)).length;
  const done = st.round > 1 && ack.round < st.round;
  const low = !done && st.lowRound === st.round && ack.lowRound !== st.round && left <= LOW_AT;
  if (!done && !low) return null;
  const her = prefs.herName || 'She';
  const save = async () => {
    const id = ackItem?.id ?? (await vault.idFor('jokeAck', 'ack'));
    await vault.put('jokeAck', done ? { round: st.round, lowRound: ack.lowRound } : { round: ack.round, lowRound: st.round }, { id });
  };
  return (
    <section className="card" aria-label={done ? s.jokes.doneTitle : s.jokes.lowTitle}>
      <span className="card-title">{done ? s.jokes.doneTitle : s.jokes.lowTitle}</span>
      <span className="card-body">{done ? fmt(s.jokes.doneBody, { her, total: JOKE_COUNT, round: st.round }) : fmt(s.jokes.lowBody, { her, n: left })}</span>
      <button type="button" className="btn btn-small" style={{ marginTop: 6 }} onClick={save}>
        {s.jokes.ack}
      </button>
    </section>
  );
}
