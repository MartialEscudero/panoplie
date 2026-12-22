import { contrastRatio, type Rgba } from '../../utils/color';
import { flatten, isLargeText, requiredRatio, toHex } from './color';
import type { RawContrast } from './collect';

export const contrastStatuses = ['fail', 'unknown', 'pass'] as const;
export type ContrastStatus = (typeof contrastStatuses)[number];

// Background and ratio are null when the background is an image or a gradient.
export interface ContrastGroup {
  key: string;
  status: ContrastStatus;
  foreground: string;
  background: string | null;
  ratio: number | null;
  large: boolean;
  required: number;
  items: { domIndex: number; text: string }[];
}

const transparent: Rgba = [0, 0, 0, 0];

export function analyzeContrast(raw: RawContrast): ContrastGroup[] {
  const groups = new Map<string, ContrastGroup>();
  for (const text of raw.texts) {
    const large = isLargeText(text.fontSize, text.fontWeight);
    const background = flatten(transparent, text.layers);
    const foreground = flatten(text.color, text.layers);
    const ratio = text.image ? null : contrastRatio(foreground, background);
    const required = requiredRatio(large, 'AA');
    const status: ContrastStatus = ratio === null ? 'unknown' : ratio < required ? 'fail' : 'pass';
    const colors = {
      foreground: toHex(ratio === null ? text.color : foreground),
      background: ratio === null ? null : toHex(background),
    };
    const key = [status, colors.foreground, colors.background, large].join('|');
    const group = groups.get(key) ?? { key, status, ...colors, ratio, large, required, items: [] };
    group.items.push({ domIndex: text.domIndex, text: text.text });
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) =>
      contrastStatuses.indexOf(a.status) - contrastStatuses.indexOf(b.status) ||
      (a.ratio ?? 0) - (b.ratio ?? 0),
  );
}

export function countTexts(groups: ContrastGroup[]): Record<ContrastStatus, number> {
  const counts = { fail: 0, unknown: 0, pass: 0 };
  groups.forEach((group) => (counts[group.status] += group.items.length));
  return counts;
}
