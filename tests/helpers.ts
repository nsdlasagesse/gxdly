/** Shared builders for the tests. */
import type { Entry, Workout } from '../src/lib/types';

export const entry = (ex: string, values: number[], more: Partial<Entry> = {}): Entry => ({
  ex, core: false, min: 8, max: 12, pair: null, sets: values.map((value) => ({ value, kg: 0, done: true })), ...more,
});
export const workout = (id: string, day: string, entries: Entry[], routine = 'push'): Workout => {
  const startedAt = new Date(`${day}T18:00`).getTime();
  return { id, routine, day, startedAt, finishedAt: startedAt + 45 * 60_000, cardio: null, entries };
};
