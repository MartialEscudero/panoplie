import type { Point, Rect } from '../../utils/rect';

export interface Segment {
  from: Point;
  to: Point;
}

export interface Measures {
  // Each one is horizontal or vertical: its length is the distance to show.
  distances: Segment[];
  // From the end of a distance to the block it reaches, when they are not side by side.
  guides: Segment[];
}

interface Span {
  start: number;
  end: number;
}

function spanX({ x, width }: Rect): Span {
  return { start: x, end: x + width };
}

function spanY({ y, height }: Rect): Span {
  return { start: y, end: y + height };
}

function common(a: Span, b: Span): Span | null {
  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);
  return start < end ? { start, end } : null;
}

function middle({ start, end }: Span): number {
  return (start + end) / 2;
}

export function segmentLength({ from, to }: Segment): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

// The gap between two blocks along one axis, drawn at the given position of the other axis.
function gap(a: Span, b: Span): Span {
  return b.start >= a.end ? { start: a.end, end: b.start } : { start: a.start, end: b.end };
}

// Blocks that overlap are compared side by side, the others by the empty space between them.
export function measure(reference: Rect, other: Rect): Measures {
  const [ax, ay, bx, by] = [spanX(reference), spanY(reference), spanX(other), spanY(other)];
  const sharedX = common(ax, bx);
  const sharedY = common(ay, by);
  const horizontal = (start: number, end: number, y: number): Segment => ({
    from: { x: start, y },
    to: { x: end, y },
  });
  const vertical = (start: number, end: number, x: number): Segment => ({
    from: { x, y: start },
    to: { x, y: end },
  });

  if (sharedX !== null && sharedY !== null) {
    const x = middle(sharedX);
    const y = middle(sharedY);
    return {
      distances: [
        horizontal(ax.start, bx.start, y),
        horizontal(ax.end, bx.end, y),
        vertical(ay.start, by.start, x),
        vertical(ay.end, by.end, x),
      ].filter((segment) => segmentLength(segment) > 0),
      guides: [],
    };
  }

  const distances: Segment[] = [];
  const guides: Segment[] = [];
  if (sharedX === null) {
    const { start, end } = gap(ax, bx);
    const y = middle(sharedY ?? ay);
    distances.push(horizontal(start, end, y));
    if (sharedY === null) {
      guides.push(vertical(y, y < by.start ? by.start : by.end, end));
    }
  }
  if (sharedY === null) {
    const { start, end } = gap(ay, by);
    const x = middle(sharedX ?? ax);
    distances.push(vertical(start, end, x));
    if (sharedX === null) {
      guides.push(horizontal(x, x < bx.start ? bx.start : bx.end, end));
    }
  }
  return { distances, guides };
}

// With Shift, a drawn line is kept horizontal or vertical, whichever is closer.
export function straightTo(from: Point, to: Point): Point {
  return Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)
    ? { x: to.x, y: from.y }
    : { x: from.x, y: to.y };
}
