'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fill } from '@/fokus/brain';
import { answer, answerHim, type Act } from '@/fokus/chat';
import { Ear } from '@/fokus/hear';
import { oldTale } from '@/fokus/pace';
import { begin, docs, freshTalk, spelled, talk, welcome, type Chip, type Reply, type Room, type Talk } from '@/fokus/talk';
import type { Clip } from '@/fokus/stage/anim';
import { aiPossible, askAi } from '@/lib/fokusAi';
import { reducedMotion } from '@/lib/fx';
import type { Vault } from '@/lib/vault';
import { listen, wakeEar, type Heard } from './ear';
import { markFound } from './found';
import type { useFokus } from './useFokus';

interface Msg { me?: boolean; ai?: boolean; text: string }
interface Kept { t: Talk; msgs: Msg[]; chips: Chip[] }
/** The chat survives a look at another page, but not a restart: it is never written down. */
const kept = new WeakMap<Vault, Kept>();
/** notifications that he has answered: closing the chat and opening it again is not another tap */
const answered = new WeakSet<object>();

/** as long as he would need to type it, within reason */
const pace = (text: string) => Math.min(1500, 420 + text.length * 11);

export function Chat({ f, opening, doing, onAct, onTale, onClip, onWish, closed, tapped, intro }: {
  f: ReturnType<typeof useFokus>;
  /** what he was saying when she sat down */
  opening: string;
  doing: string;
  onAct: (a: Act) => void;
  onTale: (id: string) => void;
  onClip: (c: Clip, serious: boolean) => void;
  /** she has said yes to these words, so they go to Ata */
  onWish: (text: string) => void;
  /** the big story that she has just heard to the end */
  closed?: { id: string; n: number };
  /** the story that a notification promised her */
  tapped?: { id: string };
  /** her first time here: he explains the box, once */
  intro?: boolean;
}) {
  const { s, her, names, data, tales, state, vault } = f;
  const [now, setNow] = useState<Kept>(() => kept.get(vault) ?? { t: { ...freshTalk(), last: opening || undefined }, msgs: opening ? [{ text: opening }] : [], chips: [] });
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const cur = useRef(now);
  const queue = useRef<Msg[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const turn = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  const herName = names.her === 'old friend' && !her ? 'Rima' : names.her;

  const put = (x: Kept) => {
    cur.current = x;
    kept.set(vault, x);
    setNow(x);
  };
  const ear = useMemo(() => (data ? new Ear(docs(data.talk, tales)) : null), [data, tales]);
  useEffect(() => {
    if (data) wakeEar(data.talk);
  }, [data]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const e = list.current;
    e?.scrollTo?.({ top: e.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [now, typing]);

  /** everything that he was still going to say, at once */
  const finish = () => {
    clearTimeout(timer.current);
    if (queue.current.length) put({ ...cur.current, msgs: [...cur.current.msgs, ...queue.current] });
    queue.current = [];
    setTyping(false);
  };
  const speak = (lines: Msg[], now_: boolean, slowly = false) => {
    queue.current = lines;
    if (now_ || reducedMotion()) return finish();
    const next = () => {
      const [m, ...more] = queue.current;
      if (!m) return setTyping(false);
      setTyping(true);
      timer.current = setTimeout(() => {
        queue.current = more;
        put({ ...cur.current, msgs: [...cur.current.msgs, m] });
        next();
      }, slowly && more.length + 1 < lines.length ? 2 * pace(m.text) : pace(m.text)); // time to read the one before
    };
    next();
  };

  const first = (raw: string) => (her ? answer(raw, names.him) : answerHim(raw, names.him, herName, f.sees === 'all'));
  const room = (heard?: Heard): Room => ({
    book: data!.talk, ear: ear!, her, names: { her: herName, him: names.him }, now: new Date(), doing, near: heard?.near, fit: heard?.fit, first,
    say: (key, ok, fit) => f.say([[key, 1]], ok, fit),
    fill: (raw_) => fill(raw_, herName, names.him),
    tales,
    told: (id) => !!state.told[id],
    offer: f.offer?.id,
    old: (not) => (her ? oldTale(tales.filter((t) => !not.includes(t.id)), state) : tales.filter((t) => !not.includes(t.id))[Math.floor(Math.random() * tales.length)])?.id,
    heard: f.heard, hear: f.hear, reach: vault.online,
  });

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || !ear) return;
    finish();
    markFound(vault, f.meta.role, 'talk');
    const mine = ++turn.current;
    put({ ...cur.current, msgs: [...cur.current.msgs.slice(-60), { me: true, text }], chips: [] });
    // what is serious is answered on the spot
    const serious = !!first(text).serious || !!cur.current.t.care?.left;
    let heard: Heard | undefined;
    if (!serious) {
      if (!reducedMotion()) setTyping(true);
      heard = await listen(spelled(text, names.him, her).replace(/ ?\?/g, '').trim());
      if (mine !== turn.current) return;
    }
    const [t, r] = talk(text, cur.current.t, room(heard));
    onClip(r.clip ?? 'tell', !!r.serious);
    // on her phone only with her own switch on; on his phone whenever the server has a provider
    if (r.unsure && (her ? f.fokus.ai : true) && aiPossible()) {
      const got = await askAi(cur.current.msgs.map((m) => ({ role: m.me ? ('user' as const) : ('assistant' as const), content: m.text })), her ? 'her' : 'him');
      if (mine !== turn.current) return;
      if (got) {
        put({ ...cur.current, t: { ...t, last: undefined, open: undefined }, chips: [] });
        return speak([{ text: got, ai: true }], false);
      }
    }
    say(t, r);
  };
  const say = (t: Talk, r: Reply, slowly = false) => {
    put({ ...cur.current, t, chips: r.chips });
    speak(r.text.map((text) => ({ text })), !!r.serious, slowly);
    if (r.wish) onWish(r.wish);
    if (r.story) onTale(r.story);
  };

  useEffect(() => {
    if (!tapped || !ear || answered.has(tapped)) return;
    answered.add(tapped);
    // nobody walks into a story after a sentence like that
    if (cur.current.t.care?.left) return;
    turn.current++;
    finish();
    onClip('tell', false);
    say(...begin(tapped.id, cur.current.t, room()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tapped, ear]);

  const met = useRef(false);
  useEffect(() => {
    if (!intro || !ear || met.current) return;
    met.current = true;
    // the question that waits outside the chat comes along inside it
    onClip('wave', false);
    say(...welcome(cur.current.t, room(), f.offer && { label: f.offer.ask, act: { story: f.offer.id } }), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro, ear]);

  // she comes back from one of the big stories, and he is still sitting there
  const done = useRef(closed?.n);
  useEffect(() => {
    if (!closed || !ear || closed.n === done.current) return;
    done.current = closed.n;
    const x = f.say([['chat.told', 1]]);
    if (x) say({ ...cur.current.t, open: { k: 'ended', id: closed.id }, last: undefined, topic: undefined, yarn: undefined }, { text: [x.text], chips: [{ label: 'Really?', act: { say: 'Really?' } }, { label: 'Another one', act: { say: 'Another one' } }] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closed?.n]);

  const press = (c: Chip) => {
    if (c.act.story) return onTale(c.act.story);
    if (c.act.say) return void send(c.act.say);
    onAct(c.act);
  };

  return (
    <section className="stack" aria-label={s.fokus.talk}>
      <div ref={list} className="fk-chat" lang="en" dir="ltr" role="log">
        {now.msgs.map((m, i) => (
          <div key={i} className={m.me ? 'fk-line fk-me' : 'fk-line'}>
            <p dir="auto">{m.text}</p>
            {m.ai && <span className="small" lang={f.lang} dir="auto">{s.fokus.aiMark}</span>}
          </div>
        ))}
        {typing && <div className="fk-line fk-dots" aria-hidden="true"><p><i /><i /><i /></p></div>}
        {!typing && now.chips.length > 0 && (
          <div className="wrap fk-chips">
            {now.chips.map((c, i) => <button key={c.label} type="button" className={`btn btn-small${i ? ' btn-ghost' : ''}`} onClick={() => press(c)}>{c.label}</button>)}
          </div>
        )}
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (!ear) return; const t = draft; setDraft(''); void send(t); }}>
        <input className="input" dir="auto" aria-label={s.fokus.talkPlaceholder} placeholder={s.fokus.talkPlaceholder} value={draft} maxLength={400} enterKeyHint="send" autoComplete="off" onChange={(e) => setDraft(e.target.value)} />
        <button type="submit" className="btn btn-small" disabled={!draft.trim()}>{s.fokus.send}</button>
      </form>
    </section>
  );
}
