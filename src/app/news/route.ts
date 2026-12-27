// The phone can't read news feeds itself (browsers block it), so this asks them.
// It sends the feeds nothing but a plain request, and answers only someone signed
// in to Crimson. Each feed is asked at most every 30 minutes.
import { FEEDS, parseFeed, type Headline, type NewsPayload, type SourceId } from '@/lib/news';

export const dynamic = 'force-dynamic';

const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

async function read(url: string, src: SourceId): Promise<Headline[] | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/rss+xml, application/xml, text/xml', 'User-Agent': 'Crimson/1.0 (private reader)' },
    });
    if (!res.ok) return null;
    return parseFeed(await res.text(), src);
  } catch {
    return null;
  }
}

async function signedIn(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization') ?? '';
  if (!SUPA || !ANON || !/^Bearer \S+$/.test(auth)) return false;
  try {
    const res = await fetch(`${SUPA}/auth/v1/user`, { headers: { apikey: ANON, Authorization: auth }, cache: 'no-store', signal: AbortSignal.timeout(6000) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  if (!(await signedIn(req))) return Response.json({ error: 'auth' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const [lh, ...bbc] = await Promise.all([read(FEEDS.lh[0], 'lh'), ...FEEDS.bbc.map((u) => read(u, 'bbc'))]);
  const body: NewsPayload = { lh, bbc };
  return Response.json(body, { headers: { 'Cache-Control': 'private, no-store' } });
}
