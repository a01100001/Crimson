'use client';
import { diffDays } from '@/lib/dates';
import type { Prediction } from '@/lib/cycle';
import type { Theme } from '@/lib/themes';

const R = 96;
const CIRC = 2 * Math.PI * R;

/** The cycle ring from the design: period, fertile window, PMS, ovulation dot, today marker. */
export function Ring({ pred, theme, big, sub, label: labelText }: { pred: Prediction; theme: Theme; big: string; sub: string; label: string }) {
  const len = Math.max(15, Math.round(pred.avgCycle));
  const per = CIRC / len;
  const toDay = (d?: string) => (d && pred.lastStart ? diffDays(pred.lastStart, d) + 1 : undefined);
  const arc = (a?: number, b?: number) => {
    if (a === undefined || b === undefined) return null;
    const s = Math.max(1, a);
    const e = Math.min(len, b);
    if (e < s) return null;
    const trim = theme.cap === 'round' ? theme.ringW : 3;
    const l = Math.max(1, (e - s + 1) * per - trim);
    return { dash: `${l.toFixed(1)} ${CIRC.toFixed(1)}`, off: (-((s - 1) * per + trim / 2)).toFixed(1) };
  };
  const pos = (day: number) => {
    const ang = ((day - 0.5) / len) * 2 * Math.PI - Math.PI / 2;
    return { x: 120 + R * Math.cos(ang), y: 120 + R * Math.sin(ang) };
  };
  const has = pred.hasData && pred.lastStart;
  const period = has ? arc(1, pred.periodLength) : null;
  const fertile = has ? arc(toDay(pred.fertile?.start), toDay(pred.fertile?.end)) : null;
  const pms = has ? arc(toDay(pred.pms?.start), toDay(pred.pms?.end)) : null;
  const ovu = has ? toDay(pred.ovulation) : undefined;
  const cd = pred.cycleDay ? Math.min(pred.cycleDay, len) : undefined;
  const label = labelText;

  return (
    <div className="ring-wrap">
      <svg width="240" height="240" viewBox="0 0 240 240" role="img" aria-label={label} style={{ position: 'absolute', inset: 0 }}>
        <g transform="rotate(-90 120 120)" fill="none">
          <circle cx="120" cy="120" r={R} stroke={theme.track} strokeWidth={theme.ringW} strokeDasharray={theme.trackDash === 'none' ? undefined : theme.trackDash} strokeLinecap="round" />
          {period && <circle cx="120" cy="120" r={R} stroke={theme.period} strokeWidth={theme.ringW} strokeLinecap={theme.cap} strokeDasharray={period.dash} strokeDashoffset={period.off} />}
          {fertile && <circle cx="120" cy="120" r={R} stroke={theme.fertile} strokeWidth={theme.ringW} strokeLinecap={theme.cap} strokeDasharray={fertile.dash} strokeDashoffset={fertile.off} />}
          {pms && <circle cx="120" cy="120" r={R} stroke={theme.pms} strokeWidth={theme.ringW} strokeLinecap={theme.cap} strokeDasharray={pms.dash} strokeDashoffset={pms.off} />}
        </g>
        {ovu !== undefined && ovu >= 1 && ovu <= len && <circle cx={pos(ovu).x} cy={pos(ovu).y} r={Math.max(5, theme.ringW / 2 + 1)} fill={theme.ovul} />}
        {cd !== undefined && <circle cx={pos(cd).x} cy={pos(cd).y} r={theme.ringW / 2 + 5} fill={theme.screen} stroke={theme.text} strokeWidth="3" />}
      </svg>
      <div className="ring-center">
        <span className="ring-big">{big}</span>
        <span className="ring-sub">{sub}</span>
      </div>
    </div>
  );
}

export function Legend({ theme, s }: { theme: Theme; s: { period: string; fertile: string; ovulation: string; pms: string } }) {
  return (
    <div className="legend" aria-hidden="true">
      <span><span className="dot" style={{ background: theme.period, width: 10, height: 10 }} />{s.period}</span>
      <span><span className="dot" style={{ background: theme.fertile, width: 10, height: 10 }} />{s.fertile}</span>
      <span><span className="dot" style={{ background: theme.ovul, width: 10, height: 10 }} />{s.ovulation}</span>
      <span><span className="dot" style={{ background: theme.pms, width: 10, height: 10 }} />{s.pms}</span>
    </div>
  );
}
