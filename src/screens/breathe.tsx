/** Guided breathing: box, Wim Hof behind a safety step, and meditation. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { mmss, toDay } from '../lib/date';
import { ring, unlockSound, useWakeLock } from '../lib/device';
import { useNow } from '../lib/hooks';
import { goBack } from '../lib/nav';
import { XP } from '../lib/progress';
import { getState, newId, update, useStore } from '../lib/store';
import type { BreathKind } from '../lib/types';
import { Choice, Confirm, Ring, Screen, toast } from '../ui/parts';

function finish(kind: BreathKind): void {
  update((d) => { d.breaths.push({ id: newId(), day: toDay(), kind }); });
  ring(true);
  toast(`Well done, +${XP.breath} XP`);
  goBack('rituals');
}

const PHASES = ['Breathe in', 'Hold', 'Breathe out', 'Hold'];
const BOX_ROUNDS = 6;

export function Box() {
  const [from, setFrom] = useState<number | null>(null);
  const now = useNow(from !== null, 50);
  const s = from === null ? 0 : (now - from) / 1000;
  const phase = Math.floor(s / 4) % 4, round = Math.min(BOX_ROUNDS, Math.floor(s / 16) + 1), over = s >= BOX_ROUNDS * 16;
  useWakeLock(from !== null);
  useEffect(() => { if (over) finish('box'); }, [over]);
  useEffect(() => { if (from !== null && s > 0.5 && !over) ring(); }, [phase]);
  return (
    <Screen title="Box breathing" kicker={from === null ? '6 rounds, about 1½ min' : `Round ${round} of ${BOX_ROUNDS}`} back="rituals">
      <div class="box">
        <svg viewBox="-8 -8 176 176" aria-hidden="true">
          <rect class="trk" width="160" height="160" rx="28" pathLength={16} />
          <rect class="side" width="160" height="160" rx="28" pathLength={16} stroke-dashoffset={-phase * 4} />
          <rect class="dot" width="160" height="160" rx="28" pathLength={16} stroke-dashoffset={-(s % 16)} />
        </svg>
        <p class="serif" role="status">{from === null ? 'Ready' : PHASES[phase]}</p>
      </div>
      <p class="muted sm center-text">4 seconds a side. Follow the point.</p>
      <div class="card"><p>Sit tall, shoulders loose</p><p class="muted sm">Breathe through the nose, without forcing. Stop if you feel dizzy.</p></div>
      <button class={`btn wide ${from === null ? 'primary' : 'ghost'}`} onClick={() => { unlockSound(); setFrom(from === null ? Date.now() : null); }}>{from === null ? 'Start' : 'Stop'}</button>
    </Screen>
  );
}

/** Runs on every screen: a meditation is logged even if the phone closed the app meanwhile. */
export function SittingWatcher() {
  const sit = useStore().sitting, now = useNow(!!sit, 500);
  const ends = sit ? sit.startedAt + sit.minutes * 60_000 : 0, over = !!sit && now >= ends;
  useEffect(() => {
    if (!over || getState().sitting?.id !== sit!.id) return;
    update((d) => { d.breaths.push({ id: sit!.id, day: toDay(ends), kind: 'meditation' }); d.sitting = null; });
    ring(true);
    toast(`Meditation logged, +${XP.breath} XP`);
    if (location.hash === '#/rituals/meditation') goBack('rituals');
  }, [over]);
  return null;
}

export function Meditation() {
  const sit = useStore().sitting, from = sit?.startedAt ?? null;
  const [length, setMinutes] = useState(10), minutes = sit?.minutes ?? length;
  const now = useNow(from !== null);
  const total = minutes * 60, left = from === null ? total : Math.max(0, total - (now - from) / 1000);
  const [asking, setAsking] = useState(false);
  const stop = () => update((d) => { d.sitting = null; });
  useWakeLock(from !== null);
  return (
    <Screen title="Meditation" kicker="Sitting or lying, eyes closed" back="rituals">
      {from === null && <Choice label="Length" value={minutes} onChange={setMinutes} options={[5, 10, 15, 20].map((m) => ({ value: m, text: `${m} min` }))} />}
      <Ring share={1 - left / total}><p class="clock serif" role="timer">{mmss(Math.ceil(left))}</p><p class="muted sm">of {minutes} minutes</p></Ring>
      <div class="card"><p>Come back to the breath</p><p class="muted sm">Your mind will wander. Noticing it is the practice.</p></div>
      <div class="card"><p>A bell ends the session</p><p class="muted sm">It needs the screen on. If you hear nothing, turn Silent Mode off.</p></div>
      <button class={`btn wide ${from === null ? 'primary' : 'ghost'}`} onClick={() => {
        unlockSound();
        if (from === null) { ring(); update((d) => { d.sitting = { id: newId(), minutes, startedAt: Date.now() }; }); }
        // Under a minute there is nothing to lose.
        else if (Date.now() - from < 60_000) stop(); else setAsking(true);
      }}>{from === null ? 'Start' : 'Stop'}</button>
      {asking && sit && <Confirm title="Stop this meditation?" text="It will not be logged." action="Stop meditation" onYes={stop} onClose={() => setAsking(false)} />}
    </Screen>
  );
}

const BREATHS = 30, BREATH_S = 3.5, ROUNDS = 3;
type Step = { name: 'safety' | 'breathe' | 'hold' | 'recover'; round: number; from: number };

export function WimHof() {
  const [step, setStep] = useState<Step>({ name: 'safety', round: 1, from: 0 });
  const [ok, setOk] = useState(false), [holds, setHolds] = useState<number[]>([]);
  const on = step.name !== 'safety', now = useNow(on, 100), s = Math.max(0, (now - step.from) / 1000);
  const stepRef = useRef(step);
  stepRef.current = step;
  useWakeLock(on);
  const next = (name: Step['name'], round = step.round) => { ring(); setStep({ name, round, from: Date.now() }); };
  const breathing = step.name === 'breathe' && s >= BREATHS * BREATH_S, recovered = step.name === 'recover' && s >= 15;
  useEffect(() => { if (breathing) next('hold'); }, [breathing]);
  useEffect(() => {
    if (!recovered) return;
    if (stepRef.current.round < ROUNDS) next('breathe', stepRef.current.round + 1); else finish('wimhof');
  }, [recovered]);
  if (step.name === 'safety') {
    return (
      <Screen title="Wim Hof breathing" kicker="Read this first" back="rituals">
        <div class="card safety">
          <p>Long breath holds lower the oxygen in your blood. You can faint.</p>
          <ul>
            <li>Sit or lie down. Never in water, never while driving.</li>
            <li>Not without your doctor’s approval if you have a blood, heart or lung condition, epilepsy, high blood pressure, or if you are pregnant.</li>
            <li>Breathe again as soon as you want to. Stop if you feel pain or feel unwell.</li>
          </ul>
        </div>
        <label class="card check-row"><input type="checkbox" class="chk" checked={ok} onChange={(e) => setOk(e.currentTarget.checked)} />
          <span class="grow">None of this applies to me, or my doctor agreed</span></label>
        <button class="btn primary wide" disabled={!ok} onClick={() => { unlockSound(); next('breathe', 1); }}>Start 3 rounds</button>
        <a class="btn ghost wide" href="#/rituals/box">Do box breathing instead</a>
      </Screen>
    );
  }
  const n = Math.min(BREATHS, Math.floor(s / BREATH_S) + 1), inhale = s % BREATH_S < 1.7;
  const text = step.name === 'breathe' ? (inhale ? 'Breathe in' : 'Let go') : step.name === 'hold' ? 'Hold, lungs empty' : 'Breathe in, hold 15 s';
  return (
    <Screen title="Wim Hof breathing" kicker={`Round ${step.round} of ${ROUNDS}`}>
      <Ring share={step.name === 'breathe' ? n / BREATHS : step.name === 'recover' ? s / 15 : 1}>
        <p class="clock serif">{step.name === 'breathe' ? n : step.name === 'hold' ? mmss(Math.floor(s)) : Math.max(0, Math.ceil(15 - s))}</p>
        <p class="muted sm">{step.name === 'breathe' ? `of ${BREATHS} breaths` : text}</p>
      </Ring>
      <p class="serif ttl center-text" role="status">{text}</p>
      {step.name === 'hold' && <button class="btn primary wide" onClick={() => { setHolds([...holds, Math.floor(s)]); next('recover'); }}>I need to breathe</button>}
      {holds.length > 0 && <p class="muted sm center-text">Your holds: {holds.map(mmss).join(', ')}</p>}
      <button class="btn ghost wide" onClick={() => goBack('rituals')}>Stop</button>
    </Screen>
  );
}
