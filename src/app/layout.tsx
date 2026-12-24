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
import { isThemeId, themeBootScript, THEMES } from '@/lib/themes';

export async function generateMetadata(): Promise<Metadata> {
  const c = await cookies();
  const dg = c.get('dg')?.value;
  const th = c.get('th')?.value;
  const d = DISGUISES[isDisguise(dg) ? dg : 'none'];
  const theme = isThemeId(th) ? th : 'ay';
  const icon = d.icon === 'theme' ? theme : d.icon;
  return {
    title: d.name,
    description: 'A private, encrypted cycle calendar',
    manifest: '/manifest.webmanifest',
    robots: { index: false, follow: false },
    appleWebApp: { capable: true, title: d.short, statusBarStyle: 'default' },
    icons: { icon: `/icons/${icon}-192.png`, apple: `/icons/${icon}-180.png` },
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
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
