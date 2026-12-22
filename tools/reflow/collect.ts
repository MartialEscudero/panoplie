export const reflowSelector = 'body *';

export interface RawOverflowElement {
  domIndex: number;
  description: string;
  right: number;
}

export interface RawOverflow {
  viewportWidth: number;
  contentWidth: number;
  elements: RawOverflowElement[];
}

// Injected into the page: no imports and no outer variables.
export async function collectOverflow(
  selector: string,
  frameAttribute: string,
): Promise<RawOverflow | null> {
  if (window.frameElement?.hasAttribute(frameAttribute) !== true) {
    return null;
  }
  // A zoom change lays the page out again: wait for it to be painted.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const viewportWidth = document.documentElement.clientWidth;
  const contentWidth = Math.max(
    document.documentElement.scrollWidth,
    document.body?.scrollWidth ?? 0,
  );
  const elements: RawOverflowElement[] = [];
  if (contentWidth <= viewportWidth) {
    return { viewportWidth, contentWidth, elements };
  }
  const describe = (element: Element): string => {
    const tag = element.tagName.toLowerCase();
    const id = element.id === '' ? '' : `#${element.id}`;
    const classes = Array.from(element.classList)
      .slice(0, 2)
      .map((name) => `.${name}`)
      .join('');
    const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return `<${tag}${id}${classes}>${text === '' ? '' : ` ${text}`}`;
  };
  // An element inside a scrolling or clipping box that fits does not make the page scroll.
  const isContained = (element: Element): boolean => {
    for (
      let parent = element.parentElement;
      parent !== null && parent !== document.body;
      parent = parent.parentElement
    ) {
      if (getComputedStyle(parent).overflowX !== 'visible') {
        return parent.getBoundingClientRect().right + window.scrollX <= viewportWidth + 1;
      }
    }
    return false;
  };
  const reported = new Set<Element>();
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    if (elements.length >= 100) {
      return;
    }
    const rect = element.getBoundingClientRect();
    const right = rect.right + window.scrollX;
    if (rect.width === 0 || rect.height === 0 || right <= viewportWidth + 1) {
      return;
    }
    for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
      if (reported.has(parent)) {
        return;
      }
    }
    if (isContained(element)) {
      return;
    }
    reported.add(element);
    elements.push({ domIndex, description: describe(element), right: Math.round(right) });
  });
  return { viewportWidth, contentWidth, elements };
}
