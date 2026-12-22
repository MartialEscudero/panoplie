import { describe, expect, it } from 'vitest';
import { analyzeTabOrder } from './analyze';
import type { RawFocusable } from './collect';

function focusable(domIndex: number, overrides: Partial<RawFocusable> = {}): RawFocusable {
  return {
    domIndex,
    element: 'a',
    name: `Link ${domIndex}`,
    tabIndex: 0,
    ariaHidden: false,
    invisible: false,
    ...overrides,
  };
}

describe('analyzeTabOrder', () => {
  it('follows the DOM order by default', () => {
    const report = analyzeTabOrder([focusable(0), focusable(1), focusable(2)]);
    expect(report.stops.map((stop) => [stop.domIndex, stop.order])).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
    ]);
    expect(report.issueCount).toBe(0);
  });

  it('puts positive tabindex values first, in ascending order', () => {
    const report = analyzeTabOrder([
      focusable(0),
      focusable(1, { tabIndex: 2 }),
      focusable(2, { tabIndex: 1 }),
      focusable(3, { tabIndex: 1 }),
    ]);
    expect(report.stops.map((stop) => stop.domIndex)).toEqual([2, 3, 1, 0]);
    expect(report.positiveCount).toBe(3);
    expect(report.stops[0]?.issues).toEqual([{ kind: 'positiveTabindex', value: 1 }]);
  });

  it('flags hidden and unnamed stops', () => {
    const report = analyzeTabOrder([
      focusable(0, { ariaHidden: true }),
      focusable(1, { invisible: true, name: '' }),
    ]);
    expect(report.stops[0]?.issues).toEqual([{ kind: 'ariaHidden' }]);
    expect(report.stops[1]?.issues).toEqual([{ kind: 'invisible' }, { kind: 'noName' }]);
    expect(report.issueCount).toBe(3);
  });
});
