import { storage } from 'wxt/utils/storage';
import type { MapProvider } from './map-providers';
import type { Palette } from './palettes';

export type Theme = 'system' | 'light' | 'dark';

export const favorites = storage.defineItem<unknown>('sync:favorites', {
  fallback: [],
});

export const customProfiles = storage.defineItem<unknown>('sync:profiles', {
  fallback: [],
});

export const theme = storage.defineItem<Theme>('sync:theme', {
  fallback: 'light',
});

export const palette = storage.defineItem<Palette>('sync:palette', {
  fallback: 'atelier',
});

export const mapProvider = storage.defineItem<MapProvider>('sync:mapProvider', {
  fallback: 'openStreetMap',
});

export const highlightPresets = [
  { id: 'red', value: '#dc2626' },
  { id: 'wood', value: '#b7793f' },
  { id: 'green', value: '#16a34a' },
  { id: 'blue', value: '#2563eb' },
  { id: 'magenta', value: '#c026d3' },
  { id: 'black', value: '#111111' },
  { id: 'white', value: '#ffffff' },
] as const;

export const defaultHighlightColor = highlightPresets[0].value;

// One color for everything Panoplie outlines, underlines or highlights in the inspected page.
export const highlightColor = storage.defineItem<string>('sync:highlightColor', {
  fallback: defaultHighlightColor,
});

export const supportCardHidden = storage.defineItem<boolean>('sync:supportCardHidden', {
  fallback: false,
});

export const welcomeDone = storage.defineItem<boolean>('sync:welcomeDone', {
  fallback: false,
});

// Kept until the end of the setup: a new language or the prompt of a permission can close it before.
export const setupPending = storage.defineItem<boolean>('local:setupPending', {
  fallback: false,
});

export function applyTheme(value: Theme): void {
  if (value === 'system') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = value;
  }
}

export function applyPalette(value: Palette): void {
  document.documentElement.dataset.palette = value;
}
