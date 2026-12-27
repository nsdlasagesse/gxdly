/** The life blueprint: a contents page, then one reading screen per section. */
import { CHAPTERS } from '../lib/blueprint';
import { toBlocks, toSpans, type Block } from '../lib/richtext';
import { useStore } from '../lib/store';
import { LinkRow, Screen, Section } from '../ui/parts';

const HOME = 'daily/blueprint', GROUPS = [...new Set(CHAPTERS.map((c) => c.group))];

export function Blueprint() {
  const { reading } = useStore();
  const hasWhy = reading.some((p) => /\bwhy\b/i.test(p.title));
  return (
    <Screen title="Mindset & life blueprint" kicker="Read it. Live it." back={['daily', 'rituals']}>
      <Section title="Each day">
        <ul class="list">
          {reading.map((p, i) => <LinkRow key={i} to={`daily/read/${i}`} title={p.title} detail={p.note} />)}
          {!hasWhy && <LinkRow to="daily/read/edit" title="Add “My why”" detail="Paste it once. It stays on this phone" />}
        </ul>
      </Section>
      {GROUPS.map((g) => (
        <Section key={g} title={g}>
          <ul class="list">{CHAPTERS.filter((c) => c.group === g).map((c) => <LinkRow key={c.id} to={`${HOME}/${c.id}`} title={c.title} detail={c.detail} />)}</ul>
        </Section>
      ))}
    </Screen>
  );
}

export function ChapterScreen({ id }: { id: string }) {
  const at = CHAPTERS.findIndex((c) => c.id === id), chapter = CHAPTERS[at], next = CHAPTERS[at + 1];
  if (!chapter) return <Blueprint />;
  return (
    <Screen title={chapter.title} kicker={chapter.group} back={HOME}>
      <div class="chapter">{toBlocks(chapter.body).map((b, i) => <Piece key={i} block={b} />)}</div>
      <ul class="list">
        {chapter.links?.map((l) => <LinkRow key={l.to} to={l.to} title={l.title} />)}
        {next ? <LinkRow to={`${HOME}/${next.id}`} title={next.title} detail="Read next" /> : <LinkRow to={HOME} title="All sections" />}
      </ul>
    </Screen>
  );
}

function Piece({ block }: { block: Block }) {
  switch (block.kind) {
    case 'heading': return <h2 class="serif">{block.text}</h2>;
    case 'quote': return <p class="pull serif"><Line text={block.text} /></p>;
    case 'text': return <p><Line text={block.text} /></p>;
    case 'list': return <ul class="points">{block.items.map((t) => <li key={t}><Line text={t} /></li>)}</ul>;
    case 'steps': return <ol class="points steps">{block.items.map((t, i) => <li key={t}><span class="serif lilac" aria-hidden="true">{i + 1}</span><span><Line text={t} /></span></li>)}</ol>;
  }
}

const Line = ({ text }: { text: string }) => <>{toSpans(text).map((s, i) => (s.strong ? <strong key={i}>{s.text}</strong> : s.text))}</>;
