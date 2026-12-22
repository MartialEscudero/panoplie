import { describe, expect, it } from 'vitest';
import { readableTextColor } from '../../utils/color';
import { colorFormats, isHexColor } from './color';

function values(hex: string): string[] {
  return colorFormats(hex).map((item) => item.value);
}

describe('colorFormats', () => {
  it('converts the Panoplie wood color', () => {
    expect(values('#b7793f')).toEqual([
      '#b7793f',
      'rgb(183 121 63)',
      'hsl(29 49% 48%)',
      'oklch(62.9% 0.107 61.8)',
    ]);
  });

  it('converts pure red', () => {
    expect(values('#ff0000')).toEqual([
      '#ff0000',
      'rgb(255 0 0)',
      'hsl(0 100% 50%)',
      'oklch(62.8% 0.258 29.2)',
    ]);
  });

  it('gives grays no saturation, chroma or hue', () => {
    expect(values('#ffffff').slice(2)).toEqual(['hsl(0 0% 100%)', 'oklch(100% 0 0)']);
    expect(values('#000000').slice(2)).toEqual(['hsl(0 0% 0%)', 'oklch(0% 0 0)']);
  });
});

describe('isHexColor', () => {
  it('accepts lowercase six-digit colors only', () => {
    expect(isHexColor('#a1b2c3')).toBe(true);
    expect(isHexColor('#A1B2C3')).toBe(false);
    expect(isHexColor('#abc')).toBe(false);
    expect(isHexColor(42)).toBe(false);
  });
});

describe('readableTextColor', () => {
  it('picks ink on light colors and white on dark ones', () => {
    expect(readableTextColor('#ffffff')).toBe('#1f2430');
    expect(readableTextColor('#f4f1ea')).toBe('#1f2430');
    expect(readableTextColor('#000000')).toBe('#ffffff');
    expect(readableTextColor('#2563eb')).toBe('#ffffff');
  });
});
