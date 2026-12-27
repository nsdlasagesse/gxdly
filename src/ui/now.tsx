/** What is running, one tap away from every screen: a session, a block, a meditation or a timer. */
import { elapsed, roundView } from '../lib/clock';
import { mmss } from '../lib/date';
import { useNow } from '../lib/hooks';
import { routineById } from '../lib/routines';
import { useStore } from '../lib/store';
import { Icon } from './icons';

/** `inline` places it in the page, for the session screen that has no tabs. */
export function NowBar({ path, inline }: { path: string; inline?: boolean }) {
  const s = useStore(), { live, focusTimer: f, sitting, timer } = s;
  const now = useNow(!!(live || f || sitting || timer.clock.startedAt), 500);
  const rest = live?.restEndsAt ? (live.restEndsAt - now) / 1000 : 0;
  const round = roundView(timer.mode, s.timerRounds, elapsed(timer.clock, now)), paused = timer.clock.startedAt === null;
  const running = [
    live && { to: 'train/live', text: routineById(live.routine)?.name, time: rest > 0 ? `Rest ${mmss(Math.ceil(rest))}` : 'Resume' },
    f && { to: 'focus', text: f.phase === 'work' ? f.title : 'Break', time: f.clock.startedAt === null ? 'Paused' : mmss(Math.ceil(f.minutes * 60 - elapsed(f.clock, now) / 1000)) },
    sitting && { to: 'rituals/meditation', text: 'Meditation', time: mmss(Math.ceil(sitting.minutes * 60 - (now - sitting.startedAt) / 1000)) },
    !(paused && (timer.clock.acc === 0 || round.done)) && { to: 'timers', text: 'Timer', time: paused ? 'Paused' : mmss(round.seconds) },
  ].filter((x) => !!x);
  // Train already shows its session at the top.
  const others = running.filter((x) => x.to !== path && !(x.to === 'train/live' && path === 'train'));
  if (!others.length) return null;
  return (
    <aside class={`nowbar ${inline ? 'inline' : ''}`} aria-label="Running now">
      {others.map((x) => (
        <a key={x.to} href={`#/${x.to}`}><i aria-hidden="true" /><span class="grow">{x.text}</span><span class="lilac num">{x.time}</span>
          {others.length === 1 && <Icon name="chevron" size={16} />}</a>
      ))}
    </aside>
  );
}
