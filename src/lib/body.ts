/** Body scans: the values a smart scale gives, their limits, and the shares worked out from them. */
import { toDay } from './date';
import type { Scan, ScanKey, State } from './types';

export interface Field { key: ScanKey; label: string; unit: string; min: number; max: number; group: string }
const f = (group: string, key: ScanKey, label: string, unit: string, min: number, max: number): Field => ({ group, key, label, unit, min, max });
export const FIELDS: Field[] = [
  f('Main', 'weight', 'Weight', 'kg', 25, 300),
  f('Main', 'fat', 'Body fat', '%', 2, 70),
  f('Main', 'muscle', 'Muscle mass', 'kg', 10, 200),
  f('Main', 'bone', 'Bone mass', 'kg', 0.5, 10),
  f('Muscle by area', 'muscleTrunk', 'Trunk', 'kg', 1, 100),
  f('Muscle by area', 'muscleArmL', 'Left arm', 'kg', 0.2, 30),
  f('Muscle by area', 'muscleArmR', 'Right arm', 'kg', 0.2, 30),
  f('Muscle by area', 'muscleLegL', 'Left leg', 'kg', 0.5, 50),
  f('Muscle by area', 'muscleLegR', 'Right leg', 'kg', 0.5, 50),
  f('Fat by area', 'fatTrunk', 'Trunk', '%', 0, 100),
  f('Fat by area', 'fatArmL', 'Left arm', '%', 0, 100),
  f('Fat by area', 'fatArmR', 'Right arm', '%', 0, 100),
  f('Fat by area', 'fatLegL', 'Left leg', '%', 0, 100),
  f('Fat by area', 'fatLegR', 'Right leg', '%', 0, 100),
  f('Other markers', 'functional', 'Functional muscle', '%', 5, 80),
  f('Other markers', 'bmr', 'Energy at rest', 'kcal', 500, 5000),
  f('Other markers', 'legScore', 'Leg muscle score', '', 10, 200),
  f('Other markers', 'score', 'Physique score', '', 1, 9),
  f('Other markers', 'cell', 'Cell integrity', 'of 12', 0.5, 12),
];
export const REQUIRED: ScanKey[] = ['weight', 'fat', 'muscle'];

/** "70,5" or "70.5", and "1,500" when `large` numbers are expected. Null when it is not a number. */
export function readNumber(text: string, large = false): number | null {
  const plain = text.trim(), whole = large && /^\d{1,3}[ ,]\d{3}$/.test(plain);
  const n = Number(whole ? plain.replace(/[ ,]/, '') : plain.replace(',', '.'));
  return plain && Number.isFinite(n) ? n : null;
}

export type Draft = Partial<Record<ScanKey, string>>;
export type Errors = Partial<Record<ScanKey, string>>;

export function readDraft(draft: Draft): { v: Scan['v']; errors: Errors } {
  const v: Scan['v'] = {}, errors: Errors = {};
  for (const x of FIELDS) {
    const text = draft[x.key] ?? '';
    if (!text.trim()) {
      if (REQUIRED.includes(x.key)) errors[x.key] = `Enter your ${x.label.toLowerCase()}`;
      continue;
    }
    const n = readNumber(text, x.min >= 100);
    if (n === null || n < x.min || n > x.max) errors[x.key] = `Enter a number from ${x.min} to ${x.max}`;
    else v[x.key] = n;
  }
  if (v.weight && v.muscle && !errors.muscle && v.muscle + (v.bone ?? 0) + (v.weight * (v.fat ?? 0)) / 100 > v.weight * 1.03) {
    errors.muscle = 'Muscle, fat and bone add up to more than your weight';
  }
  const fat = all(v, AREAS.map((p) => `fat${p}` as ScanKey)), total = fat?.reduce((a, b) => a + b, 0) ?? 100;
  if (Math.abs(total - 100) > 3) errors.fatTrunk = `The five areas should add up to 100. They add up to ${show(total)}`;
  return { v, errors };
}

const AREAS = ['Trunk', 'LegL', 'LegR', 'ArmL', 'ArmR'] as const;
const plainName = (label: string) => label.toLowerCase().replace(/[^\p{L}]/gu, '');
/** Other names a scale may use. Whole names only: "visceral fat" is not body fat. */
const NAMES = new Map<string, ScanKey>([
  ...FIELDS.map((x) => [x.key.toLowerCase(), x.key] as const),
  ...FIELDS.filter((x) => !x.group.includes('by area')).map((x) => [plainName(x.label), x.key] as const),
  ...FIELDS.filter((x) => x.group.includes('by area')).flatMap((x) => {
    const of = x.key.startsWith('fat') ? 'fat' : 'muscle', area = plainName(x.label);
    return [[of + area, x.key], [area + of, x.key]] as const;
  }),
  ['bodyweight', 'weight'], ['bodyfatpercentage', 'fat'], ['fatpercentage', 'fat'], ['basalmetabolicrate', 'bmr'], ['physiquerating', 'score'],
]);

export interface Pasted { day: string | null; draft: Draft; filled: string[]; skipped: string[] }
/** Reads "day=2027-01-04 weight=70 fat=15", or one "Body fat: 15 %" per line. What it cannot place is listed. */
export function parseLine(text: string): Pasted {
  const out: Pasted = { day: null, draft: {}, filled: [], skipped: [] };
  for (const [, words, value, unit = ''] of text.matchAll(/(\p{L}[\p{L} _()-]*?)[ \t]*[=:]?[ \t]*(\d(?:[\d.,-]*\d)?)(?:[ \t]*(kg|lbs?|kcal|%))?/giu)) {
    const label = words.trim(), name = plainName(label);
    if (name === 'day' || name === 'date') { out.day ??= value; continue; }
    // "Left arm: 3.1 kg" can only be muscle.
    const key = NAMES.get(name) ?? (unit.toLowerCase() === 'kg' ? NAMES.get(`muscle${name}`) : undefined);
    const x = FIELDS.find((y) => y.key === key);
    // Pounds, or kilos where a % is expected, would be saved as a wrong number.
    if (!x || out.draft[x.key] !== undefined || (unit && unit.toLowerCase() !== x.unit)) { out.skipped.push(label); continue; }
    out.draft[x.key] = value;
    out.filled.push(x.label);
  }
  return out;
}

export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && toDay(new Date(`${text}T12:00`)) === text;

/** One scan a day: a second one replaces the first. Mutates the draft. */
export function saveScan(s: State, scan: Scan): void {
  s.scans = [...s.scans.filter((x) => x.id !== scan.id && x.day !== scan.day), scan].sort((a, b) => a.day.localeCompare(b.day));
}

const all = (v: Scan['v'], keys: ScanKey[]): number[] | null => {
  const n = keys.map((k) => v[k]);
  return n.every((x) => x !== undefined) ? (n as number[]) : null;
};

export interface Share { name: string; percent: number; kg?: number; detail?: string }
/** Weight split into muscle, fat and bone, in % of the total. */
export function composition({ v }: Scan): Share[] {
  const w = v.weight!;
  const out: Share[] = [
    { name: 'Muscle', percent: (v.muscle! / w) * 100, kg: v.muscle!, detail: `${show(v.muscle!)} kg` },
    { name: 'Fat', percent: v.fat!, kg: (w * v.fat!) / 100, detail: `${show((w * v.fat!) / 100)} kg` },
  ];
  if (v.bone !== undefined) out.push({ name: 'Bone', percent: (v.bone / w) * 100, kg: v.bone, detail: `${show(v.bone)} kg` });
  return out;
}

/** 100 means both sides weigh the same. */
export function symmetry({ v }: Scan): Share[] {
  const pair = (name: string, l: ScanKey, r: ScanKey): Share[] => {
    const n = all(v, [l, r]);
    return n ? [{ name, percent: (Math.min(...n) / Math.max(...n)) * 100, detail: `Left ${show(n[0], 2)} kg, right ${show(n[1], 2)} kg` }] : [];
  };
  return [...pair('Legs', 'muscleLegL', 'muscleLegR'), ...pair('Arms', 'muscleArmL', 'muscleArmR')];
}

/** How the muscle, or the fat, is spread over the body. Always adds up to 100. */
export function spread({ v }: Scan, of: 'muscle' | 'fat'): Share[] {
  const n = all(v, AREAS.map((p) => `${of}${p}` as ScanKey));
  if (!n) return [];
  const total = n.reduce((a, b) => a + b, 0);
  if (!total) return [];
  const [trunk, legL, legR, armL, armR] = n;
  return [['Trunk', trunk], ['Legs', legL + legR], ['Arms', armL + armR]].map(([name, x]) => ({
    name: name as string, percent: ((x as number) / total) * 100, detail: of === 'muscle' ? `${show(x as number)} kg` : undefined,
  }));
}

export const show = (n: number, digits = 1): string => n.toLocaleString('en-GB', { maximumFractionDigits: digits });
/** "+0.4 kg", "−1.2 kg" or "same". */
export function change(now: number, was: number, unit = ''): string {
  const d = Math.round((now - was) * 10) / 10;
  return d === 0 ? 'same' : `${d > 0 ? '+' : '−'}${show(Math.abs(d))}${unit && ` ${unit}`}`;
}
