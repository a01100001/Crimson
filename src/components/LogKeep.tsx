'use client';
// Settings: is her log safe on this phone, and a copy of it that she keeps herself.
import { useEffect, useRef, useState } from 'react';
import { dateLong, errorText, fmt } from '@/i18n';
import { diffDays } from '@/lib/dates';
import { handOver, keptState, lastCopy, markCopy, usedMB, type Kept } from '@/lib/keep';
import { copyName, makeCopy, readCopy, restoreCopy } from '@/lib/logCopy';
import { readText } from '@/lib/readFile';
import { useApp } from './AppContext';

export function LogKeep() {
  const { s, vault, today, toast } = useApp();
  const S = s.settings;
  const [kept, setKept] = useState<Kept>('unknown');
  const [mb, setMb] = useState<number>();
  const [last, setLast] = useState<string>();
  const [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void keptState().then(setKept);
    void usedMB().then(setMb);
    setLast(lastCopy());
  }, []);

  const save = async () => {
    setBusy(true);
    try {
      const got = await handOver(copyName(today), JSON.stringify(makeCopy(vault), null, 1), 'application/json');
      if (got !== 'cancelled') {
        markCopy(today);
        setLast(today);
        toast(S.copyDone);
      }
    } finally {
      setBusy(false);
    }
  };

  const back = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      const c = readCopy(await readText(f));
      const made = c.made.slice(0, 10);
      if (!window.confirm(fmt(S.copyBackConfirm, { date: dateLong(s, made), periods: c.periods.length, days: c.days.length, pill: c.pill.length }))) return;
      const r = await restoreCopy(vault, c);
      const n = r.periods + r.days + r.pill;
      toast(n || r.settings ? fmt(S.copyBackDone, { n, had: r.had }) : S.copyBackNone);
    } catch (e) {
      toast(errorText(s, e));
    } finally {
      setBusy(false);
      if (pick.current) pick.current.value = '';
    }
  };

  return (
    <>
      <p className="sub" data-testid="log-kept">
        {kept === 'kept' ? S.kept : kept === 'maybe' ? S.keptMaybe : S.keptUnknown}
        {mb !== undefined && ` ${fmt(S.used, { mb })}`}
      </p>
      <p className="sub" data-testid="log-copy-last">
        {last ? fmt(S.copyLast, { date: dateLong(s, last) }) : S.copyNever}
        {last && diffDays(last, today) > 31 && ` ${S.copyOld}`}
      </p>
      <button type="button" className="btn" disabled={busy} onClick={() => void save()}>
        {S.copyMake}
      </button>
      <span className="small">{S.copyNote}</span>
      <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => pick.current?.click()}>
        {S.copyBack}
      </button>
      <input ref={pick} type="file" accept="application/json,.json" hidden onChange={(e) => void back(e.target.files?.[0])} />
      <span className="small">{S.copyBackNote}</span>
    </>
  );
}
