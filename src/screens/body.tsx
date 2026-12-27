/** Body profile: the latest scan at a glance, past scans, and the form. It states facts, it never gives advice. */
import { useState } from 'preact/hooks';
import { change, composition, FIELDS, isDay, parseLine, readDraft, REQUIRED, saveScan, show, spread, symmetry, type Draft, type Errors, type Share } from '../lib/body';
import { count, shortDate } from '../lib/date';
import { keepFocus, useToday } from '../lib/hooks';
import { goBack, parentOf } from '../lib/nav';
import { newId, update, useStore } from '../lib/store';
import type { Scan } from '../lib/types';
import { Bar, Confirm, LinkRow, Screen, Section, toast } from '../ui/parts';

const dated = (day: string) => `${shortDate(day)} ${day.slice(0, 4)}`;

/** The three numbers that matter most, also shown on You. */
export function BodyFigures({ scan }: { scan: Scan }) {
  const [muscle, fat] = composition(scan);
  return (
    <span class="figures">
      <span><b class="serif">{show(muscle.percent)}%</b> muscle</span>
      <span><b class="serif">{show(fat.percent)}%</b> fat</span>
      <span><b class="serif">{show(scan.v.weight!)}</b> kg</span>
    </span>
  );
}

function Shares({ items }: { items: Share[] }) {
  return (
    <ul class="card shares">{items.map((x) => (
      <li key={x.name}>
        <span class="spread"><span>{x.name}{x.detail && <span class="muted sm"> {x.detail}</span>}</span><span class="num">{show(x.percent)}%</span></span>
        <Bar share={x.percent / 100} />
      </li>
    ))}</ul>
  );
}

export function Body({ id }: { id?: string }) {
  const { scans } = useStore();
  const at = id ? scans.findIndex((x) => x.id === id) : scans.length - 1;
  const scan = scans[at], was = scans[at - 1];
  if (!scan) {
    return (
      <Screen title={id ? 'Scan not found' : 'Body'} back={id ? 'you/body' : 'you'}>
        <p class="card">Copy the numbers from your smart scale here. You see your body at a glance, and what changes from one scan to the next.</p>
        <p class="muted sm">They stay on this phone.</p>
        <a class="btn primary wide" href="#/you/body/new">Add a scan</a>
      </Screen>
    );
  }
  const parts = composition(scan), before = was && composition(was);
  const sides = symmetry(scan), muscle = spread(scan, 'muscle'), fat = spread(scan, 'fat');
  const others = FIELDS.filter((x) => x.group === 'Other markers' && scan.v[x.key] !== undefined);
  return (
    <Screen title={id ? 'Body scan' : 'Body'} kicker={dated(scan.day)} back={id ? 'you/body' : 'you'}>
      <div class="card">
        <BodyFigures scan={scan} />
        <div class="split" aria-hidden="true">{parts.map((p) => <i key={p.name} class={p.name.toLowerCase()} style={{ flexGrow: p.percent }} />)}</div>
        <ul class="key">{parts.map((p) => (
          <li key={p.name}><i class={p.name.toLowerCase()} aria-hidden="true" />{p.name} <span class="num">{show(p.percent)}%</span> <span class="muted num">{p.detail}</span></li>
        ))}</ul>
      </div>
      {before && (
        <Section title="Since the scan before" aside={dated(was.day)}>
          <ul class="card facts">
            <li><span>Weight</span><span class="num">{change(scan.v.weight!, was.v.weight!, 'kg')}</span></li>
            {parts.map((p) => {
              const old = before.find((x) => x.name === p.name);
              return old && (
                <li key={p.name}><span>{p.name}<span class="muted sm num"> {show(old.percent)}% to {show(p.percent)}% of weight</span></span>
                  <span class="num">{change(p.kg!, old.kg!, 'kg')}</span></li>
              );
            })}
          </ul>
        </Section>
      )}
      {sides.length > 0 && <Section title="Left and right" aside="100% is even"><Shares items={sides} /></Section>}
      {muscle.length > 0 && <Section title="Where your muscle is" aside="Of all muscle"><Shares items={muscle} /></Section>}
      {fat.length > 0 && <Section title="Where your fat is" aside="Of all fat"><Shares items={fat} /></Section>}
      {others.length > 0 && (
        <Section title="Other markers">
          <ul class="card facts">{others.map((x) => (
            <li key={x.key}><span>{x.label}{x.key === 'legScore' && <span class="muted sm"> a score, not a %</span>}</span>
              <span class="num">{show(scan.v[x.key]!)}{x.unit === '%' ? '%' : x.unit && ` ${x.unit}`}</span></li>
          ))}</ul>
        </Section>
      )}
      <div class="row">
        <a class="btn ghost" href={`#/you/body/edit/${scan.id}`}>Edit this scan</a>
        {!id && <a class="btn primary" href="#/you/body/new">Add a scan</a>}
      </div>
      {!id && scans.length > 1 && (
        <Section title="Earlier scans">
          <ul class="list">{scans.slice(0, -1).reverse().map((x) => (
            <LinkRow key={x.id} to={`you/body/${x.id}`} title={dated(x.day)} detail={`${show(composition(x)[0].percent)}% muscle, ${show(x.v.fat!)}% fat`} aside={`${show(x.v.weight!)} kg`} />
          ))}</ul>
        </Section>
      )}
      <p class="muted sm">A scale estimates these numbers, and water moves them. They are reference points, not a medical measure.</p>
    </Screen>
  );
}

/** What is typed stays on the phone until it is saved: the scale's own app may close this one. */
const DRAFT = 'gxdly-scan-draft';
interface Kept { id: string; day: string; draft: Draft }
function keptDraft(id: string): Kept | null {
  try {
    const k = JSON.parse(localStorage.getItem(DRAFT) ?? 'null') as Kept | null;
    return k?.id === id && isDay(k.day) && typeof k.draft === 'object' && Object.values(k.draft).some((x) => x) ? k : null;
  } catch { return null; }
}
function keepDraft(k: Kept | null): void {
  try { if (k) localStorage.setItem(DRAFT, JSON.stringify(k)); else localStorage.removeItem(DRAFT); } catch { /* storage is full: the form still works */ }
}

export function BodyForm({ id }: { id?: string }) {
  const today = useToday(), { scans } = useStore(), old = scans.find((x) => x.id === id), last = scans.at(-1);
  const name = id ?? 'new';
  const [first] = useState(() => ({ day: old?.day ?? today, draft: Object.fromEntries(Object.entries(old?.v ?? {}).map(([k, n]) => [k, String(n)])) as Draft }));
  const [kept, setKept] = useState(() => keptDraft(name));
  const [day, setDay] = useState(kept?.day ?? first.day), [draft, setDraft] = useState<Draft>(kept?.draft ?? first.draft);
  const [asking, setAsking] = useState(false), [line, setLine] = useState('');
  const [errors, setErrors] = useState<Errors & { day?: string }>({}), [note, setNote] = useState('');
  const [from] = useState(() => parentOf(['you/body', `you/body/${id}`]));
  if (id && !old && !asking) return <Screen title="Scan not found" back="you/body"><p class="muted">It may have been deleted.</p></Screen>;
  const twin = scans.some((x) => x.day === day && x.id !== id);
  const edit = (next: { day?: string; draft?: Draft }) => {
    const all = { id: name, day, draft, ...next };
    if (next.day !== undefined) setDay(next.day);
    if (next.draft) setDraft(next.draft);
    keepDraft(all);
  };
  const startOver = () => { keepDraft(null); setKept(null); setDay(first.day); setDraft(first.draft); setErrors({}); setNote(''); keepFocus('h1'); };
  const fill = () => {
    const got = parseLine(line), goodDay = got.day !== null && isDay(got.day) && got.day <= today;
    setNote([
      got.filled.length ? `${count(got.filled.length, 'number')} filled in. Check ${got.filled.length > 1 ? 'them' : 'it'}, then save.` : 'No number could be placed.',
      got.skipped.length > 0 && `Not used: ${got.skipped.join(', ')}.`,
      got.day !== null && !goodDay && `The day ${got.day} was not used.`,
    ].filter(Boolean).join(' '));
    if (!got.filled.length) return;
    edit({ draft: { ...draft, ...got.draft }, ...(goodDay && { day: got.day! }) });
    setErrors({});
  };
  const save = (e: Event) => {
    e.preventDefault();
    const read = readDraft(draft), wrong = FIELDS.find((x) => read.errors[x.key]);
    const badDay = !isDay(day) || day > today ? 'Pick today or an earlier day' : undefined;
    setErrors({ ...read.errors, day: badDay });
    if (badDay || wrong) { document.getElementById(badDay ? 'b-day' : `b-${wrong!.key}`)?.focus(); return; }
    update((d) => saveScan(d, { id: id ?? newId(), day, v: read.v }));
    keepDraft(null);
    toast(`Scan of ${dated(day)} saved`);
    goBack(from);
  };
  return (
    <Screen title={old ? 'Edit scan' : 'New scan'} kicker="Only the first three are needed" back={['you/body', `you/body/${id}`]}
      action={<button class="save" form="scan">Save</button>}>
      {kept && <div class="card spread"><p class="sm">Your unsaved numbers are back.</p><button type="button" class="btn ghost" onClick={startOver}>Start over</button></div>}
      <form id="scan" class="scan" noValidate onSubmit={save}>
        {!old && (
          <details class="card jump">
            <summary>Paste all numbers at once</summary>
            <label class="sm muted" for="b-line">For example “weight=70 fat=15 muscle=56”, or one “Body fat: 15 %” per line</label>
            <textarea id="b-line" class="field" rows={3} value={line} autocapitalize="off" autocorrect="off" spellcheck={false} onInput={(e) => setLine(e.currentTarget.value)} />
            <button type="button" class="btn ghost wide" disabled={!line.trim()} onClick={fill}>Fill the form</button>
          </details>
        )}
        <p class="sm lilac" role="status">{note}</p>
        <div class="card entry"><label for="b-day">Day</label>
          <input id="b-day" type="date" class="field" value={day} max={today} required aria-invalid={errors.day ? true : undefined} aria-describedby={errors.day ? 'e-day' : undefined}
            onInput={(e) => { edit({ day: e.currentTarget.value }); setErrors({ ...errors, day: undefined }); }} />
          {errors.day && <p id="e-day" class="sm error">{errors.day}</p>}</div>
        {twin && <p class="sm" role="status">You already have a scan that day. This one replaces it.</p>}
        {[...new Set(FIELDS.map((x) => x.group))].map((group) => (
          <fieldset key={group}>
            <legend class="sec-l">{group}{group === 'Fat by area' && <span class="muted"> share of all fat</span>}</legend>
            <div class="card">{FIELDS.filter((x) => x.group === group).map((x) => (
              <div class="entry" key={x.key}>
                <label for={`b-${x.key}`}>{x.label}<span class="muted sm"> {x.unit}{REQUIRED.includes(x.key) && ' (needed)'}
                  {!old && last?.v[x.key] !== undefined && <span class="last">last {show(last.v[x.key]!)}</span>}</span></label>
                <input id={`b-${x.key}`} class="field num" inputMode="decimal" autocomplete="off" value={draft[x.key] ?? ''}
                  required={REQUIRED.includes(x.key)} aria-invalid={errors[x.key] ? true : undefined} aria-describedby={errors[x.key] ? `e-${x.key}` : undefined}
                  onInput={(e) => { edit({ draft: { ...draft, [x.key]: e.currentTarget.value } }); if (errors[x.key]) setErrors({ ...errors, [x.key]: undefined }); }} />
                {errors[x.key] && <p id={`e-${x.key}`} class="sm error">{errors[x.key]}</p>}
              </div>
            ))}</div>
          </fieldset>
        ))}
        <button class="btn primary wide">Save scan</button>
      </form>
      {old && <button class="btn quiet wide" onClick={() => setAsking(true)}>Delete this scan</button>}
      {asking && <Confirm title="Delete this scan?" text="Its numbers go with it. This cannot be undone." action="Delete scan" onClose={() => { setAsking(false); keepFocus('h1'); }}
        onYes={() => { keepDraft(null); goBack('you/body'); update((d) => { d.scans = d.scans.filter((x) => x.id !== id); }); toast('Scan deleted'); }} />}
    </Screen>
  );
}
