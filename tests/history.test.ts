import { expect, test } from 'vitest';
import { allRecords, lastSets, nextRoutine, setRecord, bestsOf, totals } from '../src/lib/history';
import { MAIN } from '../src/lib/routines';
import { entry, workout } from './helpers';

test('the first session is a baseline, a tie is not a record', () => {
  const all = allRecords([
    workout('a', '2027-01-01', [entry('push-up', [10, 10])]),
    workout('b', '2027-01-03', [entry('push-up', [10, 10])]),
    workout('c', '2027-01-05', [entry('push-up', [12, 9])]),
  ]);
  expect(all.get('a')).toEqual([]);
  expect(all.get('b')).toEqual([]);
  expect(all.get('c')!.map((h) => [h.kind, h.value, h.was])).toEqual([['Best set', 12, 10], ['Session total', 21, 20]]);
});

test('only the set that beats everything before it is a record', () => {
  const best = bestsOf([workout('a', '2027-01-01', [entry('push-up', [10])])]).get('push-up');
  const now = entry('push-up', [11, 11, 12]);
  expect([0, 1, 2].map((i) => setRecord(now, i, best)?.value)).toEqual([11, undefined, 12]);
});

test('last time skips open sets and looks across routines', () => {
  const w = workout('a', '2027-01-01', [entry('push-up', [10, 9])], 'superset');
  w.entries[0].sets[1].done = false;
  expect(lastSets([w], 'push-up').map((s) => s.value)).toEqual([10]);
  expect(totals(w)).toEqual({ sets: 1, reps: 10 });
});

test('routines rotate, a core-only session does not move the rotation', () => {
  expect(nextRoutine([]).id).toBe(MAIN[0].id);
  expect(nextRoutine([workout('a', '2027-01-01', [], MAIN[0].id), workout('b', '2027-01-02', [], 'core')]).id).toBe(MAIN[1].id);
  expect(nextRoutine([workout('a', '2027-01-01', [], MAIN.at(-1)!.id)]).id).toBe(MAIN[0].id);
});
