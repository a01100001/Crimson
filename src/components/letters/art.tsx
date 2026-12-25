'use client';
// Envelopes, wax and a hole in the ground. All of it is drawn here: no
// pictures to load, and only transforms and opacity ever move.
import { memo, useId } from 'react';
import { ICONS, NAV_ICONS } from '@/lib/content';

const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
};
/** a small, repeatable bit of chance: the same letter always gets the same envelope */
export const dice = (id: string, salt: string, n: number) => hash(id + salt) % n;

const MARKS = [
  ICONS.moon,
  ICONS.heart,
  'M5 19C4 10 10 5 19 5c0 9-5 15-14 14z M5 19L13 11',
  'M12 4l2.300 5 5.400.600-4 3.700 1.100 5.300L12 16l-4.800 2.600 1.100-5.300-4-3.700 5.400-.6z',
  'M8 8a3.500 3.500 0 1 0 0 7a3.500 3.500 0 1 0 0-7z M11.500 11.500H20 M17 11.500v3 M20 11.500v2.500',
  NAV_ICONS.fokus,
];

/** a puddle of wax, never quite round */
function blob(seed: number, r = 44): string {
  const n = 11, p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = r + (((seed >> (i * 2)) & 3) - 1.5) * 2.6;
    return [50 + Math.cos(a) * k, 50 + Math.sin(a) * k];
  });
  const at = (i: number) => p[(i + n) % n];
  let d = `M${at(0).map((x) => x.toFixed(1)).join(' ')}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((x) => x.toFixed(1)).join(' ')}`;
  }
  return `${d}Z`;
}
// Five of them, each one running on from the last; the sixth tap needs no crack.
const CRACKS = [
  'M50 7L46 15L51 23',
  'M51 23L46 30L54 37L47 47 M54 37L62 35',
  'M47 47L31 44L21 34L8 33 M31 44L27 53',
  'M47 47L50 58L63 64L68 78L80 86 M62 35L74 36L80 25L88 22',
  'M50 58L38 66L33 80L24 87 M27 53L18 61L9 62 M63 64L78 59L92 64 M38 66L46 78L45 92',
];
const SHARDS = ['0 0, 50% 0, 46% 47%, 0 34%', '50% 0, 100% 0, 100% 30%, 60% 40%, 46% 47%', '100% 30%, 100% 72%, 62% 62%, 50% 56%, 60% 40%', '100% 72%, 100% 100%, 56% 100%, 50% 56%, 62% 62%', '56% 100%, 0 100%, 20% 84%, 38% 66%, 50% 56%', '0 100%, 0 34%, 46% 47%, 50% 56%, 38% 66%, 20% 84%'];

const Wax = memo(function Wax({ id, cracks = 0, bare }: { id: string; cracks?: number; bare?: boolean }) {
  const g = useId(), d = blob(hash(id)), mark = MARKS[dice(id, 'mark', MARKS.length)];
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="lt-wax">
      <defs>
        <radialGradient id={g} cx="34%" cy="28%" r="80%"><stop offset="0" stopColor="var(--wax-hi)" /><stop offset="0.45" stopColor="var(--wax)" /><stop offset="1" stopColor="var(--wax-lo)" /></radialGradient>
      </defs>
      <path d={d} fill={`url(#${g})`} />
      <path d={d} fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.500" transform="translate(50 50) scale(0.95) translate(-50 -50)" />
      {!bare && (
        <g className="lt-wax-print">
          <circle cx="50" cy="50" r="30" fill="var(--wax-lo)" opacity="0.32" />
          <circle cx="50" cy="50.800" r="30" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.400" />
          <g transform="translate(29 29) scale(1.750)" fill="none" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round">
            <path d={mark} stroke="var(--wax-hi)" transform="translate(0.500 0.700)" opacity="0.75" />
            <path d={mark} stroke="var(--wax-lo)" />
          </g>
        </g>
      )}
      {CRACKS.slice(0, cracks).map((c, i) => <g key={i} className={i === cracks - 1 ? 'lt-new' : undefined}><path d={c} className="lt-crack-hi" transform="translate(1.1 0.9)" /><path d={c} pathLength={1} className="lt-crack" /></g>)}
    </svg>
  );
});

export function Seal({ id, cracks = 0, broken, bare }: { id: string; cracks?: number; broken?: boolean; bare?: boolean }) {
  if (!broken) return <Wax id={id} cracks={cracks} bare={bare} />;
  return <>{SHARDS.map((s, i) => <span key={i} className="lt-shard" style={{ clipPath: `polygon(${s})`, '--n': i } as React.CSSProperties}><Wax id={id} cracks={5} /></span>)}</>;
}

/** One envelope from the back. `children` is what's written on it. */
export function Envelope({ id, children, seal, state = 'shut', big, date }: { id: string; /** the day it opens by itself, stamped in the corner */ date?: string; children?: React.ReactNode; seal?: React.ReactNode; state?: 'shut' | 'open' | 'opening' | 'empty' | 'closing'; big?: boolean }) {
  return (
    <span className={`lt-env lt-p${dice(id, 'paper', 4)} lt-w${dice(id, 'wax', 3)}${big ? ' lt-big' : ''}`} data-state={state}>
      <span className="lt-in" />
      {state !== 'shut' && state !== 'open' && <span className="lt-letter" />}
      <span className="lt-front"><i /><i /></span>
      <span className="lt-flap"><i /></span>
      <span className="lt-label" dir="auto">{children}</span>
      {date && <span className="lt-date" dir="auto">{date}</span>}
      {seal && <span className="lt-seal">{seal}</span>}
    </span>
  );
}

// ---------------------------------------------------------------- the ground

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export const seasonOf = (d: string): Season => {
  const m = Number(d.slice(5, 7));
  return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
};
const TURF = 'M0 157Q85 141 170 149T340 155';
const SPOTS = [[24, 153], [52, 148], [84, 145], [118, 146], [226, 151], [258, 153], [288, 154], [318, 154]];

function Flakes({ season }: { season: Season }) {
  return (
    <g className={`gr-air gr-${season}`}>
      {Array.from({ length: 9 }, (_, i) => {
        const x = 18 + ((i * 73) % 304), y = 20 + ((i * 41) % 60);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="gr-bit" style={{ '--n': i } as React.CSSProperties}>
              {season === 'winter' ? <circle r={1.6 + (i % 3) * 0.7} fill="#fff" /> : season === 'autumn' ? <path d="M0-5C5-2 5 3 0 6C-5 3-5-2 0-5Z" fill={['#d9793a', '#c9542f', '#e0a63c'][i % 3]} /> : season === 'spring' ? <ellipse rx="3" ry="1.900" fill="#f6b8c6" /> : i < 4 ? <circle r="1.700" fill="#ffe08a" /> : null}
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** Something grows where it was buried: a shoot in the first weeks, a small tree in flower by the end. */
function Plant({ g, bloom }: { g: number; bloom?: boolean }) {
  const h = 16 + g * 66, side = Math.floor(1 + g * 5);
  return (
    <g transform="translate(170 149)">
      <g className="gr-sway">
        <path d={`M0 2C-3 ${-h * 0.35} 4 ${-h * 0.6} 0 ${-h}`} fill="none" stroke="#6d5a3c" strokeWidth={1.8 + g * 3.4} strokeLinecap="round" />
        {Array.from({ length: side }, (_, i) => {
          const y = -h * (0.38 + (0.6 * i) / Math.max(1, side)), s = i % 2 ? 1 : -1, w = 7 + g * 9 - i * 0.6;
          return (
            <g key={i} transform={`translate(${s * 0.8} ${y})`}>
              {g > 0.4 && <path d={`M0 0Q${s * w * 0.6} -3 ${s * w * 1.1} -${w * 0.7}`} fill="none" stroke="#6d5a3c" strokeWidth="1.800" strokeLinecap="round" />}
              <path d={`M0 0C${s * w * 0.3} ${-w * 0.9} ${s * w} ${-w * 0.8} ${s * w * 1.3} ${-w * 0.3}C${s * w} ${w * 0.25} ${s * w * 0.4} ${w * 0.3} 0 0Z`} fill={i % 2 ? '#6fa56b' : '#82b877'} transform={g > 0.4 ? `translate(${s * w * 0.8} ${-w * 0.5})` : undefined} />
            </g>
          );
        })}
        <path d={`M0 ${-h}C-5 ${-h - 5}-4 ${-h - 11} 0 ${-h - 14}C4 ${-h - 11} 5 ${-h - 5} 0 ${-h}Z`} fill="#8cc480" />
        {bloom && [[-15, -0.62], [15, -0.72], [-9, -0.94], [10, -1.02], [0, -1.2], [-19, -0.84], [20, -0.92]].map(([x, k], i) => (
          <g key={i} transform={`translate(${x} ${h * k})`}>
            <g className="gr-flower" style={{ '--n': i } as React.CSSProperties}>
              {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-4" rx="2.800" ry="4" fill="#f7b5c6" transform={`rotate(${a})`} />)}
              <circle r="2" fill="#ffd76b" />
            </g>
          </g>
        ))}
      </g>
    </g>
  );
}

function Can({ notes }: { notes: number }) {
  return (
    <g className="gr-can">
      <g className="gr-notes">
        {notes > 0 && <g className="gr-note gr-n1"><rect x="-24" y="-9" width="42" height="8" rx="4" fill="#fdf3dc" /><rect x="-6" y="-9" width="4" height="8" fill="#cf4b55" /></g>}
        {notes > 1 && <g className="gr-note gr-n2"><rect x="-26" y="1" width="42" height="8" rx="4" fill="#f7e6c4" /><rect x="-9" y="1" width="4" height="8" fill="#4f86a8" /></g>}
      </g>
      <rect x="-34" y="-14" width="62" height="28" rx="6" fill="#bfe0e6" opacity="0.38" />
      <path d="M-28-10H20" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" opacity="0.6" />
      <path d="M-34-15h-6a14 15 0 0 0 0 30h6z" fill="#c9973f" /><path d="M-38-11a10 10 0 0 0-8 7" stroke="#f3d48d" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="-36" y="-16" width="6" height="32" rx="2" fill="#a87829" />
      <g className="gr-lid"><rect x="24" y="-16" width="7" height="32" rx="2" fill="#a87829" /><path d="M31-15h6a14 15 0 0 1 0 30h-6z" fill="#c9973f" /><path d="M36-14v28M41-12v24" stroke="#a87829" strokeWidth="1.500" /></g>
    </g>
  );
}

export type GroundPhase = 'open' | 'shut' | 'ready' | 'closing' | 'rising' | 'up';
/**
 * The whole year in one picture: the light travels along the arch from the day
 * it was closed to the day it opens, the season follows the calendar, and the
 * plant grows on top of it.
 */
export function Ground({ phase, g, day, notes, knock = 0 }: { phase: GroundPhase; g: number; day: string; notes: number; knock?: number }) {
  const id = useId(), season = seasonOf(day), a = Math.PI * (1 - Math.min(1, Math.max(0, g)));
  const sun = [170 + Math.cos(a) * 142, 122 - Math.sin(a) * 96];
  const turf = season === 'winter' ? 'var(--gr-snow)' : season === 'autumn' ? '#b98a4a' : '#7bae67';
  const up = phase === 'rising' || phase === 'up', deep = phase === 'shut' || phase === 'ready' || up;
  return (
    <svg viewBox="0 0 340 262" className={`gr gr-is-${phase}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--gr-sky1)" /><stop offset="1" stopColor="var(--gr-sky2)" /></linearGradient>
        <linearGradient id={`${id}e`} gradientUnits="userSpaceOnUse" x1="0" y1="144" x2="0" y2="262"><stop offset="0" stopColor="var(--gr-soil1)" /><stop offset="1" stopColor="var(--gr-soil2)" /></linearGradient>
        <radialGradient id={`${id}l`}><stop offset="0" stopColor="#ffe9a8" stopOpacity="0.95" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}b`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffeeb5" stopOpacity="0.9" /><stop offset="1" stopColor="#ffeeb5" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="340" height="262" fill={`url(#${id}s)`} />
      <g className="gr-stars">{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={(i * 97) % 336} cy={8 + ((i * 53) % 88)} r={0.7 + (i % 3) * 0.4} fill="#fff" className="gr-star" style={{ '--n': i % 5 } as React.CSSProperties} />)}</g>
      {phase !== 'open' && phase !== 'closing' && (
        <g className="gr-year">
          {Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (1 - i / 12); return <circle key={i} cx={170 + Math.cos(t) * 142} cy={122 - Math.sin(t) * 96} r={i % 12 ? 1.8 : 3} fill="var(--gr-tick)" opacity={i / 12 <= g + 0.001 ? 0.95 : 0.35} />; })}
          <g transform={`translate(${sun[0].toFixed(1)} ${sun[1].toFixed(1)})`}><circle r="26" fill={`url(#${id}l)`} className="gr-halo" /><circle r="9" fill="var(--gr-light)" /></g>
        </g>
      )}
      <Flakes season={season} />
      <path d="M0 262V157Q85 141 170 149T340 155V262Z" fill={`url(#${id}e)`} />
      <g opacity="0.5">{[[30, 190, 6], [66, 232, 8], [112, 184, 4], [246, 186, 5], [292, 226, 9], [316, 186, 4], [222, 244, 5], [140, 246, 4]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.7} fill="var(--gr-stone)" />)}</g>
      <g transform="translate(286 200)" className="gr-mole"><ellipse rx="19" ry="14" fill="var(--gr-hole)" /><g className="gr-peek"><ellipse cy="3" rx="11" ry="10" fill="#5b4a48" /><ellipse cy="6" rx="4" ry="3" fill="#f0a6a0" /><circle cx="-4.500" cy="0" r="1.300" fill="#fff" /><circle cx="4.500" cy="0" r="1.300" fill="#fff" /></g></g>
      <path d={TURF} fill="none" stroke={turf} strokeWidth={season === 'winter' ? 9 : 6} strokeLinecap="round" />
      {season === 'spring' && SPOTS.map(([x, y], i) => <g key={x} transform={`translate(${x} ${y - 3})`}><path d="M0 0v-7" stroke="#5f9a55" strokeWidth="1.500" /><circle cy="-9" r="3" fill={['#f7b5c6', '#ffd76b', '#b9a7f5'][i % 3]} /></g>)}
      {season === 'summer' && SPOTS.map(([x, y]) => <path key={x} d={`M${x - 4} ${y}q1-8 3-10M${x} ${y}v-11M${x + 4} ${y}q-1-7-3-9`} stroke="#5f9a55" strokeWidth="1.600" fill="none" strokeLinecap="round" />)}
      {season === 'autumn' && SPOTS.map(([x, y], i) => <path key={x} d={`M${x} ${y - 7}q6 3 0 8q-6-5 0-8`} fill={['#d9793a', '#c9542f', '#e0a63c'][i % 3]} transform={`rotate(${i * 50} ${x} ${y - 3})`} />)}

      {!deep && <g className="gr-hole"><ellipse cx="170" cy="157" rx="62" ry="5" fill="var(--gr-hole)" /><path d="M108 153C98 196 104 236 172 236S246 196 232 154Z" fill="var(--gr-hole)" /></g>}
      {deep && <ellipse cx="170" cy="207" rx="62" ry="27" fill="var(--gr-hole)" fillOpacity="0.75" className="gr-chamber" />}
      {(phase === 'ready' || up) && <circle cx="170" cy="204" r="70" fill={`url(#${id}l)`} className="gr-glow" />}
      {up && <path d="M146 92L92-10H256L200 92Z" fill={`url(#${id}b)`} className="gr-beam" />}
      <g transform={deep ? 'translate(172 206)' : 'translate(172 122)'}>
        <g className="gr-move"><g key={knock} className={knock ? 'gr-knock' : undefined}><Can notes={notes} /></g></g>
      </g>
      {phase === 'closing' && <g className="gr-fill"><path d="M98 148C84 196 96 242 172 242S260 196 246 152Q208 152 170 149T98 148Z" fill={`url(#${id}e)`} /><path d={TURF} fill="none" stroke={turf} strokeWidth={season === 'winter' ? 9 : 6} strokeLinecap="round" /></g>}
      {phase === 'open' && <g transform="translate(262 146)"><g transform="rotate(14)"><rect x="-2" y="-62" width="4" height="48" rx="2" fill="#a87b4c" /><path d="M-8-66h16v5h-16z" fill="#7a5632" /><path d="M-9-16h18v12q0 12-9 18q-9-6-9-18z" fill="#aab4bd" /></g></g>}
      {deep && <Plant g={g} bloom={phase === 'ready' || up} />}
      {phase === 'closing' && <g className="gr-sprout"><Plant g={0} /></g>}
    </svg>
  );
}
