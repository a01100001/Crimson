'use client';
import { useState } from 'react';
import { errorText, fmt, LANGS, type Lang, type Strings } from '@/i18n';
import { addDays, isValidDate, todayLocal } from '@/lib/dates';
import { createCouple, joinCouple, rejoinExisting, sendLoginCode, setupLocal, verifyLoginCode, type Meta } from '@/lib/session';
import { cloudConfigured, coupleInfo } from '@/lib/supabase';
import type { Sees } from '@/lib/sharing';
import type { Role, ThemeId } from '@/lib/types';
import { SeesPicker } from './SeesPicker';
import { ThemeCards } from './ThemeSwitcher';
import { defaultPill, SCHEDULES, type PillConfig, type PillType } from '@/lib/pill';

export interface Initial {
  lastStart?: string;
  cycle: number;
  period: number;
  pill?: PillConfig;
  /** what he gets to see */
  sees?: Sees;
}

type Step = 'welcome' | 'who' | 'mode' | 'email' | 'code' | 'couple' | 'create' | 'invite' | 'join' | 'existing' | 'local' | 'cycle' | 'sees';

function PassFields({ s, confirm, onSubmit, busy, label }: { s: Strings; confirm: boolean; busy: boolean; label: string; onSubmit: (p: string) => void }) {
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState<string>();
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (p1.normalize('NFKC').length < 8) return setErr(s.errors['err.passShort']);
        if (confirm && p1 !== p2) return setErr(s.onboarding.passMismatch);
        setErr(undefined);
        onSubmit(p1);
      }}
    >
      <label className="field">
        <span className="small">{s.onboarding.pass}</span>
        <input className="input" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} />
      </label>
      {confirm && (
        <label className="field">
          <span className="small">{s.onboarding.pass2}</span>
          <input className="input" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} />
        </label>
      )}
      {err && <span className="error">{err}</span>}
      <button type="submit" className="btn" disabled={busy}>
        {busy ? s.onboarding.working : label}
      </button>
    </form>
  );
}

export function Onboarding({
  s,
  lang,
  setLang,
  theme,
  setTheme,
  onDone,
}: {
  s: Strings;
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  onDone: (meta: Meta, initial?: Initial) => void;
}) {
  const o = s.onboarding;
  const [step, setStep] = useState<Step>('welcome');
  const [role, setRole] = useState<Role>('tracker');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [invite, setInvite] = useState('');
  const [inviteShown, setInviteShown] = useState('');
  const [meta, setMeta] = useState<Meta>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const [lastStart, setLastStart] = useState(addDays(todayLocal(), -14));
  const [cycle, setCycle] = useState(28);
  const [period, setPeriod] = useState(5);
  const [pill, setPill] = useState<PillConfig>({ ...defaultPill(todayLocal()), enabled: false });

  const [first, setFirst] = useState<Initial>();
  // With one phone there's nobody to show it to.
  const onward = (m: Meta, i: Initial) => {
    if (m.mode !== 'cloud') return onDone(m, i);
    setFirst(i);
    setStep('sees');
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr(undefined);
    try {
      await fn();
    } catch (e) {
      setErr(errorText(s, e));
    } finally {
      setBusy(false);
    }
  };
  const finish = (m: Meta) => {
    if (m.role === 'tracker') {
      setMeta(m);
      setStep('cycle');
    } else onDone(m);
  };

  return (
    <main className="center-screen">
      {step === 'welcome' && (
        <>
          <h1>{o.welcome}</h1>
          <p className="sub">{o.welcomeSub}</p>
          <span className="label">{o.language}</span>
          <div className="wrap" role="group" aria-label={o.language}>
            {(Object.keys(LANGS) as Lang[]).map((l) => (
              <button key={l} type="button" className="chip" aria-pressed={lang === l} onClick={() => setLang(l)}>
                {LANGS[l].meta.langName}
              </button>
            ))}
          </div>
          <span className="label">{o.pickTheme}</span>
          <ThemeCards value={theme} onPick={setTheme} s={s} />
          <button type="button" className="btn" onClick={() => setStep('who')}>
            {o.start}
          </button>
        </>
      )}

      {step === 'who' && (
        <>
          <h1>{o.whoTitle}</h1>
          <button type="button" className="btn" onClick={() => (setRole('tracker'), setStep(cloudConfigured ? 'mode' : 'local'))}>
            {o.tracker}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => (setRole('partner'), setStep(cloudConfigured ? 'mode' : 'local'))}>
            {o.partner}
          </button>
          {!cloudConfigured && <p className="sub">{o.cloudMissing}</p>}
        </>
      )}

      {step === 'mode' && (
        <>
          <h1>{o.modeTitle}</h1>
          <button type="button" className="btn" onClick={() => setStep('email')}>
            {o.modeCloud}
          </button>
          <p className="sub">{o.modeCloudSub}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setStep('local')}>
            {o.modeLocal}
          </button>
          <p className="sub">{o.modeLocalSub}</p>
        </>
      )}

      {step === 'email' && (
        <form className="stack" onSubmit={(e) => (e.preventDefault(), run(async () => (await sendLoginCode(email), setStep('code'))))}>
          <h1>{o.emailTitle}</h1>
          <label className="field">
            <span className="small">{o.email}</span>
            <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button type="submit" className="btn" disabled={busy}>
            {o.sendCode}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await verifyLoginCode(email, code);
              const info = await coupleInfo();
              setStep(info ? 'existing' : 'couple');
            });
          }}
        >
          <h1>{o.codeTitle}</h1>
          <p className="sub">{fmt(o.codeSentTo, { email })}</p>
          <label className="field">
            <span className="small">{o.code}</span>
            <input className="input" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} />
          </label>
          <button type="submit" className="btn" disabled={busy || code.length < 6}>
            {o.verify}
          </button>
        </form>
      )}

      {step === 'couple' && (
        <>
          <h1>{o.coupleTitle}</h1>
          <button type="button" className="btn" onClick={() => setStep('create')}>
            {o.createCouple}
          </button>
          <p className="sub">{o.createSub}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setStep('join')}>
            {o.joinCouple}
          </button>
          <p className="sub">{o.joinSub}</p>
        </>
      )}

      {step === 'create' && (
        <>
          <h1>{o.passTitle}</h1>
          <p className="sub">{o.passSub}</p>
          <PassFields
            s={s}
            confirm
            busy={busy}
            label={s.common.next}
            onSubmit={(p) =>
              run(async () => {
                const r = await createCouple(role, p, email);
                setMeta(r.meta);
                setInviteShown(r.inviteCode);
                setStep('invite');
              })
            }
          />
        </>
      )}

      {step === 'invite' && meta && (
        <>
          <h1>{o.inviteTitle}</h1>
          <div className="big-code" aria-live="polite">
            {inviteShown}
          </div>
          <p className="sub">{o.inviteSub}</p>
          <button type="button" className="btn" onClick={() => finish(meta)}>
            {s.common.next}
          </button>
        </>
      )}

      {step === 'join' && (
        <>
          <h1>{o.passJoinTitle}</h1>
          <p className="sub">{o.passJoinSub}</p>
          <label className="field">
            <span className="small">{o.inviteCode}</span>
            <input className="input" autoCapitalize="characters" value={invite} onChange={(e) => setInvite(e.target.value.toUpperCase().slice(0, 12))} />
          </label>
          <PassFields s={s} confirm={false} busy={busy} label={o.verify} onSubmit={(p) => run(async () => finish(await joinCouple(invite, role, p, email)))} />
        </>
      )}

      {step === 'existing' && (
        <>
          <h1>{o.existingTitle}</h1>
          <p className="sub">{o.existingSub}</p>
          <PassFields s={s} confirm={false} busy={busy} label={o.verify} onSubmit={(p) => run(async () => onDone(await rejoinExisting(p, email)))} />
        </>
      )}

      {step === 'local' && (
        <>
          <h1>{o.passTitle}</h1>
          <p className="sub">{o.passSub}</p>
          <PassFields s={s} confirm busy={busy} label={s.common.next} onSubmit={(p) => run(async () => finish(await setupLocal(role, p)))} />
        </>
      )}

      {step === 'cycle' && meta && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            onward(meta, {
              lastStart: isValidDate(lastStart) ? lastStart : undefined,
              cycle: Math.min(60, Math.max(18, cycle || 28)),
              period: Math.min(12, Math.max(2, period || 5)),
              pill: pill.enabled && isValidDate(pill.packStart) ? pill : undefined,
            });
          }}
        >
          <h1>{o.cycleTitle}</h1>
          <p className="sub">{o.cycleSub}</p>
          <label className="field">
            <span className="small">{o.lastStart}</span>
            <input className="input" type="date" max={todayLocal()} value={lastStart} onChange={(e) => setLastStart(e.target.value)} />
          </label>
          <label className="field">
            <span className="small">{o.cycleLen}</span>
            <input className="input" type="number" min={18} max={60} value={cycle} onChange={(e) => setCycle(Number(e.target.value))} />
          </label>
          <label className="field">
            <span className="small">{o.periodLen}</span>
            <input className="input" type="number" min={2} max={12} value={period} onChange={(e) => setPeriod(Number(e.target.value))} />
          </label>
          <label className="toggle">
            <span style={{ fontWeight: 700 }}>{s.pill.sOn}</span>
            <input type="checkbox" checked={pill.enabled} onChange={(e) => setPill({ ...pill, enabled: e.target.checked })} />
          </label>
          {pill.enabled && (
            <>
              <label className="field">
                <span className="small">{s.pill.sType}</span>
                <select className="input" value={pill.type} onChange={(e) => setPill({ ...pill, type: e.target.value as PillType })}>
                  {(Object.keys(SCHEDULES) as PillType[]).map((t) => (
                    <option key={t} value={t}>
                      {s.pill.types[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="small">{s.pill.sStart}</span>
                <input className="input" type="date" max={todayLocal()} value={pill.packStart} onChange={(e) => setPill({ ...pill, packStart: e.target.value })} />
              </label>
              <label className="field">
                <span className="small">{s.pill.sTime}</span>
                <input className="input" type="time" value={pill.time} onChange={(e) => setPill({ ...pill, time: e.target.value })} />
              </label>
            </>
          )}
          <button type="submit" className="btn">
            {o.finish}
          </button>
          <button type="button" className="link-btn" onClick={() => onward(meta, { cycle: 28, period: 5, pill: pill.enabled ? pill : undefined })}>
            {o.dontKnow}
          </button>
        </form>
      )}

      {step === 'sees' && meta && first && (
        <>
          <h1>{s.sees.title}</h1>
          <p className="sub">{s.sees.sub}</p>
          <SeesPicker s={s} busy={busy} onPick={(sees) => { setBusy(true); onDone(meta, { ...first, sees }); }} />
        </>
      )}

      {err && (
        <span className="error" role="alert">
          {err}
        </span>
      )}
      {step !== 'welcome' && step !== 'invite' && step !== 'cycle' && step !== 'sees' && (
        <button type="button" className="link-btn" onClick={() => (setErr(undefined), setStep('welcome'))}>
          {s.common.back}
        </button>
      )}
    </main>
  );
}
