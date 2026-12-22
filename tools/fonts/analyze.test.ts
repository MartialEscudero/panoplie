import { describe, expect, it } from 'vitest';
import { analyzeFonts, parseFamilies } from './analyze';

describe('parseFamilies', () => {
  it('splits a stack and removes quotes', () => {
    expect(parseFamilies('"Open Sans", \'Helvetica Neue\', Arial, sans-serif')).toEqual([
      'Open Sans',
      'Helvetica Neue',
      'Arial',
      'sans-serif',
    ]);
  });

  it('keeps commas inside quoted names', () => {
    expect(parseFamilies('"Odd, Name", serif')).toEqual(['Odd, Name', 'serif']);
  });
});

describe('analyzeFonts', () => {
  const usage = (stack: string, elements: number) => ({
    stack,
    elements,
    sizes: [16],
    weights: ['400'],
  });

  it('tells where the first family comes from and sorts by use', () => {
    const fonts = analyzeFonts(
      [
        usage('Inter, sans-serif', 3),
        usage('"Broken Font", serif', 1),
        usage('Georgia, serif', 5),
        usage('system-ui', 2),
      ],
      [
        { family: 'Inter', weight: '400', style: 'normal', status: 'loaded' },
        { family: 'Broken Font', weight: '400', style: 'normal', status: 'error' },
      ],
    );
    expect(fonts.map((font) => [font.first, font.source])).toEqual([
      ['Georgia', 'local'],
      ['Inter', 'webFont'],
      ['system-ui', 'generic'],
      ['Broken Font', 'notLoaded'],
    ]);
  });
});
