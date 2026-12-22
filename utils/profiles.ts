import { knownFavorites, type ToolId } from './tools';

export type ProfileId = 'development' | 'seo' | 'accessibility' | 'design' | 'mixed';

export interface Profile {
  id: ProfileId;
  favorites: ToolId[];
}

export const profiles: Profile[] = [
  {
    id: 'development',
    favorites: ['httpHeaders', 'performance', 'pageToggles', 'formFiller', 'reflow', 'capture'],
  },
  {
    id: 'seo',
    favorites: ['seo', 'headingMap', 'jsonLd', 'sharePreview', 'brokenLinks', 'siteFiles'],
  },
  {
    id: 'accessibility',
    favorites: ['contrast', 'headingMap', 'imageAlt', 'tabOrder', 'landmarks', 'forms'],
  },
  {
    id: 'design',
    favorites: ['colorPicker', 'ruler', 'fonts', 'contrast', 'capture', 'imageEditor'],
  },
  {
    id: 'mixed',
    favorites: ['seo', 'contrast', 'headingMap', 'performance', 'colorPicker', 'capture'],
  },
];

export interface CustomProfile {
  id: string;
  name: string;
  favorites: ToolId[];
}

export type AnyProfile = Profile | CustomProfile;

export const maxProfileNameLength = 40;

export function isCustomProfile(profile: AnyProfile): profile is CustomProfile {
  return 'name' in profile;
}

// The order does not count: moving a favorite does not leave the profile.
export function hasFavorites(profile: AnyProfile, favorites: ToolId[]): boolean {
  return (
    profile.favorites.length === favorites.length &&
    profile.favorites.every((id) => favorites.includes(id))
  );
}

export function isCustomProfileShape(value: unknown): value is CustomProfile {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { id, name, favorites } = value as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    id !== '' &&
    typeof name === 'string' &&
    name.trim() !== '' &&
    name.length <= maxProfileNameLength &&
    Array.isArray(favorites) &&
    favorites.every((favorite) => typeof favorite === 'string')
  );
}

export function knownProfiles(stored: unknown): CustomProfile[] {
  if (!Array.isArray(stored)) {
    return [];
  }
  return stored
    .filter(isCustomProfileShape)
    .filter(({ id }, index, list) => list.findIndex((profile) => profile.id === id) === index)
    .map(({ id, name, favorites }) => ({ id, name, favorites: knownFavorites(favorites) }))
    .filter((profile) => profile.favorites.length > 0);
}

export function withSavedProfile(list: CustomProfile[], saved: CustomProfile): CustomProfile[] {
  return list.some((profile) => profile.id === saved.id)
    ? list.map((profile) => (profile.id === saved.id ? saved : profile))
    : [...list, saved];
}
