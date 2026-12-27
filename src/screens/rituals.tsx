/** Rituals home: alter ego, breathing, perfect week, 30-day challenge. */
import { useState } from 'preact/hooks';
import { addDays, daysBetween, hhmm, splitNight, weekday } from '../lib/date';
import { keepFocus, useToday } from '../lib/hooks';
import { newId, update, useStore } from '../lib/store';
import { Icon } from '../ui/icons';
import { Choice, Confirm, LinkRow, Screen, Section, toast } from '../ui/parts';

export function Rituals() {
  return (
    <Screen title="Rituals">
      <AlterEgo />
      <Section title="Mindset">
        <ul class="list"><LinkRow to="daily/blueprint" title="Mindset & life blueprint" detail="Your rules, mantras and methods" /></ul>
      </Section>
      <Section title="Breathe">
        <ul class="list">
          <LinkRow to="rituals/box" title="Box breathing" detail="6 rounds, about 1½ min" />
          <LinkRow to="rituals/meditation" title="Meditation" detail="5 to 20 min, with a bell" />
          <LinkRow to="rituals/wimhof" title="Wim Hof breathing" detail="3 rounds, long breath holds. Read the safety step first" />
        </ul>
      </Section>
      <Section title="Plan">
        <ul class="list"><LinkRow to="rituals/week" title="Perfect week" detail="Your ideal week, in 30-minute blocks" /></ul>
      </Section>
      <Challenge />
    </Screen>
  );
}

function AlterEgo() {
  const { alterEgo } = useStore();
  const [open, setOpen] = useState(false), [name, setName] = useState(alterEgo.name), [traits, setTraits] = useState(alterEgo.traits);
  if (!open) {
    return (
      <div class="card hero-card">
        <p class="muted sm">Your alter ego</p>
        <p class="serif quote">What would {alterEgo.name} do right now?</p>
        <p class="muted sm">{alterEgo.traits}</p>
        <button class="link" onClick={() => { setOpen(true); keepFocus('#ego'); }}>Edit alter ego</button>
      </div>
    );
  }
  return (
    <form class="card add" onSubmit={(e) => {
      e.preventDefault();
      update((d) => { d.alterEgo = { name: name.trim() || 'The Goat', traits: traits.trim() }; });
      setOpen(false);
      keepFocus('h1');
    }}>
      <label for="ego" class="sm lilac">Name</label>
      <input id="ego" class="field" value={name} maxLength={40} onInput={(e) => setName(e.currentTarget.value)} />
      <label for="traits" class="sm lilac">What are they like?</label>
      <input id="traits" class="field" value={traits} maxLength={120} onInput={(e) => setTraits(e.currentTarget.value)} />
      <button class="btn primary wide">Save alter ego</button>
    </form>
  );
}

function Challenge() {
  const c = useStore().challenge, today = useToday();
  const [title, setTitle] = useState(''), [asking, setAsking] = useState(false);
  if (!c) {
    return (
      <Section title="30-day challenge">
        <form class="card add" onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) update((d) => { d.challenge = { title: title.trim(), start: today, days: {} }; });
          keepFocus('.grid30 + .btn');
        }}>
          <label for="challenge" class="sm lilac">One promise, every day for 30 days</label>
          <input id="challenge" class="field" value={title} maxLength={60} placeholder="100 push-ups a day" onInput={(e) => setTitle(e.currentTarget.value)} />
          <button class="btn primary wide" disabled={!title.trim()}>Start the challenge</button>
        </form>
      </Section>
    );
  }
  const n = daysBetween(c.start, today) + 1, kept = Object.keys(c.days).length, on = !!c.days[today];
  const yesterday = addDays(today, -1), was = !!c.days[yesterday];
  return (
    <Section title="30-day challenge" aside={n <= 30 ? `Day ${n} of 30` : 'Over'}>
      <div class="card">
        <p class="serif ttl">{c.title}</p>
        <p class="muted sm">{kept} {kept === 1 ? 'day' : 'days'} kept</p>
        <div class="grid30" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => {
          const d = addDays(c.start, i);
          return <i class={`${c.days[d] ? 'on' : ''} ${d === today ? 'today' : ''} ${d > today ? 'future' : ''}`} />;
        })}</div>
        {n <= 30 && (
          <button class={`btn wide ${on ? 'ghost' : 'primary'}`} aria-pressed={on}
            onClick={() => update((d) => { if (on) delete d.challenge!.days[today]; else d.challenge!.days[today] = true; })}>
            {on ? <><Icon name="check" size={18} />Kept today</> : 'I kept it today'}</button>
        )}
        {n > 1 && n <= 31 && (
          <button class="link" aria-pressed={was} onClick={() => update((d) => { if (was) delete d.challenge!.days[yesterday]; else d.challenge!.days[yesterday] = true; })}>
            {was ? 'Yesterday is kept, undo' : 'I kept it yesterday'}</button>
        )}
        <button class="link" onClick={() => setAsking(true)}>{n > 30 ? 'Start a new one' : 'Stop this challenge'}</button>
      </div>
      {asking && <Confirm title={n > 30 ? 'Start a new challenge?' : 'Stop this challenge?'} text={`You keep the XP of your ${kept} kept ${kept === 1 ? 'day' : 'days'}.`} action={n > 30 ? 'Start a new one' : 'Stop challenge'}
        onYes={() => update((d) => { if (d.challenge && kept) d.pastChallenges.push(d.challenge); d.challenge = null; })} onClose={() => setAsking(false)} />}
    </Section>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const slots = Array.from({ length: 49 }, (_, i) => i * 30);

export function PerfectWeek() {
  const s = useStore(), today = useToday();
  const [day, setDay] = useState(weekday(today)), [start, setStart] = useState(420), [end, setEnd] = useState(480), [label, setLabel] = useState('');
  const blocks = s.plan.filter((b) => b.weekday === day).sort((a, b) => a.start - b.start);
  const spans = splitNight(day, start, end);
  const clash = s.plan.find((b) => spans.some((x) => x.weekday === b.weekday && x.start < b.end && x.end > b.start));
  const valid = end > start && !clash && label.trim() !== '';
  return (
    <Screen title="Perfect week" kicker="How you would live it, block by block" back="rituals">
      <Choice label="Day" value={day} onChange={setDay} options={DAYS.map((d, i) => ({ value: i, text: d }))} />
      <Section title={LONG[day]} aside={blocks.length ? `${blocks.reduce((n, b) => n + b.end - b.start, 0) / 60} h planned` : ''}>
        {blocks.length ? (
          <ul class="list">{blocks.map((b) => (
            <li key={b.id}><span class="lilac sm num">{hhmm(b.start)}–{hhmm(b.end)}</span><span class="grow">{b.label}</span>
              <button class="icon-btn" aria-label={`Remove ${b.label}`} onClick={() => { update((d) => { d.plan = d.plan.filter((x) => x.id !== b.id); }); keepFocus('h1'); }}><Icon name="close" size={16} /></button></li>
          ))}</ul>
        ) : <p class="card muted">Nothing planned. Start with sleep, then training.</p>}
      </Section>
      <form class="card add" onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        update((d) => { for (const x of spans) d.plan.push({ id: newId(), ...x, label: label.trim() }); });
        toast('Block added');
        setLabel('');
        // After a night, the next block starts in the morning.
        const next = end >= 1440 ? 420 : end;
        setStart(next);
        setEnd(Math.min(1440, next + (end >= 1440 ? 60 : end - start)));
      }}>
        <label for="what" class="sm lilac">New block</label>
        <input id="what" class="field" value={label} maxLength={60} placeholder="Deep work" onInput={(e) => setLabel(e.currentTarget.value)} />
        <div class="row">
          <label class="sm muted">From<select class="field" value={start} onChange={(e) => {
            const v = Number(e.currentTarget.value);
            setEnd(v + end - start);
            setStart(v);
          }}>{slots.slice(0, 48).map((m) => <option value={m}>{hhmm(m)}</option>)}</select></label>
          <label class="sm muted">To<select class="field" value={end} onChange={(e) => setEnd(Number(e.currentTarget.value))}>
            {slots.slice(1, 48).map((m) => start + m).map((m) => <option value={m}>{m > 1440 ? `${hhmm(m - 1440)} next day` : hhmm(m)}</option>)}</select></label>
        </div>
        {clash && label.trim() && <p class="sm" role="alert">This overlaps “{clash.label}” on {LONG[clash.weekday]}. Pick another time.</p>}
        <button class="btn primary wide" disabled={!valid}>Add block</button>
      </form>
    </Screen>
  );
}
