'use client';
import '@/fokus/walk/walk.css';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SEALED } from '@/fokus/walk/post';
import { Sealed } from './Sealed';
import { fmt, timeAgo } from '@/i18n';
import type { Days } from '@/fokus/pace';
import type { CardWords } from '@/games/cards/cards';
import { lineId, LINES_LOW, TALES_LOW, unheard } from '@/fokus/brain';
import { parseTales } from '@/fokus/stories';
import { parseFilms, saveFilms, type FilmFile } from '@/lib/films';
import { parsePictures, savePictures, type PictureFile } from '@/lib/stitch';
import { readText, reason } from '@/lib/readFile';
import { NAV_ICONS } from '@/lib/content';
import { Icon } from '../Icon';
import { removeDinner } from '@/lib/menu';
import { RecordTools } from '../records/Records';
import { EveningTools } from './EveningTools';
import { InviteForm } from './Invite';
import { MenuEditor } from './Menu';
import { useFokus } from './useFokus';

/** Reads a family file; anything that isn't one is refused as a whole. */
/** all the places and stories out there, with room for more; and how long the letter with the seal may be */
export const MAPS = 600_000, LETTER = 3000;
export function parsePack(text: string): { /** only a few words more: what's there already stays */ add?: true; names?: Record<string, string>; lines?: Record<string, string[]>; tales?: string; days?: Days; cards?: CardWords; maps?: string; walker?: string; letter?: string; films?: FilmFile[]; pictures?: PictureFile[] } {
  const j = JSON.parse(text) as Record<string, unknown>;
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('pack');
  const names: Record<string, string> = {};
  for (const [k, v] of Object.entries((j.names as object) ?? {})) if (typeof v === 'string') names[k] = v.slice(0, 60);
  const lines: Record<string, string[]> = {};
  for (const [k, v] of Object.entries((j.lines as object) ?? {})) if (/^[\w.]{1,30}$/.test(k) && Array.isArray(v)) lines[k] = v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim().slice(0, 400));
  const tales = typeof j.tales === 'string' ? j.tales.slice(0, 200_000) : undefined;
  if (tales) parseTales(tales, names); // throws on a line that the stage can't read
  const days: Days = {};
  for (const k of ['her', 'him', 'us', 'heart'] as const) {
    const v = (j.days as Record<string, unknown> | undefined)?.[k];
    if (typeof v === 'string' && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) days[k] = v;
  }
  // what the family's cards are called; the pictures are in the app, the names never are
  const cards: CardWords = {};
  for (const [k, v] of Object.entries((j.cards as object) ?? {})) if (/^[a-z]{2,20}$/.test(k) && v && typeof v === 'object') { const c: CardWords[string] = {}; for (const [f, n] of [['name', 60], ['quote', 200], ['story', 700]] as const) { const t = (v as Record<string, unknown>)[f]; if (typeof t === 'string' && t.trim()) c[f] = t.trim().slice(0, n); } if (Object.keys(c).length) cards[k] = c; }
  // places to walk to; the garden reads them, and leaves out what it can't read
  const maps = typeof j.maps === 'string' && /^== \w+ \| /m.test(j.maps) ? j.maps.slice(0, MAPS) : undefined, walker = typeof j.walker === 'string' ? j.walker.slice(0, 300) : undefined, letter = typeof j.letter === 'string' && j.letter.trim() ? j.letter.trim().slice(0, LETTER) : undefined;
  const films = parseFilms(j.films), pictures = parsePictures(j.pictures);
  if (!Object.keys(names).length && !Object.keys(lines).length && !Object.keys(cards).length && !tales && !maps && !letter && !films.length && !pictures.length) throw new Error('pack');
  return { ...(j.add === true ? { add: true as const } : {}), names, lines, tales, days, ...(Object.keys(cards).length ? { cards } : {}), ...(maps ? { maps } : {}), ...(walker ? { walker } : {}), ...(letter ? { letter } : {}), ...(films.length ? { films } : {}), ...(pictures.length ? { pictures } : {}) };
}

type Words = Omit<ReturnType<typeof parsePack>, 'films' | 'pictures' | 'add'>;
/** A file that says `add` goes on top of the words that are there. Any other file takes their place. */
export function withPack(old: Words | undefined, { add, ...p }: Words & { add?: true }): Words {
  // the letter with the seal is his: a file only replaces it if there's one in it
  if (!add || !old) return { ...(old?.letter ? { letter: old.letter } : {}), ...p };
  const lines = { ...old.lines }; for (const [k, v] of Object.entries(p.lines ?? {})) lines[k] = [...new Set([...(lines[k] ?? []), ...v])];
  const cards = { ...old.cards }; for (const [k, v] of Object.entries(p.cards ?? {})) cards[k] = { ...cards[k], ...v };
  return { ...old, names: { ...old.names, ...p.names }, lines, days: { ...old.days, ...p.days }, ...(p.tales ? { tales: p.tales } : {}), ...(p.maps ? { maps: p.maps } : {}), ...(p.walker ? { walker: p.walker } : {}), ...(p.letter ? { letter: p.letter } : {}), ...(Object.keys(cards).length ? { cards } : {}) };
}

/** The letter that lies there, with a seal on it, before she takes her first step in his garden. Nobody writes it but him. */
function GardenLetter() {
  const { s, vault, state, toast } = useFokus(), pack = vault.list('fokusPack')[0]?.data, was = pack?.letter ?? '';
  const [text, setText] = useState<string | undefined>(undefined), [see, setSee] = useState(false), now = text ?? was, read = state.walk?.notes.includes(SEALED);
  return (
    <form className="stack" onSubmit={async (e) => {
      e.preventDefault();
      await vault.put('fokusPack', { ...pack, letter: now.trim() || undefined, at: new Date().toISOString() }, { naturalKey: 'pack' });
      setText(undefined); toast(s.common.saved);
    }}>
      <label className="field">
        <span className="label">{s.fokus.letterTitle}</span>
        <span className="small">{s.fokus.letterSub}</span>
        <textarea className="input" dir="auto" rows={8} maxLength={LETTER} placeholder={s.fokus.letterPh} value={now} onChange={(e) => setText(e.target.value)} />
      </label>
      {was && <span className="small">{read ? s.fokus.letterRead : s.fokus.letterWaits}</span>}
      <div className="row"><button type="submit" className="btn btn-ghost" disabled={now.trim() === was.trim()}>{s.common.save}</button><button type="button" className="btn btn-ghost" disabled={!now.trim()} onClick={() => setSee(true)}>{s.fokus.letterSee}</button></div>
      {see && createPortal(<div className="wk"><Sealed text={now} onClose={() => setSee(false)} /></div>, document.body)}
    </form>
  );
}

/** His side: where Ata teaches Foküs new lines, hides notes and loads the family file. */
export function FokusTools() {
  const { s, vault, data, lines, tales, state, untold, left: talesLeft, names, theme, toast, today, sees } = useFokus();
  const [line, setLine] = useState('');
  const [key, setKey] = useState<keyof typeof s.fokus.whens>('any');
  const [note, setNote] = useState('');
  const [packMsg, setPackMsg] = useState('');
  // films are big: say so until the last piece has left this phone
  const [toGo, setToGo] = useState(0);
  const sending = toGo > 0;
  useEffect(() => {
    if (!sending) return;
    let on = true, wait = 1500, last = Infinity, t: ReturnType<typeof setTimeout>;
    const round = async () => {
      await vault.sync();
      const n = await vault.pending();
      if (!on) return;
      setToGo(n);
      // nothing went out this time: keep trying, but less and less often
      wait = n < last ? 1500 : Math.min(wait * 2, 30_000);
      last = n;
      t = setTimeout(() => void round(), wait);
    };
    t = setTimeout(() => void round(), wait);
    return () => { on = false; clearTimeout(t); };
  }, [sending, vault]);
  const mine = vault.list('fokusLine').sort((a, b) => b.data.at.localeCompare(a.data.at));
  const gifts = vault.list('fokusGift').filter((g) => !g.data.dish && !g.data.page && !g.data.iou && !g.data.castle && !g.data.cards && !g.data.letter && !g.data.cupboard && !g.data.comfort && !g.data.evening && !g.data.trip && g.data.stopped === undefined && !(g.data.dinner && g.data.dinner.date < today)).sort((a, b) => b.data.at.localeCompare(a.data.at));
  const wishes = vault.list('signal').filter((x) => x.data.code === 'wish' && !x.data.doneAt).sort((a, b) => b.data.at.localeCompare(a.data.at));
  const seen = new Set(state.seen);
  const all = Object.values(lines).flat();
  const left = unheard(lines, seen);
  const started = state.seen.length > 0;
  const fewLines = !!data && started && left <= LINES_LOW;
  const fewTales = !!data && Object.keys(state.told).length > 0 && talesLeft <= TALES_LOW;

  return (
    <section className="stack" aria-label={s.fokus.hisTitle} style={{ gap: 14 }}>
      <div className="stack" style={{ gap: 4 }}>
        <h2>{s.fokus.hisTitle}</h2>
        <p className="sub">{fmt(s.fokus.hisSub, names)}</p>
      </div>
      {wishes.length > 0 && (
        <div className="card">
          <span className="card-title">{s.fokus.wishes}</span>
          <span className="small">{s.fokus.wishesSub}</span>
          {wishes.map((x) => (
            <div key={x.id} className="list-item">
              <span className="grow"><span className="card-body" style={{ display: 'block' }} dir="auto">“{x.data.text}”</span><span className="small">{timeAgo(s, x.data.at)}</span></span>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => { const now = new Date().toISOString(); void vault.put('signal', { ...x.data, seenAt: x.data.seenAt ?? now, doneAt: now }, { id: x.id }); }}>{s.fokus.wishDone}</button>
            </div>
          ))}
        </div>
      )}
      {(fewLines || fewTales) && (
        <div className="card">
          <span className="card-title">{s.fokus.lowTitle}</span>
          {fewLines && <span className="card-body">{fmt(s.fokus.linesLow, { n: left })}</span>}
          {fewTales && <span className="card-body">{fmt(s.fokus.talesLow, { n: talesLeft })}</span>}
        </div>
      )}
      {!!data && <span className="small">{fmt(s.fokus.stats, { seen: all.filter((t) => seen.has(lineId(t))).length, all: all.length, told: tales.length - untold.length, tales: tales.length })}</span>}

      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!line.trim()) return;
          await vault.put('fokusLine', { key, text: line.trim().slice(0, 300), at: new Date().toISOString() });
          setLine('');
          toast(s.common.saved);
        }}
      >
        <label className="field">
          <span className="label">{s.fokus.addLine}</span>
          <textarea className="input" dir="auto" maxLength={300} placeholder={s.fokus.addLinePh} value={line} onChange={(e) => setLine(e.target.value)} />
        </label>
        <label className="field">
          <span className="small">{s.fokus.lineWhen}</span>
          <select className="input" value={key} onChange={(e) => setKey(e.target.value as typeof key)}>
            {(Object.keys(s.fokus.whens) as (typeof key)[]).map((k) => <option key={k} value={k}>{s.fokus.whens[k]}</option>)}
          </select>
        </label>
        <button type="submit" className="btn btn-ghost" disabled={!line.trim()}>{s.common.add}</button>
      </form>
      {mine.map((x) => (
        <div key={x.id} className="list-item">
          <span className="grow card-body" dir="auto">{x.data.text} <span className="small">· {(s.fokus.whens as Record<string, string>)[x.data.key] ?? x.data.key}{seen.has(lineId(x.data.text)) && (sees === 'all' || !/^(mood|phase)\./.test(x.data.key)) ? ' ✓' : ''}</span></span>
          <button type="button" className="icon-btn" aria-label={s.common.delete} onClick={() => vault.remove('fokusLine', x.id)}><Icon d={NAV_ICONS.trash} width={theme.iconW} /></button>
        </div>
      ))}

      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!note.trim()) return;
          await vault.put('fokusGift', { text: note.trim().slice(0, 500), at: new Date().toISOString() });
          setNote('');
          toast(s.common.saved);
        }}
      >
        <label className="field">
          <span className="label">{s.fokus.addGift}</span>
          <textarea className="input" dir="auto" maxLength={500} placeholder={s.fokus.addGiftPh} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-ghost" disabled={!note.trim()}>{s.common.add}</button>
      </form>
      <GardenLetter />
      <InviteForm />
      <EveningTools />
      {gifts.map((g) => (
        <div key={g.id} className="stack" style={{ gap: 8 }}>
        <div className="list-item">
          <span className="grow card-body" dir="auto">{g.data.dinner ? `${g.data.dinner.date} · ${g.data.dinner.time}` : g.data.text} <span className="small">· {(state.gifts ?? []).includes(g.id) ? (g.data.dinner ? s.fokus.dinnerAccepted : s.fokus.giftFound) : g.data.dinner ? s.fokus.dinnerWaiting : s.fokus.giftWaiting}</span></span>
          <button type="button" className="icon-btn" aria-label={s.common.delete} onClick={() => (g.data.dinner ? removeDinner(vault, g.id) : vault.remove('fokusGift', g.id))}><Icon d={NAV_ICONS.trash} width={theme.iconW} /></button>
        </div>
        {g.data.dinner && g.data.dinner.date >= today && (
          <div className="card">
            <span className="card-title">{s.fokus.dinnerMenu}</span>
            <span className="small">{(state.gifts ?? []).includes(g.id) ? fmt(s.fokus.menuShared, { name: names.her }) : s.fokus.menuSecret}</span>
            <MenuEditor id={g.id} />
          </div>
        )}
        </div>
      ))}

      <RecordTools />

      <div className="stack">
        <span className="label">{s.fokus.pack}</span>
        <span className="small">{s.fokus.packSub}</span>
        <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
          {s.fokus.packLoad}
          <input type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => {
            const input = e.target, f = input.files?.[0];
            if (!f) return;
            setPackMsg(s.common.loading);
            let text = '', pack: ReturnType<typeof parsePack>;
            try {
              text = await readText(f);
            } catch (err) {
              return setPackMsg(fmt(s.fokus.packShut, { why: reason(err) }));
            } finally {
              input.value = ''; // only now: a phone may let go of the file when this is emptied
            }
            try {
              pack = parsePack(text);
            } catch {
              return setPackMsg(`${s.fokus.packBad} ${fmt(s.fokus.packGot, { name: f.name, kb: Math.round(text.length / 1024), start: text.trim().slice(0, 7) || '-', end: text.trim().slice(-3) || '-' })}`);
            }
            try {
              const { films = [], pictures = [], ...p } = pack;
              const words = !!(p.tales || p.cards || p.maps || p.letter || Object.keys(p.names ?? {}).length || Object.keys(p.lines ?? {}).length);
              if (words) await vault.put('fokusPack', { ...withPack(vault.list('fokusPack')[0]?.data, p), at: new Date().toISOString() }, { naturalKey: 'pack' });
              if (films.length) await saveFilms(vault, films, 'partner');
              if (pictures.length) await savePictures(vault, pictures, 'partner');
              setPackMsg([p.add && p.cards && fmt(s.fokus.packCards, { n: Object.keys(p.cards).length }), words && !(p.add && p.cards) && fmt(s.fokus.packOk, { lines: Object.values(p.lines ?? {}).flat().length, tales: p.tales ? parseTales(p.tales).length : 0 }), films.length && fmt(s.fokus.packFilms, { n: films.length }), pictures.length && fmt(s.fokus.packPictures, { n: pictures.length })].filter(Boolean).join(' '));
              if (vault.online && (films.length || pictures.length)) setToGo(await vault.pending());
            } catch (err) {
              setPackMsg(fmt(s.fokus.packNoRoom, { why: reason(err) }));
            }
          }} />
        </label>
        {packMsg && <span className="small" role="status">{packMsg}</span>}
        {toGo > 0 && <span className="small">{fmt(s.fokus.packSending, { n: toGo })}</span>}
      </div>
    </section>
  );
}
