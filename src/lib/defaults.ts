/** What a new phone starts with. This file is public: anything personal is typed or pasted in the app instead. */
import type { Habit, Part } from './types';

const h = (group: string, id: string, name: string, detail = ''): Habit => ({ id, name, detail, group });

/** The ids train, focus, breathe, read, screen and sleep feed the logs and the league: never change them. */
export const HABITS: Habit[] = [
  h('Body', 'sleep', 'Sleep', '7 hours minimum'),
  h('Body', 'health', 'Health check'),
  h('Body', 'hygiene', 'Hygiene', 'Teeth, skin, hair, shower, bed, tidy flat'),
  h('Body', 'food', 'Eat and drink well'),
  h('Body', 'train', 'Workout', 'Log it, then stretch'),
  h('Mind', 'breathe', 'Gratitude and meditation'),
  h('Mind', 'read', 'Read', '10 pages or a podcast'),
  h('Mind', 'screen', 'Screen time', 'Under 3 hours'),
  h('Mind', 'video', 'Motivational video', 'Or an interview'),
  h('Mind', 'teasers', 'Brain teasers', 'Chess, quizzes, maths'),
  h('Mind', 'discipline', 'Discipline'),
  h('Growth', 'focus', 'Focus blocks', '4 to 6 a day'),
  h('Growth', 'revision', 'School revision'),
  h('Growth', 'skill', 'Skill that pays', 'Positive return on investment'),
  h('Growth', 'languages', 'Languages', 'English, French, Arabic, Chinese'),
  h('Growth', 'talks', 'Telegram or TEDx'),
];

export const READING: Part[] = [{
  title: 'Morning gratitude',
  note: 'Read this every morning before anything else.',
  lines: [
    'Every day you wake up is a good day.',
    'I woke up.',
    'I’m still breathing.',
    'I have a roof over my head.',
    'I’m lying in a bed.',
    'Some people haven’t slept in a bed in years. Some people didn’t get the chance to have another day today.',
    'Use your time wisely. Don’t waste it.',
    'A man who can waste an hour doing nothing has not yet understood the value of life.',
  ],
}];
