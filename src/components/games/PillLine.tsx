'use client';
// The pill comes first. From pill time until it's logged, one line stays on
// top of whatever is being played. It doesn't stop the game; it takes her there.
import { useEffect, useState } from 'react';
import { AR, EN } from '@/games/cards/words';
import { packDay } from '@/lib/pill';
import { useApp } from '../AppContext';
import { useDoses } from '../Pill';

export function PillLine({ leave, children }: { leave?: () => void; children: (line: React.ReactNode, due: boolean) => React.ReactNode }) {
  const { meta, prefs, today, lang, go } = useApp(), w = lang === 'ar' ? AR : EN, logged = useDoses().some((d) => d.date === today);
  const [minute, setMinute] = useState(() => new Date().toTimeString().slice(0, 5));
  useEffect(() => { const id = setInterval(() => setMinute(new Date().toTimeString().slice(0, 5)), 20_000); return () => clearInterval(id); }, []);
  const pill = meta.role === 'tracker' && prefs.pill?.enabled ? prefs.pill : undefined, due = !!pill && !logged && packDay(pill, today).pillDue && minute >= pill.time;
  return children(due && <div className="games-pill" role="status"><span>{leave ? w.pillNow : w.pillNowAll}</span><button type="button" onClick={() => { leave?.(); go('today'); }}>{w.pillGo}</button></div>, due);
}
