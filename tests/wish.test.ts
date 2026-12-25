import { describe, expect, it } from 'vitest';
import linesJson from '@/fokus/data/lines.json';
import talkJson from '@/fokus/data/talk.json';
import talesJson from '@/fokus/data/tales.json';
import { choose, fill, type Lines } from '@/fokus/brain';
import { answer, answerHim } from '@/fokus/chat';
import { Ear } from '@/fokus/hear';
import { parseTales } from '@/fokus/stories';
import { docs, freshTalk, spelled, talk, welcome, type Reply, type Room, type TalkBook } from '@/fokus/talk';
import { asksFor, WISH_MAX } from '@/fokus/wish';

const book = talkJson as unknown as TalkBook;
const lines: Lines = { ...(linesJson as unknown as Lines) };
for (const [k, v] of Object.entries(book.lines)) lines[k] = [...(lines[k] ?? []), ...v];
const tales = parseTales(talesJson.src);
const ear = new Ear(docs(book, tales));

function sit({ her = true, reach = true } = {}) {
  let t = freshTalk();
  const f = (x: string) => fill(x, 'Rima', 'Ata');
  const room: Room = {
    book, ear, her, tales, reach, rnd: () => 0.3, names: { her: 'Rima', him: 'Ata' }, now: new Date(2026, 5, 1, 14, 5), doing: 'life.tinker',
    first: (x) => (her ? answer(x, 'Ata') : answerHim(x, 'Ata', 'Rima')),
    say: (k, ok = () => true) => { const x = choose({ [k]: (lines[k] ?? []).filter(ok) }, [[k, 1]], new Set(), () => 0); if (!x) throw new Error(`nothing to say for ${k}`); return { ...x, text: f(x.raw) }; },
    fill: f, told: () => false, old: () => undefined, heard: () => false, hear: () => undefined,
  };
  const all: Reply[] = [];
  const take = ([next, r]: ReturnType<typeof talk>) => { t = next; all.push(r); return r; };
  return { say: (m: string) => take(talk(m, t, room)), meet: () => take(welcome(t, room)), sent: () => all.flatMap((r) => (r.wish ? [r.wish] : [])), open: () => t.open };
}
const kind = (x: string) => asksFor(spelled(x, 'Ata', true))?.k;

describe('what sounds like a request', () => {
  it.each(['Can we have a plant by the window?', 'could you add a cat to your room', 'I wish you had a bigger window', 'you should wear a hat', 'change your scarf to red', 'it would be nice if there was a garden here', 'tell Ata to get you a new rug', 'your room needs curtains', 'how about a fireplace in here', "why don't you get a bookshelf"])('%s', (x) => expect(kind(x)).toBe('wish'));
  it.each(['you need therapy', 'I need a new lamp for my office', 'did you change your hat', 'what happened to your arm?', 'Ramen or sushi?', 'get me out of here', 'can you give me a hug', 'burn your house down', 'I want to change my hair', 'I like your room', 'I wish you were here', 'should I paint my nails red or blue', 'I want to move to another house', 'I hate your hat'])('not: %s', (x) => expect(kind(x)).toBeUndefined());
});

describe('a request in the chat', () => {
  it('is read back word for word, and goes only on her yes', () => {
    const c = sit();
    const r = c.say('Could you have a cat in your room? A rude one.');
    expect(r.text[0]).toContain('“Could you have a cat in your room? A rude one.”');
    expect(r.chips[0].label).toBe('Take it to Ata');
    expect(c.sent()).toEqual([]);
    c.say(r.chips[0].act.say!);
    expect(c.sent()).toEqual(['Could you have a cat in your room? A rude one.']);
    c.say('yes');
    expect(c.sent()).toHaveLength(1);
  });
  it.each(['no', 'never mind', 'I was only joking', 'haha just kidding', 'my boss shouted at me today', 'maybe', 'tell me a story', '...'])('goes nowhere after "%s"', (x) => {
    const c = sit();
    c.say('you should wear a hat');
    c.say(x);
    c.say('yes');
    expect(c.sent()).toEqual([]);
  });
  it('can be said again in other words', () => {
    const c = sit();
    c.say('you should wear a hat');
    c.say('Let me say it differently');
    expect(c.say('a top hat, for Sundays').text[0]).toContain('a top hat, for Sundays');
    c.say('yes please');
    expect(c.sent()).toEqual(['a top hat, for Sundays']);
  });
  it('can start with nothing but the idea of one', () => {
    const c = sit();
    c.say("I'd change something");
    expect(c.say('like what?').wish).toBeUndefined();
    expect(c.open()).toEqual({ k: 'wish' });
    c.say('open curtains, dark ones, with a colour'); // the help knows these words too
    c.say('ok');
    expect(c.sent()).toEqual(['open curtains, dark ones, with a colour']);
  });
  it('never carries what is serious, and never her health', () => {
    for (const x of ['I want to die', 'he hits me', 'I forgot my pill', 'can you add my pill to your shelf']) {
      const c = sit();
      c.say("I'd change something");
      c.say(x);
      c.say('yes');
      expect(c.sent(), x).toEqual([]);
    }
    const c = sit();
    c.say('you should wear a hat');
    expect(c.say('I want to die').text.join(' ')).toMatch(/^I'm not going to joke/);
  });
  it('is not for other messages to him, for his phone, or for a phone on its own', () => {
    expect(sit().say('tell Ata I love him').chips).toEqual([{ label: 'Open Us', act: { go: 'us' } }]);
    const his = sit({ her: false });
    his.say('you should wear a hat');
    his.say('yes');
    expect(his.sent()).toEqual([]);
    const alone = sit({ reach: false });
    alone.say('you should wear a hat');
    alone.say('yes');
    expect(alone.sent()).toEqual([]);
  });
  it('is never longer than he can carry', () => {
    const c = sit();
    c.say(`you should wear a hat ${'and a hat '.repeat(12)}`);
    c.say("I'd change something");
    c.say('x'.repeat(390));
    c.say('yes');
    expect(c.sent()[0].length).toBe(WISH_MAX);
  });
});

describe('the first evening', () => {
  it('says that she can write, what about, that he tells stories and that he takes requests', () => {
    const c = sit();
    const text = c.meet().text.join(' ');
    for (const x of [/write to me/i, /your day/, /bad day/, /story/, /changed in this house/]) expect(text).toMatch(x);
    const r = c.say('Who’s the man?');
    expect(r.text.join(' ')).toMatch(/^Ata\..*read it back.*take it to him.*won't hear it from me/);
    // every button does what it says
    for (const [i, want] of [[0, 'wish.listen'], [1, 'chat.choose'], [2, 'chat.arm']] as const) {
      const d = sit();
      d.meet();
      const text = d.say(d.say('go on').chips[i].act.say!).text[0];
      expect(lines[want].map((x) => fill(x, 'Rima', 'Ata')).some((x) => x === text || (x.includes('{it}') && /Ramen|Sushi/.test(text)))).toBe(true);
    }
  });
  it('lets her talk about something else straight away', () => {
    const c = sit();
    c.meet();
    expect(c.say('my boss shouted at me today').text[0]).not.toMatch(/^Ata\./);
  });
});
