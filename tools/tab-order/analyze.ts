import type { RawFocusable } from './collect';

export type StopIssue =
  | { kind: 'positiveTabindex'; value: number }
  | { kind: 'ariaHidden' }
  | { kind: 'invisible' }
  | { kind: 'noName' };

export interface TabStop extends RawFocusable {
  order: number;
  issues: StopIssue[];
}

export interface TabOrderReport {
  stops: TabStop[];
  positiveCount: number;
  issueCount: number;
}

function issuesOf(focusable: RawFocusable): StopIssue[] {
  const issues: StopIssue[] = [];
  if (focusable.tabIndex > 0) {
    issues.push({ kind: 'positiveTabindex', value: focusable.tabIndex });
  }
  if (focusable.ariaHidden) {
    issues.push({ kind: 'ariaHidden' });
  }
  if (focusable.invisible) {
    issues.push({ kind: 'invisible' });
  }
  if (focusable.name === '') {
    issues.push({ kind: 'noName' });
  }
  return issues;
}

// Sequential focus order: positive tabindex values first, in ascending order, then the rest in DOM order.
export function analyzeTabOrder(focusables: RawFocusable[]): TabOrderReport {
  const positive = focusables
    .filter((focusable) => focusable.tabIndex > 0)
    .sort((first, second) => first.tabIndex - second.tabIndex || first.domIndex - second.domIndex);
  const natural = focusables.filter((focusable) => focusable.tabIndex <= 0);
  const stops = [...positive, ...natural].map((focusable, index) => ({
    ...focusable,
    order: index + 1,
    issues: issuesOf(focusable),
  }));
  return {
    stops,
    positiveCount: positive.length,
    issueCount: stops.reduce((total, stop) => total + stop.issues.length, 0),
  };
}
