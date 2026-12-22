import { describe, expect, it } from 'vitest';
import { analyzeHeaders, analyzeTrace, hostPatterns, urlVariants, type Check } from './analyze';
import type { HeaderList, RawHeaders } from './fetch';
import type { Hop, Trace } from './trace';

const secure: HeaderList = [
  ['content-type', 'text/html; charset=utf-8'],
  ['cache-control', 'max-age=600'],
  ['etag', '"abc"'],
  ['strict-transport-security', 'max-age=31536000; includeSubDomains'],
  ['content-security-policy', "default-src 'self'; frame-ancestors 'none'"],
  ['x-content-type-options', 'nosniff'],
  ['referrer-policy', 'strict-origin-when-cross-origin'],
  ['permissions-policy', 'camera=()'],
  ['cross-origin-opener-policy', 'same-origin'],
  ['server', 'nginx'],
];

function raw(headers: HeaderList, overrides: Partial<RawHeaders> = {}): RawHeaders {
  return {
    url: 'https://example.com/page#top',
    status: 200,
    finalUrl: 'https://example.com/page',
    headers,
    error: null,
    ...overrides,
  };
}

function find(checks: Check[], header: string): Check | undefined {
  return checks.find((check) => check.header === header);
}

function hop(url: string, status: number, location: string | null = null): Hop {
  return { url, status, headers: [], location, internal: false };
}

function trace(url: string, hops: Hop[], complete = true): Trace {
  return { url, hops, complete, error: null };
}

describe('analyzeHeaders', () => {
  it('passes a page with every recommended header', () => {
    const checks = analyzeHeaders(raw(secure));
    expect(checks.filter((check) => check.status !== 'pass')).toEqual([]);
    expect(find(checks, 'frame-ancestors')?.status).toBe('pass');
  });

  it('flags noindex in X-Robots-Tag', () => {
    const checks = analyzeHeaders(raw([...secure, ['x-robots-tag', 'googlebot: noindex']]));
    expect(find(checks, 'X-Robots-Tag')).toMatchObject({
      status: 'fail',
      finding: { code: 'xRobotsTagNoindex' },
    });
  });

  it('reads X-Robots-Tag rule by rule, for the robots of search engines', () => {
    const status = (...values: string[]) =>
      find(
        analyzeHeaders(raw(values.map((value) => ['x-robots-tag', value] as [string, string]))),
        'X-Robots-Tag',
      )?.status;
    expect(status('max-image-preview:none')).toBe('pass');
    expect(status('otherbot: noindex, nofollow')).toBe('pass');
    expect(status('max-snippet: 20, NOINDEX')).toBe('fail');
    expect(status('otherbot: noindex, googlebot: none')).toBe('fail');
    expect(status('otherbot: nofollow', 'nofollow')).toBe('warn');
    expect(status('unavailable_after: 25 Jun 2030 15:00:00 PST, noindex')).toBe('fail');
  });

  it('warns about missing security headers and a version in Server', () => {
    const checks = analyzeHeaders(raw([['server', 'Apache/2.4.1']]));
    const warned = checks.filter((check) => check.status === 'warn').map((check) => check.header);
    expect(warned).toEqual([
      'Content-Type',
      'Cache-Control',
      'ETag / Last-Modified',
      'Strict-Transport-Security',
      'Content-Security-Policy',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Permissions-Policy',
      'Cross-Origin-Opener-Policy',
      'Server / X-Powered-By',
    ]);
  });

  it('reads repeated security headers as the browser does', () => {
    const checks = analyzeHeaders(
      raw([
        ['x-content-type-options', 'nosniff, nosniff'],
        ['x-frame-options', 'SAMEORIGIN, sameorigin'],
      ]),
    );
    expect(find(checks, 'X-Content-Type-Options')?.status).toBe('pass');
    expect(find(checks, 'X-Frame-Options')?.status).toBe('pass');
    const mixed = analyzeHeaders(raw([['x-frame-options', 'DENY, SAMEORIGIN']]));
    expect(find(mixed, 'X-Frame-Options')?.status).toBe('warn');
  });

  it('warns about a short HSTS and an unsafe script policy', () => {
    const checks = analyzeHeaders(
      raw([
        ['strict-transport-security', 'max-age=3600'],
        ['content-security-policy', "script-src 'self' 'unsafe-inline'"],
      ]),
    );
    expect(find(checks, 'Strict-Transport-Security')?.finding.code).toBe('hstsShort');
    expect(find(checks, 'Content-Security-Policy')?.finding.code).toBe('cspUnsafe');
  });

  it('accepts unsafe-inline next to a nonce', () => {
    const checks = analyzeHeaders(
      raw([['content-security-policy', "script-src 'nonce-r4nd0m' 'unsafe-inline'"]]),
    );
    expect(find(checks, 'Content-Security-Policy')?.status).toBe('pass');
  });

  it('fails a page served over HTTP and reports a redirect without cookies', () => {
    const checks = analyzeHeaders(
      raw(secure, { url: 'http://example.com/', finalUrl: 'http://example.com/login' }),
    );
    expect(find(checks, 'HTTPS')?.status).toBe('fail');
    expect(find(checks, 'Strict-Transport-Security')).toBeUndefined();
    expect(find(checks, 'Location')?.finding.code).toBe('redirectedTo');
  });

  it('reports a failed request alone', () => {
    const checks = analyzeHeaders(raw([], { status: null, error: 'TypeError: Failed to fetch' }));
    expect(checks).toHaveLength(1);
    expect(checks[0]?.finding.code).toBe('fetchFailed');
  });
});

describe('urlVariants', () => {
  it('tries http, https, with and without www, without the query', () => {
    expect(urlVariants('https://www.example.com/a?token=1#c')).toEqual([
      'https://www.example.com/a',
      'http://www.example.com/a',
      'https://example.com/a',
      'http://example.com/a',
    ]);
  });

  it('adds www only to a bare domain', () => {
    expect(urlVariants('https://blog.example.com/')).toEqual([
      'https://blog.example.com/',
      'http://blog.example.com/',
    ]);
    expect(urlVariants('https://example.com/')).toContain('https://www.example.com/');
  });

  it('keeps a local address with a port alone', () => {
    expect(urlVariants('http://localhost:3000/')).toEqual(['http://localhost:3000/']);
  });

  it('asks access to each host for both schemes', () => {
    expect(hostPatterns(urlVariants('https://www.example.com/'))).toEqual([
      '*://www.example.com/*',
      '*://example.com/*',
    ]);
  });
});

describe('analyzeTrace', () => {
  const page = trace('https://www.example.com/', [hop('https://www.example.com/', 200)]);

  it('passes a page that answers without a redirect', () => {
    expect(analyzeTrace(page, null).finding.code).toBe('noRedirect');
  });

  it('passes a variant with one permanent redirect', () => {
    const variant = trace('http://example.com/', [
      hop('http://example.com/', 301, 'https://www.example.com/'),
      hop('https://www.example.com/', 200),
    ]);
    expect(analyzeTrace(variant, page)).toEqual({
      status: 'pass',
      finding: { arity: 0, code: 'variantOk', values: [] },
    });
  });

  it('ignores the HTTPS upgrade made by the browser', () => {
    const upgrade = { ...hop('http://www.example.com/', 307), internal: true };
    const variant = trace('http://www.example.com/', [
      upgrade,
      hop('https://www.example.com/', 200),
    ]);
    expect(analyzeTrace(variant, page).status).toBe('pass');
  });

  it('warns about temporary redirects and chains', () => {
    const temporary = trace('http://example.com/', [
      hop('http://example.com/', 302),
      hop('https://www.example.com/', 200),
    ]);
    const chain = trace('http://example.com/', [
      hop('http://example.com/', 301),
      hop('https://example.com/', 301),
      hop('https://www.example.com/', 200),
    ]);
    expect(analyzeTrace(temporary, page).finding.code).toBe('variantTemporary');
    expect(analyzeTrace(chain, page).finding).toMatchObject({
      code: 'variantChain',
      values: ['2'],
    });
  });

  it('fails a variant that serves the page without redirecting', () => {
    const duplicate = trace('https://example.com/', [hop('https://example.com/', 200)]);
    expect(analyzeTrace(duplicate, page)).toMatchObject({
      status: 'fail',
      finding: { code: 'variantDuplicate' },
    });
  });

  it('fails a redirect loop', () => {
    const loop = trace(
      'https://example.com/',
      [
        hop('https://example.com/', 301, 'https://example.com/a'),
        hop('https://example.com/a', 301, 'https://example.com/'),
      ],
      false,
    );
    expect(analyzeTrace(loop, page).finding.code).toBe('redirectLoop');
  });

  it('reports a chain that leaves for another site', () => {
    const leaving = trace(
      'https://example.com/',
      [hop('https://example.com/', 301, 'https://login.other.net/')],
      false,
    );
    expect(analyzeTrace(leaving, page).finding).toMatchObject({
      code: 'variantLeaves',
      values: ['https://login.other.net/'],
    });
  });
});
