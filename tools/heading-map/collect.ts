export const headingSelector = 'h1, h2, h3, h4, h5, h6, [role="heading"]';

export interface RawHeading {
  domIndex: number;
  ariaRole: boolean;
  level: number;
  text: string;
  hidden: boolean;
}

// Injected into the page: no imports and no outer variables.
export function collectHeadings(selector: string): RawHeading[] {
  const headings: RawHeading[] = [];
  // Hidden parts, such as an icon font marked aria-hidden, do not name a heading.
  const visibleText = (node: Node): string => {
    if (!(node instanceof Element)) {
      return node.nodeType === Node.TEXT_NODE ? (node.textContent ?? '') : '';
    }
    if (node.getAttribute('aria-hidden') === 'true' || getComputedStyle(node).display === 'none') {
      return '';
    }
    if (node instanceof HTMLImageElement) {
      return ` ${node.getAttribute('alt') ?? ''} `;
    }
    return Array.from(node.childNodes, visibleText).join('');
  };
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    const tagLevel = /^H[1-6]$/.test(element.tagName) ? Number(element.tagName[1]) : null;
    const role = (element.getAttribute('role') ?? '').trim().split(/\s+/)[0];
    if (role !== '' && role !== 'heading') {
      return;
    }

    const ariaLevel = Number.parseInt(element.getAttribute('aria-level') ?? '', 10);
    const level = ariaLevel >= 1 ? ariaLevel : (tagLevel ?? 2);

    const labelledBy = (element.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .filter((id) => id !== '')
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    const text = [
      labelledBy,
      element.getAttribute('aria-label') ?? '',
      Array.from(element.childNodes, visibleText).join(''),
    ]
      .map((candidate) => candidate.replace(/\s+/g, ' ').trim())
      .find((candidate) => candidate !== '');

    const isRendered =
      typeof element.checkVisibility === 'function'
        ? element.checkVisibility({ visibilityProperty: true })
        : element.getClientRects().length > 0;

    headings.push({
      domIndex,
      ariaRole: tagLevel === null,
      level,
      text: text ?? '',
      hidden: !isRendered || element.closest('[aria-hidden="true"]') !== null,
    });
  });
  return headings;
}
