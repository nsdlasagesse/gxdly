/** Local calendar days as YYYY-MM-DD strings, and small label helpers. */
import type { Day } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDay(at: number | Date = Date.now()): Day {
  const d = new Date(at);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon avoids any slip when the clocks change. */
export function fromDay(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(day: Day, n: number): Day {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

/** Monday is 0. */
export const weekday = (day: Day): number => (fromDay(day).getDay() + 6) % 7;

export function weekOf(day: Day): Day[] {
  const monday = addDays(day, -weekday(day));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / 86_400_000);
}

export const longDate = (day: Day): string =>
  fromDay(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export const shortDate = (day: Day): string =>
  fromDay(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** 75 becomes "1:15". */
export function mmss(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}

/** Minutes after midnight, as "06:30". */
export const hhmm = (minutes: number): string => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
