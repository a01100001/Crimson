// The game around the board: the map of the castle, a round, its end, and the
// chest behind level 100. Plain DOM, so the app and the preview page run the
// same thing. It keeps nothing itself: progress comes in and goes out.
import { CRATE, Game, INK, RELIC, type GoalKey, type Goals, rng } from './engine';
import { Board, type Shout } from './board';
import { LOOKS, paint, paintLock, paintWeb } from './art';
import { LAST, LEVELS, NAMES, ROOMS, TIPS, roomOf, starsFor, type Tip } from './levels';
import { roomArt } from './rooms';
import { LOST, SHOUTS, WON, type Words } from './words';
import { noise } from './sfx';
import { burst, haptic } from '@/lib/fx';
import { setSound, soundOn } from '@/lib/sound';
import type { ThemeId } from '@/lib/types';

export interface Progress { stars: Record<number, 1 | 2 | 3>; chest?: string }
export const freshProgress = (): Progress => ({ stars: {} });
/** the first level that hasn't been won yet */
export const reached = (p: Progress): number => { let n = 1; while (n < LAST && p.stars[n]) n++; return n; };
/** two phones, or an old copy: never lose a star */
export function merge(a: Progress, b: Progress): Progress {
  const stars = { ...a.stars };
  for (const [n, s] of Object.entries(b.stars)) stars[Number(n)] = Math.max(stars[Number(n)] ?? 0, s) as 1 | 2 | 3;
  const chest = a.chest ?? b.chest;
  return chest ? { stars, chest } : { stars };
}

export interface Setup {
  theme: ThemeId;
  words: Words;
  rtl: boolean;
  reduced: boolean;
  progress: Progress;
  /** every level can be opened, for trying them out */
  open?: boolean;
  /** what is in the chest; nothing yet shows a marked placeholder */
  prize?: string;
  /** the chest is only being tried out, and says so */
  placeholder?: boolean;
  /** he packs the chest himself, with this */
  his?: boolean;
  onPack?: () => void;
  /** one line that must never be missed, such as pill time; it stays above everything */
  notice?: { text: string; button: string } | null;
  face: (name: 'brag' | 'laugh' | 'sad' | 'stare' | 'think' | 'peek' | 'wave' | 'listen') => string;
  onProgress: (p: Progress) => void;
  onChest: () => void;
  onNotice?: () => void;
  onExit: () => void;
}
export interface Castle { update: (s: Partial<Setup>) => void; open: (n: number) => void; chest: () => void; dispose: () => void;
  /** the round in play, for the tests */
  now: () => { n: number; game: Game; board: Board } | null }

const X = 'M6 6l12 12M18 6L6 18', BACK = 'M15 5l-7 7 7 7', ON = 'M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', OFF = 'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4', STAR = 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z';
const svg = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const star = (on: boolean) => `<svg viewBox="0 0 24 24" class="cg-star${on ? ' on' : ''}" aria-hidden="true"><path d="${STAR}"/></svg>`;
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const one = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const THING: Record<GoalKey, number> = { c1: 1, c2: 2, c3: 3, c4: 4, c5: 5, c6: 6, web: -1, crate: CRATE, ink: INK, relic: RELIC };
const TIP_ART: Record<Tip, number[]> = { swap: [1, 1, 1], lance: [2, 2, 2, 2, 7], bat: [4, 4, 4, 4, 10], keg: [3, 3, 3, 3, 3, 9], sun: [5, 5, 5, 5, 5, 11], rush: [], combine: [7, 9], web: [-1], crate: [CRATE], relic: [RELIC], lock: [-2], ink: [INK] };

export function mountCastle(root: HTMLElement, first: Setup): Castle {
  let s = first;
  let board: Board | null = null;
  let game: Game | null = null;
  let n = 0;
  let clock = 0;
  let ticker = 0;
  let gone = false;
  let view: 'map' | 'round' | 'chest' = 'map';
  let paused = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (ms: number, fn: () => void) => { const t = setTimeout(() => { timers.delete(t); if (!gone) fn(); }, ms); timers.add(t); };
  root.classList.add('cg');
  root.innerHTML = '<div class="cg-notice" role="status" hidden></div><div class="cg-stage"></div><div class="cg-live" aria-live="polite"></div>';
  const [bar, stage, live] = [...root.children] as HTMLElement[];
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => stage.querySelector<T>(q);
  const tell = (t: string) => { live.textContent = t; };

  // ---- small pictures of what is on the board
  function pic(kind: number, size: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    const d = Math.min(3, window.devicePixelRatio || 1);
    c.width = c.height = size * d;
    c.style.width = c.style.height = `${size}px`;
    c.className = 'cg-pic';
    c.setAttribute('aria-hidden', 'true');
    let x: CanvasRenderingContext2D | null = null;
    try { x = c.getContext('2d'); } catch { /* words will do */ }
    if (!x) return c;
    x.scale((size * d) / 100, (size * d) / 100);
    const look = LOOKS[s.theme];
    if (kind === -1) { x.fillStyle = look.webPlate; x.beginPath(); x.roundRect(4, 4, 92, 92, 20); x.fill(); paintWeb(x, look, 2); }
    else if (kind === -2) { paint(x, look, 5); paintLock(x, look); }
    else paint(x, look, kind, 0.15, 1);
    return c;
  }
  const fillPics = (el: ParentNode = stage) => el.querySelectorAll<HTMLElement>('[data-pic]').forEach((e) => { const [k, z] = e.dataset.pic!.split(',').map(Number); e.replaceWith(pic(k, z)); });
  const picTag = (k: number, z: number) => `<i data-pic="${k},${z}"></i>`;

  function drawNotice() {
    const x = s.notice;
    bar.hidden = !x;
    bar.innerHTML = x ? `<span>${esc(x.text)}</span><button type="button">${esc(x.button)}</button>` : '';
    bar.querySelector('button')?.addEventListener('click', () => s.onNotice?.());
  }
  const soundBtn = () => `<button type="button" class="cg-icon" data-do="sound" aria-pressed="${soundOn()}" aria-label="${esc(s.words.sound)}">${svg(soundOn() ? ON : OFF)}</button>`;
  const total = () => Object.values(s.progress.stars).reduce((a: number, b) => a + b, 0);
  const canOpen = (k: number) => !!s.open || k <= reached(s.progress);

  // ---------------------------------------------------------------- the map
  function map(at = n || reached(s.progress)) {
    stop();
    view = 'map';
    const w = s.words, now = reached(s.progress);
    const rooms = [...ROOMS].reverse().map((id) => {
      const r = ROOMS.indexOf(id), base = r * 10, open = canOpen(base + 1);
      const node = (k: number) => {
        const i = k - base - 1, up = i >= 5, col = up ? 9 - i : i;
        const st = s.progress.stars[k] ?? 0, ok = canOpen(k), cur = k === now && !st;
        return `<button type="button" class="cg-node${st ? ' won' : ''}${cur ? ' now' : ''}${LEVELS[k - 1].seconds ? ' rush' : ''}" style="left:${10 + col * 20}%;top:${up ? 48.4 : 96.4}%" data-level="${k}"${ok ? '' : ' disabled'} aria-label="${esc(`${w.level} ${k}: ${NAMES[k - 1]}. ${ok ? (st ? `${st} ${w.stars}` : '') : w.locked}`)}"><b>${k}</b><span class="cg-stars3">${st ? [1, 2, 3].map((q) => star(q <= st)).join('') : ''}</span></button>`;
      };
      const here = Math.min(now, LAST) > base && Math.min(now, LAST) <= base + 10;
      const i = now - base - 1, up = i >= 5, col = up ? 9 - i : i;
      return `<section class="cg-room${open ? '' : ' shut'}" data-room="${id}" aria-label="${esc(w.rooms[id])}">${roomArt(id)}<h3><span>${esc(w.rooms[id])}</span></h3>${Array.from({ length: 10 }, (_, q) => node(base + q + 1)).join('')}${here ? `<img class="cg-here" src="${s.face('peek')}" alt="" style="left:${10 + col * 20}%;top:${up ? 48.4 : 96.4}%">` : ''}</section>`;
    }).join('');
    stage.innerHTML = `<div class="cg-map"><header class="cg-top"><button type="button" class="cg-icon" data-do="exit" aria-label="${esc(w.back)}">${svg(BACK)}</button><div class="cg-name"><h2>${esc(w.title)}</h2><span>${esc(w.sub)}</span></div><span class="cg-count" aria-label="${total()} ${esc(w.stars)}">${star(true)}<b>${total()}</b></span>${soundBtn()}</header><div class="cg-scroll" tabindex="-1"><div class="cg-roof" aria-hidden="true">${roof()}</div>${rooms}<div class="cg-foot">${s.progress.chest ? `<button type="button" class="btn btn-ghost" data-do="chest">${esc(w.chestAgain)}</button>` : ''}</div></div><footer class="cg-play"><button type="button" class="btn" data-level="${now}">${esc(w.play)}<small>${esc(w.level)} ${now} · <span lang="en" dir="ltr">${esc(NAMES[now - 1])}</span></small></button>${s.his ? `<button type="button" class="link-btn" data-do="pack">${esc(s.prize ? w.packed : w.pack)}</button>` : ''}</footer></div>`;
    const sc = $('.cg-scroll')!, node = stage.querySelector<HTMLElement>(`.cg-node[data-level="${at}"]`);
    if (node) { const a = node.getBoundingClientRect(), b = sc.getBoundingClientRect(); sc.scrollTop += a.top - b.top - b.height * 0.55; }
  }
  const roof = () => `<svg viewBox="0 0 400 110" preserveAspectRatio="xMidYMax slice"><path class="rf" d="M0 110V70h30V52h26v18h30V52h26v18h30V52h26v18h64V52h26v18h30V52h26v18h30V52h26v18h30v40z"/><path class="rp" d="M176 70V30h48v40z"/><path class="rr" d="M168 32l32-28 32 28z"/><path class="rk" d="M192 70V50a8 8 0 0 1 16 0v20z"/></svg>`;

  // ---------------------------------------------------------------- a round
  function stop() {
    cancelAnimationFrame(ticker);
    timers.forEach(clearTimeout);
    timers.clear();
    size?.disconnect();
    board?.dispose();
    board = null;
    game = null;
    paused = false;
  }
  let size: ResizeObserver | undefined;
  const goalList = () => Object.keys(LEVELS[n - 1].goals) as GoalKey[];

  function round(k: number) {
    stop();
    view = 'round';
    n = k;
    const l = LEVELS[k - 1], w = s.words, id = roomOf(k);
    const seed = (Date.now() ^ (k * 7919) ^ Math.floor(Math.random() * 1e9)) >>> 0;
    game = new Game(l, rng(seed));
    clock = l.seconds ?? 0;
    stage.innerHTML = `<div class="cg-round" data-room="${id}"><div class="cg-scene">${roomArt(id)}</div><header class="cg-top"><button type="button" class="cg-icon" data-do="map" aria-label="${esc(w.map)}">${svg(X)}</button><div class="cg-name"><h2>${esc(w.level)} ${k}</h2><span lang="en" dir="ltr">${esc(NAMES[k - 1])}</span></div>${soundBtn()}</header><div class="cg-hud"><ul class="cg-goals" aria-label="${esc(w.goals)}">${goalList().map((g) => `<li data-goal="${g}">${picTag(THING[g], 34)}<b></b><span class="sr-only">${esc(w.things[g])}</span></li>`).join('')}</ul><img class="cg-fox" src="${s.face('listen')}" alt=""><div class="cg-left${l.seconds ? ' rush' : ''}"><b></b><span>${esc(l.seconds ? w.seconds : w.moves)}</span></div></div><div class="cg-board"><canvas tabindex="0" role="application" aria-label="${esc(w.board)}"></canvas><div class="cg-shout" aria-hidden="true" lang="en" dir="ltr"></div></div></div>`;
    fillPics();
    const wrap = $('.cg-board')!;
    board = new Board($<HTMLCanvasElement>('canvas[role]')!, game, s.theme, s.reduced, {
      goals: showGoals,
      moved: () => showLeft(),
      idle: settle,
      relic: () => fox('laugh', 1500),
      shout,
    });
    board.locked = true;
    const hud = $('.cg-hud')!, page = $('.cg-round')!, top = $('.cg-top')!;
    const fit = () => {
      const r = page.getBoundingClientRect();
      if (!r.width || !r.height || !board) return;
      const room = r.height - top.offsetHeight - 14, w0 = r.width - 12;
      board.size(w0, room - 84);
      // whatever height is left over goes to him and the scenery
      const tall = Math.min(196, Math.max(84, room - board.cell * game!.h - 8 - Math.max(0, room - board.cell * game!.h - 200) * 0.4));
      hud.style.height = `${tall}px`;
      hud.style.setProperty('--fox', `${Math.min(178, tall * 1.02)}px`);
      wrap.style.flex = 'none';
    };
    if (typeof ResizeObserver === 'function') { size = new ResizeObserver(fit); size.observe(page); }
    fit();
    showGoals(game.goals);
    showLeft();
    intro();
  }
  function showGoals(g: Goals) {
    for (const k of goalList()) {
      const li = $(`[data-goal="${k}"]`);
      if (!li) continue;
      const v = Math.max(0, g[k] ?? 0), b = li.querySelector('b')!;
      const text = v ? String(v) : '✓';
      if (b.textContent && b.textContent !== text && !s.reduced) { li.classList.remove('hit'); void li.offsetWidth; li.classList.add('hit'); }
      b.textContent = text;
      li.classList.toggle('done', !v);
    }
  }
  function showLeft() {
    const l = LEVELS[n - 1], e = $('.cg-left');
    if (!e || !game) return;
    const v = l.seconds ? Math.max(0, Math.ceil(clock)) : game.left;
    const b = e.querySelector('b')!;
    if (b.textContent === String(v)) return;
    b.textContent = String(v);
    e.classList.toggle('low', v <= (l.seconds ? 8 : 3));
    if (l.seconds && v <= 5 && v > 0 && !board?.locked) noise('tick');
  }
  let mood = 0;
  function fox(f: Parameters<Setup['face']>[0], ms = 0) {
    const i = $<HTMLImageElement>('.cg-fox');
    if (!i) return;
    i.src = s.face(f);
    if (!s.reduced) { i.classList.remove('hop'); void i.offsetWidth; i.classList.add('hop'); }
    const m = ++mood;
    if (ms) later(ms, () => { if (m === mood) { const j = $<HTMLImageElement>('.cg-fox'); if (j) j.src = s.face('listen'); } });
  }
  function shout(x: Shout) {
    const e = $('.cg-shout');
    if (!e) return;
    e.textContent = one(SHOUTS[x]);
    e.classList.remove('on');
    void e.offsetWidth;
    e.classList.add('on');
    fox(x === 'chain5' || x === 'big' ? 'laugh' : 'brag', 1400);
  }
  function intro() {
    const l = LEVELS[n - 1], w = s.words, tip = TIPS[n];
    const box = document.createElement('div');
    box.className = `cg-intro${tip ? ' tip' : ''}`;
    box.innerHTML = tip
      ? `<div class="cg-card" role="dialog" aria-modal="true" aria-label="${esc(w.tipNew)}"><span class="cg-new">${esc(w.tipNew)}</span><div class="cg-tipart t-${tip}">${tip === 'rush' ? `<span class="cg-watch"><b>${l.seconds}</b></span>` : TIP_ART[tip].map((k, i, a) => (i === a.length - 1 && a.length > 3 ? `<em>→</em>` : tip === 'combine' && i ? '<em>+</em>' : '') + picTag(k, k > 6 && k < 12 ? 52 : 38)).join('')}</div><p>${esc(w.tips[tip])}</p><button type="button" class="btn">${esc(w.go)}</button></div>`
      : `<div class="cg-goalcard"><span>${esc(w.goals)}</span><div>${goalList().map((g) => `<span>${picTag(THING[g], 46)}<b>${l.goals[g]}</b></span>`).join('')}</div></div>`;
    $('.cg-round')!.append(box);
    fillPics(box);
    tell(`${w.level} ${n}. ${goalList().map((g) => `${l.goals[g]} ${w.things[g]}`).join(', ')}`);
    let begun = false;
    const start = () => {
      if (begun || !board) return;
      begun = true;
      box.classList.add('out');
      later(200, () => box.remove());
      board.locked = false;
      if (l.seconds) run();
    };
    box.addEventListener('click', start);
    if (tip) box.querySelector<HTMLElement>('button')!.focus({ preventScroll: true });
    else later(s.reduced ? 900 : 1150, start);
  }
  function run() {
    let last = performance.now();
    const step = (t: number) => {
      if (gone || !board || view !== 'round') return;
      const dt = Math.min(0.25, (t - last) / 1000);
      last = t;
      // the clock is kind: it waits for falling tiles, sheets and a phone in a pocket
      if (!board.busy && !board.locked && !paused && !document.hidden) {
        clock -= dt;
        showLeft();
        if (clock <= 0) return end(false);
      }
      ticker = requestAnimationFrame(step);
    };
    ticker = requestAnimationFrame(step);
  }
  function settle() {
    if (!game || !board || board.locked) return;
    if (game.won) return void end(true);
    if (LEVELS[n - 1].moves && game.left <= 0) return void end(false);
    if (LEVELS[n - 1].moves && game.left === 3) fox('think', 2500);
  }

  async function end(won: boolean) {
    if (!board || !game || board.locked) return;
    board.locked = true;
    cancelAnimationFrame(ticker);
    const l = LEVELS[n - 1], w = s.words, me = board;
    const left = l.moves ? game.left : clock;
    let sheet: string;
    if (won) {
      const st = starsFor(l, left);
      const was = reached(s.progress), had = s.progress.stars[n] ?? 0;
      s.progress = { ...s.progress, stars: { ...s.progress.stars, [n]: Math.max(st, had) as 1 | 2 | 3 } };
      s.onProgress(s.progress);
      fox('laugh');
      const extra = Math.min(6, l.moves ? left : Math.floor(left / 5));
      if (extra > 0) { await me.fireworks(extra); if (gone || board !== me) return; }
      noise('win');
      haptic('success');
      if (n === LAST) { later(500, () => chest(true)); return; }
      const opened = n % 10 === 0 && was === n;
      sheet = `<div class="cg-three">${[1, 2, 3].map((q) => star(q <= st)).join('')}</div><h2>${esc(w.won)}</h2><p lang="en" dir="ltr">“${esc(one(WON[st]))}”</p>${opened ? `<p class="cg-fresh">${esc(w.fresh)}: <b>${esc(w.rooms[ROOMS[n / 10]])}</b></p>` : ''}<button type="button" class="btn" data-level="${n + 1}">${esc(w.next)}</button><button type="button" class="link-btn" data-do="map">${esc(w.map)}</button>`;
      [1, 2, 3].slice(0, st).forEach((_, i) => later(260 + i * 230, () => { noise('star', i); haptic('soft'); }));
    } else {
      noise('lose');
      haptic('heartbeat');
      fox('sad');
      const miss = goalList().filter((g) => (game!.goals[g] ?? 0) > 0);
      sheet = `<h2>${esc(l.seconds ? w.lostTime : w.lostMoves)}</h2><p class="cg-miss">${esc(w.short)}: ${miss.map((g) => `<span>${picTag(THING[g], 28)}<b>${game!.goals[g]}</b></span>`).join('')}</p><p lang="en" dir="ltr">“${esc(one(LOST))}”</p><button type="button" class="btn" data-level="${n}">${esc(w.again)}</button><button type="button" class="link-btn" data-do="map">${esc(w.map)}</button>`;
      await new Promise((ok) => later(350, () => ok(0)));
      if (gone || board !== me) return;
    }
    const box = document.createElement('div');
    box.className = 'cg-end';
    box.innerHTML = `<div class="cg-card" role="dialog" aria-modal="true" aria-label="${esc(won ? w.won : w.lostMoves)}"><img src="${s.face(won ? 'brag' : 'stare')}" alt="">${sheet}</div>`;
    $('.cg-round')!.append(box);
    fillPics(box);
    tell(won ? w.won : l.seconds ? w.lostTime : w.lostMoves);
    box.querySelector<HTMLElement>('.btn')!.focus({ preventScroll: true });
    if (won) burst(box.querySelector('.cg-three'), 'confetti', 26);
  }

  // ---------------------------------------------------------------- the chest
  function chest(first: boolean) {
    stop();
    view = 'chest';
    const w = s.words;
    let hits = 0;
    stage.innerHTML = `<div class="cg-chest" data-room="vault"><div class="cg-scene">${roomArt('vault')}</div><div class="cg-rays" aria-hidden="true"></div><h2 class="cg-lastly">${esc(first ? w.wonLast : w.chest)}</h2><button type="button" class="cg-box" aria-label="${esc(w.chest)}">${CHEST}</button><p class="cg-say">${esc(w.chestTap[0])}</p><div class="cg-prize" hidden></div><button type="button" class="link-btn" data-do="map">${esc(w.map)}</button></div>`;
    const box = $<HTMLButtonElement>('.cg-box')!, say = $('.cg-say')!;
    box.focus({ preventScroll: true });
    box.addEventListener('click', () => {
      if (hits >= 3) return;
      hits++;
      if (hits < 3) {
        noise('kick');
        haptic('pop');
        box.classList.remove('kick');
        void box.offsetWidth;
        box.classList.add('kick');
        burst(box, 'sparkle', 8);
        say.textContent = w.chestTap[hits as 1 | 2];
        return;
      }
      noise('open');
      haptic('success');
      box.classList.add('open');
      $('.cg-chest')!.classList.add('lit');
      say.textContent = w.chestIn;
      [0, 260, 620, 1000].forEach((d) => later(d, () => burst(box, d % 520 ? 'confetti' : 'hearts', 34)));
      later(s.reduced ? 100 : 700, () => {
        const e = $('.cg-prize')!;
        e.hidden = false;
        e.innerHTML = `<p class="cg-gift${s.placeholder ? ' none' : ''}">${esc(s.prize || w.chestEmpty)}</p><small>${esc(s.his ? w.chestHis : s.prize && !s.placeholder ? w.chestLedger : '')}</small>`;
        tell(s.prize || w.chestEmpty);
        if (!s.progress.stars[LAST]) return;
        if (!s.progress.chest) {
          s.progress = { ...s.progress, chest: new Date().toISOString() };
          s.onProgress(s.progress);
        }
        s.onChest();
      });
    });
  }

  // ---- one ear for every button
  const click = (e: Event) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-do],[data-level]');
    if (!b || !stage.contains(b)) return;
    if (b.dataset.level) { noise('step', 3); return round(Number(b.dataset.level)); }
    if (b.dataset.do === 'exit') return s.onExit();
    if (b.dataset.do === 'map') return map();
    if (b.dataset.do === 'pack') return s.onPack?.();
    if (b.dataset.do === 'chest') return chest(false);
    if (b.dataset.do === 'sound') { setSound(!soundOn()); b.outerHTML = soundBtn(); noise('match', 2); }
  };
  stage.addEventListener('click', click);
  drawNotice();
  map(reached(s.progress));

  return {
    update(x) {
      const old = s;
      s = { ...s, ...x, progress: x.progress ? merge(s.progress, x.progress) : s.progress };
      if ('notice' in x) drawNotice();
      if (x.theme && x.theme !== old.theme) board?.theme(x.theme);
      if (view === 'map' && (x.theme !== undefined && x.theme !== old.theme || x.words !== undefined && x.words !== old.words || x.progress && total() !== Object.values(old.progress.stars).reduce((a: number, b) => a + b, 0) || x.open !== undefined && x.open !== old.open || 'prize' in x && x.prize !== old.prize)) map();
    },
    open: round,
    chest: () => chest(false),
    now: () => (game && board ? { n, game, board } : null),
    dispose() {
      gone = true;
      stop();
      stage.removeEventListener('click', click);
      root.innerHTML = '';
      root.classList.remove('cg');
    },
  };
}

const CHEST = `<svg viewBox="0 0 300 240" aria-hidden="true"><ellipse cx="150" cy="222" rx="130" ry="14" class="sh"/><path class="in" d="M40 108h220v24H40z"/><g class="glowing"><path class="gl" d="M52 116L20 -30h260l-32 146z"/></g><g class="loot"><circle cx="100" cy="112" r="16"/><circle cx="134" cy="104" r="18"/><circle cx="172" cy="106" r="17"/><circle cx="206" cy="113" r="15"/></g><g class="lid"><path class="wd" d="M34 114C34 48 70 30 150 30s116 18 116 84z"/><path class="wl" d="M52 100c2-38 28-54 98-54s96 16 98 54" /><path class="ir" d="M74 114V40l24-7v81zM202 114V33l24 7v74z"/><path class="ed" d="M30 100h240v16H30z"/></g><path class="wd" d="M34 118h232v88a10 10 0 0 1-10 10H44a10 10 0 0 1-10-10z"/><path class="wl" d="M34 148h232M34 180h232"/><path class="ir" d="M74 118h24v98H74zM202 118h24v98h-24z"/><path class="ed" d="M30 116h240v14H30zM30 202h240v14H30z"/><g class="hasp"><path class="ed" d="M126 100h48v56a24 24 0 0 1-48 0z"/><circle class="ky" cx="150" cy="138" r="9"/><path class="ky" d="M146 142h8l4 20h-16z"/></g></svg>`;
