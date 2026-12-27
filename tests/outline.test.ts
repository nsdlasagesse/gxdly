/** The editable lists: habits and texts to read. */
import { expect, test } from 'vitest';
import { HABITS, READING } from '../src/lib/defaults';
import { habitsFromText, habitsToText, partsFromText, partsToText } from '../src/lib/outline';
import { habitCount, habitDone, habitGoal, league, totalXp } from '../src/lib/progress';
import { emptyState, parseState } from '../src/lib/schema';

const day = '2027-01-04';
const read = (text: string, old = HABITS) => { let n = 0; return habitsFromText(text, old, HABITS, () => `new${n++}`); };

test('habits and texts come back the same', () => {
  expect(read(habitsToText(HABITS))).toEqual(HABITS);
  expect(partsFromText(partsToText(READING))).toEqual(READING);
});

test('a rename keeps the past days, a new line gets its own id', () => {
  const text = habitsToText(HABITS);
  expect(read(text.replace('Health check', 'Morning check')).find((h) => h.name === 'Morning check')!.id).toBe('health');
  expect(read(`${text}\nStretch: 10 min`).at(-1)).toEqual({ id: 'new0', name: 'Stretch', detail: '10 min', group: 'Growth' });
});

test('a habit removed then written again finds its days', () => {
  const without = read(habitsToText(HABITS.filter((h) => h.id !== 'read')));
  expect(without.some((h) => h.id === 'read')).toBe(false);
  expect(read(`Read\n${habitsToText(without)}`, without)[0].id).toBe('read');
});

test('ids stay unique, double names and empty lines are dropped', () => {
  const list = read('Read\n\nread\nSleep\nWalk');
  expect(list.map((h) => h.name)).toEqual(['Read', 'Sleep', 'Walk']);
  expect(new Set(list.map((h) => h.id)).size).toBe(3);
});

test('data saved before the lists existed opens with them, days kept', () => {
  const { habitList: _h, reading: _r, ...old } = emptyState();
  const s = parseState(JSON.stringify({ ...old, habits: { [day]: { read: true } } }))!;
  expect(s.habitList).toEqual(HABITS);
  expect(habitCount(s, day)).toBe(1);
  expect(habitGoal(s)).toBe(11);
});

test('taking a habit off the list costs no XP and frees the league', () => {
  const s = { ...emptyState(), habits: { [day]: { read: true } } };
  const less = { ...s, habitList: s.habitList.filter((h) => h.id !== 'read') };
  expect(totalXp(less)).toBe(totalXp(s));
  expect(league(less, day).signals.some((x) => x.name === 'Reading')).toBe(false);
});

test('four focus blocks fill the habit, one is enough for the league', () => {
  const block = (id: string) => ({ id, day, minutes: 25, title: '', taskId: null });
  const s = { ...emptyState(), focus: ['a', 'b', 'c'].map(block) };
  expect(habitDone(s, 'focus', day)).toBe(false);
  expect(league(s, day).signals.find((x) => x.name === 'Focus')!.score).toBeGreaterThan(0);
  expect(habitDone({ ...s, focus: [...s.focus, block('d')] }, 'focus', day)).toBe(true);
});
