/** Home: today's three tasks, the texts to read, three lines of gratitude, the habits of the week. */
import { useState } from 'preact/hooks';
import { addDays, count, longDate, weekOf } from '../lib/date';
import { isInstalled } from '../lib/device';
import { keepFocus, useToday } from '../lib/hooks';
import { gratitudeCount, FOCUS_GOAL, habitCount, habitDone, habitGoal, league, levelOf, streak, toggleHabit, totalXp, unfinished, XP } from '../lib/progress';
import { getState, newId, replace, update, useStore } from '../lib/store';
import type { Day, State } from '../lib/types';
import { Crest, Icon } from '../ui/icons';
import { Bar, LinkRow, Screen, Section, Stepper, toast } from '../ui/parts';

const PROMPTS = ['Something that went well', 'Someone who helped', 'Something you already have'];

export function Daily() {
  const s = useStore(), today = useToday(), [inBrowser] = useState(() => !isInstalled() && matchMedia('(pointer: coarse)').matches);
  return (
    <>
      <Screen title="Get Rich or Die Tryin’" kicker={longDate(today)} centered>
        <Rank s={s} today={today} />
        {inBrowser && <ul class="list"><LinkRow to="you/settings" title="Put Gxdly on your home screen" detail="Do it first: the icon keeps its own data" /></ul>}
        <Tasks s={s} today={today} />
        <Section title="Read each day">
          <ul class="list">
            <LinkRow to="daily/blueprint" title="Mindset & life blueprint" detail="All your sections, in one place" />
            {s.reading.map((p, i) => <LinkRow key={i} to={`daily/read/${i}`} title={p.title} detail={p.note} />)}
            <LinkRow to="daily/read/edit" title={s.reading.length > 1 ? 'Edit these texts' : 'Add your own text'} />
          </ul>
        </Section>
        <Gratitude s={s} today={today} />
        <Habits s={s} today={today} />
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
  const left = unfinished(s, today);
  const [title, setTitle] = useState(''), [blocks, setBlocks] = useState(1);
  const add = (e: Event) => {
    e.preventDefault();
    if (!title.trim()) return;
    update((d) => { d.tasks.push({ id: newId(), day: today, title: title.trim(), blocks, done: false }); });
    setTitle('');
    setBlocks(1);
    keepFocus('#new-task');
  };
  // The task itself moves, so its finished focus blocks still count.
  const carry = () => {
    const ids = left.slice(0, 3 - tasks.length).map((t) => t.id);
    update((d) => { for (const t of d.tasks) if (ids.includes(t.id)) t.day = today; });
    keepFocus('#new-task');
  };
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
            <input id="new-task" class="field" value={title} maxLength={80} placeholder="Master my marketing book" enterkeyhint="done"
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
          <button class="btn ghost wide" onClick={carry}>{left.every((t) => t.day === yesterday) ? 'Bring over yesterday’s unfinished' : 'Bring over unfinished tasks'}</button>
        )}
      </div>
    </Section>
  );
}

function Habits({ s, today }: { s: State; today: Day }) {
  const [back, setBack] = useState(false);
  const day = back ? addDays(today, -1) : today, when = back ? 'yesterday' : 'today';
  const week = weekOf(day), run = streak(s, today);
  const total = s.habitList.length, groups = [...new Set(s.habitList.map((h) => h.group))];
  return (
    <Section title="Habits" aside={back ? `Yesterday, ${habitCount(s, day)} of ${total}` : run ? `${run}-day streak` : `${habitCount(s, today)} of ${total} today`}>
      <div class="card habits">
        {groups.map((g) => (
          <div key={g} class="group">
            <div class="spread">
              <h3 class="sm lilac">{g}</h3>
              <div class="days" aria-hidden="true">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span class={week[i] === day ? 'now' : ''}>{d}</span>)}</div>
            </div>
            {s.habitList.filter((h) => h.group === g).map((h) => (
              <button key={h.id} class="habit" aria-pressed={habitDone(s, h.id, day)}
                aria-label={`${h.name}${h.detail && `, ${h.detail}`}, ${when}. ${count(week.filter((d) => habitDone(s, h.id, d)).length, 'day')} ${back ? 'that' : 'this'} week.`}
                onClick={() => update((d) => toggleHabit(d, h.id, day))}>
                <span class="name"><span>{h.name}</span>{h.detail && <span class="muted sm">{h.detail}</span>}</span>
                <span class="dots" aria-hidden="true">{week.map((d) =>
                  <i class={`${habitDone(s, h.id, d) ? 'on' : ''} ${d === day ? 'today' : ''} ${d > today ? 'future' : ''}`} />)}</span>
              </button>
            ))}
          </div>
        ))}
        <p class="muted sm note">Tap a row to mark {when}. Workouts, breathing and {FOCUS_GOAL} focus blocks fill in alone. {habitGoal(s)} of {total} keeps the streak.</p>
        <button class="link" onClick={() => setBack(!back)}>{back ? 'Back to today' : 'Correct yesterday'}</button>
        <a class="link" href="#/daily/habits">Edit habits</a>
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
                // Only this day is copied, so typing stays quick after years of data.
                const now = getState(), l = [...(now.gratitude[today] ?? ['', '', ''])];
                l[i] = text;
                replace({ ...now, gratitude: { ...now.gratitude, [today]: l } });
              }} />
          </li>
        ))}
      </ol>
    </Section>
  );
}
