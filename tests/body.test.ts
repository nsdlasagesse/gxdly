/** Body scans. The numbers are made up. */
import { expect, test } from 'vitest';
import { change, composition, isDay, parseLine, readDraft, saveScan, spread, symmetry } from '../src/lib/body';
import { emptyState, parseState } from '../src/lib/schema';
import type { Scan } from '../src/lib/types';

const scan = (id: string, day: string, v: Partial<Scan['v']> = {}): Scan => ({ id, day, v: { weight: 80, fat: 15, muscle: 64, ...v } });

test('shares are worked out from the kilos', () => {
  const s = scan('a', '2027-01-04', { bone: 4, muscleTrunk: 32, muscleLegL: 10, muscleLegR: 10, muscleArmL: 5, muscleArmR: 7 });
  expect(composition(s).map((x) => [x.name, x.percent])).toEqual([['Muscle', 80], ['Fat', 15], ['Bone', 5]]);
  expect(symmetry(s).map((x) => Math.round(x.percent))).toEqual([100, 71]);
  expect(spread(s, 'muscle').reduce((n, x) => n + x.percent, 0)).toBeCloseTo(100);
  expect(spread(s, 'fat')).toEqual([]);
});

test('the form accepts a comma, and names what is wrong', () => {
  expect(readDraft({ weight: '80,5', fat: '15', muscle: '64' })).toEqual({ v: { weight: 80.5, fat: 15, muscle: 64 }, errors: {} });
  expect(Object.keys(readDraft({ weight: '8', fat: 'x' }).errors)).toEqual(['weight', 'fat', 'muscle']);
  expect(readDraft({ weight: '80', fat: '15', muscle: '79' }).errors.muscle).toBeTruthy();
});

test('a pasted line fills the form', () => {
  expect(parseLine('day=2027-01-04, Weight=80,5 fat: 15. muscleLegL=10 foo=3')).toEqual({
    day: '2027-01-04', draft: { weight: '80,5', fat: '15', muscleLegL: '10' }, filled: ['Weight', 'Body fat', 'Left leg'], skipped: ['foo'],
  });
  expect(isDay('2027-02-31')).toBe(false);
});

test('a scale report is read by whole names, and never guesses', () => {
  const got = parseLine('Weight: 70.2 kg\nBody fat: 15.4 %\nMuscle mass 56.1 kg\nVisceral fat: 4\nLeft arm: 3.1 kg\nBody fat: 10 kg');
  expect(got.draft).toEqual({ weight: '70.2', fat: '15.4', muscle: '56.1', muscleArmL: '3.1' });
  expect(got.skipped).toEqual(['Visceral fat', 'Body fat']);
  expect(parseLine('Weight 154 lb').draft).toEqual({});
  expect(parseLine('Weight 70.2 kg Body fat 15.4 %').draft).toEqual({ weight: '70.2', fat: '15.4' });
});

test('a thousands comma is fine, and shares must add up to 100', () => {
  const ok = { weight: '80', fat: '15', muscle: '64' };
  expect(readDraft({ ...ok, bmr: '1,700' }).v.bmr).toBe(1700);
  const areas = { fatTrunk: '20', fatArmL: '15', fatArmR: '15', fatLegL: '18', fatLegR: '18' };
  expect(readDraft({ ...ok, ...areas }).errors.fatTrunk).toContain('86');
  expect(readDraft({ ...ok, ...areas, fatTrunk: '34' }).errors).toEqual({});
});

test('one scan a day, in order, and a backup keeps them', () => {
  const s = emptyState();
  saveScan(s, scan('b', '2027-02-01'));
  saveScan(s, scan('a', '2027-01-01'));
  saveScan(s, scan('c', '2027-02-01'));
  expect(s.scans.map((x) => x.id)).toEqual(['a', 'c']);
  expect(parseState(JSON.stringify(s))).toEqual(s);
  const { scans, ...old } = s;
  expect(parseState(JSON.stringify(old))!.scans).toEqual([]);
});

test('a change shows its sign', () => {
  expect([change(15.2, 15.6), change(12, 11.5, 'kg'), change(5, 5.02, 'kg')]).toEqual(['−0.4', '+0.5 kg', 'same']);
});
