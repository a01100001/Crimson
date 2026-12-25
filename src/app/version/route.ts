// Which build is live. An app that has been open for days asks this.
export const dynamic = 'force-dynamic';
export const GET = () => Response.json({ build: process.env.NEXT_PUBLIC_BUILD ?? '' }, { headers: { 'Cache-Control': 'no-store' } });
