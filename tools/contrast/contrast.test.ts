import { describe, expect, it } from 'vitest';
import { analyzeContrast } from './analyze';
import { contrastRatio } from '../../utils/color';
import { blend, flatten, formatRatio, isLargeText, parseHex, toHex } from './color';
import type { Layer, RawText } from './collect';

describe('color', () => {
  it('parses and writes hex colors', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255, 1]);
    expect(parseHex('1f2430')).toEqual([31, 36, 48, 1]);
    expect(parseHex('#00000080')?.[3]).toBeCloseTo(0.5, 2);
    expect(parseHex('blue')).toBeNull();
    expect(toHex([31, 36, 48, 1])).toBe('#1f2430');
  });

  it('computes the WCAG contrast ratio', () => {
    expect(contrastRatio([0, 0, 0, 1], [255, 255, 255, 1])).toBeCloseTo(21, 5);
    expect(formatRatio(contrastRatio([119, 119, 119, 1], [255, 255, 255, 1]), 'en')).toBe('4.47');
  });

  it('blends translucent layers over white', () => {
    expect(blend([0, 0, 0, 0.5], [255, 255, 255, 1])).toEqual([127.5, 127.5, 127.5, 1]);
    expect(flatten([0, 0, 0, 0], [])).toEqual([255, 255, 255, 1]);
    expect(flatten([0, 0, 0, 0.5], [{ color: [255, 0, 0, 1], opacity: 1 }])).toEqual([
      127.5, 0, 0, 1,
    ]);
  });

  it('fades a text together with the background of its own box', () => {
    const button = { color: [0, 0, 0, 1], opacity: 0.5 } satisfies Layer;
    const page = { color: [255, 255, 255, 1], opacity: 1 } satisfies Layer;
    expect(flatten([255, 255, 255, 1], [button, page])).toEqual([255, 255, 255, 1]);
    expect(flatten([0, 0, 0, 0], [button, page])).toEqual([127.5, 127.5, 127.5, 1]);
  });

  it('knows large text', () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(19, 700)).toBe(true);
    expect(isLargeText(19, 400)).toBe(false);
  });
});

describe('analyzeContrast', () => {
  const text = (overrides: Partial<RawText>): RawText => ({
    domIndex: 0,
    text: 'Hello',
    color: [119, 119, 119, 1],
    layers: [{ color: [255, 255, 255, 1], opacity: 1 }],
    image: false,
    fontSize: 16,
    fontWeight: 400,
    ...overrides,
  });

  it('measures a text faded by its opacity', () => {
    const faded = { color: [0, 0, 0, 0], opacity: 0.4 } satisfies Layer;
    const [group] = analyzeContrast({
      lang: 'en',
      truncated: false,
      texts: [
        text({
          color: [0, 0, 0, 1],
          layers: [faded, { color: [255, 255, 255, 1], opacity: 1 }],
        }),
      ],
    });
    expect(group).toMatchObject({ status: 'fail', foreground: '#999999', background: '#ffffff' });
  });

  it('groups texts by colors and puts failures first', () => {
    const groups = analyzeContrast({
      lang: 'en',
      truncated: false,
      texts: [
        text({ domIndex: 1, color: [0, 0, 0, 1] }),
        text({ domIndex: 2 }),
        text({ domIndex: 3 }),
        text({ domIndex: 4, image: true }),
        text({ domIndex: 5, fontSize: 24 }),
      ],
    });
    expect(groups.map((group) => [group.status, group.items.length, group.large])).toEqual([
      ['fail', 2, false],
      ['unknown', 1, false],
      ['pass', 1, true],
      ['pass', 1, false],
    ]);
    expect(groups[0]).toMatchObject({
      foreground: '#777777',
      background: '#ffffff',
      required: 4.5,
    });
    expect(groups[1]).toMatchObject({ foreground: '#777777', background: null, ratio: null });
  });
});
