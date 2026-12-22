import { describe, expect, it } from 'vitest';
import { clippedLimit, newlyClipped } from './collect';

describe('newlyClipped', () => {
  it('keeps only the text cut by the new spacing', () => {
    expect(
      newlyClipped(
        [{ domIndex: 1, description: '<span> Already cut' }],
        [
          { domIndex: 1, description: '<span> Already cut' },
          { domIndex: 4, description: '<button> Now cut' },
        ],
      ),
    ).toEqual([{ domIndex: 4, description: '<button> Now cut' }]);
  });

  it('limits the new cuts, not the ones that were there before', () => {
    const items = (first: number, count: number) =>
      Array.from({ length: count }, (_, index) => ({
        domIndex: first + index,
        description: '<p> Text',
      }));
    expect(newlyClipped(items(0, 300), items(0, 301))).toEqual(items(300, 1));
    expect(newlyClipped([], items(0, 300))).toHaveLength(clippedLimit);
  });
});
