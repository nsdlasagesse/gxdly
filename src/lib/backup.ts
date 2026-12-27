/** What a backup holds, in words, and when the last one was made. */
import { count, shortDate, toDay } from './date';
import type { Day, State } from './types';

const KEY = 'gxdly-backup-day';

/** "12 workouts, 30 tasks and 2 scans, up to 4 Jan 2027". */
export function describe(s: State): string {
  const notes = Object.entries(s.gratitude).filter(([, l]) => l.some((x) => x.trim())).map(([day]) => day);
  const habits = Object.keys(s.habits);
  const parts = ([
    [s.workouts.length, 'workout'], [s.tasks.length, 'task'], [s.focus.length, 'focus block'], [s.breaths.length, 'breathing session'],
    [s.scans.length, 'body scan'], [notes.length, 'gratitude day'], [habits.length, 'habit day'],
  ] as const).filter(([n]) => n > 0).map(([n, name]) => count(n, name));
  if (!parts.length) return 'nothing logged yet';
  const days = [...[s.workouts, s.tasks, s.focus, s.breaths, s.scans].flatMap((l) => l.map((x) => x.day)), ...notes, ...habits];
  const last = days.reduce((a, b) => (a > b ? a : b));
  return `${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]}, up to ${shortDate(last)} ${last.slice(0, 4)}`;
}

export function noteBackup(): void {
  try { localStorage.setItem(KEY, toDay()); } catch { /* the file matters, not its date */ }
}
export function lastBackup(): Day | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
