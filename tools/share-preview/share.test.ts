import { describe, expect, it } from 'vitest';
import type { RawShare } from './collect';
import { buildPreview, checkImage, checkTags } from './share';

function page(tags: Record<string, string> = {}, overrides: Partial<RawShare> = {}): RawShare {
  return {
    url: 'https://example.com/guide?ref=1',
    lang: 'fr',
    title: 'Page title',
    description: 'Page description',
    themeColor: '',
    icon: '',
    touchIcon: '',
    tags: Object.entries(tags).map(([key, value]) => ({ key, value })),
    ...overrides,
  };
}

const codes = (raw: RawShare) => checkTags(raw).map((item) => item.code);

describe('buildPreview', () => {
  it('falls back on the page title, description and address', () => {
    const preview = buildPreview(page());
    expect(preview.title).toBe('Page title');
    expect(preview.description).toBe('Page description');
    expect(preview.domain).toBe('example.com');
    expect(preview.image).toBeNull();
    expect(preview.x.card).toBe('summary');
  });

  it('resolves a relative image and lets X override the Open Graph values', () => {
    const preview = buildPreview(
      page({
        'og:title': 'OG title',
        'og:image': '/share.png',
        'og:url': 'https://www.example.org/guide',
        'twitter:card': 'summary_large_image',
        'twitter:title': 'X title',
      }),
    );
    expect(preview.image).toBe('https://example.com/share.png');
    expect(preview.domain).toBe('www.example.org');
    expect(preview.x).toMatchObject({
      card: 'summary_large_image',
      title: 'X title',
      image: 'https://example.com/share.png',
    });
  });
});

describe('checkTags', () => {
  it('reports the missing tags and the fallbacks', () => {
    expect(codes(page())).toEqual([
      'titleFallback',
      'descriptionFallback',
      'imageMissing',
      'urlMissing',
      'typeMissing',
      'siteNameMissing',
      'cardMissing',
    ]);
    expect(codes(page({}, { title: '', description: '' })).slice(0, 2)).toEqual([
      'titleMissing',
      'descriptionMissing',
    ]);
  });

  it('accepts a complete set of tags', () => {
    const findings = checkTags(
      page({
        'og:title': 'T',
        'og:description': 'D',
        'og:image': 'https://example.com/a.png',
        'og:image:alt': 'A',
        'og:url': 'https://example.com/guide',
        'og:type': 'article',
        'og:site_name': 'Example',
        'twitter:card': 'summary_large_image',
      }),
    );
    expect(findings.every((item) => item.status === 'pass')).toBe(true);
  });

  it('flags a relative image and an unknown card', () => {
    expect(codes(page({ 'og:image': 'share.png', 'twitter:card': 'large' }))).toEqual(
      expect.arrayContaining(['imageRelative', 'imageAltMissing', 'cardUnknown']),
    );
  });
});

describe('checkImage', () => {
  const format = (bytes: number) => `${bytes} B`;

  it('accepts the recommended size', () => {
    expect(
      checkImage({ width: 1200, height: 630, bytes: 1000 }, format).map((item) => item.code),
    ).toEqual(['imageSizeOk']);
  });

  it('flags small, square and heavy images', () => {
    expect(
      checkImage({ width: 150, height: 150, bytes: 6 * 1024 * 1024 }, format).map(
        (item) => item.code,
      ),
    ).toEqual(['imageTooSmall', 'imageRatio', 'imageHeavy']);
    expect(
      checkImage({ width: 600, height: 315, bytes: null }, format).map((item) => item.code),
    ).toEqual(['imageSmall']);
  });
});
