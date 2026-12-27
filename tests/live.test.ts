import { expect, test } from 'vitest';
import { createLive, endCardio, jumpTo, logSet, nextOpen, skipCore, toWorkout } from '../src/lib/live';
import { CORE, MAIN, routineById } from '../src/lib/routines';

const T = new Date('2027-01-04T18:00').getTime();

test('every routine can be logged to its last set', () => {
  for (const r of [CORE, ...MAIN]) {
    const live = createLive(r, true, [], 'x', T);
    endCardio(live, T + 300_000);
    let n = 0;
    while (live.cur) { logSet(live, 10, 0, [], T + 400_000 + n++); expect(n).toBeLessThan(200); }
    expect(n).toBe(live.entries.reduce((a, e) => a + e.sets.length, 0));
    expect(toWorkout(live).cardio?.seconds).toBe(300);
  }
});

test('a superset alternates and rests only after the pair', () => {
  const live = createLive(routineById('superset')!, false, [], 'x', T);
  const first = live.entries.findIndex((e) => e.pair !== null);
  jumpTo(live, first);
  logSet(live, 10, 0, [], T);
  expect(live.cur).toEqual({ entry: first + 1, set: 0 });
  expect(live.restEndsAt).toBeNull();
  logSet(live, 10, 0, [], T);
  expect(live.cur).toEqual({ entry: first, set: 1 });
  expect(live.restEndsAt).toBe(T + 90_000);
});

test('correcting a set keeps the rest running and returns to the open set', () => {
  const live = createLive(MAIN[0], false, [], 'x', T);
  logSet(live, 5, 0, [], T);
  const rest = live.restEndsAt;
  live.cur = { entry: 0, set: 0 };
  logSet(live, 6, 0, [], T + 5000);
  expect(live.entries[0].sets[0].value).toBe(6);
  expect(live.restEndsAt).toBe(rest);
  expect(live.cur).toEqual({ entry: 0, set: 1 });
});

test('an exercise left open comes back at the end', () => {
  const live = createLive(MAIN[0], false, [], 'x', T);
  jumpTo(live, live.entries.length - 1);
  for (const s of live.entries.at(-1)!.sets) s.done = true;
  expect(nextOpen(live.entries, { entry: live.entries.length - 1, set: 0 })).toEqual({ entry: 0, set: 0 });
});

test('skipping the core leaves the routine alone, and values come from last time', () => {
  const live = createLive(MAIN[0], true, [], 'x', T);
  skipCore(live);
  expect(live.entries.every((e) => !e.core)).toBe(true);
  logSet(live, 7, 0, [], T + 1000);
  const next = createLive(MAIN[0], false, [toWorkout(live)], 'y', T + 86_400_000);
  expect(next.entries[0].sets[0].value).toBe(7);
});

test('a ramp keeps its loads, a correction touches one set, zero takes a set back', () => {
  const r = routineById('legs-machines')!, first = createLive(r, false, [], 'x', T);
  logSet(first, 8, 60, [], T);
  expect(first.entries[0].sets[1].kg).toBe(60);
  logSet(first, 8, 70, [], T);
  logSet(first, 8, 80, [], T);
  const live = createLive(r, false, [toWorkout(first)], 'y', T + 1);
  logSet(live, 8, 60, [toWorkout(first)], T);
  expect(live.entries[0].sets.slice(0, 3).map((s) => s.kg)).toEqual([60, 70, 80]);
  live.cur = { entry: 0, set: 0 };
  logSet(live, 0, 60, [], T);
  expect(live.entries[0].sets[0].done).toBe(false);
  expect(live.entries[0].sets[1].kg).toBe(70);
});
