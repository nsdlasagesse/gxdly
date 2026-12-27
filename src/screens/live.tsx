/** The running workout: warm-up, one set at a time, rest, record card. */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { elapsed, pause, resume } from '../lib/clock';
import { count, mmss } from '../lib/date';
import { ring, unlockSound, useWakeLock } from '../lib/device';
import { keepFocus, useNow } from '../lib/hooks';
import { go, goBack } from '../lib/nav';
import { bestsOf, lastSets, recordText, setRecord, setText, type RecordHit } from '../lib/history';
import { CARDIO_SECONDS, endCardio, jumpTo, logSet, skipCore, toWorkout } from '../lib/live';
import { exercise, routineById, targetText } from '../lib/routines';
import { getState, update, useStore } from '../lib/store';
import type { Live, State } from '../lib/types';
import { XP } from '../lib/progress';
import { Icon, Medal } from '../ui/icons';
import { NowBar } from '../ui/now';
import { Choice, Confirm, Screen } from '../ui/parts';

export function LiveSession() {
  const s = useStore(), live = s.live;
  useEffect(() => { if (!live && location.hash === '#/train/live') goBack('train'); }, [live]);
  useWakeLock(!!live);
  if (!live) return null;
  return live.stage === 'cardio' ? <Cardio live={live} /> : <Sets s={s} live={live} />;
}

function Cardio({ live }: { live: Live }) {
  const on = live.cardioClock.startedAt !== null, now = useNow(on);
  const left = Math.max(0, CARDIO_SECONDS - elapsed(live.cardioClock, now) / 1000), over = left === 0;
  const alone = live.routine === 'core';
  useEffect(() => { if (over && on) ring(true); }, [over]);
  return (
    <Screen title="Warm-up & Core" kicker={alone ? 'Warm-up first' : `Before ${routineById(live.routine)?.name}`} back="train">
      <NowBar path="train/live" inline />
      <Choice label="Cardio" value={live.cardioKind} options={[{ value: 'rope', text: 'Jump rope' }, { value: 'bike', text: 'Bike' }]}
        onChange={(v) => update((d) => { d.live!.cardioKind = v; })} />
      <div class="card center">
        <p class="muted sm">{over ? 'Warm. Time for core.' : 'Easy pace, nose breathing'}</p>
        <p class="clock serif" role="timer">{mmss(Math.ceil(left))}</p>
        <button class="btn ghost wide" disabled={over} onClick={() => update((d) => {
          const l = d.live!;
          l.cardioClock = on ? pause(l.cardioClock, Date.now()) : resume(l.cardioClock, Date.now());
        })}>{on ? 'Pause' : 'Resume'}</button>
      </div>
      <button class="btn primary wide" onClick={() => { unlockSound(); update((d) => endCardio(d.live!, Date.now())); }}>
        {over ? 'Start core' : 'Cardio done, start core'}</button>
      {!alone && <button class="btn ghost wide" onClick={() => update((d) => skipCore(d.live!))}>Skip warm-up and core today</button>}
      <LeaveBar live={live} />
    </Screen>
  );
}

function Sets({ s, live }: { s: State; live: Live }) {
  const [hit, setHit] = useState<(RecordHit & { first: boolean }) | null>(null);
  const now = useNow(true, 1000);
  const minutes = Math.floor((now - live.startedAt) / 60_000);
  const name = routineById(live.routine)?.name;
  // Always on the page, so screen readers catch the record when its text appears.
  const say = <p class="sr" role="status">{hit && `New record, ${exercise(hit.ex).name.toLowerCase()}, ${recordText(hit)}`}</p>;
  if (!live.cur) {
    return (
      <>{say}<Screen key="end" title="Every set is done" kicker={`${name}, ${minutes} min in`} back="train">
        {hit && <RecordCard hit={hit} first={hit.first} />}
        <p class="card">Finish to see your records.</p>
        <LeaveBar live={live} complete />
        <Jump live={live} />
      </Screen></>
    );
  }
  const { entry: ei, set: si } = live.cur;
  const entry = live.entries[ei], x = exercise(entry.ex);
  const best = bestsOf(s.workouts).get(entry.ex), last = lastSets(s.workouts, entry.ex);
  const partner = entry.pair !== null ? live.entries.find((e) => e.pair === entry.pair && e.ex !== entry.ex) : null;
  const log = (value: number, kg: number) => {
    // A double tap is one set, not two.
    if (!entry.sets[si].done && Date.now() - getState().live!.lastLogAt < 500) return;
    unlockSound();
    let found: (RecordHit & { first: boolean }) | null = null;
    update((d) => {
      logSet(d.live!, value, kg, s.workouts, Date.now());
      const now = d.live!.entries[ei], record = setRecord(now, si, best);
      if (record) found = { ...record, first: !now.sets.some((_, i) => i !== si && setRecord(now, i, best)) };
    });
    setHit(found);
    keepFocus('.logline .primary');
    if (found) ring(true);
  };
  const bestText = best && (x.metric === 'weight' ? (best.kg ? `${best.kg} kg` : `${best.set} reps`) : `${best.set}${x.metric === 'time' ? ' s' : ''}`);
  const col = x.metric === 'time' ? 'Hold' : x.metric === 'weight' ? 'Reps × kg' : 'Reps';
  return (
    <>{say}<Screen key={entry.ex} title={x.name} kicker={`${name}, ${minutes} min in, exercise ${ei + 1} of ${live.entries.length}`} back="train">
      <p class="muted sm lead">Target {targetText(entry.ex, entry.min, entry.max)}.{bestText ? ` Your best: ${bestText}.` : ' First time: this sets your baseline.'}
        {partner && ` Superset with ${exercise(partner.ex).name.toLowerCase()}.`} {x.hint}</p>
      <NowBar path="train/live" inline />
      {hit && <RecordCard hit={hit} first={hit.first} />}
      <table class="sets">
        <caption class="sr">Sets of {x.name}</caption>
        <thead><tr><th scope="col">Set</th><th scope="col">Last time</th><th scope="col">{col}</th><th scope="col">Done</th></tr></thead>
        <tbody>
          {entry.sets.map((set, i) => (
            // The whole row reacts to a finger. The number is the button for keyboards and screen readers.
            <tr key={i} class={`${set.done ? 'done' : ''} ${i === si ? 'now' : ''}`} aria-current={i === si ? 'step' : undefined}
              onClick={() => { setHit(null); update((d) => { d.live!.cur = { entry: ei, set: i }; }); }}>
              <th scope="row"><button class="set-btn" aria-label={`Set ${i + 1}${set.done ? ', correct it' : ''}`}>{i + 1}</button></th>
              <td class="muted">{last[i] ? setText(entry.ex, last[i]) : '–'}</td>
              <td>{set.done ? <>{setText(entry.ex, set)}{setRecord(entry, i, best) && <span class="pill">Record</span>}</> : <span class="muted">–</span>}</td>
              <td>{set.done ? <><Icon name="check" size={18} /><span class="sr">Done</span></> : <span class="todo"><span class="sr">To do</span></span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="muted sm">Tap a set to correct it.</p>
      <LogBar>
        <Rest live={live} now={now} />
        <LogSet key={`${ei}-${si}-${entry.sets[si].done}`} live={live} onLog={log} />
      </LogBar>
      <LeaveBar live={live} />
      <Jump live={live} onJump={() => setHit(null)} />
    </Screen></>
  );
}

/** Only the first record of an exercise in a session adds XP, later ones raise it. */
function RecordCard({ hit, first }: { hit: RecordHit; first: boolean }) {
  return (
    <div class="card record" key={`${hit.ex}${hit.value}`}>
      <Medal /><div><p class="strong">New record, {exercise(hit.ex).name.toLowerCase()}</p>
        <p class="muted sm num">{recordText(hit)}{first && `. +${XP.record} XP`}</p></div>
    </div>
  );
}

/** Rings on every screen, so you can look elsewhere while you rest. */
export function RestWatcher() {
  const ends = useStore().live?.restEndsAt ?? null, now = useNow(ends !== null, 500), resting = ends !== null && ends > now;
  const was = useRef(resting);
  useEffect(() => {
    if (was.current && !resting && ends !== null) ring();
    was.current = resting;
  }, [resting]);
  return null;
}

/** Always takes the same space, so the Log button never moves under the finger. */
function Rest({ live, now }: { live: Live; now: number }) {
  const ends = live.restEndsAt, left = ends === null ? 0 : (ends - now) / 1000, resting = left > 0;
  const { entry, set } = live.cur!;
  useEffect(() => { if (!resting && ends !== null) keepFocus('.logline .primary'); }, [resting]);
  // Right after a log, a second tap must not touch the rest.
  const act = (change: (l: Live) => void) => { if (Date.now() - live.lastLogAt > 500) update((d) => change(d.live!)); };
  const move = (s: number) => act((l) => { l.restEndsAt = Math.max(Date.now(), (l.restEndsAt ?? Date.now()) + s * 1000); });
  return (
    <div class="restline">
      {resting && (
        <>
          <p class="serif rest" role="timer" aria-label={`Rest, ${mmss(Math.ceil(left))}`}>{mmss(Math.ceil(left))}</p>
          <button class="btn ghost" aria-label="15 seconds less rest" onClick={() => move(-15)}>−15 s</button>
          <button class="btn ghost" aria-label="15 seconds more rest" onClick={() => move(15)}>+15 s</button>
          <button class="btn ghost" aria-label="Skip the rest" onClick={() => { act((l) => { l.restEndsAt = null; }); keepFocus('.logline .primary'); }}>Skip</button>
        </>
      )}
      <p class={resting ? 'sr' : 'muted sm'} role="status">{resting ? '' : live.entries[entry].sets[set].done ? `Correcting set ${set + 1}`
        : ends !== null ? `Rest over. Set ${set + 1} is next` : `Set ${set + 1} is next`}</p>
    </div>
  );
}

/** Stays at the bottom, unless very large text makes it fill the screen. The page keeps that height free, so a focused control is never behind it. */
function LogBar({ children }: { children: ComponentChildren }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const seen = new ResizeObserver(() => {
      const height = bar.current?.offsetHeight ?? 0, tall = height > innerHeight * 0.55;
      bar.current?.classList.toggle('tall', tall);
      root.style.scrollPaddingBottom = `${tall ? 12 : height + 12}px`;
    });
    seen.observe(bar.current!);
    return () => { seen.disconnect(); root.style.scrollPaddingBottom = ''; };
  }, []);
  return <div class="logbar" ref={bar}>{children}</div>;
}

/** A number typed directly, or nudged by one step. */
function Amount({ label, value, onChange, step, max, unit, big }: {
  label: string; value: number; onChange: (v: number) => void; step: number; max: number; unit?: string; big?: boolean;
}) {
  // What is being typed, kept as is until the field is left.
  const [text, setText] = useState<string | null>(null);
  const nudge = (by: number) => { setText(null); onChange(Math.min(max, Math.max(0, value + by))); };
  const whole = Number.isInteger(step);
  return (
    <div class={`stepper ${big ? 'big' : ''}`}>
      <button class="step" aria-label={`${step} less, ${label}`} disabled={value === 0} onClick={() => nudge(-step)}>−</button>
      <input class="field serif load" inputMode={whole ? 'numeric' : 'decimal'} autocomplete="off" aria-label={label} value={text ?? String(value)}
        onFocus={(e) => e.currentTarget.select()}
        onInput={(e) => {
          const raw = e.currentTarget.value, n = Number(raw.replace(',', '.'));
          setText(raw);
          if (raw.trim() && Number.isFinite(n) && n >= 0 && n <= max) onChange(whole ? Math.round(n) : n);
        }}
        onBlur={() => setText(null)} />
      {unit && <span class="muted sm">{unit}</span>}
      <button class="step" aria-label={`${step} more, ${label}`} disabled={value >= max} onClick={() => nudge(step)}>+</button>
    </div>
  );
}

function LogSet({ live, onLog }: { live: Live; onLog: (value: number, kg: number) => void }) {
  const { entry: ei, set: si } = live.cur!;
  const entry = live.entries[ei], set = entry.sets[si], { metric } = exercise(entry.ex);
  const [value, setValue] = useState(set.value), [kg, setKg] = useState(set.kg);
  const [holdFrom, setHoldFrom] = useState<number | null>(null);
  const now = useNow(holdFrom !== null, 200);
  const held = holdFrom === null ? 0 : Math.floor((now - holdFrom) / 1000);
  return (
    <>
      {metric === 'weight' && <div class="spread"><span class="sm muted">Load</span><Amount label="Load in kilos" unit="kg" step={2.5} max={500} value={kg} onChange={setKg} /></div>}
      {metric === 'time' && (
        <button class="btn ghost wide" onClick={() => {
          unlockSound();
          if (holdFrom === null) setHoldFrom(Date.now());
          else { setValue(Math.max(1, Math.round((Date.now() - holdFrom) / 1000))); setHoldFrom(null); }
        }}>{holdFrom === null ? 'Time the hold' : `Stop at ${held} s`}</button>
      )}
      <div class="logline">
        <Amount big label={metric === 'time' ? 'Seconds' : 'Reps'} unit={metric === 'time' ? 's' : undefined} step={metric === 'time' ? 5 : 1} max={600} value={value} onChange={setValue} />
        <button class="btn primary" disabled={holdFrom !== null || value === 0} onClick={() => onLog(value, kg)}>
          {set.done ? 'Correct' : 'Log'} set {si + 1}{metric === 'weight' && kg === 0 && !set.done && ', no load'}</button>
      </div>
      {set.done && <button class="btn quiet wide" onClick={() => onLog(0, kg)}>Remove set {si + 1}</button>}
    </>
  );
}

function Jump({ live, onJump }: { live: Live; onJump?: () => void }) {
  return (
    <details class="card jump">
      <summary>All exercises<Icon name="chevron" size={18} /></summary>
      <ul class="rows">
        {live.entries.map((e, i) => {
          const n = e.sets.filter((x) => x.done).length;
          return (
            <li key={e.ex}><button aria-current={live.cur?.entry === i ? 'step' : undefined}
              onClick={() => { onJump?.(); update((d) => jumpTo(d.live!, i)); }}>
              <span class="grow">{exercise(e.ex).name}</span><span class="muted sm num">{n} / {e.sets.length}</span></button></li>
          );
        })}
      </ul>
    </details>
  );
}

function LeaveBar({ live, complete }: { live: Live; complete?: boolean }) {
  const [ask, setAsk] = useState<'finish' | 'discard' | null>(null);
  const logged = live.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
  const open = live.entries.reduce((n, e) => n + e.sets.length, 0) - logged;
  const finish = () => {
    const w = toWorkout(live);
    update((d) => { d.workouts.push(w); d.live = null; });
    go(`train/done/${w.id}`, true);
  };
  return (
    <div class="row leave">
      <button class="btn quiet" onClick={() => setAsk('discard')}>Discard session</button>
      {logged > 0 && <button class={`btn ${complete ? 'primary' : 'ghost'}`} onClick={() => (open ? setAsk('finish') : finish())}>Finish session</button>}
      {ask === 'finish' && <Confirm title="Finish now?" text={`${count(open, 'set')} still open. Only logged sets are saved.`} action="Finish session" onYes={finish} onClose={() => setAsk(null)} />}
      {ask === 'discard' && <Confirm title="Discard this session?" text={logged ? `You will lose ${count(logged, 'logged set')}.` : 'Nothing is logged yet.'} action="Discard"
        onYes={() => update((d) => { d.live = null; })} onClose={() => setAsk(null)} />}
    </div>
  );
}
