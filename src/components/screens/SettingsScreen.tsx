'use client';
import { useEffect, useState } from 'react';
import { play, setSound, soundOn } from '@/lib/sound';
import { newsOn, setNews } from '@/lib/newsClient';
import { errorText, fmt, LANGS, type Lang } from '@/i18n';
import { buildShareEvents, getCalShare, publishEvents, setCalShare, type CalShare } from '@/lib/calendarShare';
import { DISGUISES, isDisguise, type DisguiseId } from '@/lib/content';
import { bioAvailable, enrollBio, getLock, makePin, setLock, type LockConfig } from '@/lib/lock';
import { BUILD } from '@/lib/fresh';
import { currentPushState, disablePush, enablePush, needsInstallForPush, pushReady, testPush, type PushTest } from '@/lib/push';
import { newInviteCode, resetThisDevice } from '@/lib/session';
import { coupleInfo, sb, supabaseUrl, type CoupleInfo } from '@/lib/supabase';
import { useApp } from '../AppContext';
import { LogKeep } from '../LogKeep';
import { defaultPill, isValidTime, SCHEDULES, type PillConfig, type PillType } from '@/lib/pill';
import { syncPillReminders } from '@/lib/pillSync';
import { isValidDate } from '@/lib/dates';
import { TopBar } from '../Chrome';
import { FokusSettings } from '../fokus/FokusSettings';
import { isOutside } from '../fokus/outside';
import { SeesSettings } from '../SeesPicker';
import { ThemeCards } from '../ThemeSwitcher';

const VERSION = '1.0.0';

type RemKind = 'period_soon' | 'pms_soon' | 'daily';
interface RemRow {
  id?: string;
  kind: RemKind;
  label: string;
  local_time: string;
  tz: string;
  offset_days: number;
  enabled: boolean;
}

function readDisguise(): DisguiseId {
  const m = document.cookie.match(/(?:^|; )dg=([^;]+)/);
  return m && isDisguise(m[1]) ? m[1] : 'none';
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="stack" aria-label={title}>
      <span className="label">{title}</span>
      {children}
    </section>
  );
}

function Notifications() {
  const { s } = useApp();
  const [state, setState] = useState<string>('…');
  const [err, setErr] = useState<string>();
  const [test, setTest] = useState<PushTest | 'busy'>();
  useEffect(() => {
    void currentPushState().then(setState);
  }, []);
  if (!pushReady()) return <p className="sub">{s.settings.notifNeedsCloud}</p>;
  if (state === 'unsupported') return <p className="sub">{needsInstallForPush() ? s.settings.notifIos : s.settings.notifUnsupported}</p>;
  return (
    <div className="stack">
      {needsInstallForPush() && <p className="sub">{s.settings.notifIos}</p>}
      {state === 'denied' && <p className="sub">{s.settings.notifDenied}</p>}
      {state === 'on' ? (
        <div className="toggle">
          <span>{s.settings.notifOn}</span>
          <button type="button" className="btn btn-ghost btn-small" onClick={async () => { setTest(undefined); setState((await disablePush(), 'off')); }}>
            {s.common.off}
          </button>
        </div>
      ) : (
        state !== 'denied' && (
          <button
            type="button"
            className="btn"
            onClick={async () => {
              setErr(undefined);
              try {
                await enablePush();
                setState('on');
              } catch (e) {
                setErr(errorText(s, e));
              }
            }}
          >
            {s.settings.notifOff}
          </button>
        )
      )}
      {state === 'on' && (
        <>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={test === 'busy'}
            onClick={async () => {
              setErr(undefined);
              setTest('busy');
              try {
                setTest(await testPush({ title: document.title, body: s.push.test }));
              } catch (e) {
                setTest(undefined);
                setErr(errorText(s, e));
              }
            }}
          >
            {s.settings.notifTry}
          </button>
          <span className="sub" role="status">{test && s.settings.notifTried[test]}</span>
        </>
      )}
      <span className="small">{s.settings.notifTest}</span>
      {err && <span className="error">{err}</span>}
    </div>
  );
}

function Reminders() {
  const { s, meta, toast } = useApp();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
  const kinds: RemKind[] = meta.role === 'tracker' ? ['period_soon', 'pms_soon', 'daily'] : ['period_soon', 'pms_soon'];
  const blank = (kind: RemKind): RemRow => ({ kind, label: s.settings.remLabelDefault, local_time: '09:00', tz, offset_days: kind === 'daily' ? 0 : 2, enabled: false });
  const [rows, setRows] = useState<RemRow[]>(kinds.map(blank));
  const [err, setErr] = useState<string>();

  useEffect(() => {
    void sb()
      .from('reminders')
      .select('id, kind, label, local_time, tz, offset_days, enabled')
      .then(({ data }) => {
        if (!data) return;
        setRows(kinds.map((k) => {
          const r = (data as RemRow[]).find((x) => x.kind === k);
          return r ? { ...r, local_time: r.local_time.slice(0, 5) } : blank(k);
        }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label = { period_soon: meta.role === 'tracker' ? s.settings.remPeriod : s.partnerWords.remPeriod, pms_soon: meta.role === 'tracker' ? s.settings.remPms : s.partnerWords.remPms, daily: s.settings.remDaily };
  const update = (i: number, p: Partial<RemRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));

  return (
    <div className="stack">
      {rows.map((r, i) => (
        <div key={r.kind} className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <label className="toggle">
            <span style={{ fontWeight: 700 }}>{label[r.kind]}</span>
            <input type="checkbox" checked={r.enabled} onChange={(e) => update(i, { enabled: e.target.checked })} />
          </label>
          {r.enabled && (
            <div className="stack">
              <div className="row">
                <label className="field" style={{ flex: 1 }}>
                  <span className="small">{s.settings.remTime}</span>
                  <input type="time" className="input" value={r.local_time} onChange={(e) => update(i, { local_time: e.target.value })} />
                </label>
                {r.kind !== 'daily' && (
                  <label className="field" style={{ flex: 1 }}>
                    <span className="small">{s.settings.remDays}</span>
                    <input type="number" min={0} max={14} className="input" value={r.offset_days} onChange={(e) => update(i, { offset_days: Number(e.target.value) })} />
                  </label>
                )}
              </div>
              <label className="field">
                <span className="small">{s.settings.remLabel}</span>
                <input className="input" maxLength={80} value={r.label} onChange={(e) => update(i, { label: e.target.value })} />
              </label>
            </div>
          )}
        </div>
      ))}
      {meta.role === 'tracker' && !getCalShare().on && <span className="small">{s.settings.remNeedsShare}</span>}
      <button
        type="button"
        className="btn btn-ghost"
        onClick={async () => {
          setErr(undefined);
          const { error } = await sb()
            .from('reminders')
            .upsert(
              rows.map((r) => ({ ...r, tz, label: r.label.trim() || s.settings.remLabelDefault, offset_days: Math.max(0, Math.min(14, r.offset_days || 0)) })),
              { defaultToNull: false },
            );
          if (error) setErr(error.message);
          else {
            toast(s.settings.remSaved);
            const { data } = await sb().from('reminders').select('id, kind, label, local_time, tz, offset_days, enabled');
            if (data) setRows(kinds.map((k) => ((data as RemRow[]).find((x) => x.kind === k) ? { ...(data as RemRow[]).find((x) => x.kind === k)!, local_time: (data as RemRow[]).find((x) => x.kind === k)!.local_time.slice(0, 5) } : blank(k))));
          }
        }}
      >
        {s.common.save}
      </button>
      {err && <span className="error">{err}</span>}
    </div>
  );
}

function CalendarShare({ info }: { info: CoupleInfo | null }) {
  const { s, pred, meta, toast } = useApp();
  const [c, setC] = useState<CalShare>(getCalShare());
  const [token, setToken] = useState(info?.feed_token);
  const [err, setErr] = useState<string>();
  const url = token ? `${supabaseUrl}/functions/v1/calendar-feed?t=${token}` : '';
  const save = async (next: CalShare) => {
    setC(next);
    setCalShare(next);
    setErr(undefined);
    try {
      await publishEvents(meta.coupleId!, next.on ? buildShareEvents(pred, next) : []);
      toast(s.settings.calSaved);
    } catch (e) {
      setErr(errorText(s, e));
    }
  };
  return (
    <div className="stack">
      <p className="sub">{s.settings.calSub}</p>
      <label className="toggle">
        <span>{s.settings.calOn}</span>
        <input type="checkbox" checked={c.on} onChange={(e) => save({ ...c, on: e.target.checked })} />
      </label>
      {c.on && (
        <>
          <label className="field">
            <span className="small">{s.settings.calPeriodTitle}</span>
            <input className="input" maxLength={80} value={c.periodTitle} onChange={(e) => setC({ ...c, periodTitle: e.target.value })} onBlur={() => save(c)} />
          </label>
          <label className="field">
            <span className="small">{s.settings.calPmsTitle}</span>
            <input className="input" maxLength={80} value={c.pmsTitle} onChange={(e) => setC({ ...c, pmsTitle: e.target.value })} onBlur={() => save(c)} />
          </label>
          <label className="toggle">
            <span>{s.settings.calFertile}</span>
            <input type="checkbox" checked={c.fertile} onChange={(e) => save({ ...c, fertile: e.target.checked })} />
          </label>
          {c.fertile && (
            <label className="field">
              <span className="small">{s.settings.calFertileTitle}</span>
              <input className="input" maxLength={80} value={c.fertileTitle} onChange={(e) => setC({ ...c, fertileTitle: e.target.value })} onBlur={() => save(c)} />
            </label>
          )}
          {url && (
            <>
              <span className="small">{s.settings.calUrl}</span>
              <code className="code">{url}</code>
              <div className="row">
                <button type="button" className="btn btn-small" onClick={() => navigator.clipboard?.writeText(url).then(() => toast(s.common.copied))}>
                  {s.common.copy}
                </button>
                <button
                  type="button"
                  className="btn btn-small btn-ghost"
                  onClick={async () => {
                    const { data } = await sb().rpc('rotate_feed_token');
                    if (typeof data === 'string') setToken(data);
                  }}
                >
                  {s.settings.calRotate}
                </button>
              </div>
              <span className="small">{s.settings.calHow}</span>
            </>
          )}
        </>
      )}
      {err && <span className="error">{err}</span>}
    </div>
  );
}

function LockSettings() {
  const { s, toast } = useApp();
  const [cfg, setCfg] = useState<LockConfig>(getLock());
  const [bio, setBio] = useState(false);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState<string>();
  useEffect(() => {
    void bioAvailable().then(setBio);
  }, []);
  const apply = (c: LockConfig) => {
    setLock(c);
    setCfg(c);
    toast(c.kind === 'none' ? s.common.saved : s.settings.lockOn);
  };
  return (
    <div className="stack">
      <div className="wrap" role="group" aria-label={s.settings.lockTitle}>
        <button type="button" className="chip" aria-pressed={cfg.kind === 'none'} onClick={() => apply({ kind: 'none', afterMs: cfg.afterMs })}>
          {s.settings.lockNone}
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={cfg.kind === 'bio'}
          disabled={!bio}
          onClick={async () => {
            setErr(undefined);
            try {
              const credId = await enrollBio();
              apply({ ...cfg, kind: 'bio', credId });
            } catch (e) {
              setErr(errorText(s, e));
            }
          }}
        >
          {s.settings.lockBio}
        </button>
        <button type="button" className="chip" aria-pressed={cfg.kind === 'pin'} onClick={() => setCfg({ ...cfg, kind: 'pin' })}>
          {s.settings.lockPin}
        </button>
      </div>
      {!bio && <span className="small">{s.settings.lockBioMissing}</span>}
      {cfg.kind === 'pin' && !cfg.pinHash && (
        <form
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr(undefined);
            try {
              apply({ ...cfg, kind: 'pin', ...(await makePin(pin)) });
              setPin('');
            } catch (e2) {
              setErr(errorText(s, e2));
            }
          }}
        >
          <input className="input" inputMode="numeric" pattern="\d{4,8}" autoComplete="off" aria-label={s.settings.lockSetPin} placeholder={s.settings.lockSetPin} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} />
          <button type="submit" className="btn btn-small">
            {s.common.save}
          </button>
        </form>
      )}
      {err && <span className="error">{err}</span>}
    </div>
  );
}

function PillSettings() {
  const { s, prefs, savePrefs, meta, today, toast, go } = useApp();
  const [c, setC] = useState<PillConfig>(prefs.pill ?? { ...defaultPill(today), enabled: false });
  const [err, setErr] = useState<string>();
  const set = (p: Partial<PillConfig>) => setC({ ...c, ...p });
  const cloud = meta.mode === 'cloud';
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(undefined);
        if (!isValidDate(c.packStart) || !isValidTime(c.time)) return setErr(s.errors['err.generic']);
        // Changing the current pack keeps the old one, so past months stay right.
        const prev = prefs.pill;
        let packs = c.packs ?? prev?.packs ?? [];
        if (prev && (prev.packStart !== c.packStart || prev.type !== c.type) && !packs.some((p) => p.start === prev.packStart)) {
          packs = [...packs, { start: prev.packStart, type: prev.type }];
        }
        // Photos may have come in while this form was open: keep the newest list.
        const clean: PillConfig = { ...c, packs, leaflet: c.leaflet?.slice(0, 4000), photos: prefs.pill?.photos ?? c.photos };
        await savePrefs({ pill: clean });
        try {
          if (cloud && meta.userId) await syncPillReminders(meta.userId, clean, s.pill.reminderLabel);
          toast(s.pill.sSaved);
        } catch (e2) {
          setErr(errorText(s, e2));
        }
      }}
    >
      <label className="toggle">
        <span style={{ fontWeight: 700 }}>{s.pill.sOn}</span>
        <input type="checkbox" checked={c.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
      </label>
      {c.enabled && (
        <>
          <label className="field">
            <span className="small">{s.pill.sType}</span>
            <select className="input" value={c.type} onChange={(e) => set({ type: e.target.value as PillType })}>
              {(Object.keys(SCHEDULES) as PillType[]).map((t) => (
                <option key={t} value={t}>
                  {s.pill.types[t]}
                </option>
              ))}
            </select>
          </label>
          <div className="row">
            <label className="field" style={{ flex: 1 }}>
              <span className="small">{s.pill.sStart}</span>
              <input className="input" type="date" value={c.packStart} max={today} onChange={(e) => set({ packStart: e.target.value })} />
            </label>
            <label className="field" style={{ flex: 1 }}>
              <span className="small">{s.pill.sTime}</span>
              <input className="input" type="time" value={c.time} onChange={(e) => set({ time: e.target.value })} />
            </label>
          </div>
          <label className="toggle">
            <span>{s.pill.sWeekdays}</span>
            <input type="checkbox" checked={c.weekdays !== false} onChange={(e) => set({ weekdays: e.target.checked })} />
          </label>
          <label className="toggle">
            <span>{s.pillPlus.sRead}</span>
            <input type="checkbox" checked={!!c.readPhotos} onChange={(e) => set({ readPhotos: e.target.checked })} />
          </label>
          <label className="field">
            <span className="small">{s.pill.sLeaflet}</span>
            <textarea className="input" maxLength={4000} value={c.leaflet ?? ''} onChange={(e) => set({ leaflet: e.target.value })} />
            <span className="small">{s.pill.sLeafletHint}</span>
          </label>
          {cloud && (
            <>
              <label className="toggle">
                <span>{s.pill.sRemind}</span>
                <input type="checkbox" checked={c.remind !== false} onChange={(e) => set({ remind: e.target.checked })} />
              </label>
              <label className="field">
                <span className="small">{s.pill.sNudge}</span>
                <input className="input" type="number" min={0} max={720} step={15} value={c.nudgeAfter ?? 60} onChange={(e) => set({ nudgeAfter: Number(e.target.value) })} />
              </label>
              {(c.nudgeAfter ?? 60) > 0 && (
                <div className="row">
                  <label className="field" style={{ flex: 1 }}>
                    <span className="small">{s.pillPlus.sRepeat}</span>
                    <input className="input" type="number" min={0} max={240} step={15} value={c.repeatEvery ?? 30} onChange={(e) => set({ repeatEvery: Number(e.target.value) })} />
                  </label>
                  <label className="field" style={{ flex: 1 }}>
                    <span className="small">{s.pillPlus.sRepeatMax}</span>
                    <input className="input" type="number" min={0} max={8} step={1} value={c.repeatMax ?? 4} onChange={(e) => set({ repeatMax: Number(e.target.value) })} />
                  </label>
                </div>
              )}
              <label className="toggle">
                <span>{fmt(s.pill.sPartner, { name: prefs.hisName || 'Ata' })}</span>
                <input type="checkbox" checked={!!c.partnerAlert} onChange={(e) => set({ partnerAlert: e.target.checked })} />
              </label>
              {c.partnerAlert && (
                <label className="field">
                  <span className="small">{s.pill.sPartnerAfter}</span>
                  <input className="input" type="number" min={15} max={720} step={15} value={c.partnerAfter ?? 180} onChange={(e) => set({ partnerAfter: Number(e.target.value) })} />
                </label>
              )}
              <span className="small">{s.pill.sPartnerHint}</span>
              <span className="small">{s.pill.sServer}</span>
            </>
          )}
        </>
      )}
      <button type="submit" className="btn">
        {s.common.save}
      </button>
      {err && <span className="error">{err}</span>}
      {prefs.pill?.enabled && (
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-small btn-ghost" onClick={() => go('pill')}>
            {s.pill.historyLink}
          </button>
          <button type="button" className="btn btn-small btn-ghost" onClick={() => go('report')}>
            {s.pillLog.report}
          </button>
        </div>
      )}
    </form>
  );
}

function SoundToggle() {
  const { s } = useApp();
  const [on, setOn] = useState(soundOn);
  return (
    <label className="toggle">
      <span className="stack" style={{ gap: 2 }}>
        <span>{s.settings.soundOn}</span>
        <span className="small">{s.settings.soundHint}</span>
      </span>
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => {
          setSound(e.target.checked);
          setOn(e.target.checked);
          if (e.target.checked) play('pop');
        }}
      />
    </label>
  );
}

function NewsToggle() {
  const { s } = useApp();
  const [on, setOn] = useState(newsOn);
  return (
    <label className="toggle">
      <span className="stack" style={{ gap: 2 }}>
        <span>{s.settings.newsOn}</span>
        <span className="small">{s.settings.newsHint}</span>
      </span>
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => {
          setNews(e.target.checked);
          setOn(e.target.checked);
        }}
      />
    </label>
  );
}

export function SettingsScreen() {
  const app = useApp();
  const { s, theme, setTheme, lang, setLang, meta, vault, prefs, savePrefs, toast, sees } = app;
  const [info, setInfo] = useState<CoupleInfo | null>(null);
  const [invite, setInvite] = useState<string>();
  const [pending, setPending] = useState(0);
  const [dg, setDg] = useState<DisguiseId>('none');
  const [herName, setHerName] = useState(prefs.herName);
  const [hisName, setHisName] = useState(prefs.hisName);
  const cloud = meta.mode === 'cloud';

  useEffect(() => {
    setDg(readDisguise());
    void vault.pending().then(setPending);
    if (cloud) void coupleInfo().then(setInfo).catch(() => undefined);
  }, [cloud, vault]);

  return (
    <main className="screen">
      <TopBar title={s.settings.title} />

      {meta.role === 'tracker' && (
        <Section title={s.pill.title}>
          <PillSettings />
        </Section>
      )}

      {cloud && meta.role === 'tracker' && (
        <Section title={fmt(s.sees.setTitle, { him: prefs.hisName || 'Ata' })}>
          <SeesSettings />
        </Section>
      )}

      {meta.role === 'tracker' && !isOutside(vault, meta.role) && (
        <Section title={s.fokus.setTitle}>
          <FokusSettings />
        </Section>
      )}

      <Section title={s.settings.theme}>
        <ThemeCards value={theme.id} onPick={setTheme} s={s} />
      </Section>

      <Section title={s.settings.sound}>
        <SoundToggle />
      </Section>

      <Section title={s.settings.news}>
        <NewsToggle />
      </Section>

      <Section title={s.settings.language}>
        <div className="wrap" role="group" aria-label={s.settings.language}>
          {(Object.keys(LANGS) as Lang[]).map((l) => (
            <button key={l} type="button" className="chip" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l === 'ar' ? 'ar-LY' : 'en'}>
              {LANGS[l].meta.langName}
            </button>
          ))}
        </div>
      </Section>

      <Section title={s.settings.names}>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            await savePrefs({ herName: herName.trim().slice(0, 40), hisName: hisName.trim().slice(0, 40) });
            toast(s.common.saved);
          }}
        >
          <label className="field">
            <span className="small">{s.settings.herName}</span>
            <input className="input" value={herName} onChange={(e) => setHerName(e.target.value)} />
          </label>
          <label className="field">
            <span className="small">{s.settings.hisName}</span>
            <input className="input" value={hisName} onChange={(e) => setHisName(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-ghost btn-small">
            {s.common.save}
          </button>
        </form>
      </Section>

      <Section title={s.settings.lockTitle}>
        <LockSettings />
      </Section>

      <Section title={s.settings.notifTitle}>{cloud ? <Notifications /> : <p className="sub">{s.settings.notifNeedsCloud}</p>}</Section>

      {cloud && sees === 'all' && (
        <Section title={s.settings.remindersTitle}>
          <Reminders />
        </Section>
      )}

      {cloud && meta.role === 'tracker' && (
        <Section title={s.settings.calTitle}>
          <CalendarShare info={info} key={info?.feed_token ?? 'none'} />
        </Section>
      )}

      <Section title={s.settings.disguiseTitle}>
        <p className="sub">{s.settings.disguiseSub}</p>
        <div className="wrap" role="group" aria-label={s.settings.disguiseTitle}>
          {(Object.keys(DISGUISES) as DisguiseId[]).map((d) => (
            <button
              key={d}
              type="button"
              className="chip"
              aria-pressed={dg === d}
              onClick={() => {
                document.cookie = `dg=${d}; path=/; max-age=31536000; samesite=lax; secure`;
                setDg(d);
                document.title = DISGUISES[d].name;
                window.dispatchEvent(new Event('dongu:disguise'));
              }}
            >
              {s.settings.disguise[d]}
            </button>
          ))}
        </div>
      </Section>

      {cloud && info && info.member_count < 2 && (
        <Section title={s.settings.inviteTitle}>
          {invite || info.invite_code ? (
            <div className="big-code" aria-live="polite">
              {invite ?? info.invite_code}
            </div>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              try {
                setInvite(await newInviteCode());
              } catch (e) {
                toast(errorText(s, e));
              }
            }}
          >
            {s.settings.inviteNew}
          </button>
        </Section>
      )}

      {meta.role === 'tracker' && (
        <Section title={s.settings.keepTitle}>
          <LogKeep />
        </Section>
      )}

      <Section title={s.settings.dataTitle}>
        <p className="sub">
          {cloud ? fmt(s.settings.modeCloud, { email: meta.email ?? '' }) : s.settings.modeLocal}
          {cloud && ` · ${vault.lastSyncError ? fmt(s.settings.syncError, { e: vault.lastSyncError }) : pending ? fmt(s.settings.syncPending, { n: pending }) : s.settings.syncOk}`}
        </p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={async () => {
            const blob = new Blob([JSON.stringify(await vault.exportPlain(), null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `crimson-${app.today}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          }}
        >
          {s.settings.export}
        </button>
        <span className="small">{s.settings.exportNote}</span>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={async () => {
            if (!window.confirm(s.settings.resetConfirm)) return;
            vault.stop();
            await resetThisDevice();
            location.reload();
          }}
        >
          {s.settings.reset}
        </button>
      </Section>

      <p className="sub">{s.settings.privacy}</p>
      <p className="sub">{s.settings.medical}</p>
      <p className="small">{fmt(s.settings.version, { v: BUILD ? `${VERSION} (${BUILD})` : VERSION })}</p>
    </main>
  );
}
