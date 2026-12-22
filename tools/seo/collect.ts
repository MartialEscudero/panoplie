export interface RawSeo {
  url: string;
  titles: string[];
  descriptions: string[];
  canonicals: string[];
  robots: string[];
  lang: string;
  hreflangs: { lang: string; href: string }[];
  content: PageContent;
}

export interface PageContent {
  words: number;
  headings: number[];
  images: number;
  internalLinks: number;
  externalLinks: number;
  nofollowLinks: number;
}

// Injected into the page: no imports and no outer variables.
export function collectSeo(): RawSeo {
  const clean = (text: string | null): string => (text ?? '').replace(/\s+/g, ' ').trim();
  const metaContents = (names: string[]): string[] =>
    Array.from(document.head?.querySelectorAll('meta[name]') ?? [])
      .filter((meta) => names.includes((meta.getAttribute('name') ?? '').toLowerCase()))
      .map((meta) => clean(meta.getAttribute('content')));

  const links = Array.from(document.querySelectorAll('a[href], area[href]'))
    .map((link) => ({
      url: URL.parse((link as HTMLAnchorElement).href),
      rel: link.getAttribute('rel') ?? '',
    }))
    .filter((link) => link.url !== null && /^https?:$/.test(link.url.protocol));
  const internal = links.filter((link) => link.url?.origin === location.origin).length;

  return {
    url: location.href,
    titles: Array.from(document.querySelectorAll('head title')).map((title) =>
      clean(title.textContent),
    ),
    descriptions: metaContents(['description']),
    // A link without a valid href is ignored, as search engines do.
    canonicals: Array.from(document.querySelectorAll('link[rel~="canonical" i]'))
      .map((link) => (link as HTMLLinkElement).href)
      .filter((href) => URL.canParse(href)),
    robots: metaContents(['robots', 'googlebot']),
    lang: clean(document.documentElement.getAttribute('lang')),
    hreflangs: Array.from(document.querySelectorAll('link[rel~="alternate" i][hreflang]'))
      .map((link) => ({
        lang: clean(link.getAttribute('hreflang')),
        href: (link as HTMLLinkElement).href,
      }))
      .filter((link) => URL.canParse(link.href)),
    content: {
      // Words of the rendered text: hidden elements, scripts and styles are left out.
      words: (document.body?.innerText.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [])
        .length,
      headings: [1, 2, 3, 4, 5, 6].map((level) => document.querySelectorAll(`h${level}`).length),
      images: document.querySelectorAll('img').length,
      internalLinks: internal,
      externalLinks: links.length - internal,
      nofollowLinks: links.filter((link) => /(^|\s)nofollow(\s|$)/i.test(link.rel)).length,
    },
  };
}
