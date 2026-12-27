/** Plain text the owner edits: `# Title` opens a part, each other line is one item. Used by the habits and the daily texts. */
import type { Habit, Part } from './types';

interface Block { title: string; lines: string[] }

function blocks(text: string): Block[] {
  const out: Block[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#')) out.push({ title: line.replace(/^#+\s*/, ''), lines: [] });
    else {
      if (!out.length) out.push({ title: '', lines: [] });
      out.at(-1)!.lines.push(line);
    }
  }
  return out;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function habitsToText(list: Habit[]): string {
  const groups = [...new Set(list.map((h) => h.group))];
  return groups.map((g) => [...(g ? [`# ${g}`] : []),
    ...list.filter((h) => h.group === g).map((h) => (h.detail ? `${h.name}: ${h.detail}` : h.name))].join('\n')).join('\n\n');
}

/**
 * Reads the habits back. A habit keeps its id, so its past days, when its name is known in `old` or `known`.
 * A new name on the line of an old one is a rename, when no line was added or removed.
 */
export function habitsFromText(text: string, old: Habit[], known: Habit[], newId: () => string): Habit[] {
  const read = blocks(text).flatMap((b) => b.lines.map((line) => {
    const cut = line.search(/:(\s|$)/);
    const name = (cut > 0 ? line.slice(0, cut) : line).trim(), detail = cut > 0 ? line.slice(cut + 1).trim() : '';
    return { name, detail, group: b.title };
  })).filter((h, i, all) => all.findIndex((x) => same(x.name, h.name)) === i);
  const used = new Set<string>();
  const ids = read.map((h) => {
    const id = [...old, ...known].find((o) => same(o.name, h.name) && !used.has(o.id))?.id;
    if (id) used.add(id);
    return id;
  });
  return read.map((h, i) => {
    const before = read.length === old.length ? old[i].id : undefined;
    const id = ids[i] ?? (before && !used.has(before) ? before : newId());
    used.add(id);
    return { id, ...h };
  });
}

export const partsToText = (parts: Part[]): string =>
  parts.map((p) => [`# ${p.title}`, ...(p.note ? [`> ${p.note}`] : []), ...p.lines].join('\n')).join('\n\n');

/** A first line starting with `>` says when to read the part. */
export function partsFromText(text: string): Part[] {
  return blocks(text).map(({ title, lines }) => {
    const noted = lines[0]?.startsWith('>');
    return { title: title || 'My text', note: noted ? lines[0].slice(1).trim() : '', lines: noted ? lines.slice(1) : lines };
  }).filter((p) => p.lines.length > 0);
}
