export const clippingSelector = 'body *';
export const clippedLimit = 100;

export interface ClippedText {
  domIndex: number;
  description: string;
}

// Injected into the page: no imports and no outer variables.
export function readAppliedSpacing(names: string[]): string[] {
  const root = getComputedStyle(document.documentElement);
  return names.filter((name) => root.getPropertyValue(`--panoplie-spacing-${name}`) !== '');
}

// Injected into the page: no imports and no outer variables.
export function collectClippedText(selector: string): ClippedText[] {
  const clipped: ClippedText[] = [];
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    if (
      !(element instanceof HTMLElement) ||
      element.clientWidth === 0 ||
      element.clientHeight === 0
    ) {
      return;
    }
    // A box that scrolls (auto or scroll) keeps all its text within reach.
    const cuts = (overflow: string) => overflow === 'hidden' || overflow === 'clip';
    const style = getComputedStyle(element);
    const cutY = cuts(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
    const cutX = cuts(style.overflowX) && element.scrollWidth > element.clientWidth + 1;
    if (!cutX && !cutY) {
      return;
    }
    // A fixed-height box with overflow hidden often cuts the text of its children, not its own.
    const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (text !== '') {
      const tag = element.tagName.toLowerCase();
      clipped.push({ domIndex, description: `<${tag}> ${text.slice(0, 80)}` });
    }
  });
  return clipped;
}

export function newlyClipped(before: ClippedText[], after: ClippedText[]): ClippedText[] {
  const known = new Set(before.map((item) => item.domIndex));
  return after.filter((item) => !known.has(item.domIndex)).slice(0, clippedLimit);
}
