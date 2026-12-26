'use client';
import { useState } from 'react';
import { errorText, fmt, type Strings } from '@/i18n';
import { SEES, type Sees } from '@/lib/sharing';
import { chooseSees } from '@/lib/sharingSync';
import { useApp } from './AppContext';

/** The three answers. Nothing is picked for her. */
export function SeesPicker({ s, value, onPick, busy }: { s: Strings; value?: Sees; onPick: (x: Sees) => void; busy?: boolean }) {
  return (
    <div className="stack" role="group" aria-label={s.sees.title}>
      {SEES.map((k) => (
        <button key={k} type="button" className="sees" aria-pressed={value === k} disabled={busy} onClick={() => onPick(k)}>
          <b>{s.sees[k]}</b>
          <span>{s.sees[`${k}Sub`]}</span>
        </button>
      ))}
      <span className="small">{s.sees.stories}</span>
    </div>
  );
}

function usePick() {
  const { s, vault, meta, choice, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const pick = async (x: Sees) => {
    if (x === choice?.sees) return;
    setBusy(true);
    try {
      await chooseSees(vault, x, meta.mode === 'cloud');
      toast(s.sees[`${x}Done`]);
    } catch (e) {
      toast(errorText(s, e));
    } finally {
      setBusy(false);
    }
  };
  return { pick, busy };
}

/** In Settings, for as long as they both use this. */
export function SeesSettings() {
  const { s, choice, prefs } = useApp();
  const { pick, busy } = usePick();
  const him = prefs.hisName || 'Ata';
  return (
    <div className="stack">
      <p className="sub">{s.sees.sub}</p>
      <SeesPicker s={s} value={choice?.sees ?? 'none'} onPick={pick} busy={busy} />
      <span className="small">{fmt(s.sees.past, { him })}</span>
      {prefs.pill?.enabled && prefs.pill.partnerAlert && choice?.sees !== 'all' && <span className="small">{fmt(s.sees.pillNote, { him })}</span>}
    </div>
  );
}

/** On her Today, only if the question got lost on the way in. */
export function SeesAsk() {
  const { s, meta, choice } = useApp();
  const { pick, busy } = usePick();
  if (meta.role !== 'tracker' || meta.mode !== 'cloud' || choice) return null;
  return (
    <section className="stack" aria-label={s.sees.title}>
      <h2>{s.sees.title}</h2>
      <p className="sub">{s.sees.sub}</p>
      <SeesPicker s={s} onPick={pick} busy={busy} />
    </section>
  );
}
