/** Focus blocks tied to a task, then a break with a short set. */
import { useEffect, useState } from 'preact/hooks';
import { elapsed, pause, resume, running } from '../lib/clock';
import { mmss, toDay } from '../lib/date';
import { ring, unlockSound, useWakeLock } from '../lib/device';
import { keepFocus, useNow, useToday } from '../lib/hooks';
import { XP } from '../lib/progress';
import { getState, newId, update, useStore } from '../lib/store';
import type { FocusTimer } from '../lib/types';
import { Choice, Confirm, Ring, Screen, Section, toast } from '../ui/parts';

const SETS = ['15 push-ups', '20 squats', '30 s plank', '10 slow lunges a side', '10 push-ups, slow'];
const left = (t: FocusTimer, now: number) => t.minutes * 60 - elapsed(t.clock, now) / 1000;

/** Logs the block and opens the break. Safe to call twice: the block id is the guard. */
export function endBlock(now: number): void {
  const t = getState().focusTimer;
  if (!t || t.phase !== 'work') return;
  const minutes = Math.min(t.minutes, Math.round(elapsed(t.clock, now) / 60_000));
  // The block may have ended while the phone slept.
  const over = Math.max(0, -left(t, now)) * 1000;
  const rest = t.minutes >= 50 ? 10 : 5;
  update((d) => {
    d.focus.push({ id: t.id, day: toDay(now - over), minutes, title: t.title, taskId: t.taskId });
    // Back long after the end: the break is over too.
    d.focusTimer = over >= rest * 60_000 ? null : { ...t, id: newId(), phase: 'break', minutes: rest, clock: running(now) };
  });
  ring(true);
  toast(`Block logged, ${minutes} min, +${XP.focus} XP`);
}

/** Runs on every screen, so a block ends even while you look elsewhere. */
export function FocusWatcher() {
  const t = useStore().focusTimer;
  const on = !!t && t.clock.startedAt !== null;
  const now = useNow(on, 500);
  const over = on && left(t, now) <= 0;
  useEffect(() => {
    if (!over || !t) return;
    if (t.phase === 'work') endBlock(Date.now());
    else { ring(); update((d) => { d.focusTimer = null; }); toast('Break over. Ready for the next block?'); }
  }, [over, t?.id]);
  return null;
}

export function Focus() {
  const s = useStore();
  return s.focusTimer ? <Running t={s.focusTimer} /> : <Setup />;
}

/** Picked instead of a task: the block counts, but for no task. */
const FREE = 'free';

function Setup() {
  const s = useStore(), today = useToday();
  const tasks = s.tasks.filter((t) => t.day === today && !t.done);
  const [minutes, setMinutes] = useState(25), [picked, setPicked] = useState<string | null>(null);
  const task = picked === FREE ? undefined : tasks.find((t) => t.id === picked) ?? tasks[0];
  const logs = s.focus.filter((f) => f.day === today);
  const start = () => {
    unlockSound();
    update((d) => {
      d.focusTimer = {
        id: newId(), phase: 'work', minutes, title: task?.title ?? 'Deep work', taskId: task?.id ?? null, clock: running(Date.now()),
      };
    });
  };
  return (
    <Screen title="Focus" kicker="One thing at a time">
      <Choice label="Block length" value={minutes} onChange={setMinutes}
        options={[25, 50, 60].map((m) => ({ value: m, text: `${m} min` }))} />
      <Section title="Work on">
        {tasks.length ? (
          <fieldset class="card pick">
            <legend class="sr">Task for this block</legend>
            {tasks.map((t) => (
              <label key={t.id}>
                <input type="radio" name="task" class="chk" checked={t.id === task?.id} onChange={() => setPicked(t.id)} />
                <span class="grow">{t.title}</span>
                <span class="muted sm num">{s.focus.filter((f) => f.taskId === t.id).length} / {t.blocks}</span>
              </label>
            ))}
            <label>
              <input type="radio" name="task" class="chk" checked={!task} onChange={() => setPicked(FREE)} />
              <span class="grow">Something else</span>
            </label>
          </fieldset>
        ) : <p class="card muted">No open task today. Start a free block, or <a href="#/daily">add your three tasks</a>.</p>}
      </Section>
      <button class="btn primary wide" onClick={start}>Start {minutes} minutes</button>
      <Section title="Today" aside={logs.length ? `${logs.reduce((n, f) => n + f.minutes, 0)} min` : ''}>
        {logs.length ? (
          <ul class="list">{logs.map((f) => <li key={f.id}><span class="grow">{f.title}</span><span class="lilac sm num">{f.minutes} min</span></li>)}</ul>
        ) : <p class="card muted">Your finished blocks show up here.</p>}
      </Section>
    </Screen>
  );
}

function Running({ t }: { t: FocusTimer }) {
  const s = useStore();
  const on = t.clock.startedAt !== null;
  const now = useNow(on);
  const [asking, setAsking] = useState(false);
  useWakeLock(on);
  const seconds = Math.max(0, left(t, now));
  const work = t.phase === 'work';
  const task = s.tasks.find((x) => x.id === t.taskId);
  const nth = s.focus.filter((f) => t.taskId !== null && f.taskId === t.taskId).length + (work ? 1 : 0);
  const set = SETS[s.focus.length % SETS.length];
  const toggle = () => update((d) => {
    const c = d.focusTimer!;
    c.clock = on ? pause(c.clock, Date.now()) : resume(c.clock, Date.now());
  });
  const finish = () => {
    // Under 5 minutes is a false start, not a block.
    if (elapsed(t.clock, Date.now()) < 300_000) setAsking(true); else endBlock(Date.now());
  };
  return (
    <Screen key={t.id} title={work ? t.title : 'Take a break'} kicker={task ? `Block ${nth} of ${Math.max(nth, task.blocks)}` : 'Free block'}>
      <Ring share={1 - seconds / (t.minutes * 60)}>
        <p class="clock serif" role="timer">{mmss(Math.ceil(seconds))}</p>
        <p class="muted sm">{on ? `of ${t.minutes} minutes` : 'Paused'}</p>
      </Ring>
      {work ? (
        <>
          <div class="card"><p>Phone face down</p><p class="muted sm">The time stays right if the screen locks. The bell needs the screen on.</p></div>
          <div class="row">
            <button class="btn ghost" onClick={toggle}>{on ? 'Pause' : 'Resume'}</button>
            <button class="btn primary" onClick={finish}>Finish block</button>
          </div>
        </>
      ) : (
        <>
          <div class="card spread">
            <div><p>{set}, then water</p><p class="muted sm">+{XP.breakSet} XP</p></div>
            {s.breakSets.some((b) => b.id === t.id) ? <p class="lilac">Done</p> : (
              <button class="btn ghost" onClick={() => { update((d) => { d.breakSets.push({ id: t.id, day: toDay() }); }); keepFocus('h1'); }}>I did it</button>
            )}
          </div>
          <button class="btn primary wide" onClick={() => {
            // A double tap on Finish block must not end the break too.
            if (elapsed(t.clock, Date.now()) > 500) update((d) => { d.focusTimer = null; });
          }}>End break</button>
        </>
      )}
      {asking && <Confirm title="Stop this block?" text="Under 5 minutes, it will not be logged." action="Stop block"
        onYes={() => update((d) => { d.focusTimer = null; })} onClose={() => setAsking(false)} />}
    </Screen>
  );
}
