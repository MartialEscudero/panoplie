import { describe, expect, it } from 'vitest';
import { preferredLanguage } from './language';

const available = ['en', 'fr', 'es', 'de'];

describe('preferredLanguage', () => {
  it('ignores the region', () => {
    expect(preferredLanguage(['fr-CA'], available)).toBe('fr');
    expect(preferredLanguage(['de-CH'], available)).toBe('de');
  });

  it('follows the order of the reader', () => {
    expect(preferredLanguage(['it', 'de-AT', 'fr'], available)).toBe('de');
    expect(preferredLanguage(['en-GB', 'fr'], available)).toBe('en');
  });

  it('finds nothing when no language is available', () => {
    expect(preferredLanguage(['ja', 'it'], available)).toBeUndefined();
  });
});
