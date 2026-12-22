import { withoutHash } from '../../utils/url';
import type { HeaderList, RawHeaders } from './fetch';
import type { Trace } from './trace';

export type Status = 'pass' | 'warn' | 'fail';

export type GroupId = 'status' | 'seo' | 'cache' | 'security';

export const groupIds: GroupId[] = ['status', 'seo', 'cache', 'security'];

type CodeWithoutValue =
  | 'xRobotsTagNone'
  | 'contentTypeMissing'
  | 'cacheMissing'
  | 'validatorsMissing'
  | 'httpPage'
  | 'hstsMissing'
  | 'cspMissing'
  | 'cspReportOnly'
  | 'cspNoScript'
  | 'nosniffMissing'
  | 'nosniffOk'
  | 'framingMissing'
  | 'referrerDefault'
  | 'permissionsPolicyMissing'
  | 'coopMissing'
  | 'disclosureNone'
  | 'noRedirect'
  | 'redirectLoop'
  | 'variantOk';

type CodeWithOneValue =
  | 'statusOk'
  | 'statusError'
  | 'redirectedTo'
  | 'fetchFailed'
  | 'xRobotsTagNoindex'
  | 'xRobotsTagNofollow'
  | 'headerValue'
  | 'expires'
  | 'hstsShort'
  | 'cspUnsafe'
  | 'referrerUnsafe'
  | 'disclosure'
  | 'pageRedirects'
  | 'traceFailed'
  | 'variantUnreachable'
  | 'variantLeaves'
  | 'variantDuplicate'
  | 'variantOther'
  | 'variantTemporary'
  | 'variantChain';

export type Finding =
  | { arity: 0; code: CodeWithoutValue; values: [] }
  | { arity: 1; code: CodeWithOneValue; values: [string] };

export interface Check {
  group: GroupId;
  header: string;
  status: Status;
  finding: Finding;
}

const halfYear = 15552000;

function none(code: CodeWithoutValue): Finding {
  return { arity: 0, code, values: [] };
}

function one(code: CodeWithOneValue, value: string): Finding {
  return { arity: 1, code, values: [value] };
}

export function headerValue(headers: HeaderList, name: string): string | null {
  const values = headers.filter(([key]) => key === name).map(([, value]) => value);
  return values.length > 0 ? values.join(', ') : null;
}

function directives(policy: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of policy.split(/[;,]/)) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name && !map.has(name.toLowerCase())) {
      map.set(name.toLowerCase(), values.join(' '));
    }
  }
  return map;
}

function statusChecks(raw: RawHeaders): Check[] {
  const checks: Check[] = [];
  const code = String(raw.status);
  const ok = raw.status !== null && raw.status >= 200 && raw.status < 300;
  checks.push({
    group: 'status',
    header: 'HTTP',
    status: ok ? 'pass' : 'fail',
    finding: one(ok ? 'statusOk' : 'statusError', code),
  });
  if (withoutHash(raw.url) !== raw.finalUrl) {
    checks.push({
      group: 'status',
      header: 'Location',
      status: 'warn',
      finding: one('redirectedTo', raw.finalUrl),
    });
  }
  return checks;
}

const searchRobots = ['googlebot', 'bingbot'];
const valuedRobotsRules = [
  'max-snippet',
  'max-image-preview',
  'max-video-preview',
  'unavailable_after',
];

// A robot name before a colon limits the rules that follow it to this robot, up to the next name.
function robotsRules(headers: HeaderList): Set<string> {
  const rules = new Set<string>();
  for (const [name, value] of headers) {
    if (name !== 'x-robots-tag') {
      continue;
    }
    let concerned = true;
    for (const part of value.toLowerCase().split(',')) {
      const [, prefix, rest] = /^\s*([\w-]+)\s*:(.*)$/.exec(part) ?? [];
      if (prefix === undefined || rest === undefined) {
        if (concerned) {
          rules.add(part.trim());
        }
      } else if (!valuedRobotsRules.includes(prefix)) {
        concerned = searchRobots.includes(prefix);
        if (concerned) {
          rules.add(rest.trim());
        }
      }
    }
  }
  return rules;
}

function seoChecks(headers: HeaderList): Check[] {
  const checks: Check[] = [];
  const robots = headerValue(headers, 'x-robots-tag');
  const rules = robotsRules(headers);
  checks.push({
    group: 'seo',
    header: 'X-Robots-Tag',
    ...(robots === null
      ? { status: 'pass', finding: none('xRobotsTagNone') }
      : rules.has('noindex') || rules.has('none')
        ? { status: 'fail', finding: one('xRobotsTagNoindex', robots) }
        : rules.has('nofollow')
          ? { status: 'warn', finding: one('xRobotsTagNofollow', robots) }
          : { status: 'pass', finding: one('headerValue', robots) }),
  });
  const link = headerValue(headers, 'link');
  if (link !== null) {
    checks.push({
      group: 'seo',
      header: 'Link',
      status: 'pass',
      finding: one('headerValue', link),
    });
  }
  const type = headerValue(headers, 'content-type');
  checks.push({
    group: 'seo',
    header: 'Content-Type',
    ...(type === null
      ? { status: 'warn', finding: none('contentTypeMissing') }
      : { status: 'pass', finding: one('headerValue', type) }),
  });
  const language = headerValue(headers, 'content-language');
  if (language !== null) {
    checks.push({
      group: 'seo',
      header: 'Content-Language',
      status: 'pass',
      finding: one('headerValue', language),
    });
  }
  return checks;
}

function cacheChecks(headers: HeaderList): Check[] {
  const control = headerValue(headers, 'cache-control');
  const expires = headerValue(headers, 'expires');
  const checks: Check[] = [
    control !== null
      ? {
          group: 'cache',
          header: 'Cache-Control',
          status: 'pass',
          finding: one('headerValue', control),
        }
      : expires !== null
        ? { group: 'cache', header: 'Expires', status: 'pass', finding: one('expires', expires) }
        : {
            group: 'cache',
            header: 'Cache-Control',
            status: 'warn',
            finding: none('cacheMissing'),
          },
  ];
  const etag = headerValue(headers, 'etag');
  const modified = headerValue(headers, 'last-modified');
  if (etag !== null || modified !== null) {
    checks.push({
      group: 'cache',
      header: etag !== null ? 'ETag' : 'Last-Modified',
      status: 'pass',
      finding: one('headerValue', etag ?? modified ?? ''),
    });
  } else if (!/no-store/i.test(control ?? '')) {
    checks.push({
      group: 'cache',
      header: 'ETag / Last-Modified',
      status: 'warn',
      finding: none('validatorsMissing'),
    });
  }
  return checks;
}

function securityChecks(url: string, headers: HeaderList): Check[] {
  const checks: Check[] = [];
  const check = (header: string, status: Status, finding: Finding) =>
    checks.push({ group: 'security', header, status, finding });

  if (url.startsWith('http:')) {
    check('HTTPS', 'fail', none('httpPage'));
  } else {
    const hsts = headerValue(headers, 'strict-transport-security');
    const maxAge = Number(/max-age\s*=\s*"?(\d+)/i.exec(hsts ?? '')?.[1] ?? 0);
    if (hsts === null) {
      check('Strict-Transport-Security', 'warn', none('hstsMissing'));
    } else if (maxAge < halfYear) {
      check('Strict-Transport-Security', 'warn', one('hstsShort', hsts));
    } else {
      check('Strict-Transport-Security', 'pass', one('headerValue', hsts));
    }
  }

  const csp = headerValue(headers, 'content-security-policy');
  const rules = directives(csp ?? '');
  const scripts = rules.get('script-src') ?? rules.get('default-src');
  if (csp === null) {
    check(
      'Content-Security-Policy',
      'warn',
      none(
        headerValue(headers, 'content-security-policy-report-only') === null
          ? 'cspMissing'
          : 'cspReportOnly',
      ),
    );
  } else if (scripts === undefined) {
    check('Content-Security-Policy', 'warn', none('cspNoScript'));
  } else if (
    scripts.includes("'unsafe-eval'") ||
    (scripts.includes("'unsafe-inline'") &&
      !/'(nonce-|sha(256|384|512)-|strict-dynamic)/.test(scripts))
  ) {
    check('Content-Security-Policy', 'warn', one('cspUnsafe', scripts));
  } else {
    check('Content-Security-Policy', 'pass', one('headerValue', csp));
  }

  // A header sent twice arrives joined by commas: the browser reads the first nosniff value.
  const sniff = headerValue(headers, 'x-content-type-options')?.split(',')[0]?.trim().toLowerCase();
  check(
    'X-Content-Type-Options',
    sniff === 'nosniff' ? 'pass' : 'warn',
    none(sniff === 'nosniff' ? 'nosniffOk' : 'nosniffMissing'),
  );

  const ancestors = rules.get('frame-ancestors');
  const frameOptions = headerValue(headers, 'x-frame-options');
  // HTML accepts repeated values as long as they all agree.
  const frameValues = new Set(frameOptions?.split(',').map((value) => value.trim().toLowerCase()));
  if (ancestors !== undefined) {
    check('frame-ancestors', 'pass', one('headerValue', ancestors));
  } else if (
    frameOptions !== null &&
    frameValues.size === 1 &&
    (frameValues.has('deny') || frameValues.has('sameorigin'))
  ) {
    check('X-Frame-Options', 'pass', one('headerValue', frameOptions));
  } else {
    check('X-Frame-Options', 'warn', none('framingMissing'));
  }

  const referrer = headerValue(headers, 'referrer-policy');
  if (referrer === null) {
    check('Referrer-Policy', 'pass', none('referrerDefault'));
  } else if (/unsafe-url|no-referrer-when-downgrade/i.test(referrer)) {
    check('Referrer-Policy', 'warn', one('referrerUnsafe', referrer));
  } else {
    check('Referrer-Policy', 'pass', one('headerValue', referrer));
  }

  const permissions = headerValue(headers, 'permissions-policy');
  if (permissions === null) {
    check('Permissions-Policy', 'warn', none('permissionsPolicyMissing'));
  } else {
    check('Permissions-Policy', 'pass', one('headerValue', permissions));
  }

  const opener = headerValue(headers, 'cross-origin-opener-policy');
  if (opener === null) {
    check('Cross-Origin-Opener-Policy', 'warn', none('coopMissing'));
  } else {
    check('Cross-Origin-Opener-Policy', 'pass', one('headerValue', opener));
  }

  const poweredBy = headerValue(headers, 'x-powered-by');
  const server = headerValue(headers, 'server');
  const leaks = [
    poweredBy !== null && `X-Powered-By: ${poweredBy}`,
    server !== null && /\d/.test(server) && `Server: ${server}`,
  ].filter((leak) => leak !== false);
  if (leaks.length > 0) {
    check('Server / X-Powered-By', 'warn', one('disclosure', leaks.join(', ')));
  } else {
    check('Server / X-Powered-By', 'pass', none('disclosureNone'));
  }
  return checks;
}

export function analyzeHeaders(raw: RawHeaders): Check[] {
  if (raw.error !== null) {
    return [
      { group: 'status', header: 'HTTP', status: 'fail', finding: one('fetchFailed', raw.error) },
    ];
  }
  return [
    ...statusChecks(raw),
    ...seoChecks(raw.headers),
    ...cacheChecks(raw.headers),
    ...securityChecks(raw.finalUrl, raw.headers),
  ];
}

// The http, https, www and bare forms of the address, which should all lead to the same page.
export function urlVariants(pageUrl: string): string[] {
  // The query is left out: it can hold a token, and the http forms travel in clear.
  const page = new URL(withoutHash(pageUrl));
  page.search = '';
  if (page.port !== '') {
    return [page.href];
  }
  const hosts = [page.hostname];
  if (page.hostname.startsWith('www.')) {
    hosts.push(page.hostname.slice(4));
  } else if (page.hostname.split('.').length === 2) {
    hosts.push(`www.${page.hostname}`);
  }
  const variants = hosts.flatMap((host) =>
    ['https:', 'http:'].map((protocol) => {
      const variant = new URL(page.href);
      variant.protocol = protocol;
      variant.hostname = host;
      return variant.href;
    }),
  );
  return [page.href, ...variants.filter((variant) => variant !== page.href)];
}

export function hostPatterns(urls: string[]): string[] {
  return [...new Set(urls.map((url) => `*://${new URL(url).hostname}/*`))];
}

export function hostNames(urls: string[]): string[] {
  return [...new Set(urls.map((url) => new URL(url).hostname))];
}

export function isRedirect(status: number): boolean {
  return status >= 300 && status < 400;
}

export function isPermanent(status: number): boolean {
  return status === 301 || status === 308;
}

export interface TraceVerdict {
  status: Status;
  finding: Finding;
}

export function finalUrl(trace: Trace): string | null {
  return trace.complete ? (trace.hops.at(-1)?.url ?? null) : null;
}

// The first trace is the page itself; the others are its variants, compared to where the page ends.
export function analyzeTrace(trace: Trace, page: Trace | null): TraceVerdict {
  const redirects = trace.hops.filter((hop) => !hop.internal && isRedirect(hop.status));
  const last = trace.hops.at(-1);
  const end = finalUrl(trace);
  if (end === null || last === undefined) {
    const leftTo = last?.location;
    if (leftTo && trace.hops.some((hop) => hop.url === leftTo)) {
      return { status: 'fail', finding: none('redirectLoop') };
    }
    if (leftTo) {
      return { status: 'warn', finding: one('variantLeaves', leftTo) };
    }
    const error = trace.error ?? 'no response';
    return page === null
      ? { status: 'fail', finding: one('traceFailed', error) }
      : { status: 'warn', finding: one('variantUnreachable', error) };
  }
  if (page === null) {
    return redirects.length > 0
      ? { status: 'warn', finding: one('pageRedirects', end) }
      : { status: 'pass', finding: none('noRedirect') };
  }
  const expected = finalUrl(page) ?? page.url;
  if (end !== expected) {
    return last.status >= 200 && last.status < 300
      ? { status: 'fail', finding: one('variantDuplicate', end) }
      : { status: 'warn', finding: one('variantOther', `${end} (${last.status})`) };
  }
  const temporary = redirects.find((hop) => !isPermanent(hop.status));
  if (temporary) {
    return { status: 'warn', finding: one('variantTemporary', String(temporary.status)) };
  }
  if (redirects.length > 1) {
    return { status: 'warn', finding: one('variantChain', String(redirects.length)) };
  }
  return { status: 'pass', finding: none('variantOk') };
}
