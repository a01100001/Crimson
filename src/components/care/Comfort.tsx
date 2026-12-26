'use client';
import './care.css';
import { useMemo, useState } from 'react';
import { fmt } from '@/i18n';
import { LOW } from '@/fokus/brain';
import { addComfort, comforts, fits, KINDS, markSeen, oneFor, safeLink, seenUntil, TIP_MAX, WHENS, type Kind, type Tip, type When } from '@/lib/comfort';
import { NAV_ICONS } from '@/lib/content';
import { discs, pickDisc } from '@/lib/vinyl';
import { useApp } from '../AppContext';
import { Sheet } from '../fokus/Sheet';
import { Icon } from '../Icon';
import { heard, play, stop, usePlaying } from '../records/player';
import { CARE } from './words';

type Line = { text: string; kind: Kind; when: When } & Partial<Tip>;

function useComfort() {
  const app = useApp(), { vault, meta, lang, prefs } = app;
  const w = CARE[lang], theirs = comforts(vault);
  const ours = useMemo(() => KINDS.flatMap((kind) => w.base[kind].map(([when, text]): Line => ({ text, kind, when }))), [w]);
  const names = { tracker: prefs.herName || 'Rima', partner: prefs.hisName || 'Ata' };
  const by = (x: Line) => (!x.from ? '' : x.from === meta.role ? w.you : fmt(w.from, { name: names[x.from] }));
  return { ...app, w, her: meta.role === 'tracker', him: names.partner, theirs, ours, names, by };
}

function OpenLink({ x }: { x: Line }) {
  const { lang } = useApp(), w = CARE[lang];
  return x.link ? <a className="btn btn-small" href={x.link} target="_blank" rel="noopener noreferrer" aria-label={fmt(w.openLabel, { text: x.text })}>{w.open}</a> : null;
}

/** Her Today, only when the day calls for it: one thing, not a list. */
export function ComfortCard({ when }: { /** none on an ordinary day */ when?: When }) {
  const c = useComfort(), { w, today, her, logs } = c;
  const [turn, setTurn] = useState(0), [open, setOpen] = useState(false);
  const log = logs.find((l) => l.date === today);
  const rough = (log?.cramp ?? 0) >= 3 || !!log?.moods?.some((m) => LOW.includes(m));
  if (!her || (!when && !rough)) return null;
  const day = Number(today.slice(8)) + Number(today.slice(5, 7)) * 31;
  const x = oneFor<Line>(fits(c.theirs, when ?? 'any'), fits(c.ours, when ?? 'any'), day, turn)!;
  return (
    <section className="note-card" aria-label={w.now}>
      <span className="note-from">{w.now}</span>
      <span className="note-text" aria-live="polite">{x.text}</span>
      {c.by(x) && <span className="small care-by">{c.by(x)}</span>}
      <div className="wrap care-acts">
        <OpenLink x={x} />
        <button type="button" className="btn btn-small btn-ghost" onClick={() => setTurn(turn + 1)}>{w.another}</button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => setOpen(true)}>{w.all}</button>
      </div>
      {open && <ComfortSheet start={when} onClose={() => { markSeen(); setOpen(false); }} />}
    </section>
  );
}

export function ComfortRow({ when }: { when?: When }) {
  const c = useComfort(), { w } = c;
  const [open, setOpen] = useState(false);
  const fresh = c.her ? c.theirs.filter((x) => x.from === 'partner' && x.at > seenUntil()).length : 0;
  return (
    <>
      <button type="button" className="list-item care-row" onClick={() => setOpen(true)}>
        <span className="grow"><b>{w.comfort}</b><span className="small">{fresh ? fmt(w.fresh, { n: fresh, him: c.him }) : c.her ? w.rowHer : w.rowHis}</span></span>
        <Icon d={NAV_ICONS.next} size={18} />
      </button>
      {open && <ComfortSheet start={when} onClose={() => { markSeen(); setOpen(false); }} />}
    </>
  );
}

function Shelf() {
  const { vault, logs, today, lang, toast } = useApp(), w = CARE[lang], now = usePlaying();
  const moods = logs.find((l) => l.date === today)?.moods ?? [];
  // the same one for as long as the page is open
  const [disc] = useState(() => pickDisc(discs(vault), moods, heard()));
  if (!disc) return null;
  const on = now.disc?.id === disc.id && (now.on || now.wait);
  return (
    <div className="list-item">
      <span className="grow card-body">{fmt(w.shelf, { title: disc.title })}</span>
      <button type="button" className="btn btn-small" onClick={() => { if (on) stop(); else if (play(vault, disc) === 'muted') toast(w.muted); }}>{on ? w.stop : w.play}</button>
    </div>
  );
}

function ComfortSheet({ start, onClose }: { start?: When; onClose: () => void }) {
  const c = useComfort(), { w, her, vault, s } = c;
  const [when, setWhen] = useState<When>(start ?? 'any');
  const lines = [...fits<Line>(c.theirs, when), ...fits(c.ours, when)];
  return (
    <Sheet title={w.comfort} onClose={onClose} tall>
      <p className="sub">{fmt(her ? w.lead : w.leadHis, { him: c.him, her: c.names.tracker })}</p>
      {!her && <Suggest />}
      {!her && <span className="label">{w.inIt}</span>}
      <div className="wrap" role="group" aria-label={w.comfort}>
        {WHENS.map((x) => <button key={x} type="button" className="chip" aria-pressed={when === x} onClick={() => setWhen(x)}>{w.whens[x]}</button>)}
      </div>
      {KINDS.map((k) => (
        <section key={k} className="stack" aria-label={w.kinds[k]}>
          <span className="label">{w.kinds[k]}</span>
          {k === 'hear' && her && <Shelf />}
          {lines.filter((x) => x.kind === k).map((x) => (
            <div key={x.id ?? x.text} className={`list-item${x.id ? ' care-ours' : ''}`}>
              <span className="grow card-body">{x.text}{c.by(x) && <span className="small care-by">{c.by(x)}</span>}</span>
              <OpenLink x={x} />
              {x.id && x.from === c.meta.role && <button type="button" className="icon-btn care-drop" aria-label={`${s.common.delete}: ${x.text}`} onClick={() => void vault.remove('fokusGift', x.id!)}><Icon d={NAV_ICONS.trash} size={16} /></button>}
            </div>
          ))}
        </section>
      ))}
      {her && <Suggest />}
    </Sheet>
  );
}

function Suggest() {
  const { w, vault, meta, s, toast } = useComfort();
  const [kind, setKind] = useState<Kind>('watch'), [when, setWhen] = useState<When>('any');
  const [text, setText] = useState(''), [link, setLink] = useState(''), [bad, setBad] = useState(false);
  return (
    <form className="stack care-give" aria-label={w.give} onSubmit={async (e) => {
      e.preventDefault();
      const url = safeLink(link);
      if (!text.trim()) return;
      if (link.trim() && !url) return setBad(true);
      await addComfort(vault, text, { kind, when, from: meta.role, link: url });
      setText(''); setLink(''); setBad(false);
      toast(w.added);
    }}>
      <span className="label">{w.give}</span>
      <div className="wrap" role="group">{KINDS.map((x) => <button key={x} type="button" className="chip" aria-pressed={kind === x} onClick={() => setKind(x)}>{w.kinds[x]}</button>)}</div>
      <input className="input" aria-label={w.give} maxLength={TIP_MAX} placeholder={w.giveHint[kind]} value={text} onChange={(e) => setText(e.target.value)} />
      <input className="input" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" aria-label={w.link} placeholder={w.link} value={link} aria-invalid={bad} onChange={(e) => { setLink(e.target.value); setBad(false); }} />
      {bad && <span className="error" role="alert">{w.badLink}</span>}
      <span className="label">{w.forWhen}</span>
      <div className="wrap" role="group">{WHENS.map((x) => <button key={x} type="button" className="chip" aria-pressed={when === x} onClick={() => setWhen(x)}>{w.whens[x]}</button>)}</div>
      <button type="submit" className="btn" disabled={!text.trim()}>{s.common.add}</button>
    </form>
  );
}
