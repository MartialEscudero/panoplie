export interface OverlayBox {
  domIndex: number;
  label: string;
  issue: boolean;
  selected: boolean;
}

interface ExtensionGlobal {
  runtime?: {
    connect: (info: { name: string }) => {
      disconnect: () => void;
      onDisconnect: { addListener: (callback: () => void) => void };
    };
  };
}

// Injected into the page: no imports and no outer variables.
export function showElementOverlay(
  selector: string,
  boxes: OverlayBox[],
  portName: string,
  color: string,
  frameAttribute: string | null = null,
): void {
  if (frameAttribute !== null && window.frameElement?.hasAttribute(frameAttribute) !== true) {
    return;
  }
  document.querySelector('[data-panoplie-overlay]')?.dispatchEvent(new Event('panoplie-remove'));

  if (boxes.length === 0) {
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
  if (!runtime) {
    throw new Error('The extension runtime is not available in this page.');
  }
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new Error(`Invalid overlay color "${color}".`);
  }
  const luminance =
    (Number.parseInt(color.slice(1, 3), 16) * 299 +
      Number.parseInt(color.slice(3, 5), 16) * 587 +
      Number.parseInt(color.slice(5, 7), 16) * 114) /
    1000;
  // Label text in the opposite tone of the chosen color, to stay readable.
  const labelText = luminance > 150 ? '#1f2430' : '#ffffff';

  // The overlay stays out of the accessibility tree and never takes focus or clicks.
  const host = document.createElement('div');
  host.setAttribute('data-panoplie-overlay', '');
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText =
    'all: initial; position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647; pointer-events: none;';

  const shadow = host.attachShadow({ mode: 'closed' });
  // Inline styles set through the CSSOM: the page's Content Security Policy can block a <style> element.
  const boxStyle = `position: absolute; box-sizing: border-box; border: 2px solid ${color}; border-radius: 3px; background: ${color}14;`;
  const issueStyle = 'border-style: dashed;';
  const selectedStyle = `border-width: 4px; background: ${color}2e;`;
  const labelStyle = `position: absolute; top: -22px; left: -2px; padding: 1px 6px; border-radius: 3px; background: ${color}; color: ${labelText}; font: 600 12px/20px system-ui, sans-serif; white-space: nowrap; max-width: 320px; overflow: hidden; text-overflow: ellipsis;`;
  const layer = document.createElement('div');
  shadow.append(layer);

  const elements = document.querySelectorAll(selector);
  const outlines = boxes.flatMap((box) => {
    const element = elements[box.domIndex];
    if (!element) {
      return [];
    }
    const outline = document.createElement('div');
    const label = document.createElement('span');
    label.style.cssText = labelStyle;
    label.textContent = box.label;
    outline.append(label);
    layer.append(outline);
    const style = [boxStyle, box.issue ? issueStyle : '', box.selected ? selectedStyle : ''].join(
      ' ',
    );
    return [{ element, outline, style }];
  });

  // A window scroll keeps document positions: unchanged styles are not written again.
  const written = new WeakMap<HTMLElement, string>();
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
    const rects = outlines.map(({ element }) => element.getBoundingClientRect());
    outlines.forEach(({ outline, style }, index) => {
      const rect = rects[index];
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        setStyle(outline, 'display: none;');
        return;
      }
      setStyle(
        outline,
        [
          style,
          `left: ${rect.left + window.scrollX - 4}px; top: ${rect.top + window.scrollY - 4}px;`,
          `width: ${rect.width + 8}px; height: ${rect.height + 8}px;`,
        ].join(' '),
      );
    });
  }
  function scheduleDraw(): void {
    if (frame === 0) {
      frame = requestAnimationFrame(draw);
    }
  }

  const controller = new AbortController();
  const observer = new ResizeObserver(scheduleDraw);
  const port = runtime.connect({ name: portName });

  function remove(): void {
    if (controller.signal.aborted) {
      return;
    }
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    host.remove();
    port.disconnect();
  }

  window.addEventListener('resize', scheduleDraw, { signal: controller.signal });
  document.addEventListener('scroll', scheduleDraw, {
    capture: true,
    passive: true,
    signal: controller.signal,
  });
  host.addEventListener('panoplie-remove', remove, { signal: controller.signal });
  // The panel or popup holds the other end: when it closes, the overlay removes itself.
  port.onDisconnect.addListener(remove);

  document.documentElement.append(host);
  observer.observe(document.documentElement);
  draw();
}
