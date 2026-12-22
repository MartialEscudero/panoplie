export interface RawLayoutShift {
  value: number;
  startTime: number;
  hadRecentInput: boolean;
}

export interface RawInteraction {
  id: number;
  duration: number;
}

export interface RawPerformance {
  supported: string[];
  navigation: {
    ttfb: number;
    domContentLoaded: number;
    load: number;
    transferSize: number;
  } | null;
  fcp: number | null;
  lcp: { time: number; element: string } | null;
  layoutShifts: RawLayoutShift[];
  interactions: RawInteraction[];
  hadInput: boolean;
  resources: { count: number; transferSize: number; unknownSizes: number };
}

// Injected into the page: no imports and no outer variables.
export async function collectPerformance(): Promise<RawPerformance> {
  const supported = [...PerformanceObserver.supportedEntryTypes];
  // Layout shifts, LCP and interactions are only given to an observer, from the buffer of the page.
  const observe = (type: string): Promise<PerformanceEntry[]> =>
    new Promise((resolve) => {
      if (!supported.includes(type)) {
        resolve([]);
        return;
      }
      const entries: PerformanceEntry[] = [];
      const observer = new PerformanceObserver((list) => entries.push(...list.getEntries()));
      observer.observe({ type, buffered: true });
      setTimeout(() => {
        entries.push(...observer.takeRecords());
        observer.disconnect();
        resolve(entries);
      }, 300);
    });
  const describe = (element: Element | null | undefined): string => {
    if (!element) {
      return '';
    }
    const tag = element.tagName.toLowerCase();
    const source = element instanceof HTMLImageElement ? element.currentSrc || element.src : '';
    if (source !== '') {
      return `<${tag}> ${source.split('/').pop()?.split('?')[0] ?? ''}`.slice(0, 120);
    }
    const id = element.id === '' ? '' : `#${element.id}`;
    const classes = Array.from(element.classList)
      .slice(0, 2)
      .map((name) => `.${name}`)
      .join('');
    const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return `<${tag}${id}${classes}>${text === '' ? '' : ` ${text}`}`;
  };

  const [paints, shifts, events, firstInputs] = await Promise.all([
    observe('largest-contentful-paint'),
    observe('layout-shift'),
    observe('event'),
    observe('first-input'),
  ]);
  const lastPaint = paints.at(-1) as (PerformanceEntry & { element?: Element | null }) | undefined;
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const fcp = performance
    .getEntriesByType('paint')
    .find((entry) => entry.name === 'first-contentful-paint');

  return {
    supported,
    navigation: navigation
      ? {
          ttfb: navigation.responseStart,
          domContentLoaded: navigation.domContentLoadedEventEnd,
          load: navigation.loadEventEnd,
          transferSize: navigation.transferSize,
        }
      : null,
    fcp: fcp ? fcp.startTime : null,
    lcp: lastPaint ? { time: lastPaint.startTime, element: describe(lastPaint.element) } : null,
    layoutShifts: shifts.map((entry) => {
      const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
      return {
        value: shift.value,
        startTime: shift.startTime,
        hadRecentInput: shift.hadRecentInput,
      };
    }),
    interactions: events
      .map((entry) => entry as PerformanceEntry & { interactionId?: number })
      .filter((entry) => (entry.interactionId ?? 0) > 0)
      .map((entry) => ({ id: entry.interactionId ?? 0, duration: entry.duration })),
    hadInput: firstInputs.length > 0,
    resources: {
      count: resources.length,
      transferSize: resources.reduce((sum, entry) => sum + entry.transferSize, 0),
      // Cross-origin files without Timing-Allow-Origin report a size of zero.
      unknownSizes: resources.filter(
        (entry) => entry.transferSize === 0 && entry.decodedBodySize === 0,
      ).length,
    },
  };
}
