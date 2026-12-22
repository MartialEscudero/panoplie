import { describe, expect, it } from 'vitest';
import { mapProviders, mapUrl } from './map-providers';

describe('mapUrl', () => {
  it('places a pin on the position with every provider', () => {
    for (const provider of mapProviders) {
      const url = new URL(mapUrl(provider, '48.85660', '2.35220'));
      expect(url.protocol).toBe('https:');
      expect(url.href).toContain('48.85660');
      expect(url.href).toContain('2.35220');
    }
  });

  it('opens OpenStreetMap with a marker', () => {
    expect(mapUrl('openStreetMap', '48.85660', '2.35220')).toBe(
      'https://www.openstreetmap.org/?mlat=48.85660&mlon=2.35220#map=15/48.85660/2.35220',
    );
  });
});
