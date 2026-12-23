import { cookies } from 'next/headers';
import { DISGUISES, isDisguise } from '@/lib/content';
import { isThemeId, THEMES } from '@/lib/themes';

export const dynamic = 'force-dynamic';

// The manifest follows the "gizli görünüm" choice and the theme. It is read
// when the app is added to the Home Screen, so a change needs a re-add.
export async function GET() {
  const c = await cookies();
  const dg = c.get('dg')?.value;
  const th = c.get('th')?.value;
  const disguise = isDisguise(dg) ? dg : 'none';
  const theme = isThemeId(th) ? th : 'ay';
  const d = DISGUISES[disguise];
  const icon = d.icon === 'theme' ? theme : d.icon;
  const bg = d.icon === 'theme' ? THEMES[theme].screen : '#FFFFFF';
  const body = {
    name: d.name,
    short_name: d.short,
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: bg,
    theme_color: bg,
    lang: 'en',
    icons: [
      { src: `/icons/${icon}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icons/${icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icons/${icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-store' },
  });
}
