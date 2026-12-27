/** The single source of truth: loaded from the phone, saved after each change. */
import { useEffect, useState } from 'preact/hooks';
import { emptyState, parseState } from './schema';
import type { State } from './types';

const KEY = 'gxdly';
const DAMAGED = 'gxdly-damaged';

let state: State = load();
let saveFailed = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load(): State {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return emptyState(); }
  if (!raw) return emptyState();
  const parsed = parseState(raw);
  if (parsed) return parsed;
  // Never overwrite data we could not read: keep a copy aside.
  try { if (localStorage.getItem(DAMAGED) === null) localStorage.setItem(DAMAGED, raw); } catch { /* storage full */ }
  return emptyState();
}

/** Data we could not read, kept until the owner lets it go. */
export function damagedCopy(): string | null {
  try { return localStorage.getItem(DAMAGED); } catch { return null; }
}
export const dropDamaged = (): void => localStorage.removeItem(DAMAGED);

export function flush(): void {
  if (timer === undefined) return;
  clearTimeout(timer);
  timer = undefined;
  let failed = false;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { failed = true; }
  if (failed !== saveFailed) { saveFailed = failed; emit(); }
}

export const getState = (): State => state;

/** Change a copy, then publish it: `update((s) => { s.counter++ })`. */
export function update(change: (draft: State) => void): void {
  const draft = structuredClone(state);
  change(draft);
  replace(draft);
}

export function replace(next: State): void {
  state = next;
  if (timer === undefined) timer = setTimeout(flush, 150);
  emit();
}

function useSnapshot<T>(read: () => T): T {
  const [value, set] = useState(read);
  useEffect(() => {
    const sync = () => set(() => read());
    listeners.add(sync);
    sync();
    return () => { listeners.delete(sync); };
  }, []);
  return value;
}
export const useStore = (): State => useSnapshot(getState);
export const useSaveFailed = (): boolean => useSnapshot(() => saveFailed);

export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  // Another tab saved: follow it instead of overwriting it.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    const parsed = parseState(e.newValue);
    if (parsed) { clearTimeout(timer); timer = undefined; state = parsed; emit(); }
  });
}
