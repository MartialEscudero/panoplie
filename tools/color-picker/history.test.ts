import { describe, expect, it } from 'vitest';
import { addColor, knownColors } from './history';

describe('addColor', () => {
  it('puts the new color first and removes its older copy', () => {
    expect(addColor(['#111111', '#222222'], '#222222')).toEqual(['#222222', '#111111']);
  });

  it('keeps the 12 most recent colors', () => {
    const history = Array.from(
      { length: 12 },
      (_, index) => `#0000${String(index).padStart(2, '0')}`,
    );
    const next = addColor(history, '#ffffff');
    expect(next).toHaveLength(12);
    expect(next[0]).toBe('#ffffff');
    expect(next).not.toContain('#000011');
  });
});

describe('knownColors', () => {
  it('drops anything that is not a color', () => {
    expect(knownColors(['#123456', 'red', 3, null])).toEqual(['#123456']);
    expect(knownColors('#123456')).toEqual([]);
  });
});
