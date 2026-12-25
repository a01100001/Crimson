'use client';
import { useEffect, useRef, useState } from 'react';
import './letters.css';
import { dateShort, fmt } from '@/i18n';
import { todayLocal } from '@/lib/dates';
import { haptic, reducedMotion } from '@/lib/fx';
import { brokeKey, isBroken, markSeen, openedBy, sealedFor, takeBack, wasOpened, written, type Letter, type Opened } from '@/lib/letters';
import { NAV_ICONS } from '@/lib/content';
import { useApp } from '../AppContext';
import { TopBar } from '../Chrome';
import { markFound } from '../fokus/found';
import { Icon } from '../Icon';
import { Envelope, Seal } from './art';
import { CapsulePart } from './Capsule';
import { OpenScene, ReadLetter } from './OpenScene';
import { Paper } from './Paper';
import { ringOther } from './ring';
import { hear } from './sounds';
import { Stage } from './Stage';
import { SealScene, Writer } from './Writer';
import { dayOf, labelOf, wordsOf } from './words';

function Drawer() {
  const { vault, prefs, lang, s, today } = useApp(), w = wordsOf(lang), sealed = sealedFor(vault), opened = openedBy(vault);
  useEffect(() => markFound(vault, 'tracker', 'letters'), [vault]); // this is her drawer
  const [open, setOpen] = useState<(typeof sealed)[number] | null>(null), [read, setRead] = useState<Opened | null>(null);
  // a letter whose day has come doesn't wait to be picked up
  const due = sealed.find((l) => isBroken(l, today) && !wasOpened(brokeKey(l))), dueNow = useRef(due);
  useEffect(() => {
    const t = dueNow.current && setTimeout(() => setOpen((o) => o ?? dueNow.current!), reducedMotion() ? 0 : 700);
    return () => clearTimeout(t);
  }, []);
  if (!sealed.length && !opened.length) return null;
  return (
    <section className="stack" aria-label={w.drawer} style={{ gap: 12 }}>
      <div className="stack" style={{ gap: 4 }}><h2>{w.drawer}</h2><p className="sub">{sealed.length ? fmt(w.drawerSub, { name: prefs.hisName || 'Ata' }) : w.drawerEmpty}</p></div>
      <div className="lt-drawer">
        {sealed.map((l, i) => {
          const broke = isBroken(l, today), when = broke ? w.broke : l.on ? fmt(w.opensOn, { date: dayOf(s, l.on, today) }) : '';
          return (
            <button key={l.id} type="button" className="lt-pick" style={{ '--i': Math.min(i, 9), '--tilt': `${((i * 37) % 5) - 2}deg` } as React.CSSProperties} aria-label={broke ? `${labelOf(w, l)}. ${when}` : `${fmt(w.envelope, { label: labelOf(w, l) })}${when && `. ${when}`}`} onClick={() => { haptic('tap'); hear('slide'); setOpen(l); }}>
              <Envelope id={l.id} date={l.on && dayOf(s, l.on, today)} seal={broke && wasOpened(brokeKey(l)) ? undefined : broke ? <span className="lt-shaky" style={{ '--k': 5 } as React.CSSProperties}><Seal id={l.id} cracks={5} /></span> : <Seal id={l.id} />}>{labelOf(w, l)}</Envelope>
              {when && <span className="small">{when}</span>}
            </button>
          );
        })}
      </div>
      {opened.length > 0 && <span className="label">{w.openedTitle}</span>}
      {opened.map((o) => (
        <button key={o.id} type="button" className="list-item lt-old" aria-label={fmt(w.readAgain, { label: labelOf(w, o) })} onClick={() => { hear('paper'); setRead(o); }}>
          <span className="lt-mini" aria-hidden="true"><Envelope id={o.sealed + o.label} state="open" /></span>
          <span className="grow"><span className="card-body" dir="auto" style={{ display: 'block' }}>{labelOf(w, o)}</span><span className="small">{fmt(w.openedOn, { date: dateShort(s, todayLocal(new Date(o.at))) })}</span></span>
        </button>
      ))}
      {open && <OpenScene letter={open} onClose={() => setOpen(null)} />}
      {read && <Stage label={labelOf(w, read)} onClose={() => setRead(null)} className="lt-reading"><ReadLetter o={read} live={false} onClose={() => setRead(null)} /></Stage>}
    </section>
  );
}

function Desk() {
  const { vault, prefs, lang, s, toast, today } = useApp(), w = wordsOf(lang), her = prefs.herName || 'Rima', all = written(vault);
  const [write, setWrite] = useState<Letter | 'new' | null>(null), [seal, setSeal] = useState<{ id: string; label: string; date?: string } | null>(null), [look, setLook] = useState<Letter | null>(null);
  const drafts = all.filter((l) => !l.sealed), sealed = all.filter((l) => l.sealed);
  const date = (iso: string) => dateShort(s, todayLocal(new Date(iso)));
  return (
    <section className="stack" aria-label={fmt(w.desk, { name: her })} style={{ gap: 12 }}>
      <div className="stack" style={{ gap: 4 }}><h2>{fmt(w.desk, { name: her })}</h2><p className="sub">{w.deskSub}</p></div>
      <button type="button" className="btn" onClick={() => setWrite('new')}>{w.write}</button>
      {drafts.length > 0 && <span className="label">{w.drafts}</span>}
      {drafts.map((l) => (
        <button key={l.id} type="button" className="list-item lt-old" onClick={() => setWrite(l)}>
          <span className="grow"><span className="card-body" dir="auto" style={{ display: 'block' }}>{labelOf(w, l) || w.noLabel}</span><span className="small lt-cut" dir="auto">{l.text.slice(0, 80)}</span></span>
          <Icon d={NAV_ICONS.next} size={18} />
        </button>
      ))}
      {sealed.length > 0 && <span className="label">{w.sealed}</span>}
      <div className="lt-drawer">
        {sealed.map((l, i) => (
          <button key={l.id} type="button" className="lt-pick" style={{ '--i': Math.min(i, 9), '--tilt': `${((i * 37) % 5) - 2}deg` } as React.CSSProperties} onClick={() => { hear('paper'); setLook(l); }}>
            <Envelope id={l.id} date={l.opened || !l.on ? undefined : dayOf(s, l.on, today)} state={l.opened ? 'open' : 'shut'} seal={l.opened ? undefined : <Seal id={l.id} cracks={isBroken(l, today) ? 5 : 0} />}>{labelOf(w, l)}</Envelope>
            <span className="small">{l.opened ? fmt(w.openedHim, { date: date(l.opened) }) : l.on ? fmt(isBroken(l, today) ? w.brokeHim : w.opensOn, { date: dayOf(s, l.on, today) }) : fmt(w.stillSealed, { date: date(l.sealed!) })}</span>
          </button>
        ))}
      </div>
      {all.length > 0 && <p className="small">{w.promise}</p>}
      {write && <Writer letter={write === 'new' ? undefined : write} onClose={() => setWrite(null)} onSealed={(x) => { setWrite(null); setSeal(x); void ringOther(vault, 'partner', 'letters'); }} />}
      {seal && <SealScene {...seal} onDone={() => { setSeal(null); toast(w.sealedToast); }} />}
      {look && (
        <Stage label={labelOf(w, look)} onClose={() => setLook(null)} className="lt-reading">
          <div className="lt-read">
            <Paper head={labelOf(w, look)} text={look.text} sign={prefs.hisName || 'Ata'} live={false} />
            <div className="lt-actions">
              {!look.opened && !isBroken(look, today) && <><button type="button" className="btn btn-ghost" onClick={async () => { const ok = await takeBack(vault, look.id, today); setLook(null); if (ok) setWrite({ ...look, sealed: undefined }); else toast(w.tooLate); }}>{w.takeBack}</button><span className="small">{w.takeBackNote}</span></>}
              <button type="button" className="btn" onClick={() => setLook(null)}>{w.putAway}</button>
            </div>
          </div>
        </Stage>
      )}
    </section>
  );
}

export function LettersScreen() {
  const { vault, meta, today, lang, go, version } = useApp(), w = wordsOf(lang);
  useEffect(() => markSeen(vault, meta.role, today), [vault, meta.role, today, version]);
  return (
    <main className="screen lt-screen">
      <TopBar title={w.title} />
      <button type="button" className="link-btn lt-back" onClick={() => go('us')}>{w.back}</button>
      {meta.role === 'tracker' ? <Drawer /> : <Desk />}
      <CapsulePart />
    </main>
  );
}
