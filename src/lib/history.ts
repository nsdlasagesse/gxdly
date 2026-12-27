/** What past sessions say: last time, bests and records. A tie is never a record. */
import { exercise, MAIN } from './routines';
import type { Entry, SetLog, Workout } from './types';

export type RecordKind = 'Best set' | 'Session total' | 'Longest hold' | 'Heaviest';
export interface RecordHit { ex: string; kind: RecordKind; value: number; was: number }
export interface Best { set: number; total: number; kg: number }

const done = (sets: SetLog[]) => sets.filter((s) => s.done);

function entryBest(entry: Entry): Best | null {
  const sets = done(entry.sets);
  if (!sets.length) return null;
  return {
    set: Math.max(...sets.map((s) => s.value)),
    total: sets.reduce((n, s) => n + s.value, 0),
    kg: Math.max(...sets.map((s) => s.kg)),
  };
}

export function bestsOf(workouts: Workout[]): Map<string, Best> {
  const bests = new Map<string, Best>();
  for (const w of workouts) for (const e of w.entries) merge(bests, e);
  return bests;
}

function merge(bests: Map<string, Best>, entry: Entry): void {
  const now = entryBest(entry);
  if (!now) return;
  const old = bests.get(entry.ex);
  bests.set(entry.ex, old
    ? { set: Math.max(old.set, now.set), total: Math.max(old.total, now.total), kg: Math.max(old.kg, now.kg) }
    : now);
}

/** Done sets of the latest session holding this exercise, whatever the routine. */
export function lastSets(workouts: Workout[], ex: string): SetLog[] {
  for (let i = workouts.length - 1; i >= 0; i--) {
    const entry = workouts[i].entries.find((e) => e.ex === ex);
    const sets = entry ? done(entry.sets) : [];
    if (sets.length) return sets;
  }
  return [];
}

/** The first session of an exercise is its baseline, so it holds no record. */
export function entryRecords(entry: Entry, was: Best | undefined): RecordHit[] {
  const now = entryBest(entry);
  if (!now || !was) return [];
  const hits: RecordHit[] = [];
  const add = (kind: RecordKind, value: number, old: number) => {
    if (value > old) hits.push({ ex: entry.ex, kind, value, was: old });
  };
  const { metric } = exercise(entry.ex);
  if (metric === 'time') add('Longest hold', now.set, was.set);
  else if (metric === 'weight') {
    // Reps at different loads do not compare, so only the load counts.
    if (was.kg > 0) add('Heaviest', now.kg, was.kg);
  } else {
    add('Best set', now.set, was.set);
    add('Session total', now.total, was.total);
  }
  return hits;
}

/** Records of every session, replayed in order. */
export function allRecords(workouts: Workout[]): Map<string, RecordHit[]> {
  const bests = new Map<string, Best>();
  const out = new Map<string, RecordHit[]>();
  for (const w of workouts) {
    out.set(w.id, w.entries.flatMap((e) => entryRecords(e, bests.get(e.ex))));
    for (const e of w.entries) merge(bests, e);
  }
  return out;
}

/** The single set that just beat everything before it, earlier sets of the session included. */
export function setRecord(entry: Entry, index: number, was: Best | undefined): RecordHit | null {
  const set = entry.sets[index];
  if (!was || !set?.done) return null;
  const { metric } = exercise(entry.ex);
  const key = metric === 'weight' ? 'kg' : 'value';
  const old = metric === 'weight' ? was.kg : was.set;
  if (metric === 'weight' && old === 0) return null;
  const earlier = done(entry.sets.slice(0, index)).map((s) => s[key]);
  if (set[key] <= Math.max(old, ...earlier)) return null;
  const kind: RecordKind = metric === 'weight' ? 'Heaviest' : metric === 'time' ? 'Longest hold' : 'Best set';
  return { ex: entry.ex, kind, value: set[key], was: old };
}

export function recordText(hit: RecordHit): string {
  const unit = hit.kind === 'Heaviest' ? 'kg' : hit.kind === 'Longest hold' ? 's' : 'reps';
  return `${hit.value} ${unit}, was ${hit.was}`;
}

/** Holds and cardio stay out of the rep total. */
export function totals(w: Pick<Workout, 'entries'>): { sets: number; reps: number } {
  let sets = 0, reps = 0;
  for (const e of w.entries) for (const s of done(e.sets)) {
    sets++;
    if (exercise(e.ex).metric !== 'time') reps += s.value;
  }
  return { sets, reps };
}

/** Reps of the routine alone, so skipping the core does not look like a bad day. */
const main = (w: Workout) => totals({ entries: w.entries.filter((e) => w.routine === 'core' || !e.core) });
export const mainReps = (w: Workout): number => main(w).reps;
export const mainSets = (w: Workout): number => main(w).sets;

export const minutesOf = (w: Workout): number => Math.max(1, Math.round((w.finishedAt - w.startedAt) / 60_000));

export function previousSame(workouts: Workout[], w: Workout): Workout | undefined {
  return workouts.filter((o) => o.routine === w.routine && o.startedAt < w.startedAt).at(-1);
}

export function nextRoutine(workouts: Workout[]) {
  const last = workouts.filter((w) => MAIN.some((r) => r.id === w.routine)).at(-1);
  return last ? MAIN[(MAIN.findIndex((r) => r.id === last.routine) + 1) % MAIN.length] : MAIN[0];
}

export function setText(ex: string, s: SetLog): string {
  const { metric } = exercise(ex);
  if (metric === 'time') return `${s.value} s`;
  return metric === 'weight' && s.kg > 0 ? `${s.value}×${s.kg} kg` : `${s.value}`;
}
export const setsText = (ex: string, sets: SetLog[]): string => done(sets).map((s) => setText(ex, s)).join('  ');
