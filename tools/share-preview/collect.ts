export interface RawShare {
  url: string;
  lang: string;
  title: string;
  description: string;
  themeColor: string;
  icon: string;
  touchIcon: string;
  tags: { key: string; value: string }[];
}

// Injected into the page: no imports and no outer variables.
export function collectShare(): RawShare {
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();
  const content = (selector: string): string =>
    clean(document.head?.querySelector(selector)?.getAttribute('content'));
  const link = (selector: string): string =>
    document.head?.querySelector<HTMLLinkElement>(selector)?.href ?? '';

  return {
    url: location.href,
    lang: clean(document.documentElement.getAttribute('lang')),
    title: clean(document.querySelector('head title')?.textContent),
    description: content('meta[name="description" i]'),
    themeColor: content('meta[name="theme-color" i]'),
    icon: link('link[rel~="icon" i]'),
    touchIcon: link('link[rel^="apple-touch-icon" i]'),
    // Sites write Open Graph and Twitter tags with either attribute, so both are read.
    tags: Array.from(document.querySelectorAll('meta[property], meta[name]'))
      .map((meta) => ({
        key: clean(meta.getAttribute('property') ?? meta.getAttribute('name')).toLowerCase(),
        value: clean(meta.getAttribute('content')),
      }))
      .filter((tag) => tag.key.startsWith('og:') || tag.key.startsWith('twitter:')),
  };
}
