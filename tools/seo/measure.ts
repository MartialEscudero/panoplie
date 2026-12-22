let context: CanvasRenderingContext2D | null = null;

export function measureText(text: string, font: string): number {
  context ??= document.createElement('canvas').getContext('2d');
  if (!context) {
    throw new Error('The canvas 2D context is not available to measure text.');
  }
  context.font = font;
  return context.measureText(text).width;
}
