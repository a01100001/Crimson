/** @type {import('next').NextConfig} */
const supa = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supaWs = supa.replace(/^https:/, 'wss:');
const csp = [
  "default-src 'self'",
  // Next.js inlines a few small bootstrap scripts
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:", // the films and the song are decrypted on the phone
  "font-src 'self'",
  `connect-src 'self' ${supa} ${supaWs} https://api.open-meteo.com https://geocoding-api.open-meteo.com`.trim(),
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');
// Which build this is. The commit on Vercel; failing that (system variables
// turned off) the deployment, so that a phone can still tell two versions apart.
const BUILD = (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 7) || (process.env.VERCEL_DEPLOYMENT_ID ?? '').replace(/^dpl_/, '').slice(0, 12);
const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
];
export default {
  reactStrictMode: true,
  // so that an open app can tell that a newer one is live (src/lib/fresh.ts)
  env: { NEXT_PUBLIC_BUILD: BUILD },
  poweredByHeader: false,
  // Put the title and the app tags in <head> before the page is sent. By default
  // Next may add them to the body, and there a phone doesn't take the page for
  // an app: "Add to Home Screen" then only makes a shortcut.
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // the worker keeps the last page of each version apart by this (public/sw.js)
      ...(BUILD ? [{ source: '/', headers: [{ key: 'x-crimson-build', value: BUILD }] }] : []),
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
};
