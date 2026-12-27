import { describe, expect, it } from 'vitest';
import { isGrim, lines, parseFeed, pick, safeLink, type Headline } from '@/lib/news';

// Made-up feeds only; no real headlines are kept in the repo.
const NOW = Date.parse('2027-01-10T07:00:00Z');
const rss = (items: string) => `<?xml version="1.0"?><rss version="2.0"><channel><title>X</title>${items}</channel></rss>`;
const item = (title: string, link: string, date: string) => `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate></item>`;

describe('news', () => {
  it('reads RSS with CDATA and entities', () => {
    const xml = rss(
      item('<![CDATA[Port opens a new ferry line]]>', 'https://www.bbc.co.uk/news/articles/abc?at_medium=RSS', 'Sun, 10 Jan 2027 06:00:00 GMT') +
        item('Bank &amp; museum sign a &quot;deal&quot;', 'https://libyaherald.com/2027/01/x/', 'Sun, 10 Jan 2027 05:00:00 GMT'),
    );
    const b = parseFeed(xml, 'bbc');
    expect(b).toHaveLength(1);
    expect(b[0].title).toBe('Port opens a new ferry line');
    const l = parseFeed(xml, 'lh');
    expect(l[0].title).toBe('Bank & museum sign a "deal"');
  });

  it('reads Atom links', () => {
    const xml = '<feed><entry><title>Garden show</title><link href="https://www.bbc.com/culture/article/1"/><updated>2027-01-10T05:00:00Z</updated></entry></feed>';
    expect(parseFeed(xml, 'bbc')[0].link).toBe('https://www.bbc.com/culture/article/1');
  });

  it('only keeps links to the publisher itself', () => {
    expect(safeLink('https://evil.example/bbc.co.uk', 'bbc')).toBeUndefined();
    expect(safeLink('javascript:alert(1)', 'lh')).toBeUndefined();
    expect(safeLink('http://www.libyaherald.com/a', 'lh')).toBe('https://www.libyaherald.com/a');
  });

  it('leaves grim headlines out, by whole word', () => {
    expect(isGrim('Three killed in a crash')).toBe(true);
    expect(isGrim('New studies on warm winters')).toBe(false);
    expect(isGrim('Child abuse inquiry opens')).toBe(true);
  });

  const h = (title: string, hoursAgo: number, link = title): Headline => ({ title, link: `https://www.bbc.co.uk/${encodeURIComponent(link)}`, at: NOW - hoursAgo * 3600_000 });

  it('picks the newest fresh, gentle, unseen one', () => {
    const items = [h('Old museum news', 40), h('War spreads', 1), h('Library reopens', 3), h('Bakery wins prize', 5)];
    expect(pick(items, NOW, [])?.title).toBe('Library reopens');
    expect(pick(items, NOW, [items[2].link])?.title).toBe('Bakery wins prize');
    expect(pick([h('Old museum news', 40)], NOW, [])).toBeUndefined();
  });

  it('one line per source, nothing for a feed that is down, culture only as a fallback', () => {
    const world = [h('Bombing in a city', 2)];
    const culture = [h('A painter at ninety', 4)];
    expect(lines({ lh: null, bbc: [world, culture] }, NOW, [])).toEqual([{ src: 'bbc', title: 'A painter at ninety', link: culture[0].link }]);
    expect(lines({ lh: null, bbc: [null, null] }, NOW, [])).toEqual([]);
    expect(lines({ lh: [h('Airport terminal opens', 2)], bbc: [[h('Bridge opens', 1)], culture] }, NOW, []).map((l) => l.title)).toEqual(['Airport terminal opens', 'Bridge opens']);
  });
});
