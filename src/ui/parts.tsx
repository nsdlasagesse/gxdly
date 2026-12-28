/** Shared building blocks: screen frame, sections, choices, steppers, dialogs, toast, ring. */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { goBack, parentOf, takeLanding } from '../lib/nav';
import { Icon } from './icons';

/** Names shown on the way back, as iPhone apps do. */
const NAMES: Record<string, string> = {
  daily: 'Daily', 'daily/blueprint': 'Blueprint', focus: 'Focus', train: 'Train', 'train/history': 'All sessions', 'train/live': 'Session', timers: 'Timers',
  rituals: 'Rituals', 'rituals/wimhof': 'Wim Hof', you: 'You', 'you/body': 'Body', 'you/league': 'League', 'you/settings': 'Settings', 'you/guide': 'Find your way',
};

/** `back` lists the pages that can lead here, the default first. `action` stays in the top bar. */
export function Screen({ title, kicker, back, action, centered, children }: {
  title: string; kicker?: ComponentChildren; back?: string | string[]; action?: ComponentChildren; centered?: boolean; children: ComponentChildren;
}) {
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { document.title = `${title} | Gxdly`; }, [title]);
  const [up] = useState(() => (back ? parentOf([back].flat(), Object.keys(NAMES)) : null));
  const [scrolled, setScrolled] = useState(false);
  // A new screen starts at its title. A step back returns to the same place, on the link that was used.
  useLayoutEffect(() => {
    const { y, from } = takeLanding();
    scrollTo(0, y);
    const link = from ? document.querySelector<HTMLElement>(`main a[href=${JSON.stringify(`#/${from}`)}]`) : null;
    (link ?? h1.current)?.focus({ preventScroll: true });
  }, []);
  // Once the title scrolls away, the top bar takes it over.
  useEffect(() => {
    if (!up || !h1.current) return;
    const seen = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting && e.boundingClientRect.top < 60), { rootMargin: '-48px 0px 0px' });
    seen.observe(h1.current);
    return () => seen.disconnect();
  }, [up]);
  return (
    <main id="main" class={`screen ${centered ? 'centered' : ''}`}>
      {up && (
        <div class={`top ${scrolled ? 'on' : ''}`}>
          <a class="back" href={`#/${up}`} aria-label={`Back to ${NAMES[up] ?? 'the page before'}`} onClick={(e) => { e.preventDefault(); goBack(up); }}><Icon name="back" />{NAMES[up] ?? 'Back'}</a>
          <span aria-hidden="true">{title}</span>
          {action}
        </div>
      )}
      {kicker && <p class="kicker">{kicker}</p>}
      <h1 ref={h1} tabIndex={-1}>{title}</h1>
      {children}
    </main>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ComponentChildren; children: ComponentChildren }) {
  return (
    <section>
      <div class="sec"><h2>{title}</h2>{aside && <p class="muted sm num">{aside}</p>}</div>
      {children}
    </section>
  );
}

/** One choice among a few, as real radio buttons. */
export function Choice<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: { value: T; text: string }[]; value: T; onChange: (v: T) => void;
}) {
  const [name] = useState(() => `c${Math.random().toString(36).slice(2)}`);
  return (
    <fieldset class="seg">
      <legend class="sr">{label}</legend>
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span>{o.text}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Stepper({ label, value, onChange, step = 1, min = 0, max = 999, unit = '' }: {
  label: string; value: number; onChange: (v: number) => void;
  step?: number; min?: number; max?: number; unit?: string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <div class="stepper" role="group" aria-label={label}>
      <button type="button" class="step" aria-label={`Less, ${label}`} disabled={value <= min} onClick={() => set(value - step)}>−</button>
      <output class="serif">{value}{unit && <small> {unit}</small>}</output>
      <button type="button" class="step" aria-label={`More, ${label}`} disabled={value >= max} onClick={() => set(value + step)}>+</button>
    </div>
  );
}

export function Confirm({ title, text, action, onYes, onClose }: {
  title: string; text: string; action: string; onYes: () => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby="dlg-t" aria-describedby="dlg-d" onClose={onClose}>
      <h2 id="dlg-t" class="serif">{title}</h2>
      <p id="dlg-d" class="muted">{text}</p>
      <div class="row">
        <button class="btn ghost" onClick={() => ref.current?.close()}>Cancel</button>
        <button class="btn primary" onClick={() => { ref.current?.close(); onYes(); }}>{action}</button>
      </div>
    </dialog>
  );
}

// A message sent before the host is ready waits for it.
let waiting = '';
let show: (text: string) => void = (text) => { waiting = text; };
export const toast = (text: string): void => show(text);
export function ToastHost() {
  // The id makes the same text twice in a row show, and be read, twice.
  const [msg, set] = useState({ text: '', id: 0 });
  useEffect(() => {
    show = (text) => set((m) => ({ text, id: m.id + 1 }));
    if (waiting) show(waiting);
    waiting = '';
  }, []);
  useEffect(() => {
    if (!msg.text) return;
    const t = setTimeout(() => show(''), 4000);
    return () => clearTimeout(t);
  }, [msg.id]);
  return <div class="toast-host" role="status">{msg.text && <p key={msg.id} class="toast">{msg.text}</p>}</div>;
}

/** `share` goes from 0 to 1. */
export function Ring({ share, children }: { share: number; children: ComponentChildren }) {
  return (
    <div class="ring">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="92" class="trk" />
        <circle cx="100" cy="100" r="92" class="arc" pathLength={100} stroke-dasharray="100"
          stroke-dashoffset={100 - Math.min(1, Math.max(0, share)) * 100} transform="rotate(-90 100 100)" />
      </svg>
      <div>{children}</div>
    </div>
  );
}

export function Bar({ share }: { share: number }) {
  return <span class="bar" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, share))})` }} /></span>;
}

export function LinkRow({ to, title, detail, aside }: { to: string; title: string; detail?: string; aside?: string }) {
  return (
    <li><a href={`#/${to}`}>
      <span class="grow"><span>{title}</span>{detail && <span class="muted sm">{detail}</span>}</span>
      {aside && <span class="lilac sm num">{aside}</span>}<Icon name="chevron" size={18} />
    </a></li>
  );
}
