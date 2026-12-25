'use client';
import { useState } from 'react';
import { errorText, fmt } from '@/i18n';
import { sendLoginCode, signInAgain } from '@/lib/session';
import { useApp } from './AppContext';

/** Shows itself only when the server no longer knows this phone. Everything she
 * has written stays where it is; without this the only way back in was to wipe the phone. */
export function SignInAgain() {
  const { s, meta, vault, toast } = useApp();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  if (!vault.signedOut) return null;
  const t = s.again;
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr(undefined);
    try {
      await fn();
    } catch (e) {
      setErr(errorText(s, e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="screen" style={{ minHeight: 0, paddingBottom: 0 }}>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            if (!sent) {
              await sendLoginCode(meta.email ?? '', { known: true });
              return setSent(true);
            }
            await signInAgain(meta, code);
            toast(t.done);
            void vault.welcomeBack();
          });
        }}
      >
        <span className="card-title">{t.title}</span>
        <span className="card-body">{sent ? fmt(s.onboarding.codeSentTo, { email: meta.email ?? '' }) : t.body}</span>
        {sent && (
          <label className="field">
            <span className="small">{s.onboarding.code}</span>
            <input className="input" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} />
          </label>
        )}
        {err && <span className="small" role="alert">{err}</span>}
        <button type="submit" className="btn btn-small" disabled={busy || (sent && code.length < 6)}>
          {sent ? s.onboarding.verify : t.send}
        </button>
      </form>
    </section>
  );
}
