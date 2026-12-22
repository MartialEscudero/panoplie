export const imageSelector = 'img, input[type="image" i], area[href], svg, [role~="img"]';

export type ImageKind = 'img' | 'input' | 'area' | 'svg' | 'role';

export interface RawImage {
  domIndex: number;
  kind: ImageKind;
  src: string;
  loaded: boolean;
  alt: string | null;
  label: string;
  title: string;
  ignored: boolean;
  rendered: boolean;
  inControl: boolean;
  controlText: string;
}

// Injected into the page: no imports and no outer variables.
export function collectImages(selector: string): RawImage[] {
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();
  const labelOf = (element: Element): string => {
    const labelledBy = clean(element.getAttribute('aria-labelledby'))
      .split(' ')
      .filter((id) => id !== '')
      .map((id) => clean(document.getElementById(id)?.textContent))
      .join(' ');
    return clean(labelledBy || element.getAttribute('aria-label'));
  };
  // A link or button is also named by the alternatives and labels of its content, never by hidden parts.
  const contentName = (node: Node): string => {
    if (!(node instanceof Element)) {
      return node.nodeType === Node.TEXT_NODE ? (node.textContent ?? '') : '';
    }
    if (node.getAttribute('aria-hidden') === 'true' || getComputedStyle(node).display === 'none') {
      return '';
    }
    const own =
      labelOf(node) ||
      (node instanceof HTMLImageElement ? clean(node.getAttribute('alt')) : '') ||
      (node instanceof SVGSVGElement
        ? clean(node.querySelector(':scope > title')?.textContent)
        : '');
    return own ? ` ${own} ` : Array.from(node.childNodes, contentName).join('');
  };
  const images: RawImage[] = [];
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    // Shapes inside an SVG belong to the outer SVG, which is checked on its own.
    if (element.parentElement?.closest('svg')) {
      return;
    }
    const tag = element.tagName.toLowerCase();
    const kind: ImageKind =
      tag === 'img'
        ? 'img'
        : tag === 'input'
          ? 'input'
          : tag === 'area'
            ? 'area'
            : tag === 'svg'
              ? 'svg'
              : 'role';
    const role = clean(element.getAttribute('role')).split(' ')[0] ?? '';
    const control = element.parentElement?.closest(
      'a[href], button, [role="button"], [role="link"]',
    );
    const rect = element.getBoundingClientRect();
    const svgTitle =
      kind === 'svg' ? clean(element.querySelector(':scope > title')?.textContent) : '';
    const src =
      element instanceof HTMLImageElement
        ? element.currentSrc || element.src
        : element instanceof HTMLInputElement
          ? element.src
          : '';
    images.push({
      domIndex,
      kind,
      // Large inline images are left out: they would weigh down the message to the panel.
      src: src.startsWith('data:') && src.length > 4096 ? '' : src,
      loaded: element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0,
      alt: kind === 'svg' || kind === 'role' ? null : element.getAttribute('alt'),
      label: labelOf(element) || svgTitle,
      title: clean(element.getAttribute('title')),
      ignored:
        element.closest('[aria-hidden="true"]') !== null ||
        role === 'presentation' ||
        role === 'none',
      rendered: rect.width > 0 && rect.height > 0,
      inControl: control !== null && control !== undefined,
      controlText: control
        ? labelOf(control) ||
          clean(Array.from(control.childNodes, contentName).join('')) ||
          clean(control.getAttribute('title'))
        : '',
    });
  });
  return images;
}
