'use client';
import { useEffect, useState } from 'react';
import { fmt } from '@/i18n';
import { fill } from '@/fokus/brain';
import { photoToDataUrl } from '@/lib/image';
import { burst, haptic } from '@/lib/fx';
import { useApp } from '../AppContext';
import { startFilm, warmFilm } from '../film/play';
import { Sheet } from './Sheet';
import { loadFokus } from './useFokus';

const KEY = 'dongu.hot';
/** Walks through all of them in a shuffled order before any comes back. */
function nextIndex(n: number): number {
  let bag: number[] = [];
  try {
    bag = (JSON.parse(localStorage.getItem(KEY) ?? '[]') as number[]).filter((x) => Number.isInteger(x) && x >= 0 && x < n);
  } catch {
    /* start over */
  }
  if (!bag.length) {
    bag = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  const x = bag.pop()!;
  try {
    localStorage.setItem(KEY, JSON.stringify(bag));
  } catch {
    /* private mode */
  }
  return x;
}

export const okImage = (d: string) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d);

export function HotSheet({ onClose }: { onClose: () => void }) {
  const { s, vault, prefs, meta, toast } = useApp();
  const him = prefs.hisName || 'Ata';
  const [hot, setHot] = useState<string[]>([]);
  const [line, setLine] = useState('');
  const [told, setTold] = useState(false);
  const pics = vault.list('fokusImage').filter((x) => okImage(x.data.dataUrl)).sort((a, b) => a.data.at.localeCompare(b.data.at));
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    void loadFokus().then((d) => {
      if (!on || !d.hot.length) return;
      setHot(d.hot);
      setLine(d.hot[nextIndex(d.hot.length)]);
    });
    return () => {
      on = false;
    };
  }, []);
  const hers = meta.role === 'tracker';
  useEffect(() => { if (hers) warmFilm(vault, told ? 'him' : 'her'); }, [vault, hers, told]);
  const shown = pics.find((x) => x.id === open);
  return (
    <Sheet title={s.fokus.hotTitle} onClose={onClose}>
      <div className="fk-hot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fokus/faces/stare.webp" alt="" width={150} height={150} />
        <p className="fk-says" lang="en" dir="ltr" aria-live="polite">{fill(line, prefs.herName || 'old friend', him)}</p>
      </div>
      <button type="button" className="btn" disabled={!hot.length} onClick={(e) => { setLine(hot[nextIndex(hot.length)]); burst(e.currentTarget, 'hearts', 8); haptic('tap'); }}>
        {s.fokus.hotAnother}
      </button>
      {meta.role === 'tracker' && (
        <button
          type="button"
          className="btn btn-ghost"
          disabled={told}
          onClick={async () => {
            const id = await vault.put('signal', { code: 'hot', at: new Date().toISOString(), from: 'tracker' });
            setTold(true);
            const film = startFilm(vault, 'her', 'stage', { rule: 'ask' });
            if (vault.online) await vault.notifyPartner(id, 'signal').catch(() => undefined);
            await film;
            if (!vault.online) return toast(s.us.localOnly);
            toast(s.fokus.hotTold);
          }}
        >
          {fmt(s.fokus.hotTell, { him })}
        </button>
      )}
      <span className="label">{s.fokus.hotPictures}</span>
      {shown && (
        <div className="stack">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shown.data.dataUrl} alt="" className="fk-pic" />
          <div className="row">
            <button type="button" className="btn btn-small btn-ghost" onClick={() => setOpen(null)}>{s.common.close}</button>
            <button type="button" className="btn btn-small btn-ghost" onClick={() => { setOpen(null); void vault.remove('fokusImage', shown.id); }}>{s.common.delete}</button>
          </div>
        </div>
      )}
      <div className="wrap">
        {pics.map((x, i) => (
          <button key={x.id} type="button" className="fk-thumb" aria-label={`${s.fokus.hotPictures} ${i + 1}`} onClick={() => setOpen(x.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.data.dataUrl} alt="" />
          </button>
        ))}
        <label className="btn btn-ghost btn-small" style={{ cursor: 'pointer' }}>
          {s.fokus.hotAdd}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                await vault.put('fokusImage', { dataUrl: await photoToDataUrl(f, 900, 0.72), at: new Date().toISOString(), from: meta.role });
                toast(s.common.saved);
              } catch {
                toast(s.errors['err.generic']);
              }
            }}
          />
        </label>
      </div>
      <span className="small">{s.fokus.hotPrivate}</span>
    </Sheet>
  );
}
