import type { APIRoute } from 'astro';
import { defaultLocale, locales, pageNames, pagePath, type PageName } from '../i18n';

export const GET: APIRoute = ({ site }) => {
  const address = (path: string) => new URL(path, site).href;
  const alternates = (page: PageName) =>
    [
      ...locales.map((locale) => ({ lang: locale.lang, path: pagePath(locale, page) })),
      { lang: 'x-default', path: pagePath(defaultLocale, page) },
    ]
      .map(
        ({ lang, path }) =>
          `<xhtml:link rel="alternate" hreflang="${lang}" href="${address(path)}"/>`,
      )
      .join('');
  const urls = pageNames.flatMap((page) =>
    locales.map(
      (locale) => `<url><loc>${address(pagePath(locale, page))}</loc>${alternates(page)}</url>`,
    ),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
