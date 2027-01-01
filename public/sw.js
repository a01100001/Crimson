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
        if (hit) {
          const age = Date.now() - keptAt(hit);
          // A picture or an icon keeps its name when it is redrawn: once a day it is
          // asked for again, in the background, so the new one comes on its own.
          // Build files carry a new name each time and never change.
          if (!url.pathname.startsWith('/_next/static/') && age > DAY) event.waitUntil(fetch(req).then((res) => (res.ok ? c.put(req, stamp(res)) : undefined)).catch(() => {}));
          // still in use: it stays, however old the build that brought it
          else if (age > 20 * DAY) event.waitUntil(c.put(req, stamp(hit.clone())).catch(() => {}));
          return hit;
        }
        const res = await fetch(req);
        if (res.ok) event.waitUntil(c.put(req, stamp(res.clone())).catch(() => {}));
        return res;
      }),
    );
    return;
  }
  if (req.mode === 'navigate') event.respondWith(page(event, req, url));
});

// ---- The page. Always the newest from the site; the phone's own copy when there
// is no internet, or when the site is gone or broken (a host that has closed, an
// error page): the app still opens, with her log.
//
// A new version that didn't start on this phone (the page tells the worker, see
// freshBootScript in src/lib/fresh.ts) is not taken again: the copy of the last
// version is served in its place, until the site has another one.
const PREV = '/__shell-prev';
const buildOf = (res) => (res && res.headers.get('x-crimson-build')) || '';
async function page(event, req, url) {
  const home = url.pathname === '/';
  const pin = home ? await found('/__sw-pin') : null;
  const kept = async () => (pin && (await caches.match(PREV))) || (await caches.match('/'));
  let res;
  try {
    res = await fetch(req);
  } catch (e) {
    return (await kept()) || Response.error();
  }
  if (!home) return res;
  if (!res.ok) return res.status >= 400 ? (await kept()) || res : res;
  const b = buildOf(res);
  if (pin && pin.bad && b === pin.bad) return (await caches.match(PREV)) || res;
  if (pin && b) event.waitUntil(forget('/__sw-pin'));
  // copied before the page starts to read it; a moment later it can't be any more
  const copy = res.clone();
  const look = res.clone();
  event.waitUntil(keepPage(copy, b).catch(() => {}));
  event.waitUntil(tidy(look).catch(() => {}));
  return res;
}
/** The newest page, and the one before it when the version has changed. */
async function keepPage(copy, b) {
  const c = await caches.open(SHELL);
  const old = await c.match('/');
  if (old && b && buildOf(old) !== b) await c.put(PREV, old);
  await c.put('/', copy);
}

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'pin' && typeof d.bad === 'string' && /^[\w.-]{1,64}$/.test(d.bad)) event.waitUntil(leave('/__sw-pin', { bad: d.bad, at: Date.now() }));
});

// ---- Years of updates must not fill the phone. Each update brings new script
// files and the old ones would stay forever; a phone short of space may then
// clear everything this app keeps, her log included. So a script file that the
// current version doesn't name and that hasn't been used for 60 days goes.
// Only build files: icons, fonts and Foküs's pictures keep their names.
const DAY = 86400000;
function keptAt(res) {
  return Number(res.headers.get('x-kept-at')) || 0;
}
function stamp(res) {
  const h = new Headers(res.headers);
  h.set('x-kept-at', String(Date.now()));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
async function tidy(page) {
  const last = await found('/__sw-tidy');
  if (last && Date.now() - last.at < DAY) return;
  await leave('/__sw-tidy', { at: Date.now() });
  const html = await page.text();
  const named = new Set((html.match(/\/_next\/static\/[^"'\s)\\]+/g) || []).map((u) => u.replace(/&amp;/g, '&')));
  const c = await caches.open(STATIC);
  for (const req of await c.keys()) {
    const path = new URL(req.url).pathname;
    if (!path.startsWith('/_next/static/') || named.has(path)) continue;
    const res = await c.match(req);
    if (!res) continue;
    const at = keptAt(res);
    if (!at) await c.put(req, stamp(res)); // from before this rule: its 60 days start now
    else if (Date.now() - at > 60 * DAY) await c.delete(req);
  }
}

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
  // { lines, codes }: what he says when something comes from the other phone, and what the
  // opaque codes that come with it stand for. Not there = the neutral texts and the plain icon.
  voice: null,
};

// His pictures. They are kept by address, so a redrawn one needs a new name.
const face = (n) => `/fokus/notes/${n}-1.webp`;
const FACES = { signal: 'sign', gift: 'gift', sos: 'sos', claim: 'claim', reminder: 'bell', jokes: 'jokes', test: 'test', kiss: 'kiss', note: 'note', read: 'read', full: 'claim', wish: 'note', cards: 'cards', stock: 'sign' };
const WIDE = ['cards', 'claim', 'gift', 'hello', 'jokes', 'kiss', 'note', 'read', 'sos', 'story']; // also as a big picture, where the phone has room for one
const TRY = ['test', 'hello', 'kiss', 'note', 'gift', 'cards', 'claim', 'jokes', 'story', 'read', 'sign', 'bell']; // a test shows the next one each time; never the one for help or for the pill
const PLACES = { signal: ['kiss', 'note', 'read', 'cards', 'stock'], gift: ['full', 'wish'] }; // which codes may come with what

// An iPhone shows no picture but the app's own icon, so there the title gets a small one.
const SIGNS = { signal: '🤫', gift: '🎁', sos: '🚨', claim: '🧾', reminder: '🔔', jokes: '🤡', test: '👋', kiss: '💋', note: '💌', read: '👀', full: '🧾', wish: '🔨', cards: '🃏', stock: '🧺', pill: '⏰', hello: '🦊', story: '📖', alarm: '🎙️' };
const BIG = ['kiss', 'note', 'read', 'cards', 'sign', 'gift', 'claim', 'jokes', 'test']; // a tap on these opens on a big picture of him; never on the pill or a call for help
/** Small things that this worker and the page tell each other. */
async function leave(where, what) {
  try {
    await (await caches.open('dongu-cfg')).put(where, new Response(JSON.stringify(what), { headers: { 'Content-Type': 'application/json' } }));
  } catch (e) {}
}
async function forget(where) {
  try {
    await (await caches.open('dongu-cfg')).delete(where);
  } catch (e) {}
}
async function found(where) {
  try {
    const r = await (await caches.open('dongu-cfg')).match(where);
    return r ? await r.json() : null;
  } catch (e) {
    return null;
  }
}

/** What he has already said on this phone, so that a line comes back only after all the others. */
async function memory() {
  const m = await found('/__sw-said');
  return m && m.said ? m : { said: {} };
}
function pick(m, pool, lines) {
  if (!Array.isArray(lines) || !lines.length) return '';
  let said = (m.said[pool] || []).filter((x) => lines.includes(x));
  if (said.length >= lines.length) said = lines.length > 1 ? said.slice(-1) : [];
  const left = lines.filter((x) => !said.includes(x));
  const line = left[Math.floor(Math.random() * left.length)];
  m.said[pool] = [...said, line];
  return String(line).slice(0, 180);
}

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
      const said = await memory();
      const kinds = ['signal', 'gift', 'sos', 'claim', 'reminder', 'jokes', 'fokus', 'test'];
      const k = kinds.includes(data.k) ? data.k : 'signal';
      // Body text is always neutral: no health words ever reach the lock screen.
      const body = k === 'reminder' && typeof data.l === 'string' && data.l ? data.l.slice(0, 80) : cfg.texts[k] || DEFAULT_CFG.texts[k];
      let title = cfg.name;
      let text = body;
      let story = '';
      let pic = ''; // his picture; none = the app's own icon
      let what = k; // what happened, as far as this phone can tell
      if (k === 'reminder' && data.p) {
        // Her choice in Settings: he says plainly that it is pill time.
        const nudge = data.p === 'nudge';
        const line = pick(said, nudge ? 'nudge' : 'pill', nudge ? cfg.nudgeLines : cfg.pillLines);
        if (/pill/i.test(line)) {
          title = cfg.texts.pill || DEFAULT_CFG.texts.pill;
          text = line;
          pic = 'pill';
        }
      } else if (k !== 'fokus' && cfg.voice) {
        const { lines = {}, codes = {} } = cfg.voice;
        const c = typeof data.h === 'string' ? codes[data.h] : '';
        if ((PLACES[k] || []).includes(c)) what = c;
        let pool = what;
        const now = new Date();
        if (what === 'kiss') {
          const day = now.toDateString();
          said.kisses = said.day === day ? (said.kisses || 0) + 1 : 1;
          said.day = day;
          if (said.kisses > 1) pool = 'kiss.more';
          else if (now.getHours() >= 23 || now.getHours() < 5) pool = 'kiss.late';
        }
        const line = pick(said, pool, lines[pool]).replace('{n}', String(said.kisses));
        if (line) {
          // a call for help says so in its title, and a reminder keeps the label that was chosen for it
          title = k === 'sos' || k === 'reminder' ? body : 'Foküs';
          text = line;
          pic = FACES[what];
          if (k === 'test') {
            said.test = ((said.test ?? -1) + 1) % TRY.length;
            pic = TRY[said.test];
          }
        }
      }
      if (k === 'fokus') {
        const own = (Array.isArray(cfg.special) ? cfg.special : []).find((x) => x && x.line && x.from <= Date.now() && Date.now() < x.to);
        const tale = cfg.storyUntil > Date.now();
        const line = own ? String(own.line).slice(0, 180) : pick(said, tale ? 'story' : 'hello', tale ? cfg.storyLines : cfg.helloLines);
        if (own && /^[a-z]+$/.test(own.show)) {
          title = 'Foküs';
          text = line;
          story = `&show=${own.show}`;
          pic = 'hello';
        } else if (line) {
          title = 'Foküs';
          text = line;
          pic = tale ? 'story' : 'hello';
          const id = (cfg.stories || {})[line];
          if (typeof id === 'string' && /^[a-z]+$/.test(id)) story = `&story=${id}`;
        } else if (cfg.voice) {
          title = 'Foküs';
          pic = 'hello';
        }
      }
      const opts = {
        body: text,
        icon: pic ? face(pic) : cfg.icon,
        badge: '/icons/badge-paw-96.png',
        tag: data.p ? 'pill' : what,
        renotify: true,
        data: { url: k === 'reminder' || k === 'test' ? '/' : k === 'fokus' ? `/?tab=fokus${story}` : what === 'cards' ? '/?tab=games' : what === 'stock' ? '/?tab=today' : '/?tab=us' },
      };
      if (story === '&show=cupboard') opts.data.url = '/?tab=today'; // the list is there, not at his place
      // Her pill reminder: phones that show buttons on a notification get one.
      // It opens the app on one plain question; the log is only written there.
      // The word on it says nothing about what it is for. iPhones show no buttons.
      if (data.p && !cfg.ios) {
        opts.actions = [{ action: 'took', title: 'Done' }];
        opts.requireInteraction = true;
      }
      if (story === '&show=alarm') {
        // In a suit, his name and no sound: at a glance it is never her pill, and never a call for help.
        opts.icon = face('alarm');
        opts.silent = true;
        pic = 'alarm';
      } else if (WIDE.includes(pic)) opts.image = `/fokus/notes/${pic}-1w.webp`;
      if (k === 'sos') {
        opts.vibrate = [400, 120, 400, 120, 800];
        opts.requireInteraction = true;
      }
      if (pic && cfg.ios) title += ` ${SIGNS[pic === 'pill' || k === 'fokus' ? pic : what]}`;
      if (pic && k !== 'sos' && BIG.includes(pic)) Object.assign(opts.data, { pic, line: text });
      await self.registration.showNotification(title, opts);
      await leave('/__sw-said', said);
      // a number on the app's icon, where the phone has that; opening the app takes it off
      if (self.navigator && self.navigator.setAppBadge) {
        const n = ((await found('/__sw-unread')) || 0) + 1;
        await leave('/__sw-unread', n);
        await self.navigator.setAppBadge(n).catch(() => {});
      }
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
  const data = event.notification.data || {};
  const { pic, line } = data;
  const url = event.action === 'took' ? '/?tab=today&pill=took' : data.url || '/';
  event.waitUntil(
    // left for the page as well: some iPhones open the app and forget the address
    leave('/__sw-came', { url, pic, line, at: Date.now() }).then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true })).then((list) => {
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
