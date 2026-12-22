import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';
import {
  hasFavorites,
  knownProfiles,
  profiles,
  withSavedProfile,
  type CustomProfile,
} from './profiles';
import { knownFavorites } from './tools';

describe('profiles', () => {
  it('only name known tools, once each', () => {
    for (const profile of profiles) {
      expect(knownFavorites(profile.favorites)).toEqual(profile.favorites);
    }
  });

  it('all have a translated name', () => {
    for (const profile of profiles) {
      expect(en.welcome.profiles[profile.id]).toEqual(expect.any(String));
    }
  });
});

const mine: CustomProfile = { id: 'a', name: 'Audit', favorites: ['seo', 'jsonLd'] };

describe('hasFavorites', () => {
  it('ignores the order', () => {
    expect(hasFavorites(mine, ['jsonLd', 'seo'])).toBe(true);
  });

  it('refuses a missing or an extra tool', () => {
    expect(hasFavorites(mine, ['seo'])).toBe(false);
    expect(hasFavorites(mine, ['seo', 'jsonLd', 'ruler'])).toBe(false);
  });
});

describe('knownProfiles', () => {
  it('reads nothing from a value that is not a list', () => {
    expect(knownProfiles(null)).toEqual([]);
  });

  it('drops invalid profiles, repeated ids and unknown tools', () => {
    expect(
      knownProfiles([
        { ...mine, favorites: ['seo', 'removedTool', 'jsonLd'] },
        { ...mine, name: 'Same id' },
        { id: 'b', name: ' ', favorites: ['seo'] },
        { id: 'c', name: 'Only removed tools', favorites: ['removedTool'] },
        'text',
      ]),
    ).toEqual([mine]);
  });
});

describe('withSavedProfile', () => {
  const other: CustomProfile = { id: 'b', name: 'Other', favorites: ['ruler'] };

  it('adds a new profile at the end', () => {
    expect(withSavedProfile([mine], other)).toEqual([mine, other]);
  });

  it('replaces an existing profile in place', () => {
    const renamed = { ...mine, name: 'Renamed' };
    expect(withSavedProfile([mine, other], renamed)).toEqual([renamed, other]);
  });
});
