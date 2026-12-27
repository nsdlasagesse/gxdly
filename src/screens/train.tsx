/** Train home, the detail of each routine, and the list of past sessions. */
import { useState } from 'preact/hooks';
import { shortDate } from '../lib/date';
import { go } from '../lib/hooks';
import { unlockSound } from '../lib/device';
import { allRecords, bestsOf, lastSets, minutesOf, nextRoutine, setsText, totals } from '../lib/history';
import { createLive } from '../lib/live';
import { CORE, estimateMinutes, exercise, MAIN, routineById, setCount, targetText, type Planned, type Routine } from '../lib/routines';
import { newId, update, useStore } from '../lib/store';
import type { State } from '../lib/types';
import { LinkRow, Screen, Section } from '../ui/parts';

function start(s: State, r: Routine, withCore: boolean): void {
  unlockSound();
  const live = createLive(r, withCore, s.workouts, newId(), Date.now());
  update((d) => { d.live = live; });
  go('train/live');
}

export function Train() {
  const s = useStore();
  const next = nextRoutine(s.workouts), last = s.workouts.at(-1);
  return (
    <Screen title="Train">
      {s.live ? (
        <div class="card hero-card">
          <p class="lilac sm">In progress</p>
          <p class="serif ttl">{routineById(s.live.routine)?.name}</p>
          <a class="btn primary wide" href="#/train/live">Resume session</a>
        </div>
      ) : (
        <div class="card hero-card">
          <p class="lilac sm">Next up</p>
          <p class="serif ttl">Warm-up &amp; Core, then {next.name}</p>
          <p class="muted sm">{CORE.items.length} core moves, {next.items.length} exercises. About {estimateMinutes(CORE) + estimateMinutes(next)} min.</p>
          <button class="btn primary wide" onClick={() => start(s, next, true)}>Start session</button>
          <a class="link" href={`#/train/r/${next.id}`}>See the exercises</a>
        </div>
      )}
      {last && (
        <Section title="Last session" aside={shortDate(last.day)}><SessionCard s={s} id={last.id} /></Section>
      )}
      <Section title="Before every session">
        <ul class="list"><RoutineRow s={s} r={CORE} /></ul>
      </Section>
      <Section title="Routines" aside={`${MAIN.length}`}>
        <ul class="list">{MAIN.map((r) => <RoutineRow key={r.id} s={s} r={r} />)}</ul>
      </Section>
      <Section title="Tools">
        <ul class="list">
          <LinkRow to="timers" title="Timers and rep counter" detail="EMOM, AMRAP, Tabata, stopwatch" />
          <LinkRow to="train/history" title="All sessions" detail={s.workouts.length ? `${s.workouts.length} logged` : 'None yet'} />
        </ul>
      </Section>
    </Screen>
  );
}

function RoutineRow({ s, r }: { s: State; r: Routine }) {
  const last = s.workouts.filter((w) => w.routine === r.id).at(-1);
  return <LinkRow to={`train/r/${r.id}`} title={r.name}
    detail={`${r.items.length} exercises, ${last ? `last ${shortDate(last.day)}` : r.summary[0].toLowerCase() + r.summary.slice(1)}`} />;
}

export function SessionCard({ s, id }: { s: State; id: string }) {
  const w = s.workouts.find((x) => x.id === id)!;
  const t = totals(w), hits = allRecords(s.workouts).get(id)?.length ?? 0;
  return (
    <a class="card session" href={`#/train/w/${id}`}>
      <span class="spread"><span class="serif ttl">{routineById(w.routine)?.name}</span>
        {hits > 0 && <span class="pill">{hits} {hits > 1 ? 'records' : 'record'}</span>}</span>
      <Stats items={[[minutesOf(w), 'min'], [t.sets, 'sets'], [t.reps, 'reps']]} />
      <ul class="ex">
        {w.entries.filter((e) => w.routine === 'core' || !e.core).map((e) => (
          <li key={e.ex}><span>{exercise(e.ex).name}</span><span class="muted num sets-text">{setsText(e.ex, e.sets)}</span></li>
        ))}
      </ul>
    </a>
  );
}

export function Stats({ items }: { items: [number, string][] }) {
  return <span class="stats">{items.map(([n, unit]) => <span key={unit}><b class="serif">{n}</b> {n === 1 ? unit.replace(/s$/, '') : unit}</span>)}</span>;
}

/** Groups paired exercises, so a superset reads as one block. */
function blocks(items: Planned[]): Planned[][] {
  const out: Planned[][] = [];
  for (const i of items) {
    const open = out.at(-1);
    if (i.pair !== null && open?.[0].pair === i.pair) open.push(i); else out.push([i]);
  }
  return out;
}

export function RoutineDetail({ id }: { id: string }) {
  const s = useStore();
  const r = routineById(id);
  const [core, setCore] = useState(true);
  if (!r) return <Screen title="Routine not found" back="train"><p class="muted">Pick one from Train.</p></Screen>;
  const bests = bestsOf(s.workouts), isCore = r.id === 'core';
  const minutes = estimateMinutes(r) + (core && !isCore ? estimateMinutes(CORE) : 0);
  return (
    <Screen title={r.name} kicker={r.summary} back="train">
      <Stats items={[[r.items.length, 'exercises'], [setCount(r), 'sets'], [minutes, 'min']]} />
      {!isCore && (
        <label class="card switch">
          <span class="grow"><span>Warm-up &amp; Core first</span><span class="muted sm">5 min rope or bike, 6 core moves</span></span>
          <input type="checkbox" role="switch" checked={core} onChange={(e) => setCore(e.currentTarget.checked)} />
        </label>
      )}
      {s.live
        ? <a class="btn primary wide" href="#/train/live">Resume the session in progress</a>
        : <button class="btn primary wide" onClick={() => start(s, r, core)}>Start session</button>}
      <Section title="Exercises" aside="Sets × target">
        <ul class="plan">
          {isCore && <li class="card"><div class="spread"><span>Jump rope or bike</span><span class="lilac num">5 min</span></div><p class="muted sm">Easy pace, nose breathing</p></li>}
          {blocks(r.items).map((group) => (
            <li class="card" key={group[0].ex}>
              {group.length > 1 && <p class="pill">Superset, no rest between the two</p>}
              {group.map((p) => {
                const last = lastSets(s.workouts, p.ex), best = bests.get(p.ex), x = exercise(p.ex);
                return (
                  <div class="move" key={p.ex}>
                    <div class="spread"><h3>{x.name}</h3><span class="lilac num">{p.sets} × {targetText(p.ex, p.min, p.max)}</span></div>
                    {x.hint && <p class="muted sm">{x.hint}</p>}
                    <p class="muted sm num">{last.length ? <>Last time {setsText(p.ex, last)}</> : 'No session yet'}</p>
                    {best && <p class="sm num">Best {x.metric === 'weight' && best.kg > 0 ? `${best.kg} kg` : `${best.set} ${x.metric === 'time' ? 's' : 'reps'}`}</p>}
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
      </Section>
    </Screen>
  );
}

export function History() {
  const s = useStore();
  return (
    <Screen title="All sessions" back="train">
      {s.workouts.length ? (
        <ul class="list">{[...s.workouts].reverse().map((w) => {
          const t = totals(w);
          return <LinkRow key={w.id} to={`train/w/${w.id}`} title={routineById(w.routine)?.name ?? w.routine}
            detail={`${shortDate(w.day)}, ${minutesOf(w)} min, ${t.sets} ${t.sets === 1 ? 'set' : 'sets'}`} aside={`${t.reps} reps`} />;
        })}</ul>
      ) : <p class="card muted">Your sessions appear here after the first one. <a href="#/train">Start one</a>.</p>}
    </Screen>
  );
}
