import { describe, expect, it } from 'vitest';
import { analyzeImages } from './analyze';
import type { RawImage } from './collect';

function image(overrides: Partial<RawImage> = {}): RawImage {
  return {
    domIndex: 0,
    kind: 'img',
    src: 'https://example.com/media/photo-1.jpg',
    loaded: true,
    alt: null,
    label: '',
    title: '',
    ignored: false,
    rendered: true,
    inControl: false,
    controlText: '',
    ...overrides,
  };
}

const issue = (overrides: Partial<RawImage>) => analyzeImages([image(overrides)])[0]?.issue;

describe('analyzeImages', () => {
  it('flags a missing alt, and a title used instead', () => {
    expect(issue({})).toBe('missing');
    expect(issue({ title: 'A cat' })).toBe('titleOnly');
  });

  it('accepts an empty alt as decorative, except as the only content of a link', () => {
    expect(issue({ alt: '' })).toBe('decorative');
    expect(issue({ alt: '', inControl: true, controlText: '' })).toBe('emptyInControl');
    expect(issue({ alt: '', inControl: true, controlText: 'Home' })).toBe('decorative');
    expect(issue({ kind: 'input', alt: '' })).toBe('emptyInControl');
  });

  it('flags file names, generic words and long texts', () => {
    expect(issue({ alt: 'photo-1.jpg' })).toBe('fileName');
    expect(issue({ alt: 'Image' })).toBe('generic');
    expect(issue({ alt: 'a'.repeat(151) })).toBe('tooLong');
    expect(issue({ alt: 'A cat sleeping on a laptop' })).toBe('ok');
    expect(issue({ src: 'https://example.com/promo%zz.jpg', alt: 'promo%zz.jpg' })).toBe(
      'fileName',
    );
  });

  it('checks SVG and role="img" by their accessible name', () => {
    expect(issue({ kind: 'svg', src: '' })).toBe('unnamed');
    expect(issue({ kind: 'svg', src: '', label: 'Search' })).toBe('ok');
    expect(issue({ kind: 'svg', src: '', inControl: true, controlText: 'Search' })).toBe(
      'decorative',
    );
    expect(issue({ kind: 'svg', src: '', inControl: true, controlText: '' })).toBe(
      'emptyInControl',
    );
  });

  it('ignores images hidden from assistive technologies', () => {
    expect(issue({ ignored: true })).toBe('ignored');
  });
});
