import {
  addToPage,
  box,
  createBar,
  dragDistance,
  elementAt,
  hasSize,
  ink,
  nextBlock,
  node,
  paper,
  wood,
} from '@/utils/page-picker';
import type { Point, Rect } from '@/utils/rect';
import type { PageTexts } from './messages';
import { cancelShownHost, hostAttribute, removeEvent } from './page-host';

export interface PickedZone {
  rect: Rect;
  element: Element | null;
}

// Resolves with the chosen block or rectangle, in the coordinates of the window, or null when cancelled.
export function pickZone(texts: PageTexts): Promise<PickedZone | null> {
  cancelShownHost();

  const host = document.createElement('div');
  host.setAttribute(hostAttribute, '');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'all: initial; position: fixed; inset: 0; z-index: 2147483647; overflow: hidden; cursor: crosshair; touch-action: none;';
  const shadow = host.attachShadow({ mode: 'closed' });
  const frame = node('div', '');
  const size = node('span', '');
  const { bar, cancel } = createBar({
    help: texts.zoneHelp,
    parent: texts.zoneParent,
    close: texts.cancel,
  });
  shadow.append(frame, size, bar);

  return new Promise((resolve) => {
    const controller = new AbortController();
    const { signal } = controller;
    let current: Element | null = null;
    let press: Point | null = null;
    let drawn: Rect | null = null;
    let chosenWithKeys = false;
    let pointer: Point = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    function finish(zone: PickedZone | null): void {
      controller.abort();
      host.remove();
      resolve(zone);
    }

    function show(): void {
      const rect = drawn ?? (current === null ? null : box(current));
      if (rect === null) {
        frame.style.cssText = 'position: absolute; inset: 0; background: rgb(15 18 26 / 55%);';
        size.style.cssText = 'display: none;';
        return;
      }
      frame.style.cssText = `position: absolute; left: ${rect.x}px; top: ${rect.y}px; width: ${rect.width}px; height: ${rect.height}px; outline: 3px solid ${wood}; box-shadow: 0 0 0 100vmax rgb(15 18 26 / 55%);`;
      const below = rect.y + rect.height + 9;
      const top = below + 28 > window.innerHeight ? Math.max(4, rect.y - 35) : below;
      size.style.cssText = `position: absolute; left: ${Math.max(4, rect.x)}px; top: ${top}px; padding: 4px 8px; border-radius: 6px; background: ${ink}; color: ${paper}; font: 500 13px/18px system-ui, sans-serif;`;
      size.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)} px`;
    }

    const elementUnderPointer = () => elementAt(pointer, host);

    function hover(): void {
      chosenWithKeys = false;
      current = elementUnderPointer();
      show();
    }

    function inBar(event: Event): boolean {
      return event.composedPath().includes(bar);
    }

    // Listened to inside the closed shadow root: from the host, the bar could not be told apart.
    const surface = node('div', 'position: absolute; inset: 0;');
    shadow.prepend(surface);
    shadow.addEventListener(
      'pointermove',
      (event) => {
        const { clientX, clientY } = event as PointerEvent;
        pointer = { x: clientX, y: clientY };
        if (press === null) {
          if (inBar(event)) {
            return;
          }
          hover();
          return;
        }
        if (drawn !== null || Math.hypot(clientX - press.x, clientY - press.y) >= dragDistance) {
          drawn = {
            x: Math.max(0, Math.min(press.x, clientX)),
            y: Math.max(0, Math.min(press.y, clientY)),
            width: Math.abs(Math.max(0, clientX) - press.x),
            height: Math.abs(Math.max(0, clientY) - press.y),
          };
          show();
        }
      },
      { signal },
    );
    // Keeps the page's focus where it was: the overlay never takes it.
    shadow.addEventListener(
      'pointerdown',
      (event) => {
        event.preventDefault();
        const { button, clientX, clientY, pointerId } = event as PointerEvent;
        if (button === 0 && !inBar(event)) {
          press = { x: clientX, y: clientY };
          pointer = press;
          surface.setPointerCapture(pointerId);
        }
      },
      { signal },
    );
    shadow.addEventListener('mousedown', (event) => event.preventDefault(), { signal });
    shadow.addEventListener(
      'pointerup',
      () => {
        if (press === null) {
          return;
        }
        press = null;
        if (drawn !== null) {
          finish({ rect: drawn, element: null });
          return;
        }
        hover();
        if (hasSize(current)) {
          finish({ rect: box(current), element: current });
        }
      },
      { signal },
    );
    cancel.addEventListener('click', () => finish(null), { signal });
    host.addEventListener(removeEvent, () => finish(null), { signal });
    // A block chosen with the keys stays chosen when the page scrolls to show it.
    const follow = () => (chosenWithKeys ? show() : hover());
    window.addEventListener('scroll', follow, { capture: true, passive: true, signal });
    window.addEventListener('resize', follow, { signal });
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          finish(null);
        } else if (event.key === 'Enter') {
          if (hasSize(current)) {
            finish({ rect: box(current), element: current });
          }
        } else if (event.key.startsWith('Arrow')) {
          const next =
            current === null
              ? (elementUnderPointer() ?? document.body)
              : nextBlock(current, event.key, host);
          if (hasSize(next)) {
            current = next;
            chosenWithKeys = true;
            next.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
            show();
          }
        } else {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
      },
      { capture: true, signal },
    );

    addToPage(host);
    show();
  });
}
