/** Phone features: sound, screen wake lock, backup file. Each one fails quietly when missing. */
import { useEffect } from 'preact/hooks';
import { toDay } from './date';
import { flush, getState } from './store';

let audio: AudioContext | null = null;

/** Call it inside a tap: phones only allow sound after one. */
export function unlockSound(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') void audio.resume();
  } catch { /* no audio on this device */ }
}

// Every tap wakes the sound again: the phone cuts it when it locks or restarts the app.
if (typeof document !== 'undefined') document.addEventListener('click', unlockSound);

/** A soft bell. `high` marks an end. */
export function ring(high = false): void {
  if (!getState().settings.sound || audio?.state !== 'running') return;
  const t = audio.currentTime;
  for (const [f, v] of high ? [[660, 0.2], [990, 0.12]] : [[520, 0.18]]) {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(v, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 1);
  }
}

/** Keeps the screen on while `active`. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null, over = false;
    const ask = async () => {
      if (document.hidden) return;
      try {
        const got = await navigator.wakeLock.request('screen');
        if (over) void got.release(); else lock = got;
      } catch { /* low battery, or refused */ }
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release();
    };
  }, [active]);
}

/** True once the whole app is saved on the phone. Waits for a first install to finish. */
export async function offlineReady(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return false;
  await navigator.serviceWorker.ready;
  const parts = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src],link[rel=stylesheet]')];
  const found = await Promise.all(['./', ...parts.map((x) => ('src' in x ? x.src : x.href))].map((x) => caches.match(x)));
  return found.every((x) => x !== undefined);
}

/** Opened from its icon, not in a browser tab. The two do not share their data. */
export const isInstalled = (): boolean =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** False when the user closed the share sheet. */
export async function exportBackup(raw?: string): Promise<boolean> {
  flush();
  const name = `gxdly-${raw === undefined ? 'backup' : 'damaged'}-${toDay()}.json`;
  const file = new File([raw ?? JSON.stringify(getState())], name, { type: 'application/json' });
  // An installed iPhone app cannot download: its share sheet offers "Save to Files".
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
