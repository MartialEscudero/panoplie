import { describe, expect, it } from 'vitest';
import { defaultBackdrop, exportSize, marginWidth, shadowOf } from './backdrop';

describe('marginWidth', () => {
  it('adds nothing until a margin is chosen', () => {
    expect(marginWidth(defaultBackdrop, 2)).toBe(0);
  });

  it('follows the density of the capture', () => {
    expect(marginWidth({ ...defaultBackdrop, margin: 'medium' }, 2)).toBe(128);
  });
});

describe('shadowOf', () => {
  it('ends inside the margin', () => {
    const { offset, blur } = shadowOf(64);
    expect(offset + blur).toBeLessThan(64);
  });
});

describe('exportSize', () => {
  it('counts the margin on every side, then reduces the whole', () => {
    expect(exportSize({ width: 800, height: 600 }, 50, 1)).toEqual({ width: 900, height: 700 });
    expect(exportSize({ width: 800, height: 600 }, 50, 0.5)).toEqual({ width: 450, height: 350 });
  });

  it('never gives an empty image', () => {
    expect(exportSize({ width: 1, height: 1 }, 0, 0.25)).toEqual({ width: 1, height: 1 });
  });

  it('stays under the limits of the browsers when a margin is added to a very long page', () => {
    expect(exportSize({ width: 2560, height: 32_767 }, 128, 1).height).toBeLessThanOrEqual(32_767);
  });
});
