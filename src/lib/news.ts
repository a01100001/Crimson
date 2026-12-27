// Morning headlines: the publisher's own headline, its name and a link. Nothing
// is rewritten or summarised, and nothing about the two of them is ever sent:
// the server only asks the public feeds, and the phone only asks the server.
// Pure functions, shared by the server route and the phone, unit-tested.

export interface Headline {
  title: string;
  link: string;
  at: number; // ms
}

export type SourceId = 'lh' | 'bbc';
export const SOURCE_NAME: Record<SourceId, string> = { lh: 'Libya Herald', bbc: 'BBC News' };

export const FEEDS = {
  lh: ['https://www.libyaherald.com/rss.xml'],
  // world first; culture only on a morning when the world has nothing gentle enough
  bbc: ['https://feeds.bbci.co.uk/news/world/rss.xml', 'https://www.bbc.com/culture/feed.rss'],
} as const;

const HOSTS: Record<SourceId, string[]> = {
  lh: ['libyaherald.com', 'www.libyaherald.com'],
  bbc: ['bbc.co.uk', 'www.bbc.co.uk', 'bbc.com', 'www.bbc.com'],
};

/** Shown only if published in the last 36 hours: rather nothing than old news. */
export const FRESH_MS = 36 * 60 * 60 * 1000;

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function tag(block: string, name: string): string | undefined {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1] : undefined;
}

export function safeLink(raw: string, src: SourceId): string | undefined {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined;
    if (!HOSTS[src].includes(u.hostname.toLowerCase())) return undefined;
    u.protocol = 'https:';
    return u.toString();
  } catch {
    return undefined;
  }
}

/** RSS 2.0 or Atom, read with plain text matching (no DOM on the server). */
export function parseFeed(xml: string, src: SourceId, max = 20): Headline[] {
  const out: Headline[] = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  for (const b of blocks) {
    const title = decode(tag(b, 'title') ?? '');
    let href = tag(b, 'link');
    if (!href || !href.trim()) href = b.match(/<link[^>]*href="([^"]+)"/i)?.[1];
    const link = href ? safeLink(decode(href), src) : undefined;
    const when = tag(b, 'pubDate') ?? tag(b, 'published') ?? tag(b, 'updated') ?? tag(b, 'dc:date');
    const at = when ? Date.parse(decode(when)) : NaN;
    if (!title || title.length > 300 || !link || !Number.isFinite(at)) continue;
    out.push({ title, link, at });
    if (out.length >= max) break;
  }
  return out;
}

// Whole words, so "warm" or "dies" in "studies" don't count. A headline with any
// of these never reaches her screen.
const GRIM = [
  'kill', 'kills', 'killed', 'killing', 'killings', 'killer', 'dead', 'death', 'deaths', 'deadly', 'die', 'dies', 'died', 'dying',
  'murder', 'murdered', 'massacre', 'genocide', 'bomb', 'bombs', 'bombing', 'bombed', 'explosion', 'blast', 'missile', 'missiles',
  'airstrike', 'airstrikes', 'drone', 'drones', 'attack', 'attacks', 'attacked', 'war', 'wars', 'warfare', 'shelling', 'shot', 'shooting',
  'shootings', 'gunman', 'gunmen', 'gunfire', 'stab', 'stabbed', 'stabbing', 'rape', 'raped', 'sexual', 'abuse', 'abused', 'assault',
  'terror', 'terrorist', 'terrorism', 'hostage', 'hostages', 'kidnap', 'kidnapped', 'kidnapping', 'famine', 'starvation', 'starving',
  'wounded', 'injured', 'casualties', 'corpse', 'corpses', 'bodies', 'suicide', 'executed', 'execution', 'torture', 'tortured',
  'trafficking', 'drown', 'drowned', 'drowning', 'shipwreck', 'crash', 'crashed', 'earthquake', 'funeral', 'mourn', 'mourning',
  'victim', 'victims', 'massacred', 'militia', 'militias', 'clashes', 'fighting', 'violence', 'riot', 'riots', 'arrested', 'jailed',
  'prison', 'sentenced', 'disaster', 'tragedy', 'grief', 'paedophile', 'pedophile', 'child abuse', 'miscarriage', 'abortion',
];
const GRIM_RE = new RegExp(`\\b(${GRIM.map((w) => w.replace(/\s/g, '\\s+')).join('|')})\\b`, 'i');

export function isGrim(title: string): boolean {
  return GRIM_RE.test(title);
}

/** The newest gentle, fresh headline she hasn't been shown on an earlier day. */
export function pick(items: Headline[], now: number, seen: string[]): Headline | undefined {
  return items
    .filter((h) => now - h.at <= FRESH_MS && h.at <= now + 60 * 60 * 1000)
    .filter((h) => !isGrim(h.title) && !seen.includes(h.link))
    .sort((a, b) => b.at - a.at)[0];
}

export interface NewsPayload {
  lh: Headline[] | null; // null = that feed didn't answer
  bbc: (Headline[] | null)[];
}

export interface Line {
  src: SourceId;
  title: string;
  link: string;
}

/** One line per source at most; none if a feed is down or has nothing new. */
export function lines(p: NewsPayload, now: number, seen: string[]): Line[] {
  const out: Line[] = [];
  const lh = p.lh ? pick(p.lh, now, seen) : undefined;
  if (lh) out.push({ src: 'lh', title: lh.title, link: lh.link });
  for (const f of p.bbc) {
    const h = f ? pick(f, now, seen) : undefined;
    if (h) {
      out.push({ src: 'bbc', title: h.title, link: h.link });
      break;
    }
  }
  return out;
}
