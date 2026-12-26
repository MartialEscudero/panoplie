import { fitCanvas } from './canvas-size';
import type { Size } from './shapes';

export interface Backdrop {
  margin: Size | 'none';
  color: string;
  shadow: boolean;
}

interface Box {
  width: number;
  height: number;
}

export const defaultBackdrop: Backdrop = { margin: 'none', color: '#1f6feb', shadow: true };

export const backdropMargins: Backdrop['margin'][] = ['none', 'small', 'medium', 'large'];

const marginWidths: Record<Backdrop['margin'], number> = {
  none: 0,
  small: 32,
  medium: 64,
  large: 96,
};

export function marginWidth({ margin }: Backdrop, scale: number): number {
  return Math.round(marginWidths[margin] * scale);
}

// Short enough to end inside the margin.
export function shadowOf(margin: number): { color: string; offset: number; blur: number } {
  return { color: 'rgb(0 0 0 / 35%)', offset: margin * 0.15, blur: margin * 0.6 };
}

export function framedSize({ width, height }: Box, margin: number): Box {
  return { width: width + 2 * margin, height: height + 2 * margin };
}

export function exportSize(image: Box, margin: number, ratio: number): Box {
  const framed = framedSize(image, margin);
  const { width, height } = fitCanvas(framed.width, framed.height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}
