/** A plain map of the app, for anyone who looks for something. */
import { LinkRow, Screen, Section } from '../ui/parts';

const MAP: [string, [to: string, title: string, detail: string][]][] = [
  ['Daily', [
    ['daily', 'Tasks, gratitude, habits', 'What you do and note each day'],
    ['daily/read/0', 'Texts to read each day', 'Your gratitude and your why'],
    ['daily/blueprint', 'Mindset & life blueprint', 'Mindset, action, money, energy'],
    ['daily/habits', 'Edit habits', 'Add, rename or remove one'],
  ]],
  ['Focus', [['focus', 'Focus blocks', 'A timer tied to one task, then a break']]],
  ['Train', [
    ['train', 'Start a session', 'Your next routine, and all the others'],
    ['train/history', 'All sessions', 'Look back, or correct a set'],
    ['timers', 'Timers and rep counter', 'EMOM, AMRAP, Tabata, stopwatch'],
  ]],
  ['Rituals', [
    ['rituals', 'Breathing, alter ego, 30-day challenge', 'Box, Wim Hof, meditation'],
    ['rituals/week', 'Perfect week', 'Your ideal week, block by block'],
  ]],
  ['You', [
    ['you/body', 'Body', 'Muscle, fat and weight from your scale'],
    ['you/league', 'Your league', 'What moves you up'],
    ['you/settings', 'Settings and backup', 'Sound, offline, save or restore'],
  ]],
];

export function Guide() {
  return (
    <Screen title="Find your way" kicker="Tap a line to go there" back="you">
      {MAP.map(([tab, rows]) => (
        <Section key={tab} title={tab}><ul class="list">{rows.map(([to, title, detail]) => <LinkRow key={to} to={to} title={title} detail={detail} />)}</ul></Section>
      ))}
      <Section title="Good to know">
        <ul class="card tips">
          <li>Tap the open tab again to return to its first screen, then to the top.</li>
          <li>Swipe from the left edge to go back.</li>
          <li>A session, block, meditation or timer keeps running when you leave it. Tap it above the tabs to return.</li>
          <li>Box and Wim Hof breathing stop when you leave them.</li>
        </ul>
      </Section>
    </Screen>
  );
}
