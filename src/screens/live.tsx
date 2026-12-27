/** The running workout: warm-up, one set at a time, rest, record card. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { elapsed, pause, resume } from '../lib/clock';
import { mmss } from '../lib/date';
import { ring, unlockSound, useWakeLock } from '../lib/device';
import { go, keepFocus, useNow } from '../lib/hooks';
import { bestsOf, lastSets, recordText, setRecord, setText, type RecordHit } from '../lib/history';
import { CARDIO_SECONDS, endCardio, jumpTo, logSet, skipCore, toWorkout } from '../lib/live';
import { exercise, routineById, targetText } from '../lib/routines';
import { update, useStore } from '../lib/store';
import type { Live, State } from '../lib/types';
import { XP } from '../lib/progress';
import { Icon, Medal } from '../ui/icons';
import { Choice, Confirm, Screen, Stepper } from '../ui/parts';

export function LiveSession() {
  const s = useStore(), live = s.live;
  useEffect(() => { if (!live && location.hash === '#/train/live') go('train', true); }, [live]);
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
    <Screen title="Warm-up & Core" kicker={alone ? 'Warm-up first' : `Before ${routineById(live.routine)?.name}`}>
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
  if (!live.cur) {
    return (
      <Screen key="end" title="Every set is done" kicker={`${name}, ${minutes} min in`}>
        {hit && <RecordCard hit={hit} first={hit.first} />}
        <p class="card">Finish to see your records.</p>
        <LeaveBar live={live} complete />
        <Jump live={live} />
      </Screen>
    );
  }
  const { entry: ei, set: si } = live.cur;
  const entry = live.entries[ei], x = exercise(entry.ex);
  const best = bestsOf(s.workouts).get(entry.ex), last = lastSets(s.workouts, entry.ex);
  const partner = entry.pair !== null ? live.entries.find((e) => e.pair === entry.pair && e.ex !== entry.ex) : null;
  const log = (value: number, kg: number) => {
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
  const bestText = best && (x.metric === 'weight' ? (best.kg ? `${best.kg} kg` : null) : `${best.set}${x.metric === 'time' ? ' s' : ''}`);
  const col = x.metric === 'time' ? 'Hold' : x.metric === 'weight' ? 'Reps × kg' : 'Reps';
  return (
    <Screen key={entry.ex} title={x.name} kicker={`${name}, ${minutes} min in, exercise ${ei + 1} of ${live.entries.length}`}>
      <p class="muted sm lead">Target {targetText(entry.ex, entry.min, entry.max)}.{bestText ? ` Your best: ${bestText}.` : ' First time: this sets your baseline.'}
        {partner && ` Superset with ${exercise(partner.ex).name.toLowerCase()}.`} {x.hint}</p>
      {hit && <RecordCard hit={hit} first={hit.first} />}
      <table class="sets">
        <caption class="sr">Sets of {x.name}</caption>
        <thead><tr><th scope="col">Set</th><th scope="col">Last time</th><th scope="col">{col}</th><th scope="col">Done</th></tr></thead>
        <tbody>
          {entry.sets.map((set, i) => (
            <tr key={i} class={`${set.done ? 'done' : ''} ${i === si ? 'now' : ''}`} aria-current={i === si ? 'step' : undefined}>
              <th scope="row"><button class="set-btn" aria-label={`Set ${i + 1}${set.done ? ', correct it' : ''}`}
                onClick={() => { setHit(null); update((d) => { d.live!.cur = { entry: ei, set: i }; }); }}>{i + 1}</button></th>
              <td class="muted">{last[i] ? setText(entry.ex, last[i]) : '–'}</td>
              <td>{set.done ? <>{setText(entry.ex, set)}{setRecord(entry, i, best) && <span class="pill">Record</span>}</> : <span class="muted">–</span>}</td>
              <td>{set.done ? <><Icon name="check" size={18} /><span class="sr">Done</span></> : <span class="todo"><span class="sr">To do</span></span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Rest live={live} now={now} />
      <LogBar key={`${ei}-${si}-${entry.sets[si].done}`} live={live} onLog={log} />
      <LeaveBar live={live} />
      <Jump live={live} onJump={() => setHit(null)} />
    </Screen>
  );
}

/** Only the first record of an exercise in a session adds XP, later ones raise it. */
function RecordCard({ hit, first }: { hit: RecordHit; first: boolean }) {
  return (
    <div class="card record" role="status" key={`${hit.ex}${hit.value}`}>
      <Medal /><div><p class="strong">New record, {exercise(hit.ex).name.toLowerCase()}</p>
        <p class="muted sm num">{recordText(hit)}{first && `. +${XP.record} XP`}</p></div>
    </div>
  );
}

function Rest({ live, now }: { live: Live; now: number }) {
  const ends = live.restEndsAt, left = ends === null ? 0 : (ends - now) / 1000, resting = left > 0;
  const was = useRef(resting);
  useEffect(() => {
    if (was.current && !resting && ends !== null) ring();
    was.current = resting;
  }, [resting]);
  if (!resting) return null;
  const move = (s: number) => update((d) => { d.live!.restEndsAt = Math.max(Date.now(), (d.live!.restEndsAt ?? Date.now()) + s * 1000); });
  return (
    <div class="card">
      <div class="spread"><p>Rest</p><p class="serif rest" role="timer">{mmss(Math.ceil(left))}</p></div>
      <div class="row">
        <button class="btn ghost" aria-label="15 seconds less" onClick={() => move(-15)}>−15 s</button>
        <button class="btn ghost" aria-label="15 seconds more" onClick={() => move(15)}>+15 s</button>
        <button class="btn ghost" onClick={() => { update((d) => { d.live!.restEndsAt = null; }); keepFocus('.logline .primary'); }}>Skip</button>
      </div>
    </div>
  );
}

/** Kilos: typed directly, or nudged by one plate. */
function Load({ kg, onChange }: { kg: number; onChange: (kg: number) => void }) {
  const [text, setText] = useState(String(kg));
  const nudge = (by: number) => {
    const next = Math.min(500, Math.max(0, kg + by));
    onChange(next);
    setText(String(next));
  };
  return (
    <div class="stepper">
      <button class="step" aria-label="2.5 kilos less" disabled={kg === 0} onClick={() => nudge(-2.5)}>−</button>
      <input class="field serif load" inputMode="decimal" aria-label="Load in kilos" value={text}
        onFocus={(e) => e.currentTarget.select()}
        onInput={(e) => {
          setText(e.currentTarget.value);
          const n = Number(e.currentTarget.value.replace(',', '.'));
          if (e.currentTarget.value.trim() && Number.isFinite(n) && n >= 0 && n <= 500) onChange(n);
        }}
        onBlur={() => setText(String(kg))} />
      <span class="muted sm">kg</span>
      <button class="step" aria-label="2.5 kilos more" onClick={() => nudge(2.5)}>+</button>
    </div>
  );
}

function LogBar({ live, onLog }: { live: Live; onLog: (value: number, kg: number) => void }) {
  const { entry: ei, set: si } = live.cur!;
  const entry = live.entries[ei], set = entry.sets[si], { metric } = exercise(entry.ex);
  const [value, setValue] = useState(set.value), [kg, setKg] = useState(set.kg);
  const [holdFrom, setHoldFrom] = useState<number | null>(null);
  const now = useNow(holdFrom !== null, 200);
  const held = holdFrom === null ? 0 : Math.floor((now - holdFrom) / 1000);
  return (
    <div class="logbar">
      {metric === 'weight' && <div class="spread"><span class="sm muted">Load</span><Load kg={kg} onChange={setKg} /></div>}
      {metric === 'time' && (
        <button class="btn ghost wide" onClick={() => {
          unlockSound();
          if (holdFrom === null) setHoldFrom(Date.now());
          else { setValue(Math.max(1, Math.round((Date.now() - holdFrom) / 1000))); setHoldFrom(null); }
        }}>{holdFrom === null ? 'Time the hold' : `Stop at ${held} s`}</button>
      )}
      <div class="logline">
        <Stepper big label={metric === 'time' ? 'seconds' : 'reps'} unit={metric === 'time' ? 's' : ''} step={metric === 'time' ? 5 : 1} max={600} value={value} onChange={setValue} />
        <button class="btn primary" disabled={holdFrom !== null || (value === 0 && !set.done)} onClick={() => onLog(value, kg)}>{set.done ? (value ? 'Correct' : 'Remove') : 'Log'} set {si + 1}</button>
      </div>
    </div>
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
      {ask === 'finish' && <Confirm title="Finish now?" text={`${open} sets are still open. They will not be saved.`} action="Finish session" onYes={finish} onClose={() => setAsk(null)} />}
      {ask === 'discard' && <Confirm title="Discard this session?" text={logged ? `The ${logged} sets you logged will be lost.` : 'Nothing is logged yet.'} action="Discard"
        onYes={() => { update((d) => { d.live = null; }); go('train', true); }} onClose={() => setAsk(null)} />}
    </div>
  );
}
