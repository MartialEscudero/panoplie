import type { Point, Rect } from '../../utils/rect';

export type { Point, Rect };

export type Size = 'small' | 'medium' | 'large';

interface Styled {
  id: number;
  color: string;
  size: Size;
}

export interface ArrowShape extends Styled {
  kind: 'arrow';
  from: Point;
  to: Point;
}

export interface BoxShape extends Styled {
  kind: 'rect' | 'ellipse';
  rect: Rect;
}

export interface PathShape extends Styled {
  kind: 'pen' | 'highlight';
  points: Point[];
}

export interface TextShape extends Styled {
  kind: 'text';
  at: Point;
  text: string;
}

export interface StepShape extends Styled {
  kind: 'step';
  at: Point;
  number: number;
}

export interface LensShape extends Styled {
  kind: 'lens';
  rect: Rect;
  magnification: number;
}

export interface BlurShape {
  id: number;
  kind: 'blur';
  rect: Rect;
  strength: number;
}

export type StyledShape = ArrowShape | BoxShape | PathShape | TextShape | StepShape | LensShape;
export type Shape = StyledShape | BlurShape;
export type ShapeKind = Shape['kind'];

export type Handle =
  | 'from'
  | 'to'
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export type MeasureText = (text: string, fontSize: number) => number;

const strokeWidths: Record<Size, number> = { small: 2, medium: 4, large: 8 };
const fontSizes: Record<Size, number> = { small: 16, medium: 24, large: 40 };
const stepRadii: Record<Size, number> = { small: 12, medium: 16, large: 24 };

export const highlightOpacity = 0.4;
export const lineHeight = 1.25;

// The scale keeps the same look on a small image and on the capture of a high density screen.
export function strokeWidth(shape: { kind: ShapeKind; size: Size }, scale: number): number {
  return strokeWidths[shape.size] * scale * (shape.kind === 'highlight' ? 6 : 1);
}

export function fontSize(size: Size, scale: number): number {
  return fontSizes[size] * scale;
}

export function stepRadius(size: Size, scale: number): number {
  return stepRadii[size] * scale;
}

export function rectBetween(first: Point, second: Point): Rect {
  return {
    x: Math.min(first.x, second.x),
    y: Math.min(first.y, second.y),
    width: Math.abs(first.x - second.x),
    height: Math.abs(first.y - second.y),
  };
}

export function clampRect(rect: Rect, bounds: Rect): Rect {
  const width = Math.min(rect.width, bounds.width);
  const height = Math.min(rect.height, bounds.height);
  return {
    x: Math.min(Math.max(rect.x, bounds.x), bounds.x + bounds.width - width),
    y: Math.min(Math.max(rect.y, bounds.y), bounds.y + bounds.height - height),
    width,
    height,
  };
}

// Whole pixels inside the image, at least one of them: what an exported image can hold.
export function pixelRect(rect: Rect, bounds: Rect): Rect {
  const x = Math.round(Math.max(rect.x, bounds.x));
  const y = Math.round(Math.max(rect.y, bounds.y));
  const right = Math.round(Math.min(rect.x + rect.width, bounds.x + bounds.width));
  const bottom = Math.round(Math.min(rect.y + rect.height, bounds.y + bounds.height));
  return clampRect(
    { x, y, width: Math.max(1, right - x), height: Math.max(1, bottom - y) },
    bounds,
  );
}

function pointsPath(points: Point[]): string {
  const [first, ...others] = points;
  if (first === undefined) {
    return '';
  }
  // A single point still draws a dot, thanks to the round ends of the line.
  const rest = others.length === 0 ? [first] : others;
  return `M${first.x} ${first.y}${rest.map(({ x, y }) => `L${x} ${y}`).join('')}`;
}

function arrowPath({ from, to }: ArrowShape, width: number): string {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const head = Math.min(width * 5, length);
  const wing = (turn: number): Point => ({
    x: to.x - head * Math.cos(angle + turn),
    y: to.y - head * Math.sin(angle + turn),
  });
  return `${pointsPath([from, to])}${pointsPath([wing(Math.PI / 6), to, wing(-Math.PI / 6)])}`;
}

// The same path is drawn by the SVG on screen and by the canvas of the exported image.
export function shapePath(
  shape: ArrowShape | BoxShape | PathShape | LensShape,
  scale: number,
): string {
  if (shape.kind === 'arrow') {
    return arrowPath(shape, strokeWidth(shape, scale));
  }
  if ('points' in shape) {
    return pointsPath(shape.points);
  }
  const { x, y, width, height } = shape.rect;
  if (shape.kind === 'rect') {
    return `M${x} ${y}h${width}v${height}h${-width}Z`;
  }
  const [rx, ry] = [width / 2, height / 2];
  return `M${x} ${y + ry}a${rx} ${ry} 0 1 0 ${width} 0a${rx} ${ry} 0 1 0 ${-width} 0Z`;
}

export function textLines(text: string): string[] {
  return text.split('\n');
}

function grow({ x, y, width, height }: Rect, margin: number): Rect {
  return { x: x - margin, y: y - margin, width: width + 2 * margin, height: height + 2 * margin };
}

function boundsOfPoints(points: Point[]): Rect {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  // reduce, not Math.min(...): a long drawing has more points than a call accepts arguments.
  const min = (values: number[]) => values.reduce((a, b) => Math.min(a, b), Infinity);
  const max = (values: number[]) => values.reduce((a, b) => Math.max(a, b), -Infinity);
  return rectBetween({ x: min(xs), y: min(ys) }, { x: max(xs), y: max(ys) });
}

export function shapeBounds(shape: Shape, scale: number, measure: MeasureText): Rect {
  switch (shape.kind) {
    case 'blur':
      return shape.rect;
    case 'rect':
    case 'ellipse':
    case 'lens':
      return grow(shape.rect, strokeWidth(shape, scale) / 2);
    case 'arrow':
      return grow(boundsOfPoints([shape.from, shape.to]), strokeWidth(shape, scale) * 2);
    case 'pen':
    case 'highlight':
      return grow(boundsOfPoints(shape.points), strokeWidth(shape, scale) / 2);
    case 'step': {
      const radius = stepRadius(shape.size, scale);
      return grow({ ...shape.at, width: 0, height: 0 }, radius);
    }
    case 'text': {
      const size = fontSize(shape.size, scale);
      const lines = textLines(shape.text);
      return {
        ...shape.at,
        width: Math.max(...lines.map((line) => measure(line, size))),
        height: lines.length * size * lineHeight,
      };
    }
  }
}

function movePoint({ x, y }: Point, dx: number, dy: number): Point {
  return { x: x + dx, y: y + dy };
}

export function moveShape<Moved extends Shape>(shape: Moved, dx: number, dy: number): Moved {
  switch (shape.kind) {
    case 'arrow':
      return {
        ...shape,
        from: movePoint(shape.from, dx, dy),
        to: movePoint(shape.to, dx, dy),
      };
    case 'pen':
    case 'highlight':
      return { ...shape, points: shape.points.map((point) => movePoint(point, dx, dy)) };
    case 'text':
    case 'step':
      return { ...shape, at: movePoint(shape.at, dx, dy) };
    default:
      return { ...shape, rect: { ...shape.rect, ...movePoint(shape.rect, dx, dy) } };
  }
}

export function resizeRect(rect: Rect, handle: Handle, to: Point): Rect {
  const right = rect.x + rect.width;
  const bottom = rect.y + rect.height;
  return rectBetween(
    {
      x: handle.includes('left') ? to.x : rect.x,
      y: handle.includes('top') ? to.y : rect.y,
    },
    {
      x: handle.includes('right') ? to.x : right,
      y: handle.includes('bottom') ? to.y : bottom,
    },
  );
}

// The end of a drag moved so that the frame it draws is a square.
export function squareEnd(from: Point, to: Point): Point {
  const side = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  return {
    x: from.x + (to.x < from.x ? -side : side),
    y: from.y + (to.y < from.y ? -side : side),
  };
}

// The end of a drag moved so that its line is horizontal, vertical or at 45 degrees.
export function alignedEnd(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const angle =
    (Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 4)) * Math.PI) / 4;
  return { x: from.x + length * Math.cos(angle), y: from.y + length * Math.sin(angle) };
}

// Where a dragged handle goes to keep a square, a circle or an aligned arrow.
export function regularHandle(shape: Shape, handle: Handle, to: Point): Point {
  if (shape.kind === 'arrow') {
    return alignedEnd(handle === 'from' ? shape.to : shape.from, to);
  }
  if (!('rect' in shape) || !handle.includes('-')) {
    return to;
  }
  return squareEnd(oppositeCorner(shape.rect, handle), to);
}

function oppositeCorner({ x, y, width, height }: Rect, handle: Handle): Point {
  return {
    x: handle.includes('left') ? x + width : x,
    y: handle.includes('top') ? y + height : y,
  };
}

// A lens stays round. The mean of both sides follows the arrow keys, which only change one of them.
function resizeLens(rect: Rect, handle: Handle, to: Point): Rect {
  const from = oppositeCorner(rect, handle);
  const side = (Math.abs(to.x - from.x) + Math.abs(to.y - from.y)) / 2;
  return rectBetween(from, {
    x: from.x + (to.x < from.x ? -side : side),
    y: from.y + (to.y < from.y ? -side : side),
  });
}

// The part of the image seen through a lens: around its center, moved to stay inside the bounds.
export function lensSource({ rect, magnification }: LensShape, bounds: Rect): Rect {
  const width = rect.width / magnification;
  const height = rect.height / magnification;
  const place = (center: number, size: number, start: number, limit: number) =>
    size > limit
      ? start + (limit - size) / 2
      : Math.min(Math.max(center - size / 2, start), start + limit - size);
  return {
    x: place(rect.x + rect.width / 2, width, bounds.x, bounds.width),
    y: place(rect.y + rect.height / 2, height, bounds.y, bounds.height),
    width,
    height,
  };
}

export function resizeShape(shape: Shape, handle: Handle, to: Point): Shape {
  if (shape.kind === 'arrow') {
    return handle === 'from' ? { ...shape, from: to } : { ...shape, to };
  }
  if (shape.kind === 'lens') {
    return { ...shape, rect: resizeLens(shape.rect, handle, to) };
  }
  if ('rect' in shape) {
    return { ...shape, rect: resizeRect(shape.rect, handle, to) };
  }
  return shape;
}

export function rectHandles(rect: Rect, sides: boolean): { handle: Handle; at: Point }[] {
  const { x, y, width, height } = rect;
  const corners: { handle: Handle; at: Point }[] = [
    { handle: 'top-left', at: { x, y } },
    { handle: 'top-right', at: { x: x + width, y } },
    { handle: 'bottom-left', at: { x, y: y + height } },
    { handle: 'bottom-right', at: { x: x + width, y: y + height } },
  ];
  if (!sides) {
    return corners;
  }
  return [
    { handle: 'top', at: { x: x + width / 2, y } },
    { handle: 'right', at: { x: x + width, y: y + height / 2 } },
    { handle: 'bottom', at: { x: x + width / 2, y: y + height } },
    { handle: 'left', at: { x, y: y + height / 2 } },
    ...corners,
  ];
}

export function shapeHandles(shape: Shape): { handle: Handle; at: Point }[] {
  if (shape.kind === 'arrow') {
    return [
      { handle: 'from', at: shape.from },
      { handle: 'to', at: shape.to },
    ];
  }
  return 'rect' in shape ? rectHandles(shape.rect, false) : [];
}

// The widest frame of these proportions that fits, around the same center.
export function rectWithRatio(rect: Rect, ratio: number, bounds: Rect): Rect {
  const width = Math.min(rect.width, rect.height * ratio, bounds.width, bounds.height * ratio);
  const height = width / ratio;
  return clampRect(
    {
      x: rect.x + (rect.width - width) / 2,
      y: rect.y + (rect.height - height) / 2,
      width,
      height,
    },
    bounds,
  );
}

function clampPoint({ x, y }: Point, bounds: Rect): Point {
  return {
    x: Math.min(Math.max(x, bounds.x), bounds.x + bounds.width),
    y: Math.min(Math.max(y, bounds.y), bounds.y + bounds.height),
  };
}

export function resizeCrop(
  rect: Rect,
  handle: Handle,
  to: Point,
  ratio: number | null,
  bounds: Rect,
): Rect {
  const free = resizeRect(rect, handle, clampPoint(to, bounds));
  if (ratio === null) {
    return free;
  }
  const vertical = handle === 'top' || handle === 'bottom';
  const anchor = {
    x: handle.includes('left') ? rect.x + rect.width : rect.x,
    y: handle.includes('top') ? rect.y + rect.height : rect.y,
  };
  const room = {
    width: handle.includes('left') ? anchor.x - bounds.x : bounds.x + bounds.width - anchor.x,
    height: handle.includes('top') ? anchor.y - bounds.y : bounds.y + bounds.height - anchor.y,
  };
  const wanted = vertical ? free.height * ratio : free.width;
  const width = Math.min(wanted, room.width, room.height * ratio);
  const height = width / ratio;
  return {
    x: handle.includes('left') ? anchor.x - width : anchor.x,
    y: handle.includes('top') ? anchor.y - height : anchor.y,
    width,
    height,
  };
}

export function nextStep(shapes: Shape[]): number {
  return shapes.reduce((next, shape) => (shape.kind === 'step' ? shape.number + 1 : next), 1);
}

export function nextId(shapes: Shape[]): number {
  return shapes.reduce((next, shape) => Math.max(next, shape.id + 1), 1);
}

// A click with no drag adds a shape of a usual size, so that nobody has to drag.
export function defaultShape(shape: Shape, at: Point, scale: number): Shape {
  const width = 160 * scale;
  const height = shape.kind === 'lens' ? width : 100 * scale;
  if (shape.kind === 'arrow') {
    return { ...shape, from: at, to: { x: at.x + width, y: at.y - height } };
  }
  if ('rect' in shape) {
    return { ...shape, rect: { x: at.x - width / 2, y: at.y - height / 2, width, height } };
  }
  return shape;
}
