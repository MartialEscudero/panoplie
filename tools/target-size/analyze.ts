import type { RawTarget } from './collect';

export const minimumSize = 24;

export const targetStatuses = ['fail', 'exempt', 'pass'] as const;
export type TargetStatus = (typeof targetStatuses)[number];
export type TargetIssue = 'tooSmall' | 'inline' | 'native' | 'spaced' | 'ok';

export interface AnalyzedTarget extends RawTarget {
  status: TargetStatus;
  issue: TargetIssue;
}

type Box = Pick<RawTarget, 'left' | 'top' | 'width' | 'height'>;

function isUndersized(box: Box): boolean {
  return box.width < minimumSize || box.height < minimumSize;
}

function center(box: Box): { x: number; y: number } {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function contains(outer: Box, inner: Box): boolean {
  return (
    inner.left >= outer.left &&
    inner.top >= outer.top &&
    inner.left + inner.width <= outer.left + outer.width &&
    inner.top + inner.height <= outer.top + outer.height
  );
}

// WCAG 2.5.8: a 24 px circle centered on the target must not touch another target or another undersized target's circle.
function hasSpace(target: Box, targets: Box[]): boolean {
  const radius = minimumSize / 2;
  const { x, y } = center(target);
  return targets.every((other) => {
    if (other === target || contains(target, other) || contains(other, target)) {
      return true;
    }
    const nearestX = Math.min(Math.max(x, other.left), other.left + other.width);
    const nearestY = Math.min(Math.max(y, other.top), other.top + other.height);
    if (Math.hypot(x - nearestX, y - nearestY) < radius) {
      return false;
    }
    const otherCenter = center(other);
    return !isUndersized(other) || Math.hypot(x - otherCenter.x, y - otherCenter.y) >= minimumSize;
  });
}

function judge(target: RawTarget, targets: RawTarget[]): Pick<AnalyzedTarget, 'status' | 'issue'> {
  if (!isUndersized(target)) {
    return { status: 'pass', issue: 'ok' };
  }
  if (target.inline) {
    return { status: 'exempt', issue: 'inline' };
  }
  if (target.native) {
    return { status: 'exempt', issue: 'native' };
  }
  return hasSpace(target, targets)
    ? { status: 'pass', issue: 'spaced' }
    : { status: 'fail', issue: 'tooSmall' };
}

export function analyzeTargets(raw: RawTarget[]): AnalyzedTarget[] {
  const rendered = raw.filter((target) => target.rendered);
  return rendered.map((target) => ({ ...target, ...judge(target, rendered) }));
}

export function countTargets(targets: AnalyzedTarget[]): Record<TargetStatus, number> {
  const counts = { fail: 0, exempt: 0, pass: 0 };
  targets.forEach((target) => (counts[target.status] += 1));
  return counts;
}
