import type { Sky } from '../engine';
const CLOUD = 'M7 17Q2 17 3 12.500Q4 9 8 9.500Q9 5 13.500 5.500Q18 6 18 10Q22 10 21.500 14Q21 17 17.500 17Z';
/** what it's like outside, small enough for a corner */
export function SkyMark({ sky }: { sky: Sky }) {
  return (
    <svg viewBox="0 0 24 24" className="kg-skymark" aria-hidden="true">
      {sky === 'sun' ? <><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" /><circle cx="12" cy="12" r="5" fill="#ffd24a" /></>
        : sky === 'cold' ? <><path d="M10 14V4.500a2.500 2.500 0 0 1 5 0V14a5 5 0 1 1-5 0Z" fill="#fffdf4" /><circle cx="12.500" cy="18" r="2.200" fill="#5fa8e8" /></>
        : <><path d={CLOUD} fill={sky === 'storm' ? '#8d86a8' : '#fffdf4'} transform="translate(0 -3)" />{sky === 'rain' && <path d="M7 17l-1.500 4M12 17l-1.500 4M17 17l-1.500 4" stroke="#2f6fd0" />}{sky === 'snow' && <path d="M6 18.500h.1M11.500 20.500h.1M17 18.500h.1" strokeWidth="3.600" stroke="#5fa8e8" />}{sky === 'storm' && <path d="M13 13l-4 5h3.500l-1.500 5l5-6.500h-3.500l1.500-3.500Z" fill="#ffd24a" strokeWidth="1.600" />}</>}
    </svg>
  );
}
