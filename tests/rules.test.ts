/** Dates, timers, XP, league and the saved file. */
import { expect, test } from 'vitest';
import { elapsed, pause, resume, roundView, running } from '../src/lib/clock';
import { addDays, daysBetween, splitNight, weekday } from '../src/lib/date';
import { achievements, habitDone, league, levelOf, streak, toggleHabit, totalXp, unfinished, XP } from '../src/lib/progress';
import { emptyState, parseState } from '../src/lib/schema';
import { entry, workout } from './helpers';

/** A short list, so four habits are enough for the streak. */
const sixHabits = () => {
  const s = emptyState(), six = ['train', 'focus', 'breathe', 'read', 'screen', 'sleep'];
  return { ...s, habitList: s.habitList.filter((h) => six.includes(h.id)) };
};

test('days survive clock changes and year ends', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  expect(weekday('2027-01-04')).toBe(0);
});

test('a night block is split at midnight, Sunday runs into Monday', () => {
  expect(splitNight(6, 1380, 1860)).toEqual([{ weekday: 6, start: 1380, end: 1440 }, { weekday: 0, start: 0, end: 420 }]);
  expect(splitNight(2, 1380, 1440)).toEqual([{ weekday: 2, start: 1380, end: 1440 }]);
});

test('open tasks of the last week come back, newest first, a repeated title once', () => {
  const s = emptyState(), add = (id: string, day: string, title: string, done = false) => s.tasks.push({ id, day, title, blocks: 1, done });
  add('old', '2026-12-20', 'too old');
  add('a', '2027-01-01', 'edit');
  add('b', '2027-01-02', 'call');
  add('c', '2027-01-01', 'gym');
  add('d', '2027-01-02', 'gym', true);
  expect(unfinished(s, '2027-01-04').map((t) => t.id)).toEqual(['b', 'a']);
});

test('a paused clock keeps its time', () => {
  const c = pause(running(1000), 6000);
  expect(elapsed(c, 99_999)).toBe(5000);
  expect(elapsed(resume(c, 10_000), 12_000)).toBe(7000);
});

test('EMOM and Tabata show the right round', () => {
  const rounds = { emom: 10, amrap: 12, tabata: 8 };
  expect(roundView('emom', rounds, 61_000)).toMatchObject({ label: 'Minute 2 of 10', seconds: 59 });
  expect(roundView('tabata', rounds, 21_000)).toMatchObject({ label: 'Rest, round 1 of 8', seconds: 9 });
  expect(roundView('tabata', rounds, 240_000).done).toBe(true);
});

test('undoing a task removes its XP', () => {
  const s = emptyState();
  s.tasks.push({ id: 'a', day: '2027-01-04', title: 'x', blocks: 2, done: true });
  expect(totalXp(s)).toBe(2 * XP.block);
  expect(totalXp({ ...s, tasks: [{ ...s.tasks[0], done: false }] })).toBe(0);
});

test('a hand-made habit choice wins over the log', () => {
  const s = emptyState();
  s.workouts.push(workout('a', '2027-01-04', [entry('push-up', [10])]));
  expect(habitDone(s, 'train', '2027-01-04')).toBe(true);
  expect(habitDone({ ...s, habits: { '2027-01-04': { train: false } } }, 'train', '2027-01-04')).toBe(false);
});

test('today never breaks the streak', () => {
  const s = sixHabits(), good = { train: true, focus: true, read: true, sleep: true };
  s.habits = { '2027-01-02': good, '2027-01-03': good };
  expect(streak(s, '2027-01-04')).toBe(2);
  expect(streak(s, '2027-01-05')).toBe(0);
});

test('league goes from Emerald III to Goat', () => {
  const s = emptyState(), today = '2027-03-01';
  expect(league(s, today)).toMatchObject({ name: 'Emerald III', points: 0 });
  for (let i = 0; i < 42; i++) {
    const day = addDays(today, -i);
    s.habits[day] = { train: true, focus: true, breathe: true, read: true, screen: true, sleep: true };
    s.gratitude[day] = ['sun'];
    s.tasks.push({ id: `${i}`, day, title: 'x', blocks: 1, done: true });
  }
  expect(league(s, today)).toMatchObject({ name: 'Goat', points: 1000, next: null });
  expect(levelOf(200)).toEqual({ level: 2, into: 0, need: 280 });
});

test('a finished challenge still counts after a new one starts', () => {
  const s = emptyState();
  const days = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [addDays('2027-01-01', i), true as const]));
  s.pastChallenges.push({ title: 'x', start: '2027-01-01', days });
  expect(achievements(s).find((a) => a.id === 'thirty-days')!.got).toBe(true);
});

test('a backup reads back the same, a wrong file is refused', () => {
  const s = emptyState();
  s.workouts.push(workout('a', '2027-01-04', [entry('push-up', [10])]));
  expect(parseState(JSON.stringify(s))).toEqual(s);
  for (const bad of ['', 'null', '[]', '{"version":2}', '{"version":1,"tasks":[{"id":1}]}']) expect(parseState(bad)).toBeNull();
});

test('an undone tap on a habit does not block the log', () => {
  const s = emptyState(), day = '2027-01-04';
  toggleHabit(s, 'train', day);
  expect(habitDone(s, 'train', day)).toBe(true);
  toggleHabit(s, 'train', day);
  const later = { ...s, workouts: [workout('a', day, [entry('push-up', [10])])] };
  expect(habitDone(later, 'train', day)).toBe(true);
  toggleHabit(later, 'train', day);
  expect(habitDone(later, 'train', day)).toBe(false);
});
