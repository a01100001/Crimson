import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/600.css';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import './globals.css';
import { DISGUISES, isDisguise } from '@/lib/content';
import { freshBootScript } from '@/lib/freshBoot';
import { homeBootScript } from '@/lib/homeBoot';
import { themeBootScript, THEMES } from '@/lib/themes';

export async function generateMetadata(): Promise<Metadata> {
  const c = await cookies();
  const dg = c.get('dg')?.value;
  const look = isDisguise(dg) ? dg : 'none', d = DISGUISES[look];
  // An iPhone puts this icon on every notification and allows no other picture, so there it is him.
  return {
    title: d.name,
    description: 'A private, encrypted cycle calendar',
    robots: { index: false, follow: false },
    appleWebApp: { capable: true, title: d.short, statusBarStyle: 'default' },
    icons: { icon: `/icons/${d.icon}-192.png`, apple: `/icons/${look === 'none' ? 'fox' : d.icon}-180.png` },
    formatDetection: { telephone: false },
    other: { 'mobile-web-app-capable': 'yes' },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: THEMES.ay.screen,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* with credentials, or the browser leaves the look cookies out and the discreet name and icon never reach the Home Screen */}
        <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() + homeBootScript() + freshBootScript() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
