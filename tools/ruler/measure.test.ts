import { describe, expect, it } from 'vitest';
import { measure, segmentLength, straightTo } from './measure';

const reference = { x: 100, y: 100, width: 200, height: 100 };

function lengths(other: Parameters<typeof measure>[1]): number[] {
  return measure(reference, other).distances.map(segmentLength);
}

describe('measure', () => {
  it('gives the space between two blocks side by side, on each side', () => {
    expect(lengths({ x: 324, y: 120, width: 50, height: 50 })).toEqual([24]);
    expect(lengths({ x: 40, y: 120, width: 50, height: 50 })).toEqual([10]);
  });

  it('draws the space in the middle of what the blocks share', () => {
    const { distances, guides } = measure(reference, { x: 324, y: 120, width: 50, height: 50 });
    expect(distances).toEqual([{ from: { x: 300, y: 145 }, to: { x: 324, y: 145 } }]);
    expect(guides).toEqual([]);
  });

  it('gives the space between two stacked blocks', () => {
    expect(lengths({ x: 100, y: 232, width: 200, height: 40 })).toEqual([32]);
    expect(lengths({ x: 100, y: 20, width: 200, height: 40 })).toEqual([40]);
  });

  it('gives both spaces of two blocks in diagonal, with guides to the second one', () => {
    const { distances, guides } = measure(reference, { x: 330, y: 260, width: 50, height: 50 });
    expect(distances.map(segmentLength)).toEqual([30, 60]);
    expect(guides).toEqual([
      { from: { x: 330, y: 150 }, to: { x: 330, y: 260 } },
      { from: { x: 200, y: 260 }, to: { x: 330, y: 260 } },
    ]);
  });

  it('shows that two blocks touch', () => {
    expect(lengths({ x: 300, y: 100, width: 50, height: 100 })).toEqual([0]);
  });

  it('compares the four sides of a block inside another, both ways', () => {
    const inner = { x: 110, y: 120, width: 150, height: 40 };
    expect(lengths(inner)).toEqual([10, 40, 20, 40]);
    expect(measure(inner, reference).distances.map(segmentLength)).toEqual([10, 40, 20, 40]);
  });

  it('leaves out the sides that are aligned', () => {
    expect(lengths({ x: 100, y: 120, width: 200, height: 80 })).toEqual([20]);
    expect(lengths(reference)).toEqual([]);
  });
});

describe('straightTo', () => {
  it('keeps the longest direction', () => {
    expect(straightTo({ x: 10, y: 10 }, { x: 60, y: 14 })).toEqual({ x: 60, y: 10 });
    expect(straightTo({ x: 10, y: 10 }, { x: 14, y: -60 })).toEqual({ x: 10, y: -60 });
  });
});
