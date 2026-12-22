import medium from 'pdfmake/build/fonts/Roboto/Roboto-Medium.ttf?inline';
import regular from 'pdfmake/build/fonts/Roboto/Roboto-Regular.ttf?inline';
import { describe, expect, it } from 'vitest';
import { fontCharacters, missingCharacters } from './font-characters';

function readFont(dataUrl: string): ArrayBuffer {
  const bytes = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  return Uint8Array.from(bytes, (byte) => byte.charCodeAt(0)).buffer;
}

describe('font characters', () => {
  it.each([
    ['regular', regular],
    ['medium', medium],
  ])('reads what the %s font can draw', (_name, font) => {
    const has = fontCharacters(readFont(font));
    expect(missingCharacters('Été à 12 € - "Größe" ação ñ « Привет » × …', has)).toEqual([]);
    expect(missingCharacters('Café 日本 日 🎉', has)).toEqual(['日', '本', '🎉']);
  });

  it('refuses a file that is not a font', () => {
    expect(() => fontCharacters(new ArrayBuffer(64))).toThrow('cmap');
  });
});
