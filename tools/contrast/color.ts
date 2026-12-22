import type { Rgba } from '../../utils/color';
import type { Layer } from './collect';

export function parseHex(value: string): Rgba | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value.trim());
  if (!match?.[1]) {
    return null;
  }
  const hex =
    match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join('') : match[1];
  const channel = (index: number) => Number.parseInt(hex.slice(index, index + 2), 16);
  return [channel(0), channel(2), channel(4), hex.length === 8 ? channel(6) / 255 : 1];
}

export function toHex([red, green, blue]: Rgba): string {
  return `#${[red, green, blue].map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}

// Paints a translucent color over an opaque one, as the browser does.
export function blend([red, green, blue, alpha]: Rgba, [baseRed, baseGreen, baseBlue]: Rgba): Rgba {
  return [
    red * alpha + baseRed * (1 - alpha),
    green * alpha + baseGreen * (1 - alpha),
    blue * alpha + baseBlue * (1 - alpha),
    1,
  ];
}

const white: Rgba = [255, 255, 255, 1];

// Paints a color over another one, which can be translucent too.
function over(top: Rgba, base: Rgba): Rgba {
  const alpha = top[3] + base[3] * (1 - top[3]);
  if (alpha === 0) {
    return [0, 0, 0, 0];
  }
  const channel = (index: 0 | 1 | 2) =>
    (top[index] * top[3] + base[index] * base[3] * (1 - top[3])) / alpha;
  return [channel(0), channel(1), channel(2), alpha];
}

// Layers go from the nearest to the farthest; the page canvas under them is white.
export function flatten(color: Rgba, layers: Layer[]): Rgba {
  let result = color;
  for (const layer of layers) {
    const [red, green, blue, alpha] = over(result, layer.color);
    result = [red, green, blue, alpha * layer.opacity];
  }
  return blend(result, white);
}

// WCAG 1.4.3: large text is at least 24 px, or 18.66 px when bold.
export function isLargeText(fontSize: number, fontWeight: number): boolean {
  return fontSize >= 24 || (fontWeight >= 700 && fontSize >= 18.66);
}

export function requiredRatio(large: boolean, level: 'AA' | 'AAA'): number {
  if (level === 'AA') {
    return large ? 3 : 4.5;
  }
  return large ? 4.5 : 7;
}

// WCAG rounds nothing: 4.49 fails 4.5, so the ratio is cut, not rounded, for display.
export function formatRatio(ratio: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
    Math.floor(ratio * 100) / 100,
  );
}
