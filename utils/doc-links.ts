import type { ToolId } from './tools';

function understanding(slug: string): string {
  return `https://www.w3.org/WAI/WCAG22/Understanding/${slug}.html`;
}

function googleSearch(path: string): string {
  return `https://developers.google.com/search/docs/${path}`;
}

// Google Search Central is translated: the page opens in the language of the interface.
const googleLanguages: Record<string, string> = {
  fr: 'fr',
  en: 'en',
  es: 'es',
  de: 'de',
};

const docs = {
  wcag111: understanding('non-text-content'),
  wcag131: understanding('info-and-relationships'),
  wcag135: understanding('identify-input-purpose'),
  wcag141: understanding('use-of-color'),
  wcag143: understanding('contrast-minimum'),
  wcag1410: understanding('reflow'),
  wcag1412: understanding('text-spacing'),
  wcag211: understanding('keyboard'),
  wcag241: understanding('bypass-blocks'),
  wcag243: understanding('focus-order'),
  wcag246: understanding('headings-and-labels'),
  wcag247: understanding('focus-visible'),
  wcag258: understanding('target-size-minimum'),
  wcag311: understanding('language-of-page'),
  wcag332: understanding('labels-or-instructions'),
  wcag412: understanding('name-role-value'),
  htmlAutocomplete:
    'https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill',
  googleTitle: googleSearch('appearance/title-link'),
  googleSnippet: googleSearch('appearance/snippet'),
  googleCanonical: googleSearch('crawling-indexing/consolidate-duplicate-urls'),
  googleRobotsMeta: googleSearch('crawling-indexing/robots-meta-tag'),
  googleHreflang: googleSearch('specialty/international/localized-versions'),
  googleStructuredData: googleSearch('appearance/structured-data/intro-structured-data'),
  googleRobotsTxt: googleSearch('crawling-indexing/robots/intro'),
  schemaOrg: 'https://schema.org/docs/documents.html',
  jsonLd: 'https://www.w3.org/TR/json-ld11/',
  openGraph: 'https://ogp.me/',
  xCards: 'https://developer.x.com/en/docs/x-for-websites/cards/overview/markup',
  robotsRfc: 'https://www.rfc-editor.org/rfc/rfc9309',
  sitemaps: 'https://www.sitemaps.org/protocol.html',
  mdnHeaders: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers',
  mdnRedirections: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections',
  mdnCaching: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching',
  owaspHeaders: 'https://owasp.org/www-project-secure-headers/',
  webVitals: 'https://web.dev/articles/vitals',
  lcp: 'https://web.dev/articles/lcp',
  cls: 'https://web.dev/articles/cls',
  inp: 'https://web.dev/articles/inp',
  fcp: 'https://web.dev/articles/fcp',
  ttfb: 'https://web.dev/articles/ttfb',
  googleDataLayer: 'https://developers.google.com/tag-platform/tag-manager/datalayer',
  googleConsent: 'https://developers.google.com/tag-platform/security/guides/consent',
  googleEvents: 'https://developers.google.com/analytics/devguides/collection/ga4/reference/events',
} as const;

export type DocId = keyof typeof docs;

export const toolDocs: Partial<Record<ToolId, DocId[]>> = {
  seo: [
    'googleTitle',
    'googleSnippet',
    'googleCanonical',
    'googleRobotsMeta',
    'googleHreflang',
    'wcag311',
  ],
  jsonLd: ['googleStructuredData', 'schemaOrg', 'jsonLd'],
  sharePreview: ['openGraph', 'xCards'],
  siteFiles: ['googleRobotsTxt', 'robotsRfc', 'sitemaps'],
  httpHeaders: ['mdnHeaders', 'mdnRedirections', 'mdnCaching', 'googleRobotsMeta', 'owaspHeaders'],
  headingMap: ['wcag131', 'wcag246'],
  imageAlt: ['wcag111', 'wcag412'],
  landmarks: ['wcag131', 'wcag241'],
  contrast: ['wcag143'],
  tabOrder: ['wcag211', 'wcag243', 'wcag247', 'wcag412'],
  targetSize: ['wcag258'],
  forms: ['wcag131', 'wcag135', 'wcag332', 'wcag412', 'htmlAutocomplete'],
  textSpacing: ['wcag1412'],
  reflow: ['wcag1410'],
  visionSimulator: ['wcag141'],
  performance: ['webVitals', 'lcp', 'cls', 'inp', 'fcp', 'ttfb'],
  dataLayer: ['googleDataLayer', 'googleEvents', 'googleConsent'],
};

export interface DocLink {
  id: DocId;
  url: string;
  english: boolean;
}

export function docLink(id: DocId, language: string): DocLink {
  const url = docs[id];
  const google = url.startsWith('https://developers.google.com/');
  const googleLanguage = googleLanguages[language];
  if (google && googleLanguage !== undefined) {
    return { id, url: `${url}?hl=${googleLanguage}`, english: googleLanguage === 'en' };
  }
  return { id, url, english: true };
}
