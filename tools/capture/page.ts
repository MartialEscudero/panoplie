import { askBackground } from '@/utils/ask-background';
import { setBadgesVisible } from '@/utils/badge-visibility';
import type { CaptureRegion } from '@/utils/editor-messages';
import { errorMessage } from '@/utils/error-message';
import { box, parentOf, removeRuler } from '@/utils/page-picker';
import type { Rect } from '@/utils/rect';
import { countDown } from './countdown';
import { loaderSpace, showLoader } from './loader';
import { chooseCapture } from './menu';
import {
  captureEnd,
  captureSetupRequest,
  tileRequest,
  type CaptureMessage,
  type CaptureSetup,
} from './messages';
import { cancelShownHost } from './page-host';
import { pickZone, type PickedZone } from './zone';

// An endless page would never finish: the capture stops there and says so.
const maxScreens = 40;

// Lets the page draw itself after a scroll, and start loading the images it was keeping for later.
const settleTime = 200;

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, settleTime));
}

// Without a doctype, the size of the window is on the body: the root has the one of the whole page.
function scroller(): Element {
  return document.scrollingElement ?? document.documentElement;
}

function isInFixedElement(element: Element | null): boolean {
  for (let current = element; current !== null; current = parentOf(current)) {
    if (getComputedStyle(current).position === 'fixed') {
      return true;
    }
  }
  return false;
}

function floatingElements(root: Document | ShadowRoot): { element: HTMLElement; fixed: boolean }[] {
  return [...root.querySelectorAll<HTMLElement>('*')].flatMap((element) => {
    const inside = element.shadowRoot === null ? [] : floatingElements(element.shadowRoot);
    const { position } = getComputedStyle(element);
    // The column grid covers each screen the same way: it belongs in the whole image.
    if (element.hasAttribute('data-panoplie-grid')) {
      return [];
    }
    return position === 'fixed' || position === 'sticky'
      ? [{ element, fixed: position === 'fixed' }, ...inside]
      : inside;
  });
}

// Null when the user cancels the capture while the page scrolls.
async function captureTiles(
  region: Rect,
  height: () => number,
  showFixedFirst: boolean,
  setup: CaptureSetup,
): Promise<CaptureRegion | null> {
  const page = scroller();
  const view = page.clientHeight;
  const start = { x: window.scrollX, y: window.scrollY };
  const changed: { element: HTMLElement; style: string | null }[] = [];

  function change(element: HTMLElement, property: string, value: string): void {
    changed.push({ element, style: element.getAttribute('style') });
    element.style.setProperty(property, value, 'important');
  }

  const floating = floatingElements(document);

  function hideFixed(): void {
    for (const { element, fixed } of floating) {
      if (fixed) {
        change(element, 'visibility', 'hidden');
      }
    }
  }

  const loader = showLoader(setup);
  const hasLoader = view >= loaderSpace * 3;
  let bottom = region.y;
  try {
    change(document.documentElement, 'scroll-snap-type', 'none');
    // Left as they are, sticky and fixed elements would come back on every screen of the image.
    for (const { element, fixed } of floating) {
      if (!fixed) {
        change(element, 'position', 'relative');
        change(element, 'inset', 'auto');
      }
    }
    if (!showFixedFirst) {
      hideFixed();
    }
    const reachesEnd = () => bottom >= region.y + height() || bottom >= page.scrollHeight - 1;
    for (let index = 0; index < maxScreens; index += 1) {
      window.scrollTo({ left: start.x, top: bottom, behavior: 'instant' });
      await settle();
      const next = window.scrollY + view;
      const isLast =
        index === maxScreens - 1 || next >= region.y + height() || next >= page.scrollHeight - 1;
      // The next screen covers the strip of the loader: only the first and the last one are taken without it.
      const withLoader = hasLoader && index > 0 && !isLast;
      if (!withLoader) {
        await loader.hide();
      }
      if (loader.signal.aborted) {
        return null;
      }
      await askBackground(tileRequest(index, window.scrollX, window.scrollY));
      if (index === 0 && showFixedFirst) {
        hideFixed();
      }
      bottom = next;
      // The page can get shorter meanwhile: a screen taken with the loader is never the last one.
      if (!withLoader && reachesEnd()) {
        break;
      }
      if (withLoader) {
        bottom = next - loaderSpace;
      }
      if (hasLoader) {
        loader.show((next - region.y) / height());
      }
    }
  } finally {
    loader.remove();
    for (const { element, style } of changed.reverse()) {
      // Set before it is removed: Chrome would otherwise leave an empty style attribute behind.
      element.setAttribute('style', style ?? '');
      if (style === null) {
        element.removeAttribute('style');
      }
    }
    window.scrollTo({ left: start.x, top: start.y, behavior: 'instant' });
  }
  if (loader.signal.aborted) {
    return null;
  }
  const wanted = height();
  const captured = Math.min(wanted, bottom - region.y);
  return {
    ...region,
    height: captured,
    viewportWidth: window.innerWidth,
    cut: wanted - captured > 1,
  };
}

function captureZone(
  { rect: picked, element }: PickedZone,
  setup: CaptureSetup,
): Promise<CaptureRegion | null> {
  // Measured again: the page can have moved during the countdown.
  const rect = element?.isConnected ? box(element) : picked;
  const { clientWidth, clientHeight } = scroller();
  const left = Math.max(0, rect.x);
  const width = Math.min(clientWidth, rect.x + rect.width) - left;
  const isWhole = rect.y >= 0 && rect.y + rect.height <= clientHeight + 1;
  // A drawn frame or a fixed block does not scroll with the page: only its visible part is captured.
  const scrolls = element !== null && !isWhole && !isInFixedElement(element);
  const top = Math.max(scrolls ? -window.scrollY : 0, rect.y);
  const bottom = rect.y + rect.height;
  const height = (scrolls ? bottom : Math.min(clientHeight, bottom)) - top;
  if (width < 1 || height < 1) {
    throw new Error('The chosen block is outside the page.');
  }
  const region = { x: left + window.scrollX, y: top + window.scrollY, width, height };
  return scrolls ? captureTiles(region, () => height, false, setup) : captureShown(region);
}

async function captureShown(region: Rect): Promise<CaptureRegion> {
  await settle();
  await askBackground(tileRequest(0, window.scrollX, window.scrollY));
  return { ...region, viewportWidth: window.innerWidth, cut: false };
}

function captureWindow(): Promise<CaptureRegion> {
  return captureShown({
    x: window.scrollX,
    y: window.scrollY,
    width: window.innerWidth,
    height: window.innerHeight,
  });
}

function captureWholePage(setup: CaptureSetup): Promise<CaptureRegion | null> {
  const page = scroller();
  return captureTiles(
    { x: window.scrollX, y: 0, width: page.clientWidth, height: page.scrollHeight },
    () => page.scrollHeight,
    true,
    setup,
  );
}

// Null when the user gives up at any of the steps.
async function captureChoice(setup: CaptureSetup): Promise<CaptureRegion | null> {
  const choice =
    setup.mode === null ? await chooseCapture(setup) : { mode: setup.mode, seconds: 0 };
  if (choice === null) {
    return null;
  }
  const { mode, seconds } = choice;
  // The ruler covers the blocks to choose, and would follow the pointer on every screen of the image.
  if (mode !== 'visible') {
    removeRuler();
  }
  const zone = mode === 'zone' ? await pickZone(setup.texts) : null;
  if (mode === 'zone' && zone === null) {
    return null;
  }
  // After the choice of the zone: the time left is for opening a menu or hovering a link inside it.
  if (seconds > 0 && !(await countDown(seconds, setup))) {
    return null;
  }
  // The badges of Panoplie are not part of the page.
  setBadgesVisible(false);
  try {
    if (zone !== null) {
      return await captureZone(zone, setup);
    }
    return await (mode === 'page' ? captureWholePage(setup) : captureWindow());
  } finally {
    setBadgesVisible(true);
  }
}

async function runCapture(setup: CaptureSetup): Promise<void> {
  let end: CaptureMessage;
  try {
    end = captureEnd(await captureChoice(setup), null);
  } catch (error: unknown) {
    end = captureEnd(null, errorMessage(error));
  }
  await askBackground(end);
}

// A new capture cancels the running one, and waits until it has put the page back as it was.
export async function capturePage(): Promise<void> {
  const setup = await askBackground<CaptureSetup>(captureSetupRequest);
  const extension = globalThis as unknown as {
    panoplieCaptures?: { count: number; running: Promise<void> };
  };
  const captures = (extension.panoplieCaptures ??= { count: 0, running: Promise.resolve() });
  captures.count += 1;
  const number = captures.count;
  cancelShownHost();
  const capture = captures.running.then(() =>
    number === captures.count ? runCapture(setup) : undefined,
  );
  // Its own caller reports the error: the next capture only waits for the end.
  captures.running = capture.catch(() => undefined);
  await capture;
}
