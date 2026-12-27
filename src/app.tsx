/** Picks the screen from the address, and holds what stays on every screen. */
import { useState } from 'preact/hooks';
import { exportBackup } from './lib/device';
import { damagedCopy, dropDamaged, savingLocked, useStore, useSaveFailed } from './lib/store';
import { useRoute } from './lib/hooks';
import { goTab } from './lib/nav';
import { Icon, Sprite } from './ui/icons';
import { NowBar } from './ui/now';
import { Confirm, ToastHost } from './ui/parts';
import { Blueprint, ChapterScreen } from './screens/blueprint';
import { Body, BodyForm } from './screens/body';
import { Box, Meditation, SittingWatcher, WimHof } from './screens/breathe';
import { Daily } from './screens/daily';
import { Focus, FocusWatcher } from './screens/focus';
import { Guide } from './screens/guide';
import { LiveSession, RestWatcher } from './screens/live';
import { PerfectWeek, Rituals } from './screens/rituals';
import { Session } from './screens/session';
import { EditHabits, EditReading, Reading } from './screens/texts';
import { Timers, TimerWatcher } from './screens/timers';
import { History, RoutineDetail, Train } from './screens/train';
import { LeagueScreen, SettingsScreen, You } from './screens/you';

const TABS = [['daily', 'Daily'], ['focus', 'Focus'], ['train', 'Train'], ['rituals', 'Rituals'], ['you', 'You']] as const;

function pick([a, b, c, d]: string[]) {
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
    case 'you':
      if (b === 'league') return <LeagueScreen />;
      if (b === 'settings') return <SettingsScreen />;
      if (b === 'guide') return <Guide />;
      if (b === 'body') return c === 'new' ? <BodyForm /> : c === 'edit' ? <BodyForm id={d} /> : <Body id={c} />;
      return <You />;
    default:
      if (b === 'blueprint') return c ? <ChapterScreen id={c} /> : <Blueprint />;
      if (b === 'habits') return <EditHabits />;
      if (b === 'read') return c === 'edit' ? <EditReading /> : <Reading index={Number(c)} />;
      return <Daily />;
  }
}

/** Says that saved data could not be read, and hands over the raw copy. */
function Damaged() {
  const [raw, setRaw] = useState(damagedCopy), [asking, setAsking] = useState(false);
  if (raw === null) return null;
  return (
    <div class="alert" role="alert">
      <p>Your earlier data could not be read. {savingLocked() ? 'It is still on this phone, so nothing new is saved for now. Save the copy, then delete it here.' : 'A copy is kept on this phone.'}</p>
      <div class="row">
        <button class="btn primary" onClick={() => void exportBackup(raw)}>Save the copy</button>
        <button class="btn ghost" onClick={() => setAsking(true)}>Delete the copy</button>
      </div>
      {asking && <Confirm title="Delete the unreadable data?" text="This cannot be undone. Save the copy first if you may want it back." action="Delete it"
        onYes={() => { dropDamaged(); setRaw(damagedCopy()); }} onClose={() => setAsking(false)} />}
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
      {failed && <p class="alert" role="alert">This phone refused to save. Save a backup from You, Settings now, then free some space.</p>}
      <Damaged />
      <div key={route.join('/')} class="page">{pick(route)}</div>
      <FocusWatcher />
      <TimerWatcher />
      <RestWatcher />
      <SittingWatcher />
      <ToastHost />
      {!working && <NowBar path={route.join('/')} />}
      {!working && (
        <nav class="tabs" aria-label="Main">
          {TABS.map(([id, name]) => <a key={id} href={`#/${id}`} aria-current={tab === id ? 'page' : undefined}
            onClick={(e) => { e.preventDefault(); goTab(id, tab === id); }}><Icon name={id} size={22} />{name}</a>)}
        </nav>
      )}
    </>
  );
}
