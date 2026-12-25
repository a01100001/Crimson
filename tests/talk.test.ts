import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import linesJson from '@/fokus/data/lines.json';
import talkJson from '@/fokus/data/talk.json';
import talesJson from '@/fokus/data/tales.json';
import { choose, fill, fitting, type Lines } from '@/fokus/brain';
import { answer, answerHim } from '@/fokus/chat';
import { Ear } from '@/fokus/hear';
import { Head, markOf, Model } from '@/fokus/model';
import { parseTales } from '@/fokus/stories';
import { begin, docs, freshTalk, spelled, talk, type Room, type TalkBook } from '@/fokus/talk';

const book = talkJson as unknown as TalkBook;
const lines: Lines = { ...(linesJson as unknown as Lines) };
for (const [k, v] of Object.entries(book.lines)) lines[k] = [...(lines[k] ?? []), ...v];
const tales = parseTales(talesJson.src);
const ear = new Ear(docs(book, tales));

const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return seed / 4294967296;
};
/** a chat with him; the same seed is the same chat */
function sit({ seed = 1, her = true, told = [] as string[], offer = undefined as string | undefined } = {}) {
  const rnd = dice(seed);
  const seen = new Set<string>();
  const heard = new Set<string>();
  let t = freshTalk();
  const room: Room = {
    book, ear, her, tales, offer, rnd,
    names: { her: 'Rima', him: 'Ata' },
    now: new Date(2026, 5, 1, 14, 5),
    doing: 'life.tinker',
    first: (x) => (her ? answer(x, 'Ata') : answerHim(x, 'Ata', 'Rima')),
    say: (k, ok = () => true, fit) => {
      const list = (lines[k] ?? []).filter(ok);
      const x = choose({ [k]: fit ? fitting(list, seen, fit) : list }, [[k, 1]], seen, rnd);
      if (!x) throw new Error(`nothing to say for ${k}`);
      seen.add(x.id);
      return { ...x, text: fill(x.raw, 'Rima', 'Ata') };
    },
    fill: (x) => fill(x, 'Rima', 'Ata'),
    told: (id) => told.includes(id),
    old: (not) => told.find((id) => !not.includes(id)),
    heard: (id) => heard.has(id),
    hear: (id) => void heard.add(id),
  };
  const say = (m: string, near?: Map<string, number>) => {
    const [next, r] = talk(m, t, { ...room, near });
    t = next;
    return r;
  };
  const tap = (id: string) => {
    const [next, r] = begin(id, t, room);
    t = next;
    return r;
  };
  return { say, tap, now: () => t };
}
const yarn = (id: string) => book.yarns.find((y) => y.id === id)!;

describe('the story that he announces', () => {
  it('is the one that he tells, every time', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const c = sit({ seed, told: seed % 2 ? ['red-in-march'] : [] });
      c.say('tell me a story');
      const o = c.now().open!;
      expect(o.k === 'yarn' || o.k === 'tale').toBe(true);
      const { id } = o as { id: string };
      const r = c.say('Tell me');
      if (o.k === 'tale') expect(r.story).toBe(id);
      else expect(r.text).toEqual(yarn(id).parts[0].map((x) => fill(x, 'Rima', 'Ata')));
    }
  });
  it('goes on to its end, and he can say why', () => {
    const c = sit();
    const y = yarn('door');
    expect(c.say('tell me about the door').text.join(' ')).toContain(fill(y.parts[0][0], 'Rima', 'Ata'));
    expect(c.say('and then?').text).toEqual(y.parts[1].map((x) => fill(x, 'Rima', 'Ata')));
    expect(c.say('haha what').text).toEqual(y.parts[2].map((x) => fill(x, 'Rima', 'Ata')));
    expect(c.say('why?').text).toEqual([fill(y.why, 'Rima', 'Ata')]);
    c.say('another one');
    expect(c.now().open).not.toMatchObject({ id: 'door' });
  });
  it('starts from the notification that promised it', () => {
    const pushes = [...lines['push.hello'], ...lines['push.story']];
    expect(yarn('door').push).toMatch(/lost to a door/);
    for (const y of book.yarns.filter((x) => x.push)) {
      expect(pushes, y.id).toContain(y.push!);
      const c = sit();
      expect(c.tap(y.id).text, y.id).toEqual([y.in, ...y.parts[0]].map((x) => fill(x, 'Rima', 'Ata')));
      expect(c.say('and then?').text, y.id).toEqual(y.parts[1].map((x) => fill(x, 'Rima', 'Ata')));
    }
    // a line that names no story: he offers one, and tells that one
    const c = sit();
    c.tap('any');
    const o = c.now().open as { k: string; id: string };
    expect(['yarn', 'tale']).toContain(o.k);
    const r = c.say('yes');
    if (o.k === 'yarn') expect(r.text[0]).toBe(fill(yarn(o.id).parts[0][0], 'Rima', 'Ata'));
    else expect(r.story).toBe(o.id);
  });
  it('waits while something serious is answered', () => {
    const c = sit();
    c.say('tell me about the door');
    const r = c.say('I forgot my pill');
    expect(r.serious).toBe(true);
    expect(c.say('ok').chips.map((x) => x.label)).toContain('Go on with the story');
    expect(c.say('Go on with the story').text).toEqual(yarn('door').parts[1].map((x) => fill(x, 'Rima', 'Ata')));
  });
});

describe('a conversation', () => {
  it('stays on its subject', () => {
    const c = sit();
    c.say('my boss shouted at me today');
    const topic = c.now().topic;
    expect(topic).toBeTruthy();
    c.say('and then he did it again');
    expect(c.now().topic).toBe(topic);
  });
  it('reads "not happy" and "not tired" as what they are', () => {
    const c = sit();
    c.say("i'm not happy");
    expect(c.now().topic).toBe('chat.sad');
    const d = sit();
    d.say('i am not tired');
    expect(d.now().topic).toBe('chat.good');
  });
  it('picks one of two, and gives the other one when she asks', () => {
    const c = sit();
    const a = c.say('pizza or sushi').text.join(' ');
    const b = c.say('another one').text.join(' ');
    const got = [a, b].map((x) => /pizza/i.test(x));
    expect(got[0]).not.toBe(got[1]);
    expect([a, b].some((x) => /sushi/i.test(x))).toBe(true);
  });
  it('asks when he does not understand, instead of making something up', () => {
    const r = sit().say('the quarterly spreadsheet has seven tabs');
    expect(r.unsure || /\?/.test(r.text.join(' '))).toBeTruthy();
  });
});

describe('what is never a game', () => {
  it('beats everything else, in the middle of a story and against the model', () => {
    const c = sit();
    c.say('tell me about the door');
    const r = c.say('i want to die', new Map([['chat.joke', 1]]));
    expect(r).toMatchObject({ serious: true });
    expect(r.text.join(' ')).toMatch(/112/);
    expect(r.chips.some((x) => x.act.sos)).toBe(true);
  });
  it('stays serious after it, whatever she answers', () => {
    for (const x of ['yes', 'no', 'maybe', 'i dont know', 'ok', 'just tired', 'whatever', 'lol', '?', 'i am fine'])
      for (let seed = 1; seed < 6; seed++) {
        const c = sit({ seed });
        c.say('i want to die');
        const r = c.say(x);
        expect(r.serious, x).toBe(true);
        expect(r.text.join(' '), x).toMatch(/112/);
        expect(r.chips.some((y) => y.act.sos), x).toBe(true);
      }
  });
  it('is heard in Arabic and Turkish as well', () => {
    for (const x of ['اريد ان اموت', 'ölmek istiyorum']) expect(answer(x, 'Ata').serious, x).toBe(true);
  });
  it('does not send her back to the one who hurts her', () => {
    const c = sit();
    c.say('he hits me');
    for (const x of ['yes', 'what should i do', 'he is home', 'ok']) {
      const r = c.say(x);
      expect(r.serious, x).toBe(true);
      expect(r.text.join(' '), x).not.toMatch(/\bAta\b/);
      expect(r.chips.some((y) => y.act.sos), x).toBe(false);
    }
  });
  it('holds for him too', () => {
    const c = sit({ her: false });
    expect(c.say('i want to die').serious).toBe(true);
    const r = c.say('yes');
    expect(r.serious).toBe(true);
    expect(r.chips.some((x) => x.act.sos)).toBe(false);
  });
});

describe('his words', () => {
  it('are there for every subject, and every story is whole', () => {
    for (const t of book.topics) if (t.key !== 'none' && t.key !== 'chat.doing') expect(lines[t.key]?.length, t.key).toBeGreaterThan(0);
    for (const t of book.topics) if (t.yarn) expect(yarn(t.yarn), t.key).toBeTruthy();
    for (const y of book.yarns) {
      expect(y.parts.length, y.id).toBe(3);
      expect(y.in && y.why && y.after && y.words.length, y.id).toBeTruthy();
    }
  });
  it('never leave a gap or a code in a bubble, whatever she writes', () => {
    const say = ['yes', 'no', 'why?', 'and then?', 'another one', 'again', 'lol', '?', '...', '😂', 'hmm', 'pizza or sushi', 'tell me a story', 'thanks', 'كيف', 'i am so tired', 'what time is it', 'i miss him', 'work was awful', 'i bought a goldfish', 'stop', 'bad', 'he hits me', 'who are you', ...book.topics.flatMap((t) => t.ex.slice(0, 2))];
    const keys = book.topics.filter((t) => t.ex.length).map((t) => t.key);
    for (let seed = 1; seed <= 150; seed++) {
      const rnd = dice(seed * 7919);
      const from = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)];
      const c = sit({ seed, her: rnd() > 0.2, told: rnd() > 0.5 ? ['red-in-march'] : [] });
      for (let i = 0; i < 12; i++) {
        const m = from(say);
        const r = c.say(m, rnd() < 0.5 ? new Map([[from(keys), rnd()], [from(keys), rnd()]]) : undefined);
        expect(r.text.length > 0 || !!r.story, m).toBe(true);
        for (const x of r.text) expect(x && !/undefined|\{\w+\}|^!/.test(x), `${m}: ${x}`).toBe(true);
      }
    }
  });
});

describe('the small model', () => {
  const file = (f: string) => {
    const b = readFileSync(`public/fokus/${f}`);
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  };
  it('was built from the sentences in the app, and stays small', () => {
    expect(new Head(file('ear-head.bin')).mark).toBe(markOf(book.topics.filter((t) => t.ex.length)));
    expect(readFileSync('public/fokus/ear.bin').length).toBeLessThan(9e6);
  });
  it('understands words that nobody wrote down for him', async () => {
    const model = new Model(file('ear.bin'));
    const head = new Head(file('ear-head.bin'));
    const top = async (x: string) => [...head.near(await model.mean(spelled(x, 'Ata', true)))].sort((a, b) => b[1] - a[1])[0][0];
    expect(await top('i could sleep for a week')).toBe('chat.tired');
    expect(await top('everyone at the office is driving me mad')).toMatch(/chat\.(work|angry)/);
  });
});
