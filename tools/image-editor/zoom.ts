export type Zoom = 'fit' | 'width' | number;

const steps = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.5, 2, 3, 4, 6, 8];

interface Box {
  width: number;
  height: number;
}

export function zoomValue(zoom: Zoom, image: Box, frame: Box): number {
  if (typeof zoom === 'number') {
    return zoom;
  }
  const width = Math.min(1, Math.max(1, frame.width) / image.width);
  return zoom === 'width' ? width : Math.min(width, Math.max(1, frame.height) / image.height);
}

// A whole long page would be a thin strip: it opens on its width, at the top.
export function firstZoom({ width, height }: Box): Zoom {
  return height > width * 2.5 ? 'width' : 'fit';
}

export function nextZoom(value: number, direction: 1 | -1): number {
  const found =
    direction === 1
      ? steps.find((step) => step > value * 1.01)
      : steps.findLast((step) => step < value * 0.99);
  return found ?? value;
}
