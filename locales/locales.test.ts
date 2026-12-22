import { describe, expect, it } from 'vitest';
import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';

function keysOf(messages: object, prefix = ''): string[] {
  return Object.entries(messages)
    .flatMap(([key, value]: [string, unknown]) =>
      typeof value === 'object' && value !== null
        ? keysOf(value, `${prefix}${key}.`)
        : [`${prefix}${key}`],
    )
    .sort();
}

describe('locales', () => {
  it.each([
    ['French', fr],
    ['Spanish', es],
    ['German', de],
  ])('defines the same keys in %s and in English', (_name, messages) => {
    expect(keysOf(messages)).toEqual(keysOf(en));
  });
});
