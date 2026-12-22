import type { UrlCheck } from './check';
import type { RawLink } from './collect';

export type LinkStatus =
  | 'broken'
  | 'error'
  | 'missingTarget'
  | 'restricted'
  | 'redirect'
  | 'skipped'
  | 'ok'
  | 'unchecked'
  | 'other';

export interface LinkGroup {
  url: string;
  status: LinkStatus;
  code: number | null;
  finalUrl: string | null;
  error: string | null;
  items: { domIndex: number; text: string; rendered: boolean }[];
}

export const statusOrder: LinkStatus[] = [
  'broken',
  'error',
  'missingTarget',
  'restricted',
  'redirect',
  'skipped',
  'ok',
  'unchecked',
  'other',
];

export function checkStatus(check: UrlCheck): LinkStatus {
  if (check.finalUrl === null) {
    return 'redirect';
  }
  if (check.code === null) {
    return 'error';
  }
  if ([401, 403, 407, 429].includes(check.code)) {
    return 'restricted';
  }
  if (check.code >= 400) {
    return 'broken';
  }
  return check.finalUrl !== check.url ? 'redirect' : 'ok';
}

// Opening such a link can unsubscribe someone or use up a one-time sign-in link, even without cookies.
const actionWords =
  /unsubscribe|opt-?out|log-?out|sign-?out|magic|token|confirm|verif|activat|delete/i;

export function actsOnOpen(url: string): boolean {
  const { pathname, search } = new URL(url);
  return actionWords.test(pathname + search);
}

// HTTP links are compared without their fragment, which the server never sees.
export function groupLinks(links: RawLink[], checks: ReadonlyMap<string, UrlCheck>): LinkGroup[] {
  const groups = new Map<string, LinkGroup>();
  for (const link of links) {
    const check = checks.get(link.url);
    let status: LinkStatus;
    if (link.scope === 'other') {
      status = 'other';
    } else if (link.scope === 'fragment') {
      status = link.targetFound ? 'ok' : 'missingTarget';
    } else if (actsOnOpen(link.url)) {
      status = 'skipped';
    } else {
      status = check ? checkStatus(check) : 'unchecked';
    }
    const group = groups.get(link.url) ?? {
      url: link.url,
      status,
      code: check?.code ?? null,
      finalUrl: check ? check.finalUrl : link.url,
      error: check?.error ?? null,
      items: [],
    };
    group.items.push({ domIndex: link.domIndex, text: link.text, rendered: link.rendered });
    groups.set(link.url, group);
  }
  return [...groups.values()].sort(
    (a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status),
  );
}

export function uniqueUrls(links: RawLink[], scope: 'internal' | 'external'): string[] {
  return [
    ...new Set(
      links.filter((link) => link.scope === scope && !actsOnOpen(link.url)).map((link) => link.url),
    ),
  ];
}

export function originPatterns(urls: string[]): string[] {
  return [...new Set(urls.map((url) => `${new URL(url).protocol}//${new URL(url).hostname}/*`))];
}
