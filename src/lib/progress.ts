/** XP, levels, habits, achievements and league. All derived, so undoing a thing removes its XP. */
import { addDays } from './date';
import { allRecords } from './history';
import type { Day, State, Task } from './types';

/** Focus blocks that fill the habit alone. */
export const FOCUS_GOAL = 4;

interface Logged { train: Set<Day>; focus: Set<Day>; breathe: Set<Day>; anyFocus: Set<Day> }
const cache = new WeakMap<State, Logged>();
function logged(s: State): Logged {
  let l = cache.get(s);
  if (!l) {
    const blocks = new Map<Day, number>();
    for (const f of s.focus) blocks.set(f.day, (blocks.get(f.day) ?? 0) + 1);
    l = {
      train: new Set(s.workouts.map((w) => w.day)),
      focus: new Set([...blocks].filter(([, n]) => n >= FOCUS_GOAL).map(([day]) => day)),
      anyFocus: new Set(blocks.keys()),
      breathe: new Set(s.breaths.map((b) => b.day)),
    };
    cache.set(s, l);
  }
  return l;
}

/** A choice made by hand wins over the logs. */
export function habitDone(s: State, id: string, day: Day): boolean {
  const manual = s.habits[day]?.[id];
  if (manual !== undefined) return manual;
  return id === 'train' || id === 'focus' || id === 'breathe' ? logged(s)[id].has(day) : false;
}

/** Turns a habit over. A choice is kept only when it differs from the logs, so an undone tap leaves no trace. */
export function toggleHabit(s: State, id: string, day: Day): void {
  const on = habitDone(s, id, day), own = (s.habits[day] ??= {});
  delete own[id];
  if (habitDone(s, id, day) === on) own[id] = !on;
}

export const habitCount = (s: State, day: Day): number => s.habitList.filter((h) => habitDone(s, h.id, day)).length;

/** Two habits of three keep the streak: 4 of 6, 11 of 16. */
export const habitGoal = (s: State): number => Math.ceil(s.habitList.length * 2 / 3);

/** Days in a row with enough habits. Today only adds, it never breaks the streak. */
export function streak(s: State, today: Day): number {
  const goal = Math.max(1, habitGoal(s));
  let day = habitCount(s, today) >= goal ? today : addDays(today, -1);
  let n = 0;
  while (habitCount(s, day) >= goal) { n++; day = addDays(day, -1); }
  return n;
}

/** Every habit kept that day, even one since taken off the list: editing the list never costs XP. */
const keptCount = (s: State, day: Day): number =>
  [...new Set(['train', 'focus', 'breathe', ...Object.keys(s.habits[day] ?? {})])].filter((id) => habitDone(s, id, day)).length;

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
  for (const day of activeDays(s)) xp += keptCount(s, day) * XP.habit;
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
  const has = (id: string) => s.habitList.some((h) => h.id === id);
  // A habit taken off the list no longer weighs on the league.
  const own = (id: string, name: string): Signal[] => (has(id) ? [{ name, goal: 'Every day', score: rate(7, (d) => habitDone(s, id, d)) }] : []);
  const signals: Signal[] = [
    { name: 'Tasks', goal: '5 days a week', score: rate(5, (d) => doneTasks.has(d)) },
    { name: 'Focus', goal: '5 days a week', score: rate(5, (d) => s.habits[d]?.focus ?? logged(s).anyFocus.has(d)) },
    { name: 'Training', goal: '4 days a week', score: rate(4, (d) => habitDone(s, 'train', d)) },
    { name: 'Breathing', goal: 'Every day', score: rate(7, (d) => habitDone(s, 'breathe', d)) },
    ...own('read', 'Reading'),
    ...own('screen', 'Screen time'),
    ...own('sleep', 'Sleep'),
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
