'use client';
import { useEffect, useState } from 'react';
import type { Strings } from '@/i18n';
import { canInstall, install } from '@/lib/home';
import { isIos } from '@/lib/push';

/** Before anything else, on a phone: out of the browser and onto the home screen. */
export function HomeFirst({ s, onHere }: { s: Strings; onHere: () => void }) {
  const h = s.home;
  const ios = isIos();
  const [can, setCan] = useState(canInstall);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const ready = () => setCan(canInstall());
    const added = () => setDone(true);
    window.addEventListener('install-ready', ready);
    window.addEventListener('appinstalled', added);
    return () => {
      window.removeEventListener('install-ready', ready);
      window.removeEventListener('appinstalled', added);
    };
  }, []);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ios ? '/icons/fox-180.png' : '/icons/paw-192.png'} alt="" width={84} height={84} className="home-paw" />
      <h1>{done ? h.doneTitle : h.title}</h1>
      <p className="sub">{done ? h.doneSub : h.sub}</p>
      {!done && can && (
        <button type="button" className="btn" onClick={() => void install().then((yes) => (yes ? setDone(true) : setCan(false))).catch(() => setCan(false))}>
          {h.add}
        </button>
      )}
      {!done && !can && (
        <ol className="home-steps">
          {(ios ? h.ios : h.android).map((x) => <li key={x}>{x}</li>)}
        </ol>
      )}
      <button type="button" className="link-btn" onClick={onHere}>{h.here}</button>
    </>
  );
}
