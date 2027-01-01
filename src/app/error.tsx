'use client';
// A screen that fell over. A part of the app that is no longer on the site (an
// update came in between) is fetched again with one reload; a new version that
// breaks as soon as it has arrived goes back to the last one that worked here.
// Otherwise one button tries again. Her log is in the phone's storage and is not
// touched by any of this.
import { useEffect, useState } from 'react';
import { LANGS, readLang } from '@/i18n';
import { goBack, recoverFromChunk } from '@/lib/fresh';

export default function Fell({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [going, setGoing] = useState(false);
  const s = LANGS[typeof window === 'undefined' ? 'en' : readLang()];
  useEffect(() => {
    if (recoverFromChunk(error) || goBack()) setGoing(true);
  }, [error]);
  return (
    <main className="center-screen" role="alert">
      <p className="sub" style={{ textAlign: 'center' }}>{going ? s.fresh.back : s.fresh.broke}</p>
      {!going && (
        <button type="button" className="btn" onClick={() => reset()}>
          {s.fresh.again}
        </button>
      )}
    </main>
  );
}
