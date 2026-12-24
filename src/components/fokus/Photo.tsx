'use client';
import { useEffect, useRef, useState } from 'react';
import { okImage } from './HotSheet';
import { useFokus } from './useFokus';

/** One photo of the guest book. It's only decrypted when it comes into view. */
export function Photo({ id, alt, className, onClick }: { id: string; alt: string; className?: string; onClick?: (dataUrl: string) => void }) {
  const { vault, version, s } = useFokus();
  const [url, setUrl] = useState<string | null>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  const box = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (near || !box.current) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: '300px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, [near]);
  useEffect(() => {
    if (!near || url) return;
    let on = true;
    void vault.read('fokusImage', id).then((d) => on && d && okImage(d.dataUrl) && setUrl(d.dataUrl));
    return () => {
      on = false;
    };
    // `version` moves when something has arrived from the other phone
  }, [near, url, id, vault, version]);
  return (
    <button ref={box} type="button" className={className ?? 'fk-snap'} aria-label={url ? alt : s.fokus.photoComing} disabled={!url} onClick={() => url && onClick?.(url)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" /> : <span className="small" aria-hidden="true">…</span>}
    </button>
  );
}
