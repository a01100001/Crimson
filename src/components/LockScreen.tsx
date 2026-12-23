'use client';
import { useEffect, useState } from 'react';
import { fmt, type Strings } from '@/i18n';
import { checkPin, getLock, pinCooldown, unlockBio } from '@/lib/lock';

export function LockScreen({ s, onUnlock }: { s: Strings; onUnlock: () => void }) {
  const cfg = getLock();
  const [mode, setMode] = useState<'bio' | 'pin'>(cfg.kind === 'bio' ? 'bio' : 'pin');
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState<string>();

  const tryBio = async () => {
    if (cfg.credId && (await unlockBio(cfg.credId))) onUnlock();
  };
  useEffect(() => {
    if (mode === 'bio') void tryBio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const len = cfg.pinLen ?? 4;
  const press = async (d: string) => {
    const next = (pin + d).slice(0, len);
    setPin(next);
    setMsg(undefined);
    if (next.length < len) return;
    const wait = pinCooldown();
    if (wait > 0) {
      setMsg(fmt(s.lock.wait, { s: Math.ceil(wait / 1000) }));
      setPin('');
      return;
    }
    if (await checkPin(cfg, next)) onUnlock();
    else {
      setMsg(s.lock.wrongPin);
      setPin('');
    }
  };

  return (
    <main className="center-screen" aria-label={s.lock.title}>
      <h1 style={{ textAlign: 'center' }}>{s.lock.title}</h1>
      <p className="sub" style={{ textAlign: 'center' }}>{s.lock.sub}</p>
      {mode === 'bio' ? (
        <div className="stack">
          <button type="button" className="btn" onClick={tryBio}>
            {s.lock.unlockBio}
          </button>
          {cfg.pinHash && (
            <button type="button" className="link-btn" style={{ textAlign: 'center' }} onClick={() => setMode('pin')}>
              {s.lock.usePin}
            </button>
          )}
        </div>
      ) : (
        <div className="stack" style={{ gap: 18 }}>
          <span className="label" style={{ textAlign: 'center' }}>{s.lock.pinTitle}</span>
          <div className="pin-dots" aria-hidden="true">
            {Array.from({ length: len }, (_, i) => (
              <span key={i} className={i < pin.length ? 'on' : ''} />
            ))}
          </div>
          <div className="pin-pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
              k === '' ? (
                <span key={i} />
              ) : (
                <button
                  key={i}
                  type="button"
                  aria-label={k === '⌫' ? s.common.delete : k}
                  onClick={() => {
                    if (k === '⌫') {
                      setPin(pin.slice(0, -1));
                      return;
                    }
                    void press(k);
                  }}
                >
                  {k}
                </button>
              ),
            )}
          </div>
          {msg && <span className="error" style={{ textAlign: 'center' }}>{msg}</span>}
          {cfg.kind === 'bio' && (
            <button type="button" className="link-btn" style={{ textAlign: 'center' }} onClick={() => setMode('bio')}>
              {s.lock.unlockBio}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
