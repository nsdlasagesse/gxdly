/** Line icons, gem crests and the medal. Gradients live once in <Sprite/>. */
import type { Tier } from '../lib/progress';

const PATHS = {
  daily: 'M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z',
  focus: 'M12 5a8 8 0 100 16 8 8 0 000-16zM12 9v4l2.5 2M9 2h6',
  train: 'M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12',
  rituals: 'M4 12c3-6 13-6 16 0-3 6-13 6-16 0zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  you: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  chevron: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  check: 'M5 12.5l4.6 4.6L19 7.5',
  close: 'M6 6l12 12M18 6L6 18',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
} as const;

export function Icon({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) {
  return <svg class="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={PATHS[name]} /></svg>;
}

/** Light, middle, deep, and rim colours of each stone. */
const STONES: Record<Tier, [string, string, string, string]> = {
  emerald: ['#B4F7E6', '#22C9A4', '#06594A', '#B4F7E6'],
  sapphire: ['#B5DEFF', '#2E8FEF', '#0A3580', '#B5DEFF'],
  ruby: ['#FFB8C0', '#E52B45', '#650616', '#FFB8C0'],
  amethyst: ['#E6CCFF', '#9B4BFF', '#36108A', '#E6CCFF'],
  onyx: ['#7A7388', '#24202C', '#050407', '#E4E0EA'],
  goat: ['#FFFFFF', '#E9A8FF', '#5B2BD6', '#FFF4FF'],
};

export function Sprite() {
  return (
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <defs>
        {Object.entries(STONES).map(([id, [light, mid, deep, rim]]) => [
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color={rim} /><stop offset=".5" stop-color={id === 'onyx' ? '#8C8698' : mid} /><stop offset="1" stop-color={rim} />
          </linearGradient>,
          <linearGradient id={`${id}-gem`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color={light} /><stop offset=".55" stop-color={mid} /><stop offset="1" stop-color={deep} />
          </linearGradient>,
          <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color={deep} /><stop offset="1" stop-color="#050407" />
          </linearGradient>,
        ])}
        <linearGradient id="medal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#FFF4FF" /><stop offset=".35" stop-color="#FF9DE6" />
          <stop offset=".65" stop-color="#9B6BFF" /><stop offset="1" stop-color="#6FE7FF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Crest({ tier, size = 34, dim = false }: { tier: Tier; size?: number; dim?: boolean }) {
  const fill = (part: string) => `url(#${tier}-${part})`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" opacity={dim ? 0.6 : 1}>
      <path d="M32 4l23 13v26L32 58 9 43V17z" fill={fill('back')} stroke={fill('rim')} stroke-width="2.4" stroke-linejoin="round" />
      <path d="M32 9.5l18 10.2v20.6L32 51.6 14 40.3V19.7z" fill="none" stroke={STONES[tier][1]} stroke-opacity=".55" stroke-width=".8" />
      <path d="M32 13l13 12-13 17-13-17z" fill={fill('gem')} />
      <path d="M32 13l-13 12h13z" fill="#fff" fill-opacity=".38" /><path d="M32 13l13 12H32z" fill="#fff" fill-opacity=".14" />
      <path d="M45 25L32 42V25z" fill="#000" fill-opacity=".32" />
      <rect x="12" y="44" width="40" height="7" rx="2" fill={fill('gem')} stroke={fill('rim')} />
    </svg>
  );
}

export function Medal({ size = 40, dim = false }: { size?: number; dim?: boolean }) {
  const paint = dim ? '#80779A' : 'url(#medal)';
  return (
    <svg class="medal" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="#241A36" stroke={paint} stroke-width="3" />
      <circle cx="32" cy="32" r="21" fill="none" stroke={dim ? '#3A3148' : '#9B6BFF'} />
      <path d="M32 19l3.8 8.4 9.2 1-6.9 6.1 2 9L32 38.9l-8.1 4.6 2-9-6.9-6.1 9.2-1z" fill={paint} />
    </svg>
  );
}
