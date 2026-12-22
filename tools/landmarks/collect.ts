export const landmarkSelector = 'header, footer, nav, main, aside, form, section, search, [role]';

export const landmarkRoles = [
  'banner',
  'navigation',
  'search',
  'main',
  'complementary',
  'region',
  'form',
  'contentinfo',
] as const;
export type LandmarkRole = (typeof landmarkRoles)[number];

export interface RawLandmark {
  domIndex: number;
  role: LandmarkRole;
  tag: string;
  name: string;
  depth: number;
  rendered: boolean;
}

export interface RawLandmarks {
  landmarks: RawLandmark[];
  outsideTexts: string[];
  outsideCount: number;
}

// Injected into the page: no imports and no outer variables.
export function collectLandmarks(selector: string, roles: readonly string[]): RawLandmarks {
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();
  const nameOf = (element: Element): string => {
    const labelledBy = clean(element.getAttribute('aria-labelledby'))
      .split(' ')
      .filter((id) => id !== '')
      .map((id) => clean(document.getElementById(id)?.textContent))
      .join(' ');
    return clean(labelledBy || element.getAttribute('aria-label') || element.getAttribute('title'));
  };
  // HTML gives header and footer a landmark role only outside sectioning content.
  const scoped = (element: Element): boolean =>
    element.parentElement?.closest('article, aside, main, nav, section') == null;
  const roleOf = (element: Element, explicit: string, name: string): string | null => {
    if (explicit !== '') {
      return explicit;
    }
    switch (element.tagName.toLowerCase()) {
      case 'main':
        return 'main';
      case 'nav':
        return 'navigation';
      case 'aside':
        return 'complementary';
      case 'search':
        return 'search';
      case 'header':
        return scoped(element) ? 'banner' : null;
      case 'footer':
        return scoped(element) ? 'contentinfo' : null;
      case 'form':
        return name ? 'form' : null;
      case 'section':
        return name ? 'region' : null;
      default:
        return null;
    }
  };

  const found: { element: Element; landmark: Omit<RawLandmark, 'depth'> }[] = [];
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    const explicit = clean(element.getAttribute('role')).split(' ')[0] ?? '';
    // Hidden elements are out of the accessibility tree: HTML allows several main elements if all but one are hidden.
    if (
      (explicit !== '' && !roles.includes(explicit)) ||
      element.closest('[aria-hidden="true"]') ||
      !element.checkVisibility({ visibilityProperty: true })
    ) {
      return;
    }
    const name = nameOf(element);
    const role = roleOf(element, explicit, name);
    if (role === null) {
      return;
    }
    const rect = element.getBoundingClientRect();
    found.push({
      element,
      landmark: {
        domIndex,
        role: role as LandmarkRole,
        tag: element.tagName.toLowerCase(),
        name,
        rendered: rect.width > 0 && rect.height > 0,
      },
    });
  });
  const elements = new Set(found.map((item) => item.element));
  const insideLandmark = (node: Node): number => {
    let depth = 0;
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      if (elements.has(parent)) {
        depth += 1;
      }
    }
    return depth;
  };

  const outsideTexts: string[] = [];
  let outsideCount = 0;
  if (document.body) {
    // Landmark subtrees are skipped whole: only the text outside them is read.
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          if (!(node instanceof Element)) {
            return NodeFilter.FILTER_ACCEPT;
          }
          return elements.has(node) ||
            node.matches('script, style, noscript, template, [aria-hidden="true"]')
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_SKIP;
        },
      },
    );
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = clean(node.textContent);
      if (text === '' || !node.parentElement?.checkVisibility({ visibilityProperty: true })) {
        continue;
      }
      outsideCount += 1;
      if (outsideTexts.length < 3) {
        outsideTexts.push(text.slice(0, 80));
      }
    }
  }

  return {
    landmarks: found.map(({ element, landmark }) => ({
      ...landmark,
      depth: insideLandmark(element),
    })),
    outsideTexts,
    outsideCount,
  };
}
