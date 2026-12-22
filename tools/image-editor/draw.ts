import { readableTextColor } from '../../utils/color';
import { gaussianBlur } from './blur';
import type { Drawing } from './history';
import {
  fontSize,
  highlightOpacity,
  lineHeight,
  shapePath,
  stepRadius,
  strokeWidth,
  textLines,
  pixelRect,
  type BlurShape,
  type Point,
  type Rect,
  type StyledShape,
} from './shapes';

export const fontFamily = 'system-ui, sans-serif';
export const textWeight = 600;

// Where the first line of a text sits under the top of its box, as a share of the font size.
export const textBaseline = 0.98;

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('The canvas 2D context is not available.');
  }
  return context;
}

export function newCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// In cells of the reduced image, each a quarter of the strength wide.
const blurSigma = 3;

// The width of the fading band, as a share of the strength.
const blurFade = 1;

let measuring: CanvasRenderingContext2D | null = null;

export function measureText(text: string, size: number): number {
  measuring ??= context2d(newCanvas(1, 1));
  measuring.font = `${textWeight} ${size}px ${fontFamily}`;
  return measuring.measureText(text).width;
}

function grown({ x, y, width, height }: Rect, by: number): Rect {
  return { x: x - by, y: y - by, width: width + 2 * by, height: height + 2 * by };
}

function copyArea(from: HTMLCanvasElement, area: Rect, to: HTMLCanvasElement): void {
  const { x, y, width, height } = area;
  const context = context2d(to);
  context.clearRect(0, 0, to.width, to.height);
  context.drawImage(from, x, y, width, height, 0, 0, to.width, to.height);
}

// What a blurred area covers, with the band around it where the blur fades into the image.
export function blurBounds({ rect, strength }: BlurShape, scale: number, bounds: Rect): Rect {
  return pixelRect(grown(pixelRect(rect, bounds), blurFade * strength * scale), bounds);
}

// Reduced to a few pixels, blurred, then enlarged: the details of the area are lost.
function blurredCells(image: HTMLCanvasElement, around: Rect, cell: number): HTMLCanvasElement {
  const cells = [cell];
  for (let size = cell / 2; size >= 2; size /= 2) {
    cells.unshift(size);
  }
  let from = image;
  for (const size of cells) {
    const step = newCanvas(
      Math.max(1, Math.round(around.width / size)),
      Math.max(1, Math.round(around.height / size)),
    );
    copyArea(from, from === image ? around : fullRect(from), step);
    from = step;
  }
  const { width, height } = from;
  const context = context2d(from);
  const pixels = gaussianBlur(
    context.getImageData(0, 0, width, height).data,
    width,
    height,
    blurSigma,
  );
  context.putImageData(new ImageData(pixels, width, height), 0, 0);
  return from;
}

function fadeEdges(context: CanvasRenderingContext2D, area: Rect, fade: number): void {
  const { width, height } = context.canvas;
  const right = area.x + area.width;
  const bottom = area.y + area.height;
  context.globalCompositeOperation = 'destination-in';
  for (const gradient of [
    context.createLinearGradient(area.x, 0, area.x - fade, 0),
    context.createLinearGradient(right, 0, right + fade, 0),
    context.createLinearGradient(0, area.y, 0, area.y - fade),
    context.createLinearGradient(0, bottom, 0, bottom + fade),
  ]) {
    for (let step = 0; step <= 8; step += 1) {
      const opacity = (1 + Math.cos((Math.PI * step) / 8)) / 2;
      gradient.addColorStop(step / 8, `rgb(0 0 0 / ${opacity})`);
    }
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  }
}

export function drawBlur(
  target: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  shape: BlurShape,
  scale: number,
  origin: Point,
): void {
  const bounds = fullRect(image);
  const strength = shape.strength * scale;
  const area = pixelRect(shape.rect, bounds);
  const outer = blurBounds(shape, scale, bounds);
  // The surroundings take part in the blur, so that its edges blend into the image.
  const around = pixelRect(grown(outer, 2 * strength), bounds);
  const cells = blurredCells(image, around, strength / 4);
  const ratioX = cells.width / around.width;
  const ratioY = cells.height / around.height;

  const layer = newCanvas(outer.width, outer.height);
  const context = context2d(layer);
  context.imageSmoothingQuality = 'high';
  // Drawn once without smoothing first: some browsers leave the edges of the smooth one half transparent.
  for (const smooth of [false, true]) {
    context.imageSmoothingEnabled = smooth;
    context.drawImage(
      cells,
      (outer.x - around.x) * ratioX,
      (outer.y - around.y) * ratioY,
      outer.width * ratioX,
      outer.height * ratioY,
      0,
      0,
      outer.width,
      outer.height,
    );
  }
  // The blur only fades outside the chosen area: inside, nothing of the image may show through.
  fadeEdges(context, { ...area, x: area.x - outer.x, y: area.y - outer.y }, blurFade * strength);
  target.clearRect(area.x - origin.x, area.y - origin.y, area.width, area.height);
  target.drawImage(layer, outer.x - origin.x, outer.y - origin.y);
}

function drawShape(context: CanvasRenderingContext2D, shape: StyledShape, scale: number): void {
  context.save();
  context.fillStyle = shape.color;
  context.strokeStyle = shape.color;
  if (shape.kind === 'text') {
    const size = fontSize(shape.size, scale);
    context.font = `${textWeight} ${size}px ${fontFamily}`;
    textLines(shape.text).forEach((line, index) =>
      context.fillText(line, shape.at.x, shape.at.y + (textBaseline + index * lineHeight) * size),
    );
  } else if (shape.kind === 'step') {
    const radius = stepRadius(shape.size, scale);
    const ink = readableTextColor(shape.color);
    context.beginPath();
    context.arc(shape.at.x, shape.at.y, radius, 0, 2 * Math.PI);
    context.fill();
    context.strokeStyle = ink;
    context.lineWidth = radius / 8;
    context.stroke();
    context.fillStyle = ink;
    context.font = `700 ${radius * 1.1}px ${fontFamily}`;
    context.textAlign = 'center';
    context.fillText(String(shape.number), shape.at.x, shape.at.y + radius * 0.39);
  } else {
    context.globalAlpha = shape.kind === 'highlight' ? highlightOpacity : 1;
    context.lineWidth = strokeWidth(shape, scale);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke(new Path2D(shapePath(shape, scale)));
  }
  context.restore();
}

export function drawExport(
  image: HTMLCanvasElement,
  { crop, shapes }: Drawing,
  scale: number,
  background: string | null,
): HTMLCanvasElement {
  const canvas = newCanvas(crop.width, crop.height);
  const context = context2d(canvas);
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
  for (const shape of shapes) {
    if (shape.kind === 'blur') {
      drawBlur(context, image, shape, scale, crop);
    }
  }
  context.translate(-crop.x, -crop.y);
  for (const shape of shapes) {
    if (shape.kind !== 'blur') {
      drawShape(context, shape, scale);
    }
  }
  if (background !== null) {
    context.resetTransform();
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

export function fullRect(image: HTMLCanvasElement): Rect {
  return { x: 0, y: 0, width: image.width, height: image.height };
}
