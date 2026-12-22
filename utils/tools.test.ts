import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';
import {
  findTool,
  knownFavorites,
  matchesQuery,
  moveFavorite,
  toggleFavorite,
  tools,
} from './tools';

describe('toggleFavorite', () => {
  it('adds a tool at the end of the favorites', () => {
    expect(toggleFavorite(['seo'], 'headingMap')).toEqual(['seo', 'headingMap']);
  });

  it('removes a tool that is already a favorite', () => {
    expect(toggleFavorite(['seo', 'headingMap'], 'seo')).toEqual(['headingMap']);
  });
});

describe('moveFavorite', () => {
  it('moves a favorite in both directions', () => {
    expect(moveFavorite(['seo', 'headingMap', 'tabOrder'], 'seo', 2)).toEqual([
      'headingMap',
      'tabOrder',
      'seo',
    ]);
    expect(moveFavorite(['seo', 'headingMap', 'tabOrder'], 'tabOrder', 0)).toEqual([
      'tabOrder',
      'seo',
      'headingMap',
    ]);
  });
});

describe('knownFavorites', () => {
  it('keeps known tools in their stored order', () => {
    expect(knownFavorites(['tabOrder', 'seo'])).toEqual(['tabOrder', 'seo']);
  });

  it('drops unknown tools and duplicates', () => {
    expect(knownFavorites(['seo', 'removedTool', 42, 'seo'])).toEqual(['seo']);
  });

  it('returns no favorite when the stored value is not a list', () => {
    expect(knownFavorites('seo')).toEqual([]);
    expect(knownFavorites(null)).toEqual([]);
  });
});

describe('matchesQuery', () => {
  it('matches every text when the query is empty', () => {
    expect(matchesQuery(['Carte des titres'], '  ')).toBe(true);
  });

  it('ignores case and accents', () => {
    expect(matchesQuery(['Hiérarchie h1 à h6'], 'HIERARCHIE')).toBe(true);
    expect(matchesQuery(['Désactiver le CSS'], 'desactiver')).toBe(true);
  });

  it('rejects texts that do not contain the query', () => {
    expect(matchesQuery(['Pipette de couleur'], 'titres')).toBe(false);
  });
});

describe('tools', () => {
  it('have unique identifiers', () => {
    const ids = tools.map((tool) => tool.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('all have a translated name, short name and description', () => {
    for (const tool of tools) {
      expect(en.tools[tool.id]).toEqual({
        name: expect.any(String),
        short: expect.any(String),
        description: expect.any(String),
      });
    }
  });

  it('throws on an unknown tool', () => {
    expect(() => findTool('missing' as never)).toThrow('unknown tool');
  });
});
