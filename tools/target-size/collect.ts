export const targetSelector =
  'a[href], button, input:not([type="hidden" i]), select, textarea, summary, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [role="option"]';

export interface RawTarget {
  domIndex: number;
  tag: string;
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
  rendered: boolean;
  inline: boolean;
  native: boolean;
}

// Injected into the page: no imports and no outer variables.
export function collectTargets(selector: string): RawTarget[] {
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();
  const nameOf = (element: Element): string => {
    const labelledBy = clean(element.getAttribute('aria-labelledby'))
      .split(' ')
      .filter((id) => id !== '')
      .map((id) => clean(document.getElementById(id)?.textContent))
      .join(' ');
    const image = element.querySelector('img[alt]');
    return clean(
      labelledBy ||
        element.getAttribute('aria-label') ||
        (element instanceof HTMLInputElement && ['submit', 'reset', 'button'].includes(element.type)
          ? element.value
          : '') ||
        element.textContent ||
        image?.getAttribute('alt') ||
        element.getAttribute('title') ||
        element.getAttribute('placeholder') ||
        element.getAttribute('name'),
    ).slice(0, 120);
  };
  // Text outside any target in the same block: a link inside a sentence is exempt.
  const blockText = new Map<Element, boolean>();
  const hasOtherText = (block: Element): boolean => {
    const known = blockText.get(block);
    if (known !== undefined) {
      return known;
    }
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let found = false;
    for (let node = walker.nextNode(); node !== null && !found; node = walker.nextNode()) {
      found = clean(node.textContent) !== '' && node.parentElement?.closest(selector) === null;
    }
    blockText.set(block, found);
    return found;
  };
  const targets: RawTarget[] = [];
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    let block = style.display === 'inline' ? element.parentElement : null;
    while (block !== null && getComputedStyle(block).display.startsWith('inline')) {
      block = block.parentElement;
    }
    targets.push({
      domIndex,
      tag: element.tagName.toLowerCase(),
      name: nameOf(element),
      left: rect.left + window.scrollX,
      top: rect.top + window.scrollY,
      width: rect.width,
      height: rect.height,
      rendered: rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden',
      inline: block !== null && hasOtherText(block),
      native:
        element instanceof HTMLInputElement &&
        ['checkbox', 'radio'].includes(element.type) &&
        style.appearance !== 'none',
    });
  });
  return targets;
}
