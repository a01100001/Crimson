'use client';
import { useEffect, useState } from 'react';
import { errorKey, errorText, fmt } from '@/i18n';
import { currentPushState, enablePush, needsInstallForPush, pushReady } from '@/lib/push';
import { useApp } from '../AppContext';
import { readState } from './useFokus';

const KEY = 'dongu.ring'; // she has answered, on this phone
const answered = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } };
const remember = (yes: boolean) => { try { localStorage.setItem(KEY, yes ? 'yes' : 'no'); } catch { /* private mode */ } };

/** Whether this phone may make a sound. She is asked once, by him, on his first evening. */
export function useRing() {
  const { meta, s, toast } = useApp();
  const [ask, setAsk] = useState(false);
  const could = meta.role === 'tracker' && meta.mode === 'cloud' && pushReady() && !needsInstallForPush();
  useEffect(() => {
    if (!could || answered()) return;
    let gone = false;
    void currentPushState().then((x) => !gone && setAsk(x === 'off')).catch(() => undefined);
    return () => void (gone = true);
  }, [could]);
  /** true when the phone will ring from now on */
  const answer = async (yes: boolean): Promise<boolean> => {
    try {
      if (yes) await enablePush();
      remember(yes);
      setAsk(false);
      return yes;
    } catch (e) {
      const no = errorKey(e) === 'err.pushDenied';
      if (no) { remember(false); setAsk(false); }
      else toast(errorText(s, e)); // the server's fault, so she is asked again another day
      return false;
    }
  };
  return { ask, answer };
}

/** She left before he could ask her. */
export function RingAsk() {
  const { s, vault, prefs } = useApp();
  const { ask, answer } = useRing();
  if (!ask || !readState(vault).week?.home) return null;
  return (
    <div className="card">
      <span className="card-title">{s.fokus.ringTitle}</span>
      <span className="card-body">{fmt(s.fokus.ringSub, { him: prefs.hisName || 'Ata' })}</span>
      <div className="wrap" style={{ marginTop: 6 }}>
        <button type="button" className="btn btn-small" onClick={() => void answer(true)}>{s.fokus.ringYes}</button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => void answer(false)}>{s.fokus.ringNo}</button>
      </div>
    </div>
  );
}
