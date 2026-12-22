import { describe, expect, it } from 'vitest';
import { analyzeSeo, type CheckId } from './analyze';
import type { RawSeo } from './collect';

const tenPixelsPerCharacter = (text: string): number => text.length * 10;

function page(overrides: Partial<RawSeo> = {}): RawSeo {
  return {
    url: 'https://example.com/guide',
    titles: ['A title that is long enough to pass'],
    descriptions: ['d'.repeat(60)],
    canonicals: ['https://example.com/guide'],
    robots: [],
    lang: 'fr',
    hreflangs: [],
    content: {
      words: 0,
      headings: [0, 0, 0, 0, 0, 0],
      images: 0,
      internalLinks: 0,
      externalLinks: 0,
      nofollowLinks: 0,
    },
    ...overrides,
  };
}

function findCheck(raw: RawSeo, id: CheckId) {
  const result = analyzeSeo(raw, tenPixelsPerCharacter).find((check) => check.id === id);
  if (!result) {
    throw new Error(`Missing check ${id}`);
  }
  return result;
}

describe('analyzeSeo', () => {
  it('passes a well-formed page', () => {
    const checks = analyzeSeo(page(), tenPixelsPerCharacter);
    expect(checks.map((check) => check.status)).toEqual([
      'pass',
      'pass',
      'pass',
      'pass',
      'pass',
      'pass',
    ]);
  });

  it('fails a page without a title', () => {
    expect(findCheck(page({ titles: [] }), 'title').status).toBe('fail');
    expect(findCheck(page({ titles: [''] }), 'title').findings[0]?.code).toBe('titleMissing');
  });

  it('measures the title width in pixels', () => {
    const title = findCheck(page({ titles: ['t'.repeat(59)] }), 'title');
    expect(title.findings).toEqual([
      { arity: 2, code: 'titleTooLong', status: 'warn', values: ['590', '580'] },
    ]);
    expect(findCheck(page({ titles: ['short'] }), 'title').findings[0]?.code).toBe('titleTooShort');
  });

  it('warns about several title tags', () => {
    const title = findCheck(page({ titles: ['First title of the page', 'Second'] }), 'title');
    expect(title.findings.map((item) => item.code)).toContain('titleMultiple');
  });

  it('warns about a missing or too long description', () => {
    expect(findCheck(page({ descriptions: [] }), 'description').status).toBe('warn');
    expect(
      findCheck(page({ descriptions: ['d'.repeat(93)] }), 'description').findings[0]?.code,
    ).toBe('descriptionTooLong');
  });

  it('compares the canonical URL with the page, ignoring the hash', () => {
    expect(findCheck(page({ url: 'https://example.com/guide#top' }), 'canonical').status).toBe(
      'pass',
    );
    expect(
      findCheck(page({ canonicals: ['https://example.com/other'] }), 'canonical').findings[0]?.code,
    ).toBe('canonicalOtherPage');
    expect(
      findCheck(page({ canonicals: ['https://a.com', 'https://b.com'] }), 'canonical').status,
    ).toBe('fail');
  });

  it('reads robots directives', () => {
    expect(findCheck(page({ robots: ['noindex, follow'] }), 'robots').findings[0]?.code).toBe(
      'robotsNoindex',
    );
    expect(
      findCheck(page({ robots: ['none'] }), 'robots').findings.map((item) => item.code),
    ).toEqual(['robotsNoindex', 'robotsNofollow']);
    expect(findCheck(page({ robots: ['index, follow'] }), 'robots').status).toBe('pass');
    expect(findCheck(page({ robots: ['', ' '] }), 'robots').findings[0]?.code).toBe(
      'robotsDefault',
    );
  });

  it('fails a page without a lang attribute', () => {
    expect(findCheck(page({ lang: '' }), 'lang').status).toBe('fail');
  });

  it('checks hreflang links', () => {
    const complete = page({
      hreflangs: [
        { lang: 'fr', href: 'https://example.com/guide' },
        { lang: 'en', href: 'https://example.com/en/guide' },
        { lang: 'x-default', href: 'https://example.com/guide' },
      ],
    });
    expect(findCheck(complete, 'hreflang').status).toBe('pass');

    const incomplete = page({
      hreflangs: [
        { lang: 'en', href: 'https://example.com/en/guide' },
        { lang: 'en', href: 'https://example.com/en/other' },
      ],
    });
    expect(findCheck(incomplete, 'hreflang').findings.map((item) => item.code)).toEqual([
      'hreflangNoDefault',
      'hreflangDuplicate',
      'hreflangNoSelf',
    ]);
  });
});
