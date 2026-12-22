import { describe, expect, it } from 'vitest';
import { parseField } from './grid-fields';

describe('parseField', () => {
  it('reads whole numbers within the limits', () => {
    expect(parseField('columns', ' 12 ')).toBe(12);
    expect(parseField('gutter', '0')).toBe(0);
  });

  it('refuses what cannot make a grid', () => {
    for (const text of ['', '0', '49', '2.5', '-3', 'abc']) {
      expect(parseField('columns', text)).toBeNull();
    }
  });

  it('accepts no maximum width', () => {
    expect(parseField('maxWidth', '')).toBe(0);
    expect(parseField('maxWidth', '20')).toBeNull();
  });
});
