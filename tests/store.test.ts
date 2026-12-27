/** Data that cannot be read must never be lost. */
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

let saved: Map<string, string>, full: boolean;
beforeEach(() => {
  saved = new Map();
  full = false;
  vi.resetModules();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => { if (full) throw new Error('full'); saved.set(k, v); },
    removeItem: (k: string) => { saved.delete(k); },
  });
});
afterEach(() => vi.unstubAllGlobals());

test('unreadable data is copied aside, then saving goes on', async () => {
  saved.set('gxdly', 'broken');
  const store = await import('../src/lib/store');
  store.update((d) => { d.counter = 3; });
  store.flush();
  expect(saved.get('gxdly-damaged')).toBe('broken');
  expect(JSON.parse(saved.get('gxdly')!).counter).toBe(3);
});

test.each(['no room for a copy', 'an older copy exists'])('%s: nothing is overwritten until the owner agrees', async (why) => {
  saved.set('gxdly', 'broken');
  if (why === 'an older copy exists') saved.set('gxdly-damaged', 'older'); else full = true;
  const store = await import('../src/lib/store');
  full = false;
  store.update((d) => { d.counter = 3; });
  store.flush();
  expect(saved.get('gxdly')).toBe('broken');
  expect(store.damagedCopy()).toBe('broken');
  store.dropDamaged();
  store.flush();
  expect(JSON.parse(saved.get('gxdly')!).counter).toBe(3);
});
