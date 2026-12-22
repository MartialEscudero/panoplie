export type Rgba = [number, number, number, number];

// An sRGB channel from 0 to 255, as linear light from 0 to 1.
export function linearChannel(value: number): number {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance([red, green, blue]: Rgba): number {
  return 0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue);
}

// WCAG 2 contrast ratio, from 1 to 21; the alpha channel is ignored.
export function contrastRatio(first: Rgba, second: Rgba): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

export interface Rgb {
  red: number;
  green: number;
  blue: number;
}

export function hexToRgb(hex: string): Rgb {
  return {
    red: Number.parseInt(hex.slice(1, 3), 16),
    green: Number.parseInt(hex.slice(3, 5), 16),
    blue: Number.parseInt(hex.slice(5, 7), 16),
  };
}

function channels(hex: string): Rgba {
  const { red, green, blue } = hexToRgb(hex);
  return [red, green, blue, 1];
}

// Ink or white, whichever has the higher WCAG contrast ratio on the color.
export function readableTextColor(hex: string): string {
  const ink = '#1f2430';
  const color = channels(hex);
  return contrastRatio(channels(ink), color) >= contrastRatio([255, 255, 255, 1], color)
    ? ink
    : '#ffffff';
}
