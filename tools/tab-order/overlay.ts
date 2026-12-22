import type { DisplayOptions } from './display-options';

export const pathPortName = 'panoplie-tab-order-path';
export const recordPortName = 'panoplie-tab-order-record';

export interface OverlayStop {
  domIndex: number;
  order: number;
  issue: boolean;
  selected: boolean;
}

export interface RecordedFocus {
  domIndex: number;
  element: string;
}

interface ExtensionPort {
  disconnect: () => void;
  postMessage: (message: RecordedFocus) => void;
  onDisconnect: { addListener: (callback: () => void) => void };
}

interface ExtensionGlobal {
  runtime?: { connect: (info: { name: string }) => ExtensionPort };
}

// Injected into the page: no imports and no outer variables.
export function showTabOrderOverlay(
  selector: string,
  stops: OverlayStop[],
  record: boolean,
  options: DisplayOptions,
  color: string,
  portName: string | null,
): void {
  document.querySelector('[data-panoplie-overlay]')?.dispatchEvent(new Event('panoplie-remove'));
  if (stops.length === 0 && !record) {
    return;
  }

  const extension = globalThis as unknown as {
    browser?: ExtensionGlobal;
    chrome?: ExtensionGlobal;
  };
  // An element with the id "browser" shows up as a global in Chrome: only the real runtime has functions.
  const runtime = (
    typeof extension.browser?.runtime?.connect === 'function' ? extension.browser : extension.chrome
  )?.runtime;
  if (portName !== null && !runtime) {
    throw new Error('The extension runtime is not available in this page.');
  }
  if (record && portName === null) {
    throw new Error('A recording needs a port to send the focus path.');
  }
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new Error(`Invalid overlay color "${color}".`);
  }
  const red = Number.parseInt(color.slice(1, 3), 16);
  const green = Number.parseInt(color.slice(3, 5), 16);
  const blue = Number.parseInt(color.slice(5, 7), 16);
  // A halo in the opposite tone keeps the path readable on light and dark pages.
  const halo = (red * 299 + green * 587 + blue * 114) / 1000 > 150 ? '#1f2430' : '#ffffff';

  // The overlay stays out of the accessibility tree and never takes focus or clicks.
  const host = document.createElement('div');
  host.setAttribute('data-panoplie-overlay', '');
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText =
    'all: initial; position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647; pointer-events: none;';

  const shadow = host.attachShadow({ mode: 'closed' });
  // Inline styles set through the CSSOM: the page's Content Security Policy can block a <style> element.
  const boxStyle = `position: absolute; box-sizing: border-box; border: 2px solid ${color}; border-radius: 3px; box-shadow: 0 0 0 1px ${halo};`;
  const issueStyle = 'border-style: dashed; border-width: 3px;';
  const selectedStyle = `border-width: 4px; background: ${color}33;`;
  const dotStyle = `position: absolute; box-sizing: border-box; min-width: 26px; height: 26px; padding: 0 6px; transform: translate(-50%, -50%); border: 2px solid ${halo}; border-radius: 13px; background: ${color}; color: ${halo}; font: 700 12px/22px system-ui, sans-serif; text-align: center; box-shadow: 0 1px 3px rgb(0 0 0 / 35%);`;
  const selectedDotStyle =
    'min-width: 34px; height: 34px; border-width: 3px; border-radius: 17px; font-size: 14px; line-height: 28px;';

  const svgNamespace = 'http://www.w3.org/2000/svg';
  const path = document.createElementNS(svgNamespace, 'svg');
  path.style.cssText =
    'position: absolute; top: 0; left: 0; width: 1px; height: 1px; overflow: visible;';
  const pathHalo = document.createElementNS(svgNamespace, 'polyline');
  const pathLine = document.createElementNS(svgNamespace, 'polyline');
  for (const [line, stroke, width] of [
    [pathHalo, halo, '7'],
    [pathLine, color, '3'],
  ] as const) {
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', stroke);
    line.setAttribute('stroke-width', width);
    line.setAttribute('stroke-linejoin', 'round');
    line.setAttribute('stroke-linecap', 'round');
  }
  pathHalo.setAttribute('stroke-opacity', '0.85');
  path.append(pathHalo, pathLine);
  const boxLayer = document.createElement('div');
  const dotLayer = document.createElement('div');
  shadow.append(boxLayer, path, dotLayer);

  interface Entry {
    element: Element;
    box: HTMLElement | null;
    boxStyle: string;
    dot: HTMLElement | null;
    dotStyle: string;
  }
  const entries: Entry[] = [];
  function addEntry(element: Element, stop: Omit<OverlayStop, 'domIndex'>): void {
    const entry: Entry = {
      element,
      box: null,
      boxStyle: [boxStyle, stop.issue ? issueStyle : '', stop.selected ? selectedStyle : ''].join(
        ' ',
      ),
      dot: null,
      dotStyle: [dotStyle, stop.selected ? selectedDotStyle : ''].join(' '),
    };
    if (options.boxes || stop.selected) {
      entry.box = document.createElement('div');
      boxLayer.append(entry.box);
    }
    if (options.dots) {
      entry.dot = document.createElement('span');
      entry.dot.textContent = String(stop.order);
      dotLayer.append(entry.dot);
    }
    entries.push(entry);
  }

  const elements = document.querySelectorAll(selector);
  for (const stop of stops) {
    const element = elements[stop.domIndex];
    if (element) {
      addEntry(element, stop);
    }
  }

  // A window scroll keeps document positions: unchanged styles are not written again.
  const written = new WeakMap<HTMLElement | SVGElement, string>();
  function setStyle(node: HTMLElement, css: string): void {
    if (written.get(node) !== css) {
      written.set(node, css);
      node.style.cssText = css;
    }
  }

  let frame = 0;
  // Reads every position first, then writes, so the page is laid out once per frame.
  function draw(): void {
    frame = 0;
    const rects = entries.map(({ element }) => element.getBoundingClientRect());
    const points: string[] = [];
    entries.forEach((entry, index) => {
      const rect = rects[index];
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        if (entry.box) {
          setStyle(entry.box, 'display: none;');
        }
        if (entry.dot) {
          setStyle(entry.dot, 'display: none;');
        }
        return;
      }
      const left = rect.left + window.scrollX;
      const top = rect.top + window.scrollY;
      const centerX = left + rect.width / 2;
      const centerY = top + rect.height / 2;
      points.push(`${centerX},${centerY}`);
      if (entry.box) {
        setStyle(
          entry.box,
          `${entry.boxStyle} left: ${left - 3}px; top: ${top - 3}px; width: ${rect.width + 6}px; height: ${rect.height + 6}px;`,
        );
      }
      if (entry.dot) {
        setStyle(entry.dot, `${entry.dotStyle} left: ${centerX}px; top: ${centerY}px;`);
      }
    });
    const pathPoints = options.path && points.length > 1 ? points.join(' ') : '';
    if (written.get(pathLine) !== pathPoints) {
      written.set(pathLine, pathPoints);
      pathHalo.setAttribute('points', pathPoints);
      pathLine.setAttribute('points', pathPoints);
    }
  }
  function scheduleDraw(): void {
    if (frame === 0) {
      frame = requestAnimationFrame(draw);
    }
  }

  const controller = new AbortController();
  const observer = new ResizeObserver(scheduleDraw);
  const port = portName === null ? null : runtime?.connect({ name: portName });

  function remove(): void {
    if (controller.signal.aborted) {
      return;
    }
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    host.remove();
    port?.disconnect();
  }

  if (record) {
    const indexes = new Map(Array.from(elements, (element, index) => [element, index]));
    document.addEventListener(
      'focusin',
      (event) => {
        if (!(event.target instanceof Element)) {
          return;
        }
        const element = event.target;
        addEntry(element, { order: entries.length + 1, issue: false, selected: false });
        port?.postMessage({
          domIndex: indexes.get(element) ?? -1,
          element:
            element instanceof HTMLInputElement
              ? `input[type=${element.type}]`
              : element.tagName.toLowerCase(),
        });
        scheduleDraw();
      },
      { capture: true, signal: controller.signal },
    );
  }
  window.addEventListener('resize', scheduleDraw, { signal: controller.signal });
  document.addEventListener('scroll', scheduleDraw, {
    capture: true,
    passive: true,
    signal: controller.signal,
  });
  host.addEventListener('panoplie-remove', remove, { signal: controller.signal });
  // The panel or popup holds the other end: when it closes, the overlay removes itself.
  port?.onDisconnect.addListener(remove);
  if (port === null) {
    // Shown after the popup closed: nothing holds the overlay, so Escape removes it.
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          remove();
        }
      },
      { capture: true, signal: controller.signal },
    );
  }

  document.documentElement.append(host);
  observer.observe(document.documentElement);
  draw();
}
