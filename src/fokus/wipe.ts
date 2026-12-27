// Dust on a picture, and a finger. When enough of it is off, the rest lets go.
// Anybody who can't rub a screen can blow on it instead. Given a picture, the
// dust is that picture: the same place, gone grey.

const ENOUGH = 0.42;

export function settle(holder: HTMLElement, reduced: boolean, done: () => void, look?: HTMLCanvasElement): HTMLElement {
  const box = document.createElement('div');
  const c = document.createElement('canvas');
  c.className = 'fk-dust';
  const w = holder.clientWidth || 340;
  const h = holder.clientHeight || 272;
  const k = Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d');
  const blow = document.createElement('button');
  blow.type = 'button';
  blow.className = 'fk-b fk-blow';
  blow.textContent = 'Blow on it';
  box.append(c, blow);
  holder.append(box);
  let over = false;
  const off = () => {
    if (over) return;
    over = true;
    blow.remove();
    c.style.opacity = '0';
    c.style.pointerEvents = 'none';
    setTimeout(() => box.remove(), reduced ? 0 : 520);
    done();
  };
  blow.onclick = off;
  if (g) {
    g.scale(k, k);
    if (look) g.drawImage(look, 0, 0, w, h);
    else {
      g.fillStyle = '#9a959e';
      g.fillRect(0, 0, w, h);
    }
    // the kind that has been there for years
    for (let i = 0; i < (look ? 0 : 900); i++) {
      const x = (Math.sin(i * 127.1) * 43758.5) % 1; const y = (Math.sin(i * 311.7) * 24634.6) % 1;
      const r = 3 + 15 * Math.abs((Math.sin(i * 74.7) * 9631.2) % 1);
      g.fillStyle = ['rgba(125,120,132,.5)', 'rgba(176,171,180,.45)', 'rgba(143,138,148,.6)'][i % 3];
      g.beginPath();
      g.arc(Math.abs(x) * w, Math.abs(y) * h, r, 0, 7);
      g.fill();
    }
  }
  // how much is gone, counted in squares: reading the pixels back would be slow
  const N = 14;
  const gone = new Set<number>();
  const R = Math.max(26, w * 0.095);
  let last: { x: number; y: number } | null = null;
  const rub = (x: number, y: number) => {
    const from = last ?? { x, y };
    const n = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (R * 0.4)));
    for (let i = 1; i <= n; i++) {
      const px = from.x + ((x - from.x) * i) / n;
      const py = from.y + ((y - from.y) * i) / n;
      if (g) {
        g.globalCompositeOperation = 'destination-out';
        const soft = g.createRadialGradient(px, py, R * 0.45, px, py, R);
        soft?.addColorStop(0, 'rgba(0,0,0,1)');
        soft?.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = soft ?? '#000';
        g.beginPath();
        g.arc(px, py, R, 0, 7);
        g.fill();
      }
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (Math.hypot(((a + 0.5) / N) * w - px, ((b + 0.5) / N) * h - py) < R * 0.8) gone.add(a * N + b);
    }
    last = { x, y };
    if (gone.size > N * N * ENOUGH) off();
  };
  const spot = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / (r.width || w)) * w, ((e.clientY - r.top) / (r.height || h)) * h] as const; };
  c.onpointerdown = (e) => { last = null; try { c.setPointerCapture(e.pointerId); } catch { /* it still works without */ } rub(...spot(e)); };
  c.onpointermove = (e) => { if (last && (e.buttons || e.pointerType === 'touch')) rub(...spot(e)); };
  c.onpointerup = c.onpointercancel = () => (last = null);
  return box;
}

/** It comes back down. She can't do anything about it this time. */
export function resettle(holder: HTMLElement, reduced: boolean, look: HTMLCanvasElement | undefined): HTMLElement {
  const box = settle(holder, reduced, () => undefined, look);
  box.querySelector('button')?.remove();
  box.querySelector('canvas')!.classList.add('fk-down');
  return box;
}
