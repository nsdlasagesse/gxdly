/** The way back, played on a small stand-in for the browser's history. */
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

interface Entry { hash: string; state: { at: number } | null }
let entries: Entry[], cur: number, queue: (() => void)[], shown: string, session: Map<string, string>;
let nav: typeof import('../src/lib/nav');
let onPop: (e: unknown) => void;

const hashchange = () => queue.push(() => { shown = nav.arrive(); });
const settle = () => { while (queue.length) queue.shift()!(); };
const history = {
  scrollRestoration: 'auto',
  get state() { return entries[cur].state; },
  replaceState(state: { at: number }) { entries[cur].state = state; },
  go(by: number) {
    queue.push(() => {
      if (!entries[cur + by]) return;
      const was = entries[cur].hash;
      cur += by;
      const moved = entries[cur].hash !== was;
      onPop({ state: entries[cur].state });
      if (moved) hashchange();
    });
  },
};
const location = {
  get hash() { return entries[cur].hash; },
  set hash(to: string) { entries = [...entries.slice(0, cur + 1), { hash: `#${to}`, state: null }]; cur++; hashchange(); },
  replace(to: string) { entries[cur] = { hash: to, state: null }; hashchange(); },
};
const load = async () => { vi.resetModules(); nav = await import('../src/lib/nav'); };
const act = (f: () => void) => { f(); settle(); return shown; };
const swipe = () => act(() => history.go(-1));

beforeEach(async () => {
  vi.useFakeTimers();
  [entries, cur, queue, shown, session] = [[{ hash: '#/daily', state: null }], 0, [], 'daily', new Map()];
  vi.stubGlobal('window', {});
  vi.stubGlobal('history', history);
  vi.stubGlobal('location', location);
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('document', { documentElement: { dataset: {} } });
  vi.stubGlobal('addEventListener', (_: string, f: typeof onPop) => { onPop = f; });
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => session.get(k) ?? null, setItem: (k: string, v: string) => session.set(k, v) });
  await load();
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

test('a tab is always the first entry, whatever was open', () => {
  act(() => nav.go('you/league'));
  expect(nav.parentOf(['you'], ['daily'])).toBe('daily');
  expect(act(() => nav.goTab('train', false))).toBe('train');
  expect(cur).toBe(0);
  act(() => nav.go('train/r/pull'));
  expect(act(() => nav.goTab('train', true))).toBe('train');
  expect(cur).toBe(0);
});

test('back after a delete skips the pages that are gone', () => {
  act(() => nav.goTab('you', false));
  for (const p of ['you/body', 'you/body/a', 'you/body/edit/a']) act(() => nav.go(p));
  expect(act(() => nav.goBack('you/body'))).toBe('you/body');
  expect(swipe()).toBe('you');
});

test('back works the same after a reload', async () => {
  act(() => nav.goTab('train', false));
  act(() => nav.go('train/history'));
  act(() => nav.go('train/w/1'));
  await load();
  expect(act(() => nav.goBack('train/history'))).toBe('train/history');
  expect(swipe()).toBe('train');
});

test('a page opened from outside goes back to its default parent', () => {
  act(() => nav.go('timers', true));
  expect(nav.parentOf(['train'], ['daily'])).toBe('train');
  expect(act(() => nav.goBack('train'))).toBe('train');
  expect(cur).toBe(0);
});

test('a tab still opens when the first entry cannot be reached', () => {
  act(() => nav.go('timers'));
  entries[1].state = { at: 1 };
  entries = [entries[1]];
  cur = 0;
  act(() => nav.goTab('focus', false));
  vi.advanceTimersByTime(400);
  settle();
  expect(shown).toBe('focus');
});
