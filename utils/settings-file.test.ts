import { describe, expect, it } from 'vitest';
import { parseSettings, serializeSettings, type Settings } from './settings-file';
import exportV1 from './settings-exports/v1.json?raw';

const settings: Settings = {
  displayMode: 'sidepanel',
  theme: 'dark',
  palette: 'ardoise',
  language: 'fr',
  mapProvider: 'googleMaps',
  favorites: ['seo', 'tabOrder'],
  profiles: [{ id: 'a', name: 'Audit', favorites: ['seo', 'jsonLd'] }],
  supportCardHidden: true,
  highlightColor: '#2563eb',
  tabOrderDisplay: { dots: true, path: false, boxes: true },
  grid: { columns: 8, gutter: 16, margin: 0, maxWidth: 0 },
  captureExport: { format: 'webp', quality: 70 },
};

describe('settings file', () => {
  it('reads back what it writes', () => {
    expect(parseSettings(serializeSettings(settings))).toEqual(settings);
  });

  // The export of a fresh install, kept as it was saved: a new file format adds a file and never edits this one.
  it('still imports a full export of version 1', () => {
    expect(parseSettings(exportV1)).toEqual({
      displayMode: 'sidepanel',
      theme: 'light',
      palette: 'atelier',
      language: 'system',
      mapProvider: 'openStreetMap',
      favorites: [],
      profiles: [],
      supportCardHidden: false,
      highlightColor: '#dc2626',
      tabOrderDisplay: { dots: true, path: true, boxes: true },
      grid: { columns: 12, gutter: 24, margin: 24, maxWidth: 1200 },
      captureExport: { format: 'png', quality: 85 },
    });
  });

  it('keeps missing settings out of the result', () => {
    const text = JSON.stringify({ app: 'panoplie', version: 1, settings: { theme: 'light' } });
    expect(parseSettings(text)).toEqual({ theme: 'light' });
  });

  it('imports a backup that names a tool removed since', () => {
    const text = JSON.stringify({
      app: 'panoplie',
      version: 1,
      settings: { theme: 'dark', favorites: ['removedTool', 'seo'] },
    });
    expect(parseSettings(text)).toEqual({ theme: 'dark', favorites: ['seo'] });
  });

  it('rejects other files and invalid values', () => {
    expect(() => parseSettings('not json')).toThrow();
    expect(() => parseSettings(JSON.stringify({ app: 'other', version: 1, settings: {} }))).toThrow(
      'not a Panoplie settings export',
    );
    expect(() =>
      parseSettings(JSON.stringify({ app: 'panoplie', version: 2, settings: {} })),
    ).toThrow('Version 2');
    expect(() =>
      parseSettings(
        JSON.stringify({
          app: 'panoplie',
          version: 1,
          settings: { profiles: [{ id: 'a', name: '', favorites: ['seo'] }] },
        }),
      ),
    ).toThrow('"profiles"');
    expect(() =>
      parseSettings(
        JSON.stringify({
          app: 'panoplie',
          version: 1,
          settings: { favorites: ['seo', 3] },
        }),
      ),
    ).toThrow('"favorites"');
    expect(() =>
      parseSettings(
        JSON.stringify({
          app: 'panoplie',
          version: 1,
          settings: { tabOrderDisplay: { dots: 'yes', path: true, boxes: true } },
        }),
      ),
    ).toThrow('"tabOrderDisplay"');
    expect(() =>
      parseSettings(
        JSON.stringify({ app: 'panoplie', version: 1, settings: { highlightColor: 'red' } }),
      ),
    ).toThrow('"highlightColor"');
    for (const invalid of [
      { grid: { columns: 0, gutter: 24, margin: 24, maxWidth: 1200 } },
      { grid: { columns: '12', gutter: 24, margin: 24, maxWidth: 1200 } },
      { captureExport: { format: 'gif', quality: 85 } },
      { captureExport: { format: 'png', quality: 101 } },
    ]) {
      expect(() =>
        parseSettings(JSON.stringify({ app: 'panoplie', version: 1, settings: invalid })),
      ).toThrow(`"${Object.keys(invalid)[0]}"`);
    }
  });
});
