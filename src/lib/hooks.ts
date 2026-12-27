/** Small hooks: the current time, today, and the page address. */
import { useEffect, useState } from 'preact/hooks';
import { toDay } from './date';

/** Re-renders every `ms` while active, and at once when the app comes back. */
export function useNow(active: boolean, ms = 250): number {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const tick = () => set(Date.now());
    tick();
    document.addEventListener('visibilitychange', tick);
    const timer = active ? setInterval(tick, ms) : undefined;
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [active, ms]);
  // A clock may start between two ticks.
  return active ? Math.max(now, Date.now()) : now;
}

export const useToday = (): string => toDay(useNow(true, 30_000));

/** When the pressed button is gone, focus moves to `selector` instead of the top of the page. */
export function keepFocus(selector: string): void {
  requestAnimationFrame(() => setTimeout(() => {
    if (!document.activeElement || document.activeElement === document.body) {
      (document.querySelector<HTMLElement>(selector) ?? document.querySelector<HTMLElement>('h1'))?.focus({ preventScroll: true });
    }
  }));
}

const path = () => location.hash.replace(/^#\/?/, '') || 'daily';
export function useRoute(): string[] {
  const [route, set] = useState(path);
  useEffect(() => {
    const sync = () => set(path());
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);
  return route.split('/');
}
/** `swap` replaces the page in the history, so Back never returns to a finished step. */
export function go(to: string, swap = false): void {
  if (swap) location.replace(`#/${to}`); else location.hash = `/${to}`;
}
