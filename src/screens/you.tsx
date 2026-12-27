/** Level, achievements, league, settings and the backup file. */
import { useEffect, useState } from 'preact/hooks';
import { exportBackup, offlineReady, ring, unlockSound } from '../lib/device';
import { useToday } from '../lib/hooks';
import { achievements, league, levelOf, streak, TIERS, totalXp } from '../lib/progress';
import { parseState } from '../lib/schema';
import { replace, update, useStore } from '../lib/store';
import type { State } from '../lib/types';
import { Crest, Icon, Medal } from '../ui/icons';
import { Bar, Confirm, LinkRow, Screen, Section, toast } from '../ui/parts';
import { Stats } from './train';

export function You() {
  const s = useStore(), today = useToday();
  const xp = totalXp(s), lv = levelOf(xp), l = league(s, today), all = achievements(s);
  return (
    <Screen title="You">
      <div class="card">
        <p class="serif ttl">Level {lv.level}</p>
        <p class="muted sm num">{(lv.need - lv.into).toLocaleString('en-GB')} XP to level {lv.level + 1}</p>
        <Bar share={lv.into / lv.need} />
        <Stats items={[[streak(s, today), 'day streak'], [s.workouts.length, 'sessions'], [s.focus.length, 'blocks']]} />
      </div>
      <ul class="list"><LinkRow to="you/league" title="Your league" detail={l.next ? `${l.toNext} points to ${l.next}` : 'The top. Stay there.'} aside={l.name} /></ul>
      <Section title="Achievements" aside={`${all.filter((a) => a.got).length} of ${all.length}`}>
        <ul class="list">{all.map((a) => (
          <li key={a.id}><Medal size={36} dim={!a.got} /><span class="grow"><span>{a.name}</span><span class="muted sm">{a.how}</span></span>
            {a.got ? <span class="lilac sm">Unlocked</span> : <span class="muted"><Icon name="lock" size={16} /><span class="sr">Locked</span></span>}</li>
        ))}</ul>
      </Section>
      <Settings s={s} />
    </Screen>
  );
}

function Settings({ s }: { s: State }) {
  const [incoming, setIncoming] = useState<State | null>(null), [error, setError] = useState('');
  const [installed, setInstalled] = useState(true), [offline, setOffline] = useState(false);
  useEffect(() => { void offlineReady().then(setOffline, () => {}); }, []);
  useEffect(() => { setInstalled(matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true); }, []);
  return (
    <Section title="Settings">
      {!installed && (
        <div class="card"><p>Put Gxdly on your home screen</p>
          <p class="muted sm">On iPhone, open this page in Safari, tap Share, then Add to Home Screen. Do it before you log anything: the installed app keeps its own data.</p></div>
      )}
      <div class="card" role="status">
        <p>{offline ? 'Ready without internet' : 'Saving the app on this phone'}</p>
        <p class="muted sm">{offline ? 'The whole app is on this phone. It opens with the computer off.' : 'Keep Gxdly open until this says it is ready.'}</p>
      </div>
      <label class="card switch">
        <span class="grow"><span>Sound</span><span class="muted sm">Bells for timers, rest and breathing</span></span>
        <input type="checkbox" role="switch" checked={s.settings.sound} onChange={(e) => {
          const on = e.currentTarget.checked;
          unlockSound();
          update((d) => { d.settings.sound = on; });
          if (on) ring();
        }} />
      </label>
      <div class="card">
        <p>Backup</p>
        <p class="muted sm">Everything lives on this phone only. Save a file now and then, and before changing phone.</p>
        <div class="row">
          <button class="btn ghost" onClick={() => void exportBackup()}>Save a backup</button>
          <label class="btn ghost file">Restore<input type="file" accept="application/json,.json" onChange={async (e) => {
            const input = e.currentTarget, file = input.files?.[0];
            if (!file) return;
            const state = parseState(await file.text());
            input.value = '';
            setError(state ? '' : 'This file is not a Gxdly backup. Pick one named gxdly-backup.');
            setIncoming(state);
          }} /></label>
        </div>
        {error && <p class="sm" role="alert">{error}</p>}
      </div>
      <p class="muted sm credits">Gxdly 1.0. Fonts: <a href="https://github.com/octaviopardo/EBGaramond12">EB Garamond</a> by Georg Duffner and Octavio Pardo, <a href="https://github.com/rsms/inter">Inter</a> by Rasmus Andersson, both under the SIL Open Font License 1.1. Interface built with <a href="https://github.com/preactjs/preact">Preact</a>, MIT License.</p>
      {incoming && <Confirm title="Restore this backup?" text={`It holds ${incoming.workouts.length} workouts and ${incoming.tasks.length} tasks. It replaces what is on this phone.`} action="Restore"
        onYes={() => { replace(incoming); toast('Backup restored'); }} onClose={() => setIncoming(null)} />}
    </Section>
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
