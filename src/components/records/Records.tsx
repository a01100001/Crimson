'use client';
import { useEffect, useRef, useState } from 'react';
import './records.css';
import { fmt } from '@/i18n';
import { NAV_ICONS } from '@/lib/content';
import { ACCEPT, addDisc, discs, editDisc, FEELS, OLD, removeDisc, SHELF_MAX, type Disc, type Feel } from '@/lib/vinyl';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { Sheet } from '../fokus/Sheet';
import { pause, playing, resume, stop, usePlaying } from './player';
import { Sleeve } from './Sleeve';
import { WORDS } from './words';

const Glyph = ({ d }: { d: string }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;
const PAUSE = 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z', PLAY = 'M7 3.5v17l14-8.5z', STOP = 'M5 5h14v14H5z';

/** What's on, with the needle in her hand. */
export function NowPlaying() {
  const { lang, s, toast } = useApp(), w = WORDS[lang], p = usePlaying();
  if (!p.disc) return null;
  return (
    <section className="rc-now" aria-label={w.title}>
      <span className={`rc-disc${p.on ? ' rc-turn' : ''}`} aria-hidden="true"><Sleeve disc={p.disc} /></span>
      <span className="rc-what" dir="auto"><b>{p.disc.title}</b><span className="small" role="status">{p.missing ? w.missing : p.wait && p.on ? w.crackle : p.disc.band}</span></span>
      {!p.missing && <button type="button" className="rc-key" aria-label={p.on ? w.pause : w.resume} onClick={() => (p.on ? pause() : resume() && toast(s.fokus.humOff))}><Glyph d={p.on ? PAUSE : PLAY} /></button>}
      <button type="button" className="rc-key" aria-label={w.stop} onClick={stop}><Glyph d={STOP} /></button>
    </section>
  );
}

/** The shelf from close up. */
export function RecordsSheet({ names, onDisc, onMood, onClose }: { names: Record<string, string>; onDisc: (d: Disc) => void; onMood: () => void; onClose: () => void }) {
  const { vault, lang, meta } = useApp(), w = WORDS[lang], her = meta.role === 'tracker', p = usePlaying();
  const all = discs(vault);
  return (
    <Sheet title={w.title} onClose={onClose} tall>
      <p className="sub">{fmt(her ? w.lead : w.leadHim, names)}</p>
      <NowPlaying />
      {all.length > 0 ? (
        <>
          <button type="button" className="btn" onClick={onMood}>{her ? w.mood : w.any}</button>
          <div className="rc-wall">
            {all.map((d) => {
              const on = p.disc?.id === d.id;
              return (
                <button key={d.id} type="button" className={`rc-rec${on ? ' rc-out' : ''}${on && p.on ? ' rc-turn' : ''}`} aria-pressed={on} aria-label={fmt(w.play, { title: d.band ? fmt(w.by, { title: d.title, band: d.band }) : d.title })} onClick={() => onDisc(d)}>
                  <span className="rc-pack"><i className="rc-vinyl" /><Sleeve disc={d} /></span>
                  <span className="rc-label" dir="auto"><b>{d.title}</b>{d.band && <span>{d.band}</span>}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : <div className="stack" style={{ gap: 4 }}><b>{w.empty}</b><span className="small">{fmt(w.emptySub, names)}</span></div>}
      {!her && <RecordTools />}
    </Sheet>
  );
}

const Feels = ({ on, set, label }: { on: Feel[]; set: (f: Feel[]) => void; label: string }) => {
  const w = WORDS[useApp().lang];
  return (
    <div className="wrap" role="group" aria-label={label}>
      <button type="button" className="chip rc-chip" aria-pressed={!on.length} onClick={() => set([])}>{w.anyDay}</button>
      {FEELS.map((f) => <button key={f} type="button" className="chip rc-chip" aria-pressed={on.includes(f)} onClick={() => set(on.includes(f) ? on.filter((x) => x !== f) : [...on, f])}>{w.feels[f]}</button>)}
    </div>
  );
};

/** His side: many songs at once, from the phone or dropped on a computer. */
export function RecordTools() {
  const { vault, lang, theme, version } = useApp(), w = WORDS[lang];
  const [feels, setFeels] = useState<Feel[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState('');
  const [toGo, setToGo] = useState(0);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // songs are big: say so until the last one has left
  useEffect(() => {
    if (!vault.online) return;
    let on = true;
    const look = () => void vault.filesWaiting().then((n) => on && setToGo(n));
    look();
    const id = setInterval(look, 2000);
    return () => { on = false; clearInterval(id); };
  }, [vault, version]);

  const take = async (files: File[]) => {
    if (!files.length || busy) return;
    setBusy(true);
    const out: string[] = [];
    let n = 0;
    for (const [i, f] of files.entries()) {
      if (alive.current) setMsg(fmt(w.adding, { i: i + 1, n: files.length, name: f.name }));
      const no = await addDisc(vault, f, feels).catch(() => 'read' as const);
      if (no) out.push(`${f.name} (${w.no[no]})`);
      else n++;
    }
    if (!alive.current) return;
    setMsg([n > 0 && fmt(w.added, { n }), out.length > 0 && fmt(w.left, { list: out.join(', ') })].filter(Boolean).join(' '));
    setBusy(false);
  };
  const all = discs(vault);
  const mb = (b: number) => Math.round(b / 1048576);
  return (
    <div className={`card rc-tools${over ? ' rc-over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take([...e.dataTransfer.files]); }}>
      <span className="card-title">{w.title}</span>
      <span className="card-body">{w.forWhat}</span>
      <Feels on={feels} set={setFeels} label={w.forWhat} />
      <label className="btn" style={{ cursor: 'pointer' }} aria-disabled={busy}>
        {w.add}
        <input type="file" multiple accept={ACCEPT} className="sr-only" disabled={busy} onChange={async (e) => {
          const input = e.target;
          await take([...(input.files ?? [])]);
          input.value = ''; // only now: a phone may let go of the files when this is emptied
        }} />
      </label>
      {msg && <span className="small" role="status">{msg}</span>}
      {toGo > 0 && <span className="small">{fmt(w.sending, { n: toGo })}</span>}
      <span className="small">{w.how}</span>
      {all.length > 0 && <span className="small">{fmt(w.room, { n: all.length, mb: mb(all.reduce((n, d) => n + d.bytes, 0)), max: mb(SHELF_MAX) })}</span>}
      {all.map((d) => (
        <div key={d.id} className="rc-row">
          <button type="button" className="rc-line" aria-expanded={open === d.id} aria-label={fmt(w.edit, { title: d.title })} onClick={() => setOpen(open === d.id ? '' : d.id)}>
            <Sleeve disc={d} />
            <span className="rc-what" dir="auto"><b>{d.title}</b><span className="small">{[d.band, d.feels.map((f) => w.feels[f]).join(', ') || w.anyDay].filter(Boolean).join(' · ')}</span></span>
            <Icon d={NAV_ICONS.next} width={theme.iconW} />
          </button>
          {open === d.id && <Edit disc={d} onGone={() => setOpen('')} />}
        </div>
      ))}
    </div>
  );
}

function Edit({ disc, onGone }: { disc: Disc; onGone: () => void }) {
  const { vault, lang } = useApp(), w = WORDS[lang];
  const [title, setTitle] = useState(disc.title), [band, setBand] = useState(disc.band), [sure, setSure] = useState(false);
  const keep = () => { if (title.trim() && (title.trim() !== disc.title || band.trim() !== disc.band)) void editDisc(vault, disc.id, { title: title.trim().slice(0, 80), band: band.trim().slice(0, 80) }); };
  return (
    <div className="stack rc-edit">
      {disc.id !== OLD && (
        <>
          <label className="field"><span className="small">{w.name}</span><input className="input" dir="auto" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} onBlur={keep} /></label>
          <label className="field"><span className="small">{w.band}</span><input className="input" dir="auto" maxLength={80} value={band} onChange={(e) => setBand(e.target.value)} onBlur={keep} /></label>
          <Feels on={disc.feels} set={(feels) => void editDisc(vault, disc.id, { feels })} label={w.forWhat} />
        </>
      )}
      <button type="button" className="btn btn-ghost" onClick={() => { if (!sure) return setSure(true); if (playing().disc?.id === disc.id) stop(); void removeDisc(vault, disc); onGone(); }}>{sure ? w.sure : w.remove}</button>
    </div>
  );
}
