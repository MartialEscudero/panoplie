import { browser } from 'wxt/browser';
import { readableTextColor } from '@/utils/color';
import {
  addToPage,
  box,
  createBar,
  dragDistance,
  elementAt,
  hasSize,
  nextBlock,
  node,
  removeRuler,
  rulerAttribute,
} from '@/utils/page-picker';
import type { Point, Rect } from '@/utils/rect';
import { measure, segmentLength, straightTo, type Segment } from './measure';

export interface RulerSetup {
  color: string;
  language: string;
  texts: { help: string; parent: string; close: string };
  // Held by the panel: closing it stops the ruler. None for the popup, which closes before the measure.
  portName?: string;
}

// Injected into the page: no imports and no outer variables. The script of the ruler reads it next.
export function prepareRuler(setup: RulerSetup): void {
  (globalThis as unknown as { panoplieRuler?: RulerSetup }).panoplieRuler = setup;
}

export function startRuler(): void {
  const setup = (globalThis as unknown as { panoplieRuler?: RulerSetup }).panoplieRuler;
  if (setup === undefined) {
    throw new Error('The ruler was not prepared.');
  }
  const { color, texts, portName } = setup;
  const format = new Intl.NumberFormat(setup.language, { maximumFractionDigits: 1 });
  const labelColor = readableTextColor(color);
  removeRuler();

  // A visual aid, out of the accessibility tree and of the tab order of the page.
  const host = document.createElement('div');
  host.setAttribute(rulerAttribute, '');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'all: initial; position: fixed; inset: 0; z-index: 2147483647; overflow: hidden; cursor: crosshair; touch-action: none;';
  const shadow = host.attachShadow({ mode: 'closed' });
  const surface = node('div', 'position: absolute; inset: 0;');
  // Stays visible when a capture hides the host: the measure is part of the image, the help bar is not.
  const layer = node(
    'div',
    'position: absolute; inset: 0; pointer-events: none; visibility: visible;',
  );
  const { bar, cancel } = createBar(texts);
  // The attribute keeps the text spacing tool out of the labels.
  layer.setAttribute('data-panoplie-ui', '');
  bar.setAttribute('data-panoplie-ui', '');
  shadow.append(surface, layer, bar);

  let reference: Element | null = null;
  let current: Element | null = null;
  // In the coordinates of the page, so that the line follows the scroll.
  let line: Segment | null = null;
  let press: Point | null = null;
  let straight = false;
  let chosenWithKeys = false;
  let pointer: Point = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

  function outline({ x, y, width, height }: Rect, chosen: boolean): void {
    layer.append(
      node(
        'div',
        `position: absolute; box-sizing: border-box; left: ${x}px; top: ${y}px; width: ${width}px; height: ${height}px; border: 2px ${chosen ? 'solid' : 'dashed'} ${color}; background: ${color}${chosen ? '2e' : '14'};`,
      ),
    );
  }

  function label(text: string, { x, y }: Point): void {
    const tag = node(
      'span',
      `position: absolute; left: 0; top: 0; padding: 1px 6px; border-radius: 3px; background: ${color}; color: ${labelColor}; font: 600 12px/20px system-ui, sans-serif; white-space: nowrap;`,
      text,
    );
    layer.append(tag);
    const { width, height } = tag.getBoundingClientRect();
    tag.style.left = `${Math.min(Math.max(4, x), window.innerWidth - width - 4)}px`;
    tag.style.top = `${Math.min(Math.max(4, y), window.innerHeight - height - 4)}px`;
  }

  function stroke({ from, to }: Segment, dashed: boolean): void {
    const length = segmentLength({ from, to });
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    layer.append(
      node(
        'div',
        `position: absolute; left: ${from.x}px; top: ${from.y}px; width: ${length}px; height: 0; border-top: 2px ${dashed ? 'dashed' : 'solid'} ${color}; transform-origin: 0 0; transform: rotate(${angle}rad) translateY(-1px); filter: drop-shadow(0 0 1px ${labelColor});`,
      ),
    );
  }

  function pixels(value: number): string {
    return `${format.format(value)} px`;
  }

  function sizeOf({ width, height }: Rect): string {
    return `${format.format(width)} × ${pixels(height)}`;
  }

  function middleOf({ from, to }: Segment): Point {
    return { x: (from.x + to.x) / 2 + 6, y: (from.y + to.y) / 2 + 6 };
  }

  function drawLine(drawn: Segment): void {
    const shown = {
      from: { x: drawn.from.x - window.scrollX, y: drawn.from.y - window.scrollY },
      to: { x: drawn.to.x - window.scrollX, y: drawn.to.y - window.scrollY },
    };
    const width = Math.abs(shown.to.x - shown.from.x);
    const height = Math.abs(shown.to.y - shown.from.y);
    const slanted = width > 0 && height > 0;
    stroke(shown, false);
    label(
      `${pixels(segmentLength(shown))}${slanted ? ` (${sizeOf({ x: 0, y: 0, width, height })})` : ''}`,
      // At the end of the line, so that the line stays in sight.
      { x: shown.to.x + 12, y: shown.to.y + 12 },
    );
  }

  function draw(): void {
    layer.replaceChildren();
    if (line !== null) {
      drawLine(line);
      return;
    }
    const from = hasSize(reference) ? box(reference) : null;
    const to = hasSize(current) && current !== reference ? box(current) : null;
    if (to !== null) {
      outline(to, false);
    }
    if (from !== null) {
      outline(from, true);
    }
    if (from !== null && to !== null) {
      const { distances, guides } = measure(from, to);
      guides.forEach((guide) => stroke(guide, true));
      distances.forEach((distance) => stroke(distance, false));
      distances.forEach((distance) => label(pixels(segmentLength(distance)), middleOf(distance)));
      return;
    }
    const alone = to ?? from;
    if (alone !== null) {
      label(sizeOf(alone), { x: alone.x, y: alone.y + alone.height + 6 });
    }
  }

  function hover(): void {
    chosenWithKeys = false;
    current = elementAt(pointer, host);
    draw();
  }

  // The same block again, or a click after a drawn line, starts over.
  function chooseReference(): void {
    reference = current === reference ? null : current;
    draw();
  }

  // The line starts where the press was in the page, even when the page scrolls meanwhile.
  function trace(): void {
    if (press === null) {
      return;
    }
    const end = { x: pointer.x + window.scrollX, y: pointer.y + window.scrollY };
    if (line === null && Math.hypot(end.x - press.x, end.y - press.y) < dragDistance) {
      return;
    }
    line = { from: press, to: straight ? straightTo(press, end) : end };
    draw();
  }

  const controller = new AbortController();
  const { signal } = controller;
  const port = portName === undefined ? null : browser.runtime.connect({ name: portName });

  function remove(): void {
    if (signal.aborted) {
      return;
    }
    controller.abort();
    host.remove();
    port?.disconnect();
  }

  function inBar(event: Event): boolean {
    return event.composedPath().includes(bar);
  }

  // Listened to inside the closed shadow root: from the host, the bar could not be told apart.
  shadow.addEventListener(
    'pointermove',
    (event) => {
      const { clientX, clientY, shiftKey } = event as PointerEvent;
      pointer = { x: clientX, y: clientY };
      if (press === null) {
        // A drawn line stays until the next press, so that it can be read.
        if (line === null && !inBar(event)) {
          hover();
        }
        return;
      }
      straight = shiftKey;
      trace();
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
        pointer = { x: clientX, y: clientY };
        press = { x: clientX + window.scrollX, y: clientY + window.scrollY };
        line = null;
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
      if (line === null) {
        hover();
        chooseReference();
      }
    },
    { signal },
  );
  cancel.addEventListener('click', remove, { signal });
  host.addEventListener('panoplie-remove', remove, { signal });
  port?.onDisconnect.addListener(remove);
  // A block chosen with the keys stays chosen when the page scrolls to show it.
  const follow = () => {
    if (press !== null) {
      trace();
    } else if (chosenWithKeys || line !== null) {
      draw();
    } else {
      hover();
    }
  };
  window.addEventListener('scroll', follow, { capture: true, passive: true, signal });
  window.addEventListener('resize', follow, { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') {
        remove();
      } else if (event.key === 'Enter') {
        if (hasSize(current)) {
          line = null;
          chooseReference();
        }
      } else if (event.key.startsWith('Arrow')) {
        const next =
          current === null
            ? (elementAt(pointer, host) ?? document.body)
            : nextBlock(current, event.key, host);
        if (hasSize(next)) {
          current = next;
          line = null;
          chosenWithKeys = true;
          next.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
          draw();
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
}
