/** What the restore question says, and what a change may share. */
import { expect, test } from 'vitest';
import { describe } from '../src/lib/backup';
import { emptyState } from '../src/lib/schema';
import { getState, replace, update } from '../src/lib/store';
import { endBlock } from '../src/screens/focus';
import { entry, workout } from './helpers';

test('a backup is described by all it holds, with its last day', () => {
  expect(describe(emptyState())).toBe('nothing logged yet');
  const s = { ...emptyState(), workouts: [workout('a', '2027-01-02', [])], gratitude: { '2027-01-04': ['Sun', '', ''], '2027-01-05': ['', '', ''] } };
  s.scans = [{ id: 's', day: '2027-01-03', v: { weight: 80, fat: 15, muscle: 64 } }];
  expect(describe(s)).toBe('1 workout, 1 body scan and 1 gratitude day, up to Mon 4 Jan 2027');
});

test('a change never touches the state before it', () => {
  const past = workout('a', '2027-01-02', [entry('x', [5])]);
  replace({ ...emptyState(), workouts: [past] });
  const before = getState();
  update((d) => { d.workouts.push(workout('b', '2027-01-03', [])); d.counter = 1; });
  expect([before.workouts.length, before.counter, getState().workouts.length]).toEqual([1, 0, 2]);
  expect(getState().workouts[0]).toBe(past);
});

test('a block that ended while the phone slept is logged once, without a stale break', () => {
  const now = new Date('2027-01-05T09:00').getTime();
  replace({ ...emptyState(), focusTimer: { id: 'f', phase: 'work', minutes: 25, title: 'Write', taskId: null, clock: { startedAt: now - 9 * 3_600_000, acc: 0 } } });
  endBlock(now);
  endBlock(now);
  expect(getState().focus).toEqual([{ id: 'f', day: '2027-01-05', minutes: 25, title: 'Write', taskId: null }]);
  expect(getState().focusTimer).toBeNull();
});
