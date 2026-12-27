/** Home: today's three tasks, the habits of the week, three lines of gratitude. */
import { useState } from 'preact/hooks';
import { addDays, longDate, weekOf } from '../lib/date';
import { keepFocus, useToday } from '../lib/hooks';
import { gratitudeCount, habitCount, habitDone, HABITS, league, levelOf, streak, toggleHabit, totalXp, XP } from '../lib/progress';
import { newId, update, useStore } from '../lib/store';
import type { Day, State } from '../lib/types';
import { Crest, Icon } from '../ui/icons';
import { Bar, Screen, Section, Stepper, toast } from '../ui/parts';

const PROMPTS = ['Something that went well', 'Someone who helped', 'Something you already have'];

export function Daily() {
  const s = useStore(), today = useToday();
  return (
    <>
      <Screen title="Get rich or die tryin’" kicker={longDate(today)}>
        <Rank s={s} today={today} />
        <Tasks s={s} today={today} />
        <Habits s={s} today={today} />
        <Gratitude s={s} today={today} />
      </Screen>
    </>
  );
}

function Rank({ s, today }: { s: State; today: Day }) {
  const l = league(s, today), lv = levelOf(totalXp(s));
  return (
    <a class="rank" href="#/you/league">
      <Crest tier={l.tier} size={40} />
      <span class="grow">
        <span>{l.name}</span>
        <span class="muted sm num">Level {lv.level}, {lv.into.toLocaleString('en-GB')} / {lv.need.toLocaleString('en-GB')} XP</span>
        <Bar share={lv.into / lv.need} />
      </span>
      <Icon name="chevron" size={18} />
    </a>
  );
}

function Tasks({ s, today }: { s: State; today: Day }) {
  const tasks = s.tasks.filter((t) => t.day === today);
  const yesterday = addDays(today, -1);
  const left = s.tasks.filter((t) => t.day === yesterday && !t.done && !tasks.some((n) => n.title === t.title));
  const [title, setTitle] = useState(''), [blocks, setBlocks] = useState(1);
  const add = (e: Event) => {
    e.preventDefault();
    if (!title.trim()) return;
    update((d) => { d.tasks.push({ id: newId(), day: today, title: title.trim(), blocks, done: false }); });
    setTitle('');
    setBlocks(1);
  };
  const carry = () => update((d) => {
    for (const t of left.slice(0, 3 - tasks.length)) d.tasks.push({ ...t, id: newId(), day: today });
  });
  return (
    <Section title="Today’s three" aside={tasks.length ? `${tasks.filter((t) => t.done).length} of ${tasks.length} done` : ''}>
      <div class="card">
        {tasks.length > 0 && (
          <ul class="rows">
            {tasks.map((t) => (
              <li key={t.id} class={t.done ? 'done' : ''}>
                <label class="task">
                  <input type="checkbox" class="chk" checked={t.done}
                    onChange={(e) => {
                      const on = e.currentTarget.checked;
                      update((d) => { d.tasks.find((x) => x.id === t.id)!.done = on; });
                      if (on) toast(`Done, +${t.blocks * XP.block} XP`);
                    }} />
                  <span class="grow"><span class="t">{t.title}</span>
                    <span class="muted sm">{t.blocks} focus {t.blocks > 1 ? 'blocks' : 'block'}, +{t.blocks * XP.block} XP</span></span>
                </label>
                <button class="icon-btn" aria-label={`Remove ${t.title}`}
                  onClick={() => { update((d) => { d.tasks = d.tasks.filter((x) => x.id !== t.id); }); keepFocus('h1'); }}><Icon name="close" size={16} /></button>
              </li>
            ))}
          </ul>
        )}
        {tasks.length < 3 && (
          <form class="add" onSubmit={add}>
            <label for="new-task" class="sm lilac">{tasks.length ? 'Add a task' : 'What are the three things that move you forward?'}</label>
            <input id="new-task" class="field" value={title} maxLength={80} placeholder="Edit TikTok 02" enterkeyhint="done"
              onInput={(e) => setTitle(e.currentTarget.value)} />
            {title.trim() && (
              <div class="spread">
                <span class="sm muted">Focus blocks</span>
                <Stepper label="focus blocks" value={blocks} min={1} max={8} onChange={setBlocks} />
                <button class="btn primary">Add</button>
              </div>
            )}
          </form>
        )}
        {left.length > 0 && tasks.length < 3 && (
          <button class="btn ghost wide" onClick={carry}>Bring over yesterday’s unfinished</button>
        )}
      </div>
    </Section>
  );
}

function Habits({ s, today }: { s: State; today: Day }) {
  const week = weekOf(today), run = streak(s, today);
  return (
    <Section title="Habits" aside={run ? `${run}-day streak` : `${habitCount(s, today)} of 6 today`}>
      <div class="card habits">
        <div class="days" aria-hidden="true">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) =>
          <span class={week[i] === today ? 'now' : ''}>{d}</span>)}</div>
        {HABITS.map((h) => {
          const on = habitDone(s, h.id, today);
          return (
            <button key={h.id} class="habit" aria-pressed={on}
              aria-label={`${h.name} today. ${week.filter((d) => habitDone(s, h.id, d)).length} days this week.`}
              onClick={() => update((d) => toggleHabit(d, h.id, today))}>
              <span>{h.name}</span>
              <span class="dots" aria-hidden="true">{week.map((d) =>
                <i class={`${habitDone(s, h.id, d) ? 'on' : ''} ${d === today ? 'today' : ''} ${d > today ? 'future' : ''}`} />)}</span>
            </button>
          );
        })}
        <p class="muted sm note">Tap a row to mark today. Sessions, blocks and breathing fill in alone. 4 of 6 keeps the streak.</p>
      </div>
    </Section>
  );
}

function Gratitude({ s, today }: { s: State; today: Day }) {
  const lines = s.gratitude[today] ?? [];
  return (
    <Section title="Grateful for" aside={`${gratitudeCount(s, today)} of 3`}>
      <ol class="card grat">
        {PROMPTS.map((p, i) => (
          <li key={p}>
            <span class="serif lilac" aria-hidden="true">{i + 1}</span>
            <input aria-label={`Gratitude ${i + 1}: ${p}`} placeholder={p} value={lines[i] ?? ''} maxLength={200}
              onInput={(e) => {
                const text = e.currentTarget.value;
                update((d) => {
                  const l = d.gratitude[today] ?? ['', '', ''];
                  l[i] = text;
                  d.gratitude[today] = l;
                });
              }} />
          </li>
        ))}
      </ol>
    </Section>
  );
}
