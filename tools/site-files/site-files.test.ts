import { describe, expect, it } from 'vitest';
import { isAllowed, parseRobots } from './robots';
import { listsPage, onOrigin } from './sitemap';

const base = 'https://example.com/robots.txt';

describe('parseRobots', () => {
  it('reads groups, rules, sitemaps and unknown lines', () => {
    const robots = parseRobots(
      [
        'User-agent: Googlebot',
        'User-agent: Bingbot',
        'Disallow: /private # comment',
        '',
        'User-agent: *',
        'Allow: /',
        'Disallow:',
        'Sitemap: /sitemap.xml',
        'Nonsense',
      ].join('\n'),
      base,
    );
    expect(robots.groups).toEqual([
      { agents: ['googlebot', 'bingbot'], rules: [{ allow: false, path: '/private', line: 3 }] },
      { agents: ['*'], rules: [{ allow: true, path: '/', line: 6 }] },
    ]);
    expect(robots.sitemaps).toEqual(['https://example.com/sitemap.xml']);
    expect(robots.unknownLines).toEqual([9]);
  });
});

describe('isAllowed', () => {
  const robots = parseRobots(
    [
      'User-agent: *',
      'Disallow: /shop',
      'Allow: /shop/public',
      'Disallow: /*.pdf$',
      '',
      'User-agent: Googlebot',
      'Disallow: /',
    ].join('\n'),
    base,
  );

  it('picks the longest matching rule', () => {
    expect(isAllowed(robots, 'Mozilla', 'https://example.com/shop/cart').allowed).toBe(false);
    expect(isAllowed(robots, 'Mozilla', 'https://example.com/shop/public/a').allowed).toBe(true);
    expect(isAllowed(robots, 'Mozilla', 'https://example.com/about').allowed).toBe(true);
  });

  it('handles wildcards and the end anchor', () => {
    expect(isAllowed(robots, 'Mozilla', 'https://example.com/doc/a.pdf').allowed).toBe(false);
    expect(isAllowed(robots, 'Mozilla', 'https://example.com/doc/a.pdf?x=1').allowed).toBe(true);
  });

  it('uses the group of the named robot first', () => {
    expect(isAllowed(robots, 'Googlebot', 'https://example.com/about').allowed).toBe(false);
  });

  it('allows everything without rules', () => {
    expect(isAllowed(parseRobots('', base), '*', 'https://example.com/').allowed).toBe(true);
  });
});

describe('isAllowed with wildcards', () => {
  const allowed = (rule: string, path: string) =>
    isAllowed(parseRobots(`User-agent: *\nDisallow: ${rule}`, base), '*', new URL(path, base).href)
      .allowed;

  it('matches the parts of a rule in order', () => {
    expect(allowed('/a*b*c', '/a-b-c-d')).toBe(false);
    expect(allowed('/a*b*c', '/a-c-b')).toBe(true);
    expect(allowed('*/print', '/en/print')).toBe(false);
    expect(allowed('/a.c', '/abc')).toBe(true);
  });

  it('anchors the end of the address', () => {
    expect(allowed('/about$', '/about')).toBe(false);
    expect(allowed('/about$', '/about/us')).toBe(true);
    expect(allowed('/a*$', '/a/b')).toBe(false);
    expect(allowed('/a*a$', '/a')).toBe(true);
    expect(allowed('/*.php$', '/x.php/y.php')).toBe(false);
  });

  it('stays fast on a rule made to slow it down', () => {
    const start = performance.now();
    expect(allowed(`/${'*a'.repeat(50)}*b`, `/${'a'.repeat(5000)}`)).toBe(true);
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe('isAllowed with RFC 9309 details', () => {
  it('matches a user agent by its product token', () => {
    const robots = parseRobots('User-agent: Googlebot/2.1\nDisallow: /', base);
    expect(isAllowed(robots, 'googlebot', 'https://example.com/page').allowed).toBe(false);
  });

  it('compares a rule with accents to the encoded path', () => {
    const robots = parseRobots('User-agent: *\nDisallow: /café', base);
    expect(isAllowed(robots, 'googlebot', 'https://example.com/café/menu').allowed).toBe(false);
  });
});

describe('onOrigin', () => {
  it('finds the sitemap of a test copy, and never leaves the site', () => {
    const origin = 'http://localhost:4321';
    expect(onOrigin('https://example.com/a/sitemap.xml?p=1', origin)).toBe(
      'http://localhost:4321/a/sitemap.xml?p=1',
    );
    expect(new URL(onOrigin('https://example.com//other.com/x.xml', origin)).origin).toBe(origin);
  });

  it('finds the page of a test copy in the sitemap of the real site', () => {
    const sitemap = { kind: 'urlset' as const, urls: ['https://example.com/fr/'] };
    const page = 'http://localhost:4321/fr/#top';
    expect(listsPage(sitemap, page)).toBe(false);
    expect(listsPage(sitemap, onOrigin(page, 'https://example.com/sitemap.xml'))).toBe(true);
  });
});
