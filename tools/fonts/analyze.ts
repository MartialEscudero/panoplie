import type { RawFontFace, RawFontUsage } from './collect';

export type FamilySource = 'webFont' | 'notLoaded' | 'generic' | 'local';

export interface FontFamily extends RawFontUsage {
  families: string[];
  first: string;
  source: FamilySource;
}

const genericFamilies = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'emoji',
  'math',
  'fangsong',
  '-apple-system',
  'blinkmacsystemfont',
]);

export function parseFamilies(stack: string): string[] {
  return (stack.match(/"[^"]*"|'[^']*'|[^,]+/g) ?? [])
    .map((family) => family.trim().replace(/^["']|["']$/g, ''))
    .filter((family) => family !== '');
}

function sourceOf(family: string, faces: RawFontFace[]): FamilySource {
  const declared = faces.filter((face) => face.family.toLowerCase() === family.toLowerCase());
  if (declared.some((face) => face.status === 'loaded')) {
    return 'webFont';
  }
  if (declared.length > 0) {
    return 'notLoaded';
  }
  return genericFamilies.has(family.toLowerCase()) ? 'generic' : 'local';
}

export function analyzeFonts(usages: RawFontUsage[], faces: RawFontFace[]): FontFamily[] {
  return usages
    .map((usage) => {
      const families = parseFamilies(usage.stack);
      const first = families[0] ?? usage.stack;
      return { ...usage, families, first, source: sourceOf(first, faces) };
    })
    .sort((a, b) => b.elements - a.elements);
}
