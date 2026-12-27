/** The blueprint sections and their markup. */
import { expect, test } from 'vitest';
import { CHAPTERS } from '../src/lib/blueprint';
import { toBlocks, toSpans } from '../src/lib/richtext';

test('markup becomes headings, lists, steps, quotes and text', () => {
  expect(toBlocks('## A\n- x\n- y\n\n1. one\n2. two\n> q\nplain')).toEqual([
    { kind: 'heading', text: 'A' }, { kind: 'list', items: ['x', 'y'] }, { kind: 'steps', items: ['one', 'two'] },
    { kind: 'quote', text: 'q' }, { kind: 'text', text: 'plain' },
  ]);
  expect(toSpans('a **b** c')).toEqual([{ text: 'a ', strong: false }, { text: 'b', strong: true }, { text: ' c', strong: false }]);
});

test('every section has its own id, closed bold marks and something to read', () => {
  expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  for (const c of CHAPTERS) {
    expect(toBlocks(c.body).length, c.id).toBeGreaterThan(0);
    for (const line of c.body.split('\n')) expect(line.split('**').length % 2, line).toBe(1);
  }
});
