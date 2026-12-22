import { browser, type Browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

export const siteAccessPort = 'panoplie-site-access';

// Held by the popup or the side panel for its whole life: the background learns when it closes.
export const panelPort = 'panoplie-panel';

// Firefox applies a header rule only with access to the site: activeTab does not count there.
export const needsSiteAccess = import.meta.env.BROWSER === 'firefox';

function siteAccess(host: string): { origins: string[] } {
  return { origins: [`*://${host}/*`] };
}

// Sites granted for a header rule, kept on disk so that a closed browser leaves none of them granted.
const ruleSites = storage.defineItem<string[]>('local:ruleSites', { fallback: [] });

// Called during a click, with no await before the request: the browser only shows it for a user action.
export async function requestSiteAccess(host: string): Promise<boolean> {
  const granted = await browser.permissions.request(siteAccess(host));
  if (granted) {
    const sites = await ruleSites.getValue();
    await ruleSites.setValue([...new Set([...sites, host])]);
  }
  return granted;
}

// An open panel keeps the access to the sites it can still show: Firefox drops activeTab when a page reloads.
export async function releaseUnusedSites(panelOpen: boolean): Promise<void> {
  const sites = await ruleSites.getValue();
  if (sites.length === 0) {
    return;
  }
  const rules = await browser.declarativeNetRequest.getSessionRules();
  const used = await Promise.all(
    sites.map(
      async (host) =>
        rules.some((rule) => rule.condition.requestDomains?.includes(host)) ||
        (panelOpen && (await browser.tabs.query({ url: siteAccess(host).origins })).length > 0),
    ),
  );
  const unused = sites.filter((_, index) => !used[index]);
  if (unused.length === 0) {
    return;
  }
  await browser.permissions.remove({ origins: unused.flatMap((host) => siteAccess(host).origins) });
  const current = await ruleSites.getValue();
  await ruleSites.setValue(current.filter((host) => !unused.includes(host)));
}

// Checked one by one: asking for several sites at once only says whether all of them are held.
export async function heldOrigins(origins: string[]): Promise<string[]> {
  const held = await Promise.all(
    origins.map((origin) => browser.permissions.contains({ origins: [origin] })),
  );
  return origins.filter((_, index) => held[index]);
}

// Access asked for one check, kept on disk: a stopped background or a closed browser must not leave it granted.
const checkOrigins = storage.defineItem<string[]>('local:checkOrigins', { fallback: [] });

// The list stays: a permission prompt can close the popup, and the access then comes after this call.
export async function removeCheckAccess(): Promise<void> {
  const origins = await checkOrigins.getValue();
  if (origins.length > 0) {
    await browser.permissions.remove({ origins });
  }
}

export async function forgetCheckAccess(): Promise<void> {
  await removeCheckAccess();
  await checkOrigins.setValue([]);
}

// Chrome stops an idle background and cuts its ports: opened again, the port still tells when the panel closes.
function openAccessPort(): () => void {
  let port: Browser.runtime.Port;
  const connect = () => {
    port = browser.runtime.connect({ name: siteAccessPort });
    port.onDisconnect.addListener(connect);
  };
  connect();
  return () => port.disconnect();
}

// Called during a click, with no await before the request: the browser only shows it for a user action.
export async function withSiteAccess(
  origins: string[],
  held: string[],
  task: () => Promise<void>,
): Promise<boolean> {
  const request = browser.permissions.request({ origins });
  const closePort = openAccessPort();
  let temporary: string[] = [];
  try {
    const recorded = await checkOrigins.getValue();
    temporary = origins.filter((origin) => !held.includes(origin) || recorded.includes(origin));
    await checkOrigins.setValue([...new Set([...recorded, ...temporary])]);
    const granted = await request;
    if (granted) {
      await task();
    }
    return granted;
  } finally {
    closePort();
    if (temporary.length > 0) {
      await browser.permissions.remove({ origins: temporary });
      const recorded = await checkOrigins.getValue();
      await checkOrigins.setValue(recorded.filter((origin) => !temporary.includes(origin)));
    }
  }
}
