import { useEffect, useEffectEvent, useState } from 'react';
import { browser, type Browser } from 'wxt/browser';
import { runInFrames, runInTab } from './active-tab';
import { showElementOverlay, type OverlayBox } from './element-overlay';
import { useHighlightColor } from './use-highlight-color';
import { errorMessage } from './error-message';

// Page overlays hold a port to the panel: disconnecting it on unmount makes them remove themselves.
export function useOverlayPorts(
  portName: string,
  onPort: (port: Browser.runtime.Port) => void = () => {},
): void {
  const handlePort = useEffectEvent(onPort);

  useEffect(() => {
    const ports = new Set<Browser.runtime.Port>();
    function keepPort(port: Browser.runtime.Port): void {
      if (port.name !== portName) {
        return;
      }
      ports.add(port);
      port.onDisconnect.addListener(() => ports.delete(port));
      handlePort(port);
    }
    browser.runtime.onConnect.addListener(keepPort);
    return () => {
      browser.runtime.onConnect.removeListener(keepPort);
      ports.forEach((port) => port.disconnect());
    };
  }, [portName]);
}

// Injected into the page: no imports and no outer variables.
export function scrollToElement(
  selector: string,
  index: number,
  frameAttribute: string | null = null,
): void {
  if (frameAttribute !== null && window.frameElement?.hasAttribute(frameAttribute) !== true) {
    return;
  }
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll(selector)[index]?.scrollIntoView({
    block: 'center',
    behavior: reduceMotion ? 'auto' : 'smooth',
  });
}

// Outlines the boxes in the page and scrolls to an element; boxes must be memoized by the caller.
export function useElementOverlay(
  tabId: number | null,
  selector: string,
  portName: string,
  boxes: OverlayBox[],
  errorText: (detail: string) => string,
  frameAttribute: string | null = null,
): { error: string | null; scrollTo: (index: number) => void } {
  const [error, setError] = useState<string | null>(null);
  const fail = useEffectEvent((reason: unknown) => setError(errorText(errorMessage(reason))));
  const color = useHighlightColor();
  useOverlayPorts(portName);

  useEffect(() => {
    if (tabId !== null && color !== null) {
      (frameAttribute === null
        ? runInTab(tabId, showElementOverlay, [selector, boxes, portName, color])
        : runInFrames(tabId, showElementOverlay, [selector, boxes, portName, color, frameAttribute])
      ).then(() => setError(null), fail);
    }
  }, [tabId, selector, portName, boxes, color, frameAttribute]);

  function scrollTo(index: number): void {
    if (tabId !== null) {
      (frameAttribute === null
        ? runInTab(tabId, scrollToElement, [selector, index])
        : runInFrames(tabId, scrollToElement, [selector, index, frameAttribute])
      ).then(
        () => setError(null),
        (reason: unknown) => setError(errorText(errorMessage(reason))),
      );
    }
  }

  return { error, scrollTo };
}
