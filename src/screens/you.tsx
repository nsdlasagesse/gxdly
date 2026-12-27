/** Level, body, league, achievements, then the settings with the backup file. */
import { useEffect, useState } from 'preact/hooks';
import { describe, lastBackup, noteBackup } from '../lib/backup';
import { exportBackup, isInstalled, offlineReady, ring, unlockSound } from '../lib/device';
import { shortDate } from '../lib/date';
import { useToday } from '../lib/hooks';
import { achievements, league, levelOf, streak, TIERS, totalXp } from '../lib/progress';
import { parseState } from '../lib/schema';
import { replace, savingLocked, update, useStore } from '../lib/store';
import type { State } from '../lib/types';
import { Crest, Icon, Medal } from '../ui/icons';
import { Bar, Confirm, LinkRow, Screen, Section, toast } from '../ui/parts';
import { BodyFigures } from './body';
import { Stats } from './train';

export function You() {
  const s = useStore(), today = useToday();
  const xp = totalXp(s), lv = levelOf(xp), l = league(s, today), all = achievements(s), scan = s.scans.at(-1);
  return (
    <Screen title="You">
      <div class="card">
        <p class="serif ttl">Level {lv.level}</p>
        <p class="muted sm num">{(lv.need - lv.into).toLocaleString('en-GB')} XP to level {lv.level + 1}</p>
        <Bar share={lv.into / lv.need} />
        <Stats items={[[streak(s, today), 'day streak'], [s.workouts.length, 'sessions'], [s.focus.length, 'blocks']]} />
      </div>
      <ul class="list"><LinkRow to="you/league" title="Your league" detail={l.next ? `${l.toNext} points to ${l.next}` : 'The top. Stay there.'} aside={l.name} /></ul>
      <Section title="Body" aside={scan && `${shortDate(scan.day)} ${scan.day.slice(0, 4)}`}>
        {scan ? <a class="card session go" href="#/you/body"><BodyFigures scan={scan} /><Icon name="chevron" size={18} /></a>
          : <ul class="list"><LinkRow to="you/body" title="Body profile" detail="Muscle, fat and weight from your scale" /></ul>}
      </Section>
      <Section title="App">
        <ul class="list">
          <LinkRow to="you/settings" title="Settings and backup" detail="Sound, offline, save or restore" />
          <LinkRow to="you/guide" title="Find your way" detail="Where everything is" />
        </ul>
      </Section>
      <Section title="Achievements" aside={`${all.filter((a) => a.got).length} of ${all.length}`}>
        <ul class="list">{all.map((a) => (
          <li key={a.id}><Medal size={36} dim={!a.got} /><span class="grow"><span>{a.name}</span><span class="muted sm">{a.how}</span></span>
            {a.got ? <span class="lilac sm">Unlocked</span> : <span class="muted"><Icon name="lock" size={16} /><span class="sr">Locked</span></span>}</li>
        ))}</ul>
      </Section>
    </Screen>
  );
}

export function SettingsScreen() {
  const s = useStore();
  const [incoming, setIncoming] = useState<State | null>(null), [error, setError] = useState('');
  const [installed] = useState(isInstalled), [saved, setSaved] = useState(lastBackup), [offline, setOffline] = useState(false);
  useEffect(() => { void offlineReady().then(setOffline, () => {}); }, []);
  return (
    <Screen title="Settings" back="you">
      {!installed && (
        <div class="card"><p>Put Gxdly on your home screen</p>
          <p class="muted sm">On iPhone, open this page in Safari, tap Share (behind ••• on recent versions), then Add to Home Screen. The icon keeps its own data. Already logged something here? Save a backup below, then restore it from the icon.</p></div>
      )}
      <div class="card" role="status">
        <p>{offline ? 'Ready without internet' : 'Saving the app on this phone'}</p>
        <p class="muted sm">{offline ? 'The whole app is on this phone. It opens with the computer off.' : 'Keep Gxdly open until this says it is ready.'}</p>
      </div>
      <label class="card switch">
        <span class="grow"><span>Sound</span><span class="muted sm">Bells for timers, rest and breathing. If you hear nothing, turn Silent Mode off</span></span>
        <input type="checkbox" role="switch" checked={s.settings.sound} onChange={(e) => {
          const on = e.currentTarget.checked;
          unlockSound();
          update((d) => { d.settings.sound = on; });
          if (on) ring();
        }} />
      </label>
      <div class="card">
        <p>Backup</p>
        <p class="muted sm">Everything lives on this phone only. Save a file now and then, and before changing phone.{saved && ` Last backup: ${shortDate(saved)} ${saved.slice(0, 4)}.`}</p>
        <div class="row">
          <button class="btn ghost" onClick={async () => { if (await exportBackup()) { noteBackup(); setSaved(lastBackup()); toast('Backup file ready'); } }}>Save a backup</button>
          <label class="btn ghost file">Restore<input type="file" accept="application/json,.json" onChange={async (e) => {
            const input = e.currentTarget, file = input.files?.[0];
            if (!file) return;
            // Nothing is saved over unreadable data, so a restore would be lost.
            if (savingLocked()) { input.value = ''; setError('First save, then delete, the unreadable data shown at the top.'); return; }
            const state = parseState(await file.text());
            input.value = '';
            setError(state ? '' : 'This file is not a Gxdly backup. Pick one named gxdly-backup.');
            setIncoming(state);
          }} /></label>
        </div>
        {error && <p class="sm" role="alert">{error}</p>}
      </div>
      <p class="muted sm credits">Gxdly 1.0. Fonts: <a href="https://github.com/octaviopardo/EBGaramond12">EB Garamond</a> by Georg Duffner and Octavio Pardo, <a href="https://github.com/rsms/inter">Inter</a> by Rasmus Andersson, both under the SIL Open Font License 1.1. Interface built with <a href="https://github.com/preactjs/preact">Preact</a>, MIT License.</p>
      {incoming && <Confirm title="Restore this backup?" text={`The file holds ${describe(incoming)}. It replaces what is on this phone: ${describe(s)}.`} action="Restore"
        onYes={() => { replace(incoming); toast('Backup restored'); }} onClose={() => setIncoming(null)} />}
    </Screen>
  );
}

export function LeagueScreen() {
  const s = useStore(), today = useToday(), l = league(s, today);
  const at = TIERS.findIndex((t) => t.id === l.tier);
  return (
    <Screen title="Your league" kicker="You against your last 42 days" back="you">
      <div class="crest-hero"><Crest tier={l.tier} size={112} />
        <p class="serif ttl">{l.name}</p>
        <p class="muted sm num">{l.points} points{l.next ? `, ${l.toNext} to ${l.next}` : ''}</p><Bar share={l.share} /></div>
      <ol class="tiers">{TIERS.map((t, i) => (
        <li key={t.id} class={i === at ? 'cur' : ''} aria-current={i === at ? 'true' : undefined}><Crest tier={t.id} dim={i > at} />
          <span>{t.name}</span>{i > at && <><Icon name="lock" size={12} /><span class="sr">locked</span></>}</li>
      ))}</ol>
      <Section title="Eight signals" aside="Out of 100">
        <ul class="card signals">{l.signals.map((x) => (
          <li key={x.name}><span class="grow"><span>{x.name}</span><span class="muted sm">{x.goal}</span></span><Bar share={x.score / 100} /><span class="num">{x.score}</span></li>
        ))}</ul>
      </Section>
      <p class="muted sm">Missed days fade out of the count after 42 days, so a bad week never sticks.</p>
    </Screen>
  );
}
