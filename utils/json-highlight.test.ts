import { describe, expect, it } from 'vitest';
import { highlightJson } from './json-highlight';

describe('highlightJson', () => {
  it('tells keys, strings, numbers and literals apart', () => {
    expect(highlightJson('{"a": "b:c", "n": -1.5e3, "t": true, "z": null}')).toEqual([
      { kind: 'plain', text: '{' },
      { kind: 'key', text: '"a"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'string', text: '"b:c"' },
      { kind: 'plain', text: ', ' },
      { kind: 'key', text: '"n"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'number', text: '-1.5e3' },
      { kind: 'plain', text: ', ' },
      { kind: 'key', text: '"t"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'literal', text: 'true' },
      { kind: 'plain', text: ', ' },
      { kind: 'key', text: '"z"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'literal', text: 'null' },
      { kind: 'plain', text: '}' },
    ]);
  });

  it('keeps escaped quotes inside strings', () => {
    expect(highlightJson('"say \\"hi\\""')).toEqual([{ kind: 'string', text: '"say \\"hi\\""' }]);
  });
});
