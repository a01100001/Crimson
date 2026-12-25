import { cookies } from 'next/headers';
import { DISGUISES, isDisguise } from '@/lib/content';
import { isThemeId, THEMES } from '@/lib/themes';

export const dynamic = 'force-dynamic';

// The manifest follows the discreet look; the theme only colours the splash
// screen. Phones ask before they take over a new icon, so the icon stays the
// same in every theme, and a redrawn icon needs a new file name.
export async function GET() {
  const c = await cookies();
  const dg = c.get('dg')?.value;
  const th = c.get('th')?.value;
  const disguise = isDisguise(dg) ? dg : 'none';
  const theme = isThemeId(th) ? th : 'ay';
  const d = DISGUISES[disguise];
  const icon = d.icon;
  const bg = disguise === 'none' ? THEMES[theme].screen : '#FFFFFF';
  const mask = disguise === 'none' ? `${icon}-full` : icon; // edge to edge, for phones that cut their own shape
  const body = {
    name: d.name,
    short_name: d.short,
    id: '/',
    // an iPhone's home screen app starts with an empty memory, so the address has to say whose it is
    start_url: c.get('join') ? '/?join' : '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: bg,
    theme_color: bg,
    lang: 'en',
    icons: [
      { src: `/icons/${icon}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icons/${icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icons/${mask}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: `/icons/${mask}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-store' },
  });
}
