import { describe, expect, it } from 'vitest';
import { gaussianBlur } from './blur';

function row(values: number[]): Uint8ClampedArray {
  return Uint8ClampedArray.from(values.flatMap((value) => [value, value, value, 255]));
}

function reds(pixels: Uint8ClampedArray): number[] {
  return [...pixels].filter((_, index) => index % 4 === 0);
}

describe('gaussianBlur', () => {
  it('keeps a plain color, up to the edges', () => {
    expect(reds(gaussianBlur(row([90, 90, 90, 90]), 4, 1, 2))).toEqual([90, 90, 90, 90]);
  });

  it('erases a fine pattern', () => {
    const stripes = Array.from({ length: 40 }, (_, index) => (index % 2) * 255);
    const middle = reds(gaussianBlur(row(stripes), 40, 1, 2)).slice(10, 30);
    expect(Math.max(...middle) - Math.min(...middle)).toBeLessThanOrEqual(2);
  });

  it('does not let transparent pixels darken the others', () => {
    const pixels = Uint8ClampedArray.from([200, 0, 0, 255, 0, 0, 0, 0]);
    expect(reds(gaussianBlur(pixels, 2, 1, 1))).toEqual([200, 200]);
  });
});
