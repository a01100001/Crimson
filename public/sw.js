/* Crimson service worker: offline shell + discreet push notifications. */
const SHELL = 'dongu-shell-v1';
const STATIC = 'dongu-static-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest'])).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => ![SHELL, STATIC, 'dongu-cfg'].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch Supabase traffic
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/fonts/') || url.pathname.startsWith('/fokus/')) {
    event.respondWith(
      caches.open(STATIC).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.pathname === '/') {
            // copied before the page starts to read it; a moment later it can't be any more
            const copy = res.clone();
            event.waitUntil(caches.open(SHELL).then((c) => c.put('/', copy)).catch(() => {}));
          }
          return res;
        })
        .catch(() => caches.match('/').then((r) => r || Response.error())),
    );
  }
});

const DEFAULT_CFG = {
  name: 'Crimson',
  icon: '/icons/paw-192.png',
  texts: { signal: 'New sign', gift: 'Something is waiting for you', sos: 'Come home', claim: 'Someone is collecting', reminder: 'A little reminder', jokes: 'Time for something new', pill: 'Pill time', fokus: 'Psst. Got a minute?', test: 'Just a test. It works.' },
  // Lines Foküs may use on this phone. Empty = he stays out of it.
  pillLines: [],
  nudgeLines: [],
  helloLines: [],
  storyLines: [],
  storyUntil: 0,
  // line: the story that opens when she taps it
  stories: {},
  // { from, to, line, show }: a note of his with its own words, for the hours in which it is due
  special: [],
};
const oneOf = (a) => (Array.isArray(a) && a.length ? String(a[Math.floor(Math.random() * a.length)]).slice(0, 180) : '');

async function config() {
  try {
    const c = await caches.open('dongu-cfg');
    const r = await c.match('/__sw-config');
    if (r) {
      const cfg = Object.assign({}, DEFAULT_CFG, await r.json());
      // Saved before the app got its name and paw: use the new ones until it is opened again.
      if (/\/(ay|ada|seker)-/.test(cfg.icon)) Object.assign(cfg, { name: DEFAULT_CFG.name, icon: DEFAULT_CFG.icon });
      return cfg;
    }
  } catch (e) {}
  return DEFAULT_CFG;
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let data = {};
      try {
        data = event.data ? event.data.json() : {};
      } catch (e) {}
      const cfg = await config();
      const kinds = ['signal', 'gift', 'sos', 'claim', 'reminder', 'jokes', 'fokus', 'test'];
      const k = kinds.includes(data.k) ? data.k : 'signal';
      // Body text is always neutral: no health words ever reach the lock screen.
      const body = k === 'reminder' && typeof data.l === 'string' && data.l ? data.l.slice(0, 80) : cfg.texts[k] || DEFAULT_CFG.texts[k];
      let title = cfg.name;
      let text = body;
      let story = '';
      if (k === 'reminder' && data.p) {
        // Her choice in Settings: he says plainly that it is pill time.
        const line = oneOf(data.p === 'nudge' ? cfg.nudgeLines : cfg.pillLines);
        if (/pill/i.test(line)) {
          title = cfg.texts.pill || DEFAULT_CFG.texts.pill;
          text = line;
        }
      }
      if (k === 'fokus') {
        const own = (Array.isArray(cfg.special) ? cfg.special : []).find((x) => x && x.line && x.from <= Date.now() && Date.now() < x.to);
        const line = own ? String(own.line).slice(0, 180) : oneOf(cfg.storyUntil > Date.now() ? cfg.storyLines : cfg.helloLines);
        if (own && /^[a-z]+$/.test(own.show)) {
          title = 'Foküs';
          text = line;
          story = `&show=${own.show}`;
        } else if (line) {
          title = 'Foküs';
          text = line;
          const id = (cfg.stories || {})[line];
          if (typeof id === 'string' && /^[a-z]+$/.test(id)) story = `&story=${id}`;
        }
      }
      const opts = {
        body: text,
        icon: cfg.icon,
        badge: '/icons/badge-paw-96.png',
        tag: data.p ? 'pill' : k,
        renotify: true,
        data: { url: k === 'reminder' || k === 'test' ? '/' : k === 'fokus' ? `/?tab=fokus${story}` : '/?tab=us' },
      };
      if (story === '&show=alarm') {
        // His face, his name and no sound: at a glance it is never her pill, and never a call for help.
        opts.icon = '/fokus/faces/brag.webp';
        opts.silent = true;
      }
      if (k === 'sos') {
        opts.vibrate = [400, 120, 400, 120, 800];
        opts.requireInteraction = true;
      }
      await self.registration.showNotification(title, opts);
      if (k === 'test') {
        // the button in Settings is waiting to hear that it came through
        const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        open.forEach((c) => c.postMessage({ type: 'test' }));
      }
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.postMessage({ type: 'open', url });
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
