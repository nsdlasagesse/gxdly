/** Picks the screen from the address, and holds what stays on every screen. */
import { useState } from 'preact/hooks';
import { exportBackup } from './lib/device';
import { damagedCopy, dropDamaged, useStore, useSaveFailed } from './lib/store';
import { useRoute } from './lib/hooks';
import { Icon, Sprite } from './ui/icons';
import { ToastHost } from './ui/parts';
import { Box, Meditation, WimHof } from './screens/breathe';
import { Daily } from './screens/daily';
import { Focus, FocusWatcher } from './screens/focus';
import { LiveSession } from './screens/live';
import { PerfectWeek, Rituals } from './screens/rituals';
import { Session } from './screens/session';
import { Timers, TimerWatcher } from './screens/timers';
import { History, RoutineDetail, Train } from './screens/train';
import { LeagueScreen, You } from './screens/you';

const TABS = [['daily', 'Daily'], ['focus', 'Focus'], ['train', 'Train'], ['rituals', 'Rituals'], ['you', 'You']] as const;

function pick([a, b, c]: string[]) {
  switch (a) {
    case 'focus': return <Focus />;
    case 'timers': return <Timers />;
    case 'train':
      if (b === 'live') return <LiveSession />;
      if (b === 'history') return <History />;
      if (b === 'r') return <RoutineDetail id={c} />;
      if (b === 'w' || b === 'done') return <Session id={c} fresh={b === 'done'} />;
      return <Train />;
    case 'rituals':
      if (b === 'box') return <Box />;
      if (b === 'meditation') return <Meditation />;
      if (b === 'wimhof') return <WimHof />;
      if (b === 'week') return <PerfectWeek />;
      return <Rituals />;
    case 'you': return b === 'league' ? <LeagueScreen /> : <You />;
    default: return <Daily />;
  }
}

/** Says that saved data could not be read, and hands over the raw copy. */
function Damaged() {
  const [raw, setRaw] = useState(damagedCopy);
  if (raw === null) return null;
  return (
    <div class="alert" role="alert">
      <p>Your earlier data could not be read. A copy is kept on this phone.</p>
      <div class="row">
        <button class="btn primary" onClick={() => void exportBackup(raw)}>Save the copy</button>
        <button class="btn ghost" onClick={() => { dropDamaged(); setRaw(null); }}>Delete the copy</button>
      </div>
    </div>
  );
}

export function App() {
  const route = useRoute(), failed = useSaveFailed(), live = useStore().live;
  const working = route[0] === 'train' && route[1] === 'live' && !!live;
  const tab = route[0] === 'timers' ? 'train' : route[0];
  return (
    <>
      <Sprite />
      <a class="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('h1')?.focus(); }}>Skip to content</a>
      {failed && <p class="alert" role="alert">This phone refused to save. Free some space, then save a backup from You.</p>}
      <Damaged />
      <div key={route.join('/')} class="page">{pick(route)}</div>
      <FocusWatcher />
      <TimerWatcher />
      <ToastHost />
      {!working && (
        <nav class="tabs" aria-label="Main">
          {TABS.map(([id, name]) => <a key={id} href={`#/${id}`} aria-current={tab === id ? 'page' : undefined}><Icon name={id} size={22} />{name}</a>)}
        </nav>
      )}
    </>
  );
}
