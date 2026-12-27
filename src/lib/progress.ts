/** XP, levels, habits, achievements and league. All derived, so undoing a thing removes its XP. */
import { addDays } from './date';
import { allRecords } from './history';
import type { Day, HabitId, State, Task } from './types';

export const HABITS: { id: HabitId; name: string }[] = [
  { id: 'train', name: 'Train' },
  { id: 'focus', name: 'Focus' },
  { id: 'breathe', name: 'Breathe' },
  { id: 'read', name: 'Read' },
  { id: 'screen', name: 'Screen time' },
  { id: 'sleep', name: 'Sleep early' },
];

interface Logged { train: Set<Day>; focus: Set<Day>; breathe: Set<Day> }
const cache = new WeakMap<State, Logged>();
function logged(s: State): Logged {
  let l = cache.get(s);
  if (!l) {
    l = {
      train: new Set(s.workouts.map((w) => w.day)),
      focus: new Set(s.focus.map((f) => f.day)),
      breathe: new Set(s.breaths.map((b) => b.day)),
    };
    cache.set(s, l);
  }
  return l;
}

/** A choice made by hand wins over the logs. */
export function habitDone(s: State, id: HabitId, day: Day): boolean {
  const manual = s.habits[day]?.[id];
  if (manual !== undefined) return manual;
  return id === 'train' || id === 'focus' || id === 'breathe' ? logged(s)[id].has(day) : false;
}

/** Turns a habit over. A choice is kept only when it differs from the logs, so an undone tap leaves no trace. */
export function toggleHabit(s: State, id: HabitId, day: Day): void {
  const on = habitDone(s, id, day), own = (s.habits[day] ??= {});
  delete own[id];
  if (habitDone(s, id, day) === on) own[id] = !on;
}

export const habitCount = (s: State, day: Day): number => HABITS.filter((h) => habitDone(s, h.id, day)).length;

/** Days in a row with 4 habits of 6. Today only adds, it never breaks the streak. */
export function streak(s: State, today: Day): number {
  let day = habitCount(s, today) >= 4 ? today : addDays(today, -1);
  let n = 0;
  while (habitCount(s, day) >= 4) { n++; day = addDays(day, -1); }
  return n;
}

export const gratitudeCount = (s: State, day: Day): number =>
  (s.gratitude[day] ?? []).filter((t) => t.trim()).length;

/** Open tasks of the last 7 days, newest first. A title used again later is not offered twice. */
export function unfinished(s: State, today: Day): Task[] {
  const from = addDays(today, -7);
  return s.tasks
    .filter((t) => !t.done && t.day >= from && t.day < today && !s.tasks.some((n) => n.title === t.title && n.day > t.day))
    .sort((a, b) => b.day.localeCompare(a.day));
}

const challengeDays = (s: State): number[] =>
  [...s.pastChallenges, ...(s.challenge ? [s.challenge] : [])].map((c) => Object.keys(c.days).length);

export interface Achievement { id: string; name: string; how: string; got: boolean }
export function achievements(s: State): Achievement[] {
  const best = (ex: string) =>
    Math.max(0, ...s.workouts.flatMap((w) => w.entries.filter((e) => e.ex === ex).flatMap((e) => e.sets.map((x) => x.value))));
  const pushUps = Math.max(0, ...s.workouts.map((w) =>
    w.entries.filter((e) => e.ex === 'push-up' || e.ex === 'close-grip-push-up')
      .reduce((n, e) => n + e.sets.reduce((m, x) => m + x.value, 0), 0)));
  const routines = new Set(s.workouts.map((w) => w.routine).filter((r) => r !== 'core')).size;
  const a = (id: string, name: string, how: string, got: boolean) => ({ id, name, how, got });
  return [
    a('first-session', 'First session', 'Log a workout', s.workouts.length >= 1),
    a('ten-sessions', 'Ten sessions', 'Log 10 workouts', s.workouts.length >= 10),
    a('fifty-sessions', 'Fifty sessions', 'Log 50 workouts', s.workouts.length >= 50),
    a('full-rotation', 'Full rotation', 'Train all five main routines', routines >= 5),
    a('five-muscle-ups', 'Five clean muscle-ups', '5 muscle-ups in one set', best('muscle-up') >= 5),
    a('fifteen-pull-ups', 'Fifteen supinated pull-ups', '15 in one set', best('supinated-pull-up') >= 15),
    a('hundred-push-ups', 'Hundred push-ups', '100 in one session', pushUps >= 100),
    a('two-minute-plank', 'Two-minute plank', 'Hold 120 s', best('plank') >= 120),
    a('ten-blocks', 'Ten focus blocks', 'Finish 10 blocks', s.focus.length >= 10),
    a('hundred-blocks', 'Hundred focus blocks', 'Finish 100 blocks', s.focus.length >= 100),
    a('thirty-days', 'Thirty days', 'Complete a 30-day challenge', challengeDays(s).some((n) => n >= 30)),
  ];
}

export const XP = {
  block: 40, focus: 10, session: 100, record: 25, achievement: 150,
  breath: 15, breakSet: 15, habit: 10, gratitude: 5, challenge: 10,
} as const;

export function totalXp(s: State): number {
  let xp = 0;
  for (const t of s.tasks) if (t.done) xp += t.blocks * XP.block;
  xp += s.focus.length * XP.focus + s.breaths.length * XP.breath + s.breakSets.length * XP.breakSet;
  xp += s.workouts.length * XP.session;
  for (const hits of allRecords(s.workouts).values()) xp += hits.length * XP.record;
  xp += achievements(s).filter((a) => a.got).length * XP.achievement;
  for (const day of activeDays(s)) xp += habitCount(s, day) * XP.habit;
  for (const day of Object.keys(s.gratitude)) xp += gratitudeCount(s, day) * XP.gratitude;
  return xp + challengeDays(s).reduce((a, n) => a + n, 0) * XP.challenge;
}

function activeDays(s: State): Set<Day> {
  const l = logged(s);
  return new Set([...Object.keys(s.habits), ...l.train, ...l.focus, ...l.breathe]);
}

/** Level 1 costs 200 XP, each next one 80 more. */
export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1, need = 200, into = xp;
  while (into >= need) { into -= need; level++; need += 80; }
  return { level, into, need };
}

export type Tier = 'emerald' | 'sapphire' | 'ruby' | 'amethyst' | 'onyx' | 'goat';
export const TIERS: { id: Tier; name: string; from: number }[] = [
  { id: 'emerald', name: 'Emerald', from: 0 },
  { id: 'sapphire', name: 'Sapphire', from: 150 },
  { id: 'ruby', name: 'Ruby', from: 320 },
  { id: 'amethyst', name: 'Amethyst', from: 500 },
  { id: 'onyx', name: 'Onyx', from: 700 },
  { id: 'goat', name: 'Goat', from: 880 },
];

export interface Signal { name: string; score: number; goal: string }
export interface League {
  tier: Tier; name: string; points: number; toNext: number; next: string | null; share: number; signals: Signal[];
}

const WINDOW = 42;
export function league(s: State, today: Day): League {
  const days = Array.from({ length: WINDOW }, (_, i) => addDays(today, -i));
  const rate = (perWeek: number, test: (d: Day) => boolean) =>
    Math.round(Math.min(1, days.filter(test).length / (perWeek * 6)) * 100);
  const doneTasks = new Set(s.tasks.filter((t) => t.done).map((t) => t.day));
  const signals: Signal[] = [
    { name: 'Tasks', goal: '5 days a week', score: rate(5, (d) => doneTasks.has(d)) },
    { name: 'Focus', goal: '5 days a week', score: rate(5, (d) => habitDone(s, 'focus', d)) },
    { name: 'Training', goal: '4 days a week', score: rate(4, (d) => habitDone(s, 'train', d)) },
    { name: 'Breathing', goal: 'Every day', score: rate(7, (d) => habitDone(s, 'breathe', d)) },
    { name: 'Reading', goal: 'Every day', score: rate(7, (d) => habitDone(s, 'read', d)) },
    { name: 'Screen time', goal: 'Every day', score: rate(7, (d) => habitDone(s, 'screen', d)) },
    { name: 'Sleep', goal: 'Every day', score: rate(7, (d) => habitDone(s, 'sleep', d)) },
    { name: 'Gratitude', goal: 'Every day', score: rate(7, (d) => gratitudeCount(s, d) > 0) },
  ];
  const points = Math.round(signals.reduce((n, x) => n + x.score, 0) / signals.length * 10);
  const i = TIERS.findLastIndex((t) => points >= t.from);
  const tier = TIERS[i], next = TIERS[i + 1];
  const share = next ? (points - tier.from) / (next.from - tier.from) : 1;
  const division = next ? ['III', 'II', 'I'][Math.min(2, Math.floor(share * 3))] : '';
  return {
    tier: tier.id, name: `${tier.name} ${division}`.trim(), points, share, signals,
    toNext: next ? next.from - points : 0, next: next?.name ?? null,
  };
}
