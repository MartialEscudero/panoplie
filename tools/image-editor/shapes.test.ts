import { describe, expect, it } from 'vitest';
import {
  alignedEnd,
  lensSource,
  moveShape,
  nextId,
  nextStep,
  pixelRect,
  rectBetween,
  rectWithRatio,
  regularHandle,
  resizeCrop,
  resizeRect,
  resizeShape,
  shapeBounds,
  shapePath,
  squareEnd,
  type LensShape,
  type Shape,
} from './shapes';

const bounds = { x: 0, y: 0, width: 400, height: 300 };
const style = { color: '#e0241b', size: 'small' } as const;

function step(id: number, number: number): Shape {
  return { ...style, id, kind: 'step', at: { x: 0, y: 0 }, number };
}

describe('rectBetween', () => {
  it('accepts a drag in any direction', () => {
    expect(rectBetween({ x: 30, y: 40 }, { x: 10, y: 60 })).toEqual({
      x: 10,
      y: 40,
      width: 20,
      height: 20,
    });
  });
});

describe('resizeRect', () => {
  const rect = { x: 10, y: 10, width: 100, height: 50 };

  it('keeps the opposite side in place', () => {
    expect(resizeRect(rect, 'left', { x: 30, y: 0 })).toEqual({ ...rect, x: 30, width: 80 });
    expect(resizeRect(rect, 'bottom', { x: 0, y: 100 })).toEqual({ ...rect, height: 90 });
  });

  it('turns over when a handle crosses the other side', () => {
    expect(resizeRect(rect, 'right', { x: 0, y: 0 })).toEqual({ ...rect, x: 0, width: 10 });
  });
});

describe('regular shapes', () => {
  it('draws a square in any direction', () => {
    const from = { x: 50, y: 50 };
    expect(squareEnd(from, { x: 90, y: 60 })).toEqual({ x: 90, y: 90 });
    expect(squareEnd(from, { x: 45, y: 20 })).toEqual({ x: 20, y: 20 });
  });

  it('aligns a line on the closest regular angle', () => {
    const flat = alignedEnd({ x: 0, y: 0 }, { x: -100, y: 8 });
    expect(flat.x).toBeCloseTo(-Math.hypot(100, 8));
    expect(flat.y).toBeCloseTo(0);
    const slanted = alignedEnd({ x: 0, y: 0 }, { x: 40, y: 50 });
    expect(slanted.x).toBeCloseTo(slanted.y);
  });

  it('keeps a circle when a corner is dragged', () => {
    const circle = {
      ...style,
      id: 1,
      kind: 'ellipse',
      rect: { x: 10, y: 10, width: 20, height: 20 },
    };
    expect(regularHandle(circle as Shape, 'top-left', { x: 0, y: 5 })).toEqual({ x: 0, y: 0 });
  });
});

describe('crop', () => {
  it('stays inside the image', () => {
    const rect = resizeCrop(bounds, 'bottom-right', { x: 900, y: 900 }, null, bounds);
    expect(rect).toEqual(bounds);
  });

  it('keeps its proportions, even at the edge of the image', () => {
    const rect = { x: 200, y: 200, width: 50, height: 50 };
    const resized = resizeCrop(rect, 'bottom-right', { x: 390, y: 290 }, 1, bounds);
    expect(resized).toEqual({ x: 200, y: 200, width: 100, height: 100 });
  });

  it('gives the largest frame of the chosen proportions', () => {
    expect(rectWithRatio(bounds, 1, bounds)).toEqual({ x: 50, y: 0, width: 300, height: 300 });
  });

  it('is made of whole pixels, at least one', () => {
    expect(pixelRect({ x: 10.4, y: 10.6, width: 0.1, height: 20 }, bounds)).toEqual({
      x: 10,
      y: 11,
      width: 1,
      height: 20,
    });
  });
});

describe('shapes', () => {
  it('numbers the steps after the last one', () => {
    expect(nextStep([])).toBe(1);
    expect(nextStep([step(1, 1), step(2, 2)])).toBe(3);
    expect(nextId([step(4, 1), step(2, 2)])).toBe(5);
  });

  it('moves every point of an arrow', () => {
    const arrow = {
      ...style,
      id: 1,
      kind: 'arrow',
      from: { x: 0, y: 0 },
      to: { x: 9, y: 9 },
    } as const;
    const moved = moveShape<Shape>(arrow, 5, -5);
    expect(moved).toMatchObject({ from: { x: 5, y: -5 }, to: { x: 14, y: 4 } });
  });

  it('draws a dot for a single point', () => {
    const dot = { ...style, id: 1, kind: 'pen' as const, points: [{ x: 3, y: 4 }] };
    expect(shapePath(dot, 1)).toBe('M3 4L3 4');
  });

  it('measures the longest line of a text', () => {
    const text = { ...style, id: 1, kind: 'text' as const, at: { x: 5, y: 5 }, text: 'ab\nabcd' };
    expect(shapeBounds(text, 1, (line) => line.length * 10)).toEqual({
      x: 5,
      y: 5,
      width: 40,
      height: 40,
    });
  });
});

describe('a lens', () => {
  const lens: LensShape = {
    ...style,
    id: 1,
    kind: 'lens',
    rect: { x: 100, y: 100, width: 80, height: 80 },
    magnification: 2,
  };

  it('shows what is around its center', () => {
    expect(lensSource(lens, bounds)).toEqual({ x: 120, y: 120, width: 40, height: 40 });
  });

  it('never shows the outside of the image', () => {
    const corner = { ...lens, rect: { ...lens.rect, x: -60, y: 280 } };
    expect(lensSource(corner, bounds)).toEqual({ x: 0, y: 260, width: 40, height: 40 });
  });

  it('never shows what the crop removed', () => {
    const crop = { x: 50, y: 50, width: 90, height: 100 };
    expect(lensSource(lens, crop)).toEqual({ x: 100, y: 110, width: 40, height: 40 });
    const wide = { ...lens, rect: { x: 100, y: 100, width: 200, height: 200 } };
    expect(lensSource(wide, crop)).toEqual({ x: 45, y: 50, width: 100, height: 100 });
  });

  it('stays round when a single arrow key resizes it', () => {
    expect(resizeShape(lens, 'bottom-right', { x: 170, y: 180 })).toMatchObject({
      rect: { x: 100, y: 100, width: 75, height: 75 },
    });
  });
});
