/** Shape of everything Gxdly saves on the phone. Give a new field an empty default in schema.ts.
 * Never bump `version` without a migration: saved data and backups would become unreadable. */

export type Day = string; // local date, YYYY-MM-DD
export type Metric = 'reps' | 'time' | 'weight';
/** The owner's own list. Some ids are fixed: see defaults.ts. */
export interface Habit { id: string; name: string; detail: string; group: string }
/** A text to read each day, one paragraph per line. */
export interface Part { title: string; note: string; lines: string[] }
export type CardioKind = 'rope' | 'bike';
export type BreathKind = 'box' | 'wimhof' | 'meditation';
export type TimerMode = 'emom' | 'amrap' | 'tabata' | 'stopwatch';

export interface Task { id: string; day: Day; title: string; blocks: number; done: boolean }
export interface FocusLog { id: string; day: Day; minutes: number; title: string; taskId: string | null }
export interface BreathLog { id: string; day: Day; kind: BreathKind }
export interface BreakSet { id: string; day: Day }

/** `value` is reps, or seconds for a hold. `kg` is 0 without load. */
export interface SetLog { value: number; kg: number; done: boolean }
export interface Entry {
  ex: string;
  core: boolean;
  min: number;
  max: number;
  /** Exercises sharing a pair key alternate set by set. */
  pair: string | null;
  sets: SetLog[];
}
export interface Cardio { kind: CardioKind; seconds: number }
export interface Workout {
  id: string;
  routine: string;
  day: Day;
  startedAt: number;
  finishedAt: number;
  cardio: Cardio | null;
  entries: Entry[];
}

/** A clock stores when it started, never a counter: it stays right after the phone sleeps. */
export interface Clock { startedAt: number | null; acc: number }

export interface Position { entry: number; set: number }
export interface Live {
  id: string;
  routine: string;
  startedAt: number;
  lastLogAt: number;
  stage: 'cardio' | 'sets';
  cardioKind: CardioKind;
  cardioClock: Clock;
  cardio: Cardio | null;
  entries: Entry[];
  cur: Position | null;
  restEndsAt: number | null;
}

export interface FocusTimer {
  id: string;
  phase: 'work' | 'break';
  minutes: number;
  title: string;
  taskId: string | null;
  clock: Clock;
}
/** A running meditation. It ends by itself, even if the phone closed the app. */
export interface Sitting { id: string; minutes: number; startedAt: number }
export interface RoundTimer { mode: TimerMode; clock: Clock }
export interface Challenge { title: string; start: Day; days: Record<Day, true> }
export interface PlanBlock { id: string; weekday: number; start: number; end: number; label: string }

export type ScanKey =
  | 'weight' | 'fat' | 'muscle' | 'bone' | 'functional' | 'bmr' | 'legScore' | 'score' | 'cell'
  | `${'muscle' | 'fat'}${'Trunk' | 'ArmL' | 'ArmR' | 'LegL' | 'LegR'}`;
/** One reading of a smart scale. Weight, fat and muscle are always there. */
export interface Scan { id: string; day: Day; v: Partial<Record<ScanKey, number>> }

export interface State {
  version: 1;
  tasks: Task[];
  /** Hand-made choices. Without one, train, focus and breathe follow the logs. */
  habits: Record<Day, Record<string, boolean>>;
  habitList: Habit[];
  reading: Part[];
  gratitude: Record<Day, string[]>;
  focus: FocusLog[];
  breaths: BreathLog[];
  breakSets: BreakSet[];
  workouts: Workout[];
  live: Live | null;
  focusTimer: FocusTimer | null;
  sitting: Sitting | null;
  timer: RoundTimer;
  timerRounds: { emom: number; amrap: number; tabata: number };
  counter: number;
  challenge: Challenge | null;
  /** Stopped or finished challenges: what was kept still counts. */
  pastChallenges: Challenge[];
  alterEgo: { name: string; traits: string };
  plan: PlanBlock[];
  scans: Scan[];
  settings: { sound: boolean };
}
