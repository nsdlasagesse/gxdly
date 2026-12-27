/** The texts to read each day, and the plain-text editors for them and for the habits. */
import { useState } from 'preact/hooks';
import { HABITS } from '../lib/defaults';
import { keepFocus } from '../lib/hooks';
import { goBack, parentOf } from '../lib/nav';
import { habitsFromText, habitsToText, partsFromText, partsToText } from '../lib/outline';
import { getState, newId, update, useStore } from '../lib/store';
import { LinkRow, Screen, toast } from '../ui/parts';

const EDIT = 'daily/read/edit';

export function Reading({ index }: { index: number }) {
  const { reading } = useStore(), part = reading[index], next = reading[index + 1];
  if (!part) return <Screen title="Nothing here" back="daily"><ul class="list"><LinkRow to={EDIT} title="Write a text to read each day" /></ul></Screen>;
  return (
    <Screen title={part.title} kicker={part.note} back={['daily', 'daily/blueprint']}>
      <div class="reading serif">{part.lines.map((l, i) => <p key={i}>{l}</p>)}</div>
      <ul class="list">
        {next && <LinkRow to={`daily/read/${index + 1}`} title={next.title} detail="Read next" />}
        <LinkRow to={EDIT} title="Edit these texts" />
      </ul>
    </Screen>
  );
}

export function EditReading() {
  const [text, setText] = useState(() => partsToText(getState().reading));
  const [up] = useState(() => ['daily', 'daily/blueprint', ...getState().reading.map((_, i) => `daily/read/${i}`)]);
  const paste = async () => {
    let extra = '';
    try { extra = (await navigator.clipboard.readText()).trim(); } catch { /* refused: the field still takes a paste */ }
    if (!extra) { toast('Hold your finger in the text, then tap Paste'); return; }
    setText((t) => `${t.trim()}\n\n${extra}`.trim());
    toast('Added at the end. Check it, then save');
  };
  return (
    <Editor title="Texts to read" up={up} text={text} setText={setText} label="Your texts"
      help={['# starts a new section.', '> under it says when to read it.', 'Each other line is a paragraph.']}
      save={() => { update((d) => { d.reading = partsFromText(text); }); return true; }}>
      <button type="button" class="btn ghost wide" onClick={() => void paste()}>Paste at the end</button>
    </Editor>
  );
}

export function EditHabits() {
  const [text, setText] = useState(() => habitsToText(getState().habitList));
  const list = habitsFromText(text, getState().habitList, HABITS, newId);
  return (
    <Editor title="Edit habits" up={['daily']} text={text} setText={setText} label="Your habits"
      help={['One habit per line. Add a detail after a colon.', '# starts a new section.', 'Rename on the same line to keep its past days.']}
      save={() => { if (list.length) update((d) => { d.habitList = list; }); return list.length > 0; }} />
  );
}

function Editor({ title, up, text, setText, label, help, save, children }: {
  title: string; up: string[]; text: string; setText: (t: string) => void; label: string; help: string[];
  save: () => boolean; children?: preact.ComponentChildren;
}) {
  const [parent] = useState(() => parentOf(up)), [error, setError] = useState(false);
  const submit = () => {
    if (!save()) { setError(true); keepFocus('#outline'); return; }
    toast('Saved');
    goBack(parent);
  };
  return (
    <Screen title={title} back={up} action={<button class="save" onClick={submit}>Save</button>}>
      <ul class="card tips" id="outline-help">{help.map((h) => <li key={h}>{h}</li>)}</ul>
      {children}
      <div class="card">
        <label for="outline" class="sm lilac">{label}</label>
        <textarea id="outline" class="field outline" value={text} maxLength={12000} aria-describedby={error ? 'outline-error' : 'outline-help'} aria-invalid={error}
          onInput={(e) => { setText(e.currentTarget.value); setError(false); }} />
        {error && <p id="outline-error" class="sm" role="alert">Keep at least one habit, then save.</p>}
      </div>
    </Screen>
  );
}
