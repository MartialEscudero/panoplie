export const linkSelector = 'a[href], area[href]';

export type LinkScope = 'internal' | 'external' | 'fragment' | 'other';

export interface RawLink {
  domIndex: number;
  url: string;
  text: string;
  scope: LinkScope;
  targetFound: boolean;
  rendered: boolean;
}

export interface RawLinks {
  url: string;
  lang: string;
  links: RawLink[];
}

// Injected into the page: no imports and no outer variables.
export function collectLinks(selector: string): RawLinks {
  const page = new URL(location.href);
  page.hash = '';
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();
  // A malformed escape such as "#100%" is kept as written instead of failing the whole scan.
  const decode = (text: string): string => {
    try {
      return decodeURIComponent(text);
    } catch (error) {
      if (error instanceof URIError) {
        return text;
      }
      throw error;
    }
  };
  const links: RawLink[] = [];
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    if (!(element instanceof HTMLAnchorElement || element instanceof HTMLAreaElement)) {
      return;
    }
    if (!URL.canParse(element.href)) {
      links.push({
        domIndex,
        url: element.getAttribute('href') ?? '',
        text: clean(element.textContent).slice(0, 80),
        scope: 'other',
        targetFound: true,
        rendered: element.getBoundingClientRect().width > 0,
      });
      return;
    }
    const url = new URL(element.href);
    const hash = url.hash;
    url.hash = '';
    let scope: LinkScope = 'other';
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      if (url.href === page.href && hash !== '') {
        scope = 'fragment';
      } else {
        scope = url.origin === page.origin ? 'internal' : 'external';
      }
    }
    const id = hash.length > 1 ? decode(hash.slice(1)) : '';
    const rect = element.getBoundingClientRect();
    links.push({
      domIndex,
      url: scope === 'fragment' ? hash : url.href,
      text: (
        [
          element.getAttribute('aria-label'),
          element.textContent,
          element.querySelector('img')?.getAttribute('alt'),
          element.getAttribute('title'),
        ]
          .map(clean)
          .find((candidate) => candidate !== '') ?? ''
      ).slice(0, 80),
      scope,
      // An empty fragment or "#top" scrolls to the top of the page, as HTML defines.
      targetFound:
        scope !== 'fragment' ||
        id === '' ||
        id.toLowerCase() === 'top' ||
        document.getElementById(id) !== null ||
        // Besides ids, HTML only scrolls to a named a element, not to any element with a name.
        document.querySelector(`a[name="${CSS.escape(id)}"]`) !== null,
      rendered: rect.width > 0 && rect.height > 0,
    });
  });
  return { url: location.href, lang: document.documentElement.lang, links };
}
