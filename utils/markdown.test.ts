import { describe, expect, it } from 'vitest';
import { codeBlock, escapeMarkdown, markdownTable, withDepths } from './markdown';

describe('escapeMarkdown', () => {
  it('escapes the characters that change the formatting', () => {
    expect(escapeMarkdown('a *b* _c_ [d](e) <f> | # \\')).toBe(
      'a \\*b\\* \\_c\\_ \\[d\\](e) \\<f\\> \\| \\# \\\\',
    );
  });
});

describe('markdownTable', () => {
  it('builds a table and keeps each cell on one line', () => {
    expect(markdownTable(['Tag', 'Value'], [['og:title', 'A | B\nC']])).toBe(
      '| Tag | Value |\n| --- | --- |\n| og:title | A \\| B C |',
    );
  });
});

describe('codeBlock', () => {
  it('uses a fence longer than the backticks of the code', () => {
    expect(codeBlock('{}', 'json')).toBe('```json\n{}\n```');
    expect(codeBlock('a ```` b', '')).toBe('`````\na ```` b\n`````');
  });
});

describe('withDepths', () => {
  it('nests each level one step at most', () => {
    const levels = [1, 2, 4, 3, 2, 1, 3];
    expect(withDepths(levels, (level) => level).map((entry) => entry.depth)).toEqual([
      0, 1, 2, 2, 1, 0, 1,
    ]);
  });
});
