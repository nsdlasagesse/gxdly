/** Shape of everything Gxdly saves on the phone. Bump `version` when it changes. */

export type Day = string; // local date, YYYY-MM-DD
export type Metric = 'reps' | 'time' | 'weight';
export type HabitId = 'train' | 'focus' | 'breathe' | 'read' | 'screen' | 'sleep';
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
export interface RoundTimer { mode: TimerMode; clock: Clock }
export interface Challenge { title: string; start: Day; days: Record<Day, true> }
export interface PlanBlock { id: string; weekday: number; start: number; end: number; label: string }

export interface State {
  version: 1;
  tasks: Task[];
  /** Hand-made choices. Without one, Train, Focus and Breathe follow the logs. */
  habits: Record<Day, Partial<Record<HabitId, boolean>>>;
  gratitude: Record<Day, string[]>;
  focus: FocusLog[];
  breaths: BreathLog[];
  breakSets: BreakSet[];
  workouts: Workout[];
  live: Live | null;
  focusTimer: FocusTimer | null;
  timer: RoundTimer;
  timerRounds: { emom: number; amrap: number; tabata: number };
  counter: number;
  challenge: Challenge | null;
  /** Stopped or finished challenges: what was kept still counts. */
  pastChallenges: Challenge[];
  alterEgo: { name: string; traits: string };
  plan: PlanBlock[];
  settings: { sound: boolean };
}
