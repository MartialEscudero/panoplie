export interface Sitemap {
  kind: 'urlset' | 'sitemapindex';
  urls: string[];
}

export function parseSitemap(text: string): Sitemap {
  const document = new DOMParser().parseFromString(text, 'application/xml');
  const parseError = document.querySelector('parsererror');
  if (parseError) {
    throw new Error(parseError.textContent?.trim() || 'Invalid XML.');
  }
  const root = document.documentElement.localName;
  if (root !== 'urlset' && root !== 'sitemapindex') {
    throw new Error(`Unexpected root element <${root}>.`);
  }
  const entry = root === 'urlset' ? 'url' : 'sitemap';
  // The image extension of sitemaps has its own <image:loc> elements, which are not pages.
  const urls = [...document.getElementsByTagNameNS('*', 'loc')]
    .filter((loc) => loc.parentElement?.localName === entry)
    .map((loc) => loc.textContent?.trim() ?? '')
    .filter((url) => url !== '');
  return { kind: root, urls };
}

// Built from the origin, so that a path such as //other.com/ never leaves the site.
export function onOrigin(url: string, origin: string): string {
  const { pathname, search } = new URL(url);
  const moved = new URL(origin);
  moved.pathname = pathname;
  moved.search = search;
  return moved.href;
}

// Sitemaps often list a page with or without its trailing slash.
export function listsPage(sitemap: Sitemap, pageUrl: string): boolean {
  const page = new URL(pageUrl);
  page.hash = '';
  const normalize = (url: string) => url.replace(/\/$/, '');
  const wanted = normalize(page.href);
  return sitemap.urls.some((url) => normalize(url) === wanted);
}
