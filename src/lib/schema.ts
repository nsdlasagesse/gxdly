/** Empty state, and a strict reader for saved data and backup files. */
import { idle } from './clock';
import { HABITS, READING } from './defaults';
import type { State } from './types';

export const emptyState = (): State => ({
  version: 1,
  tasks: [], habits: {}, habitList: structuredClone(HABITS), reading: structuredClone(READING), gratitude: {}, focus: [], breaths: [], breakSets: [], workouts: [],
  live: null, focusTimer: null, sitting: null,
  timer: { mode: 'emom', clock: idle() },
  timerRounds: { emom: 10, amrap: 12, tabata: 8 },
  counter: 0, challenge: null, pastChallenges: [],
  alterEgo: { name: 'The Goat', traits: 'Calm, precise, keeps every promise.' },
  plan: [], scans: [], settings: { sound: true },
});

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const bool: Check = (v) => typeof v === 'boolean';
const day: Check = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const oneOf = (...all: unknown[]): Check => (v) => all.includes(v);
const nil = (c: Check): Check => (v) => v === null || c(v);
const list = (c: Check): Check => (v) => Array.isArray(v) && v.every(c);
const obj = (shape: Record<string, Check>): Check => (v) =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
  && Object.entries(shape).every(([k, c]) => c((v as Record<string, unknown>)[k]));
const byDay = (c: Check): Check => (v) =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.entries(v).every(([k, x]) => day(k) && c(x));

const clock = obj({ startedAt: nil(num), acc: num });
const cardioKind = oneOf('rope', 'bike');
const cardio = nil(obj({ kind: cardioKind, seconds: num }));
const entry = obj({
  ex: str, core: bool, min: num, max: num, pair: nil(str),
  sets: list(obj({ value: num, kg: num, done: bool })),
});

const challenge = obj({ title: str, start: day, days: byDay(oneOf(true)) });

const shape: Record<keyof State, Check> = {
  version: oneOf(1),
  tasks: list(obj({ id: str, day, title: str, blocks: num, done: bool })),
  habits: byDay((v) => typeof v === 'object' && v !== null && Object.values(v).every(bool)),
  habitList: list(obj({ id: str, name: str, detail: str, group: str })),
  reading: list(obj({ title: str, note: str, lines: list(str) })),
  gratitude: byDay(list(str)),
  focus: list(obj({ id: str, day, minutes: num, title: str, taskId: nil(str) })),
  breaths: list(obj({ id: str, day, kind: oneOf('box', 'wimhof', 'meditation') })),
  breakSets: list(obj({ id: str, day })),
  workouts: list(obj({ id: str, routine: str, day, startedAt: num, finishedAt: num, cardio, entries: list(entry) })),
  live: nil(obj({
    id: str, routine: str, startedAt: num, lastLogAt: num, stage: oneOf('cardio', 'sets'), cardioKind,
    cardioClock: clock, cardio, entries: list(entry), cur: nil(obj({ entry: num, set: num })), restEndsAt: nil(num),
  })),
  focusTimer: nil(obj({ id: str, phase: oneOf('work', 'break'), minutes: num, title: str, taskId: nil(str), clock })),
  sitting: nil(obj({ id: str, minutes: num, startedAt: num })),
  timer: obj({ mode: oneOf('emom', 'amrap', 'tabata', 'stopwatch'), clock }),
  timerRounds: obj({ emom: num, amrap: num, tabata: num }),
  counter: num,
  challenge: nil(challenge),
  pastChallenges: list(challenge),
  alterEgo: obj({ name: str, traits: str }),
  plan: list(obj({ id: str, weekday: num, start: num, end: num, label: str })),
  scans: list(obj({ id: str, day, v: (v) => obj({ weight: num, fat: num, muscle: num })(v) && Object.values(v as object).every(num) })),
  settings: obj({ sound: bool }),
};

/** Null when the text is not a Gxdly backup. Missing fields take their empty value. */
export function parseState(raw: string): State | null {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (typeof data !== 'object' || data === null || (data as State).version !== 1) return null;
  const merged = { ...emptyState(), ...data } as State;
  for (const key of Object.keys(shape) as (keyof State)[]) if (!shape[key](merged[key])) return null;
  const cur = merged.live?.cur;
  if (cur && !merged.live!.entries[cur.entry]?.sets[cur.set]) return null;
  merged.scans.sort((a, b) => a.day.localeCompare(b.day));
  merged.workouts.sort((a, b) => a.startedAt - b.startedAt);
  return merged;
}
