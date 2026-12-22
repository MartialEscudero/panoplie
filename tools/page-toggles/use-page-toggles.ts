import { useEffect, useState } from 'react';
import { browser, type Browser } from 'wxt/browser';
import { getActiveTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { pageHost } from '@/utils/url';
import type { PageScan } from '@/utils/use-page-scan';
import { readScriptsBlocked, readStylesDisabled } from './toggles';

export interface PageToggles {
  host: string | null;
  scriptsBlocked: boolean;
  stylesDisabled: boolean | null;
  stylesUnreadable: string | null;
}

// Unlike a scan, the toggles stay current: they are read again whenever another tab or page shows.
export function usePageToggles(): {
  scan: PageScan<PageToggles>;
  update: (change: Partial<PageToggles>) => void;
} {
  const [scan, setScan] = useState<PageScan<PageToggles>>({ status: 'loading' });
  const [checks, setChecks] = useState(0);

  useEffect(() => {
    let active = true;
    getActiveTab()
      .then(async (tab) => {
        // The browser hides the address of a page the extension cannot access.
        if (tab.url === undefined) {
          throw new Error('Panoplie has no access to this page.');
        }
        const host = pageHost(tab.url);
        const [scriptsBlocked, styles] = await Promise.all([
          readScriptsBlocked(tab.id, host),
          // Firefox takes back the access to the page when it reloads, as after the JavaScript switch.
          readStylesDisabled(tab.id).then(
            (stylesDisabled) => ({ stylesDisabled, stylesUnreadable: null }),
            (error: unknown) => ({ stylesDisabled: null, stylesUnreadable: errorMessage(error) }),
          ),
        ]);
        return { tab, data: { host, scriptsBlocked, ...styles } };
      })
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
  }, [checks]);

  useEffect(() => {
    const recheck = () => setChecks((count) => count + 1);
    const onUpdated = (_tabId: number, change: { status?: string }, tab: Browser.tabs.Tab) => {
      if (change.status === 'complete' && tab.active) {
        recheck();
      }
    };
    browser.tabs.onActivated.addListener(recheck);
    browser.tabs.onUpdated.addListener(onUpdated);
    return () => {
      browser.tabs.onActivated.removeListener(recheck);
      browser.tabs.onUpdated.removeListener(onUpdated);
    };
  }, []);

  function update(change: Partial<PageToggles>): void {
    setScan((current) =>
      current.status === 'ready' ? { ...current, data: { ...current.data, ...change } } : current,
    );
  }

  return { scan, update };
}
