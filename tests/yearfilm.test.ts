import { describe, expect, it } from 'vitest';
import { makeFilm } from '@/components/blanket/film';
import { freshFokus } from '@/fokus/brain';
import { writePage } from '@/lib/book';
import { gather, premieres, spread } from '@/lib/yearfilm';
import { pair } from './fake-server';

const at = (d: string, h = 12) => `${d}T${String(h).padStart(2, '0')}:00:00.000Z`;

describe('the film of the year', () => {
  it('comes out on their day, once there’s a year behind it', () => {
    expect(premieres(undefined, '2032-01-01')).toEqual([]);
    expect(premieres('2030-05-02', '2030-05-02', '05-02')).toEqual([]);
    expect(premieres('2030-05-02', '2031-05-01', '05-02')).toEqual([]);
    expect(premieres('2030-05-02', '2031-05-02', '05-02')).toEqual([{ day: '2031-05-02', from: '2030-05-02', to: '2031-05-01', year: 2030 }]);
    const three = premieres('2030-05-02', '2033-06-01', '05-02');
    expect(three.map((p) => p.year)).toEqual([2030, 2031, 2032]);
    // one starts where the other one stopped
    expect(three[1].from).toBe(three[0].day);
  });
  it('doesn’t make one out of a few weeks, and manages without the family file', () => {
    expect(premieres('2030-05-02', '2031-04-01', '06-10')).toEqual([]);
    expect(premieres('2030-05-02', '2031-06-10', '06-10')[0]).toMatchObject({ from: '2030-05-02', to: '2031-06-09' });
    expect(premieres('2030-05-02', '2031-05-02')).toHaveLength(1);
    expect(premieres('2032-02-29', '2034-01-01').map((p) => p.day)).toEqual(['2033-02-28']);
  });

  it('takes what they gave each other, and nothing else', async () => {
    const { her: v } = await pair();
    const p = premieres('2030-05-02', '2031-05-02', '05-02')[0];
    const sig = (d: string, x: object) => v.put('signal', { code: 'kiss', at: at(d), from: 'tracker', ...x });
    for (const d of ['2030-05-02', '2030-06-01', '2030-06-01', '2030-06-01', '2031-05-01']) await sig(d, {});
    await sig('2030-04-30', {}); await sig('2031-05-02', {}); // the years next door
    await sig('2030-07-01', { from: 'partner' });
    await sig('2030-07-01', { code: 'note', text: 'You left the window open and I still like you' });
    await sig('2030-07-02', { code: 'sos', text: 'SECRET-SOS' });
    await sig('2030-07-03', { code: 'hot', text: 'SECRET-HOT' });
    const found = await v.put('fokusGift', { text: 'Look under the sofa', at: at('2030-08-01') });
    await v.put('fokusGift', { text: 'SECRET-NOT-FOUND', at: at('2030-08-02') });
    // another kind of record that travels the same way, sealed until its day
    const sealed = await v.put('fokusGift', { text: 'SECRET-SEALED', at: at('2030-08-03'), letter: { k: 'letter', sealed: at('2030-08-03') } } as never);
    await v.put('fokusState', { ...freshFokus(), gifts: [found, sealed] });
    await v.put('fokusImage', { dataUrl: 'data:image/jpeg;base64,SECRET-PICTURE', at: at('2030-08-04'), from: 'tracker' });
    await v.put('log', { date: '2030-09-01', moods: ['hot'], note: 'SECRET-LOG', flow: 'orta' });
    await v.put('log', { date: '2030-09-02', moods: ['mutlu'] });
    const dinner = await v.put('fokusGift', { text: '', at: at('2030-10-01'), dinner: { date: '2030-10-01', time: '20:00', menu: [], arrives: '2030-10-01' } });
    await writePage(v, dinner, 'tracker', 'The rice won');
    await v.put('reward', { round: 1, earnedAt: at('2030-06-01'), rerolls: 0, keptAt: at('2030-06-01'), paidAt: at('2030-06-05') });
    await v.put('reward', { round: 2, earnedAt: at('2030-07-01'), rerolls: 0, keptAt: at('2030-07-01') });

    const d = gather(v, p, { role: 'partner' });
    expect([d.kisses, d.best, d.noteCount, d.eveningCount, d.paid, d.owed]).toEqual([5, { date: '2030-06-01', n: 3 }, 2, 1, 1, 1]);
    expect(d.notes.map((n) => n.text)).toEqual(['You left the window open and I still like you', 'Look under the sofa']);
    expect(d.months).toHaveLength(12);
    expect(d.months.reduce((n, m) => n + m.n, 0)).toBe(6);
    expect(d.rows).toHaveLength(365);
    expect(d.rows.find((r) => r.date === '2030-09-01')!.yarn).toBe('cream'); // hot is hers
    expect(JSON.stringify(d)).not.toContain('SECRET');

    const film = makeFilm(d, { her: 'Her', him: 'Him', faces: {}, photos: {}, font: 'serif' });
    expect(film.map((s) => s.id)).toEqual(['title', 'kisses', 'garden', 'note0', 'note1', 'evening0', 'blanket', 'debts', 'end']);
    expect(film.map((s) => s.cap).join(' ')).not.toContain('SECRET');
    expect(film.reduce((n, s) => n + s.secs, 0)).toBeLessThan(100);
  });

  it('is short, but still there, after a very quiet year', async () => {
    const { her: v } = await pair();
    const d = gather(v, premieres('2030-05-02', '2031-05-02')[0], { role: 'tracker' });
    expect(makeFilm(d, { her: 'Her', him: 'Him', faces: {}, photos: {}, font: 'serif' }).map((s) => s.id)).toEqual(['title', 'end']);
  });

  it('spreads its picks over the year', () => {
    expect(spread([1, 2, 3, 4, 5, 6], 3, (x) => x)).toEqual([2, 4, 6]);
    expect(spread([1, 2], 3, (x) => x)).toEqual([1, 2]);
  });
});
