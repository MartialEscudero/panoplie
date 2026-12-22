import { hexToRgb, linearChannel, type Rgb } from '../../utils/color';

export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/.test(value);
}

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

function toHsl({ red, green, blue }: Rgb): string {
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (delta !== 0) {
    if (max === r) {
      hue = 60 * (((g - b) / delta + 6) % 6);
    } else if (max === g) {
      hue = 60 * ((b - r) / delta + 2);
    } else {
      hue = 60 * ((r - g) / delta + 4);
    }
  }
  return `hsl(${Math.round(hue) % 360} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%)`;
}

// sRGB to OKLab, from Björn Ottosson's reference implementation.
function toOklch({ red, green, blue }: Rgb): string {
  const [r, g, b] = [linearChannel(red), linearChannel(green), linearChannel(blue)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bAxis = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = Math.hypot(a, bAxis);
  const hue = chroma < 0.0005 ? 0 : (Math.atan2(bAxis, a) * 180) / Math.PI;
  return `oklch(${round(lightness * 100, 1)}% ${round(chroma, 3)} ${round((hue + 360) % 360, 1)})`;
}

export function colorFormats(hex: string): { format: ColorFormat; value: string }[] {
  const rgb = hexToRgb(hex);
  return [
    { format: 'hex', value: hex },
    { format: 'rgb', value: `rgb(${rgb.red} ${rgb.green} ${rgb.blue})` },
    { format: 'hsl', value: toHsl(rgb) },
    { format: 'oklch', value: toOklch(rgb) },
  ];
}
