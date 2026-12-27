/** Reads the small markup of blueprint.ts: `## heading`, `- item`, `1. step`, `> quote`, `**strong**`. Anything else is a paragraph. */
export type Block =
  | { kind: 'heading' | 'quote' | 'text'; text: string }
  | { kind: 'list' | 'steps'; items: string[] };

export function toBlocks(source: string): Block[] {
  const out: Block[] = [];
  const add = (kind: 'list' | 'steps', item: string) => {
    const last = out.at(-1);
    if (last?.kind === kind) last.items.push(item); else out.push({ kind, items: [item] });
  };
  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) out.push({ kind: 'heading', text: line.slice(3) });
    else if (line.startsWith('> ')) out.push({ kind: 'quote', text: line.slice(2) });
    else if (line.startsWith('- ')) add('list', line.slice(2));
    else if (/^\d+\. /.test(line)) add('steps', line.replace(/^\d+\. /, ''));
    else out.push({ kind: 'text', text: line });
  }
  return out;
}

/** Splits a line at its strong parts. */
export const toSpans = (line: string): { text: string; strong: boolean }[] =>
  line.split('**').map((text, i) => ({ text, strong: i % 2 === 1 })).filter((x) => x.text);
