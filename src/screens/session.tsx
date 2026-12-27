/** A finished session: the summary right after it, then its page with corrections. */
import { useState } from 'preact/hooks';
import { shortDate } from '../lib/date';
import { keepFocus } from '../lib/hooks';
import { goBack } from '../lib/nav';
import { allRecords, mainReps, mainSets, minutesOf, previousSame, recordText, setsText, totals } from '../lib/history';
import { achievements, XP } from '../lib/progress';
import { exercise, routineById } from '../lib/routines';
import { update, useStore } from '../lib/store';
import type { State, Workout } from '../lib/types';
import { Medal } from '../ui/icons';
import { Confirm, Screen, Section, toast } from '../ui/parts';
import { Stats } from './train';

function compare(s: State, w: Workout): string {
  const before = previousSame(s.workouts, w), name = routineById(w.routine)?.name;
  if (!before) return `First ${name}. This is your baseline.`;
  // A session cut short is not a drop in strength, so it is not compared rep by rep.
  const sets = mainSets(w), was = mainSets(before);
  if (sets < was) return `${sets} of the ${was} sets you did last time`;
  const diff = mainReps(w) - mainReps(before);
  if (diff === 0) return `Same reps as your last ${name}`;
  return `${Math.abs(diff)} ${diff > 0 ? 'more' : 'fewer'} ${Math.abs(diff) === 1 ? 'rep' : 'reps'} than your last ${name}`;
}

export function Session({ id, fresh }: { id: string; fresh: boolean }) {
  const s = useStore(), w = s.workouts.find((x) => x.id === id);
  const [editing, setEditing] = useState(false), [asking, setAsking] = useState(false);
  if (!w) return <Screen title="Session not found" back="train/history"><p class="muted">It may have been deleted.</p></Screen>;
  const hits = allRecords(s.workouts).get(id) ?? [], t = totals(w);
  const before = new Set(achievements({ ...s, workouts: s.workouts.filter((x) => x.id !== id) }).filter((a) => a.got).map((a) => a.id));
  const won = fresh ? achievements(s).filter((a) => a.got && !before.has(a.id)) : [];
  const name = `${w.entries.some((e) => e.core) && w.routine !== 'core' ? 'Warm-up & Core + ' : ''}${routineById(w.routine)?.name}`;
  return (
    <Screen title={fresh ? 'Session complete' : routineById(w.routine)?.name ?? w.routine}
      kicker={fresh ? `${name}, ${shortDate(w.day)}` : shortDate(w.day)} back={fresh ? undefined : ['train/history', 'train']}>
      <div class="card"><Stats items={[[minutesOf(w), 'min'], [t.sets, 'sets'], [t.reps, 'reps']]} />
        <p class="lilac sm">{compare(s, w)}</p>{fresh && <p class="muted sm">+{XP.session + hits.length * XP.record} XP</p>}</div>
      {hits.length > 0 && (
        <Section title="Records" aside={`${hits.length}`}>
          <ul class="list rec">{hits.map((h) => (
            <li key={h.ex + h.kind}><span class="grow"><span>{exercise(h.ex).name}</span><span class="muted sm num">{recordText(h)}</span></span><span class="pill">{h.kind}</span></li>
          ))}</ul>
        </Section>
      )}
      {won.map((a) => (
        <div class="card record" key={a.id}><Medal size={56} /><div><p class="muted sm">Achievement unlocked</p><p class="serif ttl">{a.name}</p><p class="lilac sm">+{XP.achievement} XP</p></div></div>
      ))}
      <Section title="Sets" aside={w.cardio ? `${w.cardio.kind === 'rope' ? 'Jump rope' : 'Bike'}, ${Math.max(1, Math.round(w.cardio.seconds / 60))} min` : ''}>
        {editing ? <Edit w={w} onDone={() => { setEditing(false); keepFocus('h1'); }} /> : (
          <ul class="card ex">{w.entries.map((e) => (
            <li key={e.ex}><span>{exercise(e.ex).name}</span><span class="muted num sets-text">{setsText(e.ex, e.sets)}</span></li>
          ))}</ul>
        )}
      </Section>
      {!editing && (
        <div class="row">
          <button class="btn ghost" onClick={() => { setEditing(true); keepFocus('.edit input'); }}>Edit sets</button>
          {fresh ? <button class="btn primary" onClick={() => goBack('train')}>Done</button> : <button class="btn quiet" onClick={() => setAsking(true)}>Delete session</button>}
        </div>
      )}
      {asking && <Confirm title="Delete this session?" text="Its sets, records and XP go with it. This cannot be undone." action="Delete session" onClose={() => setAsking(false)}
        onYes={() => { goBack('train/history'); update((d) => { d.workouts = d.workouts.filter((x) => x.id !== id); }); }} />}
    </Screen>
  );
}

function Edit({ w, onDone }: { w: Workout; onDone: () => void }) {
  const [entries, set] = useState(() => structuredClone(w.entries));
  const change = (e: number, i: number, key: 'value' | 'kg', raw: string) => {
    const n = Number(raw.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0) return;
    const next = structuredClone(entries);
    next[e].sets[i][key] = key === 'value' ? Math.round(n) : n;
    set(next);
  };
  return (
    <form class="card edit" onSubmit={(e) => {
      e.preventDefault();
      const kept = entries.map((x) => ({ ...x, sets: x.sets.filter((y) => y.value > 0) })).filter((x) => x.sets.length);
      if (!kept.length) { toast('Keep at least one set, or delete the session'); return; }
      update((d) => { d.workouts = d.workouts.map((x) => (x.id === w.id ? { ...x, entries: kept } : x)); });
      toast('Sets saved');
      onDone();
    }}>
      {entries.map((e, ei) => {
        const { name, metric } = exercise(e.ex);
        return (
          <fieldset key={e.ex}><legend>{name}</legend>
            <div class="cells">{e.sets.map((x, i) => (
              <span key={i}>
                <input class="field num" inputMode="numeric" aria-label={`${name}, set ${i + 1}, ${metric === 'time' ? 'seconds' : 'reps'}`} defaultValue={String(x.value)} onInput={(ev) => change(ei, i, 'value', ev.currentTarget.value)} />
                {metric === 'weight' && <input class="field num" inputMode="decimal" aria-label={`${name}, set ${i + 1}, kilos`} defaultValue={String(x.kg)} onInput={(ev) => change(ei, i, 'kg', ev.currentTarget.value)} />}
              </span>
            ))}</div>
            {metric !== 'reps' && <p class="muted sm">{metric === 'weight' ? 'Reps on top, kilos below' : 'Seconds'}</p>}
          </fieldset>
        );
      })}
      <p class="muted sm">Empty or 0 removes that set.</p>
      <div class="row"><button type="button" class="btn ghost" onClick={onDone}>Cancel</button><button class="btn primary">Save sets</button></div>
    </form>
  );
}
