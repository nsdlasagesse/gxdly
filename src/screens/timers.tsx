/** EMOM, AMRAP, Tabata, stopwatch and the rep counter. */
import { useEffect, useRef } from 'preact/hooks';
import { elapsed, idle, pause, resume, roundView } from '../lib/clock';
import { mmss } from '../lib/date';
import { ring, unlockSound, useWakeLock } from '../lib/device';
import { useNow } from '../lib/hooks';
import { update, useStore } from '../lib/store';
import type { TimerMode } from '../lib/types';
import { Icon } from '../ui/icons';
import { Screen, Section, Stepper } from '../ui/parts';

const MODES: { id: TimerMode; name: string }[] = [
  { id: 'emom', name: 'EMOM' }, { id: 'amrap', name: 'AMRAP' }, { id: 'tabata', name: 'Tabata' }, { id: 'stopwatch', name: 'Stopwatch' },
];

/** Rings on every screen, so an EMOM keeps going while you look elsewhere. */
export function TimerWatcher() {
  const s = useStore(), { mode, clock } = s.timer, on = clock.startedAt !== null;
  const now = useNow(on, 200);
  const view = roundView(mode, s.timerRounds, elapsed(clock, now));
  useWakeLock(on);
  const cue = useRef(view.cue);
  useEffect(() => {
    if (cue.current !== view.cue && on) ring(view.done);
    cue.current = view.cue;
    if (view.done && on) update((d) => { d.timer.clock = pause(d.timer.clock, Date.now()); });
  }, [view.cue, on]);
  return null;
}

export function Timers() {
  const s = useStore(), { mode, clock } = s.timer, r = s.timerRounds;
  const on = clock.startedAt !== null, fresh = !on && clock.acc === 0;
  const now = useNow(on, 200);
  const view = roundView(mode, r, elapsed(clock, now));
  const detail: Record<TimerMode, string> = {
    emom: `Every minute, ${r.emom} rounds`, amrap: `Max rounds, ${r.amrap} min`, tabata: `20 s on, 10 s off, ${r.tabata} rounds`, stopwatch: 'Free timing',
  };
  return (
    <Screen title="Timers" back="train">
      <fieldset class="modes" disabled={!fresh && !view.done}>
        <legend class="sr">Timer</legend>
        {MODES.map((m) => (
          <label key={m.id}>
            <input type="radio" name="mode" checked={m.id === mode} onChange={() => update((d) => { d.timer = { mode: m.id, clock: idle() }; })} />
            <span><span class="serif n">{m.name}{m.id === mode && <Icon name="check" size={18} />}</span><span class="muted sm">{detail[m.id]}</span></span>
          </label>
        ))}
      </fieldset>
      <div class="card center">
        {fresh && mode !== 'stopwatch'
          ? <Stepper label={mode === 'amrap' ? 'minutes' : 'rounds'} unit={mode === 'amrap' ? 'min' : 'rounds'} min={1} max={60} value={r[mode]}
              onChange={(v) => update((d) => { d.timerRounds[mode] = v; })} />
          : <p class="muted sm" role="status">{view.label}</p>}
        <p class="clock serif" role="timer">{mmss(view.seconds)}</p>
        <div class="row">
          <button class="btn ghost" disabled={fresh} onClick={() => update((d) => { d.timer.clock = idle(); })}>Reset</button>
          <button class="btn primary" disabled={view.done} onClick={() => {
            unlockSound();
            update((d) => { d.timer.clock = on ? pause(d.timer.clock, Date.now()) : resume(d.timer.clock, Date.now()); });
            if (fresh) ring();
          }}>{on ? 'Pause' : fresh ? 'Start' : 'Resume'}</button>
        </div>
      </div>
      <Section title="Rep counter">
        <div class="card spread">
          <p class="serif count" role="status">{s.counter}</p>
          <button class="btn ghost" disabled={!s.counter} onClick={() => update((d) => { d.counter = 0; })}>Zero</button>
          <button class="btn ghost round" aria-label="Remove one rep" disabled={!s.counter} onClick={() => update((d) => { d.counter--; })}>−1</button>
          <button class="btn primary round large" aria-label="Add one rep" onClick={() => update((d) => { d.counter++; })}>+1</button>
        </div>
      </Section>
      <p class="muted sm">The bell rings while the screen is on.</p>
    </Screen>
  );
}
