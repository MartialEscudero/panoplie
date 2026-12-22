import type { Point, Rect } from './rect';

// What the tools that choose a block in the page share: the scripts that use it are bundled.
export const ink = '#161a22';
export const paper = '#f5f2ec';
export const wood = '#e6b882';

// Under this distance, a press is a click on a block and not a drawing.
export const dragDistance = 5;

export const rulerAttribute = 'data-panoplie-ruler';

export function removeRuler(): void {
  document.querySelector(`[${rulerAttribute}]`)?.dispatchEvent(new Event('panoplie-remove'));
}

export function addToPage(host: HTMLElement): void {
  // The page must not take a click on Panoplie for a click outside its own menu or dialog.
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click']) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }
  const dialog = [...document.querySelectorAll('dialog:modal')].at(-1);
  if (dialog === undefined) {
    document.documentElement.append(host);
    return;
  }
  // A modal dialog makes the rest of the page inert: the host goes inside, and above it as a popover.
  host.popover = 'manual';
  dialog.append(host);
  host.showPopover();
}

export function box(element: Element): Rect {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

export function hasSize(element: Element | null): element is Element {
  return element !== null && box(element).width > 0 && box(element).height > 0;
}

export function parentOf(element: Element): Element | null {
  const root = element.getRootNode();
  return element.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
}

export function node(tag: string, style: string, text = ''): HTMLElement {
  const element = document.createElement(tag);
  element.style.cssText = style;
  element.textContent = text;
  return element;
}

function key(text: string): HTMLElement {
  return node(
    'kbd',
    'padding: 1px 6px; border: 1px solid #8a90a0; border-radius: 4px; font: 600 12px/16px ui-monospace, monospace;',
    text,
  );
}

// The deepest block at this point of the window, under Panoplie and inside the open web components.
export function elementAt(point: Point, host: HTMLElement): Element | null {
  host.style.pointerEvents = 'none';
  let found = document.elementFromPoint(point.x, point.y);
  while (found?.shadowRoot) {
    const inside = found.shadowRoot.elementFromPoint(point.x, point.y);
    if (inside === null || inside === found) {
      break;
    }
    found = inside;
  }
  host.style.pointerEvents = 'auto';
  return found;
}

// Up to the parent, down to the first child, left and right to the siblings.
export function nextBlock(element: Element, arrow: string, host: HTMLElement): Element | null {
  if (arrow === 'ArrowUp') {
    return parentOf(element);
  }
  if (arrow === 'ArrowDown') {
    return [...element.children].find(hasSize) ?? null;
  }
  const step = arrow === 'ArrowRight' ? 'nextElementSibling' : 'previousElementSibling';
  let next = element[step];
  while (next !== null && (next === host || !hasSize(next))) {
    next = next[step];
  }
  return next;
}

export function createBar(texts: { help: string; parent: string; close: string }): {
  bar: HTMLElement;
  cancel: HTMLElement;
} {
  const bar = node(
    'div',
    `position: absolute; bottom: 24px; left: 50%; display: flex; flex-wrap: wrap; gap: 8px 18px; align-items: center; justify-content: center; box-sizing: border-box; width: max-content; max-width: calc(100% - 32px); padding: 10px 12px 10px 16px; transform: translateX(-50%); border-radius: 12px; background: ${ink}; color: ${paper}; font: 500 14px/20px system-ui, sans-serif; box-shadow: 0 8px 24px rgb(0 0 0 / 35%); cursor: default;`,
  );
  const parent = node('span', 'display: flex; gap: 6px; align-items: center;');
  parent.append(key('↑'), texts.parent);
  const cancel = node(
    'button',
    `display: flex; gap: 8px; align-items: center; height: 32px; padding: 0 10px; border: 1px solid #8a90a0; border-radius: 8px; background: transparent; color: ${paper}; font: 500 13px/18px system-ui, sans-serif; cursor: pointer;`,
    texts.close,
  );
  // The overlay adds nothing to the tab order of the page: Escape does the same as this button.
  cancel.tabIndex = -1;
  cancel.append(key('Esc'));
  bar.append(node('span', '', texts.help), parent, cancel);
  return { bar, cancel };
}
