/** Rules of a running workout: order of the sets, prefilled values, rest, finish. */
import { elapsed, idle, running } from './clock';
import { toDay } from './date';
import { lastSets } from './history';
import { CORE, exercise, type Planned, type Routine } from './routines';
import type { Entry, Live, Position, Workout } from './types';

export const CARDIO_SECONDS = 300;

function toEntry(p: Planned, core: boolean, past: Workout[]): Entry {
  const last = lastSets(past, p.ex);
  return {
    ex: p.ex, core, min: p.min, max: p.max, pair: p.pair,
    sets: Array.from({ length: p.sets }, (_, i) => {
      const from = last[i] ?? last.at(-1);
      return { value: from?.value ?? p.min, kg: from?.kg ?? 0, done: false };
    }),
  };
}

export function createLive(routine: Routine, withCore: boolean, past: Workout[], id: string, now: number): Live {
  const core = withCore || routine.id === 'core';
  const entries = [
    ...(core ? CORE.items.map((p) => toEntry(p, true, past)) : []),
    ...(routine.id === 'core' ? [] : routine.items.map((p) => toEntry(p, false, past))),
  ];
  return {
    id, routine: routine.id, startedAt: now, lastLogAt: now,
    stage: core ? 'cardio' : 'sets', cardioKind: 'rope',
    cardioClock: core ? running(now) : idle(), cardio: null,
    entries, cur: { entry: 0, set: 0 }, restEndsAt: null,
  };
}

/** Paired exercises alternate: A1 set 1, A2 set 1, A1 set 2... */
export function setOrder(entries: Entry[]): Position[] {
  const order: Position[] = [];
  for (let i = 0; i < entries.length;) {
    let end = i + 1;
    while (entries[i].pair !== null && end < entries.length && entries[end].pair === entries[i].pair) end++;
    const most = Math.max(...entries.slice(i, end).map((e) => e.sets.length));
    for (let set = 0; set < most; set++) {
      for (let entry = i; entry < end; entry++) if (set < entries[entry].sets.length) order.push({ entry, set });
    }
    i = end;
  }
  return order;
}

/** The next open set after `from`, then any set left behind earlier. */
export function nextOpen(entries: Entry[], from: Position | null): Position | null {
  const order = setOrder(entries);
  const at = from ? order.findIndex((p) => p.entry === from.entry && p.set === from.set) : -1;
  const rotated = [...order.slice(at + 1), ...order.slice(0, at + 1)];
  return rotated.find((p) => !entries[p.entry].sets[p.set].done) ?? null;
}

export function restSeconds(entries: Entry[], from: Position, to: Position | null): number {
  if (!to) return 0;
  const a = entries[from.entry], b = entries[to.entry];
  if (a.pair !== null && a.pair === b.pair && from.entry !== to.entry && from.set === to.set) return 0;
  return a.core ? 45 : 90;
}

/** Logs the current set, or corrects a done one, then moves on. Mutates the draft. */
export function logSet(live: Live, value: number, kg: number, past: Workout[], now: number): void {
  if (!live.cur) return;
  const at = live.cur;
  const entry = live.entries[at.entry];
  const was = entry.sets[at.set], correction = was.done;
  // Correcting a set to zero takes it back.
  entry.sets[at.set] = { value: value || entry.min, kg, done: value > 0 };
  // Beyond what last time covers, today's set is the better guess.
  const known = lastSets(past, entry.ex).length;
  if (!correction) entry.sets.forEach((s, i) => {
    if (i <= at.set || s.done) return;
    if (i >= known) s.value = value;
    // A set planned at another load, as in a ramp, keeps it.
    if (exercise(entry.ex).metric === 'weight' && s.kg === was.kg) s.kg = kg;
  });
  live.cur = nextOpen(live.entries, at);
  if (correction) return;
  live.lastLogAt = now;
  const rest = restSeconds(live.entries, at, live.cur);
  live.restEndsAt = rest ? now + rest * 1000 : null;
}

export function jumpTo(live: Live, entry: number): void {
  const open = live.entries[entry].sets.findIndex((s) => !s.done);
  live.cur = { entry, set: open === -1 ? 0 : open };
}

export function endCardio(live: Live, now: number): void {
  const seconds = Math.min(CARDIO_SECONDS, Math.round(elapsed(live.cardioClock, now) / 1000));
  live.cardio = seconds >= 30 ? { kind: live.cardioKind, seconds } : null;
  live.stage = 'sets';
  live.cardioClock = idle();
  live.lastLogAt = now;
}

export function skipCore(live: Live): void {
  live.entries = live.entries.filter((e) => !e.core);
  live.stage = 'sets';
  live.cardioClock = idle();
  live.cur = { entry: 0, set: 0 };
}

/** Ends at the last logged set, so a session left open overnight keeps its real length. */
export function toWorkout(live: Live): Workout {
  return {
    id: live.id, routine: live.routine, day: toDay(live.startedAt),
    startedAt: live.startedAt, finishedAt: live.lastLogAt, cardio: live.cardio,
    entries: live.entries
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
      .filter((e) => e.sets.length > 0),
  };
}
