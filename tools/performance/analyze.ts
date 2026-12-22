import type { RawInteraction, RawLayoutShift, RawPerformance } from './collect';

export type Rating = 'good' | 'needsImprovement' | 'poor';
export type MetricId = 'lcp' | 'cls' | 'inp' | 'fcp' | 'ttfb';
export type MetricState =
  'measured' | 'unsupported' | 'missing' | 'fastInteractions' | 'noInteraction';

export interface Metric {
  id: MetricId;
  value: number | null;
  rating: Rating | null;
  state: MetricState;
}

// Thresholds of web.dev Core Web Vitals: good up to the first value, poor above the second.
export const thresholds: Record<MetricId, [number, number]> = {
  lcp: [2500, 4000],
  cls: [0.1, 0.25],
  inp: [200, 500],
  fcp: [1800, 3000],
  ttfb: [800, 1800],
};

// Event timing only buffers interactions of 104 ms or more before an observer exists.
export const bufferedInteractionThreshold = 104;

export function rate(id: MetricId, value: number): Rating {
  const [good, poor] = thresholds[id];
  return value <= good ? 'good' : value <= poor ? 'needsImprovement' : 'poor';
}

// CLS is the largest session window: shifts less than 1 s apart, over 5 s at most.
export function cumulativeLayoutShift(shifts: RawLayoutShift[]): number {
  let largest = 0;
  let current = 0;
  let windowStart = 0;
  let previous = 0;
  shifts
    .filter((shift) => !shift.hadRecentInput)
    .sort((a, b) => a.startTime - b.startTime)
    .forEach((shift) => {
      if (
        current > 0 &&
        shift.startTime - previous < 1000 &&
        shift.startTime - windowStart < 5000
      ) {
        current += shift.value;
      } else {
        current = shift.value;
        windowStart = shift.startTime;
      }
      previous = shift.startTime;
      largest = Math.max(largest, current);
    });
  return largest;
}

// INP ignores one slowest interaction for every 50.
export function interactionToNextPaint(interactions: RawInteraction[]): number | null {
  const longest = new Map<number, number>();
  interactions.forEach(({ id, duration }) =>
    longest.set(id, Math.max(longest.get(id) ?? 0, duration)),
  );
  const durations = [...longest.values()].sort((a, b) => b - a);
  const index = Math.min(durations.length - 1, Math.floor(durations.length / 50));
  return durations[index] ?? null;
}

function measured(id: MetricId, value: number | null): Metric {
  return value === null
    ? { id, value, rating: null, state: 'missing' }
    : { id, value, rating: rate(id, value), state: 'measured' };
}

export function analyzePerformance(raw: RawPerformance): Metric[] {
  const supports = (type: string) => raw.supported.includes(type);
  const inp = interactionToNextPaint(raw.interactions);
  return [
    supports('largest-contentful-paint')
      ? measured('lcp', raw.lcp?.time ?? null)
      : { id: 'lcp', value: null, rating: null, state: 'unsupported' },
    supports('layout-shift')
      ? measured('cls', cumulativeLayoutShift(raw.layoutShifts))
      : { id: 'cls', value: null, rating: null, state: 'unsupported' },
    !supports('event')
      ? { id: 'inp', value: null, rating: null, state: 'unsupported' }
      : inp !== null
        ? measured('inp', inp)
        : raw.hadInput
          ? { id: 'inp', value: null, rating: 'good', state: 'fastInteractions' }
          : { id: 'inp', value: null, rating: null, state: 'noInteraction' },
    measured('fcp', raw.fcp),
    measured('ttfb', raw.navigation?.ttfb ?? null),
  ];
}
