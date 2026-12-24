'use client';
import { fmt } from '@/i18n';
import { FOKUS_PREFS, type FokusPrefs } from '@/lib/types';
import { aiPossible } from '@/lib/fokusAi';
import { useApp } from '../AppContext';

/** Her switches for him. */
export function FokusSettings() {
  const { s, prefs, savePrefs, meta } = useApp();
  const p: FokusPrefs = { ...FOKUS_PREFS, ...prefs.fokus };
  const set = (x: Partial<FokusPrefs>) => void savePrefs({ fokus: { ...p, ...x } });
  const cloud = meta.mode === 'cloud';
  const row = (k: 'hello' | 'pillVoice' | 'shareHot' | 'ai', title: string, sub?: string) => (
    <label className="toggle">
      <span className="stack" style={{ gap: 2 }}>
        <span>{title}</span>
        {sub && <span className="small">{sub}</span>}
      </span>
      <input type="checkbox" checked={p[k]} onChange={(e) => set({ [k]: e.target.checked })} />
    </label>
  );
  return (
    <div className="stack">
      <span className="small">{s.fokus.setPeek}</span>
      <div className="wrap" role="group" aria-label={s.fokus.setPeek}>
        {(['off', 'calm', 'chatty'] as const).map((k) => (
          <button key={k} type="button" className="chip" aria-pressed={p.peek === k} onClick={() => set({ peek: k })}>
            {s.fokus.peek[k]}
          </button>
        ))}
      </div>
      {cloud && row('hello', s.fokus.setHello, s.fokus.setHelloSub)}
      {cloud && prefs.pill?.enabled && row('pillVoice', s.fokus.setPillVoice, s.fokus.setPillVoiceSub)}
      {row('shareHot', fmt(s.fokus.setShareHot, { him: prefs.hisName || 'Ata' }))}
      {cloud && aiPossible() && row('ai', s.fokus.setAi, s.fokus.setAiSub)}
    </div>
  );
}
