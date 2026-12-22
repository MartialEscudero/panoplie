import { describe, expect, it } from 'vitest';
import { checkStatus, groupLinks, originPatterns, uniqueUrls } from './analyze';
import type { RawLink } from './collect';

const link = (overrides: Partial<RawLink>): RawLink => ({
  domIndex: 0,
  url: 'https://example.com/a',
  text: 'A',
  scope: 'internal',
  targetFound: true,
  rendered: true,
  ...overrides,
});

describe('checkStatus', () => {
  const check = (code: number | null, finalUrl = 'https://example.com/a') => ({
    url: 'https://example.com/a',
    code,
    finalUrl,
    error: code === null ? 'TypeError: Failed to fetch' : null,
  });

  it('classifies HTTP answers', () => {
    expect(checkStatus(check(200))).toBe('ok');
    expect(checkStatus(check(200, 'https://example.com/b'))).toBe('redirect');
    expect(checkStatus(check(404))).toBe('broken');
    expect(checkStatus(check(500))).toBe('broken');
    expect(checkStatus(check(403))).toBe('restricted');
    expect(checkStatus(check(null))).toBe('error');
    expect(checkStatus({ ...check(null), error: null, finalUrl: null })).toBe('redirect');
  });
});

describe('groupLinks', () => {
  it('groups links by URL and puts problems first', () => {
    const groups = groupLinks(
      [
        link({ domIndex: 0 }),
        link({ domIndex: 1, url: 'https://example.com/missing' }),
        link({ domIndex: 2 }),
        link({ domIndex: 3, url: '#nowhere', scope: 'fragment', targetFound: false }),
        link({ domIndex: 4, url: 'mailto:a@example.com', scope: 'other' }),
        link({ domIndex: 5, url: 'https://other.org/', scope: 'external' }),
        link({ domIndex: 6, url: 'https://news.example/unsubscribe?id=4', scope: 'external' }),
      ],
      new Map([
        [
          'https://example.com/a',
          {
            url: 'https://example.com/a',
            code: 200,
            finalUrl: 'https://example.com/a',
            error: null,
          },
        ],
        [
          'https://example.com/missing',
          {
            url: 'https://example.com/missing',
            code: 404,
            finalUrl: 'https://example.com/missing',
            error: null,
          },
        ],
      ]),
    );
    expect(groups.map((group) => [group.status, group.items.length])).toEqual([
      ['broken', 1],
      ['missingTarget', 1],
      ['skipped', 1],
      ['ok', 2],
      ['unchecked', 1],
      ['other', 1],
    ]);
  });
});

describe('uniqueUrls and originPatterns', () => {
  it('lists each URL once and builds host patterns without ports', () => {
    const links = [
      link({ scope: 'external', url: 'https://a.org/x' }),
      link({ scope: 'external', url: 'https://a.org/x' }),
      link({ scope: 'external', url: 'http://localhost:8080/y' }),
    ];
    expect(uniqueUrls(links, 'external')).toEqual(['https://a.org/x', 'http://localhost:8080/y']);
    expect(
      uniqueUrls([link({ scope: 'external', url: 'https://a.org/login?token=abc' })], 'external'),
    ).toEqual([]);
    expect(originPatterns(uniqueUrls(links, 'external'))).toEqual([
      'https://a.org/*',
      'http://localhost/*',
    ]);
  });
});
