/** The six routines, read from the user's Hevy account. Core left Push D1, legs became two. */
import type { Metric } from './types';

export interface Exercise { name: string; metric: Metric; hint?: string }

export const EXERCISES: Record<string, Exercise> = {
  'ab-wheel': { name: 'Ab wheel', metric: 'reps' },
  'hanging-leg-raise': { name: 'Hanging leg raise', metric: 'reps' },
  'dead-bug': { name: 'Dead bug', metric: 'reps' },
  'oblique-crunch': { name: 'Oblique crunch', metric: 'reps' },
  plank: { name: 'Plank', metric: 'time' },
  'side-plank': { name: 'Side plank', metric: 'time', hint: 'Each side. Log the shorter one.' },
  'chest-dip': { name: 'Chest dip', metric: 'reps' },
  'push-up': { name: 'Push-up', metric: 'reps' },
  'band-shoulder-press': { name: 'Band shoulder press', metric: 'reps' },
  'muscle-up': { name: 'Muscle-up', metric: 'reps' },
  'band-triceps-extension': { name: 'Band triceps extension', metric: 'reps' },
  skullcrusher: { name: 'Barbell skullcrusher', metric: 'weight' },
  'close-grip-push-up': { name: 'Close-grip push-up', metric: 'reps' },
  'pull-up-iso': { name: 'Pull-up + iso hold', metric: 'reps' },
  'supinated-pull-up': { name: 'Supinated pull-up', metric: 'reps' },
  'inverted-row': { name: 'Inverted row', metric: 'reps' },
  'neutral-pull-up': { name: 'Neutral-grip pull-up, tempo', metric: 'reps' },
  superman: { name: 'Superman', metric: 'reps' },
  'pull-up-bar-dip': { name: 'Pronated pull-up + bar dip', metric: 'reps', hint: 'Count one pull-up plus one dip as one rep.' },
  'triceps-dip': { name: 'Triceps dip', metric: 'reps' },
  'bodyweight-squat': { name: 'Bodyweight squat', metric: 'reps' },
  'step-up': { name: 'Step-up', metric: 'reps' },
  'bulgarian-split-squat': { name: 'Bulgarian split squat, dumbbell', metric: 'weight' },
  'heel-elevated-squat': { name: 'Heel-elevated squat', metric: 'reps' },
  'jumping-lunge': { name: 'Jumping lunge', metric: 'reps' },
  'band-squat': { name: 'Band squat', metric: 'reps' },
  'smith-squat': { name: 'Smith squat', metric: 'weight' },
  'smith-hip-thrust': { name: 'Smith hip thrust', metric: 'weight' },
  'machine-squat': { name: 'Machine squat', metric: 'weight' },
  'leg-extension': { name: 'Leg extension', metric: 'weight' },
  'single-leg-extension': { name: 'Single-leg extension', metric: 'weight' },
  'lying-leg-curl': { name: 'Lying leg curl', metric: 'weight' },
  'leg-press': { name: 'Leg press', metric: 'weight' },
  'calf-press': { name: 'Calf press', metric: 'weight' },
};

export interface Planned { ex: string; sets: number; min: number; max: number; pair: string | null }
export interface Routine { id: string; name: string; summary: string; items: Planned[] }

const item = (ex: string, sets: number, min: number, max = min, pair: string | null = null): Planned =>
  ({ ex, sets, min, max, pair });

/** Plank times are ours: Hevy gave three sets and no duration. */
export const CORE: Routine = {
  id: 'core',
  name: 'Warm-up & Core',
  summary: '5 min of rope or bike, then abs',
  items: [
    item('ab-wheel', 3, 10, 12),
    item('hanging-leg-raise', 3, 10, 12),
    item('dead-bug', 3, 15, 20),
    item('oblique-crunch', 3, 10),
    item('plank', 3, 45),
    item('side-plank', 3, 30),
  ],
};

/** In rotation order: the app proposes the one after the last session. */
export const MAIN: Routine[] = [
  {
    id: 'push', name: 'Goated Push D1', summary: 'Chest, shoulders, triceps',
    items: [
      item('chest-dip', 5, 10, 15), item('push-up', 5, 10, 15), item('band-shoulder-press', 5, 10, 15),
      item('muscle-up', 5, 1, 5), item('band-triceps-extension', 5, 10, 15), item('skullcrusher', 5, 10, 12),
      item('close-grip-push-up', 5, 8, 10),
    ],
  },
  {
    id: 'pull', name: 'Goated Pull session', summary: 'Back and biceps',
    items: [
      item('pull-up-iso', 5, 8, 10), item('supinated-pull-up', 5, 8, 12), item('inverted-row', 5, 10, 15),
      item('neutral-pull-up', 5, 8, 10), item('superman', 4, 20, 30),
    ],
  },
  {
    id: 'superset', name: 'Goated SuperSET', summary: 'Push and pull, back to back',
    items: [
      item('pull-up-bar-dip', 5, 8, 12),
      item('supinated-pull-up', 5, 8, 12, 'A'), item('chest-dip', 5, 10, 15, 'A'),
      item('inverted-row', 5, 15, 20, 'B'), item('push-up', 5, 12, 20, 'B'),
      item('neutral-pull-up', 5, 10, 15, 'C'), item('triceps-dip', 5, 8, 12, 'C'),
    ],
  },
  {
    id: 'legs-bodyweight', name: 'Legs, bodyweight', summary: 'Plyometrics and volume',
    items: [
      item('bodyweight-squat', 4, 50, 60), item('step-up', 5, 10, 15), item('bulgarian-split-squat', 5, 15, 20),
      item('heel-elevated-squat', 5, 15, 20), item('jumping-lunge', 5, 10, 12), item('band-squat', 5, 8),
    ],
  },
  {
    id: 'legs-machines', name: 'Legs, machines', summary: 'Strength, from the Smith squat',
    items: [
      item('smith-squat', 5, 8, 12), item('smith-hip-thrust', 5, 8, 12), item('machine-squat', 5, 8, 12),
      item('leg-extension', 5, 6, 8), item('single-leg-extension', 5, 6, 8), item('lying-leg-curl', 5, 6),
      item('leg-press', 5, 8, 10), item('calf-press', 5, 12, 15),
    ],
  },
];

export const ROUTINES: Routine[] = [CORE, ...MAIN];
export const routineById = (id: string): Routine | undefined => ROUTINES.find((r) => r.id === id);
export const exercise = (id: string): Exercise => EXERCISES[id] ?? { name: id, metric: 'reps' };
export const setCount = (r: Routine): number => r.items.reduce((n, i) => n + i.sets, 0);

/** Rough length: 40 s of work per set, plus its rest. */
export function estimateMinutes(r: Routine): number {
  const seconds = r.items.reduce((n, i) => n + i.sets * (40 + (r.id === 'core' ? 45 : i.pair ? 45 : 90)), 0);
  return Math.round((seconds + (r.id === 'core' ? 300 : 0)) / 300) * 5;
}

export function targetText(ex: string, min: number, max: number): string {
  const range = min === max ? `${min}` : `${min}–${max}`;
  return exercise(ex).metric === 'time' ? `${range} s` : `${range} reps`;
}
