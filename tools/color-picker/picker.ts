import { isHexColor } from './color';

export const pickerPortName = 'panoplie-color-picker';

export interface ColorPick {
  type: 'panoplie-color-pick';
  hex: string | null;
  copyError: string | null;
  reopenPopup: boolean;
}

export interface PageTexts {
  help: string;
  copied: string;
  notCopied: string;
}

export function isColorPick(message: unknown): message is ColorPick {
  if (typeof message !== 'object' || message === null) {
    return false;
  }
  const { type, hex, copyError, reopenPopup } = message as ColorPick;
  return (
    type === 'panoplie-color-pick' &&
    (hex === null || isHexColor(hex)) &&
    (copyError === null || typeof copyError === 'string') &&
    typeof reopenPopup === 'boolean'
  );
}

interface ExtensionPort {
  disconnect: () => void;
  onDisconnect: { addListener: (callback: () => void) => void };
}

interface ExtensionGlobal {
  runtime?: {
    connect: (info: { name: string }) => ExtensionPort;
    sendMessage: (message: ColorPick) => Promise<unknown>;
  };
}

// Injected into the page: no imports and no outer variables.
export async function startColorPicker(
  image: string,
  texts: PageTexts,
  portName: string | null,
): Promise<void> {
  document.querySelector('[data-panoplie-overlay]')?.dispatchEvent(new Event('panoplie-remove'));

  const extension = globalThis as unknown as {
    browser?: ExtensionGlobal;
    chrome?: ExtensionGlobal;
  };
  // An element with the id "browser" shows up as a global in Chrome: only the real runtime has functions.
  const foundRuntime = (
    typeof extension.browser?.runtime?.connect === 'function' ? extension.browser : extension.chrome
  )?.runtime;
  if (!foundRuntime) {
    throw new Error('The extension runtime is not available in this page.');
  }
  const runtime = foundRuntime;

  // Decoded by hand: the page's Content Security Policy can block a data: URL used as an image.
  const binary = atob(image.slice(image.indexOf(',') + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const capture = document.createElement('canvas');
  capture.width = bitmap.width;
  capture.height = bitmap.height;
  const foundPixels = capture.getContext('2d', { willReadFrequently: true });
  if (!foundPixels) {
    throw new Error('The canvas 2D context is not available in this page.');
  }
  const pixels = foundPixels;
  pixels.drawImage(bitmap, 0, 0);
  bitmap.close();
  const scaleX = capture.width / window.innerWidth;
  const scaleY = capture.height / window.innerHeight;

  // The frozen capture covers the page: the color picked is the one shown, even if the page moves.
  const host = document.createElement('div');
  host.setAttribute('data-panoplie-overlay', '');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'all: initial; position: fixed; inset: 0; z-index: 2147483647; cursor: crosshair;';
  const shadow = host.attachShadow({ mode: 'closed' });
  capture.style.cssText = 'display: block; width: 100%; height: 100%;';

  const cells = 11;
  const cellSize = 10;
  const loupeSize = cells * cellSize;
  const loupe = document.createElement('canvas');
  loupe.width = loupeSize;
  loupe.height = loupeSize;
  const loupeStyle = `position: absolute; width: ${loupeSize}px; height: ${loupeSize}px; border: 2px solid #ffffff; border-radius: 50%; box-shadow: 0 0 0 1px #1f2430, 0 4px 12px rgb(0 0 0 / 35%); pointer-events: none;`;
  const foundLoupeContext = loupe.getContext('2d');
  if (!foundLoupeContext) {
    throw new Error('The canvas 2D context is not available in this page.');
  }
  const loupeContext = foundLoupeContext;
  loupeContext.imageSmoothingEnabled = false;
  const label = document.createElement('span');
  const labelStyle =
    'position: absolute; padding: 2px 8px; border-radius: 4px; background: #1f2430; color: #f4f1ea; font: 600 12px/18px ui-monospace, monospace; pointer-events: none;';
  const bannerStyle =
    'position: absolute; top: 12px; left: 50%; margin: 0; padding: 6px 12px; transform: translateX(-50%); border-radius: 6px; background: #1f2430; color: #f4f1ea; font: 500 13px/18px system-ui, sans-serif; white-space: nowrap; pointer-events: none;';
  const help = document.createElement('p');
  help.style.cssText = bannerStyle;
  help.textContent = texts.help;
  shadow.append(capture, loupe, label, help);

  let x = Math.floor(window.innerWidth / 2);
  let y = Math.floor(window.innerHeight / 2);

  function capturePoint(): [number, number] {
    return [
      Math.min(capture.width - 1, Math.floor(x * scaleX)),
      Math.min(capture.height - 1, Math.floor(y * scaleY)),
    ];
  }

  function colorAt(): string {
    const [px, py] = capturePoint();
    const [red = 0, green = 0, blue = 0] = pixels.getImageData(px, py, 1, 1).data;
    return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
  }

  function draw(): void {
    const [px, py] = capturePoint();
    const half = Math.floor(cells / 2);
    loupeContext.clearRect(0, 0, loupeSize, loupeSize);
    loupeContext.drawImage(capture, px - half, py - half, cells, cells, 0, 0, loupeSize, loupeSize);
    loupeContext.lineWidth = 2;
    loupeContext.strokeStyle = '#1f2430';
    loupeContext.strokeRect(half * cellSize, half * cellSize, cellSize, cellSize);
    loupeContext.lineWidth = 1;
    loupeContext.strokeStyle = '#ffffff';
    loupeContext.strokeRect(
      half * cellSize - 1.5,
      half * cellSize - 1.5,
      cellSize + 3,
      cellSize + 3,
    );
    label.textContent = colorAt();

    const gap = 16;
    const labelHeight = 28;
    const left = x + gap + loupeSize > window.innerWidth ? x - gap - loupeSize : x + gap;
    const top =
      y + gap + loupeSize + labelHeight > window.innerHeight
        ? y - gap - loupeSize - labelHeight
        : y + gap;
    loupe.style.cssText = `${loupeStyle} left: ${left}px; top: ${top}px;`;
    label.style.cssText = `${labelStyle} left: ${left}px; top: ${top + loupeSize + 6}px;`;
  }

  let frame = 0;
  function scheduleDraw(): void {
    if (frame === 0) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    }
  }

  const controller = new AbortController();
  const port = portName === null ? null : runtime.connect({ name: portName });

  function remove(): void {
    if (controller.signal.aborted) {
      return;
    }
    controller.abort();
    cancelAnimationFrame(frame);
    host.remove();
    port?.disconnect();
  }

  function report(hex: string | null, copyError: string | null): void {
    const message = {
      type: 'panoplie-color-pick' as const,
      hex,
      copyError,
      reopenPopup: port === null,
    };
    runtime.sendMessage(message).catch((error: unknown) => {
      console.error('Panoplie: the picked color could not be sent to the extension.', error);
    });
  }

  function showToast(text: string): void {
    const toast = document.createElement('div');
    toast.setAttribute('data-panoplie-overlay', '');
    toast.setAttribute('aria-hidden', 'true');
    toast.style.cssText =
      'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;';
    const toastShadow = toast.attachShadow({ mode: 'closed' });
    const message = document.createElement('p');
    message.style.cssText = bannerStyle;
    message.textContent = text;
    toastShadow.append(message);
    const timer = window.setTimeout(() => toast.remove(), 1600);
    toast.addEventListener('panoplie-remove', () => {
      window.clearTimeout(timer);
      toast.remove();
    });
    document.documentElement.append(toast);
  }

  function pick(): void {
    const hex = colorAt();
    // The clipboard needs the click's user activation, so it is written before anything else.
    const copy = navigator.clipboard
      ? navigator.clipboard.writeText(hex)
      : Promise.reject(new Error('The clipboard is not available on this page (it needs HTTPS).'));
    remove();
    copy.then(
      () => {
        report(hex, null);
        showToast(`${hex} ${texts.copied}`);
      },
      (error: unknown) => {
        report(hex, error instanceof Error ? error.message : String(error));
        showToast(`${hex} ${texts.notCopied}`);
      },
    );
  }

  function cancel(): void {
    remove();
    report(null, null);
  }

  const signal = controller.signal;
  host.addEventListener(
    'pointermove',
    (event) => {
      x = event.clientX;
      y = event.clientY;
      scheduleDraw();
    },
    { signal },
  );
  // Keeps the page's focus where it was: the overlay never takes it.
  host.addEventListener('pointerdown', (event) => event.preventDefault(), { signal });
  host.addEventListener(
    'click',
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      x = event.clientX;
      y = event.clientY;
      pick();
    },
    { signal },
  );
  host.addEventListener('wheel', (event) => event.preventDefault(), { passive: false, signal });
  window.addEventListener(
    'keydown',
    (event) => {
      const step = event.shiftKey ? 10 : 1;
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const move = moves[event.key];
      if (event.key === 'Escape') {
        cancel();
      } else if (event.key === 'Enter') {
        pick();
      } else if (move) {
        x = Math.max(0, Math.min(window.innerWidth - 1, x + move[0]));
        y = Math.max(0, Math.min(window.innerHeight - 1, y + move[1]));
        scheduleDraw();
      } else {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true, signal },
  );
  // A resized window no longer matches the capture.
  window.addEventListener('resize', cancel, { signal });
  host.addEventListener('panoplie-remove', remove, { signal });
  // In the side panel, closing the panel cancels the picking.
  port?.onDisconnect.addListener(remove);

  document.documentElement.append(host);
  draw();
}

// Injected into the page: no imports and no outer variables.
export function stopColorPicker(): void {
  document.querySelector('[data-panoplie-overlay]')?.dispatchEvent(new Event('panoplie-remove'));
}
