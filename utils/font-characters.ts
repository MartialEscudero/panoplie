const mappingFormat = 4;

function tableOffset(font: DataView, name: string): number {
  const count = font.getUint16(4);
  for (let index = 0; index < count; index += 1) {
    const record = 12 + index * 16;
    const tag = String.fromCharCode(...[0, 1, 2, 3].map((byte) => font.getUint8(record + byte)));
    if (tag === name) {
      return font.getUint32(record + 8);
    }
  }
  throw new Error(`The font has no "${name}" table.`);
}

// Reads which characters a TrueType font can draw, from the ranges of its character map.
export function fontCharacters(data: ArrayBuffer): (character: string) => boolean {
  const font = new DataView(data);
  const map = tableOffset(font, 'cmap');
  const count = font.getUint16(map + 2);
  const start = Array.from({ length: count }, (_, index) =>
    font.getUint32(map + 4 + index * 8 + 4),
  ).find((offset) => font.getUint16(map + offset) === mappingFormat);
  if (start === undefined) {
    throw new Error('The character map of the font has an unknown format.');
  }
  const ends = map + start + 14;
  const size = font.getUint16(map + start + 6);
  const starts = ends + size + 2;
  const ranges = Array.from({ length: size / 2 }, (_, index) => ({
    first: font.getUint16(starts + index * 2),
    last: font.getUint16(ends + index * 2),
  }));
  return (character) => {
    const code = character.codePointAt(0) ?? 0;
    return ranges.some(({ first, last }) => code >= first && code <= last);
  };
}

export function missingCharacters(text: string, has: (character: string) => boolean): string[] {
  return [...new Set(text)].filter(
    (character) => !/[\p{C}\p{Z}\p{Variation_Selector}]/u.test(character) && !has(character),
  );
}
