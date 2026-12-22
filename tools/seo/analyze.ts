import { withoutHash } from '../../utils/url';
import type { RawSeo } from './collect';

export type Status = 'pass' | 'warn' | 'fail';

type CodeWithoutValue =
  | 'titleMissing'
  | 'descriptionMissing'
  | 'canonicalMissing'
  | 'canonicalSelf'
  | 'robotsDefault'
  | 'robotsNoindex'
  | 'robotsNofollow'
  | 'langMissing'
  | 'hreflangNone'
  | 'hreflangNoDefault'
  | 'hreflangNoSelf';

type CodeWithOneValue =
  | 'titleMultiple'
  | 'descriptionMultiple'
  | 'canonicalMultiple'
  | 'canonicalOtherPage'
  | 'robotsOk'
  | 'langOk'
  | 'hreflangDuplicate'
  | 'hreflangOk';

type CodeWithTwoValues =
  | 'titleTooShort'
  | 'titleTooLong'
  | 'titleOk'
  | 'descriptionTooShort'
  | 'descriptionTooLong'
  | 'descriptionOk';

export type Finding =
  | { arity: 0; code: CodeWithoutValue; status: Status; values: [] }
  | { arity: 1; code: CodeWithOneValue; status: Status; values: [string] }
  | { arity: 2; code: CodeWithTwoValues; status: Status; values: [string, string] };

export type CheckId = 'title' | 'description' | 'canonical' | 'robots' | 'lang' | 'hreflang';

export interface Check {
  id: CheckId;
  status: Status;
  findings: Finding[];
}

export type Measure = (text: string, font: string) => number;

// Google shows result titles in 20px Arial and snippets in 14px Arial on desktop.
const titleFont = '20px Arial';
const descriptionFont = '14px Arial';
const titleWidth = { min: 200, max: 580 };
const descriptionWidth = { min: 430, max: 920 };

const statusRank: Record<Status, number> = { pass: 0, warn: 1, fail: 2 };

function finding0(code: CodeWithoutValue, status: Status): Finding {
  return { arity: 0, code, status, values: [] };
}

function finding1(code: CodeWithOneValue, status: Status, value: string | number): Finding {
  return { arity: 1, code, status, values: [String(value)] };
}

function finding2(
  code: CodeWithTwoValues,
  status: Status,
  first: string | number,
  second: string | number,
): Finding {
  return { arity: 2, code, status, values: [String(first), String(second)] };
}

function check(id: CheckId, findings: Finding[]): Check {
  const status = findings.reduce<Status>(
    (worst, item) => (statusRank[item.status] > statusRank[worst] ? item.status : worst),
    'pass',
  );
  return { id, status, findings };
}

function checkTitle(raw: RawSeo, measure: Measure): Check {
  const [title] = raw.titles.filter((candidate) => candidate !== '');
  if (title === undefined) {
    return check('title', [finding0('titleMissing', 'fail')]);
  }
  const findings: Finding[] = [];
  if (raw.titles.length > 1) {
    findings.push(finding1('titleMultiple', 'warn', raw.titles.length));
  }
  const width = Math.round(measure(title, titleFont));
  if (width > titleWidth.max) {
    findings.push(finding2('titleTooLong', 'warn', width, titleWidth.max));
  } else if (width < titleWidth.min) {
    findings.push(finding2('titleTooShort', 'warn', width, titleWidth.min));
  } else {
    findings.push(finding2('titleOk', 'pass', width, titleWidth.max));
  }
  return check('title', findings);
}

function checkDescription(raw: RawSeo, measure: Measure): Check {
  const [description] = raw.descriptions.filter((candidate) => candidate !== '');
  if (description === undefined) {
    return check('description', [finding0('descriptionMissing', 'warn')]);
  }
  const findings: Finding[] = [];
  if (raw.descriptions.length > 1) {
    findings.push(finding1('descriptionMultiple', 'warn', raw.descriptions.length));
  }
  const width = Math.round(measure(description, descriptionFont));
  if (width > descriptionWidth.max) {
    findings.push(finding2('descriptionTooLong', 'warn', width, descriptionWidth.max));
  } else if (width < descriptionWidth.min) {
    findings.push(finding2('descriptionTooShort', 'warn', width, descriptionWidth.min));
  } else {
    findings.push(finding2('descriptionOk', 'pass', width, descriptionWidth.max));
  }
  return check('description', findings);
}

function checkCanonical(raw: RawSeo): Check {
  const [canonical, ...others] = raw.canonicals;
  if (canonical === undefined) {
    return check('canonical', [finding0('canonicalMissing', 'warn')]);
  }
  if (others.length > 0) {
    return check('canonical', [finding1('canonicalMultiple', 'fail', raw.canonicals.length)]);
  }
  return withoutHash(canonical) === withoutHash(raw.url)
    ? check('canonical', [finding0('canonicalSelf', 'pass')])
    : check('canonical', [finding1('canonicalOtherPage', 'warn', canonical)]);
}

function checkRobots(raw: RawSeo): Check {
  if (raw.robots.every((content) => content.trim() === '')) {
    return check('robots', [finding0('robotsDefault', 'pass')]);
  }
  const directives = raw.robots.flatMap((content) =>
    content
      .toLowerCase()
      .split(',')
      .map((directive) => directive.trim()),
  );
  const findings: Finding[] = [];
  if (directives.includes('noindex') || directives.includes('none')) {
    findings.push(finding0('robotsNoindex', 'warn'));
  }
  if (directives.includes('nofollow') || directives.includes('none')) {
    findings.push(finding0('robotsNofollow', 'warn'));
  }
  if (findings.length === 0) {
    findings.push(finding1('robotsOk', 'pass', raw.robots.join(' ; ')));
  }
  return check('robots', findings);
}

function checkLang(raw: RawSeo): Check {
  return raw.lang === ''
    ? check('lang', [finding0('langMissing', 'fail')])
    : check('lang', [finding1('langOk', 'pass', raw.lang)]);
}

function checkHreflang(raw: RawSeo): Check {
  if (raw.hreflangs.length === 0) {
    return check('hreflang', [finding0('hreflangNone', 'pass')]);
  }
  const findings: Finding[] = [];
  const langs = raw.hreflangs.map((link) => link.lang.toLowerCase());
  if (!langs.includes('x-default')) {
    findings.push(finding0('hreflangNoDefault', 'warn'));
  }
  const duplicates = new Set(langs.filter((lang, index) => langs.indexOf(lang) !== index));
  for (const lang of duplicates) {
    findings.push(finding1('hreflangDuplicate', 'warn', lang));
  }
  const [canonical, ...others] = raw.canonicals;
  const self = withoutHash(canonical !== undefined && others.length === 0 ? canonical : raw.url);
  if (!raw.hreflangs.some((link) => withoutHash(link.href) === self)) {
    findings.push(finding0('hreflangNoSelf', 'warn'));
  }
  if (findings.length === 0) {
    findings.push(finding1('hreflangOk', 'pass', raw.hreflangs.length));
  }
  return check('hreflang', findings);
}

export function analyzeSeo(raw: RawSeo, measure: Measure): Check[] {
  return [
    checkTitle(raw, measure),
    checkDescription(raw, measure),
    checkCanonical(raw),
    checkRobots(raw),
    checkLang(raw),
    checkHreflang(raw),
  ];
}
