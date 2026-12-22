import { i18n } from '@/utils/i18n';
import type { Check, Finding } from './analyze';
import type { RawSeo } from './collect';

export function findingText(item: Finding): string {
  switch (item.arity) {
    case 0:
      return i18n.t(`seo.findings.${item.code}`);
    case 1:
      return i18n.t(`seo.findings.${item.code}`, item.values);
    case 2:
      return i18n.t(`seo.findings.${item.code}`, item.values);
  }
}

export function seoValue(check: Check, raw: RawSeo): string | null {
  switch (check.id) {
    case 'title':
      return raw.titles.find((title) => title !== '') ?? null;
    case 'description':
      return raw.descriptions.find((description) => description !== '') ?? null;
    case 'canonical':
      return raw.canonicals.join('\n') || null;
    case 'robots':
      return raw.robots.filter((content) => content.trim() !== '').join('\n') || null;
    case 'lang':
      return raw.lang || null;
    default:
      return null;
  }
}

// The language and the robots directives are shown as values: their finding would repeat them.
export function otherFindings(check: Check): Finding[] {
  return check.findings.filter((item) => item.code !== 'langOk' && item.code !== 'robotsOk');
}
