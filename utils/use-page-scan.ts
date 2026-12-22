import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { getActiveTab, runInTab } from './active-tab';
import { errorMessage } from './error-message';

export type PageScan<Result> =
  | { status: 'loading' }
  | { status: 'ready'; tabId: number; windowId: number; data: Result }
  | { status: 'error'; detail: string };

// Scans once per mount: the tool screen remounts the tool to scan again.
export function usePageScan<Args extends unknown[], Result>(
  collect: (...args: Args) => Result,
  args: Args,
): PageScan<Awaited<Result>> {
  const [scan, setScan] = useState<PageScan<Awaited<Result>>>({ status: 'loading' });
  const [initialArgs] = useState(args);

  useEffect(() => {
    let active = true;
    getActiveTab()
      .then(async (tab) => ({ tab, data: await runInTab(tab.id, collect, initialArgs) }))
      .then(
        ({ tab, data }) => {
          if (active) {
            setScan({ status: 'ready', tabId: tab.id, windowId: tab.windowId, data });
          }
        },
        (error: unknown) => {
          if (active) {
            setScan({ status: 'error', detail: errorMessage(error) });
          }
        },
      );
    return () => {
      active = false;
    };
  }, [collect, initialArgs]);

  return scan;
}

// The scan describes one page: switching tabs or loading another page makes it outdated.
export function usePageChange(scan: PageScan<unknown>): { changed: boolean; dismiss: () => void } {
  const [changed, setChanged] = useState(false);
  const tabId = scan.status === 'ready' ? scan.tabId : null;
  const windowId = scan.status === 'ready' ? scan.windowId : null;

  useEffect(() => {
    if (tabId === null) {
      return;
    }
    let navigated = false;
    const onActivated = (info: { tabId: number; windowId: number }) => {
      if (info.windowId === windowId) {
        setChanged(navigated || info.tabId !== tabId);
      }
    };
    const onUpdated = (id: number, change: { status?: string }) => {
      if (id === tabId && change.status === 'loading') {
        navigated = true;
        setChanged(true);
      }
    };
    browser.tabs.onActivated.addListener(onActivated);
    browser.tabs.onUpdated.addListener(onUpdated);
    return () => {
      browser.tabs.onActivated.removeListener(onActivated);
      browser.tabs.onUpdated.removeListener(onUpdated);
    };
  }, [tabId, windowId]);

  return { changed, dismiss: () => setChanged(false) };
}
