import { describe, expect, it } from 'vitest';
import { analyzePerformance, cumulativeLayoutShift, interactionToNextPaint, rate } from './analyze';
import type { RawPerformance } from './collect';

function raw(change: Partial<RawPerformance>): RawPerformance {
  return {
    supported: ['largest-contentful-paint', 'layout-shift', 'event', 'first-input', 'paint'],
    navigation: { ttfb: 300, domContentLoaded: 900, load: 1500, transferSize: 20_000 },
    fcp: 800,
    lcp: { time: 1200, element: '<img> hero.jpg' },
    layoutShifts: [],
    interactions: [],
    hadInput: false,
    resources: { count: 10, transferSize: 500_000, unknownSizes: 0 },
    ...change,
  };
}

describe('rate', () => {
  it('uses the Core Web Vitals thresholds', () => {
    expect(rate('lcp', 2500)).toBe('good');
    expect(rate('lcp', 3000)).toBe('needsImprovement');
    expect(rate('cls', 0.3)).toBe('poor');
  });
});

describe('cumulativeLayoutShift', () => {
  it('keeps the largest session window and ignores shifts after an input', () => {
    expect(
      cumulativeLayoutShift([
        { value: 0.05, startTime: 100, hadRecentInput: false },
        { value: 0.05, startTime: 600, hadRecentInput: false },
        { value: 0.5, startTime: 700, hadRecentInput: true },
        { value: 0.08, startTime: 3000, hadRecentInput: false },
      ]),
    ).toBeCloseTo(0.1);
  });

  it('starts a new window after five seconds', () => {
    const shifts = Array.from({ length: 12 }, (_, index) => ({
      value: 0.01,
      startTime: index * 900,
      hadRecentInput: false,
    }));
    expect(cumulativeLayoutShift(shifts)).toBeCloseTo(0.06);
  });
});

describe('interactionToNextPaint', () => {
  it('takes the longest event of the slowest interaction', () => {
    expect(
      interactionToNextPaint([
        { id: 1, duration: 120 },
        { id: 1, duration: 160 },
        { id: 2, duration: 300 },
      ]),
    ).toBe(300);
  });

  it('returns nothing without interaction', () => {
    expect(interactionToNextPaint([])).toBeNull();
  });
});

describe('analyzePerformance', () => {
  it('rates the measured metrics', () => {
    expect(analyzePerformance(raw({})).map((metric) => metric.rating)).toEqual([
      'good',
      'good',
      null,
      'good',
      'good',
    ]);
  });

  it('marks metrics the browser cannot measure', () => {
    const [, cls] = analyzePerformance(raw({ supported: ['largest-contentful-paint', 'event'] }));
    expect(cls?.state).toBe('unsupported');
  });

  it('rates fast interactions as good when none was slow enough to be buffered', () => {
    const inp = analyzePerformance(raw({ hadInput: true }))[2];
    expect(inp).toEqual({ id: 'inp', value: null, rating: 'good', state: 'fastInteractions' });
  });
});
