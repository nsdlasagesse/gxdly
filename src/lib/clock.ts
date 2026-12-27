/** Pure timer maths: clocks, and what an EMOM, AMRAP or Tabata shows at a given moment. */
import type { Clock, State, TimerMode } from './types';

export const idle = (): Clock => ({ startedAt: null, acc: 0 });
export const running = (now: number): Clock => ({ startedAt: now, acc: 0 });
export const elapsed = (c: Clock, now: number): number =>
  c.acc + (c.startedAt === null ? 0 : Math.max(0, now - c.startedAt));
export const pause = (c: Clock, now: number): Clock => ({ startedAt: null, acc: elapsed(c, now) });
export const resume = (c: Clock, now: number): Clock =>
  c.startedAt === null ? { startedAt: now, acc: c.acc } : c;

export interface RoundView {
  label: string;
  /** Seconds to show. */
  seconds: number;
  done: boolean;
  /** Changes at each round or phase, so the app knows when to ring. */
  cue: string;
}

export function roundView(mode: TimerMode, rounds: State['timerRounds'], ms: number): RoundView {
  const s = ms / 1000;
  if (mode === 'stopwatch') return { label: 'Elapsed', seconds: Math.floor(s), done: false, cue: 'go' };
  const total = mode === 'tabata' ? rounds.tabata * 30 : rounds[mode] * 60;
  if (s >= total) return { label: 'Done', seconds: 0, done: true, cue: 'done' };
  if (mode === 'amrap') return { label: `Of ${rounds.amrap} minutes`, seconds: Math.ceil(total - s), done: false, cue: 'go' };
  const length = mode === 'emom' ? 60 : 30;
  const round = Math.floor(s / length) + 1;
  const into = s % length;
  if (mode === 'emom') {
    return { label: `Minute ${round} of ${rounds.emom}`, seconds: Math.ceil(60 - into), done: false, cue: `r${round}` };
  }
  const work = into < 20;
  return {
    label: `${work ? 'Work' : 'Rest'}, round ${round} of ${rounds.tabata}`,
    seconds: Math.ceil(work ? 20 - into : 30 - into),
    done: false,
    cue: `r${round}${work ? 'w' : 'b'}`,
  };
}
