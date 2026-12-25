import { sleeve, type Disc } from '@/lib/vinyl';

/** A record cover: the one from the file, or one drawn for this song alone. */
export function Sleeve({ disc }: { disc: Pick<Disc, 'id' | 'cover'> }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (disc.cover) return <img className="rc-art" src={disc.cover} alt="" />;
  const { colors: [a, b, c], drawing, turn } = sleeve(disc.id);
  const k = (turn % 5) - 2;
  return (
    <svg className="rc-art" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill={a} />
      {drawing === 0 && <>{[46, 36, 26, 16].map((r, i) => <circle key={r} cx={50 + k * 5} cy="96" r={r * 1.7} fill={[b, a, c, b][i]} />)}</>}
      {drawing === 1 && <g transform={`rotate(${turn} 50 50)`}>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M50 50 L42 -30 L58 -30Z" fill={i % 2 ? b : c} transform={`rotate(${i * 30} 50 50)`} />)}<circle cx="50" cy="50" r="17" fill={a} /></g>}
      {drawing === 2 && <>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-10 ${28 + i * 17} q 15 ${-14 - k * 2} 30 0 t 30 0 t 30 0 t 30 0 V120 H-10Z`} fill={[b, c, a, b, c][i]} />)}</>}
      {drawing === 3 && <><circle cx={62 + k * 4} cy="36" r="24" fill={b} /><circle cx={71 + k * 4} cy="30" r="21" fill={a} /><path d="M0 100 L28 58 L48 84 L66 64 L100 100Z" fill={c} /></>}
      {drawing === 4 && <>{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={14 + (i % 4) * 24} cy={14 + Math.floor(i / 4) * 24} r={4 + ((i * 7 + turn) % 8)} fill={(i + turn) % 3 ? b : c} />)}</>}
      {drawing === 5 && <><path d="M-5 70 L20 30 L45 70 L70 30 L105 78 V105 H-5Z" fill={c} /><path d="M-5 88 L20 50 L45 88 L70 50 L105 96 V105 H-5Z" fill={b} /></>}
    </svg>
  );
}
